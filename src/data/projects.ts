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
    category: 'Animated explainer, personal project',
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
    slug: 'smart-land',
    title: 'Smart Land Group',
    category: 'Company profile and brand design',
    categoryKey: 'brand',
    year: '2026',
    role: 'Graphic Designer',
    specs: 'Illustrator, Photoshop',
    description: 'Company profile design for Smart Land Group, a developer and operator of industrial cities.',
    featured: true,
    thumbnail: '/projects/smart-land/s9 copy.webp',
    videoPreview: '/projects/smart-land/2_3.webm',
    mediaGap: 'none',
    media: [
      {
        type: 'video',
        src: '/projects/smart-land/2 (1).webm',
      },
      {
        type: 'spacer',
        size: 'md',
      },
      {
        type: 'video',
        src: '/projects/smart-land/2_3.webm',
      },
      {
        type: 'image',
        src: '/projects/smart-land/s2 copy.webp',
      },
      {
        type: 'image',
        src: '/projects/smart-land/s3 copy.webp',
      },
      {
        type: 'image',
        src: '/projects/smart-land/s4 copy.webp',
      },
      {
        type: 'image',
        src: '/projects/smart-land/s5 copy.webp',
      },
      {
        type: 'image',
        src: '/projects/smart-land/s6 copy.webp',
      },
      {
        type: 'image',
        src: '/projects/smart-land/s7 copy.webp',
      },
      {
        type: 'image',
        src: '/projects/smart-land/s9 copy.webp',
      },
    ],
  },
];
