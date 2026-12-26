// The Smart Land page: a profile whose pages turn, the mark in tiles behind it, wall graphics that can be read
// up close, and a card to turn over by hand.
import { all, clamp } from './paper';
import { calm as still } from './work/bits';

const TURN = 900;

function book(root: HTMLElement, page: HTMLElement, calm: boolean, wind: (by: number) => void) {
  const leaves = all('[data-leaf]', root);
  const buttons = all<HTMLButtonElement>('[data-turn]', page);
  const count = page.querySelector<HTMLOutputElement>('[data-pages]');
  const total = leaves.length * 2;
  let at = 0;
  let touched = false;

  const rest = (leaf: HTMLElement, i: number) => {
    leaf.style.zIndex = String(i < at ? 1 + i : 20 - i);
  };
  const turn = (by: number) => {
    const next = Math.min(leaves.length, Math.max(0, at + by));
    if (next === at) return;
    const i = Math.min(next, at);
    const leaf = leaves[i];
    at = next;
    wind(by);
    // Above everything while it is in the air, then into its place in the pile.
    leaf.style.zIndex = String(by > 0 ? 40 + i : 60 - i);
    leaf.classList.toggle('is-turned', i < at);
    window.setTimeout(() => rest(leaf, i), calm ? 0 : TURN);
    root.style.setProperty('--shift', at === 0 ? '25%' : at === leaves.length ? '-25%' : '0%');
    leaves.slice(at, at + 2).forEach((l) => all<HTMLImageElement>('img', l).forEach((m) => (m.loading = 'eager')));
    if (count)
      count.value =
        at === 0 ? `1 / ${total}` : at === leaves.length ? `${total} / ${total}` : `${at * 2}-${at * 2 + 1} / ${total}`;
    buttons.forEach((b) => (b.disabled = Number(b.dataset.turn) > 0 ? at === leaves.length : at === 0));
  };
  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      touched = true;
      turn(Number(b.dataset.turn));
    })
  );
  buttons.forEach((b) => (b.disabled = Number(b.dataset.turn) < 0));

  // A swipe on the book turns it too.
  let from = 0;
  root.addEventListener('touchstart', (e) => (from = e.touches[0].clientX), { passive: true });
  root.addEventListener('touchend', (e) => {
    const gone = e.changedTouches[0].clientX - from;
    if (Math.abs(gone) < 40) return;
    e.preventDefault();
    touched = true;
    turn(gone > 0 ? 1 : -1);
  });

  // It opens by itself once, so it is clear that it can be read.
  if (calm) return;
  const io = new IntersectionObserver(
    (es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      window.setTimeout(() => !touched && turn(1), 900);
    },
    { threshold: 0.6 }
  );
  io.observe(root);
}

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

/** The mark: its tiles travel in from outside, then give way to the hand and to the air of a turning page. */
function mark(svg: SVGSVGElement | null) {
  const none = () => {};
  if (!svg || still()) return none;
  // they come in from the edge of the page the mark stands at
  const edge = document.documentElement.classList.contains('lang-ar') ? -380 : 380;
  const tiles = all<SVGPathElement>('path', svg).map((el) => {
    const [x, y] = [Number(el.dataset.x), Number(el.dataset.y)];
    // the star of the mark is the first to land; the rest close around it
    const [dx, dy] = [x - 700, y - 385];
    const far = Math.hypot(dx, dy) || 1;
    const seed = Math.sin(x * 12.9 + y * 78.2) * 43758.5;
    const odd = seed - Math.floor(seed);
    return {
      el,
      x,
      y,
      from: { x: (dx / far) * (500 + 500 * odd) + edge, y: (dy / far) * (420 + 420 * odd), r: (odd - 0.5) * 150 },
      wait: 120 + far * 1.5 + odd * 160,
      now: { x: 0, y: 0, r: 0 },
    };
  });
  let t0 = 0;
  let last = 0;
  let raf = 0;
  let hand: { x: number; y: number } | null = null;
  let gust = { at: -1e9, by: 1 };
  const LAND = 1500;

  const step = (ms: number) => {
    raf = 0;
    t0 ||= ms;
    const dt = Math.min(0.05, (ms - (last || ms)) / 1000);
    last = ms;
    let busy = false;
    for (const t of tiles) {
      const e = clamp((ms - t0 - t.wait) / LAND);
      const away = (1 - e) ** 4;
      let [x, y, r] = [0, 0, 0];
      if (hand) {
        const [dx, dy] = [t.x - hand.x, t.y - hand.y];
        const d = Math.hypot(dx, dy) || 1;
        const push = clamp(1 - d / 330) ** 2;
        x = (dx / d) * push * 74;
        y = (dy / d) * push * 74;
        r = (dx > 0 ? 1 : -1) * push * 16;
      }
      // the air of the page crosses the tiles from the side of the book
      const w = (ms - gust.at - (1000 - t.x) * 0.45) / 900;
      if (w > 0 && w < 1) {
        const a = Math.sin(Math.PI * w) ** 2;
        x -= a * 34 * gust.by;
        y += a * 12 * Math.sin(t.y);
        r += a * 7 * Math.cos(t.x);
      }
      if (e < 1 || ms - gust.at < 1500) busy = true;
      const k = 1 - Math.exp(-dt / 0.16);
      t.now.x += (x - t.now.x) * k;
      t.now.y += (y - t.now.y) * k;
      t.now.r += (r - t.now.r) * k;
      if (Math.abs(x - t.now.x) + Math.abs(y - t.now.y) + Math.abs(r - t.now.r) > 0.05) busy = true;
      t.el.setAttribute(
        'transform',
        `translate(${(t.now.x + t.from.x * away).toFixed(2)} ${(t.now.y + t.from.y * away).toFixed(2)}) rotate(${(t.now.r + t.from.r * away).toFixed(2)} ${t.x} ${t.y})`
      );
      t.el.style.opacity = String(clamp(e * 5));
    }
    if (busy) go();
    else last = 0;
  };
  const go = () => (raf ||= requestAnimationFrame(step));
  go();
  const stage = svg.parentElement!;
  const follow = (e: PointerEvent) => {
    const m = svg.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    hand = { x: p.x, y: p.y };
    go();
  };
  stage.addEventListener('pointermove', follow);
  stage.addEventListener('pointerdown', follow);
  const leave = () => {
    hand = null;
    go();
  };
  stage.addEventListener('pointerleave', leave);
  stage.addEventListener('pointercancel', leave);
  return (by: number) => {
    gust = { at: performance.now() + 120, by };
    go();
  };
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

/** The card: follows the hand, then comes to rest on the nearest side. */
function card(btn: HTMLElement | null) {
  if (!btn) return;
  const arabic = () => document.documentElement.classList.contains('lang-ar');
  const label = () => btn.setAttribute('aria-label', arabic() ? 'اقلب البطاقة' : 'Turn the card over');
  label();
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  const REST = -18;
  let side = still() ? 0 : -1;
  let [ry, rx] = [side * 180 + REST, 6];
  let [gy, gx] = [ry, rx];
  let raf = 0;
  let last = 0;
  let slow = 0.42;
  const draw = () => {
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
  const wind = mark(page.querySelector<SVGSVGElement>('.sl-mark'));
  if (root) book(root, page, still(), wind);
  const walls = all('[data-wall]', page);
  walls.forEach(wall);
  approach(walls);
  card(page.querySelector<HTMLElement>('.sl-card'));
}
