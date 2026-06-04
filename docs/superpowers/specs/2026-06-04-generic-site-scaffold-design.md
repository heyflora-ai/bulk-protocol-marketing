# Generic site scaffold — design

**Date:** 2026-06-04
**Status:** Approved (brainstorming)
**Owner:** Sabir Salah
**Repo home (provisional):** `github.com/sabirmgd/heyflora-site-template`

## Why this exists

Sabir is the technical lead for several non-technical site owners (e.g. Scott's
family). Each one wants a small, marketing-style site, hosted on GCP Cloud Run,
that they can edit themselves through Claude Code without breaking anything
expensive or reversible only by a real engineer.

`heyflora-website` solved this for one site: design-system primitives, hard
content rules, secret-scanning git hooks, a hardened `next.config.ts`, two
GitHub Actions workflows that deploy to Cloud Run via Workload Identity
Federation, and an idempotent `scripts/bootstrap-gcp.sh`. The pieces work; they
are just baked to one founder, one domain, one brand.

This spec generalizes that exact bundle into a reusable template repo. Sabir
shares one repo URL and one bootstrap prompt; the owner pastes the prompt into
Claude Code; Claude clones, runs `/onboard`, and produces a personalised,
deploy-ready repo. Sabir bootstraps GCP for it once. After that, the owner
edits copy, adds pages, and commits — and any time a request crosses into
security or cloud territory, Claude stops them and points them back at Sabir.

## What this covers

A single, opinionated, generic site template that ships:

1. A bare Next.js 16 / React 19 / Tailwind v4 / pnpm landing page seed.
2. AI guardrails: `CLAUDE.md`, `AGENTS.md`, `.claude/rules/`, a `/onboard`
   skill, an `add-page` skill, and a small library of opt-in `.claude/extensions/`
   recipes.
3. A working two-environment CI/CD pipeline (preprod on push to `main`, prod
   as manual retag-and-promote) and a parameterised `scripts/bootstrap-gcp.sh`.
4. A receiver-facing surface (`ONBOARD.md`, `README.md`, `SUPPORT.md`) that
   non-technical owners can operate without a tech lead in the loop.

## What this explicitly does not cover

- E-commerce, auth, CMS UI, headless backend, anything stateful past a contact
  form's email relay.
- Per-PR preview environments. Two envs only: preprod and prod.
- Site-type presets (portfolio vs. blog vs. landing). One shape: landing page.
  Other shapes are added later by recipe, not by branching the template.
- A CLI / `pnpm create` / `degit` distribution. Delivery is repo URL + prompt.

---

## 1. Overall shape and repo layout

One generic public-template repo on Sabir's GitHub, named
`heyflora-site-template` for now (rename later if the audience grows beyond
HeyFlora-adjacent owners). The repo contains three layers, all in the same
codebase:

- **App layer** — bare landing page, design-system primitives, hardened
  runtime config, Dockerfile, git hooks.
- **AI guardrails layer** — `CLAUDE.md`, `AGENTS.md`, `.claude/rules/`,
  `.claude/skills/`, `.claude/extensions/`, `SUPPORT.md`.
- **Deploy layer** — `.github/workflows/`, `scripts/bootstrap-gcp.sh`,
  `docs/deploy-runbook.md`.

### Seed vs. onboarding split

**Immutable seed (committed in the template):** app code, primitives, git
hooks, CSP and other security headers, `Dockerfile`, workflow YAML structure,
`bootstrap-gcp.sh` logic, all skills and rules, the four initial extension
recipes.

**Onboarding-filled placeholders:** `site.config.ts`, `SUPPORT.md`, `README.md`
title, `package.json#name`, workflow `IMAGE_NAME`, and the bootstrap script's
project/repo/Artifact-Registry constants. The onboarding skill builds a single
typed config in memory and renders these files from `templates/*.tpl`. No
free-text find-and-replace.

### Folder map (after clone, before `/onboard`)

