import Mermaid from './Mermaid';

export default function Prose({ html, className = '' }: { html: string; className?: string }) {
  return (
    <>
      <div
        className={`prose prose-slate max-w-none dark:prose-invert prose-headings:scroll-mt-24 prose-a:text-accent-700 dark:prose-a:text-accent-200 prose-pre:overflow-x-auto prose-table:block prose-table:overflow-x-auto ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {html.includes('class="mermaid') && <Mermaid />}
    </>
  );
}
