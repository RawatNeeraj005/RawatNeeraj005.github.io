import type { Metadata } from 'next';
import { Card, ChipList, Container, PageHeader } from '@/components/ui';
import { getProjects } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Analytics engineering reference implementations on Microsoft Fabric, Power BI, Tableau, Looker, SQL and Python.',
};

export default function ProjectsPage() {
  const projects = getProjects();
  return (
    <>
      <PageHeader
        eyebrow="Projects"
        title="Analytics engineering projects"
        intro={
          <p>
            Each project is a portfolio reference implementation built on a public Kaggle dataset with a small synthetic
            sample in the repository. Every page covers the business problem, architecture, data model, KPIs and an
            implementation guide. Business impact is described as the decision the solution enables and as labelled
            target outcomes, never as measured results.
          </p>
        }
      />
      <Container className="py-12">
        <div className="grid gap-5 md:grid-cols-2">
          {projects.map((p) => (
            <Card
              key={p.slug}
              href={`/projects/${p.slug}/`}
              title={p.data.title}
              meta={<ChipList items={p.data.stack} label={`${p.data.title} stack`} />}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">{p.data.category}</p>
              <p className="mt-2">{p.data.summary}</p>
            </Card>
          ))}
        </div>
      </Container>
    </>
  );
}
