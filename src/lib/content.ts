import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeSlug from 'rehype-slug';
import rehypeStringify from 'rehype-stringify';

const CONTENT_DIR = path.join(process.cwd(), 'content');

export type Frontmatter = Record<string, unknown> & { title: string };

export interface ContentItem<T extends Frontmatter = Frontmatter> {
  slug: string;
  data: T;
  body: string;
}

function dir(collection: string) {
  return path.join(CONTENT_DIR, collection);
}

export function listSlugs(collection: string): string[] {
  const d = dir(collection);
  if (!fs.existsSync(d)) return [];
  return fs
    .readdirSync(d)
    .filter((f) => f.endsWith('.md') || f.endsWith('.mdx'))
    .map((f) => f.replace(/\.mdx?$/, ''));
}

export function getItem<T extends Frontmatter>(collection: string, slug: string): ContentItem<T> | null {
  for (const ext of ['.md', '.mdx']) {
    const file = path.join(dir(collection), `${slug}${ext}`);
    if (fs.existsSync(file)) {
      const { data, content } = matter(fs.readFileSync(file, 'utf8'));
      return { slug, data: data as T, body: content };
    }
  }
  return null;
}

export function getAll<T extends Frontmatter>(collection: string): ContentItem<T>[] {
  return listSlugs(collection)
    .map((s) => getItem<T>(collection, s))
    .filter((x): x is ContentItem<T> => x !== null);
}

/** Markdown -> HTML at build time. Mermaid fences become <pre class="mermaid"> for client rendering. */
export async function renderMarkdown(md: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeStringify)
    .process(md);
  return String(file).replace(
    /<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g,
    (_m, code: string) => `<pre class="mermaid not-prose">${code}</pre>`,
  );
}

export function wordCount(md: string): number {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

export function readingTime(md: string): string {
  return `${Math.max(1, Math.round(wordCount(md) / 220))} min read`;
}

/** Build-time check so pages render a fallback when an SVG has not been added yet. */
export function publicFileExists(rel: string): boolean {
  return fs.existsSync(path.join(process.cwd(), 'public', rel.replace(/^\//, '')));
}

export interface ProjectMeta extends Frontmatter {
  title: string;
  repo: string;
  summary: string;
  category: string;
  stack: string[];
  order: number;
  diagram?: string;
  kpis?: string[];
}

export interface CaseStudyMeta extends Frontmatter {
  title: string;
  project: string;
  summary: string;
  order: number;
}

export interface PostMeta extends Frontmatter {
  title: string;
  date: string;
  summary: string;
  tags: string[];
}

export const getProjects = () =>
  getAll<ProjectMeta>('projects').sort((a, b) => a.data.order - b.data.order);
export const getCaseStudies = () =>
  getAll<CaseStudyMeta>('case-studies').sort((a, b) => a.data.order - b.data.order);
export const getPosts = () =>
  getAll<PostMeta>('blog').sort((a, b) => String(b.data.date).localeCompare(String(a.data.date)));

export function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}
