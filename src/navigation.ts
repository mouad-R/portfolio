import { getPermalink } from './utils/permalinks';
import { projects } from './data/projects';
import { contactEmail, socialLinks } from './data/site';

const featuredProjects = projects.filter((p) => p.featured !== false).slice(0, 3);

export const headerData = {
  links: [
    { text: 'Work', href: getPermalink('/work'), i18nKey: 'nav.work' },
    { text: 'About & Services', href: getPermalink('/about'), i18nKey: 'nav.about' },
    { text: 'Contact', href: getPermalink('/contact'), hasBorder: true, i18nKey: 'nav.contact' },
  ],
  actions: [],
};

export const footerData = {
  links: [
    {
      title: 'Featured Works',
      i18nKey: 'footer.featured',
      links: [
        ...featuredProjects.map((p) => ({ text: p.title, href: getPermalink(`/work/${p.slug}`), slug: p.slug })),
        { text: 'View All Works →', href: getPermalink('/work'), i18nKey: 'footer.viewAll' },
      ],
    },
    {
      title: 'Navigation',
      i18nKey: 'footer.nav',
      links: [
        { text: 'All Works', href: getPermalink('/work'), i18nKey: 'footer.allWorks' },
        { text: 'About & Services', href: getPermalink('/about'), i18nKey: 'nav.about' },
        { text: 'How I Work', href: getPermalink('/about#pipeline'), i18nKey: 'footer.process' },
        { text: 'Contact', href: getPermalink('/contact'), i18nKey: 'nav.contact' },
      ],
    },
  ],
  secondaryLinks: [],
  socialLinks: [
    ...socialLinks.map((s) => ({ ariaLabel: s.name, icon: s.icon, href: s.href, external: true })),
    { ariaLabel: 'Email', icon: 'tabler:mail', href: `mailto:${contactEmail}` },
  ],
  footNote: `© ${new Date().getFullYear()} Mouad Rouini`,
};
