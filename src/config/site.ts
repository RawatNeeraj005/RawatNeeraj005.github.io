/**
 * Single source of truth for personal details.
 * Replace every [PLACEHOLDER] below with your own values; nothing else in the
 * codebase hardcodes your name, handles or contact details.
 */
export const site = {
  name: 'Neeraj Rawat',
  title: 'Senior Power BI Developer | Analytics Engineer',
  tagline: 'Power BI, DAX, SQL and Microsoft Fabric - from raw data to executive decisions.',
  description:
    'Portfolio of a Senior Power BI Developer and Analytics Engineer with 8+ years across Power BI, DAX, SQL, Power Query, Microsoft Fabric, Tableau, Python and executive reporting.',
  githubUsername: 'RawatNeeraj005',
  /** Leave empty to hide LinkedIn links until a profile URL is added. */
  linkedinUrl: '',
  email: 'neerajr.005@gmail.com',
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
