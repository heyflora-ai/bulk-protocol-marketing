import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button } from './Button';

describe('Button', () => {
  it('renders as a <button> when no href is given', () => {
    render(<Button>Click</Button>);
    const el = screen.getByRole('button', { name: 'Click' });
    expect(el.tagName).toBe('BUTTON');
  });

  it('renders as an <a> when href is given', () => {
    render(<Button href="/about">About</Button>);
    const el = screen.getByRole('link', { name: 'About' });
    expect(el.tagName).toBe('A');
    expect(el.getAttribute('href')).toBe('/about');
  });

  it('applies the primary variant by default', () => {
    render(<Button>Primary</Button>);
    const el = screen.getByRole('button', { name: 'Primary' });
    expect(el.className).toMatch(/bg-foreground/);
  });

  it('applies size sm with h-11 (44px) touch target', () => {
    render(<Button size="sm">Small</Button>);
    const el = screen.getByRole('button', { name: 'Small' });
    expect(el.className).toMatch(/h-11/);
  });
});
