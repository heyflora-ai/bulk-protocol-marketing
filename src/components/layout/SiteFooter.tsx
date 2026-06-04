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
