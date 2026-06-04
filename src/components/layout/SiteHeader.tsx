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
