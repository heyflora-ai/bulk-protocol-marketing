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
