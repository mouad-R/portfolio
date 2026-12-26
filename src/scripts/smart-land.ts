// The Smart Land page: a film of the profile, the profile itself as a book of bending paper, wall graphics that
// can be read up close, and a cotton card to turn over by hand.
import { all, clamp } from './paper';
import { calm as still } from './work/bits';

/** The profile: a live book when the browser can, two flat pages when it cannot. */
async function book(root: HTMLElement, calm: boolean) {
  const canvas = root.querySelector<HTMLCanvasElement>('canvas')!;
  const strip = root.querySelector<HTMLElement>('.sl-strip')!;
  const keys = all<HTMLButtonElement>('button', strip);
  const arrows = all<HTMLButtonElement>('[data-turn]', root);
  const flat = all<HTMLImageElement>('.sl-flat img', root);
  const pages = root.dataset.pages!;
  let at = 0;
  let live: Awaited<ReturnType<typeof import('./smart-land/book').createBook>> = null;

  const label = () => {
    const ar = document.documentElement.classList.contains('lang-ar');
    arrows[0].setAttribute('aria-label', ar ? 'الصفحة التالية' : 'Next page');
    arrows[1].setAttribute('aria-label', ar ? 'الصفحة السابقة' : 'Previous page');
  };
  label();
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  const show = (now: number) => {
    at = now;
    keys.forEach((k, i) => (i === now ? k.setAttribute('aria-current', 'true') : k.removeAttribute('aria-current')));
    arrows.forEach((b) => (b.disabled = Number(b.dataset.turn) > 0 ? now === keys.length - 1 : now === 0));
    const k = keys[now];
    strip.scrollTo({
      left: k.offsetLeft - strip.clientWidth / 2 + k.offsetWidth / 2,
      behavior: calm ? 'auto' : 'smooth',
    });
  };
  const go = (to: number) => {
    const next = Math.max(0, Math.min(keys.length - 1, to));
    if (live) return live.go(next);
    const name = (n: number) => `${pages}/${String(n).padStart(2, '0')}.webp`;
    flat[0].hidden = next === 10;
    flat[1].hidden = next === 0;
    if (next < 10) flat[0].src = name(next * 2 + 1);
    if (next > 0) flat[1].src = name(next * 2);
    show(next);
  };
  let touched = false;
  const by = (n: number) => {
    touched = true;
    go(at + n);
  };
  keys.forEach((k, i) =>
    k.addEventListener('click', () => {
      touched = true;
      go(i);
    })
  );
  arrows.forEach((b) => b.addEventListener('click', () => by(Number(b.dataset.turn))));
  root.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    by(d);
  });
  canvas.addEventListener('pointerdown', () => (touched = true));
  show(0);

  await near(root, '500px');
  const { createBook } = await import('./smart-land/book');
  const small = Math.min(innerWidth, innerHeight) < 600;
  live = await createBook(canvas, {
    pages: small ? `${pages}/s` : pages,
    gobo: `${root.dataset.light}/mark.webp`,
    plaster: `${root.dataset.light}/plaster.webp`,
    still: calm,
    change: show,
  }).catch(() => null);
  if (!live) return;
  if (at) live.go(at);
  root.classList.add('is-live');
  if (calm) return;
  // It opens by itself once, so it is clear that it can be read.
  await near(canvas, '0px', 0.6);
  setTimeout(() => !touched && live?.go(1), 1100);
}

/** Settles once an element is this near the screen. */
const near = (el: Element, rootMargin: string, threshold = 0) =>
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

function wall(figure: HTMLElement) {
  const view = figure.querySelector<HTMLElement>('.sl-wall');
  const button = figure.querySelector('button');
  if (!view || !button) return;
  const zoom = (on: boolean, x = 0.75, y = 0.4) => {
    figure.classList.toggle('is-near', on);
    button.setAttribute('aria-pressed', String(on));
    view.scrollLeft = x * view.scrollWidth - view.clientWidth / 2;
    view.scrollTop = y * view.scrollHeight - view.clientHeight / 2;
  };
  button.addEventListener('click', () => zoom(!figure.classList.contains('is-near')));

  // With a mouse: click a spot to come closer, drag to move around. Touch scrolls by itself.
  let start: { x: number; y: number; left: number; top: number } | undefined;
  let moved = false;
  view.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button) return;
    start = { x: e.clientX, y: e.clientY, left: view.scrollLeft, top: view.scrollTop };
    moved = false;
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', (e) => {
    if (!start) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4) moved = true;
    view.scrollLeft = start.left - (e.clientX - start.x);
    view.scrollTop = start.top - (e.clientY - start.y);
  });
  view.addEventListener('pointerup', (e) => {
    if (!start) return;
    start = undefined;
    if (moved) return;
    const box = view.getBoundingClientRect();
    zoom(
      !figure.classList.contains('is-near'),
      (view.scrollLeft + e.clientX - box.left) / view.scrollWidth,
      (view.scrollTop + e.clientY - box.top) / view.scrollHeight
    );
  });
  view.addEventListener('pointercancel', () => (start = undefined));
}

