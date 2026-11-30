import Link from 'next/link';
import type { ReactNode } from 'react';

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-6xl px-4 sm:px-6 ${className}`}>{children}</div>;
}

export function PageHeader({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: ReactNode }) {
  return (
    <header className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50 print:border-0 print:bg-white">
      <Container className="py-10 sm:py-14">
        {eyebrow && (
          <p className="text-sm font-semibold uppercase tracking-wide text-accent-700 dark:text-accent-200">{eyebrow}</p>
        )}
        <h1 className="mt-2 break-words text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {title}
        </h1>
        {intro && <div className="mt-4 max-w-3xl text-lg text-slate-700 dark:text-slate-300">{intro}</div>}
      </Container>
    </header>
  );
}

export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200">
      {children}
    </span>
  );
}

export function ChipList({ items, label }: { items: string[]; label: string }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label={label}>
      {items.map((i) => (
        <li key={i}>
          <Chip>{i}</Chip>
        </li>
      ))}
    </ul>
  );
}

export function Card({
  href,
  title,
  children,
  meta,
}: {
  href: string;
  title: string;
  children?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <article className="relative flex h-full flex-col rounded-lg border border-slate-200 bg-white p-5 transition focus-within:ring-2 focus-within:ring-accent-600 hover:border-accent-400 hover:shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:hover:border-accent-400">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
        <Link href={href} className="after:absolute after:inset-0 focus:outline-none">
          {title}
        </Link>
      </h3>
      {children && <div className="mt-2 flex-1 text-sm text-slate-700 dark:text-slate-300">{children}</div>}
      {meta && <div className="mt-4">{meta}</div>}
    </article>
  );
}

export function ButtonLink({
  href,
  children,
  variant = 'primary',
  external = false,
}: {
  href: string;
  children: ReactNode;
  variant?: 'primary' | 'secondary';
  external?: boolean;
}) {
  const cls =
    variant === 'primary'
      ? 'bg-accent-700 text-white hover:bg-accent-800'
      : 'border border-slate-300 text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800';
  const className = `inline-flex items-center justify-center rounded-md px-4 py-2.5 text-sm font-medium ${cls}`;
  if (external) {
    return (
      <a href={href} className={className} rel="noopener noreferrer">
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
