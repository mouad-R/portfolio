// What the project pages with a live book share: the strip of spreads, the two arrows, the keyboard, flat pages for a
// browser that cannot draw the book, and films that only play while they are on screen.
import type { Book } from './book3d';
import { calm as still } from './bits';

const all = <T extends HTMLElement>(q: string, root: ParentNode) => [...root.querySelectorAll<T>(q)];

/** Settles once an element is this near the screen. */
export const near = (el: Element, rootMargin: string, threshold = 0) =>
  new Promise<void>((ok) => {
    const io = new IntersectionObserver(
      (list) => {
        if (!list.some((e) => e.isIntersecting)) return;
        io.disconnect();
        ok();
      },
      { rootMargin, threshold }
    );
    io.observe(el);
  });

/** The films play while they are on screen and rest when they are not. With less motion asked for they stay still. */
export function films(list: HTMLVideoElement[]) {
  if (still()) return list.forEach((v) => (v.controls = true));
  const io = new IntersectionObserver(
    (seen) =>
      seen.forEach((e) => {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      }),
    { threshold: 0.12 }
  );
  list.forEach((v) => {
    v.muted = true;
    io.observe(v);
  });
}

export async function bookPage(
  root: HTMLElement,
  o: {
    /** the first letters of its class names */
    name: string;
    bound: 'right' | 'left';
    /** the last page, the outside of the back cover */
    pages: number;
    flat: (n: number) => string;
    create: (canvas: HTMLCanvasElement, small: boolean, change: (at: number) => void) => Promise<Book | null>;
    /** the spread it opens at by itself, once, so it is clear that it can be read */
    open?: number;
  }
) {
  const calm = still();
  const canvas = root.querySelector<HTMLCanvasElement>('canvas')!;
  const strip = root.querySelector<HTMLElement>(`.${o.name}-strip`)!;
  const keys = all<HTMLButtonElement>('button', strip);
  const arrows = all<HTMLButtonElement>('[data-turn]', root);
  const flat = all<HTMLImageElement>(`.${o.name}-flat img`, root);
  if (o.bound === 'left') flat.reverse();
  const last = o.pages / 2;
  let at = 0;
  let live: Book | null = null;

  const label = () => {
    const ar = document.documentElement.classList.contains('lang-ar');
    for (const b of arrows) {
      const on = Number(b.dataset.turn) > 0;
      b.setAttribute(
        'aria-label',
        on ? (ar ? 'الصفحة التالية' : 'Next page') : ar ? 'الصفحة السابقة' : 'Previous page'
      );
    }
  };
  label();
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  const show = (now: number) => {
    at = now;
    keys.forEach((k, i) => (i === now ? k.setAttribute('aria-current', 'true') : k.removeAttribute('aria-current')));
    arrows.forEach((b) => (b.disabled = Number(b.dataset.turn) > 0 ? now === last : now === 0));
    const k = keys[now];
    strip.scrollTo({
      left: k.offsetLeft - strip.clientWidth / 2 + k.offsetWidth / 2,
      behavior: calm ? 'auto' : 'smooth',
    });
  };
  const go = (to: number) => {
    const next = Math.max(0, Math.min(last, to));
    if (live) return live.go(next);
    // the page still to be read, then the one already read
    flat[0].hidden = next === last;
    flat[1].hidden = next === 0;
    if (next < last) flat[0].src = o.flat(next * 2 + 1);
    if (next > 0) flat[1].src = o.flat(next * 2);
    show(next);
  };
  let touched = false;
  keys.forEach((k, i) =>
    k.addEventListener('click', () => {
      touched = true;
      go(i);
    })
  );
  const by = (n: number) => {
    touched = true;
    go(at + n);
  };
  arrows.forEach((b) => b.addEventListener('click', () => by(Number(b.dataset.turn))));
  root.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    by(o.bound === 'right' ? d : -d);
  });
  canvas.addEventListener('pointerdown', () => (touched = true));
  show(0);

  await near(root, '500px');
  const small = Math.min(innerWidth, innerHeight) < 600;
  live = await o.create(canvas, small, show).catch(() => null);
  if (!live) return;
  if (at) live.go(at);
  root.classList.add('is-live');
  if (calm) return;
  await near(canvas, '0px', 0.6);
  setTimeout(() => !touched && live?.go(o.open ?? 1), 1100);
}
