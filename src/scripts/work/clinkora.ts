// The Clinkora page: one number, how far the truck has gone, draws the roads and raises the buildings.
import { calm, curve, oneFilm, type Pt } from './bits';

const W = 1960;
const H = 1129;

/** Where each cut-out stands on the map, and the part of the drive in which it goes up. */
const PARTS: Record<string, { at: [number, number, number, number]; from: number; to: number; lift?: number }> = {
  chimney: { at: [229, 376, 96, 154], from: 0.74, to: 0.88 },
  north: { at: [581, 38, 372, 221], from: 0.68, to: 0.86 },
  mill: { at: [860, 105, 320, 209], from: 0.56, to: 0.74 },
  crane3: { at: [821, 251, 50, 85], from: 0.66, to: 0.78 },
  east2: { at: [1414, 30, 334, 194], from: 0.42, to: 0.6 },
  site: { at: [1291, 246, 203, 141], from: 0.52, to: 0.66 },
  west: { at: [482, 239, 236, 206], from: 0.62, to: 0.8 },
  pair: { at: [561, 379, 277, 247], from: 0.46, to: 0.64 },
  east: { at: [1485, 327, 192, 255], from: 0.32, to: 0.5 },
  yard: { at: [840, 616, 580, 205], from: 0.03, to: 0.16, lift: 0.22 },
  plant: { at: [937, 396, 488, 356], from: 0.07, to: 0.28 },
  block: { at: [528, 679, 262, 243], from: 0.42, to: 0.6 },
  crane4: { at: [372, 759, 61, 159], from: 0.58, to: 0.7 },
  block2: { at: [439, 802, 224, 186], from: 0.52, to: 0.7 },
};
/** The roads, from the plant outwards, in the drawing's own 1360 px frame. */
const ROADS: { p: Pt[]; from: number; to: number; w?: number }[] = [
  {
    p: [
      [900, 345],
      [945, 323],
      [1000, 297],
      [1034, 258],
      [1056, 218],
      [1092, 188],
      [1150, 168],
      [1205, 142],
      [1262, 114],
    ],
    from: 0.16,
    to: 0.46,
  },
  {
    p: [
      [900, 340],
      [800, 380],
      [700, 408],
      [620, 432],
      [540, 460],
      [470, 487],
      [375, 528],
    ],
    from: 0.16,
    to: 0.44,
  },
  {
    p: [
      [625, 438],
      [592, 470],
      [598, 505],
      [640, 540],
      [715, 582],
    ],
    from: 0.26,
    to: 0.44,
  },
  {
    p: [
      [610, 512],
      [560, 503],
      [500, 503],
      [430, 512],
    ],
    from: 0.38,
    to: 0.5,
  },
  {
    p: [
      [590, 450],
      [520, 440],
      [465, 420],
      [432, 395],
      [425, 365],
      [445, 335],
      [490, 312],
      [560, 295],
      [630, 290],
      [700, 280],
      [770, 262],
      [830, 240],
      [858, 205],
      [866, 150],
    ],
    from: 0.32,
    to: 0.66,
  },
  {
    p: [
      [610, 288],
      [575, 262],
      [570, 220],
    ],
    from: 0.52,
    to: 0.62,
  },
  {
    p: [
      [835, 245],
      [880, 262],
      [930, 288],
      [1000, 297],
    ],
    from: 0.56,
    to: 0.68,
  },
  {
    p: [
      [432, 385],
      [434, 430],
      [408, 475],
      [365, 510],
    ],
    from: 0.42,
    to: 0.56,
    w: 60,
  },
  {
    p: [
      [398, 380],
      [394, 430],
      [335, 505],
    ],
    from: 0.44,
    to: 0.58,
    w: 56,
  },
  {
    p: [
      [330, 580],
      [270, 590],
      [235, 640],
    ],
    from: 0.54,
    to: 0.7,
    w: 130,
  },
];
const STACKS: { at: Pt; from: number; big: number }[] = [
  { at: [858, 300], from: 0.28, big: 1 },
  { at: [838, 300], from: 0.28, big: 0.7 },
  { at: [677, 126], from: 0.74, big: 0.7 },
  { at: [697, 121], from: 0.74, big: 0.7 },
  { at: [1056, 108], from: 0.6, big: 0.55 },
  { at: [270, 287], from: 0.88, big: 0.55 },
];
const toMap = ([x, y]: Pt): Pt => [(x - 110) * 1.661, (y - 55) * 1.661];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const settle = (v: number) => 1 - (1 - v) ** 3;

