/**
 * Single source of truth for personal details.
 * Replace every [PLACEHOLDER] below with your own values; nothing else in the
 * codebase hardcodes your name, handles or contact details.
 */
export const site = {
  name: 'Neeraj Rawat',
  title: 'AI-Driven Data & Analytics Architect | Microsoft Fabric Specialist',
  tagline: 'Modern data platforms, governed semantic models and AI-powered analytics - from raw data to executive decisions.',
  description:
    'Portfolio of Neeraj Rawat, an AI-driven Data & Analytics Architect and Microsoft Fabric specialist with 8+ years across Power BI, DAX, SQL, Microsoft Fabric, Databricks, AWS, Tableau, Looker, Python and generative AI for analytics.',
  githubUsername: 'RawatNeeraj005',
  /** Leave empty to hide LinkedIn links until a profile URL is added. */
  linkedinUrl: '',
  email: 'neerajr.005@gmail.com',
  location: 'Chandigarh, India',
  /** Public URL of the deployed site (used in metadata only). */
  siteUrl: 'https://rawatneeraj005.github.io/',
  yearsOfExperience: '8+',
};

export const githubUrl = `https://github.com/${site.githubUsername}`;
/** Official-account GitHub profile (flagship reference architectures). */
export const officialGithubUrl = 'https://github.com/NeerajRawatDataAnalyst';
/** A bare repo name links to this account; a full URL (e.g. an official-account repo) is used as is. */
export const repoUrl = (repo: string) => (/^https?:\/\//.test(repo) ? repo : `${githubUrl}/${repo}`);

export const nav = [
  { href: '/', label: 'Home' },
  { href: '/about/', label: 'About' },
  { href: '/projects/', label: 'Projects' },
  { href: '/architecture/', label: 'Architecture' },
  { href: '/case-studies/', label: 'Case Studies' },
  { href: '/blog/', label: 'Blog' },
  { href: '/resume/', label: 'Resume' },
  { href: '/certifications/', label: 'Certifications' },
  { href: '/contact/', label: 'Contact' },
];
