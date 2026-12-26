// Blue economy: Mehdi turns under the hand, the crew change jobs, the sea changes weather.
import { drag, oneFilm, turnTo, watch } from './bits';

const cast = '/projects/blue-economy/cast/';

// Six stops of a full turn; the last two are the first ones seen from his other side.
const turns = [
  { src: 'mehdi-front', view: 0 },
  { src: 'mehdi-quarter', view: 1 },
  { src: 'mehdi-side', view: 2 },
  { src: 'mehdi-back', view: 3 },
  { src: 'mehdi-side', view: 2, mirror: true },
  { src: 'mehdi-quarter', view: 1, mirror: true },
];

function mehdi() {
  const stage = document.querySelector<HTMLElement>('.be-stage');
  const img = stage?.querySelector('img');
  if (!stage || !img) return;
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('.be-views button')];
  let at = 1;
  let busy = false;
  const go = async (n: number) => {
    const to = ((n % 6) + 6) % 6;
    if (to === at || busy) return;
    busy = true;
    at = to;
    const t = turns[to];
    stage.setAttribute('aria-valuenow', String(to));
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === t.view)));
    await turnTo(img, `${cast}${t.src}.webp`, t.mirror);
    busy = false;
  };
  let from = at;
  drag(
    stage,
    70,
    () => (from = at),
    (n) => go(from + n)
  );
  stage.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    go(at + d);
  });
  tabs.forEach((b, i) => b.addEventListener('click', () => go(i)));
}

interface Pose {
  src: string;
  en: string;
  ar: string;
}

function crew() {
  document.querySelectorAll<HTMLButtonElement>('.be-hand').forEach((hand, k) => {
    const poses: Pose[] = JSON.parse(hand.dataset.poses ?? '[]');
    const img = hand.querySelector('img');
    const label = hand.querySelector<HTMLElement>('.be-act > span');
    if (!img || !label || !poses.length) return;
    let at = 0;
    const next = () => {
      at = (at + 1) % poses.length;
      const p = poses[at];
      turnTo(img, `${cast}${p.src}.webp`);
      label.dataset.ar = p.ar;
      label.dataset.en = p.en;
      label.textContent = document.documentElement.classList.contains('lang-ar') ? p.ar : p.en;
    };
    // They keep working on their own until someone takes over.
    let timer = 0;
    const near = new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        timer = window.setInterval(next, 5200 + k * 900);
    });
    near.observe(hand);
    hand.addEventListener('click', () => {
      near.disconnect();
      clearInterval(timer);
      next();
    });
  });
}

function weather() {
  const frames = [...document.querySelectorAll<HTMLElement>('.be-frames img')];
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('.be-tabs button')];
  let top = 3;
  let at = 2;
  tabs.forEach((b, i) =>
    b.addEventListener('click', () => {
      if (i === at) return;
      const fromRight = i < at;
      at = i;
      tabs.forEach((t, k) => t.setAttribute('aria-pressed', String(k === i)));
      const f = frames[i];
      f.style.zIndex = String(++top);
      f.animate([{ clipPath: fromRight ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], {
        duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1300,
        easing: 'cubic-bezier(.62,.02,.16,1)',
      });
    })
  );
}

function habits() {
  const all = [...document.querySelectorAll<HTMLButtonElement>('.be-habit')];
  const open = (b: Element) => all.forEach((x) => x.classList.toggle('is-open', x === b));
  all.forEach((b) => {
    b.addEventListener('click', () => open(b));
    b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && open(b));
    b.addEventListener('focus', () => open(b));
  });
}

export function initBlueEconomy() {
  mehdi();
  crew();
  weather();
  habits();
  oneFilm();
  document
    .querySelectorAll<HTMLButtonElement>('.be-flip')
    .forEach((b) =>
      b.addEventListener('click', () =>
        b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'))
      )
    );
  watch(document.querySelectorAll('[data-watch]'));
}
