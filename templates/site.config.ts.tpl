export const siteConfig = {
  name: '{{siteName}}',
  tagline: '{{tagline}}',
  ownerEmail: '{{ownerEmail}}',
  url: '{{siteUrl}}',
  accentHex: '{{accentHex}}',
  shape: '{{shape}}' as 'personal' | 'small-business' | 'creative-showcase',
} as const;

export type SiteConfig = typeof siteConfig;
