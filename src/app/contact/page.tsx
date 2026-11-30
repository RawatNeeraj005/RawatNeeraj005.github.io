import type { Metadata } from 'next';
import { Container, PageHeader } from '@/components/ui';
import { githubUrl, site } from '@/config/site';

export const metadata: Metadata = {
  title: 'Contact',
  description: `Contact ${site.name}.`,
};

const channels = [
  { label: 'Email', value: site.email, href: `mailto:${site.email}`, note: 'Best for role discussions and project inquiries.' },
  { label: 'LinkedIn', value: 'LinkedIn profile', href: site.linkedinUrl, note: 'Professional background and recommendations.' },
  { label: 'GitHub', value: `github.com/${site.githubUsername}`, href: githubUrl, note: 'Source for every project on this site.' },
].filter((c) => c.href);

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="Get in touch"
        intro={
          <p>
            Open to senior analytics engineering, BI development and Microsoft Fabric roles. Based in {site.location}.
          </p>
        }
      />
      <Container className="max-w-3xl py-12">
        <ul className="space-y-4">
          {channels.map((c) => (
            <li key={c.label} className="rounded-lg border border-slate-200 p-5 dark:border-slate-700">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">{c.label}</h2>
              <a
                href={c.href}
                className="mt-1 block break-all text-lg font-medium text-accent-700 hover:underline dark:text-accent-200"
                rel={c.href.startsWith('http') ? 'noopener noreferrer' : undefined}
              >
                {c.value}
              </a>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{c.note}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-slate-600 dark:text-slate-400">
          This is a static site with no contact form or tracking; messages go straight to your email client.
        </p>
      </Container>
    </>
  );
}
