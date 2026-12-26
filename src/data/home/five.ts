// The five crafts on the home page and on /about: a small line drawing each, and the same ball in all of them.
// Numbers are pixels on a wide screen. x runs from the side the text starts at (so Arabic mirrors it), 0 is the ground, up is negative.
// Shown by components/home/Five.astro, set in motion by scripts/five.ts.

/** The ball's radius, and the sheet every drawing sits on. */
export const R = 17;
export const SHEET = { w: 200, up: 146, down: 16 };

/** `thin` and `blue` are the quieter lines, as in the other drawings of the site. */
type Kind = 'ink' | 'thin' | 'blue';
export type Line = [kind: Kind, d: string];
export type Craft = {
  id: 'directing' | 'camera' | 'edit' | 'motion' | 'design';
  /** The place of the ball in the drawing. */
  ball: [number, number];
  lines: Line[];
};

const ring = (x: number, y: number, r: number) =>
  `M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}`;
const box = (x: number, y: number, w: number, h: number, r: number) => {
  const [a, b, c] = [w - 2 * r, h - 2 * r, `${r} ${r} 0 0 1`];
  return `M${x + r} ${y}h${a}a${c} ${r} ${r}v${b}a${c} ${-r} ${r}h${-a}a${c} ${-r} ${-r}v${-b}a${c} ${r} ${-r}`;
};
const diamond = (x: number, y: number, r = 4.5) => `M${x} ${y - r}l${r} ${r}l${-r} ${r}l${-r} ${-r}l${r} ${-r}`;
const node = (x: number, y: number, r = 2.6) => `M${x - r} ${y - r}h${2 * r}v${2 * r}h${-2 * r}v${-2 * r}`;
/** The empty place of the ball, seen for a moment before its colour comes. */
const spot = (x: number, y: number): Line => ['thin', ring(x, y, R - 1)];
const many = <T>(n: number, one: (i: number) => T) => Array.from({ length: n }, (_, i) => one(i));

/** The top of the timeline: the ball rolls along it. */
export const STRIP = { from: 14, to: 196, top: 60 };
/** Where the ball touches the ground around its highest point in the motion drawing. */
export const BOUNCE = { from: 8, to: 124, end: 190, low: 25 };

