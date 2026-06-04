# Site template — app seed + AI guardrails + receiver surface — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the immutable seed of the generic site template — a bare Next.js 16 / React 19 / Tailwind v4 landing page with hardened security defaults, ported design-system primitives, the full AI guardrails layer (CLAUDE.md, AGENTS.md, three rules), the `/onboard` and `/add-page` skills with their template files, and the three receiver-facing docs (ONBOARD.md, README.md seed, SUPPORT.md seed). After this plan, an owner with only the repo URL can clone, run `/onboard`, get a lint-clean buildable repo, and edit copy without touching anything dangerous. The deploy layer (workflows, bootstrap-gcp.sh) and the extensions library are out of scope for this plan and will be covered in plans B and C.

**Architecture:** One repo, three layers in the same codebase. App layer ships generic primitives (Button, Heading, Section, Text, Container), generic semantic Tailwind tokens with an `--color-accent` slot that `/onboard` writes, a hardened `next.config.ts` with the HeyFlora CSP/HSTS/Permissions-Policy header set, and a multi-stage Dockerfile producing a `next/standalone` image. AI guardrails layer ships the seven-rule `CLAUDE.md`, a thin `AGENTS.md`, and three rule files (design-system, copy-voice, escalation) where escalation is glob-scoped to dangerous paths. The `/onboard` skill walks a five-round interview, builds a typed `OnboardConfig`, validates it, and renders six placeholder files from `templates/*.tpl` using `{{var}}` substitution — no free-text find-and-replace. The receiver surface (ONBOARD.md, README.md, SUPPORT.md) is the only documentation a non-technical owner reads.

**Tech Stack:** Next.js 16.2.6 (App Router, server components), React 19.2.4, Tailwind v4 (CSS-first `@theme`), TypeScript 5.x strict, pnpm 10.33.2, Node.js 22, vitest 4 + jsdom for component smoke tests, simple-git-hooks + lint-staged for the precommit fence, prettier + eslint-config-next for formatting and lint.

**Source repo for ports:** `/Users/sabirsalah/Desktop/projects/30x/heyflora-website`. When a step says "port from heyflora," that is the source path. Always strip HeyFlora-specific identifiers (`heyflora`, `cognac`, `espresso`, `linen`, `saddle`, `bone`, `mushroom`, founder references, Turnstile, GA4, Buttondown, the knowledge-index build) when porting.

---

## File map

App layer:

- Create: `package.json`, `pnpm-workspace.yaml`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `.gitignore`, `.nvmrc`, `.prettierrc`, `.prettierignore`, `.dockerignore`, `next-env.d.ts` (auto-generated)
- Create: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`
- Create: `src/components/ui/Button.tsx`, `src/components/ui/Heading.tsx`, `src/components/ui/Section.tsx`, `src/components/ui/Text.tsx`, `src/components/ui/Container.tsx`, `src/components/ui/index.ts`
- Create: `src/components/layout/SiteHeader.tsx`, `src/components/layout/SiteFooter.tsx`
- Create: `src/lib/cn.ts`
- Create: `site.config.ts`
- Create: `public/favicon.svg`, `public/og-default.png`
- Create: `Dockerfile`
- Create: `scripts/precommit-checks.mjs`
- Create: `src/components/ui/Button.test.tsx`, `tests/precommit-checks.test.ts`

Guardrails layer:

- Create: `CLAUDE.md`, `AGENTS.md`
- Create: `.claude/rules/design-system.md`, `.claude/rules/copy-voice.md`, `.claude/rules/escalation.md`
- Create: `.claude/skills/onboard/SKILL.md`, `.claude/skills/add-page/SKILL.md`

Template files:

- Create: `templates/site.config.ts.tpl`, `templates/SUPPORT.md.tpl`, `templates/README.md.tpl`, `templates/page.tsx.tpl`, `templates/layout.tsx.tpl`, `templates/globals.css.tpl`

Receiver-facing surface:

- Create: `ONBOARD.md`, `README.md`, `SUPPORT.md`

---

### Task 1: Bootstrap pnpm + TypeScript + Next.js 16 shell

**Files:**

- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.json`
- Create: `.gitignore`
- Create: `.nvmrc`
- Create: `.prettierrc`
- Create: `.prettierignore`
- Create: `.dockerignore`

- [ ] **Step 1: Write `package.json`**

Create `package.json` with the seed dependency set (no `gray-matter`, no `marked`, no knowledge-index step, no `setup-buttondown.sh` script). The `build` is plain `next build`.

```json
{
  "name": "site-template",
  "version": "0.1.0",
  "private": true,
  "packageManager": "pnpm@10.33.2",
  "engines": {
    "node": ">=22"
  },
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "lint:fix": "eslint --fix",
    "typecheck": "tsc --noEmit",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "test": "vitest run",
    "test:watch": "vitest",
    "prepare": "simple-git-hooks",
    "precommit:checks": "node scripts/precommit-checks.mjs"
  },
  "dependencies": {
    "clsx": "^2.1.1",
    "next": "16.2.6",
    "react": "19.2.4",
    "react-dom": "19.2.4",
    "tailwind-merge": "^3.5.0"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "@vitejs/plugin-react": "^6.0.1",
    "eslint": "^9",
    "eslint-config-next": "16.2.6",
    "jsdom": "^29.1.1",
    "lint-staged": "^15.5.2",
    "prettier": "^3.8.3",
    "prettier-plugin-tailwindcss": "^0.8.0",
    "sharp": "^0.34.5",
    "simple-git-hooks": "^2.13.1",
    "tailwindcss": "^4",
    "tsx": "^4.21.0",
    "typescript": "^5",
    "vitest": "^4.1.6"
  },
  "simple-git-hooks": {
    "pre-commit": "pnpm precommit:checks && pnpm exec lint-staged",
    "pre-push": "pnpm typecheck && pnpm build"
  },
  "lint-staged": {
    "*.{ts,tsx,js,mjs,cjs}": ["eslint --fix", "prettier --write"],
    "*.{json,md,mdx,css,yaml,yml}": ["prettier --write"]
  }
}
```

- [ ] **Step 2: Write `pnpm-workspace.yaml`**

```yaml
packages: []
```

(Empty workspace so pnpm treats this as a single-package repo with the option to add packages later without restructuring.)

- [ ] **Step 3: Write `tsconfig.json`**

Identical to the HeyFlora tsconfig — strict mode, `@/*` -> `src/*` alias, Next.js plugin.

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.mts"
  ],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 4: Write `.gitignore`**

