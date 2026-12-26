// The places of the film «قطرة», for its page (src/pages/work/qatra.astro).
import type { Bi } from '~/data/case-studies';

export interface Stop {
  /** The second of the film at which the flight rests here. */
  at: number;
  name: Bi;
  /** What the voice says here. */
  say: Bi;
  /** An opening through which the next place is already seen: its middle and width, in percent of the picture. */
  gate?: { x: number; y: number; w: number };
}

const b = (en: string, ar: string): Bi => ({ en, ar });

/** Seconds of the whole film. Its last frame is its first, so the flight can go round. */
export const length = 22.4;

export const stops: Stop[] = [
  {
    at: 4.87,
    name: b('The destination', 'الوجهة'),
    say: b(
      'This water crossed more than 400 kilometres to reach you.',
      'هذا الماء قطع أكثر من أربعمئة كيلومتر ليصل إليك.'
    ),
    gate: { x: 49.6, y: 51, w: 25 },
  },
  {
    at: 7.1,
    name: b('The Gulf', 'الخليج'),
    say: b('It left the sea salty.', 'خرج من البحر مالحًا.'),
  },
  {
    at: 9.7,
    name: b('The membrane', 'الغشاء'),
    say: b('It crossed a membrane that salt cannot pass,', 'عبر غشاءً لا يمرّ منه الملح،'),
    gate: { x: 50.2, y: 51.9, w: 63 },
  },
  {
    at: 11.33,
    name: b('Fresh water', 'الماء العذب'),
    say: b('and turned fresh.', 'فصار عذبًا.'),
    gate: { x: 48.2, y: 55.3, w: 19 },
  },
  {
    at: 12.6,
    name: b('The desert', 'الصحراء'),
    say: b('It crossed the desert, night and day, without a stop.', 'وقطع الصحراء، ليلًا ونهارًا، بلا توقّف.'),
  },
  {
    at: 17.03,
    name: b('Riyadh', 'الرياض'),
    say: b('Then it climbed to Riyadh.', 'ثم صعد إلى الرياض.'),
    gate: { x: 43.2, y: 38.4, w: 29 },
  },
  {
    at: 20.75,
    name: b('Your glass', 'كأسك'),
    say: b('And it reached you. Don’t leave it half full.', 'حتى وصل إليك. لا تتركه نصف ممتلئ.'),
  },
];
