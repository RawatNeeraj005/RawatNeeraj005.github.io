import Link from 'next/link';
import { githubUrl, nav, site } from '@/config/site';

const linkCls =
  'text-slate-600 hover:text-accent-700 hover:underline dark:text-slate-400 dark:hover:text-accent-200';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 dark:border-slate-800 print:hidden">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-semibold text-slate-900 dark:text-slate-50">{site.name}</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {site.title} - {site.location}
          </p>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            Projects on this site are portfolio reference implementations built on public datasets.
          </p>
        </div>
        <nav aria-label="Footer">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Site</h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {nav.map((n) => (
              <li key={n.href}>
                <Link className={linkCls} href={n.href}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Elsewhere</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a className={linkCls} href={githubUrl} rel="noopener noreferrer">
                GitHub
              </a>
            </li>
            {site.linkedinUrl && (
              <li>
                <a className={linkCls} href={site.linkedinUrl} rel="noopener noreferrer">
                  LinkedIn
                </a>
              </li>
            )}
            <li>
              <a className={linkCls} href={`mailto:${site.email}`}>
                Email
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p className="border-t border-slate-200 px-4 py-4 text-center text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
        &copy; {new Date().getFullYear()} {site.name}. Built with Next.js and Tailwind CSS. MIT licensed.
      </p>
    </footer>
  );
}
