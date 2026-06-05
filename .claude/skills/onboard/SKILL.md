---
name: onboard
description: One-shot setup for the site template. Walks the owner through a five-round interview and renders site identity into the codebase. Idempotent — if site.config.ts is already filled, the skill detects it and offers a targeted update or exits cleanly.
---

# /onboard

## What this skill does

Walks a non-technical site owner through a five-round interview (one question per round), validates the answers into an `OnboardConfig`, and renders seven files from `templates/*.tpl`. After this skill runs, the repo is personalised, lint-clean, build-passing, and ready for the owner's tech lead to bootstrap GCP.

**This skill is rigid.** Follow the script. Do not improvise questions, do not skip rounds, do not write files outside the list below.

## When to run

- The owner just cloned the template repo and has not yet personalised it.
- The owner explicitly asks to re-onboard or update site identity.

## Idempotency check (run first)

Read `site.config.ts`. If `siteConfig.name` is anything other than the literal string `'Site Name'`, this repo is already onboarded. Ask the owner:

> "It looks like this site is already set up as {siteConfig.name}. Do you want to (a) update specific fields, or (b) start over and re-run the full interview?"

If (a): skip directly to the validation + rendering steps for the field they want to change.
If (b): proceed with the full interview, overwriting `site.config.ts`.

## The OnboardConfig shape

```ts
type OnboardConfig = {
  siteName: string; // 'Jane Doe Art'
  packageName: string; // 'jane-doe-art' (slugified)
  ownerName: string;
  ownerEmail: string;
  tagline: string;
  siteUrl: string; // defaults to 'https://example.com'
  accentHex: string; // /^#[0-9a-f]{6}$/i
  shape: 'personal' | 'small-business' | 'creative-showcase';
  techLead: { name: string; contact: string };
  // Derived for page.tsx rendering:
  heroHeadline: string;
  heroSubhead: string;
  heroCtaLabel: string;
};
```

## The interview — five rounds, one question per round

### Round 1: Who you are

Ask, exactly:

> "First question: what is your name, and what email should owners use to reach you about the site?"

Wait for the answer. Extract `ownerName` and `ownerEmail`. Validate the email matches a basic email shape (something `@` something `.` something). If invalid, ask once more, then move on.

### Round 2: What the site is for

Ask, exactly:

> "What kind of site is this? (a) personal — a portfolio or about-me page; (b) small-business — a single-page promo for a local business; or (c) creative-showcase — a gallery for art, photography, or design."

Extract `shape` as one of `'personal' | 'small-business' | 'creative-showcase'`. If the owner picks something else (e.g. "blog"), explain that blog is an opt-in recipe added later, and ask them to choose one of the three for the base template.

### Round 3: Existing site or inspiration?

Ask, exactly:

> "Do you (a) have an existing site I can read for tone, (b) have an inspiration site you want to model this on, or (c) want to start with blank placeholder copy?"

Branch:

**(a) Existing site URL.** Ask for the URL. Fetch it (read-only, no scraping of images or logos). Summarise the sections you see. Ask which sections the owner wants on the new home page. Extract `heroHeadline`, `heroSubhead`, `heroCtaLabel` from the answers. Do not copy images, brand assets, or trademarked phrases — if the existing site uses a copyrighted line, ask the owner before reusing it.

**(b) Inspiration URL.** Same as (a), but make clear you are using the structure as inspiration, not copying copy verbatim. Propose a `heroHeadline` and `heroSubhead` written in the owner's voice (which you will confirm later in round 4 via tagline). Ask the owner to approve.

**(c) Start blank.** Use the placeholder copy for the chosen `shape`:

```text
personal:
  heroHeadline: "{ownerName}"
  heroSubhead: "Edit this line in src/app/page.tsx."
  heroCtaLabel: "Say hi"

small-business:
  heroHeadline: "{siteName}"
  heroSubhead: "Edit this line in src/app/page.tsx."
  heroCtaLabel: "Get in touch"

creative-showcase:
  heroHeadline: "{siteName}"
  heroSubhead: "Edit this line in src/app/page.tsx."
  heroCtaLabel: "View work"
```

### Round 4: Site identity

Ask, exactly:

> "What is the site called, what is a one-line tagline, and what accent colour do you want? (Colour as a hex like #3b82f6.)"

Extract `siteName`, `tagline`, `accentHex`. Validate `accentHex` matches `/^#[0-9a-f]{6}$/i`. If invalid, ask once more. Compute `packageName` as the slugified `siteName` (lowercase, replace non-alphanumeric with `-`, collapse runs, trim leading/trailing `-`).

If round 3 was branch (b) and the owner did not give a tagline at that point, use the owner's tagline here as the source for both the home subhead and `site.config.ts.tagline`.

