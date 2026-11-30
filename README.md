# Portfolio Website

Personal portfolio site for a Senior Analytics Engineer (Microsoft Fabric, Power BI, Tableau, Looker, SQL, Python). It is a statically exported Next.js site deployed to GitHub Pages at `https://rawatneeraj005.github.io/`.

The projects the site describes are portfolio reference implementations built on public Kaggle datasets, each in its own repository with a small seeded synthetic sample. Impact statements on the site are decisions the solutions enable and clearly labelled target outcomes, not measured results.

## Pages

| Route | Content source |
|---|---|
| `/` Home | `src/app/page.tsx` plus project and blog front matter |
| `/about/` | `content/pages/about.md` |
| `/projects/` and `/projects/<slug>/` | `content/projects/*.md` |
| `/architecture/` | `src/app/architecture/page.tsx`, SVGs in `public/diagrams/` |
| `/case-studies/` and `/case-studies/<slug>/` | `content/case-studies/*.md` |
| `/blog/` and `/blog/<slug>/` | `content/blog/*.md` |
| `/resume/` | `content/pages/resume.md` (print-friendly; optional `public/resume.pdf`) |
| `/certifications/` | `src/app/certifications/page.tsx` |
| `/contact/` | `src/app/contact/page.tsx` (mailto and links only, no backend) |

## Tech stack

- Next.js 15 (App Router, TypeScript) with `output: 'export'` for a fully static site
- Tailwind CSS with the typography plugin; light and dark themes (system preference plus a toggle)
- Markdown content parsed at build time with gray-matter, remark and rehype
- Mermaid diagrams in Markdown (```` ```mermaid ```` fences) rendered client-side; if Mermaid cannot load, the source shows as a code block
- GitHub Actions workflow for GitHub Pages

## Set your details (one file)

All personal placeholders live in **`src/config/site.ts`**:

```ts
export const site = {
  name: '[YOUR NAME]',
  githubUsername: 'RawatNeeraj005',
  linkedinUrl: '[LINKEDIN_URL]',
  email: '[EMAIL]',
  location: '[LOCATION]',
  // ...
};
```

Edit those values and every page, the header, footer, contact page, resume header and project repository links update. Then also replace the remaining content placeholders:

- `content/pages/resume.md`: `[EMPLOYER]`, `[DATES]`, `[JOB TITLE]`, `[DEGREE]`, `[INSTITUTION]` and the placeholder bullets. Only add facts you can verify.
- `content/pages/about.md`: `[EMPLOYER]` and `[DATES]`.
- `src/app/certifications/page.tsx`: the `earned` array. Add only certifications you hold, with a credential URL. The "Planned / target" list is clearly labelled as not earned.
- `LICENSE`: `[YOUR NAME]`.
- `public/resume.pdf`: add your PDF to enable the Download PDF button (until then the resume page shows a note and a Print / Save as PDF button).

Search for remaining placeholders with: `grep -rn "\[YOUR NAME\]\|\[EMPLOYER\]\|\[DATES\]\|\[CERTIFICATION\]" content src LICENSE`.

## Local development

Requires Node.js 20 or later.

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck
npm run build      # static export to out/
```

To preview the static build locally, serve `out/` under the base path, for example build with `NEXT_PUBLIC_BASE_PATH=""` and run `npx serve out`.

## Adding content

- **Blog post:** add `content/blog/<slug>.md` with front matter `title`, `date` (YYYY-MM-DD), `summary`, `tags`. Do not add an H1; the page renders the title.
- **Project:** add `content/projects/<slug>.md` with `title`, `repo`, `summary`, `category`, `order`, `stack`, optional `kpis` and `diagram` (a file name in `public/diagrams/`).
- **Case study:** add `content/case-studies/<slug>.md` with `title`, `project` (project slug), `order`, `summary`.
- **Diagram:** drop an SVG into `public/diagrams/`. Pages check for the file at build time and show a placeholder card if it is missing, so the build never fails on a missing diagram.

## Deploy to GitHub Pages

1. Create a public repository named `<username>.github.io` (here `RawatNeeraj005.github.io`) and push this folder to the `main` branch.
2. In the repository go to **Settings -> Pages -> Build and deployment -> Source: GitHub Actions**.
3. Push to `main` (or run the workflow manually). `.github/workflows/deploy.yml` installs with `npm ci`, builds with `npm run build`, adds `.nojekyll`, and publishes `out/` with `actions/upload-pages-artifact` and `actions/deploy-pages`.
4. The site is served at `https://rawatneeraj005.github.io/`.

### Base path and custom domains

The base path comes from `NEXT_PUBLIC_BASE_PATH` (empty for a user site; set it to `/<repo-name>` in `next.config.mjs` and the workflow if you deploy as a project site).

- **Repository named differently:** set `NEXT_PUBLIC_BASE_PATH` in the workflow to `/<repo-name>`.
- **Custom domain or a `<user>.github.io` repository:** set `NEXT_PUBLIC_BASE_PATH: ""` in the workflow, add a `public/CNAME` file containing your domain, and configure the domain under Settings -> Pages. Add the DNS records GitHub documents for Pages and enable "Enforce HTTPS" once the certificate is issued.

## Accessibility and design notes

- Semantic landmarks, a skip link, visible focus outlines and `aria-current` on navigation.
- Color pairs chosen for WCAG AA contrast in both themes; the theme follows the system setting until the visitor uses the toggle.
- Layouts are responsive down to phone width with no horizontal page scroll; wide tables and code blocks scroll inside their own container.

## Repository structure

```
.github/workflows/deploy.yml   GitHub Pages build and deploy
content/                       Markdown content (blog, projects, case-studies, pages)
public/diagrams/               Architecture SVGs
public/.nojekyll               Disables Jekyll on GitHub Pages
screenshots/README.md          Screenshots to capture for this repository
src/app/                       Routes (App Router)
src/components/                Header, footer, theme toggle, Markdown, diagram components
src/config/site.ts             All personal placeholders
src/lib/                       Content loading and Markdown rendering
```

## License

MIT, see `LICENSE`.