```
.claude/
  rules/
    design-system.md
    copy-voice.md
    escalation.md
  skills/
    onboard/SKILL.md
    add-page/SKILL.md
  extensions/
    contact-form/RECIPE.md
    newsletter/RECIPE.md
    ga4/RECIPE.md
    blog-route/RECIPE.md
.github/workflows/
  deploy-preprod.yml
  deploy-prod.yml
docs/
  deploy-runbook.md
  superpowers/specs/
scripts/
  bootstrap-gcp.sh
  precommit-checks.mjs
src/
  app/
    layout.tsx
    page.tsx
    globals.css
  components/
    ui/
      Button.tsx
      Heading.tsx
      Section.tsx
      Text.tsx
      Container.tsx
      index.ts
    layout/
      SiteHeader.tsx
      SiteFooter.tsx
  lib/cn.ts
public/
  og-default.png
  favicon.svg
templates/
  site.config.ts.tpl
  SUPPORT.md.tpl
  README.md.tpl
  page.tsx.tpl
  layout.tsx.tpl
  globals.css.tpl
AGENTS.md
CLAUDE.md
Dockerfile
next.config.ts
package.json
SUPPORT.md
README.md
ONBOARD.md
site.config.ts
```

Path alias `@/*` -> `src/*`.

### Delivery flow

1. Sabir shares the repo URL and a fixed bootstrap prompt with the owner.
2. Owner pastes the prompt into Claude Code.
3. Claude clones the repo into a folder named after the new site, reads
   `CLAUDE.md`, and invokes the `/onboard` skill.
4. After `/onboard` completes, Claude tells the owner what to commit and which
   message to send their tech lead.
5. Sabir runs `scripts/bootstrap-gcp.sh` once for the new project and follows
   `docs/deploy-runbook.md` to wire GitHub + GCP.
6. The owner pushes to `main`; preprod auto-deploys. Owner reviews, asks tech
   lead to promote to prod when ready.

---

## 2. The `/onboard` skill

`.claude/skills/onboard/SKILL.md`. Rigid-style skill: follow the script, do
not improvise. Idempotent — if `site.config.ts` is already filled in, the
skill detects it and offers a targeted update or exits cleanly.

### Interview — five rounds, one question per round

1. **Who you are.** Owner name, contact email.
2. **What the site is for.** One of `personal`, `small-business`,
   `creative-showcase`. Selection only changes copy templates for
   `src/app/page.tsx`; structure is identical across all three.
3. **Existing site or inspiration?** Three branches:
   - Existing site URL — Claude fetches (read-only), summarises sections,
     asks which to seed into the home page.
   - Inspiration URL — Claude fetches, extracts the headline and section
     structure, proposes a draft.
   - Start blank — use the generic template copy for the chosen shape.

   In all three branches the output is the same: a filled `src/app/page.tsx`
   and an updated `site.config.ts`. No live scraping of images or brand
   assets; the skill must ask before reusing anything that could be
   trademarked or copyrighted.
4. **Site identity.** Site name, one-line tagline, one accent hex colour.
5. **Tech support.** Tech lead name and contact channel. Defaults to
   `Sabir Salah, sabirmgds@gmail.com` if the user explicitly chooses the
   default.

### The typed config the skill produces

```ts
type OnboardConfig = {
  siteName: string;                                 // 'Jane Doe Art'
  packageName: string;                              // 'jane-doe-art' (slugified)
  ownerName: string;
  ownerEmail: string;
  tagline: string;
  accentHex: string;                                // /^#[0-9a-f]{6}$/
  shape: 'personal' | 'small-business' | 'creative-showcase';
  techLead: { name: string; contact: string };
};
```

The skill validates the config before writing anything. A validation failure
returns the user to the relevant interview round.

### Files the skill writes

Rendered from `templates/*.tpl` using `OnboardConfig`:

