import type { Metadata } from 'next';
import Prose from '@/components/Prose';
import { ButtonLink, Container, PageHeader } from '@/components/ui';
import { site } from '@/config/site';
import { getItem, renderMarkdown } from '@/lib/content';

export const metadata: Metadata = {
  title: 'About',
  description: `About ${site.name}, ${site.title}.`,
};

export default async function AboutPage() {
  const item = getItem('pages', 'about');
  const html = item ? await renderMarkdown(item.body) : '';
  return (
    <>
      <PageHeader
        eyebrow="About"
        title={site.name}
        intro={
          <p>
            {site.title} with {site.yearsOfExperience} years in Microsoft Fabric, Power BI, Tableau, Looker, SQL and
            Python. Based in {site.location}.
          </p>
        }
      />
      <Container className="max-w-3xl py-10">
        <Prose html={html} />
        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/resume/">View resume</ButtonLink>
          <ButtonLink href="/contact/" variant="secondary">
            Contact
          </ButtonLink>
        </div>
      </Container>
    </>
  );
}
