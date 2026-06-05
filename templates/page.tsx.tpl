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