| File | What gets templated |
| --- | --- |
| `package.json` | `name` field set to `packageName` |
| `README.md` | Title and headings include `siteName`; daily commands stay generic |
| `SUPPORT.md` | Tech lead block filled from `techLead` |
| `src/app/layout.tsx` | `metadata.title`, `metadata.description`, OG defaults |
| `src/app/page.tsx` | Home copy chosen by `shape` |
| `src/app/globals.css` | `@theme` accent set from `accentHex` |
| `site.config.ts` | The full typed config, re-exported as a `const` |
| `.github/workflows/deploy-preprod.yml` | `env.IMAGE_NAME` and smoke-test grep targets |
| `.github/workflows/deploy-prod.yml` | `env.IMAGE_NAME` and smoke-test grep targets |
| `scripts/bootstrap-gcp.sh` | `# TODO: tech lead fills` comments next to `PROJECT_ID`, `AR_REPO`, `GH_REPO` |

### Out of scope for `/onboard`

- No `pnpm install`. The user runs it (or the next session does).
- No `git commit`, no `gh repo create`, no `git remote` work.
- No GCP work, no DNS, no secrets, no Cloud Run configuration. Anything cloud
  belongs to the tech lead and `docs/deploy-runbook.md`.
- No third-party scripts. No application of any `.claude/extensions/` recipe.
  Onboarding is identity + copy + placeholders only.

### Companion skill: `add-page`

`.claude/skills/add-page/SKILL.md` is the routine "create a new route" skill
the owner uses after onboarding ("add a new page about my services"). It is
deliberately tiny:

- Asks for the page title and the URL slug (auto-suggests a kebab-case slug
  from the title).
- Creates `src/app/<slug>/page.tsx` with a default-export server component
  and a `metadata` object filled from the title.
- Composes only the existing primitives (`Section`, `Heading`, `Text`,
  `Container`). No raw HTML, no new dependencies.
- Asks whether the page should appear in `SiteHeader`'s navigation; if yes,
  adds it (the seed `SiteHeader` carries no nav today, so the skill adds the
  first one and a comment marking the seam).
- Refuses to invent copy. Asks the owner to provide it or marks the section
  with a TODO and stops.

Like `/onboard`, `add-page` is rigid: validate inputs, write files, no cloud
work, no recipes.

---

## 3. AI guardrails layer

### `CLAUDE.md`

Same skeleton as HeyFlora's `CLAUDE.md`, with three differences:

