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
