// What the home page shows. Add a finished project to projects.ts, then put its slug under its kind here:
// the kind appears in the list by itself, and disappears when it has no work.
import { projects, type Project } from '~/data/projects';
import { projectsAr } from '~/data/projects-ar';

type KindId = 'launch' | 'brandad' | 'explain' | 'event' | 'shoot' | 'identity';
const kindList: { id: KindId; works: string[] }[] = [
  { id: 'launch', works: ['omraty', 'radd', 'nuqta-app'] },
  { id: 'brandad', works: ['milkoss', 'clinkora', 'insudale'] },
  { id: 'explain', works: ['qatra', 'other-line', 'blue-economy'] },
  { id: 'event', works: [] },
  { id: 'shoot', works: ['saad', 'ph-talk', 'omraty'] },
  { id: 'identity', works: ['smart-land', 'youmid'] },
];
const featuredList = ['nuqta-app', 'saad', 'smart-land'];
// The works page: these first, in this order; any other project follows by itself. The first one is the widest.
const workList = [
  'qatra',
  'other-line',
  'omraty',
  'nuqta-app',
  'ph-talk',
  'milkoss',
  'insudale',
  'radd',
  'blue-economy',
  'saad',
  'clinkora',
  'youmid',
  'smart-land',
];

// Stills and clips chosen for this page; without an entry the project's own thumbnail and preview are used.
const media: Record<string, { still?: string; small?: string; wide?: string; focus?: string; clips?: string[] }> = {
  radd: { still: '/home/works/radd.webp', small: '/home/works/radd-s.webp' },
  'nuqta-app': { wide: '/home/works/nuqta-wide.webp' },
  saad: {
    still: '/home/works/saad.webp',
    clips: ['/projects/saad/1.webm', '/projects/saad/2.webm', '/projects/saad/3.webm'],
  },
  'smart-land': { still: '/home/works/smart-land.webp' },
  'other-line': { focus: '50% 34%' },
};

// Older works say their year on the cards too, so nobody takes them for recent ones.
const dated = ['insudale'];

const work = (slug: string) => {
  const p = projects.find((x) => x.slug === slug) as Project;
  const m = media[slug] ?? {};
  const still = m.still ?? p.thumbnail;
  return {
    slug,
    href: `/work/${slug}`,
    title: p.title,
    category: p.category,
    ar: projectsAr[slug],
    year: dated.includes(slug) ? p.year : '',
    still,
    small: m.small ?? still,
    wide: m.wide ?? still,
    focus: m.focus,
    clips: m.clips ?? (p.videoPreview ? [p.videoPreview] : []),
  };
};

export const kinds = kindList.filter((k) => k.works.length).map((k) => ({ id: k.id, works: k.works.map(work) }));
export const featured = featuredList.map(work);
export const works = [...new Set([...workList, ...projects.map((p) => p.slug)])].map((slug) => ({
  ...work(slug),
  kind: kindList.find((k) => k.works.includes(slug))?.id ?? '',
}));
export const workOf = work;
