export type MediaItemType = 'youtube' | 'video' | 'image' | 'spacer';

export interface MediaItem {
  type: MediaItemType;
  src?: string;
  caption?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  bgColor?: string;
}

export type ProjectCategory = 'motion' | '3d' | 'cinematography' | 'brand' | 'ui-ux';

export interface Project {
  slug: string;
  title: string;
  category: string;
  categoryKey: ProjectCategory;
  year: string;
  role: string;
  specs: string;
  description: string;
  thumbnail: string;
  videoPreview?: string;
  featured?: boolean;
  mediaGap?: 'none' | 'sm' | 'md' | 'lg';
  media: MediaItem[];
}

export const projects: Project[] = [
  {
    slug: 'saad',
    title: 'Saad Project',
    category: 'Commercial film, direction and cinematography',
    categoryKey: 'cinematography',
    year: '2026',
    role: 'End-to-end production',
    specs: 'Direction, shooting, lighting, editing, color, graphics',
    description:
      'A commercial film produced end to end: directing, cinematography, lighting, editing, color grading and graphics.',
    thumbnail: 'https://img.youtube.com/vi/5uODxM_u52I/maxresdefault.jpg',
    videoPreview: '/projects/saad/1.webm',
    featured: true,
    media: [
      {
        type: 'youtube',
        src: 'https://www.youtube-nocookie.com/embed/5uODxM_u52I?si=YtSmZtyQ1AxYkOuJ&rel=0&modestbranding=1',
      },
      {
        type: 'video',
        src: '/projects/saad/1.webm',
      },
      {
        type: 'video',
        src: '/projects/saad/2.webm',
      },
      {
        type: 'video',
        src: '/projects/saad/3.webm',
      },
      {
        type: 'video',
        src: '/projects/saad/4.webm',
      },
    ],
  },
  {
    slug: 'omraty',
    title: 'Omraty VIP',
    category: 'Promo film, explainer series and launch campaign',
    categoryKey: 'motion',
    year: '2026',
    role: 'Filming, editing, motion graphics, wardrobe replacement, social design',
    specs: 'After Effects, Premiere Pro, Photoshop, Illustrator, Blender',
    description:
      'Omraty VIP is a Saudi platform that brings the services of an Umrah trip together in one place. I produced its launch content: a promo film, six episodes that explain the platform step by step, and the designs of the campaign.',
    featured: true,
    thumbnail: '/projects/omraty/thumb.webp',
    videoPreview: '/projects/omraty/preview.mp4',
    mediaGap: 'md',
    media: [],
  },
  {
    slug: 'ph-talk',
    title: 'PH Talk',
    category: 'Health podcast, from the set to the grade',
    categoryKey: 'cinematography',
    year: '2024',
    role: 'Set design, lighting, filming, editing, colour',
    specs: 'Premiere Pro, After Effects',
    description:
      'PH Talk is a health podcast by Laboratoires Frater-Razes with ASEPA. I took care of everything the camera sees: the set, the lighting and the filming, then the edit and the colour.',
    featured: true,
    thumbnail: '/projects/ph-talk/thumb.webp',
    videoPreview: '/projects/ph-talk/preview.mp4',
    mediaGap: 'md',
    media: [],
  },
  {
    slug: 'qatra',
    title: 'Qatra',
    category: '3D social media video about a drop of water',
    categoryKey: '3d',
    year: '2026',
    role: 'Concept, design, 3D animation and sound',
    specs: 'Blender, Python, vertical format',
    description:
      'A 22 second vertical film about desalinated water in Saudi Arabia. One blue drop leaves the Gulf salty, crosses a membrane and a desert pipeline, and lands fresh in a glass in Riyadh.',
    featured: true,
    thumbnail: '/projects/qatra/thumb.webp',
    videoPreview: '/projects/qatra/preview.mp4',
    mediaGap: 'md',
    media: [],
  },
  {
    slug: 'nuqta-app',
    title: 'nuqta',
    category: 'App launch film, concept',
    categoryKey: 'motion',
    year: '2026',
    role: 'Concept, 3D animation and sound',
    specs: 'Blender, interface design, sound design',
    description:
      'A 30 second 3D film for nuqta, a fictional money app for the Gulf. The full stop of one nagging sentence drops off, becomes the send button, delivers the money and comes back to end the subject.',
    featured: true,
    thumbnail: '/projects/nuqta-app/thumb.webp',
    videoPreview: '/projects/nuqta-app/preview.mp4',
    mediaGap: 'md',
    media: [],
  },
  {
    slug: 'other-line',
    title: 'The Other Line',
    category: 'Animated explainer',
    categoryKey: 'motion',
    year: '2026',
    role: 'Concept, design and animation',
    specs: 'After Effects, 2D animation, original score',
    description:
      'A 50 second animated explainer about why the other line always moves faster, and the simple fix: one line for everyone.',
    featured: true,
    thumbnail: '/projects/other-line/thumb.webp',
    videoPreview: '/projects/other-line/preview.mp4',
    mediaGap: 'md',
    media: [],
  },
  {
    slug: 'radd',
    title: 'radd',
    category: 'SaaS launch film, concept',
    categoryKey: 'motion',
    year: '2026',
    role: 'Concept, design and animation',
    specs: '2D motion design, interface design, animation in code',
    description:
      'A 44 second launch film for radd, a fictional inbox that answers customers in their own language. One message becomes thousands, and one reply brings the count back to zero.',
    featured: true,
    thumbnail: '/projects/radd/thumb.webp',
    videoPreview: '/projects/radd/preview.mp4',
    mediaGap: 'md',
    media: [],
  },
  {
    slug: 'milkoss',
    title: 'Milkoss Choco',
    category: 'Product ads',
    categoryKey: 'motion',
    year: '2026',
    role: '',
    specs: '',
    description:
      'Two short product ads for Milkoss Choco, the chocolate milk by Hodna Lait. The tiger on the pack winks, jumps out and runs through the chocolate.',
    thumbnail: '/projects/milkoss/a2.webp',
    videoPreview: '/projects/milkoss/preview.mp4',
    mediaGap: 'md',
    media: [],
  },
  {
    slug: 'blue-economy',
    title: 'Slips and Falls on Board',
    category: 'Safety explainer',
    categoryKey: 'motion',
    year: '2026',
    role: '',
    specs: '',
    description:
      'A 73 second safety film for fishing crews in Algeria. Mehdi slips on a wet deck and loses two months of work, then the film shows the five habits that prevent it.',
    thumbnail: '/projects/blue-economy/3.webp',
    videoPreview: '/projects/blue-economy/preview.mp4',
    mediaGap: 'md',
    media: [],
  },
  {
    slug: 'clinkora',
    title: 'Clinkora',
    category: 'Brand film',
    categoryKey: 'motion',
    year: '2026',
    role: '',
    specs: '',
    description:
      'A 99 second film that introduces Clinkora, a cement project in Deir ez-Zor, Syria. It starts from one stone in an ancient wall and ends at the foundation stone of the factory.',
    thumbnail: '/projects/clinkora/5.webp',
    videoPreview: '/projects/clinkora/preview.mp4',
    mediaGap: 'md',
    media: [],
  },
  {
    slug: 'insudale',
    title: 'Insudale',
    category: 'Corporate film for an insulin plant',
    categoryKey: 'motion',
    year: '2023',
    role: 'Filming, editing and motion graphics',
    specs: '',
    description:
      'A 2023 film for Saidal, the public pharmaceutical group in Algeria, about its insulin Insudale. One yellow line runs through the plant, from the corridor to the finished vial.',
    thumbnail: '/projects/insudale/thumb.webp',
    videoPreview: '/projects/insudale/preview.mp4',
    mediaGap: 'md',
    media: [],
  },
  {
    slug: 'youmid',
    title: 'Youmid',
    category: 'Travel agency brochure',
    categoryKey: 'brand',
    year: '',
    role: '',
    specs: '',
    description:
      'A brochure for Youmid, an Algerian travel agency with an office in Malaysia. Its two countries, its services and its destinations are drawn as one journey.',
    thumbnail: '/projects/youmid/film/fly.webp',
    videoPreview: '/projects/youmid/film/preview.mp4',
    mediaGap: 'md',
    media: [],
  },
  {
    slug: 'smart-land',
    title: 'Smart Land Group',
    category: 'Company profile, wall graphics and business cards',
    categoryKey: 'brand',
    year: '2026',
    role: 'Graphic Designer',
    specs: 'Illustrator, Photoshop',
    description:
      'Print work for Smart Land Group, a developer and operator of industrial cities: a 20 page company profile, two wall graphics and the business cards.',
    featured: true,
    thumbnail: '/projects/smart-land/film/stand.webp',
    videoPreview: '/projects/smart-land/film/preview.mp4',
    mediaGap: 'none',
    media: [],
  },
];
