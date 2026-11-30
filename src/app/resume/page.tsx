import type { Metadata } from 'next';
import Prose from '@/components/Prose';
import PrintButton from '@/components/PrintButton';
import { Container } from '@/components/ui';
import { githubUrl, site } from '@/config/site';
import { getItem, publicFileExists, renderMarkdown } from '@/lib/content';
import { asset } from '@/lib/paths';

export const metadata: Metadata = {
  title: 'Resume',
  description: `Resume of ${site.name}, ${site.title}.`,
};

export default async function ResumePage() {
  const item = getItem('pages', 'resume');
  const html = item ? await renderMarkdown(item.body) : '';
  const hasPdf = publicFileExists('/resume.pdf');

  return (
    <Container className="max-w-4xl py-10 print:max-w-none print:p-0">
      <div className="no-print mb-8 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-700 dark:bg-slate-900">
        {hasPdf ? (
          <a
            href={asset('/resume.pdf')}
            className="inline-flex items-center rounded-md bg-accent-700 px-4 py-2.5 font-medium text-white hover:bg-accent-800"
            download
          >
            Download PDF
          </a>
        ) : (
          <span className="text-slate-700 dark:text-slate-300">
            PDF not published yet: add <code>public/resume.pdf</code> to enable the download.
          </span>
        )}
        <PrintButton />
      </div>

      <header className="border-b border-slate-300 pb-5 dark:border-slate-700 print:border-black">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white print:text-black">{site.name}</h1>
        <p className="mt-1 text-lg text-slate-700 dark:text-slate-300 print:text-black">
          {site.title} - Power BI, DAX, SQL, Power Query, Microsoft Fabric
        </p>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-700 dark:text-slate-300 print:text-black">
          <li>{site.location}</li>
          <li>
            <a href={`mailto:${site.email}`} className="hover:underline">
              {site.email}
            </a>
          </li>
          {site.linkedinUrl && (
            <li>
              <a href={site.linkedinUrl} className="hover:underline">
                LinkedIn
              </a>
            </li>
          )}
          <li>
            <a href={githubUrl} className="break-all hover:underline">
              {githubUrl.replace('https://', '')}
            </a>
          </li>
        </ul>
      </header>

      <div className="mt-6">
        <Prose html={html} className="prose-sm sm:prose-base print:prose-sm print:text-black" />
      </div>
    </Container>
  );
}
