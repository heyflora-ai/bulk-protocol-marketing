import { cn } from '@/lib/cn';

type Level = 1 | 2 | 3;

const styles: Record<Level, string> = {
  1: 'font-serif text-5xl sm:text-6xl lg:text-7xl leading-[1.05] tracking-tight',
  2: 'font-serif text-3xl sm:text-4xl lg:text-5xl leading-[1.1] tracking-tight',
  3: 'font-serif text-xl sm:text-2xl leading-tight tracking-tight',
};

type HeadingProps = {
  level?: Level;
  className?: string;
  children: React.ReactNode;
};

export function Heading({ level = 1, className, children }: HeadingProps) {
  const Tag = `h${level}` as 'h1' | 'h2' | 'h3';
  return <Tag className={cn(styles[level], className)}>{children}</Tag>;
}