export const five: Craft[] = [
  {
    // Sheets of a storyboard. In the first the ball sits where two thirds cross, with the way it is going to take.
    id: 'directing',
    ball: [54, 17],
    lines: [
      ['thin', 'M31 -99H163a7 7 0 0 1 7 7V-6'],
      ['thin', 'M20 -90H152a7 7 0 0 1 7 7V3'],
      ['ink', box(8, -81, 140, 92, 7)],
      spot(54, -17),
      ['blue', 'M54.6 -76V6'],
      ['blue', 'M101.4 -76V6'],
      ['blue', 'M13 -50H143'],
      ['blue', 'M13 -17H143'],
      ['ink', 'M67 -36C78 -60 102 -60 114 -37'],
      ['ink', 'M115 -47L114.5 -36L104 -40'],
      ['thin', ring(123, -17, R)],
    ],
  },
  {
    // A camera from the front: the ball is the glass of its lens.
    id: 'camera',
    ball: [90, 42],
    lines: [
      ['ink', box(20, -84, 140, 84, 12)],
      ['ink', 'M62 -84L69 -99Q71 -103 76 -103H104Q109 -103 111 -99L118 -84'],
      ['thin', 'M134 -84V-90H151V-84'],
      ['thin', 'M31 -84V-89H47V-84'],
      ['thin', 'M43 -83C47 -60 47 -24 43 -1'],
      ['ink', ring(90, -42, 36)],
      ['thin', ring(90, -42, 31)],
      spot(90, -42),
      ['blue', ring(90, -42, 21.5)],
      ...many(6, (i): Line => {
        const at = (r: number, a: number) =>
          `${(90 + r * Math.cos(a)).toFixed(1)} ${(-42 + r * Math.sin(a)).toFixed(1)}`;
        const a = (i / 6) * 6.2832;
        return ['blue', `M${at(31, a)}Q${at(28, a + 0.5)} ${at(21.5, a + 0.85)}`];
      }),
      ['thin', ring(146, -69, 3.5)],
    ],
  },
  {
    // A timeline: three shots with the ball in each, their sound, and the ball as the head of the needle.
    id: 'edit',
    ball: [92, STRIP.top + R],
    lines: [
      spot(92, -77),
      ['ink', box(4, -60, 54, 27, 4)],
      ['ink', box(62, -60, 58, 27, 4)],
      ['ink', box(124, -60, 72, 27, 4)],
      ['blue', 'M8 -39Q22 -45 34 -40T54 -41'],
      ['blue', ring(20, -47.5, 4.5)],
      ['blue', 'M66 -44Q80 -35 94 -38T116 -46'],
      ['blue', ring(108, -51.5, 4.5)],
      ['blue', 'M128 -38Q148 -50 166 -42T192 -40'],
      ['blue', ring(152, -50.5, 4.5)],
      ['ink', box(4, -28, 192, 23, 4)],
      ...many(30, (i): Line => {
        const high = 2 + 6.5 * Math.abs(Math.sin(i * 0.62) * Math.cos(i * 0.23 + 0.4));
        return ['blue', `M${11 + i * 6.1} ${(-16.5 - high).toFixed(1)}v${(2 * high).toFixed(1)}`];
      }),
    ],
  },
  {
    // The way of a bounce, drawn as an animator plans it: keys on the path, handles on the highest one, the frames between.
    id: 'motion',
    ball: [66, 84],
    lines: [
      spot(66, -84),
      ['blue', 'M8 -17Q66 -151 124 -17Q157 -67 190 -17'],
      ['thin', ring(27, -54, R)],
      ['thin', ring(105, -54, R)],
      ['thin', ring(157, -42, R)],
      ['ink', 'M22 -84H48'],
      ['ink', 'M84 -84H110'],
      ['ink', node(20, -84)],
      ['ink', node(112, -84)],
      ['ink', diamond(8, -17)],
      ['ink', diamond(124, -17)],
      ['ink', diamond(190, -17)],
    ],
  },
  {
    // The letter his Arabic name ends its first word with, and the i of the English one: the ball is the dot.
    id: 'design',
    ball: [66, 119],
    lines: [
      ['blue', 'M8 -89.5H150'],
      ['blue', 'M66 -139V10'],
      ['blue', ring(66, -119, 23)],
    ],
  },
];

/** The letter without its dot (type.json, 500 units an em, on the line at 500): where it stands, and the corners that shape it. */
export const LETTER = {
  ar: {
    at: 'translate(111.9 0) scale(-0.36 0.36) translate(0 -500)',
    nodes: [
      [115, 252],
      [186, 299],
      [90, 315],
      [16, 388],
      [71, 501],
      [195, 446],
    ],
  },
  en: {
    at: 'translate(38.6 0) scale(0.36) translate(0 -500)',
    nodes: [
      [113, 234],
      [13, 251],
      [50, 278],
      [150, 500],
      [13, 500],
    ],
  },
};

/** The hills they stand on, `u` columns from the start, in pixels down. A drawing stands at the middle of its hill or hollow. */
const hills = [
  [-4.6, 14],
  [-2.6, -6],
  [-1, 12],
  [0.36, 0],
  [1.4, 13],
  [2.4, -3],
  [3.4, 12],
  [4.36, -1],
  [5.6, 17],
  [7.4, -8],
  [9.4, 16],
];
export function crest(u: number) {
  const i = Math.min(hills.length - 2, Math.max(0, hills.findIndex(([x]) => x > u) - 1));
  const [[a, from], [b, to]] = [hills[i], hills[i + 1]];
  const t = Math.min(1, Math.max(0, (u - a) / (b - a)));
  return from + (to - from) * t * t * (3 - 2 * t);
}
/** Where on its hill each drawing stands. */
export const stand = (i: number) => crest(i + 0.38);
/** The stretch that is drawn: far enough to both sides for the widest screens. */
export const LAND = { from: -4, to: 9 };
