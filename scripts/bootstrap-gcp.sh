#!/usr/bin/env bash
# Bootstrap GCP infra for a site-template deploy.
#
# Idempotent — safe to re-run. Creates:
#   - Artifact Registry repo
#   - Two runtime service accounts (one per env)
#   - Two CI service accounts (one per env)
#   - Workload Identity Pool + OIDC provider for GitHub Actions
#   - IAM bindings: CI SAs can deploy + push images; GitHub envs can impersonate CI SAs
#   - Required APIs enabled
#
# Cloud Run services themselves are NOT created here — the GitHub Actions
# workflow creates them on first deploy via `google-github-actions/deploy-cloudrun`.
#
# Required env vars (export before running):
#   PROJECT_ID       — GCP project ID, e.g. acme-marketing
#   PROJECT_NUMBER   — numeric project number (12 digits)
#   GH_REPO          — GitHub repo, e.g. acme/acme-site
#   AR_REPO          — Artifact Registry repo name, e.g. acme-site
# Optional:
#   REGION           — defaults to us-central1
#
# Run with:
#   bash scripts/bootstrap-gcp.sh
#
# Requires: gcloud authenticated, owner role on the target project.

set -euo pipefail

PROJECT_ID="${PROJECT_ID:?set PROJECT_ID, e.g. export PROJECT_ID=acme-marketing}"
PROJECT_NUMBER="${PROJECT_NUMBER:?set PROJECT_NUMBER (12-digit project number from GCP console)}"
REGION="${REGION:-us-central1}"
GH_REPO="${GH_REPO:?set GH_REPO, e.g. export GH_REPO=acme/acme-site}"
AR_REPO="${AR_REPO:?set AR_REPO, e.g. export AR_REPO=acme-site}"

WIF_POOL="gh-pool"
WIF_PROVIDER="gh-provider"

SA_CI_PREPROD="gh-deploy-preprod"
SA_CI_PROD="gh-deploy-prod"
SA_RUNTIME_PREPROD="run-preprod"
SA_RUNTIME_PROD="run-prod"

REQUIRED_APIS=(
  run.googleapis.com
  artifactregistry.googleapis.com
  iamcredentials.googleapis.com
  iam.googleapis.com
  sts.googleapis.com
  cloudresourcemanager.googleapis.com
)

log() { printf '\n\033[1;34m== %s\033[0m\n' "$*"; }
ok()  { printf '  \033[1;32mok\033[0m %s\n' "$*"; }
skip(){ printf '  \033[2m-- %s\033[0m\n' "$*"; }

require() {
  command -v "$1" >/dev/null 2>&1 || { echo "Missing required tool: $1"; exit 1; }
}

require gcloud

ACTIVE_ACCOUNT=$(gcloud config get-value account 2>/dev/null || true)
log "Bootstrapping project $PROJECT_ID as $ACTIVE_ACCOUNT"

gcloud config set project "$PROJECT_ID" >/dev/null

# ---------------------------------------------------------------------------
log "Enabling APIs"
ENABLED=$(gcloud services list --enabled --format='value(config.name)')
for api in "${REQUIRED_APIS[@]}"; do
  if grep -q "^$api$" <<<"$ENABLED"; then
    skip "$api already enabled"
  else
    gcloud services enable "$api" --quiet
    ok "enabled $api"
  fi
done

# ---------------------------------------------------------------------------
log "Artifact Registry repo $AR_REPO ($REGION)"
if gcloud artifacts repositories describe "$AR_REPO" --location="$REGION" >/dev/null 2>&1; then
  skip "$AR_REPO exists"
else
  gcloud artifacts repositories create "$AR_REPO" \
    --location="$REGION" \
    --repository-format=docker \
    --description="Container images for ${GH_REPO}"
  ok "created $AR_REPO"
fi

# ---------------------------------------------------------------------------
log "Service accounts"
ensure_sa() {
  local name="$1" display="$2"
  local email="${name}@${PROJECT_ID}.iam.gserviceaccount.com"
  if gcloud iam service-accounts describe "$email" >/dev/null 2>&1; then
    skip "$email exists"
  else
    gcloud iam service-accounts create "$name" --display-name="$display"
    ok "created $email"
  fi
}
ensure_sa "$SA_CI_PREPROD"      "GitHub Actions — preprod deploys"
ensure_sa "$SA_CI_PROD"         "GitHub Actions — prod deploys"
ensure_sa "$SA_RUNTIME_PREPROD" "Cloud Run runtime SA — preprod"
ensure_sa "$SA_RUNTIME_PROD"    "Cloud Run runtime SA — prod"

CI_PREPROD_EMAIL="${SA_CI_PREPROD}@${PROJECT_ID}.iam.gserviceaccount.com"
CI_PROD_EMAIL="${SA_CI_PROD}@${PROJECT_ID}.iam.gserviceaccount.com"
RT_PREPROD_EMAIL="${SA_RUNTIME_PREPROD}@${PROJECT_ID}.iam.gserviceaccount.com"
RT_PROD_EMAIL="${SA_RUNTIME_PROD}@${PROJECT_ID}.iam.gserviceaccount.com"

# ---------------------------------------------------------------------------
log "Project-level IAM bindings for CI service accounts"
bind_role() {
  local sa_email="$1" role="$2"
  local member="serviceAccount:${sa_email}"
  if gcloud projects get-iam-policy "$PROJECT_ID" \
        --flatten='bindings[].members' \
        --filter="bindings.role=${role} AND bindings.members=${member}" \
        --format='value(bindings.role)' | grep -q .; then
    skip "$sa_email already has $role"
  else
    gcloud projects add-iam-policy-binding "$PROJECT_ID" \
      --member="$member" --role="$role" --condition=None >/dev/null
    ok "$sa_email granted $role"
  fi
}

