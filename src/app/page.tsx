import Link from 'next/link';
import { ButtonLink, Card, ChipList, Container } from '@/components/ui';
import { githubUrl, site } from '@/config/site';
import { formatDate, getPosts, getProjects } from '@/lib/content';

const focusAreas = [
  {
    title: 'Microsoft Fabric engineering',
    body: 'Lakehouse and Warehouse design, medallion pipelines in PySpark, incremental Delta MERGE with content hashing, Data Factory orchestration and Git-based deployment.',
  },
  {
    title: 'Semantic models and DAX',
    body: 'Star schemas at a stated grain, conformed date dimensions, Direct Lake and import models, row-level security, calculation groups and models kept in TMDL under source control.',
  },
  {
    title: 'Executive reporting',
    body: 'KPI trees that start from the business question, consistent definitions owned in one semantic layer, and one-page views that show target, variance and trend together.',
  },
  {
    title: 'Multi-tool BI',
    body: 'Power BI, Tableau and Looker (LookML), chosen per audience and platform, with SQL and Python for data quality, automation and analysis behind them.',
  },
];

const skills = [
  'Microsoft Fabric', 'Power BI', 'DAX', 'TMDL', 'Tableau', 'Looker / LookML', 'SQL (T-SQL, Spark SQL)',
  'Python', 'PySpark', 'Delta Lake', 'Data Factory', 'dbt-style modeling', 'Dimensional modeling', 'Git / CI/CD',
];

export default function HomePage() {
  const projects = getProjects().filter((p) => p.slug !== 'architecture-gallery').slice(0, 6);
  const posts = getPosts().slice(0, 3);

  return (
    <>
      <section className="border-b border-slate-200 bg-gradient-to-b from-slate-50 to-white dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
        <Container className="py-16 sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent-700 dark:text-accent-200">
            {site.title} - {site.yearsOfExperience} years
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            I turn raw operational data into trusted semantic models and executive reporting.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-700 dark:text-slate-300">
            {site.name} builds end-to-end analytics on Microsoft Fabric, Power BI, Tableau and Looker: ingestion and
            medallion pipelines, dimensional models, governed KPIs and the dashboards leaders use to decide.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/projects/">View projects</ButtonLink>
            <ButtonLink href="/resume/" variant="secondary">
              Resume
            </ButtonLink>
            <ButtonLink href={githubUrl} variant="secondary" external>
              GitHub
            </ButtonLink>
          </div>
          <div className="mt-10">
            <ChipList items={skills} label="Core skills" />
          </div>
        </Container>
      </section>

      <section aria-labelledby="focus-heading">
        <Container className="py-14">
          <h2 id="focus-heading" className="text-2xl font-bold text-slate-900 dark:text-white">
            What I do
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {focusAreas.map((f) => (
              <div key={f.title} className="rounded-lg border border-slate-200 p-5 dark:border-slate-700">
                <h3 className="font-semibold text-slate-900 dark:text-white">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{f.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section aria-labelledby="projects-heading" className="bg-slate-50 dark:bg-slate-900/40">
        <Container className="py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="projects-heading" className="text-2xl font-bold text-slate-900 dark:text-white">
              Featured projects
            </h2>
            <Link href="/projects/" className="text-sm font-medium text-accent-700 hover:underline dark:text-accent-200">
              All projects
            </Link>
          </div>
          <p className="mt-2 max-w-3xl text-sm text-slate-700 dark:text-slate-300">
            Reference implementations on public datasets, each with architecture, data model, KPI definitions and an
            implementation guide.
          </p>
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <Card
                key={p.slug}
                href={`/projects/${p.slug}/`}
                title={p.data.title}
                meta={<ChipList items={p.data.stack.slice(0, 4)} label={`${p.data.title} stack`} />}
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">{p.data.category}</p>
                <p className="mt-2">{p.data.summary}</p>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      <section aria-labelledby="posts-heading">
        <Container className="py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="posts-heading" className="text-2xl font-bold text-slate-900 dark:text-white">
              Recent writing
            </h2>
            <Link href="/blog/" className="text-sm font-medium text-accent-700 hover:underline dark:text-accent-200">
              All articles
            </Link>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {posts.map((p) => (
              <Card key={p.slug} href={`/blog/${p.slug}/`} title={p.data.title}>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  <time dateTime={p.data.date}>{formatDate(p.data.date)}</time>
                </p>
                <p className="mt-2">{p.data.summary}</p>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      <section aria-labelledby="cta-heading" className="border-t border-slate-200 dark:border-slate-800">
        <Container className="py-14 text-center">
          <h2 id="cta-heading" className="text-2xl font-bold text-slate-900 dark:text-white">
            Building a Fabric or BI platform?
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-700 dark:text-slate-300">
            I am open to senior analytics engineering, BI development and Microsoft Fabric roles.
          </p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/contact/">Get in touch</ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