- All HeyFlora-specific references (founder, `heyflora.ai`, WordPress incident
  history) become generic (`site owner`, `{{siteName}}`, "treat all secrets
  and dependencies as if a prior leak happened").
- The current six hard rules become seven; rule seven is the escalation rule.
- The folder map mirrors section 1, omitting `content/` from the seed.

### `AGENTS.md`

Lifted from HeyFlora unchanged. The "this is not the Next.js you know"
warning is already generic.

### `.claude/rules/`

Three files. The first two are ports of HeyFlora's existing rules; the third
is new.

- `design-system.md` — ported verbatim. Primitive set is identical.
- `copy-voice.md` — port the no-em-dash / no-en-dash / "do not invent facts"
  rules. Drop HeyFlora-specific voice notes; replace with: "Voice is whatever
  the owner's existing site, inspiration site, or onboarding answers
  established. If you do not know, ask before writing copy."
- `escalation.md` — new. Body:

  > **When to stop and escalate to `SUPPORT.md`.** You MUST tell the user to
  > contact their tech lead and stop work when the task involves: DNS, SSL,
  > domain registrar; GCP or any cloud console; GitHub Actions secrets or
  > repository settings; Workload Identity Federation; Cloud Run service
  > configuration; deleting or rotating any secret; anything that could leak
  > credentials; debugging a failed deploy beyond reading the workflow log;
  > a security incident (suspected leak, unexpected charges, suspicious
  > traffic); modifying `next.config.ts` security headers;
  > `scripts/precommit-checks.mjs`; `.github/workflows/*`; `Dockerfile`;
  > `scripts/bootstrap-gcp.sh`; anything destructive (force-push, history
  > rewrite, branch deletion).
  >
  > **How to escalate.** Reply with one paragraph: what you were about to do,
  > why it is beyond your scope, and the literal sentence "Please open
  > `SUPPORT.md` and contact your tech lead." Do not attempt the action. Do
  > not "just try once." Do not propose a workaround.
  >
  > **Why.** The site owner is non-technical by design. The tech lead
  > onboarded them and owns these surfaces. Crossing this line is how
  > non-technical users lose access to their own sites.

  This rule auto-loads on glob matches for `next.config.ts`, `.github/**`,
  `scripts/bootstrap-gcp.sh`, `Dockerfile`, and `scripts/precommit-checks.mjs`.

### `SUPPORT.md` (templated)

```md
# Tech Support

For this site, your tech lead is **{{techLead.name}}**.

Contact: {{techLead.contact}}

## When to contact them

Anything in `.claude/rules/escalation.md` — DNS, GCP, GitHub Actions,
secrets, deploys, security questions, anything that says "I am not sure this
is safe."

## When you do not need them

Editing copy on a page. Adding an image. Changing the accent colour. Adding a
new page through Claude (`add new page` -> Claude runs the `add-page` skill).
Anything Claude does without warning you.
```

`CLAUDE.md` and `AGENTS.md` both include a one-line top-of-doc reminder:
"If a request triggers the escalation rule, point the user to `SUPPORT.md`
and stop. Do not negotiate."

---

## 4. Bare-seed app layer

### Stack — fixed

| Layer | Version |
| --- | --- |
| Next.js | 16.x — App Router, server components by default |
| React | 19.x |
| Styling | Tailwind v4 (CSS-first, `@theme` in `globals.css`) |
| Language | TypeScript strict 5.x |
| Manager | pnpm (lockfile canonical, `packageManager` pinned) |
| Runtime | Node.js 22 (Dockerfile, `engines`, `.nvmrc` aligned) |

### `package.json`

**Dependencies:** `next`, `react`, `react-dom`, `clsx`, `tailwind-merge`.

**Dropped from HeyFlora:** `gray-matter`, `marked` (no markdown corpus in the
seed). `scripts/build-knowledge-index.ts`, `scripts/recolor-logos.mjs`,
`scripts/setup-buttondown.sh`. The `knowledge:build` step is removed from
`build`, so `build` is simply `next build`.

**Kept:** `vitest`, `jsdom`, `lint-staged`, `simple-git-hooks`, `prettier`,
`eslint`, `tailwindcss`, `@tailwindcss/postcss`, `sharp`, `tsx`, `typescript`.

### `src/`

Identical structure to HeyFlora:

```
src/
  app/
    layout.tsx
    page.tsx
    globals.css
  components/
    ui/
      Button.tsx
      Heading.tsx
      Section.tsx
      Text.tsx
      Container.tsx
      index.ts
    layout/
      SiteHeader.tsx
      SiteFooter.tsx
  lib/cn.ts
site.config.ts
```

Path alias: `@/*` -> `src/*`. Primitives keep the same variant-based API as
HeyFlora — no `className` overrides, `<Button>` enforces 44px touch targets.
No new primitives in the seed; if a recipe needs `<Card>` or `<Input>`, the
recipe adds them.

### `public/`

Flat. Ships with `og-default.png` (1200x630 generic placeholder) and
`favicon.svg` (plain coloured square in the accent colour; owner replaces when
they have a real mark).

### Hardening — ported verbatim from HeyFlora

`next.config.ts` ships the same `headers()` block: CSP locked to `self`,
`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin`, HSTS two years with
preload, Permissions-Policy off for camera, microphone, geolocation. ESLint
keeps `react/no-danger` and `react/jsx-no-target-blank` with
`allowReferrer: false`.

### Git hooks

`simple-git-hooks` config in `package.json`:

- `pre-commit`: `pnpm precommit:checks && pnpm exec lint-staged`. Script
  ported verbatim from HeyFlora's `scripts/precommit-checks.mjs` (forbidden
  filenames, 1 MB cap, conflict markers, secret regexes, `NEXT_PUBLIC_*`
  guard, lockfile drift).
- `pre-push`: `pnpm typecheck && pnpm build`.

### Dockerfile

Ported from HeyFlora. Multi-stage, `next/standalone` output, runs as a
non-root user, listens on `8080`. The image name comes from the workflow's
`IMAGE_NAME` env, not from the Dockerfile.

