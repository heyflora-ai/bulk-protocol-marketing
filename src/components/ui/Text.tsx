import { cn } from '@/lib/cn';

type Variant = 'body' | 'lead' | 'caption';
type Tone = 'default' | 'muted' | 'inverse';

const variants: Record<Variant, string> = {
  body: 'text-base leading-7',
  lead: 'text-lg sm:text-xl leading-8',
  caption: 'text-sm leading-6',
};

const tones: Record<Tone, string> = {
  default: 'text-foreground',
  muted: 'text-muted-foreground',
  inverse: 'text-background',
};

type TextProps = React.HTMLAttributes<HTMLParagraphElement> & {
  variant?: Variant;
  tone?: Tone;
};

export function Text({ variant = 'body', tone = 'default', className, ...props }: TextProps) {
  return <p className={cn(variants[variant], tones[tone], className)} {...props} />;
}
