import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Prose from '@/components/Prose';
import { ChipList, Container } from '@/components/ui';
import { site } from '@/config/site';
import { formatDate, getItem, getPosts, listSlugs, readingTime, renderMarkdown, type PostMeta } from '@/lib/content';

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return listSlugs('blog').map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const item = getItem<PostMeta>('blog', slug);
  return item ? { title: item.data.title, description: item.data.summary } : {};
}

export default async function PostPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const item = getItem<PostMeta>('blog', slug);
  if (!item) notFound();
  const html = await renderMarkdown(item.body);
  const posts = getPosts();
  const idx = posts.findIndex((p) => p.slug === slug);
  const newer = idx > 0 ? posts[idx - 1] : null;
  const older = idx >= 0 && idx < posts.length - 1 ? posts[idx + 1] : null;

  return (
    <article>
      <header className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50">
        <Container className="max-w-3xl py-10 sm:py-14">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            <time dateTime={item.data.date}>{formatDate(item.data.date)}</time> - {readingTime(item.body)} - {site.name}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">{item.data.title}</h1>
          <p className="mt-4 text-lg text-slate-700 dark:text-slate-300">{item.data.summary}</p>
          <div className="mt-4">
            <ChipList items={item.data.tags ?? []} label="Tags" />
          </div>
        </Container>
      </header>
      <Container className="max-w-3xl py-10">
        <Prose html={html} />
        <nav aria-label="More articles" className="mt-12 grid gap-4 border-t border-slate-200 pt-6 text-sm dark:border-slate-800 sm:grid-cols-2">
          <div>
            {older && (
              <Link href={`/blog/${older.slug}/`} className="text-accent-700 hover:underline dark:text-accent-200">
                Previous: {older.data.title}
              </Link>
            )}
          </div>
          <div className="sm:text-right">
            {newer && (
              <Link href={`/blog/${newer.slug}/`} className="text-accent-700 hover:underline dark:text-accent-200">
                Next: {newer.data.title}
              </Link>
            )}
          </div>
        </nav>
        <p className="mt-8">
          <Link href="/blog/" className="text-sm font-medium text-accent-700 hover:underline dark:text-accent-200">
            Back to all articles
          </Link>
        </p>
      </Container>
    </article>
  );
}
