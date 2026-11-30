import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Prose from '@/components/Prose';
import { ButtonLink, Container, PageHeader } from '@/components/ui';
import { getItem, listSlugs, renderMarkdown, type CaseStudyMeta, type ProjectMeta } from '@/lib/content';

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return listSlugs('case-studies').map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const item = getItem<CaseStudyMeta>('case-studies', slug);
  return item ? { title: item.data.title, description: item.data.summary } : {};
}

export default async function CaseStudyPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const item = getItem<CaseStudyMeta>('case-studies', slug);
  if (!item) notFound();
  const html = await renderMarkdown(item.body);
  const project = getItem<ProjectMeta>('projects', item.data.project);

  return (
    <article>
      <PageHeader eyebrow="Case Study" title={item.data.title} intro={<p>{item.data.summary}</p>} />
      <Container className="max-w-3xl py-10">
        <Prose html={html} />
        {project && (
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href={`/projects/${project.slug}/`}>Full project: {project.data.title}</ButtonLink>
          </div>
        )}
        <p className="mt-10">
          <Link href="/case-studies/" className="text-sm font-medium text-accent-700 hover:underline dark:text-accent-200">
            Back to all case studies
          </Link>
        </p>
      </Container>
    </article>
  );
}
