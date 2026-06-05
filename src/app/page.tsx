import { Button, Container, Heading, Section, Text } from '@/components/ui';

export default function HomePage() {
  return (
    <Section>
      <Container size="md" className="text-center">
        <Heading level={1}>BULK Protocol</Heading>
        <Text variant="lead" tone="muted" className="mt-6">
          Nutrition and training guide. Dietitian-built protocols, in person training, meal prep.
        </Text>
        <div className="mt-10 flex justify-center">
          <Button href="mailto:auston.hutcheon04@gmail.com">Get started</Button>
        </div>
      </Container>
    </Section>
  );
}
