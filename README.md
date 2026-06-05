# BULK Protocol

This is the source code for BULK Protocol. You do not need to be a developer to edit this site — Claude Code handles the technical parts. Read this file when you want to change something.

## One-time install

You only run this once, when you first clone the repo onto a computer.

```bash
pnpm install
```

## Daily commands

```bash
pnpm dev         # see the site at http://localhost:3000
pnpm build       # build for production (your tech lead's deploys do this for you)
pnpm typecheck   # type-check the code
pnpm lint        # check for code mistakes
```

## How to change the home page text

Open `src/app/page.tsx`. Edit the text between the JSX tags. Save the file. Your browser refreshes automatically. Commit when you are happy.

If you want Claude to help, say: "Edit the home page to say X."

## How to add an image

Drop the image into `public/`. Reference it from a page like `<Image src="/your-file.png" width={1200} height={800} alt="…" />`.

If you want Claude to help: "Add this image to the home page" and drag the file in.

## How to add a new page

Say to Claude: "Add a new page called Services." Claude runs the `add-page` skill and walks you through it.

## What these files are for

| File | What it is |
| --- | --- |
| `ONBOARD.md` | One-time setup prompt. After onboard, ignore. |
| `README.md` | Daily operator guide (this file). |
| `SUPPORT.md` | Your tech lead's contact info and when to use it. |
| `CLAUDE.md` | What Claude reads before helping you. Do not edit unless your tech lead asks. |
| `AGENTS.md` | Same idea, for other AI tools. Do not edit. |
| `site.config.ts` | Your site name, tagline, colour, owner email. Safe to edit by hand. |
| Everything else | Your tech lead's surface. Do not edit. Ask Claude or your tech lead. |

## "How do I ask AI for help?"

Open Claude Code in this folder. Paste:

> I want to change [thing]. Read `CLAUDE.md` first, then walk me through it.

That's it. Claude reads the rules and the site config and helps you safely.

## If a commit is blocked

The pre-commit hook checks for forbidden files (secrets, large files, merge conflict markers). If it blocks your commit, **do not bypass it**. Read the error message, fix the file, try again. If you do not understand the message, open `SUPPORT.md` and contact your tech lead.

## If something looks wrong

Try in order:

1. `pnpm typecheck` — find type errors
2. `pnpm lint` — find code style errors
3. `pnpm build` — find build errors

If you still cannot figure it out, open `SUPPORT.md`. **Do not** experiment with `gcloud`, GitHub Actions, or the deploy workflows on your own — that is a tech-lead surface.

## Deploy

Your tech lead set this up. Push to `main` and the preprod URL appears in the GitHub Actions tab. Ask your tech lead to promote to prod when you are ready.
