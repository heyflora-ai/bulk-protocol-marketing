export const siteConfig = {
  name: 'Site Name',
  tagline: 'One line about the site.',
  ownerEmail: 'owner@example.com',
  url: 'https://example.com',
  accentHex: '#3b82f6',
  shape: 'personal' as 'personal' | 'small-business' | 'creative-showcase',
} as const;

export type SiteConfig = typeof siteConfig;
