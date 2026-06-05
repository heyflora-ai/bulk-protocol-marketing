---
name: add-page
description: Scaffold a new route in src/app. Asks for title and slug, creates a server-component page composed of the design system primitives, optionally adds it to SiteHeader navigation, and refuses to invent copy.
---

# /add-page

## What this skill does

Creates a new route at `src/app/<slug>/page.tsx` using only the existing primitives. Optionally adds the route to `SiteHeader` navigation. Does not invent copy.

**This skill is rigid.** Validate inputs, write files, no cloud work, no recipes.

## Inputs

Ask the owner:

> "What is the page title, and what URL slug should it have? (I will auto-suggest a kebab-case slug from the title.)"

Extract:

- `pageTitle` — the human title (e.g. "About Us").
- `slug` — kebab-case URL slug (e.g. `about-us`). Auto-suggest from `pageTitle` by lowercasing and replacing non-alphanumeric runs with `-`. The owner can override.

Validate:

- `pageTitle` non-empty, <= 60 chars.
- `slug` matches `/^[a-z0-9][a-z0-9-]*[a-z0-9]$/` and is not one of the reserved Next.js segments (`api`, `_next`, `_error`).
- `src/app/<slug>/` must not already exist. If it does, stop and tell the owner the page already exists.

## File to create

Write `src/app/<slug>/page.tsx`:

```tsx
import type { Metadata } from 'next';
import { Container, Heading, Section, Text } from '@/components/ui';

export const metadata: Metadata = {
  title: '{{pageTitle}}',
};

export default function {{pascalCaseSlug}}Page() {
  return (
    <Section>
      <Container size="md">
        <Heading level={1}>{{pageTitle}}</Heading>
        {/* TODO: ask the owner for body copy and replace this comment with a <Text> block. */}
      </Container>
    </Section>
  );
}
```

Substitutions:

- `{{pageTitle}}` — the human title.
- `{{pascalCaseSlug}}` — PascalCase of the slug (e.g. `about-us` -> `AboutUs`). Used as the component name.

After writing, ask the owner:

> "I have created the page with the title and a placeholder. What should the body copy say?"

Wait for the answer. Replace the `{/* TODO: ... */}` comment with one or more `<Text>` blocks using the owner's words. **Do not invent copy.** If the owner says "you write it" or "make something up", refuse — point them at `.claude/rules/copy-voice.md` rule 3.

## Optional: add to navigation

Ask:

> "Do you want this page to appear in the site header navigation?"

If yes, modify `src/components/layout/SiteHeader.tsx`:

- Add a nav element after the home link.
- The seed `SiteHeader` has the comment `{/* Navigation seam: the add-page skill adds nav links here. */}` — replace that comment with the first nav block, or add the new link to an existing nav block if one already exists.

Example transformation (first nav link being added):

Before:

```tsx
<Container size="lg" className="flex h-16 items-center justify-between gap-6">
  <Link href="/" ...>{siteConfig.name}</Link>
  {/* Navigation seam: the add-page skill adds nav links here. */}
</Container>
```

After:

```tsx
<Container size="lg" className="flex h-16 items-center justify-between gap-6">
  <Link href="/" ...>{siteConfig.name}</Link>
  <nav aria-label="Main" className="flex items-center gap-6">
    <Link
      href="/about-us"
      className="text-foreground hover:text-accent text-sm font-medium tracking-tight transition-colors"
    >
      About Us
    </Link>
  </nav>
</Container>
```

For subsequent nav links, just append a `<Link>` inside the existing `<nav>`.

## After writing

Run `pnpm typecheck` to confirm the new route compiles. If it fails, stop and report the error — do not patch silently.

Tell the owner:

> "I've created `/{slug}`. Run `pnpm dev` to see it at http://localhost:3000/{slug}. When you're happy, commit (`git add . && git commit -m 'feat: add {slug} page'`)."

## Out of scope

- New primitives. Compose only `Section`, `Heading`, `Text`, `Container`, `Button`. If you need `<Card>` or `<Input>`, that is a recipe (see `.claude/extensions/`), not this skill.
- Recipes. Do not apply any `.claude/extensions/` recipe.
- Inventing copy. See rule above.
- Any `git` operation. Tell the owner what to commit; do not commit yourself.
