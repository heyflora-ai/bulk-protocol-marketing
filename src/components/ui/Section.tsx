import { cn } from '@/lib/cn';

type SectionProps = React.HTMLAttributes<HTMLElement> & {
  tone?: 'default' | 'muted' | 'inverse';
};

const tones: Record<NonNullable<SectionProps['tone']>, string> = {
  default: '',
  muted: 'bg-surface',
  inverse: 'bg-foreground text-background',
};

export function Section({ className, tone = 'default', ...props }: SectionProps) {
  return <section className={cn('py-14 sm:py-28', tones[tone], className)} {...props} />;
}