# CI accounts need:
#   roles/run.admin                  — create/update Cloud Run services
#   roles/artifactregistry.writer    — push images
#   roles/iam.serviceAccountUser     — act as the runtime SA (set on Cloud Run)
#   roles/secretmanager.viewer       — describe (not read) runtime secrets in
#                                      recipe-applied workflows' pre-flight checks
for sa in "$CI_PREPROD_EMAIL" "$CI_PROD_EMAIL"; do
  bind_role "$sa" "roles/run.admin"
  bind_role "$sa" "roles/artifactregistry.writer"
  bind_role "$sa" "roles/secretmanager.viewer"
done

# iam.serviceAccountUser is scoped on the specific runtime SA (least privilege)
bind_sa_user() {
  local ci_email="$1" runtime_email="$2"
  if gcloud iam service-accounts get-iam-policy "$runtime_email" \
        --flatten='bindings[].members' \
        --filter="bindings.role=roles/iam.serviceAccountUser AND bindings.members=serviceAccount:${ci_email}" \
        --format='value(bindings.role)' | grep -q .; then
    skip "$ci_email already serviceAccountUser on $runtime_email"
  else
    gcloud iam service-accounts add-iam-policy-binding "$runtime_email" \
      --member="serviceAccount:${ci_email}" \
      --role="roles/iam.serviceAccountUser" >/dev/null
    ok "$ci_email -> serviceAccountUser on $runtime_email"
  fi
}
bind_sa_user "$CI_PREPROD_EMAIL" "$RT_PREPROD_EMAIL"
bind_sa_user "$CI_PROD_EMAIL"    "$RT_PROD_EMAIL"

# ---------------------------------------------------------------------------
log "Workload Identity Federation"
if gcloud iam workload-identity-pools describe "$WIF_POOL" --location=global >/dev/null 2>&1; then
  skip "pool $WIF_POOL exists"
else
  gcloud iam workload-identity-pools create "$WIF_POOL" \
    --location=global \
    --display-name="GitHub Actions Pool" \
    --description="OIDC pool for GitHub Actions (${GH_REPO})"
  ok "created pool $WIF_POOL"
fi

if gcloud iam workload-identity-pools providers describe "$WIF_PROVIDER" \
     --location=global --workload-identity-pool="$WIF_POOL" >/dev/null 2>&1; then
  skip "provider $WIF_PROVIDER exists"
else
  gcloud iam workload-identity-pools providers create-oidc "$WIF_PROVIDER" \
    --location=global \
    --workload-identity-pool="$WIF_POOL" \
    --display-name="GitHub OIDC" \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.environment=assertion.environment,attribute.ref=assertion.ref,attribute.actor=assertion.actor" \
    --attribute-condition="assertion.repository == '${GH_REPO}'" \
    --issuer-uri="https://token.actions.githubusercontent.com"
  ok "created provider $WIF_PROVIDER (locked to repo ${GH_REPO})"
fi

POOL_FULL="projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${WIF_POOL}"
PROVIDER_FULL="${POOL_FULL}/providers/${WIF_PROVIDER}"

# ---------------------------------------------------------------------------
log "Binding GitHub environments to CI service accounts"
bind_env() {
  local ci_email="$1" env_name="$2"
  local principal="principalSet://iam.googleapis.com/${POOL_FULL}/attribute.environment/${env_name}"
  if gcloud iam service-accounts get-iam-policy "$ci_email" \
        --flatten='bindings[].members' \
        --filter="bindings.role=roles/iam.workloadIdentityUser AND bindings.members=${principal}" \
        --format='value(bindings.role)' | grep -q .; then
    skip "$ci_email already bound to env=$env_name"
  else
    gcloud iam service-accounts add-iam-policy-binding "$ci_email" \
      --member="$principal" \
      --role="roles/iam.workloadIdentityUser" >/dev/null
    ok "$ci_email impersonatable from env=$env_name"
  fi
}
bind_env "$CI_PREPROD_EMAIL" "preprod"
bind_env "$CI_PROD_EMAIL"    "prod"

# ---------------------------------------------------------------------------
log "Done. Values to set in GitHub:"
cat <<EOF

Repo-level variables (gh variable set <NAME> --body <VALUE>):
  GCP_PROJECT_ID       = ${PROJECT_ID}
  GCP_PROJECT_NUMBER   = ${PROJECT_NUMBER}
  GCP_REGION           = ${REGION}
  GCP_WIF_PROVIDER     = ${PROVIDER_FULL}
  AR_REPOSITORY        = ${AR_REPO}

Environment-scoped variables (gh variable set <NAME> --env <ENV> --body <VALUE>):
  preprod:
    GCP_SERVICE_ACCOUNT = ${CI_PREPROD_EMAIL}
    CLOUD_RUN_SERVICE   = ${AR_REPO}-preprod
  prod:
    GCP_SERVICE_ACCOUNT = ${CI_PROD_EMAIL}
    CLOUD_RUN_SERVICE   = ${AR_REPO}-prod

Runtime service accounts (referenced on Cloud Run service deploys):
  preprod runtime: ${RT_PREPROD_EMAIL}
  prod runtime:    ${RT_PROD_EMAIL}

EOF
