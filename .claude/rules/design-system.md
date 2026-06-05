---
description: Primitives and composition for every page in the site.
auto_load_on:
  - 'src/components/**/*.{ts,tsx}'
  - 'src/app/**/*.tsx'
---

# Design system — primitives and composition

Loaded when Claude touches anything that renders. Three rules: **compose
primitives**, **don't duplicate**, **promote when reused**.

## Primitives (`@/components/ui`)

- `<Heading level={1 | 2 | 3}>` — semantic + styled headings. Pick a
  different `level` instead of overriding the type scale via `className`.
- `<Text variant={body | lead | caption} tone={default | muted | inverse}>` —
  all paragraph copy. Don't wrap with another `<p>` or override font-size.
- `<Button variant={primary | secondary | ghost} size={sm | md | lg} href?>` —
  all CTAs. Renders as `<button>` or `<Link>` based on `href`. Don't drop
  down to a raw `<a>` or `<button>`.
- `<Container size={sm | md | lg}>` — page-width wrapper. Don't build a
  custom `max-w-…` div.
- `<Section tone={default | muted | inverse}>` — vertical-rhythm wrapper.
  Don't pile `py-20` on a div instead.

Always import via the barrel: `import { Button } from '@/components/ui'`.

## Layout (`@/components/layout`)

`<SiteHeader>` and `<SiteFooter>` are mounted once in
`src/app/layout.tsx`. Don't re-render them in pages.

## Composition pattern

```tsx
import { Container, Heading, Section, Text } from '@/components/ui';
import { siteConfig } from '@/site.config';

export const metadata = { title: 'About', description: `About ${siteConfig.name}.` };

export default function AboutPage() {
  return (
    <Section>
      <Container>
        <Heading level={1}>About us</Heading>
        <Text variant="lead" tone="muted">
          One short paragraph the owner approved.
        </Text>
      </Container>
    </Section>
  );
}
```

## Promotion rule

If you write a primitive that doesn't exist yet (e.g. `<Card>`, `<Badge>`,
`<Input>`), add it to `src/components/ui/` and export from
`src/components/ui/index.ts`. Don't inline the styling.

If a section repeats across two pages, lift it into a shared component
and import it in both places. Don't copy-paste.

## Anti-patterns (PR rejection-worthy)

- Raw `<h1 className="text-4xl …">` (use `<Heading>`)
- Raw `<button className="rounded-full …">` (use `<Button>`)
- Raw `<a href="…">` for CTAs (use `<Button href>`)
- Inline width wrappers (use `<Container>`)
- Inline `bg-[#xxxxxx]` colours (use a Tailwind colour class)
- Importing a primitive directly (`@/components/ui/Button`) — go via the
  barrel
- Client components (`'use client'`) where a server component would do
- Restyling primitives via `className` overrides instead of extending the API