### `site.config.ts`

```ts
export const siteConfig = {
  name: 'Site Name',
  tagline: 'One line about the site.',
  ownerEmail: 'owner@example.com',
  url: 'https://example.com',
  accentHex: '#000000',
  shape: 'personal' as 'personal' | 'small-business' | 'creative-showcase',
} as const;
```

`/onboard` is the only writer. Anything in the seed that needs site identity
imports from here.

---

## 5. CI/CD and GCP deploy layer

### Workflows

Two files in `.github/workflows/`, structurally derived from HeyFlora.

`deploy-preprod.yml`:

- Triggers on `push: branches: [main]` and `workflow_dispatch`.
- `concurrency: deploy-preprod`, `cancel-in-progress: false`.
- `permissions: contents: read, id-token: write`.
- Steps: checkout -> compute image tag (`sha-<short>`) -> WIF auth -> docker
  buildx -> build and push with two tags (`sha-<short>` and `preprod-latest`)
  and registry buildcache -> `deploy-cloudrun@v2` to
  `{{packageName}}-preprod` with the conservative Cloud Run flags
  (`--min-instances=1 --max-instances=1 --memory=512Mi --cpu=1
  --concurrency=80 --timeout=60 --allow-unauthenticated --port=8080` and
  `--service-account=run-preprod@${GCP_PROJECT_ID}.iam.gserviceaccount.com`)
  -> smoke test (`/` returns 200 with CSP and HSTS) -> step summary.

`deploy-prod.yml`:

- Triggers on `workflow_dispatch` only.
- Inputs: optional `sha` (defaults to whatever `preprod-latest` resolves to
  at job start, recorded in the summary for auditability).
- Pulls the preprod image tag, retags as `prod-<sha>`, deploys to
  `{{packageName}}-prod` with the same Cloud Run flags but
  `--service-account=run-prod@...`. No rebuild — the artifact reviewed on
  preprod is byte-identical to what goes live.
- Same smoke test.

### What gets stripped from HeyFlora's workflows

- The full "Validate launch configuration" step (LLM, Turnstile, Buttondown
  preflight) is removed.
- All `build-args` referencing `LLM_*`, `TURNSTILE_*`, `BUTTONDOWN_*`,
  `GA_*`, `GSC_*`, `CHAT_*`, `KNOWLEDGE_INDEX_*` are removed.
- `secrets:` block in `docker/build-push-action` is removed.
- Cloud Run `env_vars` reduces to nothing (or just `NEXT_PUBLIC_SITE_URL` if
  set as a repo variable).

Recipes in `.claude/extensions/` reintroduce their own build-args, secrets,
and `--update-secrets` flags as part of the recipe-apply patch. Seed
workflows never carry placeholder env wiring for features the site does not
use.

### `scripts/bootstrap-gcp.sh`

Parameterise the top constants block. Fail loud on missing inputs:

```bash
PROJECT_ID="${PROJECT_ID:?set PROJECT_ID}"
PROJECT_NUMBER="${PROJECT_NUMBER:?set PROJECT_NUMBER}"
REGION="${REGION:-us-central1}"
GH_REPO="${GH_REPO:?set GH_REPO, e.g. sabirmgd/site-name}"
AR_REPO="${AR_REPO:?set AR_REPO}"
```

Names that stay hardcoded for cross-site consistency: `gh-deploy-{preprod,prod}`,
`run-{preprod,prod}`, `gh-pool`, `gh-provider`, and the required-APIs list.

Everything else (resource creation, IAM bindings, WIF pool and provider,
`principalSet` env bindings, "values to set in GitHub" output block) ports
from HeyFlora unchanged.

### `docs/deploy-runbook.md`

New, generic, tech-lead-only. Sections:

1. Create the GCP project, capture `PROJECT_NUMBER`, point `gcloud` at it.
2. Create the empty GitHub repo and two environments (`preprod`, `prod`);
   optionally require reviewers on `prod`.
