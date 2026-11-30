import type { Metadata } from 'next';
import { Card, Container, PageHeader } from '@/components/ui';
import { getCaseStudies } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Case Studies',
  description: 'Problem, approach, solution and expected outcome for each main analytics project.',
};

export default function CaseStudiesPage() {
  const items = getCaseStudies();
  return (
    <>
      <PageHeader
        eyebrow="Case Studies"
        title="Problem to outcome"
        intro={
          <p>
            Short, decision-focused write-ups of the main projects in a problem, approach, solution and outcome format.
            Outcomes are expected or target outcomes for a team adopting the solution; they are not measured results.
          </p>
        }
      />
      <Container className="py-12">
        <div className="grid gap-5 md:grid-cols-2">
          {items.map((c) => (
            <Card key={c.slug} href={`/case-studies/${c.slug}/`} title={c.data.title}>
              <p>{c.data.summary}</p>
            </Card>
          ))}
        </div>
      </Container>
    </>
  );
}
