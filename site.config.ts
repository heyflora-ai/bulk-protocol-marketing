export const siteConfig = {
  name: 'BULK Protocol',
  tagline: 'Nutrition and training guide. Dietitian-built protocols, in person training, meal prep.',
  ownerEmail: 'auston.hutcheon04@gmail.com',
  url: 'https://example.com',
  accentHex: '#333333',
  shape: 'small-business' as 'personal' | 'small-business' | 'creative-showcase',
} as const;

export type SiteConfig = typeof siteConfig;