```
# deps
node_modules/

# build output
.next/
out/
build/
dist/
*.tsbuildinfo
next-env.d.ts

# logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*

# env
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# misc
.DS_Store
*.pem
.idea/
.vscode/
.vercel/
coverage/
.generated/
```

- [ ] **Step 5: Write `.nvmrc`**

```
22
```

- [ ] **Step 6: Write `.prettierrc`**

```json
{
  "singleQuote": true,
  "semi": true,
  "trailingComma": "all",
  "printWidth": 100,
  "tabWidth": 2,
  "plugins": ["prettier-plugin-tailwindcss"]
}
```

- [ ] **Step 7: Write `.prettierignore`**

```
node_modules/
.next/
out/
build/
dist/
coverage/
.generated/
pnpm-lock.yaml
public/
```

- [ ] **Step 8: Write `.dockerignore`**

```
node_modules
.next
.git
.github
docs
tests
.claude
templates
*.md
.gitignore
.nvmrc
.prettierrc
.prettierignore
eslint.config.mjs
vitest.config.ts
```

- [ ] **Step 9: Install dependencies and verify lockfile generation**

Run: `pnpm install`
Expected: lockfile generated at `pnpm-lock.yaml`, no errors, no warnings about missing peer deps that block install.

- [ ] **Step 10: Commit**

```bash
git add package.json pnpm-workspace.yaml tsconfig.json .gitignore .nvmrc .prettierrc .prettierignore .dockerignore pnpm-lock.yaml
git commit -m "chore: bootstrap pnpm + typescript + next.js shell"
```

---

### Task 2: Tailwind v4 + minimal layout/page so dev server runs

**Files:**

- Create: `postcss.config.mjs`
- Create: `src/app/globals.css`
- Create: `src/app/layout.tsx`
- Create: `src/app/page.tsx`

- [ ] **Step 1: Write `postcss.config.mjs`**

```js
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};

export default config;
```

- [ ] **Step 2: Write `src/app/globals.css`**

Tailwind v4 CSS-first config. Generic semantic tokens. Accent slot will be overwritten by `/onboard` (this is the unrendered seed default).

```css
@import 'tailwindcss';

@theme {
  --color-background: oklch(0.98 0 0);
  --color-foreground: oklch(0.18 0 0);
  --color-surface: oklch(0.94 0 0);
  --color-muted: oklch(0.9 0 0);
  --color-muted-foreground: oklch(0.45 0 0);
  --color-border: oklch(0.85 0 0);
  --color-accent: oklch(0.55 0.15 250);
  --color-accent-foreground: oklch(0.98 0 0);

  --font-sans:
    ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial,
    sans-serif;
  --font-serif: ui-serif, Georgia, 'Times New Roman', serif;
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-background: oklch(0.16 0 0);
    --color-foreground: oklch(0.95 0 0);
    --color-surface: oklch(0.22 0 0);
    --color-muted: oklch(0.28 0 0);
    --color-muted-foreground: oklch(0.7 0 0);
    --color-border: oklch(0.32 0 0);
  }
}

html,
body {
  background-color: var(--color-background);
  color: var(--color-foreground);
  font-family: var(--font-sans);
}
```

- [ ] **Step 3: Write `src/app/layout.tsx`**

Minimal layout, no SiteHeader/SiteFooter yet (added in Task 5).

```tsx
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Site Name',
  description: 'One line about the site.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 4: Write `src/app/page.tsx`**

```tsx
export default function HomePage() {
  return (
    <main style={{ padding: '4rem 1.5rem' }}>
      <h1>Site Name</h1>
      <p>This is the seed template. Run the /onboard skill to personalise.</p>
    </main>
  );
}
```

- [ ] **Step 5: Run dev server and verify**

Run: `pnpm dev` (foreground, then ctrl-c after verification)
Expected: server starts on `http://localhost:3000`, returns 200, page renders the `<h1>Site Name</h1>`.

Quick check: `curl -s http://localhost:3000 | grep -c "Site Name"` should print `1` or higher.

- [ ] **Step 6: Run build and verify**

Run: `pnpm build`
Expected: build succeeds, `.next/standalone/server.js` exists, no errors.

- [ ] **Step 7: Commit**

```bash
git add postcss.config.mjs src/app/globals.css src/app/layout.tsx src/app/page.tsx
git commit -m "feat: add tailwind v4 + minimal app shell"
```

---

### Task 3: Design system primitives + cn helper

**Files:**

- Create: `src/lib/cn.ts`
- Create: `src/components/ui/Button.tsx`
- Create: `src/components/ui/Heading.tsx`
- Create: `src/components/ui/Section.tsx`
- Create: `src/components/ui/Text.tsx`
- Create: `src/components/ui/Container.tsx`
- Create: `src/components/ui/index.ts`

- [ ] **Step 1: Write `src/lib/cn.ts`**

```ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

- [ ] **Step 2: Write `src/components/ui/Button.tsx`**

Ported from heyflora `src/components/ui/button.tsx`, with brand colour names (`espresso`, `linen`, `cognac`, `saddle`, `bone`, `mushroom`) replaced with the generic semantic tokens defined in `globals.css`. Note: PascalCase filename as specified in the design spec.

```tsx
import Link from 'next/link';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center rounded-full font-medium tracking-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:pointer-events-none';

const variants: Record<Variant, string> = {
  primary: 'bg-foreground text-background hover:bg-foreground/90',
  secondary: 'bg-surface text-foreground hover:bg-muted',
  ghost: 'bg-transparent text-foreground hover:text-accent',
};

const sizes: Record<Size, string> = {
  sm: 'h-11 px-5 text-sm',
  md: 'h-12 px-6 text-base',
  lg: 'h-14 px-8 text-base',
};

type CommonProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
};

type ButtonAsButton = CommonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & {
    href?: undefined;
  };

type ButtonAsLink = CommonProps &
  Omit<React.ComponentProps<typeof Link>, 'className' | 'children' | 'href'> & {
    href: string;
  };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

export function Button({ variant = 'primary', size = 'md', className, ...props }: ButtonProps) {
  const classes = cn(base, variants[variant], sizes[size], className);
  if ('href' in props && props.href) {
    const { href, ...rest } = props;
    return <Link href={href} className={classes} {...rest} />;
  }
  return <button className={classes} {...(props as ButtonAsButton)} />;
}
```

Touch target enforcement: smallest size is `h-11` (44px), matching the spec's accessibility floor.

- [ ] **Step 3: Write `src/components/ui/Heading.tsx`**

Ported from heyflora. Uses `--font-serif`.

```tsx
import { cn } from '@/lib/cn';

type Level = 1 | 2 | 3;

