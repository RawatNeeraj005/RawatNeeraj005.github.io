import type { Metadata } from 'next';
import { Container, PageHeader } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Certifications',
  description: 'Earned certifications and the certifications planned next.',
};

/**
 * Earned certifications: replace the placeholder rows with real ones only
 * (name, issuer, date, credential URL). Leave the list empty rather than guessing.
 */
const earned: { name: string; issuer: string; date: string; url?: string }[] = [];

const planned = [
  {
    name: 'Microsoft Certified: Fabric Analytics Engineer Associate (DP-600)',
    issuer: 'Microsoft',
    why: 'Validates lakehouse, warehouse, semantic model and Power BI design on Microsoft Fabric.',
  },
  {
    name: 'Microsoft Certified: Fabric Data Engineer Associate (DP-700)',
    issuer: 'Microsoft',
    why: 'Covers ingestion, transformation, orchestration and monitoring of Fabric data engineering workloads.',
  },
  {
    name: 'Microsoft Certified: Power BI Data Analyst Associate (PL-300)',
    issuer: 'Microsoft',
    why: 'Covers data preparation, modeling, DAX, visualization and deployment in Power BI.',
  },
  {
    name: 'Tableau Desktop Specialist',
    issuer: 'Tableau (Salesforce)',
    why: 'Foundational Tableau Desktop skills: connecting, exploring and sharing data.',
  },
  {
    name: 'Tableau Certified Data Analyst',
    issuer: 'Tableau (Salesforce)',
    why: 'Calculations, LOD expressions, dashboards and publishing on Tableau Cloud/Server.',
  },
  {
    name: 'Looker LookML Developer',
    issuer: 'Google Cloud',
    why: 'LookML modeling, explores, derived tables, caching and content validation.',
  },
];

export default function CertificationsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Certifications"
        title="Certifications"
        intro={
          <p>
            Earned credentials are listed with a verification link. The second list shows certifications I am planning
            to take; they are targets, not credentials I hold.
          </p>
        }
      />
      <Container className="max-w-4xl py-12">
        <section aria-labelledby="earned-heading">
          <h2 id="earned-heading" className="text-2xl font-bold text-slate-900 dark:text-white">
            Earned
          </h2>
          {earned.length === 0 && (
            <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">No certifications listed yet.</p>
          )}
          <ul className="mt-5 space-y-3">
            {earned.map((c, i) => (
              <li key={`${c.name}-${i}`} className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
                <p className="font-semibold text-slate-900 dark:text-white">
                  {c.url ? (
                    <a href={c.url} className="hover:underline" rel="noopener noreferrer">
                      {c.name}
                    </a>
                  ) : (
                    c.name
                  )}
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  {c.issuer} - {c.date}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="planned-heading" className="mt-12">
          <h2 id="planned-heading" className="text-2xl font-bold text-slate-900 dark:text-white">
            Planned / target
          </h2>
          <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
            Not yet earned. Listed to show the direction of ongoing study.
          </p>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2">
            {planned.map((c) => (
              <li key={c.name} className="rounded-lg border border-dashed border-slate-300 p-4 dark:border-slate-600">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">Target</p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">{c.name}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">{c.issuer}</p>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{c.why}</p>
              </li>
            ))}
          </ul>
        </section>
      </Container>
    </>
  );
}
