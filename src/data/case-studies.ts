// Case-study text for project pages, keyed by project slug, in English and Arabic.
// Kept apart from projects.ts because /admin rewrites that file in full.
// A project without an entry here shows only its description and media.

export interface Bi {
  en: string;
  ar: string;
}

export interface CaseStudy {
  /** Self-initiated work for a fictional brand. Shown with a clear note on the page. */
  concept?: boolean;
  client: Bi;
  /** The finished film, shown first with sound and controls. */
  film?: { src: string; poster: string; duration: string };
  sections: { title: Bi; body: Bi }[];
  stills?: { src: string; alt: string }[];
}

const film = (slug: string, duration: string) => ({
  src: `/projects/${slug}/film.mp4`,
  poster: `/projects/${slug}/poster.jpg`,
  duration,
});

export const caseStudies: Record<string, CaseStudy> = {
  // nuqta has a page of its own (src/pages/work/nuqta-app.astro); only the film and its poster are read from here.
  'nuqta-app': {
    concept: true,
    client: { en: 'nuqta, a fictional money app', ar: 'نقطة، تطبيق مالي خيالي' },
    film: film('nuqta-app', '0:30'),
    sections: [],
    stills: [],
  },
  // the other line too: src/pages/work/other-line.astro
  'other-line': {
    client: { en: 'Personal project', ar: 'مشروع شخصي' },
    film: film('other-line', '0:50'),
    sections: [],
    stills: [],
  },
  // radd too: src/pages/work/radd.astro
  radd: {
    concept: true,
    client: { en: 'radd, a fictional customer inbox', ar: 'ردّ، منصة خيالية لرسائل العملاء' },
    film: film('radd', '0:44'),
    sections: [],
    stills: [],
  },
};