const styles: Record<Level, string> = {
  1: 'font-serif text-5xl sm:text-6xl lg:text-7xl leading-[1.05] tracking-tight',
  2: 'font-serif text-3xl sm:text-4xl lg:text-5xl leading-[1.1] tracking-tight',
  3: 'font-serif text-xl sm:text-2xl leading-tight tracking-tight',
};

type HeadingProps = {
  level?: Level;
  className?: string;
  children: React.ReactNode;
};

export function Heading({ level = 1, className, children }: HeadingProps) {
  const Tag = `h${level}` as 'h1' | 'h2' | 'h3';
  return <Tag className={cn(styles[level], className)}>{children}</Tag>;
}
```

- [ ] **Step 4: Write `src/components/ui/Section.tsx`**

Ported from heyflora, brand colours generalised.

```tsx
import { cn } from '@/lib/cn';

type SectionProps = React.HTMLAttributes<HTMLElement> & {
  tone?: 'default' | 'muted' | 'inverse';
};

const tones: Record<NonNullable<SectionProps['tone']>, string> = {
  default: '',
  muted: 'bg-surface',
  inverse: 'bg-foreground text-background',
};

export function Section({ className, tone = 'default', ...props }: SectionProps) {
  return <section className={cn('py-14 sm:py-28', tones[tone], className)} {...props} />;
}
```

- [ ] **Step 5: Write `src/components/ui/Text.tsx`**

Ported from heyflora. The `subtle` tone (HeyFlora's `text-mushroom`) folds into `muted` for the seed.

```tsx
import { cn } from '@/lib/cn';

type Variant = 'body' | 'lead' | 'caption';
type Tone = 'default' | 'muted' | 'inverse';

const variants: Record<Variant, string> = {
  body: 'text-base leading-7',
  lead: 'text-lg sm:text-xl leading-8',
  caption: 'text-sm leading-6',
};

const tones: Record<Tone, string> = {
  default: 'text-foreground',
  muted: 'text-muted-foreground',
  inverse: 'text-background',
};

type TextProps = React.HTMLAttributes<HTMLParagraphElement> & {
  variant?: Variant;
  tone?: Tone;
};

export function Text({ variant = 'body', tone = 'default', className, ...props }: TextProps) {
  return <p className={cn(variants[variant], tones[tone], className)} {...props} />;
}
```

- [ ] **Step 6: Write `src/components/ui/Container.tsx`**

Verbatim port from heyflora (already generic).

```tsx
import { cn } from '@/lib/cn';

type ContainerProps = React.HTMLAttributes<HTMLDivElement> & {
  size?: 'sm' | 'md' | 'lg';
};

const sizes: Record<NonNullable<ContainerProps['size']>, string> = {
  sm: 'max-w-3xl',
  md: 'max-w-5xl',
  lg: 'max-w-7xl',
};

export function Container({ className, size = 'md', ...props }: ContainerProps) {
  return <div className={cn('mx-auto w-full px-6 sm:px-8', sizes[size], className)} {...props} />;
}
```

- [ ] **Step 7: Write `src/components/ui/index.ts`**

```ts
export { Button, type ButtonProps } from './Button';
export { Container } from './Container';
export { Heading } from './Heading';
export { Section } from './Section';
export { Text } from './Text';
```

- [ ] **Step 8: Typecheck and lint pass**

Run: `pnpm typecheck && pnpm lint`
Expected: both green.

- [ ] **Step 9: Commit**

```bash
git add src/lib/cn.ts src/components/ui/
git commit -m "feat: add design system primitives"
```

---

### Task 4: Site config + layout + landing page wired to primitives

**Files:**

- Create: `site.config.ts`
- Modify: `src/app/layout.tsx`
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Write `site.config.ts`**

This is the unrendered seed. `/onboard` will overwrite it.

```ts
export const siteConfig = {
  name: 'Site Name',
  tagline: 'One line about the site.',
  ownerEmail: 'owner@example.com',
  url: 'https://example.com',
  accentHex: '#3b82f6',
  shape: 'personal' as 'personal' | 'small-business' | 'creative-showcase',
} as const;

export type SiteConfig = typeof siteConfig;
```

- [ ] **Step 2: Rewrite `src/app/layout.tsx` to read from siteConfig**

```tsx
import type { Metadata } from 'next';
import { siteConfig } from '@/site.config';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.tagline,
  metadataBase: new URL(siteConfig.url),
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.tagline,
    url: siteConfig.url,
    siteName: siteConfig.name,
    images: [{ url: '/og-default.png', width: 1200, height: 630 }],
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Rewrite `src/app/page.tsx` to use primitives**

```tsx
import { Container, Heading, Section, Text } from '@/components/ui';
import { siteConfig } from '@/site.config';

export default function HomePage() {
  return (
    <Section>
      <Container size="md" className="text-center">
        <Heading level={1}>{siteConfig.name}</Heading>
        <Text variant="lead" tone="muted" className="mt-6">
          {siteConfig.tagline}
        </Text>
      </Container>
    </Section>
  );
}
```

- [ ] **Step 4: Verify**

Note: layout.tsx now imports SiteHeader and SiteFooter — these are created in Task 5. Typecheck will fail until Task 5 is complete. Skip the check here.

- [ ] **Step 5: Commit**

```bash
git add site.config.ts src/app/layout.tsx src/app/page.tsx
git commit -m "feat: wire site.config into layout and home page"
```

---

### Task 5: Layout components (SiteHeader, SiteFooter) + public assets

**Files:**

- Create: `src/components/layout/SiteHeader.tsx`
- Create: `src/components/layout/SiteFooter.tsx`
- Create: `public/favicon.svg`
- Create: `public/og-default.png`

The seed `SiteHeader` carries no navigation — the `add-page` skill will add the first nav item later. The seed `SiteFooter` shows the site name, year, and owner email.

- [ ] **Step 1: Write `src/components/layout/SiteHeader.tsx`**

```tsx
import Link from 'next/link';
import { Container } from '@/components/ui';
import { siteConfig } from '@/site.config';

export function SiteHeader() {
  return (
    <header className="border-border/40 bg-background/85 sticky top-0 z-40 border-b backdrop-blur-md">
      <Container size="lg" className="flex h-16 items-center justify-between gap-6">
        <Link
          href="/"
          aria-label={`${siteConfig.name}, home`}
          className="text-foreground hover:text-accent text-base font-semibold tracking-tight transition-colors"
        >
          {siteConfig.name}
        </Link>
        {/* Navigation seam: the add-page skill adds nav links here. */}
      </Container>
    </header>
  );
}
```

- [ ] **Step 2: Write `src/components/layout/SiteFooter.tsx`**