### Round 5: Tech support

Ask, exactly:

> "Last question: who is your tech lead, and what is the best way for you to reach them? (If you don't have one and Sabir is your tech lead, just say 'Sabir' and I'll use his contact info.)"

If the owner says "Sabir" / "default" / "use the default", set `techLead = { name: 'Sabir Salah', contact: 'sabirmgds@gmail.com' }`. Otherwise extract the name and contact verbatim.

## Validation

Before writing any file, validate the full `OnboardConfig`:

- `siteName` non-empty, <= 60 chars
- `packageName` matches `/^[a-z0-9][a-z0-9-]*[a-z0-9]$/`
- `ownerEmail` matches a basic email shape
- `tagline` non-empty, <= 160 chars
- `accentHex` matches `/^#[0-9a-f]{6}$/i`
- `shape` is one of the three allowed values
- `techLead.name` and `techLead.contact` non-empty

If any validation fails, return to the relevant round and re-ask once. If still invalid, stop and tell the owner what's wrong; do not write files with bad data.

`siteUrl` defaults to `'https://example.com'`. The tech lead updates it post-DNS.

## Files to write

Render templates with `{{var}}` substitution using the validated `OnboardConfig`. Write the rendered output to the destination path.

| Source template                | Destination           | Notes                                                                            |
| ------------------------------ | --------------------- | -------------------------------------------------------------------------------- |
| `templates/site.config.ts.tpl` | `site.config.ts`      | Substitutes `siteName`, `tagline`, `ownerEmail`, `siteUrl`, `accentHex`, `shape` |
| `templates/layout.tsx.tpl`     | `src/app/layout.tsx`  | No `{{var}}` substitutions — overwrite as-is                                     |
| `templates/globals.css.tpl`    | `src/app/globals.css` | Substitutes `accentHex`                                                          |
| `templates/page.tsx.tpl`       | `src/app/page.tsx`    | Substitutes `heroHeadline`, `heroSubhead`, `heroCtaLabel`, `ownerEmail`          |
| `templates/SUPPORT.md.tpl`     | `SUPPORT.md`          | Substitutes `techLeadName`, `techLeadContact`                                    |
| `templates/README.md.tpl`      | `README.md`           | Substitutes `siteName`                                                           |

Additionally, update `package.json` `"name"` field to `packageName`. Do this with a JSON-safe edit: read, parse, set `name`, write — do not text-replace.

## Narrow workflow edits (image name only)

The two GitHub Actions workflows ship with `IMAGE_NAME: site-template` as a sentinel. Substitute the literal line `IMAGE_NAME: site-template` with `IMAGE_NAME: {packageName}` in each file:

| File                                   | Edit                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------ |
| `.github/workflows/deploy-preprod.yml` | Replace the single line `IMAGE_NAME: site-template` with `IMAGE_NAME: <packageName>` |
| `.github/workflows/deploy-prod.yml`    | Same replacement                                                                     |

This is the only change `/onboard` makes to anything under `.github/`. Do not touch any other line in either file. Do not change permissions, triggers, jobs, or steps. If the literal sentinel `IMAGE_NAME: site-template` is missing (workflow already onboarded, or the file diverged), stop and tell the owner you cannot safely substitute.

Do not run `pnpm install`. Do not run `git commit`. Do not run `gh repo create`. Do not run any `gcloud` command. Do not touch `Dockerfile`, `scripts/`, `.claude/rules/`, `next.config.ts`, or any file under `.github/` other than the two `IMAGE_NAME` lines above.

## After writing

1. Run `pnpm typecheck` to confirm the rendered files compile.
2. Run `pnpm lint` to confirm style is clean.
3. Tell the owner, in plain language, what changed:

> "I've set up your site. Your home page now says '{heroHeadline}'. The accent colour is {accentHex}. The site is called {siteName}.
>
> To finish setup:
>
> 1. Run `pnpm install` (one time only).
> 2. Run `pnpm dev` and open http://localhost:3000 to see your site.
> 3. When it looks good, commit your changes (`git add . && git commit -m "chore: onboard"`).
> 4. Send your tech lead this message: 'I've finished onboarding for {siteName}. Please run the GCP bootstrap and tell me the preprod URL.'"

Do not commit the changes yourself. Do not push. Do not send any message to the tech lead — give the owner the message text and let them send it.

## Out of scope for /onboard

- `pnpm install` (the owner runs it next).
- `git` operations of any kind.
- Any GCP, GitHub, DNS, or secret operation. Those belong to the tech lead and `docs/deploy-runbook.md`.
- Applying any `.claude/extensions/` recipe. Onboarding is identity + copy + placeholders only.
- Inventing copy beyond what the owner provided. If the owner did not give you something for a section, leave a TODO and ask, do not fill it in.
