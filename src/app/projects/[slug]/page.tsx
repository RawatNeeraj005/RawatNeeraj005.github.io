import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Diagram from '@/components/Diagram';
import Prose from '@/components/Prose';
import { ButtonLink, ChipList, Container, PageHeader } from '@/components/ui';
import { repoUrl } from '@/config/site';
import { getCaseStudies, getItem, listSlugs, renderMarkdown, type ProjectMeta } from '@/lib/content';

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return listSlugs('projects').map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const item = getItem<ProjectMeta>('projects', slug);
  return item ? { title: item.data.title, description: item.data.summary } : {};
}

export default async function ProjectPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const item = getItem<ProjectMeta>('projects', slug);
  if (!item) notFound();
  const html = await renderMarkdown(item.body);
  const caseStudy = getCaseStudies().find((c) => c.data.project === slug);
  const repo = repoUrl(item.data.repo);

  return (
    <article>
      <PageHeader eyebrow={item.data.category} title={item.data.title} intro={<p>{item.data.summary}</p>} />
      <Container className="py-10">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0">
            {item.data.diagram && (
              <div className="mb-10">
                <Diagram file={item.data.diagram} title={item.data.title} caption="Reference architecture" />
              </div>
            )}
            <Prose html={html} />
          </div>
          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start" aria-label="Project details">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Tech stack</h2>
              <div className="mt-3">
                <ChipList items={item.data.stack} label="Tech stack" />
              </div>
            </div>
            {item.data.kpis && item.data.kpis.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Headline KPIs</h2>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
                  {item.data.kpis.map((k) => (
                    <li key={k}>{k}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-col gap-3">
              <ButtonLink href={repo} external>
                View repository
              </ButtonLink>
              {caseStudy && (
                <ButtonLink href={`/case-studies/${caseStudy.slug}/`} variant="secondary">
                  Read the case study
                </ButtonLink>
              )}
            </div>
            <p className="break-all text-xs text-slate-600 dark:text-slate-400">{repo}</p>
          </aside>
        </div>
        <p className="mt-12">
          <Link href="/projects/" className="text-sm font-medium text-accent-700 hover:underline dark:text-accent-200">
            Back to all projects
          </Link>
        </p>
      </Container>
    </article>
  );
}
