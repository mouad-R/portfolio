// The Youmid page: the plane sits exactly where it is printed, then the scroll flies it along the route.
import { calm, curve, type Pt } from './bits';

// One spread is 3840 × 2160 in its own units; the plane is printed 1656 units wide.
const UNITS = 3840;
const PLANE = 1656;
/** sheet, x, y on it, size against the printed one, and how far down the screen the plane should be there. */
type Stop = { s: 0 | 1 | 2; x: number; y: number; size: number; view?: number };

// the dashes printed on the second spread, loop included
const PRINTED: Pt[] = [
  [1435, 1047],
  [1505, 1042],
  [1580, 1051],
  [1650, 1076],
  [1715, 1113],
  [1760, 1150],
  [1805, 1200],
  [1835, 1250],
  [1843, 1295],
  [1830, 1325],
  [1805, 1332],
  [1780, 1326],
  [1753, 1300],
  [1738, 1260],
  [1732, 1215],
  [1740, 1170],
  [1758, 1135],
  [1790, 1107],
  [1835, 1086],
  [1885, 1080],
  [1940, 1095],
  [1990, 1125],
  [2040, 1175],
  [2080, 1230],
  [2125, 1290],
  [2170, 1340],
  [2220, 1387],
  [2280, 1433],
  [2340, 1470],
  [2412, 1512],
];
// once around the globe, tilted; the first half of it is behind
const orbit = (t: number): Pt => {
  const [a, b] = [790 * Math.cos(t), -320 * Math.sin(t)];
  return [738 + a * 0.966 + b * 0.259, 1235 - a * 0.259 + b * 0.966];
};
const ROUND = Array.from({ length: 15 }, (_, i) => 0.1 + (i / 14) * (Math.PI * 1.66));

