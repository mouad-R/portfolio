// The wall of the first screen: messages whose edges trace the name. Touch one and it turns over into its reply.
const MSG = [
  "Where's my order?",
  'وين طلبي؟',
  'Can I change the address?',
  'متى يوصل؟',
  'Do you ship to Austin?',
  'هل يتوفر بلون آخر؟',
  'Is it back in stock?',
  'أريد استرجاع المنتج',
  'كم سعر التوصيل؟',
  'Hello?',
  'السلام عليكم',
  'Any update?',
  'لم يصلني الرمز',
  'It arrived broken',
  'أحتاج فاتورة',
  'Which size fits me?',
  'Hi!',
  'Can I cancel?',
  'Still waiting',
  'للحين ما وصل',
];
const REP = [
  'Done',
  'تم',
  'It arrives at 6:40 PM',
  'يصل اليوم 6:40 مساءً',
  'Address changed',
  'غيّرنا العنوان',
  'Yes, to Austin too',
  'نعم، بثلاثة ألوان',
  'Back on Monday',
  'التوصيل مجاني',
  'New code sent',
  'Invoice attached',
  'الفاتورة مرفقة',
  'Fixed',
  'حُلّت',
  'Refund sent',
];
const INK = '#1A0F2E';
const TOTAL = 9204;
const isAr = (s: string) => /[\u0600-\u06FF]/.test(s);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sine = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));
const hex = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const blend = (a: string, b: string, k: number) => {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join()})`;
};
const random = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

interface Bubble {
  x: number;
  y: number;
  w: number;
  cx: number;
  cy: number;
  lit: boolean;
  tone: number;
  ask: string | null;
  reply: string | null;
  /** Start of the light coming up, and of the last turn. */
  on: number;
  at: number;
  done: boolean;
  rest: boolean;
}

export function createWall(canvas: HTMLCanvasElement, still: boolean, onCount: (left: number) => void) {
  const c = canvas.getContext('2d', { alpha: false })!;
  let L: Bubble[] = [];
  let W = 0;
  let H = 0;
  let bh = 20;
  let raf = 0;
  let live = false;
  let word = 'radd';
  let left = 0;
  let last: [number, number] | null = null;
  let touched = -1e9;
  let refill = 0;
  let first = true;
  const now = () => performance.now() / 1000;

  function build() {
    const r = canvas.getBoundingClientRect();
    W = Math.round(r.width);
    H = Math.round(r.height);
    if (!W || !H) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = INK;
    c.fillRect(0, 0, W, H);
    bh = clamp(W / 66, 11, 21);
    const gap = bh * 0.24;
    const pitch = bh + gap;
    // the word, as a mask
    const m = document.createElement('canvas');
    m.width = W;
    m.height = H;
    const k = m.getContext('2d', { willReadFrequently: true })!;
    const set = (px: number) => {
      k.font = `700 ${px}px Readex`;
      k.letterSpacing = isAr(word) ? '0px' : `${-0.03 * px}px`;
    };
    set(100);
    k.textAlign = 'center';
    k.textBaseline = 'alphabetic';
    const box = k.measureText(word);
    const bw = box.actualBoundingBoxLeft + box.actualBoundingBoxRight;
    const tall = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent;
    // on a phone the Latin word is wide and low: taller letters give each stem enough messages to be read
    const grow = W < 700 && !isAr(word) ? 2.1 : 1;
    const px =
      100 * Math.min((W * (grow > 1 ? 0.93 : 0.88)) / bw, (H * (isAr(word) ? 0.6 : W < 700 ? 0.42 : 0.56)) / tall);
    set(px);
    // halfway between the site's bar and the desk
    const mid = H * (W < 700 ? 0.42 : 0.47);
    const u = px / 100;
    k.setTransform(1, 0, 0, grow, 0, mid * (1 - grow));
    k.fillText(
      word,
      W / 2 + ((box.actualBoundingBoxLeft - box.actualBoundingBoxRight) * u) / 2,
      mid + ((box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) * u) / 2
    );
    const D = k.getImageData(0, 0, W, H).data;
    const rnd = random(11);
    c.font = `500 ${bh * 0.55}px Readex`;
    const widths = new Map([...MSG, ...REP].map((s) => [s, c.measureText(s).width]));
    const fit = (list: string[], w: number) => {
      const o = list.filter((s) => widths.get(s)! < w - bh * 0.75).sort((a, b) => widths.get(b)! - widths.get(a)!);
      return o.length ? o[Math.floor(rnd() * Math.min(5, o.length))] : null;
    };
    const t = now();
    L = [];
    for (let y = -pitch * 0.5; y < H; y += pitch) {
      const row = clamp(Math.round(y + bh / 2), 0, H - 1);
      const runs: [number, number, boolean][] = [];
      let st = -rnd() * 90;
      let on = false;
      for (let i = 0; i < W; i++) {
        const v = D[(row * W + i) * 4 + 3] > 127;
        if (v !== on) {
          runs.push([st, i, on]);
          st = i;
          on = v;
        }
      }
      runs.push([st, W + 70, on]);
      for (const [a, b, lit] of runs) {
        const n = Math.max(1, Math.round((b - a) / (bh * (4.4 + 2.6 * rnd()))));
        const ws = Array.from({ length: n }, () => 0.55 + rnd());
        const sum = ws.reduce((p, v) => p + v, 0);
        let x = a;
        for (const q of ws) {
          const w = ((b - a) * q) / sum;
          if (w > gap + 3) {
            const cx = x + w / 2;
            const cy = y + bh / 2;
            L.push({
              x: x + gap / 2,
              y,
              w: w - gap,
              cx,
              cy,
              lit,
              tone: rnd(),
              ask: fit(MSG, w - gap),
              reply: fit(REP, w - gap),
              on: still || !first ? -9 : t + 0.15 + (Math.hypot(cx - W / 2, (cy - mid) * 1.6) / W) * 1.5,
              at: -9,
              done: false,
              rest: false,
            });
          }
          x += w;
        }
      }
    }
    first = false;
    left = L.length;
    refill = 0;
    onCount(TOTAL);
    draw(t);
    wake();
  }

  function bubble(b: Bubble, t: number) {
    const g = bh * 0.12;
    c.fillStyle = INK;
    c.fillRect(b.x - g, b.y - g, b.w + 2 * g, bh + 2 * g);
    const p = still ? 1 : clamp((t - b.at) / 0.8);
    const turn = sine(p);
    const face = turn > 0.5 ? b.done : !b.done;
    const real = b.at < 0 ? b.done : face;
    const h = b.at < 0 ? bh : Math.max(0.6, bh * Math.abs(Math.cos(Math.PI * turn)));
    const e = sine((t - b.on) / 0.9);
    const quiet = b.tone > 0.8 ? '#33215A' : '#271844';
    const bg = real
      ? b.lit
        ? b.tone > 0.75
          ? '#FFC94F'
          : '#FFB81C'
        : b.tone > 0.8
          ? '#6B4A2A'
          : '#54391F'
      : b.lit
        ? blend(quiet, b.tone > 0.72 ? '#E3D9FF' : '#C7B3FF', e)
        : quiet;
    const y = b.y + (bh - h) / 2;
    const r = Math.min(h / 2, b.w / 2);
    const s = real ? b.reply : b.ask;
    const sharp = Math.min(r, bh * 0.1);
    const end = real ? 2 : s && isAr(s) ? 2 : 3;
    c.beginPath();
    c.roundRect(b.x, y, b.w, h, [r, r, end === 2 ? sharp : r, end === 3 ? sharp : r]);
    c.fillStyle = bg;
    c.fill();
    if (h < 3) return p >= 1 && e >= 1;
    c.fillStyle = b.lit ? (e > 0.5 || real ? INK : '#5A4491') : real ? '#F0B860' : '#5A4491';
    c.save();
    c.translate(b.cx, b.y + bh / 2);
    c.scale(1, h / bh);
    if (s) {
      // the page may be right to left: each message keeps its own direction
      c.direction = isAr(s) ? 'rtl' : 'ltr';
      c.fillText(s, 0, bh * (isAr(s) ? 0.2 : 0.19));
    } else if (b.w > bh * 1.2)
      for (let i = -1; i < 2; i++) {
        c.beginPath();
        c.arc(i * bh * 0.3, 0, bh * 0.085, 0, 7);
        c.fill();
      }
    c.restore();
    return p >= 1 && e >= 1;
  }

  function draw(t: number) {
    c.font = `500 ${bh * 0.55}px Readex`;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    let moving = false;
    for (const b of L) {
      if (b.rest) continue;
      b.rest = bubble(b, t);
      if (!b.rest) moving = true;
    }
    return moving;
  }

  function set(b: Bubble, done: boolean, at: number) {
    if (b.done === done || now() - b.at < 0.8) return false;
    b.done = done;
    b.at = at;
    b.rest = false;
    left += done ? -1 : 1;
    return true;
  }

  function touch(x: number, y: number, r: number, wave = 0) {
    const t = now();
    let any = false;
    for (const b of L) {
      const dx = Math.max(0, Math.abs(x - b.cx) - b.w / 2);
      const d = Math.hypot(dx, y - b.cy);
      if (d < r) any = set(b, true, t + d * wave) || any;
    }
    if (any) onCount(left ? Math.max(1, Math.round((TOTAL * left) / L.length)) : 0);
    if (!left && !refill) refill = t + (still ? 6 : 5);
    wake();
  }

  function frame() {
    raf = 0;
    if (!live) return;
    const t = now();
    // nobody is answering: the reply finds its own way through the wall
    if (!still && t - touched > 2.5 && left && t > 3) {
      const q = t * 0.42;
      touch(W * (0.5 + 0.44 * Math.sin(q)), H * (0.42 + 0.3 * Math.sin(q * 1.63 + 0.7)), bh * 0.9);
    }
    if (refill && t > refill) {
      refill = 0;
      for (const b of L) set(b, false, t + (Math.hypot(b.cx - W / 2, b.cy - H * 0.42) / W) * 1.6);
      onCount(TOTAL);
    }
    const moving = draw(t);
    // touch() may already have asked for the next frame: two requests would double on every frame
    if (moving || !still || refill) wake();
  }
  function wake() {
    if (live && !raf) raf = requestAnimationFrame(frame);
  }

  const at = (e: PointerEvent): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const p = at(e);
    const f = last || p;
    const n = Math.ceil(Math.hypot(p[0] - f[0], p[1] - f[1]) / 24) || 1;
    for (let i = 1; i <= n; i++) touch(f[0] + ((p[0] - f[0]) * i) / n, f[1] + ((p[1] - f[1]) * i) / n, bh * 1.5);
    last = p;
    touched = now();
  };
  const leave = () => (last = null);
  const tap = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    touched = now();
    touch(e.clientX - r.left, e.clientY - r.top, Math.max(110, W * 0.13), still ? 0 : 0.0022);
  };
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerleave', leave);
  canvas.addEventListener('click', tap);
  let seen = '';
  const ro = new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect();
    // the address bar of a phone changes the height while scrolling: that is not a new layout
    const key = `${Math.round(r.width)}|${r.width < 700 ? 0 : Math.round(r.height)}`;
    if (key !== seen) {
      seen = key;
      build();
    }
  });
  return {
    async start(w: string) {
      word = w;
      await Promise.all([document.fonts.load('700 100px Readex', word), document.fonts.load('500 12px Readex', 'Aaر')]);
      live = true;
      ro.observe(canvas);
    },
    word(w: string) {
      if (w === word) return;
      word = w;
      build();
    },
    run(v: boolean) {
      live = v;
      wake();
    },
    all() {
      touched = now();
      touch(W / 2, H * 0.42, 1e5, still ? 0 : 1.5 / W);
    },
    destroy() {
      live = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('click', tap);
    },
  };
}
