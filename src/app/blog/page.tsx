import type { Metadata } from 'next';
import Link from 'next/link';
import { ChipList, Container, PageHeader } from '@/components/ui';
import { formatDate, getPosts, readingTime } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Practical articles on Microsoft Fabric, Power BI, Tableau, Looker and executive KPI design.',
};

export default function BlogPage() {
  const posts = getPosts();
  return (
    <>
      <PageHeader
        eyebrow="Blog"
        title="Notes on analytics engineering"
        intro={<p>Practical, opinionated articles on Fabric, semantic modeling, BI performance and KPI design.</p>}
      />
      <Container className="max-w-4xl py-12">
        <ol className="divide-y divide-slate-200 dark:divide-slate-800">
          {posts.map((p) => (
            <li key={p.slug} className="py-6">
              <article>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  <time dateTime={p.data.date}>{formatDate(p.data.date)}</time> - {readingTime(p.body)}
                </p>
                <h2 className="mt-1 text-xl font-semibold text-slate-900 dark:text-white">
                  <Link href={`/blog/${p.slug}/`} className="hover:text-accent-700 hover:underline dark:hover:text-accent-200">
                    {p.data.title}
                  </Link>
                </h2>
                <p className="mt-2 text-slate-700 dark:text-slate-300">{p.data.summary}</p>
                <div className="mt-3">
                  <ChipList items={p.data.tags ?? []} label="Tags" />
                </div>
              </article>
            </li>
          ))}
        </ol>
      </Container>
    </>
  );
}
