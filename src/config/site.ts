/**
 * Single source of truth for personal details.
 * Replace every [PLACEHOLDER] below with your own values; nothing else in the
 * codebase hardcodes your name, handles or contact details.
 */
export const site = {
  name: 'Neeraj Rawat',
  title: 'Senior Analytics Engineer',
  tagline: 'Microsoft Fabric, Power BI, Tableau and Looker - from raw data to executive decisions.',
  description:
    'Portfolio of a Senior Analytics Engineer with 8+ years across Microsoft Fabric, Power BI, Tableau, Looker, SQL, Python, data engineering and executive reporting.',
  githubUsername: 'RawatNeeraj005',
  linkedinUrl: '[LINKEDIN_URL]',
  email: '[EMAIL]',
  location: 'Chandigarh, India',
  /** Public URL of the deployed site (used in metadata only). */
  siteUrl: 'https://rawatneeraj005.github.io/portfolio-website/',
  yearsOfExperience: '8+',
};

export const githubUrl = `https://github.com/${site.githubUsername}`;
export const repoUrl = (repo: string) => `${githubUrl}/${repo}`;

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
