import type { Metadata } from 'next';
import Link from 'next/link';
import Diagram from '@/components/Diagram';
import { ButtonLink, Container, PageHeader } from '@/components/ui';
import { repoUrl } from '@/config/site';

export const metadata: Metadata = {
  title: 'Architecture Gallery',
  description: 'Reference architectures for Fabric lakehouses, medallion pipelines and enterprise, marketing, customer and financial analytics.',
};

const diagrams = [
  {
    file: 'fabric-analytics-platform.svg',
    title: 'Microsoft Fabric Analytics Platform',
    caption:
      'Sources land in a Fabric Lakehouse through Data Factory pipelines, move through bronze, silver and gold, publish to a Warehouse and a Direct Lake semantic model, and surface in Power BI.',
    project: 'fabric-transportation-analytics',
  },
  {
    file: 'lakehouse-architecture.svg',
    title: 'Lakehouse Architecture',
    caption:
      'OneLake storage with Delta tables, Spark notebooks for transformation, the SQL analytics endpoint for read access and shortcuts for sharing data without copies.',
    project: 'fabric-retail-analytics',
  },
  {
    file: 'medallion-architecture.svg',
    title: 'Medallion Architecture',
    caption:
      'Bronze keeps raw data with ingestion metadata, silver cleanses, deduplicates and conforms by business key, gold publishes star schemas with surrogate keys and data-quality gates between layers.',
    project: 'python-automation-frameworks',
  },
  {
    file: 'enterprise-reporting-platform.svg',
    title: 'Enterprise Reporting Platform',
    caption:
      'One governed semantic layer serving executive, operational and self-service reporting, with row-level security, certified datasets and deployment pipelines from DEV to PROD.',
    project: 'sql-business-scenarios',
  },
  {
    file: 'marketing-analytics-platform.svg',
    title: 'Marketing Analytics Platform',
    caption:
      'Web analytics events modeled in LookML: sessions, users, conversions and spend joined into explores for funnel, ROAS, CAC and multi-touch attribution analysis.',
    project: 'looker-marketing-analytics',
  },
  {
    file: 'customer-analytics-platform.svg',
    title: 'Customer Analytics Platform',
    caption:
      'Customer, subscription and usage data unified into a customer 360 model, a Python churn model scoring risk segments, and Tableau and Power BI views of retention and revenue at risk.',
    project: 'customer-360-analytics',
  },
  {
    file: 'financial-analytics-platform.svg',
    title: 'Financial Analytics Platform',
    caption:
      'ERP sales and cost data shaped into a finance star schema with a chart-of-accounts hierarchy, actuals versus forecast, and Power BI P&L, margin and regional performance reporting.',
    project: 'financial-performance-analytics',
  },
];

export default function ArchitecturePage() {
  return (
    <>
      <PageHeader
        eyebrow="Architecture Gallery"
        title="Reference architectures"
        intro={
          <p>
            The platform patterns behind the projects on this site. Select a diagram to open it full size. The source
            files and Mermaid versions live in the architecture-gallery repository.
          </p>
        }
      />
      <Container className="py-12">
        <div className="grid gap-8 md:grid-cols-2">
          {diagrams.map((d) => (
            <section key={d.file} aria-label={d.title}>
              <Diagram file={d.file} title={d.title} caption={d.caption} />
              <p className="mt-3 text-sm">
                <Link href={`/projects/${d.project}/`} className="font-medium text-accent-700 hover:underline dark:text-accent-200">
                  Related project
                </Link>
              </p>
            </section>
          ))}
        </div>
        <div className="mt-12">
          <ButtonLink href={repoUrl('architecture-gallery')} external variant="secondary">
            architecture-gallery repository
          </ButtonLink>
        </div>
      </Container>
    </>
  );
}
