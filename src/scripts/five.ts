// The five crafts. One ball comes in along the ground, every drawing is made as it goes by, and it leaves its colour in each:
// in the storyboard, through the lens, along the timeline, over the bounce, and at last it is the dot of a letter.
// As everywhere on this site the HTML is the finished picture; this file only takes it away before it draws it.
import { BOUNCE, crest, five, R, SHEET, stand, STRIP } from '~/data/home/five';
import { all, clamp, loaded, spray, whenSeen } from './paper';
import { pencil, type Points } from './pencil';

const isArabic = () => document.documentElement.classList.contains('lang-ar');

/** The middle of the ball: x from the edge of the screen the text starts at, y down from the top of the block. */
type Spot = { x: number; y: number };
type Leg = { s: number; at: (t: number) => Spot };
type Art = {
  box: HTMLElement;
  draw: HTMLElement;
  sheet: HTMLCanvasElement;
  ball: HTMLElement;
  /** Where its sheet starts, the ground under it, the size it is drawn at, and the place of the ball. */
  x: number;
  ground: number;
  k: number;
  place: Spot;
};
/** One way of the ball: past all five on a wide screen, into a single drawing on a narrow one. */
type Way = {
  state: 'waiting' | 'running' | 'done';
  arts: number[];
  legs: Leg[];
  prints: { at: number; art: number }[];
  runner?: HTMLElement;
};

/* ---------- the ball, small: its light stays with the lamp while its band and its grain turn with it (as in film.ts) */
function painter(canvas: HTMLCanvasElement, r: number, side: number) {
  const scale = Math.min(2, devicePixelRatio);
  const n = Math.ceil((r + 1) * scale) * 2;
  canvas.width = canvas.height = n;
  canvas.style.width = canvas.style.height = `${n / scale}px`;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const image = ctx.createImageData(n, n);
  const px = image.data;
  const grain = Float32Array.from({ length: 4096 }, () => Math.random() + Math.random() - 1);
  // light, base and dark: of the skin, and of the band
  const skin = [255, 242, 214, 255, 142, 62, 141, 28, 53];
  const belt = [255, 157, 90, 216, 81, 47, 102, 20, 48];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (turn: number, band: number) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    for (let j = 0, o = 0; j < n; j++)
      for (let i = 0; i < n; i++, o += 4) {
        const x = (i + 0.5 - n / 2) / scale / r;
        const y = (j + 0.5 - n / 2) / scale / r;
        const far = Math.hypot(x, y);
        const edge = clamp((1 - far) * r * scale + 0.5);
        px[o + 3] = 255 * edge;
        if (!edge) continue;
        const u = c * x + s * y;
        const v = c * y - s * x;
        const speck = grain[(((v + 2) * 30) & 63) * 64 + (((u + 2) * 30) & 63)];
        const lit = Math.hypot(x - side * 0.41, y + 0.5) / 1.82;
        const q = clamp(lit + speck * 0.28 * (0.35 + 0.65 * Math.min(1, lit * 1.4)));
        const across = Math.abs(0.8 * u + 0.2 * v + 0.56 * Math.sqrt(Math.max(0, 1 - far * far)) - 0.3);
        const on = band * clamp((0.2 - across) / 0.06);
        const from = q < 0.5 ? 0 : 3;
        const t = smooth(q < 0.5 ? q * 2 : q * 2 - 1);
        for (let k = 0; k < 3; k++) {
          const a = skin[from + k] + (skin[from + 3 + k] - skin[from + k]) * t;
          const b = belt[from + k] + (belt[from + 3 + k] - belt[from + k]) * t;
          px[o + k] = a + (b - a) * on;
        }
      }
    ctx.putImageData(image, 0, 0);
  };
}

const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
/** An SVG line as points on its sheet. */
function trace(d: string, k: number): Points {
  probe.setAttribute('d', d);
  const long = probe.getTotalLength();
  const n = Math.max(2, Math.ceil(long / 2.5));
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = probe.getPointAtLength((long * i) / n);
    return [p.x * k, (p.y + SHEET.up) * k];
  });
}

