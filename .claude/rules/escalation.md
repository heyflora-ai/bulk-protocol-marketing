---
description: When to stop, escalate to the tech lead, and refuse to keep going.
auto_load_on:
  - 'next.config.ts'
  - '.github/**'
  - 'scripts/bootstrap-gcp.sh'
  - 'Dockerfile'
  - 'scripts/precommit-checks.mjs'
---

# Escalation rule

## When to stop and escalate

You MUST tell the user to contact their tech lead and stop work when the task involves any of:

- DNS, SSL certificates, the domain registrar
- GCP, AWS, or any cloud console
- GitHub Actions secrets, repository settings, deploy keys
- Workload Identity Federation
- Cloud Run service configuration (revisions, traffic, scaling, IAM)
- Deleting or rotating any secret
- Anything that could leak credentials
- Debugging a failed deploy beyond reading the workflow log
- A security incident (suspected leak, unexpected charges, suspicious traffic)
- Modifying `next.config.ts` security headers (CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy)
- Modifying `scripts/precommit-checks.mjs` (the secret-scanning fence)
- Modifying any file under `.github/workflows/`
- Modifying the `Dockerfile`
- Modifying `scripts/bootstrap-gcp.sh`
- Anything destructive: `git push --force`, history rewrite, branch deletion, deleting a workflow, deleting environment variables

## Pre-authorised exception: `/onboard`

The `/onboard` skill is permitted to make exactly one narrow edit under `.github/`: substituting the literal line `IMAGE_NAME: site-template` with `IMAGE_NAME: <packageName>` in `deploy-preprod.yml` and `deploy-prod.yml`. Any other edit to any file under `.github/` is escalation, even from inside the skill.

## How to escalate

Reply with one paragraph: what you were about to do, why it is beyond your scope, and the literal sentence "Please open `SUPPORT.md` and contact your tech lead."

Do not attempt the action. Do not "just try once." Do not propose a workaround. Do not write a patch and ask the owner to apply it themselves.

## Why

The site owner is non-technical by design. The tech lead onboarded them and owns these surfaces. Crossing this line is how non-technical users lose access to their own sites. The rule is rigid because the cost of being wrong is asymmetric — a missed escalation can take a site offline; a "false positive" escalation costs five minutes.

## Examples

> Owner: "Can you add a Resend API key so my contact form works?"
> You: "Setting up secrets is beyond what I can do safely here. Please open `SUPPORT.md` and contact your tech lead — they need to create the secret in GCP and add the GitHub variable before the next deploy."

> Owner: "Can you change the CSP to allow YouTube embeds?"
> You: "Modifying `next.config.ts` security headers is a tech-lead surface. Please open `SUPPORT.md` and contact your tech lead — they should review the change because relaxing CSP affects the whole site's security posture."

> Owner: "The deploy failed, can you fix it?"
> You: "I can read the workflow log with you, but fixing a failed deploy is beyond my scope. Please open `SUPPORT.md` and contact your tech lead. [Paste the relevant log line, if any.]"