export function initClinkora() {
  oneFilm();
  country();
  mark();
}

const sheet = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });

async function country() {
  const box = document.querySelector<HTMLElement>('.ck-map');
  const road = document.querySelector<HTMLElement>('.ck-road');
  const truck = document.querySelector<HTMLElement>('.ck-truck');
  const canvas = box?.querySelector('canvas');
  if (!box || !road || !truck || !canvas) return;
  const arabic = () => document.documentElement.classList.contains('lang-ar');
  const label = () =>
    road.setAttribute('aria-label', arabic() ? 'قُد الشاحنة لتبني البلد' : 'Drive the truck to build the country');
  label();
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  const ctx = canvas.getContext('2d')!;
  // phones do not need the full sheet
  const S = Math.min(1, Math.max(0.5, (box.clientWidth * Math.min(devicePixelRatio, 2)) / W));
  canvas.width = Math.round(W * S);
  canvas.height = Math.round(H * S);
  const scene = sheet(canvas.width, canvas.height);
  const veil = sheet(canvas.width, canvas.height);
  const sc = scene.getContext('2d')!;
  const ve = veil.getContext('2d')!;

  let p = 0;
  let drawn = -1;
  let far = 0;
  const place = () => {
    far = road.clientWidth - truck.offsetWidth;
    truck.style.setProperty('--x', (far * p).toFixed(1));
    truck.style.setProperty('--r', (((far * p) / (Math.PI * 0.0789 * truck.offsetWidth)) * 360).toFixed(1));
    road.style.setProperty('--p', p.toFixed(4));
    road.setAttribute('aria-valuenow', String(Math.round(p * 100)));
  };
  place();
  addEventListener('resize', place);

  const src = box.dataset.src!;
  const names = Object.keys(PARTS);
  let pics: HTMLImageElement[];
  try {
    pics = await Promise.all(['roads', ...names].map((n) => load(`${src}/${n}.webp`)));
  } catch {
    return;
  }
  const roads = pics[0];
  const lines = ROADS.map((r) => ({ ...r, q: curve(r.p.map(toMap)) }));

  // each cut-out comes up from behind the line of its own foot
  const parts = names.map((n, i) => {
    const { at, ...rest } = PARTS[n];
    const [x, y, w, h] = at.map((v) => v * S);
    const cw = Math.ceil(w);
    const ch = Math.ceil(h);
    const work = sheet(cw, ch);
    const wx = work.getContext('2d', { willReadFrequently: true })!;
    wx.drawImage(pics[i + 1], 0, 0, cw, ch);
    const data = wx.getImageData(0, 0, cw, ch).data;
    const foot = new Float32Array(cw);
    for (let c = 0; c < cw; c++)
      for (let r = ch - 1; r >= 0; r--)
        if (data[(r * cw + c) * 4 + 3] > 60) {
          foot[c] = r + 1.5;
          break;
        }
    const mask = sheet(cw, ch);
    const mx = mask.getContext('2d')!;
    for (let c = 0; c < cw; c++) {
      let f = 0;
      for (let k = -4; k <= 4; k++) f = Math.max(f, foot[Math.max(0, Math.min(cw - 1, c + k))]);
      mx.fillRect(c, 0, 1, f);
    }
    return { ...rest, x, y, w: cw, h: ch, pic: pics[i + 1], work, wx, mask };
  });

  const puff = sheet(64, 64);
  const px = puff.getContext('2d')!;
  const g = px.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,.9)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  px.fillStyle = g;
  px.fillRect(0, 0, 64, 64);
  const dust = sheet(64, 64);
  const dx = dust.getContext('2d')!;
  dx.drawImage(puff, 0, 0);
  dx.globalCompositeOperation = 'source-in';
  dx.fillStyle = '#dcbd8c';
  dx.fillRect(0, 0, 64, 64);

  const build = () => {
    sc.clearRect(0, 0, scene.width, scene.height);
    ve.globalCompositeOperation = 'source-over';
    ve.clearRect(0, 0, veil.width, veil.height);
    ve.lineCap = 'round';
    ve.lineJoin = 'round';
    for (const l of lines) {
      const e = clamp((p - l.from) / (l.to - l.from));
      if (!e) continue;
      const last = (l.q.length - 1) * e;
      const n = Math.floor(last);
      ve.beginPath();
      ve.moveTo(l.q[0][0] * S, l.q[0][1] * S);
      for (let i = 1; i <= n; i++) ve.lineTo(l.q[i][0] * S, l.q[i][1] * S);
      if (n < l.q.length - 1) {
        const [a, b] = [l.q[n], l.q[n + 1]];
        ve.lineTo((a[0] + (b[0] - a[0]) * (last - n)) * S, (a[1] + (b[1] - a[1]) * (last - n)) * S);
      }
      ve.lineWidth = (l.w ?? 48) * 1.661 * S;
      ve.stroke();
    }
    ve.globalCompositeOperation = 'source-in';
    ve.drawImage(roads, 0, 0, veil.width, veil.height);
    sc.drawImage(veil, 0, 0);
    const rest = clamp((p - 0.86) / 0.12);
    if (rest) {
      sc.globalAlpha = rest;
      sc.drawImage(roads, 0, 0, scene.width, scene.height);
      sc.globalAlpha = 1;
    }
    for (const o of parts) {
      const t = clamp((p - o.from) / (o.to - o.from));
      if (!t) continue;
      if (t === 1) {
        sc.drawImage(o.pic, o.x, o.y, o.w, o.h);
        continue;
      }
      const down = (1 - settle(t)) * o.h * (o.lift ?? 1);
      o.wx.globalCompositeOperation = 'source-over';
      o.wx.clearRect(0, 0, o.w, o.h);
      o.wx.drawImage(o.pic, 0, down, o.w, o.h);
      o.wx.globalCompositeOperation = 'destination-in';
      o.wx.drawImage(o.mask, 0, 0);
      sc.globalAlpha = o.lift ? clamp(t * 2) : 1;
      sc.drawImage(o.work, o.x, o.y);
      // the ground it pushes aside
      sc.globalAlpha = 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.15));
      for (let k = 0; k < 5; k++) {
        const r = o.w * (0.2 + 0.1 * ((k * 7) % 3)) * (0.7 + t * 0.6);
        sc.drawImage(
          dust,
          o.x + o.w * (0.1 + 0.2 * k) - r,
          o.y + o.h * (0.9 - 0.05 * (k % 2)) - r * 0.45,
          r * 2,
          r * 0.9
        );
      }
      sc.globalAlpha = 1;
    }
  };

  const paint = (sec: number) => {
    if (drawn !== p) {
      build();
      drawn = p;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(scene, 0, 0);
    if (calm()) return;
    for (const s of STACKS) {
      const on = clamp((p - s.from) / 0.06);
      if (!on) continue;
      const [x, y] = toMap(s.at);
      for (let k = 0; k < 9; k++) {
        const t = (sec * 0.085 + k / 9 + s.at[0] * 0.013) % 1;
        const r = (9 + t * 46) * s.big;
        ctx.globalAlpha = on * 0.62 * Math.min(1, t * 9) * (1 - t) ** 1.5;
        ctx.drawImage(
          puff,
          (x + t * t * 74 * s.big + Math.sin(t * 7 + k) * 5 - r) * S,
          (y - t * 116 * s.big - r) * S,
          2 * r * S,
          2 * r * S
        );
      }
    }
    ctx.globalAlpha = 1;
  };

  let goal = 0;
  let auto = !calm();
  let t0 = 0;
  let seen = true;
  let raf = 0;
  if (calm()) {
    p = goal = 1;
    place();
  }
  const LONG = 9000;
  const step = (ms: number) => {
    raf = 0;
    if (!seen) return;
    if (auto) {
      t0 ||= ms;
      const t = clamp((ms - t0) / LONG);
      // pulls away slowly, rolls, and brakes long
      p = goal = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      if (t === 1) auto = false;
      place();
    } else if (p !== goal) {
      const d = (goal - p) * 0.09;
      p += Math.max(-0.02, Math.min(0.02, d));
      if (Math.abs(goal - p) < 0.0006) p = goal;
      place();
    }
    paint(ms / 1000);
    if (!calm() || p !== goal) raf = requestAnimationFrame(step);
  };
  const go = () => (raf ||= requestAnimationFrame(step));
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) go();
  }).observe(box);
  go();

  let hold: number | null = null;
  const at = (x: number) => clamp((x - road.getBoundingClientRect().left) / Math.max(1, far));
  road.addEventListener('pointerdown', (e) => {
    auto = false;
    const x = e.clientX - road.getBoundingClientRect().left;
    const nose = far * p;
    // on the truck: take it where it is; on the road: call it over
    hold = x > nose && x < nose + truck.offsetWidth ? x - nose : truck.offsetWidth / 2;
    goal = at(e.clientX - hold);
    road.setPointerCapture(e.pointerId);
    road.classList.add('is-held');
    go();
  });
  road.addEventListener('pointermove', (e) => {
    if (hold === null) return;
    goal = at(e.clientX - hold);
    go();
  });
  const end = () => {
    hold = null;
    road.classList.remove('is-held');
  };
  road.addEventListener('pointerup', end);
  road.addEventListener('pointercancel', end);
  road.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 0.08, ArrowUp: 0.08, ArrowLeft: -0.08, ArrowDown: -0.08, Home: -1, End: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    auto = false;
    goal = clamp(goal + d);
    go();
  });
}

