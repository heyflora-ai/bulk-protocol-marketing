# Deploy runbook (tech lead)

Standing up a new site from this template. This file is for the tech lead. The site owner never reads it.

Assumes the owner has already run `/onboard`, committed the personalised repo, and pushed it to a fresh GitHub repository. Replace `<repo>` with the actual repo name (e.g. `acme/acme-site`) throughout.

## 0. Prerequisites

Local tools, authenticated:

- `gcloud` — owner role on the target organisation or folder.
- `gh` — repo admin on the target GitHub repo.
- `git` — push access to the target GitHub repo.

You will also need a billing account ID available for the new GCP project.

## 1. Create the GCP project

```bash
PROJECT_ID="acme-marketing"       # globally unique, lowercase, hyphens
BILLING_ACCOUNT_ID="XXXXXX-YYYYYY-ZZZZZZ"

gcloud projects create "$PROJECT_ID" --name="$PROJECT_ID"
gcloud billing projects link "$PROJECT_ID" --billing-account="$BILLING_ACCOUNT_ID"

PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
echo "PROJECT_NUMBER=$PROJECT_NUMBER"
```

Capture `PROJECT_NUMBER` — you'll need it in step 3.

## 2. Create the GitHub repo and environments

The repo should already exist if the owner pushed. If not:

```bash
gh repo create <repo> --private --source=. --push
```

Create the two deployment environments (preprod and prod). On `prod`, require a reviewer:

```bash
gh api -X PUT "repos/<repo>/environments/preprod"
gh api -X PUT "repos/<repo>/environments/prod" \
  -f 'reviewers[][type]=User' \
  -f "reviewers[][id]=$(gh api user --jq .id)"
```

Adjust the prod reviewer to whoever needs to approve production deploys.

## 3. Bootstrap GCP

From the cloned repo root, with the variables from step 1 already set:

```bash
export PROJECT_ID PROJECT_NUMBER
export REGION="us-central1"                 # or your preferred region
export GH_REPO="<repo>"                     # e.g. acme/acme-site
export AR_REPO="$(jq -r .name package.json)"  # matches packageName from /onboard

bash scripts/bootstrap-gcp.sh
```

The script is idempotent — re-run it to converge state. At the end it prints a block titled **"Values to set in GitHub"** with the exact variable names and values. Copy those into step 4.

## 4. Set GitHub variables

Repo-level variables:

| Variable             | Source                        |
| -------------------- | ----------------------------- |
| `GCP_PROJECT_ID`     | step 1                        |
| `GCP_PROJECT_NUMBER` | step 1                        |
| `GCP_REGION`         | step 3 (`REGION`)             |
| `GCP_WIF_PROVIDER`   | printed by `bootstrap-gcp.sh` |
| `AR_REPOSITORY`      | step 3 (`AR_REPO`)            |

```bash
gh variable set GCP_PROJECT_ID --body "$PROJECT_ID"
gh variable set GCP_PROJECT_NUMBER --body "$PROJECT_NUMBER"
gh variable set GCP_REGION --body "$REGION"
gh variable set GCP_WIF_PROVIDER --body "<paste from bootstrap output>"
gh variable set AR_REPOSITORY --body "$AR_REPO"
```

Environment-scoped variables:

| Env     | Variable              | Value                                                     |
| ------- | --------------------- | --------------------------------------------------------- |
| preprod | `GCP_SERVICE_ACCOUNT` | `gh-deploy-preprod@${PROJECT_ID}.iam.gserviceaccount.com` |
| preprod | `CLOUD_RUN_SERVICE`   | `${AR_REPO}-preprod`                                      |
| prod    | `GCP_SERVICE_ACCOUNT` | `gh-deploy-prod@${PROJECT_ID}.iam.gserviceaccount.com`    |
| prod    | `CLOUD_RUN_SERVICE`   | `${AR_REPO}-prod`                                         |

```bash
gh variable set GCP_SERVICE_ACCOUNT --env preprod \
  --body "gh-deploy-preprod@${PROJECT_ID}.iam.gserviceaccount.com"
gh variable set CLOUD_RUN_SERVICE --env preprod --body "${AR_REPO}-preprod"

gh variable set GCP_SERVICE_ACCOUNT --env prod \
  --body "gh-deploy-prod@${PROJECT_ID}.iam.gserviceaccount.com"
gh variable set CLOUD_RUN_SERVICE --env prod --body "${AR_REPO}-prod"
```

## 5. First preprod deploy

Push (or re-push) `main`. The `Deploy preprod` workflow triggers automatically:

```bash
git push origin main
gh run watch
```

Expected: a green workflow with a Cloud Run URL in the summary, smoke test confirming `200 OK` plus CSP and HSTS headers. The URL is of the shape `https://<service>-<hash>-uc.a.run.app`. Share it with the owner.

If the deploy fails, read the workflow log. Common failures:

- **WIF auth fails** — check that `GCP_WIF_PROVIDER` matches the value bootstrap-gcp.sh printed, and that the environment-scoped `GCP_SERVICE_ACCOUNT` is set.
- **Permission denied pushing image** — re-run `bootstrap-gcp.sh`; the CI SA may be missing `roles/artifactregistry.writer`.
- **Smoke test fails on missing CSP** — almost always a code regression in `next.config.ts`. Do not relax the smoke test; fix the code.

## 6. DNS and custom domain (optional)

Cloud Run supports domain mapping (preview) or a load balancer in front. For the cheap path:

```bash
gcloud beta run domain-mappings create \
  --service="${AR_REPO}-prod" \
  --domain="www.example.com" \
  --region="$REGION"
```

The command prints the DNS records to add at the registrar. Add them. Wait for propagation. Cloud Run provisions a managed certificate automatically once the records resolve.

For multi-region or `apex` domain handling, fall back to an external HTTPS load balancer. That is out of scope here; if a site needs it, write a recipe.

## 7. Promote to prod

After the owner has reviewed preprod and given the go-ahead:

```bash
gh workflow run deploy-prod.yml
# Or specify a specific preprod SHA tag instead of preprod-latest:
gh workflow run deploy-prod.yml -f sha=sha-abc123def456
```

The workflow:

1. Resolves the source image digest (from `preprod-latest` or the input `sha`).
2. Adds two new tags pointing at the same digest: `prod-<short>` and `prod-latest`.
3. Deploys the byte-identical image to the prod Cloud Run service.
4. Runs the smoke test.

Because we retag instead of rebuilding, what the owner reviewed on preprod is bit-for-bit what runs on prod. The workflow records the source tag, new tag, and digest in the summary for auditability.

If the prod environment requires a reviewer, the workflow pauses for approval before deploy. Approve in the GitHub UI.

## After prod is live

- Tell the owner the prod URL.
- Add the prod URL to `vars.NEXT_PUBLIC_SITE_URL` (repo-level variable) and trigger preprod again so OG tags and canonical links resolve to the right host.
- File a short handover note in `SUPPORT.md` if anything site-specific deviates from this runbook.

## Rollback

Find the previous good `prod-*` tag in Artifact Registry and re-run `deploy-prod.yml` with `-f sha=sha-<previous>`. This re-tags the older preprod image as a new `prod-<sha>` and deploys it. No traffic-splitting; this is a hard rollback to the previous revision.

For traffic-splitting (canary, gradual rollout), use Cloud Run's revision traffic console manually. That is out of scope for the seed workflows.
