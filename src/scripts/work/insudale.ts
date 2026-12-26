// The Insudale page: the yellow line of the film leaves each picture by its edge, crosses the page behind whatever
// stands in its way, and comes in by the next one, whose shot then plays. At the end it draws the drop of the logo,
// which opens onto the name. The line never gets ahead of what the visitor has scrolled to, and never goes back.
import { calm, type Pt } from './bits';

type Edge = { y: number; w: number; slope?: number; threads?: number[] };
type Box = { x: number; y: number; w: number; h: number };
type Step = {
  /** How far down the page this step begins. */
  from: number;
  /** Past this it is all above the visitor, and is simply finished. */
  to: number;
  line?: boolean;
  run(dt: number, limit: number): boolean;
  finish(): void;
};
type Run = {
  canvas: HTMLCanvasElement;
  box: Box;
  p: Pt[];
  /** The normal at each point, and how far along the line it is. */
  n: Pt[];
  s: number[];
  len: number;
  at: number;
  ends: [End, End];
  near: boolean;
};
type End = { w: number; threads: number[]; fade: number };

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const soft = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A line through the corners `q`, each one rounded as far as its neighbours allow, then relaxed like a real cord. */
function cord(q: Pt[], radius: number): Pt[] {
  const raw: Pt[] = [q[0]];
  for (let i = 1; i < q.length - 1; i++) {
    const [a, b, c] = [q[i - 1], q[i], q[i + 1]];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ra = Math.min(radius, la * (i === 1 ? 0.9 : 0.5)) / (la || 1);
    const rc = Math.min(radius, lc * (i === q.length - 2 ? 0.9 : 0.5)) / (lc || 1);
    const A: Pt = [mix(b[0], a[0], ra), mix(b[1], a[1], ra)];
    const C: Pt = [mix(b[0], c[0], rc), mix(b[1], c[1], rc)];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      raw.push([mix(mix(A[0], b[0], t), mix(b[0], C[0], t), t), mix(mix(A[1], b[1], t), mix(b[1], C[1], t), t)]);
    }
  }
  raw.push(q[q.length - 1]);
  let p = even(raw, 7);
  for (let pass = 0; pass < 40; pass++)
    p = p.map((v, i) =>
      i < 3 || i > p.length - 4
        ? v
        : ([(p[i - 1][0] + 2 * v[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * v[1] + p[i + 1][1]) / 4] as Pt)
    );
  return p;
}
/** The same line with its points at equal distances. */
function even(q: Pt[], gap: number): Pt[] {
  const out: Pt[] = [q[0]];
  let left = gap;
  for (let i = 1; i < q.length; i++) {
    let [x, y] = q[i - 1];
    let d = Math.hypot(q[i][0] - x, q[i][1] - y);
    while (d >= left) {
      const t = left / d;
      x = mix(x, q[i][0], t);
      y = mix(y, q[i][1], t);
      out.push([x, y]);
      d -= left;
      left = gap;
    }
    left -= d;
  }
  out.push(q[q.length - 1]);
  return out;
}
/** A ribbon of changing width along the points, filled in one piece so that see-through colours stay even. */
function ribbon(c: CanvasRenderingContext2D, p: Pt[], n: Pt[], w: (i: number) => number, dx = 0, dy = 0) {
  if (p.length < 2) return;
  c.beginPath();
  p.forEach(([x, y], i) => c.lineTo(x + dx + (n[i][0] * w(i)) / 2, y + dy + (n[i][1] * w(i)) / 2));
  for (let i = p.length - 1; i >= 0; i--)
    c.lineTo(p[i][0] + dx - (n[i][0] * w(i)) / 2, p[i][1] + dy - (n[i][1] * w(i)) / 2);
  c.closePath();
  c.fill();
  const e = p.length - 1;
  c.beginPath();
  c.arc(p[e][0] + dx, p[e][1] + dy, w(e) / 2, 0, 7);
  c.fill();
}
const normals = (p: Pt[]): Pt[] =>
  p.map((_, i) => {
    const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
/** The tube as it is lit in the film: from above, with a soft edge below. */
function tube(c: CanvasRenderingContext2D, p: Pt[], n: Pt[], w: (i: number) => number, shade = true) {
  if (shade) {
    c.fillStyle = 'rgb(20 45 80 / 0.07)';
    ribbon(c, p, n, (i) => w(i) * 1.5, 0, 9);
    ribbon(c, p, n, (i) => w(i) * 1.05, 0, 7);
  }
  c.fillStyle = '#cfa91f';
  ribbon(c, p, n, w);
  c.fillStyle = '#ecd04a';
  ribbon(c, p, n, (i) => w(i) * 0.82, 0, -0.5);
  c.fillStyle = 'rgb(255 246 190 / 0.75)';
  // the light comes from above and a little from the left, whichever way the tube runs
  const up = p.map(([x, y], i): Pt => [x - w(i) * 0.1, y - w(i) * 0.17]);
  ribbon(c, up, n, (i) => w(i) * 0.2);
}

export function start(root: HTMLElement) {
  const gone = new AbortController();
  const { signal } = gone;
  const page = document.documentElement;
  const arabic = () => page.classList.contains('lang-ar');
  const still = calm();
  const all = <T extends Element = HTMLElement>(s: string) => [...root.querySelectorAll<T>(s)];

  const words = () => {
    all<HTMLImageElement>('[data-alt-ar]').forEach((el) => {
      el.dataset.altEn ??= el.alt;
      el.alt = (arabic() ? el.dataset.altAr : el.dataset.altEn) ?? '';
    });
    all('[data-ar-label]').forEach((el) => {
      el.dataset.enLabel ??= el.getAttribute('aria-label') ?? '';
      el.setAttribute('aria-label', (arabic() ? el.dataset.arLabel : el.dataset.enLabel) ?? '');
    });
  };
  words();
  const tongue = new MutationObserver(words);
  tongue.observe(page, { attributes: true, attributeFilter: ['class'] });

  /* ───── the film, from any picture ───── */
  const cinema = root.querySelector<HTMLDialogElement>('.in-cinema')!;
  const film = cinema.querySelector('video')!;
  all<HTMLAnchorElement>('.in-pic').forEach((a) =>
    a.addEventListener(
      'click',
      (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        const at = Number(a.dataset.at);
        if (!film.src) film.src = root.dataset.film!;
        // the voice is Arabic: whoever reads English gets it written below
        for (const t of film.textTracks) t.mode = !arabic() && t.language === 'en' ? 'showing' : 'disabled';
        cinema.showModal();
        film.focus();
        const go = () => (film.currentTime = at);
        if (film.readyState) go();
        else film.addEventListener('loadedmetadata', go, { once: true });
        film.play().catch(() => {});
      },
      { signal }
    )
  );
  cinema.addEventListener('close', () => film.pause(), { signal });
  cinema.querySelector('button')!.addEventListener('click', () => cinema.close(), { signal });
  cinema.addEventListener('click', (e) => e.target === cinema && cinema.close(), { signal });

  /* ───── the shots ───── */
  const shots = all('[data-shot]').map((el) => {
    const pic = el.querySelector<HTMLElement>('.in-pic')!;
    const read = (k: 'in' | 'out') => (el.dataset[k] ? (JSON.parse(el.dataset[k]!) as Edge) : undefined);
    return {
      el,
      pic,
      img: pic.querySelector('img')!,
      video: pic.querySelector('video')!,
      in: read('in'),
      out: read('out'),
      last: 'last' in el.dataset,
      ready: false,
      done: false,
    };
  });
  type Shot = (typeof shots)[number];
  const [first] = shots;
  const last = shots[shots.length - 1];
  if (still) first.img.src = first.img.src.replace('carousel-0', 'carousel');

  /** Brings a shot to its first frame and holds it there. It is only swapped in while nobody is looking. */
  const wake = (s: Shot) => {
    const v = s.video;
    if (still || v.src || s.done) return;
    v.src = v.dataset.src!;
    v.preload = 'auto';
    v.play()
      .then(() => {
        v.pause();
        v.currentTime = 0;
        const r = s.pic.getBoundingClientRect();
        const unseen = r.top > innerHeight || r.bottom < 0 || s === first || s === last;
        if (!unseen || s.done) return;
        s.ready = true;
        s.el.classList.add('is-live');
      })
      .catch(() => {});
  };
  const waker = new IntersectionObserver(
    (list) => list.forEach((e) => e.isIntersecting && wake(shots.find((s) => s.el === e.target)!)),
    { rootMargin: '150% 0px' }
  );
  shots.forEach((s) => waker.observe(s.el));

  /* ───── the line ───── */
  const over = document.createElement('canvas');
  over.className = 'in-over';
  over.setAttribute('aria-hidden', 'true');
  last.pic.append(over);
  let runs: Run[] = [];
  let steps: Step[] = [];
  let step = 0;
  /** What is already drawn, as a share of each stretch: a new layout starts from it. */
  const drawn: number[] = shots.map(() => 0);
  let opened = 0;

  const boxOf = (el: Element): Box => {
    const a = el.getBoundingClientRect();
    const o = root.getBoundingClientRect();
    return { x: a.left - o.left, y: a.top - o.top, w: a.width, h: a.height };
  };
  const seer = new IntersectionObserver(
    (list) =>
      list.forEach((e) => {
        const r = runs.find((x) => x.canvas === e.target);
        if (!r) return;
        r.near = e.isIntersecting;
        paint(r);
      }),
    { rootMargin: '60% 0px' }
  );

  function paint(r: Run) {
    const { canvas, box } = r;
    if (!r.near) {
      canvas.width = canvas.height = 0;
      return;
    }
    const k = Math.min(devicePixelRatio, 2);
    const [w, h] = [Math.ceil(box.w * k), Math.ceil(box.h * k)];
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    const c = canvas.getContext('2d')!;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, box.w, box.h);
    if (r.at <= 0) return;
    c.translate(-box.x, -box.y);
    const m = Math.max(2, r.s.findLastIndex((s) => s <= r.at) + 1);
    const p = r.p.slice(0, m);
    const [a, b] = r.ends;
    const wide = (i: number) => {
      const [u, v] = [r.s[i], r.len - r.s[i]];
      let t = base;
      t = mix(a.threads.length ? 0 : a.w, t, soft(u / a.fade));
      return mix(b.threads.length ? 0 : b.w, t, soft(v / b.fade));
    };
    tube(c, p, r.n, wide);
    // where the line is a bundle, its threads part from it before the edge
    const part = (e: End, dist: (i: number) => number, sign: number) =>
      e.threads.forEach((off) => {
        const list = p.map((_, i) => i).filter((i) => dist(i) <= e.fade * 1.15);
        if (list.length < 2) return;
        const n = list.map((i) => r.n[i]);
        const q = list.map((i): Pt => {
          // they stand one above the other on the edge, then turn with the line
          const o = off * (1 - soft(dist(i) / e.fade));
          const t = soft((dist(i) / e.fade) * 2);
          return [r.p[i][0] + r.n[i][0] * sign * o * t, r.p[i][1] + mix(1, r.n[i][1] * sign, t) * o];
        });
        const w = (i: number) => mix(e.w, e.w * 0.5, soft(dist(list[i]) / e.fade));
        c.fillStyle = 'rgb(20 45 80 / 0.08)';
        ribbon(c, q, n, (i) => w(i) * 1.4, 0, 5);
        c.fillStyle = '#d9b628';
        ribbon(c, q, n, w);
        c.fillStyle = '#f3dc66';
        ribbon(c, q, n, (i) => w(i) * 0.5, 0, -w(0) * 0.12);
      });
    part(a, (i) => r.s[i], Math.sign(r.n[0][1]));
    part(b, (i) => r.len - r.s[i], Math.sign(r.n[r.n.length - 1][1]));
  }

  let base = 12;
  /** The drop of the logo, lying on its side: round on the left, its point on the right, where the line comes in. */
  const drop = (b: Box) => {
    const r = Math.min(b.h * 0.36, b.w * 0.2);
    const d = r * 2.15;
    const tilt = 0.12;
    const open = Math.acos(r / d);
    const pts: Pt[] = [];
    const tip: Pt = [d, 0];
    const top: Pt = [r * Math.cos(open), -r * Math.sin(open)];
    for (let i = 0; i <= 14; i++) pts.push([mix(tip[0], top[0], i / 14), mix(tip[1], top[1], i / 14)]);
    for (let i = 1; i < 48; i++) {
      const t = -open - ((2 * Math.PI - 2 * open) * i) / 48;
      pts.push([r * Math.cos(t), r * Math.sin(t)]);
    }
    for (let i = 0; i <= 14; i++) pts.push([mix(top[0], tip[0], i / 14), mix(-top[1], tip[1], i / 14)]);
    const [cx, cy] = [b.w / 2 - r * 0.575, b.h / 2];
    return {
      c: [cx, cy] as Pt,
      r,
      pts: pts.map(([x, y]): Pt => [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt)]),
    };
  };

  function layout() {
    const W = root.clientWidth;
    const small = W < 760;
    base = small ? 6 : clamp(W * 0.0085, 9, 14);
    const turn = small ? 15 : clamp(W * 0.062, 50, 105);
    const edge = small ? 11 : Math.max(24, W * 0.022);
    const bend = small ? 30 : 150;
    const sides = all('.is-side').map((el) => boxOf(el));
    const pics = shots.map((s) => boxOf(s.pic));
    const feet = shots.map((s) => {
      const f = boxOf(s.el);
      return f.y + f.h;
    });
    const clear = all('[data-clear], .cr').map((el) => boxOf(el));
    const goal = drop(pics[pics.length - 1]);

    runs.forEach((r) => {
      seer.unobserve(r.canvas);
      r.canvas.remove();
    });
    runs = shots.slice(0, -1).map((s, i) => {
      const t = shots[i + 1];
      const [A, B] = [pics[i], pics[i + 1]];
      const out = s.out!;
      const beside = (b: Box, q: Box) => q.y < b.y + b.h && q.y + q.h > b.y;
      const words = clear.filter((c) => c.y > A.y + A.h && c.y < B.y);
      const margin = Math.max(...words.map((c) => (small ? c.x - 9 : c.x / 2)), 0);
      const left = margin || Math.max(edge, Math.min(A.x, ...sides.filter((q) => beside(A, q)).map((q) => q.x)) - turn);
      const right = Math.min(
        W - edge,
        Math.max(B.x + B.w, ...sides.filter((q) => beside(B, q)).map((q) => q.x + q.w)) + turn
      );
      const between = sides.filter((q) => q.y >= A.y + A.h && q.y + q.h <= B.y).sort((q, z) => q.y - z.y);

      const q: Pt[] = [];
      const spread = (out.threads ?? []).map((v) => (v - out.y) * A.h);
      const start: Pt = [A.x, A.y + out.y * A.h];
      q.push(start, [left, start[1] + (out.slope ?? 0) * (A.x - left)]);
      // down on the left, across under everything written there, and behind each picture that stands in between
      let foot = Math.max(feet[i], ...words.map((c) => c.y + c.h));
      let onLeft = true;
      const far = (l: boolean, b: Box) =>
        l ? Math.max(edge, b.x - turn * 1.2) : Math.min(W - edge, b.x + b.w + turn * 1.2);
      for (const b of between) {
        q.push([onLeft && b === between[0] ? q[1][0] : far(onLeft, b), b.y + b.h * 0.4]);
        q.push([far(!onLeft, b), b.y + b.h * 0.62]);
        onLeft = !onLeft;
        foot = b.y + b.h;
      }
      const end: Pt = t.last
        ? [B.x + goal.c[0] + goal.pts[0][0], B.y + goal.c[1] + goal.pts[0][1]]
        : [B.x + B.w, B.y + t.in!.y * B.h];
      if (onLeft) {
        const gap = B.y - foot;
        q.push([between.length ? far(true, between[between.length - 1]) : q[1][0], foot + gap * (small ? 0.42 : 0.3)]);
        q.push([right, foot + gap * (small ? 0.62 : 0.8)]);
      }
      const slope = t.last ? 0.12 : (t.in!.slope ?? 0);
      const enter = t.last ? W - edge : right;
      if (!onLeft) q[q.length - 1][0] = enter;
      q.push([enter, end[1] - slope * (enter - end[0])], end);

      const p = cord(q, bend);
      const n = normals(p);
      const s2 = [0];
      for (let k = 1; k < p.length; k++) s2.push(s2[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
      const len = s2[s2.length - 1];
      const fade = Math.min(small ? 80 : 240, len * 0.3);
      const ends: [End, End] = [
        {
          w: Math.max(small ? 1.6 : 2.4, (spread.length ? 0.008 : out.w) * A.h),
          threads: spread,
          fade,
        },
        {
          w: t.last ? base : Math.max(small ? 1.6 : 2.4, (t.in!.threads ? 0.007 : t.in!.w) * B.h),
          threads: (t.in?.threads ?? []).map((v) => (v - t.in!.y) * B.h),
          fade,
        },
      ];
      const pad = 44;
      const xs = p.map((v) => v[0]);
      const ys = p.map((v) => v[1]);
      const box: Box = { x: Math.max(0, Math.min(...xs) - pad), y: Math.min(...ys) - 80, w: 0, h: 0 };
      box.w = Math.min(W, Math.max(...xs) + pad) - box.x;
      box.h = Math.max(...ys) + 80 - box.y;
      const canvas = document.createElement('canvas');
      canvas.className = 'in-line';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = `left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px`;
      canvas.width = canvas.height = 0;
      root.prepend(canvas);
      seer.observe(canvas);
      return { canvas, box, p, n, s: s2, len, at: len * drawn[i], ends, near: false };
    });

    /* ───── the order of things: a shot, then the line that leaves it ───── */
    steps = [];
    shots.forEach((s, i) => {
      const b = pics[i];
      if (s !== last) {
        let begun = false;
        let waited = 0;
        const v = s.video;
        steps.push({
          from: s === first ? -1 : b.y + b.h * 0.55,
          to: b.y + b.h,
          run(dt) {
            if (s.done) return true;
            if (!s.ready) {
              // the first shot is given a moment to arrive; the others show their still instead
              waited += dt;
              if (s === first && waited < 4000) return false;
              return (s.done = true);
            }
            if (!begun) {
              begun = true;
              v.play().catch(() => (s.done = true));
            }
            return (s.done = v.ended || v.currentTime > v.duration - 0.12);
          },
          finish() {
            if (!s.done && s.ready) v.currentTime = v.duration || 0;
            s.done = true;
          },
        });
        const r = runs[i];
        let speed = 0;
        steps.push({
          line: true,
          from: r.p[0][1],
          to: Math.max(...r.p.map((v2) => v2[1])),
          run(dt, limit) {
            const stop = r.p.findIndex((v2) => v2[1] > limit);
            const goalAt = stop < 0 ? r.len : r.s[Math.max(0, stop - 1)];
            // it gathers speed, and slows before it has to wait
            const top = (small ? 1.5 : 2.6) * clamp((goalAt - r.at) / 260, 0.12, 1);
            speed = Math.min(top, speed + dt * 0.006);
            if (goalAt > r.at) {
              r.at = Math.min(goalAt, r.at + speed * dt);
              drawn[i] = r.at / r.len;
              paint(r);
            } else speed = 0;
            return r.at >= r.len - 0.5;
          },
          finish() {
            r.at = r.len;
            drawn[i] = 1;
            paint(r);
          },
        });
        return;
      }
      steps.push({
        line: true,
        from: b.y + goal.c[1],
        to: Infinity,
        run(dt, limit) {
          // the drop is drawn as soon as the line gets there, and opens once it stands well inside the screen
          const wide = limit > b.y + b.h * 0.5 + innerHeight * 0.24;
          opened = Math.min(wide ? 1 : 0.4, opened + dt / 3000);
          open(goal, b);
          return opened === 1;
        },
        finish() {
          opened = 1;
          open(goal, b);
        },
      });
    });
    step = 0;
    if (still) steps.forEach((x) => x.finish());
    else open(goal, b0(pics));
    wakeLine();
  }
  const b0 = (pics: Box[]) => pics[pics.length - 1];

  /** First the drop is drawn, then it grows until the picture inside it fills the frame. */
  function open(g: ReturnType<typeof drop>, b: Box) {
    const trace = inOut(clamp(opened / 0.4));
    const grow = inOut(clamp((opened - 0.4) / 0.6));
    const size = Math.exp(Math.log((Math.hypot(b.w, b.h) / g.r) * 0.75) * grow);
    const at = ([x, y]: Pt): Pt => [g.c[0] + x * size, g.c[1] + y * size];
    const shape =
      grow >= 1
        ? 'none'
        : grow > 0
          ? `polygon(${g.pts
              .map((p) =>
                at(p)
                  .map((v, i) => `${((v / (i ? b.h : b.w)) * 100).toFixed(2)}%`)
                  .join(' ')
              )
              .join(',')})`
          : 'polygon(0 0,0 0,0 0)';
    last.img.style.clipPath = last.video.style.clipPath = shape;
    if (grow > 0 && last.video.paused && last.ready && !last.done) {
      last.done = true;
      last.video.play().catch(() => {});
    }
    const k = Math.min(devicePixelRatio, 2);
    if (!trace || grow >= 1) {
      over.width = over.height = 0;
      return;
    }
    const [w, h] = [Math.ceil(b.w * k), Math.ceil(b.h * k)];
    if (over.width !== w || over.height !== h) Object.assign(over, { width: w, height: h });
    const c = over.getContext('2d')!;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, b.w, b.h);
    const line = even(g.pts, 6).map(at);
    const p = line.slice(0, Math.max(2, Math.ceil(line.length * trace)));
    tube(c, p, normals(line), () => base * (1 + grow), grow === 0);
  }

  /* ───── the clock ───── */
  let raf = 0;
  let before = 0;
  const tick = (now: number) => {
    raf = 0;
    const dt = Math.min(50, before ? now - before : 16);
    before = now;
    const top = scrollY;
    const y0 = root.getBoundingClientRect().top + top;
    const low = top + innerHeight * 0.8 - y0;
    // the end of the line keeps just inside the foot of the screen, ahead of the reader
    const head = top + innerHeight * 0.93 - y0;
    let busy = false;
    while (step < steps.length) {
      const s = steps[step];
      if (s.to < top - y0) {
        s.finish();
        step++;
        continue;
      }
      if (s.from > (s.line ? head : low)) break;
      if (!s.run(dt, head)) {
        busy = true;
        break;
      }
      step++;
    }
    if (busy) raf = requestAnimationFrame(tick);
    else before = 0;
  };
  function wakeLine() {
    if (!still) raf ||= requestAnimationFrame(tick);
  }
  addEventListener('scroll', wakeLine, { passive: true, signal });

  let size = '';
  const sized = new ResizeObserver(() => {
    const next = `${root.clientWidth}x${root.clientHeight}`;
    if (next === size) return;
    size = next;
    layout();
  });
  sized.observe(root);

  return () => {
    gone.abort();
    cancelAnimationFrame(raf);
    [tongue, waker, seer, sized].forEach((o) => o.disconnect());
    film.pause();
  };
}