/** Three floors: each new one comes up from the ground and carries the ones above it. */
function mark() {
  const btn = document.querySelector<HTMLButtonElement>('.ck-mark button');
  const word = btn?.querySelector<HTMLElement>('span img');
  const faces = btn && [...btn.querySelectorAll('path')];
  if (!btn || !word || !faces) return;
  const TALL = 85.5;
  const STEP = 109.7;
  const SLOPE = 65.5 / 135;
  const ease = (v: number) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2);
  const draw = (t: number) => {
    // how far each floor is out of the ground: the top one first
    const out = [0, 0.24, 0.48].map((s) => ease(clamp((t - s) / 0.3)));
    // the foot of the building, at the ridge
    const foot = 10 + 2 * STEP + TALL;
    let y = foot;
    // from the ground up: bottom floor, middle floor, top floor
    [2, 1, 0].forEach((floor, i) => {
      const tall = TALL * out[floor];
      const top = y - tall;
      const reach = floor === 2 ? 60 : 135;
      const l = 135 * SLOPE;
      const r = reach * SLOPE;
      faces[i * 2].setAttribute('d', `M10 ${top + l}L145 ${top}V${top + tall}L10 ${top + l + tall}z`);
      faces[i * 2 + 1].setAttribute('d', `M145 ${top}L${145 + reach} ${top + r}V${top + r + tall}L145 ${top + tall}z`);
      y = top - (STEP - TALL) * out[floor] * (floor ? 1 : 0);
    });
    word.style.setProperty('--in', String(1 - ease(clamp((t - 0.66) / 0.34))));
  };
  if (calm()) return draw(1);
  draw(0);
  let raf = 0;
  const run = () => {
    if (raf) return;
    let t0 = 0;
    const step = (ms: number) => {
      t0 ||= ms;
      const t = clamp((ms - t0) / 3000);
      draw(t);
      raf = t < 1 ? requestAnimationFrame(step) : 0;
    };
    raf = requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      run();
    },
    { threshold: 0.7 }
  );
  io.observe(btn);
  btn.addEventListener('click', run);
}
