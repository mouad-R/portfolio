// The twelve frames of the Insudale film, for its page (src/pages/work/insudale.astro).
import type { Bi } from '~/data/case-studies';

/** Where the yellow line meets an edge of the picture, as shares of its height. */
export interface Edge {
  /** The middle of the line on that edge. */
  y: number;
  /** How thick it is there. */
  w: number;
  /** How far it falls for each step to the left. */
  slope?: number;
  /** Where the line is a bundle of fine threads: each one's own place on the edge. */
  threads?: number[];
}
export interface Shot {
  id: string;
  /** The second of the film at which this shot begins. */
  at: number;
  /** In the film the line always comes in on the right and leaves on the left. */
  in?: Edge;
  out?: Edge;
  say?: Bi;
  /** What the picture shows, for whoever cannot see it. */
  alt: Bi;
}

const b = (en: string, ar: string): Bi => ({ en, ar });

export const hero: Shot = {
  id: 'carousel',
  at: 36.4,
  out: { y: 0.876, w: 0.02, slope: 0.3, threads: [0.753, 0.88, 0.911, 0.95] },
  alt: b('Orange-capped vials on a turning table', 'قوارير بأغطية برتقالية على طاولة دوّارة'),
};

export const shots: Record<string, Shot> = {
  corridor: {
    id: 'corridor',
    at: 23.2,
    in: { y: 0.941, w: 0.061, slope: -0.29 },
    out: { y: 0.45, w: 0.033, slope: -0.28 },
    say: b(
      'The line was added after the shoot, yet it runs behind him and under his hand.',
      'أُضيف الخيط بعد التصوير، ومع ذلك يمر خلف العامل وتحت يده.'
    ),
    alt: b('A worker in an Insudale coat walks along a corridor', 'عامل بمعطف انسودال يمشي في الممر'),
  },
  vials: {
    id: 'vials',
    at: 29.1,
    in: { y: 0.27, w: 0.02, slope: -0.4, threads: [0.2, 0.25, 0.3, 0.345] },
    out: { y: 0.52, w: 0.02, slope: -0.3, threads: [0.439, 0.525, 0.592] },
    say: b(
      'On the filling line it splits into fine threads that turn with the vials.',
      'على خط التعبئة ينقسم إلى خيوط رفيعة تدور مع القوارير.'
    ),
    alt: b('Filled vials leave the machine', 'قوارير معبأة تخرج من الآلة'),
  },
  inspect: {
    id: 'inspect',
    at: 30.8,
    in: { y: 0.834, w: 0.042, slope: -0.17 },
    out: { y: 0.549, w: 0.022, slope: -0.15 },
    say: b(
      'At inspection it slips behind his shoulders and out into the dark.',
      'وعند الفحص يمر خلف كتفيه ويتابع في الظل.'
    ),
    alt: b('A worker checks vials through a large lens', 'عامل يفحص القوارير بعدسة كبيرة'),
  },
  glass: {
    id: 'glass',
    at: 34.5,
    alt: b('A vial held behind the lens', 'قارورة خلف العدسة'),
  },
  hq: {
    id: 'hq',
    at: 38.4,
    in: { y: 0.5, w: 0.02 },
    out: { y: 0.972, w: 0.024, slope: 0.1 },
    say: b('It leaves through the factory gate and spreads over the road.', 'يخرج من بوابة المصنع وينتشر على الطريق.'),
    alt: b('The Saidal factory from the air', 'مصنع صيدال من الجو'),
  },
  lab: {
    id: 'lab',
    at: 48.7,
    in: { y: 0.468, w: 0.057, slope: -0.2 },
    out: { y: 0.5, w: 0.03 },
    say: b('In the laboratory it bends around her as she works.', 'وفي المختبر ينحني حول الباحثة وهي تعمل.'),
    alt: b('A researcher at her bench', 'باحثة أمام طاولة المختبر'),
  },
  tray: {
    id: 'tray',
    at: 56,
    alt: b('Pink gloves lift a sample from a round tray', 'قفازات وردية ترفع عيّنة من صينية دائرية'),
  },
  labels: {
    id: 'labels',
    at: 58.9,
    in: { y: 0.42, w: 0.046, slope: 0.08 },
    out: { y: 0.502, w: 0.048, slope: 0.08 },
    say: b(
      'The vials now carry their name, and the line runs on above them.',
      'صار للقوارير اسمها، والخيط يمضي فوقها.'
    ),
    alt: b('Labelled Insudale vials in a row', 'قوارير انسودال بملصقاتها في صف'),
  },
  box: {
    id: 'box',
    at: 61.4,
    say: b('The figure stands behind the glove.', 'الرقم يقف خلف القفاز.'),
    alt: b(
      'Blue gloves close an Insudale box beside the figure 4,000,000 units a year',
      'قفازات زرقاء تغلق علبة انسودال بجانب رقم 4.000.000 وحدة سنويا'
    ),
  },
  fork: {
    id: 'fork',
    at: 66.4,
    alt: b('A forklift between tall blue and orange shelves', 'رافعة بين رفوف عالية زرقاء وبرتقالية'),
  },
  letters: {
    id: 'letters',
    at: 82.4,
    say: b(
      'In the last scene the line becomes the drop of the logo, and opens onto the name.',
      'في المشهد الأخير يصير الخيط قطرة الشعار، وتنفتح على الاسم.'
    ),
    alt: b('The word INSUDALE in large orange letters', 'كلمة INSUDALE بحروف برتقالية كبيرة'),
  },
};

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