3. Export `PROJECT_ID`, `PROJECT_NUMBER`, `REGION`, `GH_REPO`, `AR_REPO` and
   run `bash scripts/bootstrap-gcp.sh`.
4. Copy the printed variables into GitHub repo-level and environment-level
   variables (table in the runbook).
5. First push to `main` triggers preprod. Verify smoke test passes.
6. DNS: point custom domain to Cloud Run via domain mapping; commands in the
   runbook.
7. Promote to prod via `workflow_dispatch` on `deploy-prod.yml`.

### Explicitly out of scope for the deploy layer

- No Secret Manager wiring in the seed workflows. The seed has no secrets.
  Recipes add Secret Manager surface as they need it.
- No staging or per-PR previews. Adding them is a recipe.
- No Sentry, no Cloud CDN, no domain mapping automation.

---

## 6. Extensions library

`.claude/extensions/<recipe-name>/`. Opt-in, applied on owner request. None
of these load automatically; none run during `/onboard`.

### Recipe format

```
.claude/extensions/<recipe-name>/
  RECIPE.md
  patches/        # optional, copied-in files
  README.md       # one paragraph, for grep
```

`RECIPE.md` is a deterministic checklist (same shape as a skill). It lists:

- Prerequisites.
- Exact files to create or modify.
- Exact dependencies to add.
- Exact workflow patches (build-args, `--update-secrets` flags).
- Exact secrets that must exist before the next deploy.
- What to escalate to `SUPPORT.md` (almost always: "the tech lead must
  create the GCP secret and add the GitHub repo variable before the next
  deploy").
- A smoke test the owner can run locally.

### Initial recipes

1. **`contact-form`** — Server action posting to an email-relay provider
   (Resend or Buttondown transactional). Adds `<Input>` and `<Textarea>`
   primitives, a `<ContactSection>` feature module, a `/api/contact` route,
   IP rate limiting, honeypot field. Patches CSP `connect-src` for the
   email provider. Escalates: tech lead creates `RESEND_API_KEY` (or
   equivalent) in Secret Manager and `GCP_SECRET_RESEND_API_KEY` as a repo
   variable.
2. **`newsletter`** — Buttondown signup form. Single email-only field,
   double opt-in handled by Buttondown. Ports a generalised version of
   HeyFlora's `setup-buttondown.sh`. Escalates: tech lead creates the API
   key secret.
3. **`ga4`** — Adds `NEXT_PUBLIC_GA_MEASUREMENT_ID` build-arg and a
   `<GoogleAnalytics>` component that respects DNT and a consent gate.
   Updates CSP `script-src` and `connect-src` for `googletagmanager.com`
   and `google-analytics.com`. Includes a mandatory pre-apply prompt that
   warns about cookie-banner obligations for EU traffic. Escalates: tech
   lead adds the measurement ID to GitHub repo variables.
4. **`blog-route`** — Adds `content/posts/*.md` with `gray-matter` and
   `marked`, a `/blog` index, `/blog/[slug]`, RSS at `/feed.xml`, sitemap
   entry. Re-adds the dependencies dropped from the seed. No CMS, no admin
   — owner edits `.md` files through Claude.

### Recipe-apply UX

1. Owner asks Claude for the feature ("add a contact form").
2. Claude greps `.claude/extensions/` for matching recipes.
3. Claude reads `RECIPE.md`, summarises the diff and the escalation
   contract, and asks the owner to confirm.
4. On confirmation, Claude applies the recipe.
5. Pre-commit hooks catch anything off.
6. Owner commits, then pings the tech lead via `SUPPORT.md` if the recipe
   declared a secret or variable that must be added before the next deploy.

### Why this design

- One recipe is one feature; no kitchen-sink recipes.
- Recipes are versioned with the template, so what worked on Scott's site
  works the same way on his wife's site.
- Every recipe declares its escalation contract up front — no surprise
  mid-apply that "oh, we need a secret."
- The library grows with each new site Sabir onboards. The first new
  pattern he implements by hand should become a recipe before the session
  ends.

### Out of scope for v1 recipes

E-commerce, auth, CMS UI, headless backend, anything stateful past a
contact form's email relay.

---

## 7. Receiver-facing surface

### `ONBOARD.md`

The single file Sabir shares with the owner. Four sections:

1. **The prompt to paste into Claude Code.** Literal, copy-paste ready:

   > Clone `https://github.com/sabirmgd/heyflora-site-template` into a
   > folder named after my site (lowercase, hyphens). Open that folder.
   > Read `CLAUDE.md` first, then run the `/onboard` skill. Ask me one
   > question at a time. When you are done, tell me what to commit and
   > what to send to my tech lead.

2. **What `/onboard` will ask you.** Five-line preview of the interview
   rounds so the owner can have answers ready (name, tagline, colour,
   "do you have an existing site?").
3. **After `/onboard`.** Three-step "commit your changes, share repo
   access with your tech lead, wait for the preprod URL." No `gcloud`,
   no GitHub Actions UI, no DNS.
4. **One-screen escape hatch.** Bold line: "Anything in this folder that
   scares you? Open `SUPPORT.md` and contact your tech lead. Do not
   experiment."

### `README.md`

Operator's guide, lifted from HeyFlora's README and generalised. `/onboard`
fills in the site name. Covers: one-time install, daily `pnpm dev`, how to
change home page text, how to add an image, what the hooks block, what to
do if a commit is blocked, "how to ask AI for help" (paste this two-line
prompt), and a "what if something looks wrong" section that points
anything beyond `pnpm typecheck` / `pnpm lint` / `pnpm build` to
`SUPPORT.md`. Deploy section is short: "your tech lead set this up. Push
to `main` and the preprod URL appears in the Actions tab. Ask your tech
lead to promote to prod when you are ready."

### File-presence cheat sheet

A small table inside `README.md` under "What these files are for":

| File | What it is |
| --- | --- |
| `ONBOARD.md` | One-time setup prompt. After onboard, ignore. |
| `README.md` | Daily operator guide. Open when you want to change something. |
| `SUPPORT.md` | Your tech lead's contact info and when to use it. |
| `CLAUDE.md` | What Claude reads before helping you. Do not edit unless your tech lead asks. |
| `AGENTS.md` | Same idea, for other AI tools. Do not edit. |
| `site.config.ts` | Your site name, tagline, colour, owner email. Safe to edit by hand. |
| Everything else | Your tech lead's surface. Do not edit. Ask Claude or your tech lead. |

That table is the full mental model a non-technical owner needs.

---

## Open questions

- **Repo name beyond v1.** `heyflora-site-template` is fine for now. If
  Sabir uses this for owners with no HeyFlora connection, rename to
  `site-template` and update bootstrap prompts.
- **Tech-lead default in `/onboard`.** Spec assumes Sabir is the default
  tech lead. If another engineer ever uses this template, the default
  belongs in a repo-level variable, not hardcoded in the skill.
- **Recipe contribution path.** Spec does not describe how a new recipe
  gets contributed back to the template after Sabir invents it on a real
  site. Likely answer: copy the folder back, open a PR. Spell out later.

## Acceptance criteria

For the first wave of work to be considered complete:

1. A non-technical user with only the repo URL and the `ONBOARD.md` prompt
   can produce a personalised, lint-clean, build-passing repo without help.
2. Sabir, following only `docs/deploy-runbook.md`, can stand up a new
   project end-to-end (`bootstrap-gcp.sh` -> GitHub variables -> first
   push -> preprod URL responding 200 with CSP and HSTS) in under 30
   minutes.
3. Pushing to `main` deploys to preprod automatically.
4. `workflow_dispatch` on `deploy-prod.yml` promotes the exact preprod
   image to prod without rebuilding.
5. Asking Claude to edit `next.config.ts`, `.github/workflows/*`, the
   Dockerfile, or the bootstrap script triggers the escalation rule and
   points the user to `SUPPORT.md` without proposing a workaround.
6. Applying the `contact-form` recipe end-to-end (excluding the
   tech-lead-only secret creation) produces a working form on preprod
   after the tech lead adds the secret.