function crafts(host: HTMLElement, calm: boolean) {
  const alive = () => host.isConnected;
  const night = !host.classList.contains('is-full');
  const add = (parent: HTMLElement, tag: 'canvas' | 'i', name: string) => {
    const el = document.createElement(tag);
    el.className = name;
    el.setAttribute('aria-hidden', 'true');
    parent.append(el);
    return el;
  };
  const line = add(host, 'canvas', 'f-line') as HTMLCanvasElement;
  const arts: Art[] = all('.f-art', host).map((box) => {
    const draw = box.querySelector<HTMLElement>('.f-draw') as HTMLElement;
    return {
      box,
      draw,
      sheet: add(draw, 'canvas', 'f-sheet') as HTMLCanvasElement,
      ball: box.querySelector<HTMLElement>('.f-ball') as HTMLElement,
      x: 0,
      ground: 0,
      k: 1,
      place: { x: 0, y: 0 },
    };
  });
  const needle = host.querySelector<HTMLElement>('.f-needle');
  host.classList.add('is-drawn');

  let ways: Way[] = [];
  let [rtl, page, left, r] = [false, 0, 0, R];
  const real = (x: number) => (rtl ? page - x : x) - left;

  /* ---------- where everything is, the pencil lines, and the ways of the ball */
  const plan = () => {
    const wide = innerWidth >= 1200;
    rtl = isArabic();
    page = document.documentElement.clientWidth;
    const b = host.getBoundingClientRect();
    left = b.left;
    const edge = rtl ? page - b.right : b.left;
    arts.forEach((a, i) => {
      const q = a.box.getBoundingClientRect();
      const [x, y] = five[i].ball;
      a.k = q.width / SHEET.w;
      a.x = edge + (rtl ? b.right - q.right : q.left - b.left);
      a.ground = q.top - b.top + SHEET.up * a.k;
      a.place = { x: a.x + x * a.k, y: a.ground - y * a.k };
    });
    const k = arts[0].k;
    r = R * k;

    const ink = getComputedStyle(host);
    const color = (name: string) => ink.getPropertyValue(`--f-${name}`).trim();
    const pens = {
      ink: { color: color('ink'), width: 1.6, alpha: 1, loose: 0.7 },
      thin: { color: color('ink'), width: 1.1, alpha: 0.75, loose: 0.6, passes: 2 },
      blue: { color: color('blue'), width: 1.1, alpha: 0.85, loose: 0.6, passes: 2 },
    };
    arts.forEach((a, i) =>
      pencil(
        a.sheet,
        five[i].lines.map(([kind, d]) => ({ points: trace(d, a.k), ...pens[kind] })),
        31 + i
      )
    );

    // The ground: one line of hills under all five, or a line under each.
    const column = b.width / 5;
    const base = arts[0].ground - stand(0);
    const hills = (x: number) => base + crest((x - edge) / column);
    const floors = wide ? [hills] : arts.map((a) => () => a.ground);
    host.style.setProperty('--floor', `${arts[0].ground.toFixed(1)}px`);
    line.style.width = `${page}px`;
    line.style.left = `${-left}px`;
    const top = arts[0].ground - 40;
    line.style.top = `${top}px`;
    line.style.height = `${arts[arts.length - 1].ground - top + 40}px`;
    pencil(
      line,
      floors.flatMap((floor) => {
        const points: Points = [];
        for (let x = -6; x < page + 16; x += 10) points.push([real(x) + left, floor(x) - top]);
        return [
          { points, ...pens.ink, loose: 0.9 },
          { points: points.map(([x, y]): [number, number] => [x, y + 3]), ...pens.blue, alpha: 0.5, loose: 1.6 },
        ];
      }),
      5
    );

    /* The ways. Every leg starts where the last one ended; what is in the air falls like a ball. */
    const g = 1500 * k;
    const build = (floor: (x: number) => number, of: number[]) => {
      const legs: Leg[] = [];
      const prints: Way['prints'] = [];
      const sheet = (x: number, up: number, art: number): Spot => ({
        x: arts[art].x + x * k,
        y: arts[art].ground - up * k - r,
      });
      const rest = (x: number): Spot => ({ x, y: floor(x) - r });
      let at = rest(-r - 8);
      const time = () => legs.reduce((sum, l) => sum + l.s, 0);
      const print = (art: number, after = 0) => prints.push({ at: time() + after, art });
      const roll = (to: number, v0: number, v1: number, top = floor) => {
        const from = at.x;
        const s = (2 * (to - from)) / ((v0 + v1) * k);
        if (s <= 0) return;
        const v = v0 * k;
        const a = (v1 * k - v) / s;
        const where = (t: number) => {
          const x = from + v * t * s + (a * (t * s) ** 2) / 2;
          return { x, y: top(x) - r };
        };
        legs.push({ s, at: where });
        at = { x: to, y: top(to) - r };
      };
      /** Through the air by way of the height `peak`; leaves its colour there if that is the place of a drawing. */
      const hop = (to: Spot, peak: number, art?: number) => {
        const p = at;
        const up = Math.sqrt(Math.max(0, (2 * (p.y - peak)) / g));
        const s = up + Math.sqrt(Math.max(0, (2 * (to.y - peak)) / g));
        if (art !== undefined) print(art, up);
        legs.push({
          s,
          at: (t) => ({ x: p.x + (to.x - p.x) * t, y: p.y - g * up * t * s + (g * (t * s) ** 2) / 2 }),
        });
        at = to;
      };
      /** Up to its place, where it has no speed left, and it stays. */
      const settle = (art: number) => {
        const p = at;
        const to = arts[art].place;
        const s = Math.sqrt((2 * (p.y - to.y)) / g);
        legs.push({
          s,
          at: (t) => ({ x: p.x + (to.x - p.x) * (1 - (1 - t) ** 1.5), y: p.y + (to.y - p.y) * (1 - (1 - t) ** 2) }),
        });
        at = to;
        print(art);
      };
      const strip = () => arts[2].ground - STRIP.top * k;

      if (of.length > 1) {
        roll(arts[0].place.x, 300, 275);
        print(0);
        const lens = arts[1].place;
        roll(lens.x - 50 * k, 275, 272);
        hop(rest(lens.x + 50 * k), lens.y, 1);
        const start = sheet(STRIP.from, STRIP.top, 2);
        roll(start.x - 108 * k, 270, 268);
        hop(start, start.y - 9 * k);
        roll(arts[2].place.x, 256, 252, strip);
        print(2);
        roll(arts[2].x + STRIP.to * k, 252, 248, strip);
        hop(rest(arts[3].x + BOUNCE.from * k), at.y);
        hop(rest(arts[3].x + BOUNCE.to * k), arts[3].place.y, 3);
        const low = rest(arts[3].x + BOUNCE.end * k);
        hop(low, low.y - BOUNCE.low * k);
        roll(arts[4].place.x - 40 * k, 180, 172);
        settle(4);
      } else {
        const [i] = of;
        const place = arts[i].place;
        if (i === 0) {
          roll(place.x, 300, 0);
          print(0);
        } else if (i === 1) {
          roll(place.x - 30 * k, 260, 240);
          settle(1);
        } else if (i === 2) {
          const start = sheet(STRIP.from, STRIP.top, 2);
          hop(start, start.y - 9 * k);
          roll(place.x, 210, 0, strip);
          print(2);
        } else if (i === 3) {
          const low = rest(arts[3].x + BOUNCE.from * k);
          at = { x: at.x, y: low.y - 60 * k };
          hop(low, at.y);
          settle(3);
        } else {
          roll(place.x - 42 * k, 220, 190);
          settle(4);
        }
      }
      return { legs, prints };
    };
    const groups = wide ? [arts.map((_, i) => i)] : arts.map((_, i) => [i]);
    // A drawing that is made stays made when the layout changes.
    const made = new Set(ways.filter((w) => w.state !== 'waiting').flatMap((w) => w.arts));
    ways.forEach((w) => w.runner?.remove());
    ways = groups.map((of, i) => ({
      state: calm || of.some((a) => made.has(a)) ? 'done' : 'waiting',
      arts: of,
      ...build(floors[i], of),
    }));
    ways.forEach((w) => (w.state === 'done' ? show(w) : hide(w)));
  };

  const front = (a: Art, x: number) => a.draw.style.setProperty('--front', `${((x - a.x) / a.k).toFixed(1)}`);
  /** `is-half`: its lines are drawn as far as `--front`. `is-dry`: the ball in it has no colour yet. */
  const hide = (way: Way) =>
    way.arts.forEach((i) => {
      arts[i].box.classList.add('is-half', 'is-dry');
      front(arts[i], arts[i].x - 60);
    });
  const show = (way: Way) => {
    way.arts.forEach((i) => arts[i].box.classList.remove('is-half', 'is-dry'));
    if (way.arts.includes(2)) needle?.style.removeProperty('transform');
    way.runner?.remove();
    way.runner = undefined;
  };

  /** The place the ball went through takes its colour. */
  const colour = async (a: Art) => {
    const img = a.ball.querySelector('img') as HTMLImageElement;
    const canvas = add(a.ball, 'canvas', '') as HTMLCanvasElement;
    await spray(canvas, img, 620, 2);
    a.box.classList.remove('is-dry');
    canvas.remove();
  };

  const run = async (way: Way) => {
    if (way.state !== 'waiting') return;
    way.state = 'running';
    await Promise.all(way.arts.map((i) => loaded(arts[i].ball.querySelector('img') as HTMLImageElement)));
    if (!alive() || way.state !== 'running') return;
    const runner = add(host, 'i', 'f-run');
    way.runner = runner;
    const skin = add(runner, 'canvas', '') as HTMLCanvasElement;
    // On the night hills the light is the moon, which stands at the far end; on paper it is always at the upper right.
    const paint = painter(skin, r, night && rtl ? -1 : 1);
    const total = way.legs.reduce((sum, l) => sum + l.s, 0);
    const begin = way.legs[0].at(0).x;
    const prints = [...way.prints];
    const last = arts[way.arts[way.arts.length - 1]];
    const end = last.x + (SHEET.w + 20) * last.k;
    const speed = 235 * last.k;
    let [time, before, edge] = [0, 0, begin];

    const frame = (now: number) => {
      if (!alive() || way.state !== 'running') return;
      const gone = before ? Math.min(0.05, (now - before) / 1000) : 0;
      time += gone;
      before = now;
      let t = time;
      let i = 0;
      while (i < way.legs.length - 1 && t > way.legs[i].s) t -= way.legs[i++].s;
      const p = way.legs[i].at(clamp(t / way.legs[i].s));
      runner.style.transform = `translate(${real(p.x).toFixed(2)}px, ${p.y.toFixed(2)}px)`;
      if (time <= total + 0.1) paint(((rtl ? -1 : 1) * (p.x - begin)) / r, clamp((total - time) * 2.5));
      // The lines come out behind the ball; when it has come to rest they run on to their end.
      edge = time < total && way.arts.length > 1 ? Math.max(edge, p.x) : Math.max(p.x, edge + speed * gone);
      way.arts.forEach((n) => {
        if (edge > arts[n].x - 20 && edge < arts[n].x + 320 * arts[n].k) front(arts[n], edge);
      });
      if (needle && way.arts.includes(2)) {
        const a = arts[2];
        const on = p.x >= a.x + STRIP.from * a.k - 1;
        needle.classList.toggle('is-on', on);
        if (on) needle.style.transform = `translateX(${((rtl ? -1 : 1) * Math.min(0, p.x - a.place.x)).toFixed(2)}px)`;
      }
      while (prints.length && time >= prints[0].at) {
        const { art } = prints.shift() as { art: number };
        // In the last one it stays itself.
        if (arts[art] !== last) colour(arts[art]);
      }
      if (time < total || edge < end) requestAnimationFrame(frame);
      else {
        way.state = 'done';
        show(way);
      }
    };
    requestAnimationFrame(frame);
  };

  plan();
  const watch = () => {
    if (calm) return;
    if (ways.length === 1) {
      whenSeen(host.querySelector('.f-list') as HTMLElement, () => run(ways[0]), '0px 0px -34% 0px');
      return;
    }
    ways.forEach((_, i) => whenSeen(arts[i].box, () => ways[i] && run(ways[i]), '0px 0px -24% 0px'));
  };
  watch();

  // The drawings follow the layout: a new width or the other language draws them again.
  const list = host.querySelector('.f-list') as HTMLElement;
  const now = () => `${list.offsetWidth} ${list.offsetHeight} ${isArabic()} ${innerWidth >= 1200}`;
  let size = now();
  let timer = 0;
  const check = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!alive() || now() === size) return;
      size = now();
      plan();
      watch();
    }, 120);
  };
  new ResizeObserver(check).observe(list);
  const words = new MutationObserver(() => (alive() ? check() : words.disconnect()));
  words.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}

export function initFive() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  all('[data-five]').forEach((host) => {
    if (host.dataset.ready) return;
    host.dataset.ready = '1';
    // Drawn when the visitor comes near it, so it never holds back the top of the page.
    whenSeen(host, () => crafts(host, calm), '0px 0px 500px 0px');
  });
}