```tsx
import { Container, Text } from '@/components/ui';
import { siteConfig } from '@/site.config';

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-border/40 border-t">
      <Container size="lg" className="flex flex-col items-start justify-between gap-2 py-8 sm:flex-row sm:items-center">
        <Text variant="caption" tone="muted">
          © {year} {siteConfig.name}
        </Text>
        <Text variant="caption" tone="muted">
          <a href={`mailto:${siteConfig.ownerEmail}`} className="hover:text-accent transition-colors">
            {siteConfig.ownerEmail}
          </a>
        </Text>
      </Container>
    </footer>
  );
}
```

- [ ] **Step 3: Write `public/favicon.svg`**

A plain coloured square in the accent colour (will be regenerated post-onboarding by the owner). For now ship a neutral blue square matching the seed `accentHex`.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#3b82f6"/></svg>
```

- [ ] **Step 4: Generate `public/og-default.png`**

A 1200x630 placeholder PNG. Use `sharp` (already a dependency) via a one-shot script. Run in the repo root:

```bash
node -e "import('sharp').then(s => s.default({ create: { width: 1200, height: 630, channels: 3, background: { r: 59, g: 130, b: 246 } } }).png().toFile('public/og-default.png'))"
```

Expected: `public/og-default.png` exists, ~few KB.

Verify: `file public/og-default.png` should report `PNG image data, 1200 x 630`.

- [ ] **Step 5: Typecheck, lint, build**

Run: `pnpm typecheck && pnpm lint && pnpm build`
Expected: all three green.

- [ ] **Step 6: Visual smoke test via dev server**

Run: `pnpm dev` (foreground)
Open `http://localhost:3000`. Expected: header with "Site Name" link, large serif "Site Name" heading, muted tagline, footer with year + owner email. No console errors.
Ctrl-c to stop.

- [ ] **Step 7: Commit**

```bash
git add src/components/layout/ public/favicon.svg public/og-default.png
git commit -m "feat: add SiteHeader, SiteFooter, public assets"
```

---

### Task 6: Hardened next.config.ts security headers

**Files:**