/** Each wall turns to face the visitor as it comes up the screen. */
function approach(figures: HTMLElement[]) {
  if (still()) return;
  let raf = 0;
  const step = () => {
    raf = 0;
    for (const f of figures) {
      const r = f.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) continue;
      const t = clamp((innerHeight - r.top) / Math.min(innerHeight * 0.72, r.height + innerHeight * 0.16));
      f.style.setProperty('--near', (1 - (1 - t) ** 2.2).toFixed(4));
    }
  };
  const go = () => (raf ||= requestAnimationFrame(step));
  addEventListener('scroll', go, { passive: true });
  addEventListener('resize', go);
  go();
}

/** The films play while they are on screen and rest when they are not. With less motion asked for they stay still. */
function films(list: HTMLVideoElement[]) {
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

/** The card: follows the hand, then comes to rest on the nearest side. */
function card(btn: HTMLElement | null) {
  if (!btn) return;
  const arabic = () => document.documentElement.classList.contains('lang-ar');
  const label = () => btn.setAttribute('aria-label', arabic() ? 'اقلب البطاقة' : 'Turn the card over');
  label();
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  const REST = 27;
  let side = still() ? 0 : -1;
  let [ry, rx] = [side * 180 + REST, 6];
  let [gy, gx] = [ry, rx];
  let raf = 0;
  let last = 0;
  let slow = 0.42;
  let live: Awaited<ReturnType<typeof import('./smart-land/card').createCard>> = null;
  const draw = () => {
    live?.set(ry, rx);
    btn.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    btn.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    const c = Math.cos(((ry - 20) * Math.PI) / 180);
    btn.style.setProperty('--lit', (0.72 + 0.4 * Math.abs(c)).toFixed(3));
    btn.style.setProperty('--wide', (0.3 + 0.7 * Math.abs(Math.cos((ry * Math.PI) / 180))).toFixed(3));
  };
  const step = (ms: number) => {
    raf = 0;
    const k = 1 - Math.exp(-Math.min(0.05, (ms - (last || ms)) / 1000) / slow);
    last = ms;
    ry += (gy - ry) * k;
    rx += (gx - rx) * k;
    if (Math.abs(gy - ry) + Math.abs(gx - rx) < 0.05) [ry, rx, last] = [gy, gx, 0];
    else raf = requestAnimationFrame(step);
    draw();
  };
  const go = () => (raf ||= requestAnimationFrame(step));
  const rest = () => {
    [gy, gx] = [side * 180 + REST, 6];
    if (still()) [ry, rx] = [gy, gx];
    go();
  };
  draw();
  const canvas = btn.querySelector<HTMLCanvasElement>('canvas')!;
  void near(btn, '500px')
    .then(() => import('./smart-land/card'))
    .then((m) => m.createCard(canvas, { art: btn.dataset.art!, light: btn.dataset.light! }))
    .then((c) => {
      if (!c) return;
      live = c;
      draw();
      btn.classList.add('is-live');
    })
    .catch(() => {});
  btn.addEventListener('pointermove', (e) => {
    const b = btn.getBoundingClientRect();
    if (!still()) live?.lamp(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
  });
  if (!still()) {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        side = 0;
        rest();
      },
      { threshold: 0.75 }
    );
    io.observe(btn);
  }
  let from: { x: number; y: number; ry: number } | null = null;
  let moved = false;
  btn.addEventListener('pointerdown', (e) => {
    from = { x: e.clientX, y: e.clientY, ry: gy };
    moved = false;
    btn.setPointerCapture(e.pointerId);
    btn.classList.add('is-held');
  });
  btn.addEventListener('pointermove', (e) => {
    if (!from) return;
    const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
    if (Math.abs(dx) > 6) moved = true;
    if (!moved) return;
    slow = 0.09;
    gy = from.ry + dx * 0.55;
    gx = Math.max(-16, Math.min(20, 6 - dy * 0.12));
    go();
  });
  const end = () => {
    if (!from) return;
    from = null;
    btn.classList.remove('is-held');
    if (!moved) return;
    slow = 0.28;
    side = Math.round((gy - REST) / 180);
    rest();
  };
  btn.addEventListener('pointerup', end);
  btn.addEventListener('pointercancel', end);
  // a press without a drag, or the keyboard
  btn.addEventListener('click', () => {
    if (moved) {
      moved = false;
      return;
    }
    slow = 0.3;
    side += 1;
    rest();
  });
}

export function initSmartLand() {
  const page = document.querySelector<HTMLElement>('.sl');
  if (!page || page.dataset.ready) return;
  page.dataset.ready = '1';
  const root = page.querySelector<HTMLElement>('[data-book]');
  if (root) void book(root, still());
  films(all<HTMLVideoElement>('.sl-film', page));
  const walls = all('[data-wall]', page);
  walls.forEach(wall);
  approach(walls);
  card(page.querySelector<HTMLElement>('.sl-card'));
}
