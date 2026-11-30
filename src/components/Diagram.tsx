import { publicFileExists } from '@/lib/content';
import { asset } from '@/lib/paths';

interface Props {
  file: string;
  title: string;
  caption?: string;
}

/** Shows /public/diagrams/<file> if it exists at build time; otherwise a labelled placeholder. */
export default function Diagram({ file, title, caption }: Props) {
  const rel = `/diagrams/${file}`;
  const exists = publicFileExists(rel);
  return (
    <figure className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
      {exists ? (
        <a href={asset(rel)} className="block bg-white p-3" aria-label={`Open full-size diagram: ${title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset(rel)} alt={`${title} architecture diagram`} className="mx-auto h-auto w-full" loading="lazy" />
        </a>
      ) : (
        <div className="flex aspect-[16/9] flex-col items-center justify-center gap-2 bg-slate-50 p-6 text-center dark:bg-slate-800">
          <svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-slate-500 dark:text-slate-400">
            <rect x="3" y="3" width="7" height="5" rx="1" />
            <rect x="14" y="3" width="7" height="5" rx="1" />
            <rect x="8.5" y="16" width="7" height="5" rx="1" />
            <path d="M6.5 8v4h11V8M12 12v4" />
          </svg>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Diagram coming soon</p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Add <code>public{rel}</code> and rebuild.
          </p>
        </div>
      )}
      <figcaption className="border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-700">
        <span className="font-medium text-slate-900 dark:text-slate-100">{title}</span>
        {caption && <span className="mt-1 block text-slate-600 dark:text-slate-400">{caption}</span>}
      </figcaption>
    </figure>
  );
}
