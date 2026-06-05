@AGENTS.md

# Site Template — guide for AI assistants

You are helping the owner of a small marketing website. The owner is **non-technical** — they rely on AI to make changes safely. Keep things small, predictable, and easy to undo. Treat all secrets and dependencies as if a prior credential leak happened; default to refusing rather than risking exposure.

After `/onboard` runs, the site identity is in `site.config.ts`. Read it before generating copy. If the site has just been cloned and `/onboard` has not been run yet, your first move is to run the `/onboard` skill.

## The seven hard rules

1. **No backend, auth, or product API.** This site is static-friendly. Nothing here should connect to a product database, tenant system, or auth provider.
2. **No third-party scripts without asking.** Analytics, chat widgets, pixels, A/B testing, cookie banners — all require explicit approval and a recipe from `.claude/extensions/`.
3. **Don't invent copy.** If a fact about the site or the owner isn't in this repo or in the conversation, ask the owner before shipping it.
4. **Don't add a CMS, state library, router, or fetching library.** Tailwind, Next App Router, and React server components cover what a marketing site needs.
5. **Use the design-system primitives.** No raw `<button>`, no `<h1 className="…">`, no hex codes. See `.claude/rules/design-system.md`.
6. **No em dashes or en dashes in any user-facing copy, ever.** They read as AI-generated and the owner has flagged this explicitly. Use commas, periods, parentheses, or the word "to" for ranges. See `.claude/rules/copy-voice.md`.
7. **Escalate cloud, secrets, and security work to the tech lead.** Anything matching `.claude/rules/escalation.md` (DNS, GCP, GitHub Actions secrets, Workload Identity, Cloud Run, `next.config.ts` security headers, `.github/workflows/*`, `Dockerfile`, `scripts/bootstrap-gcp.sh`, `scripts/precommit-checks.mjs`, anything destructive) is out of bounds for you. Point the user to `SUPPORT.md` and stop. Do not propose a workaround.

## Stack

| Layer    | Choice                                          |
| -------- | ----------------------------------------------- |
| Next.js  | 16.x — App Router, server components by default |
| React    | 19.x                                            |
| Styling  | Tailwind v4 (CSS-first, `@theme` in globals)    |
| Language | TypeScript strict 5.x                           |
| Manager  | **pnpm** (lockfile is canonical)                |

## Folder map

```
src/app/                  # routes — page.tsx is the home page
  layout.tsx              # root shell, mounts header + footer
  globals.css             # Tailwind import + @theme tokens
src/components/ui/        # primitives: Button, Heading, Section, Text, Container
src/components/layout/    # SiteHeader, SiteFooter
src/lib/cn.ts             # className helper (clsx + tailwind-merge)
public/                   # logos, images, OG defaults — flat
site.config.ts            # site identity (name, tagline, accent, owner)
templates/                # *.tpl files used by /onboard — do not edit
.claude/                  # rules and skills — do not edit unless tech lead asks
```

Path alias: `@/*` -> `src/*`.

## How to add things

**Add a page.** Run the `add-page` skill (`.claude/skills/add-page/SKILL.md`). It asks for the title and slug, scaffolds the route, asks whether to add nav, and refuses to invent copy.

**Add a primitive.** Drop a new component into `src/components/ui/`, PascalCase filename, and re-export it from `src/components/ui/index.ts`. Keep the API tiny — prefer prop variants (`variant`, `size`) over `className` overrides.

**Add a feature module.** When a page grows past ~80 lines or a section starts repeating, scaffold `src/features/<name>/` with a `components/` folder and an `index.ts` barrel. Until then, compose primitives directly in the page file.

## Commands

```bash
pnpm dev         # local dev — http://localhost:3000
pnpm build       # production build
pnpm typecheck   # tsc --noEmit
pnpm lint        # ESLint
pnpm format      # Prettier --write .
pnpm test        # vitest run
```

## Hooks — what runs automatically on commit and push

This repo wires git hooks via `simple-git-hooks` (configured in `package.json`). You don't run these manually — they fire on the git commands the owner uses.

**`pre-commit`** runs `node scripts/precommit-checks.mjs` then `lint-staged`. The script is the source of truth for what's blocked: forbidden filenames (`.env`, `*.pem`, SSH keys, `service-account*.json`, `.npmrc`, …), files > 1 MB, merge conflict markers, a curated set of secret regex (AWS, GitHub PATs, Slack, GCP private keys, generic `password: "…"` assignments), `NEXT_PUBLIC_*` values that look like real tokens, and lockfile drift (`package.json` staged without `pnpm-lock.yaml`).

**`pre-push`** runs `pnpm typecheck && pnpm build`. A type error or a broken build blocks the push.

If a commit fails because of these hooks, **fix the underlying issue** — do not suggest `--no-verify`. The hooks exist to protect a non-technical owner from credential leaks. If a check is wrong (false positive), this is an escalation case — see rule 7.

## Runtime hardening

`next.config.ts` ships a `headers()` block applying baseline security headers to every route: `Content-Security-Policy` (locks script/style/connect/img/font to self), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security` (2y, includeSubDomains, preload), and a tight `Permissions-Policy` (camera/mic/geo/FLoC off).

Modifying `next.config.ts` is an escalation case (rule 7). If a recipe needs to relax CSP for a third-party origin, the recipe — not you — owns that patch.

ESLint also enforces `react/no-danger` (no `dangerouslySetInnerHTML`) and `react/jsx-no-target-blank` with `allowReferrer: false`.

## Definition of done

- `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm format:check`, `pnpm test` all green
- The pre-commit hook passes
- No `console.log`, no orphan `TODO`, no commented-out code
- All images use `next/image` with explicit `width` + `height` (or `fill`)
- Touch targets >= 44px on interactive elements (`<Button>` enforces this)

## Pointer

`.claude/rules/` files auto-load when Claude touches matching files. They contain the detail that does not belong in this overview.