const STOPS: Stop[] = [
  { s: 0, x: 1920, y: 1003, size: 1 },
  { s: 0, x: 1920, y: 740, size: 0.86 },
  { s: 0, x: 2040, y: 470, size: 0.64 },
  { s: 0, x: 2560, y: 330, size: 0.48 },
  { s: 0, x: 3160, y: 520, size: 0.4 },
  { s: 0, x: 3560, y: 1120, size: 0.36, view: 0.4 },
  { s: 0, x: 3640, y: 1800, size: 0.34 },
  { s: 0, x: 3540, y: 2380, size: 0.33 },
  { s: 1, x: 2700, y: -560, size: 0.32, view: 0.46 },
  { s: 1, x: 1500, y: -470, size: 0.3 },
  { s: 1, x: 620, y: -160, size: 0.28 },
  { s: 1, x: 420, y: 480, size: 0.24, view: 0.46 },
  { s: 1, x: 860, y: 960, size: 0.2 },
  ...PRINTED.map(([x, y], i) => ({
    s: 1 as const,
    x,
    y,
    size: 0.17,
    view: i === 0 ? 0.56 : i === PRINTED.length - 1 ? 0.42 : undefined,
  })),
  { s: 1, x: 2900, y: 1700, size: 0.2 },
  { s: 1, x: 3330, y: 2080, size: 0.26 },
  { s: 2, x: 3000, y: -480, size: 0.28, view: 0.44 },
  { s: 2, x: 2350, y: 60, size: 0.24 },
  { s: 2, x: 1960, y: 640, size: 0.18 },
  ...ROUND.map((t, i) => {
    const [x, y] = orbit(t);
    // smaller behind the globe, larger in front of it
    const size = 0.155 - 0.05 * Math.sin(t);
    return { s: 2 as const, x, y, size, view: i === 0 ? 0.62 : i === ROUND.length - 1 ? 0.5 : undefined };
  }),
];
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export function initYoumid() {
  const sky = document.querySelector<HTMLElement>('.ym-sky');
  const plane = document.querySelector<HTMLElement>('.ym-plane');
  const trail = document.querySelector<SVGSVGElement>('.ym-trail');
  const sheets = [...document.querySelectorAll<HTMLElement>('.ym-sheet')];
  if (!sky || !plane || !trail || sheets.length < 3) return;
  const body = plane.querySelector<HTMLImageElement>('.ym-body')!;
  const shade = plane.querySelector<HTMLImageElement>('.ym-shade')!;

  let way: { x: number; y: number; at: number; size: number; hide: boolean }[] = [];
  let keys: { scroll: number; at: number }[] = [];
  let dashes: { el: SVGPathElement; at: number }[] = [];
  let base = 0;
  let long = 0;

  const measure = () => {
    const o = sky.getBoundingClientRect();
    const box = sheets.map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - o.left, y: r.top - o.top, k: r.width / UNITS };
    });
    const top = o.top + scrollY;
    base = box[0].k * PLANE;
    const px = STOPS.map((p): Pt => [box[p.s].x + p.x * box[p.s].k, box[p.s].y + p.y * box[p.s].k]);
    const STEP = 12;
    const line = curve(px, STEP);
    const firstRound = STOPS.length - ROUND.length;
    let at = 0;
    way = line.map(([x, y], i) => {
      if (i) at += Math.hypot(x - line[i - 1][0], y - line[i - 1][1]);
      const n = Math.min(STOPS.length - 1, Math.floor(i / STEP));
      const f = (i % STEP) / STEP;
      const next = STOPS[Math.min(STOPS.length - 1, n + 1)];
      const turn = n < firstRound ? -1 : ROUND[Math.min(ROUND.length - 1, n - firstRound)];
      return {
        x,
        y,
        at,
        size: STOPS[n].size + (next.size - STOPS[n].size) * f,
        hide: turn >= 0 && turn < Math.PI * 0.98,
      };
    });
    long = at;
    keys = [{ scroll: 0, at: 0 }];
    STOPS.forEach((p, i) => {
      if (p.view === undefined) return;
      const w = way[i * STEP];
      const last = keys[keys.length - 1];
      keys.push({ scroll: Math.max(last.scroll + 60, top + w.y - p.view * innerHeight), at: w.at });
    });

    // the dashes end where the globe begins
    trail.replaceChildren();
    dashes = [];
    const stopAt = way[firstRound * STEP].at;
    const small = innerWidth < 760;
    const [on, gap] = small ? [9, 9] : [15, 13];
    for (let a = base * 0.3; a < stopAt; a += on + gap) {
      const [p, q, r] = [find(a), find(a + on / 2), find(a + on)];
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      el.setAttribute(
        'd',
        `M${p.x.toFixed(1)} ${p.y.toFixed(1)}Q${q.x.toFixed(1)} ${q.y.toFixed(1)} ${r.x.toFixed(1)} ${r.y.toFixed(1)}`
      );
      trail.append(el);
      dashes.push({ el, at: a + on });
    }
  };

  /** The point of the route at a distance from its start. */
  const find = (d: number) => {
    let [lo, hi] = [0, way.length - 1];
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (way[m].at <= d) lo = m;
      else hi = m;
    }
    const [a, b] = [way[lo], way[hi]];
    const f = clamp((d - a.at) / Math.max(0.001, b.at - a.at));
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, size: a.size + (b.size - a.size) * f, hide: a.hide };
  };
  const wanted = () => {
    const s = scrollY;
    for (let i = 1; i < keys.length; i++) {
      const [a, b] = [keys[i - 1], keys[i]];
      if (s < b.scroll) return a.at + (b.at - a.at) * clamp((s - a.scroll) / (b.scroll - a.scroll));
    }
    return long;
  };

  let lift = 0;
  let now = 0;
  let heading = 0;
  const angle = (d: number, r: number) => {
    const [a, b] = [find(Math.max(0, d - r)), find(Math.min(long, d + r))];
    return Math.atan2(b.y - a.y, b.x - a.x);
  };
  const put = () => {
    const p = find(now);
    const w = base * p.size * (1 + 0.035 * lift);
    const h = (w * 1886) / PLANE;
    const r = Math.max(10, w * 0.22);
    // printed nose up; it takes the direction of the route as it leaves
    heading = (angle(now, r) + Math.PI / 2) * clamp(now / (base * 0.45));
    // it leans into the turn
    let bend = angle(Math.min(long, now + r), r) - angle(Math.max(0, now - r), r);
    bend = Math.atan2(Math.sin(bend), Math.cos(bend));
    const roll = clamp(bend * 0.62, -0.75, 0.75) * clamp(now / (base * 0.7));
    const high = Math.max(lift * 0.32, clamp(now / (base * 0.9)));
    // drawn at the nearest of three sizes, so its edges stay clean when it is far away
    const step = p.size > 0.5 ? 1 : p.size > 0.25 ? 0.5 : 0.25;
    body.style.width = `${base * step}px`;
    shade.style.width = `${base}px`;
    const s = w / base;
    const place = (x: number, y: number, k: number) =>
      `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${heading.toFixed(4)}rad) perspective(${(base * 2.4).toFixed(0)}px) rotateY(${roll.toFixed(4)}rad) scale(${k.toFixed(4)}) translate(-50%,-50%)`;
    body.style.transform = place(p.x, p.y, s / step);
    const far = high * Math.min(1, 0.45 + p.size) * w;
    shade.style.transform = place(p.x + 0.02 * w + far * 0.1, p.y + 0.035 * w + far * 0.17, s * 1.222);
    shade.style.opacity = (0.5 - 0.2 * high).toFixed(3);
    plane.classList.toggle('is-behind', p.hide);
    // the plane covers the newest dash with its own tail
    const tail = now - h * 0.42;
    for (const d of dashes) d.el.classList.toggle('is-on', d.at < tail);
  };

  measure();
  if (calm()) {
    put();
    plane.classList.add('is-set');
    dashes.forEach((d) => d.el.classList.add('is-on'));
    addEventListener('resize', () => {
      measure();
      put();
      dashes.forEach((d) => d.el.classList.add('is-on'));
    });
    return;
  }

  now = wanted();
  put();
  Promise.all([body, shade, sheets[0].querySelector('img')!].map((i) => i.decode().catch(() => {}))).then(() => {
    plane.classList.add('is-set');
    born = performance.now() + 700;
    go();
  });

  let born = Infinity;
  let raf = 0;
  let last = 0;
  const step = (ms: number) => {
    raf = 0;
    const dt = Math.min(0.05, (ms - (last || ms)) / 1000);
    last = ms;
    const t = clamp((ms - born) / 1500);
    lift = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    const goal = wanted();
    now += (goal - now) * (1 - Math.exp(-dt / 0.2));
    if (Math.abs(goal - now) < 0.3) now = goal;
    put();
    if (now !== goal || lift < 1) go();
    else last = 0;
  };
  const go = () => (raf ||= requestAnimationFrame(step));
  addEventListener('scroll', go, { passive: true });
  let wide = 0;
  new ResizeObserver(() => {
    const key = sky.clientWidth * 1e5 + sky.clientHeight;
    if (key === wide) return;
    wide = key;
    measure();
    now = wanted();
    go();
  }).observe(sky);
}
