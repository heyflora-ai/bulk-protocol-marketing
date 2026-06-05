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

`.claude/rules/design-system.md` controls _how_ copy gets rendered. This file controls _what_ copy says. Both apply to every page.
