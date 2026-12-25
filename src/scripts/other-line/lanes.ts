// The live scene of the "The Other Line" page, seen from above: three lines at three counters, or one line for all of them.
// Everything is measured in the film's own frame (1920 by 1080, counters on the right). The view mirrors it for Arabic
// and turns it upright on phones.

const BASE = '/projects/other-line/';
const LANES = [200, 540, 880];
const FRONT = 1580; // where the first in line stands
const GAP = 140;
const TOP = 10;
const BOTTOM = 1070;
const C = {
  floor: '#6e1a42',
  lane: '#7b2049',
  shade: '#3f0c26',
  wine: '#430c28',
  berry: '#c42c60',
  rasp: '#f2557f',
  cream: '#ffeeda',
  creamD: '#e9b9a6',
  ink: '#1c0512',
  teal: '#139a90',
  tealL: '#55cdbf',
  sun: '#ffc800',
  quiet: '#93325d',
};

type P2 = [number, number];
type RGB = [number, number, number];
const PI = Math.PI;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const soft = (t: number) => {
  const x = clamp(t);
  return x * x * x * (x * (6 * x - 15) + 10);
};
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const turn = (a: number, b: number) => ((((b - a) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI;

/** Follows a goal without ever passing it. Returns the new place and speed. */
function follow(x: number, goal: number, v: number, time: number, max: number, dt: number): P2 {
  const w = 2 / time;
  const k = w * dt;
  const e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
  const lim = max * time;
  const d = clamp(x - goal, -lim, lim);
  const t = (v + w * d) * dt;
  const nv = (v - w * t) * e;
  const nx = x - d + (d + t) * e;
  return goal - x > 0 === nx > goal ? [goal, 0] : [nx, nv];
}

/** A curve that can be walked at an even pace. */
class Way {
  len = 0;
  private pts: P2[] = [];
  private at: number[] = [0];
  constructor(a: P2, b: P2, c: P2, d: P2) {
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      const p = [0, 1].map(
        (k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]
      ) as P2;
      this.pts.push(p);
      if (i) {
        const q = this.pts[i - 1];
        this.len += Math.hypot(p[0] - q[0], p[1] - q[1]);
        this.at.push(this.len);
      }
    }
  }
  get(s: number): [number, number, number] {
    const v = clamp(s, 0, this.len);
    let i = 1;
    while (i < this.at.length - 1 && this.at[i] < v) i++;
    const p = this.pts[i - 1];
    const q = this.pts[i];
    const f = clamp((v - this.at[i - 1]) / Math.max(1e-6, this.at[i] - this.at[i - 1]));
    return [mix(p[0], q[0], f), mix(p[1], q[1], f), Math.atan2(q[1] - p[1], q[0] - p[0])];
  }
}

interface Person {
  look: number;
  x: number;
  y: number;
  /** direction he faces, and how far his head is turned from it */
  a: number;
  peek: number;
  v: number;
  /** place along the single line */
  s: number;
  steps: number;
  wait: number;
  under: boolean;
  /** how far he has stepped aside for others */
  ox: number;
  oy: number;
  way?: { path: Way; t: number; dur: number; dots: boolean; done: () => void };
}
interface Good {
  x: number;
  y: number;
  w: number;
  h: number;
  c: string;
  goal: number;
  v: number;
}

export interface Lanes {
  pick(lane: number): void;
  one(v: boolean): void;
  run(v: boolean): void;
  mode(): 'three' | 'one';
  destroy(): void;
}
export interface Events {
  /** a round is over: the line the visitor chose and the one that moved */
  result(chosen: number, fastest: number): void;
  busy(v: boolean): void;
  ready(): void;
}

export function createLanes(canvas: HTMLCanvasElement, still: boolean, on: Events): Lanes {
  const ctx = canvas.getContext('2d')!;
  const load = (n: string) => {
    const i = new Image();
    i.src = `${BASE}${n}.webp`;
    return i;
  };
  const people = load('people');
  const cartArt = load('cart');

  /* ───── The view ───── */
  let tall = false;
  let rtl = false;
  let k = 1; // pixels for one unit of the film
  let xMin = 0;
  let side = 0; // room beside the three lines when the upright view is scaled down to fit the screen
  // what depends on the shape of the screen
  let full = 5; // people in a line between two rounds
  let most = 9; // and while it runs
  let door = 430; // where the hero waits before he has chosen
  let bow = 330; // where the single line turns for the second time
  let pw = 0;
  let ph = 0;
  let at = 60; // the page margin, where the numbers stand
  let ground: HTMLCanvasElement[] = [];
  const view = (c: CanvasRenderingContext2D) => {
    if (tall) c.setTransform(0, -k, rtl ? -k : k, 0, rtl ? 1080 * k + side : side, 1920 * k);
    else c.setTransform(rtl ? -k : k, 0, 0, k, rtl ? 1920 * k : -xMin * k, -TOP * k);
  };
  const toScreen = (x: number, y: number): P2 =>
    tall ? [(rtl ? 1080 - y : y) * k + side, (1920 - x) * k] : [(rtl ? 1920 - x : x - xMin) * k, (y - TOP) * k];

  /* ───── The single line: along the top, round, back, round, and out to the counters ───── */
  const ARC = PI * 170;
  const run1 = () => 960 - xMin + 100;
  const back = () => 960 - bow;
  const LEN = () => run1() + ARC + back() + ARC + 1180 - bow;
  const snake = (s: number): [number, number, number] => {
    let d = s - run1();
    if (d <= 0) return [960 + d, 200, 0];
    if (d <= ARC) return [960 + 170 * Math.sin(d / 170), 370 - 170 * Math.cos(d / 170), d / 170];
    d -= ARC;
    if (d <= back()) return [960 - d, 540, PI];
    d -= back();
    if (d <= ARC) return [bow - 170 * Math.sin(d / 170), 710 - 170 * Math.cos(d / 170), PI - d / 170];
    d -= ARC;
    return [bow + d, 880, 0];
  };
  const place = (i: number) => LEN() - 24 - i * 148;

  /* ───── State ───── */
  let kind: 'three' | 'one' = 'three';
  let bend = 0; // 0: three lines, 1: one line
  let bending = 0;
  let clock = 0;
  let round = 0; // seconds since the lines began to move, 0 when nothing runs
  let chosen = 1;
  let fastest = 0;
  let slow = 2;
  let settled = true;
  let told = true;
  const queue: Person[][] = [[], [], []];
  let line: Person[] = [];
  let loose: Person[] = [];
  const serve = [0, 0, 0];
  const taken: (Person | null)[] = [null, null, null];
  const goods: Good[][] = [[], [], []];
  const lit = [
    [0, 0],
    [0, 0],
    [0, 0],
  ]; // how far the light has reached, and how far it has left
  const ink: RGB[] = [rgb(C.quiet), rgb(C.quiet), rgb(C.quiet)];
  let gate = 0;
  // the huge cart stops alongside the middle counter and leaves the way past it open
  const cartIn = () => new Way([1470, 1420], [1470, 1120], [1572, 960], [1572, 520]);
  let cart = { x: 1470, y: 1420, a: -PI / 2, on: false };
  let cartWay: { path: Way; t: number; dur: number; back: boolean } | null = null;
  let look = 0;
  const person = (x: number, y: number): Person => {
    look = (look + 3) % 8;
    return { look, x, y, a: 0, peek: 0, v: 0, s: 0, steps: x * 0.7 + y, wait: 0, under: false, ox: 0, oy: 0 };
  };
  const hero: Person = { ...person(door, LANES[1]), look: 8 };
  loose.push(hero);
  let met = false; // the first crowd comes once, as large as the screen allows
  const gather = () =>
    LANES.forEach((y, l) => {
      for (let i = 0; i < full - (l === 2 ? 1 : 0); i++) queue[l].push(person(FRONT - i * GAP, y));
    });

  const busy = () => !settled || bending !== 0;

  const send = (p: Person, path: Way, dur: number, done: () => void, dots = false) => {
    p.way = { path, t: 0, dur, dots, done };
    if (!loose.includes(p)) loose.push(p);
  };
  /** A walk that leaves in the direction he faces and arrives facing `a`. */
  const walk = (p: Person, x: number, y: number, a: number, dur: number, done: () => void) => {
    const d = Math.max(60, Math.hypot(x - p.x, y - p.y) * 0.42);
    const back = Math.abs(turn(p.a, Math.atan2(y - p.y, x - p.x))) > 2 && Math.abs(y - p.y) < 40;
    const lift = back ? 70 : 0;
    send(
      p,
      new Way(
        [p.x, p.y],
        [p.x + Math.cos(p.a) * d * 0.6, p.y + Math.sin(p.a) * d * 0.6 + lift],
        [x - Math.cos(a) * d, y - Math.sin(a) * d + lift],
        [x, y]
      ),
      dur,
      done
    );
  };
  const drop = (p: Person) => {
    loose = loose.filter((q) => q !== p);
    p.way = undefined;
  };
  /** Past the counter, through the gap below it, and away. */
  const leave = (p: Person, l: number) => {
    const y = LANES[l];
    send(p, new Way([p.x, p.y], [1625, y + 40], [1590, y + 168], [2060, y + 170]), 1.25, () => {
      drop(p);
      if (p !== hero) return;
      p.x = xMin - 120;
      p.a = 0;
      if (kind === 'three') {
        p.y = LANES[1];
        send(p, new Way([p.x, p.y], [p.x + 100, p.y], [door - 100, p.y], [door, p.y]), 1.5, () => (p.way = undefined));
      } else {
        drop(p);
        join(p);
      }
    });
  };
  const join = (p: Person) => {
    const tail = line.length ? line[line.length - 1].s : LEN();
    p.s = Math.min(tail - 148, 0);
    p.v = 0;
    line.push(p);
  };

  /* ───── The belts ───── */
  const tone = [C.teal, C.cream, C.rasp, C.tealL, C.berry, C.rasp, C.tealL, C.cream];
  const pile: [number, number, number, number][] = [
    [1762, -80, 34, 36],
    [1714, -84, 40, 42],
    [1760, -36, 34, 44],
    [1714, -34, 38, 34],
    [1756, 16, 40, 32],
    [1716, 8, 32, 40],
    [1766, 54, 28, 32],
    [1714, 56, 42, 30],
  ];
  const fill = (l: number) => {
    if (goods[l].length) return;
    pile.forEach(([x, y, w, h], i) =>
      goods[l].push({ x: 1650 - i * 34, y, w, h, c: tone[i % tone.length], goal: x, v: 0 })
    );
  };
  const clear = (l: number) => goods[l].forEach((g) => (g.goal = 1900));
  const lay = (l: number, n = 2) => {
    for (let i = 0; i < n; i++)
      goods[l].push({
        x: 1650 - i * 60,
        y: -70 + ((look * 37 + i * 71) % 100),
        w: 34,
        h: 36,
        c: tone[(look + i * 2) % 8],
        goal: 1900,
        v: 0,
      });
  };

  /* ───── One step of time ───── */
  /** People on the move give each other room, most of all in the crowd while the ropes swing. */
  const room = (dt: number) => {
    const all = [...new Set([...loose, ...line, ...queue.flat()])];
    const ease = Math.exp(-dt * 2.6);
    for (const p of loose) {
      if (!p.way) continue;
      let px = 0;
      let py = 0;
      for (const q of all) {
        if (q === p) continue;
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > 128) continue;
        const f = (128 - d) * (q.way ? 9 : 14) + Math.max(0, 84 - d) * 26;
        // two on the very same spot part to different sides
        px += (d < 6 ? (p.look % 2 ? 1 : -1) : dx / d) * f;
        py += (d < 6 ? (p.look % 3 ? 1 : -1) : dy / d) * f;
      }
      if (cart.on) {
        const dy = clamp(p.y, cart.y - 90, cart.y + 210);
        const dx = p.x - cart.x;
        const d = Math.hypot(dx, p.y - dy) || 1;
        if (d < 165) {
          px += (dx / d) * (165 - d) * 16;
          py += ((p.y - dy) / d) * (165 - d) * 16;
        }
      }
      const l = Math.hypot(px, py);
      const m = l > 1300 ? 1300 / l : 1;
      p.ox = clamp(p.ox * ease + px * m * dt, -190, 190);
      p.oy = clamp(p.oy * ease + py * m * dt, -190, 190);
    }
  };

  const walkers = (dt: number) => {
    if (bending) room(dt);
    for (const p of [...loose]) {
      const w = p.way;
      if (!w) continue;
      if (p.wait > 0) {
        p.wait -= dt;
        continue;
      }
      // the hero comes back in behind the last newcomer of the middle line, however long it has grown
      if (p === hero && w.t === 0 && p.x < xMin && kind === 'three' && !bending) {
        if (queue[1].some((q, i) => q.x < door + 170 && q.x < FRONT - i * GAP - 60)) continue;
        const spot = Math.min(door, FRONT - queue[1].length * GAP - 20);
        w.path = new Way([p.x, p.y], [p.x + 100, p.y], [spot - 100, p.y], [spot, p.y]);
      }
      w.t += dt / w.dur;
      const e = soft(w.t) * 0.55 + 0.45 * (0.5 - 0.5 * Math.cos(PI * clamp(w.t)));
      const [wx, wy, a] = w.path.get(e * w.path.len);
      // the step aside is given back before he arrives
      const give = 1 - soft((w.t - 0.6) / 0.4);
      const x = wx + p.ox * give;
      const y = wy + p.oy * give;
      const d = Math.hypot(x - p.x, y - p.y);
      p.v = d / dt;
      p.steps += d;
      p.x = x;
      p.y = y;
      p.a += turn(p.a, a) * clamp(dt * 11);
      if (w.t >= 1) {
        p.way = undefined;
        p.v = p.ox = p.oy = 0;
        w.done();
      }
    }
  };

  const queues = (dt: number) => {
    LANES.forEach((y, l) => {
      const q = queue[l];
      const going = round > 0;
      const rush = going && l === fastest;
      const crawl = going && l === slow;
      if (rush)
        while (q.length < most && round < 2.9) q.push(person(Math.min(xMin - 90, (q[q.length - 1]?.x ?? 0) - 190), y));
      else if (!going && !q.includes(hero))
        while (q.length < full) q.push(person(Math.min(xMin - 90, (q[q.length - 1]?.x ?? 0) - GAP), y));
      q.forEach((p, i) => {
        if (p.way) return;
        const ahead = q[i - 1];
        // nobody walks into the one ahead: the place to stand follows him while he moves
        const goal = Math.min(FRONT - i * GAP, ahead ? ahead.x - 112 : FRONT);
        const [x, v] = follow(p.x, Math.max(goal, p.x), p.v, rush ? 0.24 : 0.5, rush ? 900 : 330, dt);
        p.steps += x - p.x;
        p.x = x;
        p.v = v;
        p.y += (y - p.y) * clamp(dt * 8);
        p.a += turn(p.a, 0) * clamp(dt * 8);
      });
      const first = q[0];
      if (!first || first.way || !(rush || crawl) || first.x < FRONT - 12) return;
      serve[l] += dt;
      if (serve[l] < (rush ? 0.1 : 1.5)) return;
      if (crawl && round > 2.4) return;
      serve[l] = 0;
      q.shift();
      lay(l, rush ? 1 : 3);
      leave(first, l);
    });
  };

  const single = (dt: number) => {
    if (bending) return;
    const L = LEN();
    while (line.length < Math.ceil(L / 148) + 1) join(person(xMin - 100, 200));
    line.forEach((p, i) => {
      const ahead = line[i - 1];
      const goal = Math.min(place(i), ahead ? ahead.s - 118 : L);
      const [s, v] = follow(p.s, Math.max(goal, p.s), p.v, 0.42, 420, dt);
      p.steps += s - p.s;
      p.s = s;
      p.v = v;
      const [x, y, a] = snake(s);
      p.x = x;
      p.y = y;
      p.a += turn(p.a, a) * clamp(dt * 14);
    });
    // whoever is first goes to the counter that is free
    for (const t of [2, 0]) {
      const p = taken[t];
      if (p) {
        if (p.way) continue;
        serve[t] -= dt;
        if (serve[t] > 0) continue;
        taken[t] = null;
        leave(p, t);
      }
      const first = line[0];
      if (!first || first.s < L - 40 || gate > 0.35 || loose.some((q) => q.way?.dots && q.way.t < 0.45)) continue;
      line.shift();
      taken[t] = first;
      serve[t] = 1.1 + ((first.look * 13 + t) % 7) * 0.14;
      const y = LANES[t];
      const a: P2 = [first.x, first.y];
      const path =
        t === 2 ? new Way(a, [1290, y], [1440, y], [1580, y]) : new Way(a, [1420, 880], [1300, 215], [1580, y]);
      send(first, path, t === 2 ? 1.0 : 1.75, () => lay(t, 3), true);
      break;
    }
    const open = loose.some((p) => p.way?.dots && p.x < 1290);
    gate = mix(gate, open ? 1 : 0, clamp(dt * 9));
    // the huge cart keeps its counter busy the whole time
    if (cart.on && !cartWay) {
      const last = goods[1][goods[1].length - 1];
      if (!last || last.x > 1722) {
        look = (look + 1) % 8;
        goods[1].push({ x: 1650, y: -78 + ((look * 47) % 112), w: 36, h: 38, c: tone[look], goal: 1900, v: 60 });
      }
    }
  };

  const belts = (dt: number) =>
    goods.forEach((list, l) => {
      for (const g of list) {
        const slowly = kind === 'one' && l === 1;
        [g.x, g.v] = follow(g.x, g.goal, g.v, 0.35, slowly ? 52 : 210, dt);
      }
      goods[l] = list.filter((g) => g.x < 1830);
    });

  const rounds = (dt: number) => {
    if (round > 0) {
      round += dt;
      const l = lit[fastest];
      l[0] = clamp((round - 0.05) / 0.9);
      const won = chosen === fastest;
      const over = won ? !queue[fastest].includes(hero) && round > 2.6 : round > 3.9;
      if (over || round > 7) {
        if (!told) {
          told = true;
          on.result(chosen, fastest);
        }
        l[1] = clamp(l[1] + dt / 0.9);
        if (l[1] === 1) {
          l[0] = l[1] = 0;
          round = 0;
          clear(0);
          clear(1);
          clear(2);
        }
      }
    }
    if (!settled && round === 0 && chosen >= 0 && !hero.way) {
      settled = true;
      on.busy(false);
    }
    // he looks at the line that moves; with nothing to look at he weighs up both sides
    const free = loose.includes(hero) && !hero.way;
    let to = 0;
    if (kind === 'three' && !hero.way && !hero.v) {
      if (round > 0.5 && round < 3.9 && fastest !== chosen) to = fastest < chosen ? -0.46 : 0.46;
      else if (free) to = Math.sin(clock * 1.15) > 0 ? -0.42 : 0.42;
    }
    hero.peek += (to - hero.peek) * clamp(dt * 5);
    LANES.forEach((_, l) => {
      const mine = queue[l].includes(hero) || (!settled && l === chosen);
      const want = rgb(
        bend > 0.02 || bending > 0 ? C.floor : mine ? C.sun : round && l === fastest ? C.cream : C.quiet
      );
      ink[l] = ink[l].map((v, i) => v + (want[i] - v) * clamp(dt * 7)) as RGB;
    });
  };

  const bends = (dt: number) => {
    if (bending) {
      bend = clamp(bend + (bending * dt) / 2.1);
      if ((bend === 1 || bend === 0) && !loose.some((p) => p.way && p !== hero) && !cartWay && !hero.way) {
        const now = bending > 0;
        bending = 0;
        if (!now) kind = 'three';
        on.busy(false);
      }
    }
    if (cartWay) {
      cartWay.t += dt / cartWay.dur;
      const e = soft(cartWay.t);
      const [x, y, a] = cartWay.path.get((cartWay.back ? 1 - e : e) * cartWay.path.len);
      cart = { ...cart, x, y, a };
      if (cartWay.t >= 1) {
        if (cartWay.back) cart.on = false;
        cartWay = null;
      }
    }
  };

  const step = (dt: number) => {
    clock += dt;
    rounds(dt);
    if (kind === 'three') queues(dt);
    else single(dt);
    walkers(dt);
    belts(dt);
    bends(dt);
  };

  /* ───── Ropes: each one keeps its length and swings about one end ───── */
  const rope = (big: boolean, far: boolean, u: number) => {
    const e = soft(u);
    const a = far ? mix(bow - 680, bow - 220, soft(u * 1.25)) : xMin - 100;
    const y = big ? mix(30, 80, e) : mix(370, 320, e);
    const r = big ? 290 : 50;
    const straight = 960 - (far ? bow - 220 : a);
    const l0 = far ? 1640 - xMin + 100 : 1640 - a;
    const l1 = straight + PI * r + (big ? 0 : back());
    const L = mix(l0, l1, e);
    const pts: P2[] = [];
    const n = Math.round(clamp(L / 24, 90, 260)); // a longer rope takes more pieces to stay round in the bends
    let x = a;
    let yy = y;
    const h = L / n;
    for (let i = 0; i <= n; i++) {
      pts.push(far ? [960 + bow - x, 1080 - yy] : [x, yy]);
      const t = e * PI * clamp(((i + 0.5) * h - straight) / (PI * r));
      x += Math.cos(t) * h;
      yy += Math.sin(t) * h;
    }
    const s0 = far ? [0, 395, 790, 1185, 1580, 1975] : [-335, 60, 455, 850, 1245, 1640].map((v) => v - a);
    const s1 = far
      ? big
        ? [0, straight / 3, (straight * 2) / 3, straight, straight + PI * 145, l1]
        : [0, straight / 3, (straight * 2) / 3, straight, l1 - back() / 2, l1]
      : big
        ? [60 - a, 360 - a, 660 - a, straight, straight + PI * 145, l1]
        : [60 - a, 360 - a, 660 - a, straight, l1 - 310, l1];
    // a wide floor has more posts, out to the edge of the screen; on the lower ropes they gather at the loose end
    for (let i = 1; (far ? -335 - 395 * i : 60 - 300 * i) > xMin - 60; i++) {
      if (far && u >= 1) break;
      s0.push(far ? 1975 + 395 * i : -335 - 395 * i - a);
      s1.push(far ? l1 : 60 - 300 * i - a);
    }
    const posts = s0.map((v, i) => {
      const s = clamp(mix(v, s1[i], e) / h, 0, n);
      const j = Math.min(n - 1, Math.floor(s));
      return [mix(pts[j][0], pts[j + 1][0], s - j), mix(pts[j][1], pts[j + 1][1], s - j)] as P2;
    });
    return { pts, posts };
  };

  /* ───── Drawing ───── */
  const box = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, f: string) => {
    c.fillStyle = f;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  const glow = (c: CanvasRenderingContext2D, x: number, y: number, a: number, b: number, o: number) => {
    c.save();
    c.translate(x, y);
    c.scale(a, b);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgb(255 138 120 / ${o})`);
    g.addColorStop(0.5, `rgb(240 96 122 / ${o * 0.5})`);
    g.addColorStop(1, 'rgb(240 96 122 / 0)');
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  const speck = () => {
    const t = document.createElement('canvas');
    t.width = t.height = 220;
    const c = t.getContext('2d')!;
    const d = c.createImageData(220, 220);
    let r = 7;
    for (let i = 0; i < d.data.length; i += 4) {
      r = (r * 16807) % 2147483647;
      const v = r / 2147483647;
      d.data.set(v > 0.5 ? [255, 200, 190, (v - 0.5) * 18] : [20, 2, 14, (0.5 - v) * 34], i);
    }
    c.putImageData(d, 0, 0);
    return t;
  };
  const paintGround = () => {
    const grain = speck();
    ground = [0, 1].map((one) => {
      const cv = document.createElement('canvas');
      cv.width = pw;
      cv.height = ph;
      const c = cv.getContext('2d')!;
      view(c);
      const x0 = xMin - 20;
      c.fillStyle = C.floor;
      c.fillRect(x0, -400, 2000 - x0, 1880);
      if (!one) for (const y of LANES) box(c, x0, y - 150, 1650 - x0, 300, 0, C.lane);
      else {
        c.strokeStyle = C.lane;
        c.lineWidth = 240;
        c.beginPath();
        c.moveTo(x0, 200);
        c.lineTo(960, 200);
        c.arc(960, 370, 170, -PI / 2, PI / 2);
        c.lineTo(bow, 540);
        c.arc(bow, 710, 170, -PI / 2, PI / 2, true);
        c.lineTo(1180, 880);
        c.stroke();
      }
      for (const y of LANES) glow(c, 1600, y, one ? 480 : 420, one ? 250 : 200, one ? 0.62 : 0.4);
      // evening at the far end
      const g = c.createLinearGradient(x0, 0, 1500, 0);
      g.addColorStop(0, 'rgb(40 4 26 / .42)');
      g.addColorStop(0.45, 'rgb(40 4 26 / .08)');
      g.addColorStop(1, 'rgb(40 4 26 / 0)');
      c.fillStyle = g;
      c.fillRect(x0, -400, 2000 - x0, 1880);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = c.createPattern(grain, 'repeat')!;
      c.fillRect(0, 0, pw, ph);
      // the scene grows out of the page above it
      const t = c.createLinearGradient(0, 0, 0, ph * 0.06);
      t.addColorStop(0, '#5f1638');
      t.addColorStop(1, 'rgb(95 22 56 / 0)');
      c.fillStyle = t;
      c.fillRect(0, 0, pw, ph * 0.06);
      return cv;
    });
  };

  const cast = (x: number, y: number, w = 84) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 42, y + 36);
    ctx.stroke();
  };
  const sprite = (i: number, x: number, y: number, a: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.drawImage(people, (i % 4) * 320, (i >> 2) * 260, 320, 260, -60, -65, 160, 130);
    ctx.restore();
  };
  const figure = (p: Person) => {
    const pace = clamp(p.v / 260);
    const sway = Math.sin(p.steps * 0.05) * 0.075 * pace + Math.sin(clock * 1.3 + p.look * 2.1) * 0.018;
    sprite(p.look, p.x, p.y, p.a + p.peek + sway);
  };
  const dash = (p: Person) => {
    const v = clamp((p.v - 330) / 330);
    if (v <= 0) return;
    ctx.strokeStyle = C.cream;
    ctx.lineWidth = 6;
    [-26, 0, 26].forEach((d, i) => {
      ctx.beginPath();
      ctx.moveTo(p.x - 58, p.y + d);
      ctx.lineTo(p.x - 58 - (i === 1 ? 120 : 82) * v, p.y + d);
      ctx.stroke();
    });
  };
  const counter = (y: number, l: number) => {
    box(ctx, 1690, y - 108, 260, 216, 14, C.cream);
    box(ctx, 1706, y - 92, 96, 184, 8, C.ink);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(1706, y - 92, 96, 184, 8);
    ctx.clip();
    ctx.strokeStyle = C.wine;
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(1712, y - 74 + i * 30);
      ctx.lineTo(1796, y - 74 + i * 30);
      ctx.stroke();
    }
    for (const g of goods[l]) box(ctx, g.x, y + g.y, g.w, g.h, 6, g.c);
    ctx.restore();
    sprite(9 + l, 1880, y, PI + Math.sin(clock * 1.7 + l * 2) * 0.05);
  };
  const beam = (l: number) => {
    const [a, b] = lit[l];
    if (a <= b) return false;
    const span = 1640 - xMin + 160;
    const from = 1640 - soft(b) * span;
    const to = 1640 - soft(a) * span;
    const y = LANES[l];
    ctx.beginPath();
    ctx.moveTo(from, y - 150);
    ctx.lineTo(Math.min(from, to + 90), y - 150);
    ctx.lineTo(to, y + 150);
    ctx.lineTo(Math.max(to, from - (b > 0 ? 90 : 0)), y + 150);
    ctx.closePath();
    return true;
  };

  const draw = () => {
    if (!ground.length || !people.naturalWidth) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(ground[0], 0, 0);
    const u = soft(bend);
    if (u > 0) {
      ctx.globalAlpha = u;
      ctx.drawImage(ground[1], 0, 0);
      ctx.globalAlpha = 1;
    }
    const everyone = [...loose, ...line, ...queue.flat()].filter((p, i, a) => a.indexOf(p) === i);

    // numbers painted on the floor
    if (u < 1) {
      const size = tall ? 176 * k : 168 * k;
      ctx.font = `900 ${size}px 'Cabinet Grotesk', 'Archivo', sans-serif`;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = tall ? 'center' : rtl ? 'right' : 'left';
      LANES.forEach((y, l) => {
        const [sx, sy] = toScreen(tall ? xMin + 60 : 0, y);
        ctx.fillStyle = `rgb(${ink[l].map(Math.round).join(' ')} / ${1 - u})`;
        ctx.fillText(String(l + 1), tall ? sx : rtl ? pw - at : at, sy + size * (tall ? 0 : 0.35));
      });
    }

    view(ctx);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = C.shade;
    ctx.globalAlpha = 0.82;
    for (const p of everyone) cast(p.x, p.y);
    ctx.globalAlpha = 1;
    // the line that moves lights up from its counter
    LANES.forEach((y, l) => {
      if (!beam(l)) return;
      ctx.save();
      const g = ctx.createLinearGradient(xMin, 0, 1640, 0);
      g.addColorStop(0, '#a92f5b');
      g.addColorStop(0.55, '#e04b76');
      g.addColorStop(1, C.rasp);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.clip();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const [sx, sy] = toScreen(tall ? xMin + 60 : 0, y);
      const size = tall ? 176 * k : 168 * k;
      ctx.fillStyle = `rgb(${ink[l].map(Math.round).join(' ')})`;
      ctx.fillText(String(l + 1), tall ? sx : rtl ? pw - at : at, sy + size * (tall ? 0 : 0.35));
      view(ctx);
      ctx.strokeStyle = C.berry;
      for (const p of queue[l]) cast(p.x, p.y);
      ctx.restore();
    });

    // shade of the counters
    ctx.fillStyle = C.shade;
    for (const y of LANES) {
      ctx.beginPath();
      [1690, y - 104, 1640, y - 60, 1640, y + 150, 1880, y + 150, 1920, y + 110, 1920, y - 104].forEach((v, i, a) => {
        if (i % 2) return;
        if (i) ctx.lineTo(v, a[i + 1]);
        else ctx.moveTo(v, a[i + 1]);
      });
      ctx.fill();
    }

    for (const p of everyone) if (p.under) figure(p);

    const ropes = [
      rope(true, false, bend),
      rope(false, false, bend * 1.06),
      rope(false, true, bend * 1.03),
      rope(true, true, bend),
    ];
    const trace = (pts: P2[], dx: number, dy: number) => {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + dx, y + dy) : ctx.moveTo(x + dx, y + dy)));
      ctx.stroke();
    };
    ctx.strokeStyle = 'rgb(63 12 38 / .5)';
    ctx.lineWidth = 12;
    for (const r of ropes) trace(r.pts, -9, 11);
    ctx.strokeStyle = C.wine;
    ctx.lineWidth = 8;
    for (const r of ropes) trace(r.pts, 0, 0);
    // the bar at the head of the single line
    const bar = 232 * soft((bend - 0.55) / 0.45) * (1 - gate * 0.94);
    if (bar > 1) box(ctx, 1168, 764, 14, bar, 5, C.cream);
    for (const r of ropes)
      for (const [x, y] of r.posts) {
        ctx.fillStyle = C.shade;
        ctx.beginPath();
        ctx.arc(x - 8, y + 9, 13, 0, 7);
        ctx.fill();
        ctx.fillStyle = C.cream;
        ctx.beginPath();
        ctx.arc(x, y, 13, 0, 7);
        ctx.fill();
        ctx.fillStyle = C.creamD;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, 7);
        ctx.fill();
      }

    // the way to the free counter
    ctx.fillStyle = C.cream;
    for (const p of loose) {
      if (!p.way?.dots) continue;
      const w = p.way;
      const gone = soft(w.t) * 0.55 * w.path.len + 0.45 * (0.5 - 0.5 * Math.cos(PI * clamp(w.t))) * w.path.len;
      const shown = soft(w.t / 0.34) * w.path.len;
      for (let s = 36; s < w.path.len - 60; s += 36) {
        const r = 6.5 * clamp((shown - s) / 60) * clamp((s - gone - 84) / 40);
        if (r <= 0.1) continue;
        const [x, y] = w.path.get(s);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 7);
        ctx.fill();
      }
    }

    LANES.forEach(counter);
    if (cart.on && cartArt.naturalWidth) {
      ctx.save();
      ctx.translate(cart.x, cart.y);
      ctx.fillStyle = 'rgb(63 12 38 / .8)';
      ctx.save();
      ctx.translate(-22, 22);
      ctx.rotate(cart.a);
      ctx.beginPath();
      ctx.roundRect(-150, -88, 250, 176, 18);
      ctx.ellipse(-220, 0, 34, 46, 0, 0, 7);
      ctx.fill();
      ctx.restore();
      ctx.rotate(cart.a);
      ctx.drawImage(cartArt, -300, -110, 430, 220);
      ctx.restore();
    }
    for (const p of everyone) dash(p);
    for (const p of everyone) if (!p.under && p !== hero) figure(p);
    if (!hero.under) figure(hero);
  };

  /* ───── Commands ───── */
  const finish = (test: () => boolean) => {
    for (let i = 0; i < 900 && test(); i++) step(1 / 30);
    draw();
  };

  // without motion each choice jumps to the moment that tells: the line that moved is still lit
  const settle = () => {
    if (still && busy()) finish(busy);
  };
  const jump = (test: () => boolean) => {
    if (!still) return;
    finish(test);
    on.busy(false);
  };

  const pick = (l: number) => {
    settle();
    if (busy() || kind !== 'three' || round) return;
    settled = told = false;
    chosen = l;
    on.busy(true);
    // an honest draw: each line has the same chance, whatever the visitor chose
    fastest = Math.floor(Math.random() * 3);
    const rest = [0, 1, 2].filter((i) => i !== fastest);
    slow = rest[Math.random() < 0.5 ? 0 : 1];
    const stuck = rest.find((i) => i !== slow)!;
    const go = () => {
      hero.under = false;
      if (!queue[l].includes(hero)) queue[l].push(hero);
      drop(hero);
      round = 0.001;
      serve.fill(0);
      fill(stuck);
    };
    if (queue[l].includes(hero)) go();
    else {
      queue.forEach((q, i) => (queue[i] = q.filter((p) => p !== hero)));
      const y = LANES[l];
      const last = queue[l][queue[l].length - 1];
      const x = Math.min(FRONT - queue[l].length * GAP, (last?.x ?? FRONT) - GAP);
      hero.under = Math.abs(hero.y - y) > 60; // he ducks under the ropes, as in the film
      const past = Math.abs(l - LANES.indexOf(Math.round(hero.y))) === 2 ? queue[1][queue[1].length - 1] : undefined;
      if (past && past.x - 130 < (hero.x + x) / 2) {
        // two lines over: he goes round the tail of the one between
        const c = (8 * (past.x - 130) - hero.x - x) / 6;
        const path = new Way([hero.x, hero.y], [c, hero.y], [c, y], [x, y]);
        send(hero, path, 0.7 + path.len / 850, go);
      } else walk(hero, x, y, 0, 0.75 + Math.hypot(x - hero.x, y - hero.y) / 900, go);
    }
    jump(() => !told);
  };

  const one = (v: boolean) => {
    settle();
    if (busy() || round || (kind === 'one') === v) return;
    on.busy(true);
    bending = v ? 1 : -1;
    if (v) {
      kind = 'one';
      goods.forEach((_, l) => clear(l));
      const crowd = [...queue.flat(), ...loose.filter((p) => !p.way || p === hero)].filter((p) => p !== hero);
      queue.forEach((_, i) => (queue[i] = []));
      line = [];
      const n = Math.ceil(LEN() / 148) + 1;
      const pool = [...crowd];
      let late = 0; // those who come in from outside, one behind the other
      // everyone takes the nearest place; whoever is left over moves back along the top until the line is full
      const spots = Array.from({ length: n }, (_, i) => snake(place(i)));
      const who: (Person | undefined)[] = spots.map(() => undefined);
      who[3] = hero;
      for (const reach of [900, 1e9])
        spots.forEach(([x, y], i) => {
          if (who[i]) return;
          let best = -1;
          let far = reach;
          pool.forEach((q, j) => {
            const d = Math.hypot(q.x - x, q.y - y);
            if (d < far) [best, far] = [j, d];
          });
          if (best >= 0) who[i] = pool.splice(best, 1)[0];
        });
      for (let i = 0; i < n; i++) {
        const s = place(i);
        const [x, y, a] = spots[i];
        const p = who[i] ?? person(Math.min(xMin - 100 - 130 * late++, x - 900), 200);
        p.s = s;
        p.v = 0;
        p.way = undefined;
        p.under = false;
        line.push(p);
        const d = Math.hypot(p.x - x, p.y - y);
        p.wait = 0.05 * (i % 6);
        walk(p, x, y, a, 1.35 + d / 900, () => {
          p.a += turn(p.a, a) * 0.5;
          drop(p);
        });
      }
      pool.forEach((p) => walk(p, xMin - 200, 200, PI, Math.max(1.9, 0.7 + (p.x - xMin + 200) / 900), () => drop(p)));
      cart.on = true;
      cartWay = {
        path: cartIn(),
        t: -0.12,
        dur: 2.5,
        back: false,
      };
      cart = { ...cart, x: 1470, y: 1420, a: -PI / 2 };
    } else {
      gate = 0;
      // whoever stands at a counter pays and leaves; everyone else spreads over the three lines
      taken.forEach((p, l) => p && p !== hero && !p.way && leave(p, l));
      const crowd = [...line, ...taken.filter((p): p is Person => !!p?.way?.dots)].filter((p) => p !== hero);
      taken.fill(null);
      line = [];
      const spots = LANES.flatMap((y, l) => Array.from({ length: full }, (_, i) => ({ l, i, x: FRONT - i * GAP, y })));
      const pool = [...crowd].filter((p) => !p.way || p.way.dots);
      spots.forEach((o) => {
        let best = 0;
        let far = 1e9;
        pool.forEach((q, j) => {
          const d = Math.hypot(q.x - o.x, q.y - o.y);
          if (d < far) [best, far] = [j, d];
        });
        const p = pool.splice(best, 1)[0] ?? person(xMin - 200, o.y);
        p.wait = 0.05 * (o.i % 5) + (o.l === 2 ? 0.55 : 0); // the cart backs out through the third line first
        queue[o.l][o.i] = p;
        walk(p, o.x, o.y, 0, 1.4 + Math.hypot(p.x - o.x, p.y - o.y) / 900, () => drop(p));
      });
      // the rest walk out the way they came, all at one pace so that nobody runs into the one ahead
      pool.forEach((p) =>
        walk(p, xMin - 220, p.y < 370 ? 200 : 540, PI, 0.7 + Math.max(0, p.x - xMin + 220) / 760, () => drop(p))
      );
      hero.wait = 0;
      walk(hero, door, LANES[1], 0, 1.4 + Math.hypot(hero.x - door, hero.y - 540) / 900, () => (hero.way = undefined));
      clear(1);
      cartWay = { path: cartIn(), t: 0, dur: 2.2, back: true };
    }
    if (still) for (let i = 0; i < 8; i++) step(1 / 30);
    jump(() => bending !== 0 || !!hero.way);
  };

  /* ───── Size, clock and life ───── */
  const shape = () => {
    k = tall ? Math.min(pw / 1080, ph / 1580) : ph / (BOTTOM - TOP);
    side = tall ? (pw - 1080 * k) / 2 : 0;
    xMin = tall ? 1920 - ph / k : 1920 - pw / k;
    // a long floor holds more people, an upright one fewer and a shorter single line
    const long = Math.max(0, -xMin);
    full = tall ? 4 : 5 + Math.min(2, Math.round(long / 500));
    most = tall ? 7 : 9 + Math.min(3, Math.round(long / 500));
    door = tall ? xMin + 330 : 430 - long * 0.55;
    bow = tall ? 630 : 330;
    if (kind === 'one' && !bending) line.forEach((p, i) => (p.s = place(i)));
    if (kind === 'three' && !bending && settled && loose.includes(hero) && !hero.way) hero.x = door;
    // the buttons over the canvas lie exactly on the three lines
    const dot = pw / Math.max(1, canvas.clientWidth);
    canvas.parentElement?.style.setProperty('--from', `${(side + 30 * k) / dot}px`);
    canvas.parentElement?.style.setProperty('--each', `${(340 * k) / dot}px`);
  };
  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    tall = h > w;
    rtl = document.documentElement.dir === 'rtl';
    pw = canvas.width = Math.round(w * dpr);
    ph = canvas.height = Math.round(h * dpr);
    shape();
    if (!met) gather();
    met = true;
    at = (parseFloat(getComputedStyle(canvas).textIndent) || 30) * dpr;
    paintGround();
    draw();
  };
  const size = new ResizeObserver(fit);
  size.observe(canvas);
  const dir = new MutationObserver(fit);
  dir.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });

  let raf = 0;
  let last = 0;
  let alive = true;
  const loop = (t: number) => {
    const dt = Math.min(1 / 30, (t - last) / 1000 || 1 / 60);
    last = t;
    if (dt > 0 && met) step(dt);
    if (met) draw();
    raf = requestAnimationFrame(loop);
  };
  const font = document.fonts.load(`900 40px 'Cabinet Grotesk'`, '123').catch(() => []);
  Promise.all([people.decode(), cartArt.decode(), font]).then(
    () => {
      if (!alive) return;
      fit();
      on.ready();
    },
    () => {}
  );

  return {
    pick,
    one,
    mode: () => kind,
    run(v) {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!v || still) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      size.disconnect();
      dir.disconnect();
    },
  };
}