- Modify: `next.config.ts` (create — wasn't created in Task 1)

The HeyFlora `next.config.ts` ships a CSP that already allows Turnstile + GA4. The seed should drop those — recipes will re-add them when applied. Everything else (HSTS, X-Frame, X-Content-Type, Referrer-Policy, Permissions-Policy, `output: 'standalone'`) ports verbatim.

- [ ] **Step 1: Write `next.config.ts`**

```ts
import path from 'node:path';
import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV !== 'production';

// React dev mode uses eval() for callstack reconstruction; allow only in dev.
// Production CSP stays strict (no 'unsafe-eval').
const scriptSrc = `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`;

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      scriptSrc,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    key: 'Permissions-Policy',
    value:
      'camera=(), microphone=(), geolocation=(), interest-cohort=(), xr-spatial-tracking=()',
  },
];

const nextConfig: NextConfig = {
  // Self-contained server bundle in .next/standalone — required for the
  // Cloud Run container image (see Dockerfile).
  output: 'standalone',
  turbopack: { root: path.resolve(__dirname) },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
```

- [ ] **Step 2: Verify build passes with new config**

Run: `pnpm build`
Expected: green.

- [ ] **Step 3: Verify headers are served in dev**

Run: `pnpm dev` (background), then in another shell:

```bash
curl -sI http://localhost:3000 | grep -iE "content-security-policy|strict-transport|x-frame|x-content-type|referrer-policy|permissions-policy"
```

Expected: all six headers present. CSP includes `frame-ancestors 'none'` and `default-src 'self'`.

Kill dev server.

- [ ] **Step 4: Commit**

```bash
git add next.config.ts
git commit -m "feat: harden next.config with CSP, HSTS, security headers"
```

---

### Task 7: ESLint config with safety rules

**Files:**

- Create: `eslint.config.mjs`

- [ ] **Step 1: Write `eslint.config.mjs`**

Verbatim port from heyflora. Enforces `react/no-danger` (no `dangerouslySetInnerHTML`) and `react/jsx-no-target-blank` with `allowReferrer: false`.

```js
import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      'react/no-danger': 'error',
      'react/jsx-no-target-blank': ['error', { allowReferrer: false }],
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
]);

export default eslintConfig;
```

- [ ] **Step 2: Verify lint passes**

Run: `pnpm lint`
Expected: green.

- [ ] **Step 3: Commit**

```bash
git add eslint.config.mjs
git commit -m "feat: add eslint config with react safety rules"
```

---

### Task 8: Pre-commit checks script + simple-git-hooks wiring

**Files:**

- Create: `scripts/precommit-checks.mjs`
- Create: `tests/precommit-checks.test.ts`
- Create: `vitest.config.ts`

- [ ] **Step 1: Write `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

- [ ] **Step 2: Write `scripts/precommit-checks.mjs`**

Verbatim port from heyflora `scripts/precommit-checks.mjs` (this script is fully generic already — no HeyFlora-specific patterns). Use the exact content from `/Users/sabirsalah/Desktop/projects/30x/heyflora-website/scripts/precommit-checks.mjs`.

The expected length is 140 lines. The full content is the file referenced above; copy it byte-for-byte. Key behaviors it enforces:

- Forbidden filenames: `.env`, `.env.*` (except `.env.example`), `*.pem`, `*.key`, `*.p12`, `*.pfx`, SSH private keys, `service-account*.json`, `credentials*.json`, `.npmrc`.
- File size cap: 1 MB.
- Merge conflict markers in any staged text file.
- Secret regex set: AWS access key IDs, AWS secret keys, GCP/RSA/EC private key blocks, GitHub classic + fine-grained PATs, Slack tokens, generic `api[_-]?key|secret|token|password\s*[:=]\s*['"]…long-string…['"]`.
- `NEXT_PUBLIC_*` values that look like real tokens (high-entropy >= 24 chars).
- Lockfile drift: if `package.json` is staged but `pnpm-lock.yaml` is not, fail with a directive to run `pnpm install`.

- [ ] **Step 3: Write `tests/precommit-checks.test.ts`**

Smoke tests that spawn the script against a small fixture working tree and assert specific failures. The test stages content to a temp git repo, runs `node scripts/precommit-checks.mjs` from inside that repo, and inspects the stderr.

```ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const scriptPath = path.resolve(__dirname, '..', 'scripts', 'precommit-checks.mjs');

function makeRepo() {
  const dir = mkdtempSync(path.join(tmpdir(), 'precommit-test-'));
  execSync('git init -q', { cwd: dir });
  execSync('git config user.email test@test.test', { cwd: dir });
  execSync('git config user.name test', { cwd: dir });
  mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  cpSync(scriptPath, path.join(dir, 'scripts', 'precommit-checks.mjs'));
  return dir;
}

function run(repo: string) {
  return spawnSync('node', ['scripts/precommit-checks.mjs'], {
    cwd: repo,
    encoding: 'utf8',
  });
}

describe('precommit-checks', () => {
  let repo: string;

  beforeAll(() => {
    repo = makeRepo();
  });

  afterAll(() => {
    rmSync(repo, { recursive: true, force: true });
  });

  it('passes with a clean staged file', () => {
    writeFileSync(path.join(repo, 'a.ts'), 'export const a = 1;\n');
    execSync('git add a.ts', { cwd: repo });
    const result = run(repo);
    expect(result.status).toBe(0);
    execSync('git rm --cached a.ts', { cwd: repo });
  });

  it('blocks a staged .env file', () => {
    writeFileSync(path.join(repo, '.env'), 'SECRET=foo\n');
    execSync('git add -f .env', { cwd: repo });
    const result = run(repo);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/forbidden filename/);
    execSync('git rm --cached -f .env', { cwd: repo });
  });

  it('blocks a merge conflict marker', () => {
    writeFileSync(
      path.join(repo, 'b.md'),
      '<<<<<<< HEAD\nhi\n=======\nbye\n>>>>>>> branch\n',
    );
    execSync('git add b.md', { cwd: repo });
    const result = run(repo);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/merge conflict marker/);
    execSync('git rm --cached b.md', { cwd: repo });
  });

  it('blocks an AWS access key id', () => {
    writeFileSync(path.join(repo, 'c.ts'), 'const k = "AKIAIOSFODNN7EXAMPLE";\n');
    execSync('git add c.ts', { cwd: repo });
    const result = run(repo);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/AWS access key id/);
    execSync('git rm --cached c.ts', { cwd: repo });
  });

  it('blocks high-entropy NEXT_PUBLIC values', () => {
    writeFileSync(
      path.join(repo, 'd.ts'),
      'const x = "NEXT_PUBLIC_KEY = \\"abc123def456ghi789jkl012mno345pqr\\"";\n',
    );
    execSync('git add d.ts', { cwd: repo });
    const result = run(repo);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/NEXT_PUBLIC_/);
    execSync('git rm --cached d.ts', { cwd: repo });
  });

  it('blocks lockfile drift', () => {
    writeFileSync(path.join(repo, 'package.json'), '{"name":"x"}\n');
    execSync('git add package.json', { cwd: repo });
    const result = run(repo);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/pnpm-lock\.yaml/);
    execSync('git rm --cached package.json', { cwd: repo });
  });
});
```

- [ ] **Step 4: Run tests, expect 6 passing**

Run: `pnpm test`
Expected: 6 tests pass.

- [ ] **Step 5: Install simple-git-hooks**

Run: `pnpm exec simple-git-hooks`
Expected: prints "[OK] Successfully set the …" for `pre-commit` and `pre-push`. `.git/hooks/pre-commit` and `.git/hooks/pre-push` now exist.

- [ ] **Step 6: Verify pre-commit hook fires**

Stage a benign file, attempt commit, then revert.

```bash
echo "" >> README.md  # creates README.md if it doesn't yet exist; harmless either way
git add README.md
git -c hooks.allowoverride=false commit --dry-run -m "test"
# Expected: hook runs precommit-checks + lint-staged
git restore --staged README.md
git checkout -- README.md 2>/dev/null || rm -f README.md
```

- [ ] **Step 7: Commit**

```bash
git add scripts/precommit-checks.mjs tests/precommit-checks.test.ts vitest.config.ts
git commit -m "feat: add precommit-checks script and tests"
```

---

### Task 9: Primitive smoke test

**Files:**

- Create: `src/components/ui/Button.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button } from './Button';
```

Hmm — `@testing-library/react` was not added in Task 1. Add it now.

- [ ] **Step 2: Add testing-library dependencies**

```bash
pnpm add -D @testing-library/react @testing-library/jest-dom
```

Expected: `package.json` updated, `pnpm-lock.yaml` updated.

- [ ] **Step 3: Write `src/components/ui/Button.test.tsx`**

```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button } from './Button';

describe('Button', () => {
  it('renders as a <button> when no href is given', () => {
    render(<Button>Click</Button>);
    const el = screen.getByRole('button', { name: 'Click' });
    expect(el.tagName).toBe('BUTTON');
  });

  it('renders as an <a> when href is given', () => {
    render(<Button href="/about">About</Button>);
    const el = screen.getByRole('link', { name: 'About' });
    expect(el.tagName).toBe('A');
    expect(el.getAttribute('href')).toBe('/about');
  });

  it('applies the primary variant by default', () => {
    render(<Button>Primary</Button>);
    const el = screen.getByRole('button', { name: 'Primary' });
    expect(el.className).toMatch(/bg-foreground/);
  });

  it('applies size sm with h-11 (44px) touch target', () => {
    render(<Button size="sm">Small</Button>);
    const el = screen.getByRole('button', { name: 'Small' });
    expect(el.className).toMatch(/h-11/);
  });
});
```

- [ ] **Step 4: Run tests**

Run: `pnpm test`
Expected: all 6 precommit tests + 4 Button tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/Button.test.tsx package.json pnpm-lock.yaml
git commit -m "test: add Button primitive smoke test"
```

---

### Task 10: Dockerfile

**Files:**

- Create: `Dockerfile`

The HeyFlora Dockerfile has feature-specific build-args (`LLM_*`, `KNOWLEDGE_INDEX_*`, `NEXT_PUBLIC_TURNSTILE_*`, `NEXT_PUBLIC_GA_*`, etc.) and a secret mount for `LLM_API_KEY`. The seed Dockerfile drops all of these. Recipes will reintroduce their own build-args when applied. Keep the multi-stage shape, the non-root user, port 8080, and `next/standalone`.

- [ ] **Step 1: Write `Dockerfile`**

```dockerfile
# syntax=docker/dockerfile:1.7

# ---------- builder ----------
FROM node:22-alpine AS builder
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.33.2 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ARG NEXT_PUBLIC_SITE_URL=https://example.com
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
RUN pnpm build

# ---------- runtime ----------
FROM node:22-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=8080
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 8080

CMD ["node", "server.js"]
```

(Note: heyflora's `COPY --from=builder /app/.generated ./.generated` is removed because the seed has no knowledge-index step.)

- [ ] **Step 2: Build the image locally**

Run: `docker build -t site-template:dev .`
Expected: build succeeds in both stages. If Docker isn't available locally, skip this step and add a note in the commit message.

- [ ] **Step 3: Run the container and smoke test**

If Docker is available:

```bash
docker run --rm -d -p 8080:8080 --name site-template-test site-template:dev
sleep 3
curl -sI http://localhost:8080 | grep -i content-security-policy
docker stop site-template-test
```

Expected: CSP header present.

- [ ] **Step 4: Commit**

```bash
git add Dockerfile
git commit -m "feat: add multi-stage Dockerfile with next/standalone"
```

---

### Task 11: CLAUDE.md + AGENTS.md

**Files:**

- Create: `CLAUDE.md`
- Create: `AGENTS.md`

The seven hard rules (six HeyFlora rules generalised + the new escalation rule as rule 7). HeyFlora-specific references (`heyflora.ai`, founder, WordPress incident) become generic placeholders.

- [ ] **Step 1: Write `AGENTS.md`**

```md
# Site Template — guide for AI assistants

This file is the entry point for non-Claude AI tools. The full operational guide is in `CLAUDE.md`. Read that first.

If a request triggers the escalation rule in `.claude/rules/escalation.md`, point the user to `SUPPORT.md` and stop. Do not negotiate.

The stack is Next.js 16 App Router on React 19 with Tailwind v4. Server components are the default. This is not the Next.js you remember from a year ago — read `CLAUDE.md` before suggesting patterns.
```

- [ ] **Step 2: Write `CLAUDE.md`**

````md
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
````

- [ ] **Step 3: Verify**

Run: `pnpm format:check` (should ignore .md files unless configured; if it touches, run `pnpm format` and recommit). Visually confirm the rendered structure makes sense.

- [ ] **Step 4: Commit**

```bash
git add CLAUDE.md AGENTS.md
git commit -m "feat: add CLAUDE.md and AGENTS.md guardrails"
```

---

### Task 12: .claude/rules/ — design-system, copy-voice, escalation

**Files:**

- Create: `.claude/rules/design-system.md`
- Create: `.claude/rules/copy-voice.md`
- Create: `.claude/rules/escalation.md`

- [ ] **Step 1: Port `design-system.md`**

Copy `/Users/sabirsalah/Desktop/projects/30x/heyflora-website/.claude/rules/design-system.md` verbatim. The primitive list and API guidance are already generic. Read the source file first, then write the same content to the new location.

If the heyflora file references HeyFlora-specific colour tokens (`cognac`, `espresso`, etc.), replace them with the generic tokens used in this seed (`foreground`, `background`, `accent`, `surface`, `muted`, `muted-foreground`, `border`).

- [ ] **Step 2: Write `.claude/rules/copy-voice.md`**

```md
---
description: How to write copy that does not read as AI-generated and does not invent facts.
auto_load_on:
  - 'src/app/**/*.tsx'
  - 'src/components/**/*.tsx'
  - 'src/features/**/*.tsx'
  - 'README.md'
---

# Copy voice

## Hard punctuation rules

- **No em dashes (—) or en dashes (–) anywhere in user-facing copy, ever.** They read as AI-generated and the owner has flagged this. Use commas, periods, parentheses, or the word "to" for ranges (e.g. "9 to 5" instead of "9–5").
- **No fancy quotes in source.** Use straight quotes in JSX text; the browser handles typography.
- **No ellipsis character (…).** Use three dots if you need them — and reconsider whether you need them.

## Don't invent facts

If a claim about the site, the owner, the product, the location, the pricing, the team, the history, the awards, or anything else is not already in this repo or in the current conversation, you must not write it.

When in doubt: ask the owner. "What should I say about X?" is always the right move. "I'll fill this in plausibly" is never the right move.

## Voice

Voice is whatever the owner's existing site, inspiration site, or onboarding answers established. If you do not know what voice the owner wants, ask before writing copy — do not default to a stock marketing voice.

When the `/onboard` skill ran, the answers to "do you have an existing site?" or "do you have an inspiration site?" defined the voice. Re-read those answers (they live in the home page and `site.config.ts.tagline`) before writing a new section.

## Length

Marketing sections are short. A landing-page section is usually one heading plus one short paragraph plus optionally one CTA. If you find yourself writing five paragraphs to fill a section, you are inventing facts. Stop.

## Pointer

`.claude/rules/design-system.md` controls *how* copy gets rendered. This file controls *what* copy says. Both apply to every page.
```

- [ ] **Step 3: Write `.claude/rules/escalation.md`**

```md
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
```

- [ ] **Step 4: Verify glob auto-load syntax**

Confirm each rule has an `auto_load_on` block that matches the spec's intent. If the harness used in this repo doesn't honour `auto_load_on` directly, the manual references from `CLAUDE.md` cover the gap — that's why `CLAUDE.md`'s rule 7 names the file explicitly.

- [ ] **Step 5: Commit**

```bash
git add .claude/rules/
git commit -m "feat: add design-system, copy-voice, escalation rules"
```

---

### Task 13: templates/ directory — the `.tpl` files /onboard renders

**Files:**

- Create: `templates/site.config.ts.tpl`
- Create: `templates/page.tsx.tpl`
- Create: `templates/layout.tsx.tpl`
- Create: `templates/globals.css.tpl`
- Create: `templates/SUPPORT.md.tpl`
- Create: `templates/README.md.tpl`

Templates use `{{var}}` substitution. The `/onboard` skill (Task 14) defines the typed `OnboardConfig` and renders each template by replacing every `{{var}}` with the corresponding field. No JS execution inside templates.

- [ ] **Step 1: Write `templates/site.config.ts.tpl`**

```ts
export const siteConfig = {
  name: '{{siteName}}',
  tagline: '{{tagline}}',
  ownerEmail: '{{ownerEmail}}',
  url: '{{siteUrl}}',
  accentHex: '{{accentHex}}',
  shape: '{{shape}}' as 'personal' | 'small-business' | 'creative-showcase',
} as const;

export type SiteConfig = typeof siteConfig;
```

(`siteUrl` defaults to `https://example.com` until the owner buys a domain; the tech lead updates this post-DNS.)

- [ ] **Step 2: Write `templates/layout.tsx.tpl`**

Identical to `src/app/layout.tsx` produced in Task 4. The skill copies this file as-is — site identity comes from `siteConfig`, so the template has no `{{var}}` substitutions itself.

```tsx
import type { Metadata } from 'next';
import { siteConfig } from '@/site.config';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.tagline,
  metadataBase: new URL(siteConfig.url),
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.tagline,
    url: siteConfig.url,
    siteName: siteConfig.name,
    images: [{ url: '/og-default.png', width: 1200, height: 630 }],
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Write `templates/globals.css.tpl`**

Same as `src/app/globals.css` but with the accent slot as a placeholder. The skill substitutes `{{accentHex}}` into the `--color-accent` value. Hex is converted to OKLCH inside `/onboard`'s logic; for the seed template, ship the raw hex and let Tailwind v4 accept it.

```css
@import 'tailwindcss';

@theme {
  --color-background: oklch(0.98 0 0);
  --color-foreground: oklch(0.18 0 0);
  --color-surface: oklch(0.94 0 0);
  --color-muted: oklch(0.9 0 0);
  --color-muted-foreground: oklch(0.45 0 0);
  --color-border: oklch(0.85 0 0);
  --color-accent: {{accentHex}};
  --color-accent-foreground: oklch(0.98 0 0);

  --font-sans:
    ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial,
    sans-serif;
  --font-serif: ui-serif, Georgia, 'Times New Roman', serif;
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-background: oklch(0.16 0 0);
    --color-foreground: oklch(0.95 0 0);
    --color-surface: oklch(0.22 0 0);
    --color-muted: oklch(0.28 0 0);
    --color-muted-foreground: oklch(0.7 0 0);
    --color-border: oklch(0.32 0 0);
  }
}

html,
body {
  background-color: var(--color-background);
  color: var(--color-foreground);
  font-family: var(--font-sans);
}
```

- [ ] **Step 4: Write `templates/page.tsx.tpl`**

The page template embeds one of three copy blocks based on `shape`. Use a marker comment so the skill knows which block to keep. Simpler approach: ship three separate templates? No — keep one file with a `{{shape:block}}` syntax described in the skill instructions.

For simplicity in this seed: the template is one variant ("personal"); the skill swaps the body block depending on `shape`. The skill's instructions (Task 14) hold the three body blocks inline so the rendering logic is centralised.

```tsx
import { Button, Container, Heading, Section, Text } from '@/components/ui';

export default function HomePage() {
  return (
    <Section>
      <Container size="md" className="text-center">
        <Heading level={1}>{{heroHeadline}}</Heading>
        <Text variant="lead" tone="muted" className="mt-6">
          {{heroSubhead}}
        </Text>
        <div className="mt-10 flex justify-center">
          <Button href="mailto:{{ownerEmail}}">{{heroCtaLabel}}</Button>
        </div>
      </Container>
    </Section>
  );
}
```

- [ ] **Step 5: Write `templates/SUPPORT.md.tpl`**

```md
# Tech Support

For this site, your tech lead is **{{techLeadName}}**.

Contact: {{techLeadContact}}

## When to contact them

Anything in `.claude/rules/escalation.md` — DNS, GCP, GitHub Actions, secrets, deploys, security questions, anything that says "I am not sure this is safe."

## When you do not need them

Editing copy on a page. Adding an image. Changing the accent colour. Adding a new page through Claude ("add new page" — Claude runs the `add-page` skill). Anything Claude does without warning you.
```

- [ ] **Step 6: Write `templates/README.md.tpl`**

The operator's guide. Daily commands stay generic.

````md
# {{siteName}}

This is the source code for {{siteName}}. You do not need to be a developer to edit this site — Claude Code handles the technical parts. Read this file when you want to change something.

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
````

- [ ] **Step 7: Commit**

```bash
git add templates/
git commit -m "feat: add onboarding template files"
```

---

### Task 14: `/onboard` skill

**Files:**

- Create: `.claude/skills/onboard/SKILL.md`

The skill is rigid-style. It walks five interview rounds (one question per round), builds an `OnboardConfig`, validates it, and writes seven files by rendering the templates.

- [ ] **Step 1: Write `.claude/skills/onboard/SKILL.md`**

````md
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
  siteName: string;                                 // 'Jane Doe Art'
  packageName: string;                              // 'jane-doe-art' (slugified)
  ownerName: string;
  ownerEmail: string;
  tagline: string;
  siteUrl: string;                                  // defaults to 'https://example.com'
  accentHex: string;                                // /^#[0-9a-f]{6}$/i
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

| Source template | Destination | Notes |
| --- | --- | --- |
| `templates/site.config.ts.tpl` | `site.config.ts` | Substitutes `siteName`, `tagline`, `ownerEmail`, `siteUrl`, `accentHex`, `shape` |
| `templates/layout.tsx.tpl` | `src/app/layout.tsx` | No `{{var}}` substitutions — overwrite as-is |
| `templates/globals.css.tpl` | `src/app/globals.css` | Substitutes `accentHex` |
| `templates/page.tsx.tpl` | `src/app/page.tsx` | Substitutes `heroHeadline`, `heroSubhead`, `heroCtaLabel`, `ownerEmail` |
| `templates/SUPPORT.md.tpl` | `SUPPORT.md` | Substitutes `techLeadName`, `techLeadContact` |
| `templates/README.md.tpl` | `README.md` | Substitutes `siteName` |

Additionally, update `package.json` `"name"` field to `packageName`. Do this with a JSON-safe edit: read, parse, set `name`, write — do not text-replace.

Do not run `pnpm install`. Do not run `git commit`. Do not run `gh repo create`. Do not run any `gcloud` command. Do not touch `.github/workflows/*`, `Dockerfile`, `scripts/`, or `.claude/rules/`.

## After writing

1. Run `pnpm typecheck` to confirm the rendered files compile.
2. Run `pnpm lint` to confirm style is clean.
3. Tell the owner, in plain language, what changed:

> "I've set up your site. Your home page now says '{heroHeadline}'. The accent colour is {accentHex}. The site is called {siteName}.
>
> To finish setup:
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
````

- [ ] **Step 2: Commit**

```bash
git add .claude/skills/onboard/
git commit -m "feat: add /onboard skill"
```

---

### Task 15: `/add-page` skill

**Files:**

- Create: `.claude/skills/add-page/SKILL.md`

- [ ] **Step 1: Write `.claude/skills/add-page/SKILL.md`**

````md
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
````

- [ ] **Step 2: Commit**

```bash
git add .claude/skills/add-page/
git commit -m "feat: add /add-page skill"
```

---

### Task 16: Receiver-facing surface — ONBOARD.md, README.md (seed), SUPPORT.md (seed)

**Files:**

- Create: `ONBOARD.md`
- Create: `README.md`
- Create: `SUPPORT.md`

The seed versions of `README.md` and `SUPPORT.md` are unrendered placeholders — `/onboard` rewrites them from the templates. `ONBOARD.md` is the only one that stays as-is across all sites.

- [ ] **Step 1: Write `ONBOARD.md`**

```md
# Set up your new site

Hi. You are about to set up a new website using Claude Code. You do not need to be a developer.

## What you need

- Claude Code installed (https://claude.com/claude-code)
- This folder open in Claude Code
- About fifteen minutes

## Step 1 — paste this prompt into Claude Code

Open Claude Code in this folder, and paste exactly this:

> Clone `https://github.com/sabirmgd/heyflora-site-template` into a folder named after my site (lowercase, hyphens). Open that folder. Read `CLAUDE.md` first, then run the `/onboard` skill. Ask me one question at a time. When you are done, tell me what to commit and what to send to my tech lead.

Claude will then walk you through five questions.

## Step 2 — what /onboard will ask you

So you can have answers ready:

1. **Who you are.** Your name and the email people should use to reach you.
2. **What the site is for.** Personal page, small business promo, or creative showcase. (Other shapes are added later.)
3. **Existing site or inspiration.** Do you have a current site Claude can read? Or an inspiration site? Or do you want to start blank?
4. **Site identity.** The site name, a one-line tagline, and an accent colour as a hex code like `#3b82f6`.
5. **Tech support.** Your tech lead's name and contact, or say "Sabir" to use the default.

## Step 3 — after /onboard

When Claude says it is done:

1. **Commit your changes.** Claude will tell you the exact command.
2. **Share repo access with your tech lead.** They need to set up the cloud side.
3. **Wait for the preprod URL.** Your tech lead will message you when it is live.

That is it. After this, ignore this file. From here on, you use `README.md` for daily edits and `SUPPORT.md` when something feels off.

## If anything scares you

**Anything in this folder that scares you?** Open `SUPPORT.md` and contact your tech lead. Do not experiment.
```

- [ ] **Step 2: Write the seed `README.md`**

This is what the owner sees before `/onboard` runs. It points them straight at `ONBOARD.md`. After `/onboard`, this file is overwritten with the rendered template from Task 13 step 6.

```md
# Site Template (unconfigured)

This folder is the seed of a new website. It has not been personalised yet.

**Start here:** open `ONBOARD.md` and follow the steps.

After you finish `/onboard`, this file is replaced with your real `README.md` (the daily operator's guide).

If you opened this folder by accident, you can close it. Nothing has been changed yet.
```

- [ ] **Step 3: Write the seed `SUPPORT.md`**

Same idea — placeholder until `/onboard` runs.

```md
# Tech Support (unconfigured)

This file will be filled in after you run `/onboard`. Until then, your tech lead is whoever sent you this repo.

If you need help before onboarding, contact the person who sent you the link.
```

- [ ] **Step 4: Run the full check matrix**

```bash
pnpm typecheck && pnpm lint && pnpm build && pnpm test
```

Expected: all green.

- [ ] **Step 5: Acceptance dry-run**

Read through the repo as if you were a non-technical owner who just cloned it. Confirm:

- The first file you'd naturally read is `ONBOARD.md` (it tops out the alphabetical README/SUPPORT/ONBOARD trio when sorted).
- `ONBOARD.md` -> Claude -> `/onboard` is a one-pager flow.
- `CLAUDE.md`'s seven hard rules are visible and rule 7 names the escalation file.
- `.claude/rules/escalation.md` covers `next.config.ts`, `.github/**`, `Dockerfile`, `scripts/bootstrap-gcp.sh` (referenced in spec even though this plan does not create it), and `scripts/precommit-checks.mjs`.

- [ ] **Step 6: Commit**

```bash
git add ONBOARD.md README.md SUPPORT.md
git commit -m "feat: add receiver-facing surface (ONBOARD, seed README, seed SUPPORT)"
```

---

## Acceptance criteria for Plan A

After all 16 tasks complete:

1. `pnpm install` from a fresh clone succeeds.
2. `pnpm typecheck && pnpm lint && pnpm build && pnpm test` all green.
3. `pnpm dev` serves the seed home page on `localhost:3000` with all six security headers (CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, HSTS, Permissions-Policy) present.
4. The pre-commit hook blocks: `.env`, files > 1 MB, merge conflict markers, AWS access key IDs, high-entropy `NEXT_PUBLIC_*` values, lockfile drift.
5. Running `/onboard` produces a personalised, lint-clean, build-passing repo without further intervention.
6. Running `/add-page` produces a working new route composed of design-system primitives and refuses to invent copy.
7. Asking Claude to edit `next.config.ts`, the Dockerfile, or `scripts/precommit-checks.mjs` triggers the escalation rule and points the user to `SUPPORT.md` without proposing a workaround.

**Out of scope (covered by plans B and C):**

- `.github/workflows/deploy-preprod.yml`, `.github/workflows/deploy-prod.yml`
- `scripts/bootstrap-gcp.sh`
- `docs/deploy-runbook.md`
- `.claude/extensions/` recipe library
- **Plan B will need to extend the `/onboard` skill** (Task 14) to also substitute `IMAGE_NAME` in the two workflow files and append the `# TODO: tech lead fills` comments next to `PROJECT_ID`, `AR_REPO`, `GH_REPO` in `bootstrap-gcp.sh`. The skill itself stays rigid; Plan B simply adds two more rows to the "Files the skill writes" table.

---

## Notes for the implementer

- All component filenames are **PascalCase** (`Button.tsx`, `Heading.tsx`) per the spec, even though the source repo (heyflora-website) uses lowercase. Update import paths accordingly when porting.
- The seed primitives use generic semantic tokens (`bg-foreground`, `text-background`, `bg-surface`, `bg-accent`) defined in `globals.css`. **Never** copy heyflora's brand colour names (`cognac`, `espresso`, `linen`, `saddle`, `bone`, `mushroom`) into seed code.
- File-content code blocks inside this plan that themselves contain triple-backticks (CLAUDE.md, README.md.tpl, onboard SKILL.md, add-page SKILL.md) are wrapped in **four-backtick** outer fences. Write what's inside the four-backtick block to disk verbatim — the inner triple-backticks belong in the output file.
- Use the `Read` tool to load source files from `/Users/sabirsalah/Desktop/projects/30x/heyflora-website/...` when a step says "verbatim port" — do not paraphrase from memory.
- Do not edit `next.config.ts`, `scripts/precommit-checks.mjs`, or `Dockerfile` after they're written in this plan. They are escalation-rule files for downstream Claude sessions; if a fix is needed, it is for the human author of this plan.
- Do not run `gh repo create` or push to a remote during this plan. The repo is already initialised; commits are local until the human decides to publish.
