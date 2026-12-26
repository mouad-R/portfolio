// Motion of the home page. One idea runs through it: colour is sprayed on as grain, the way the small film is drawn.
// The finished page is what the HTML shows; this file only takes things away before it draws them.

import { film, ridge, type Stage } from './film';
import { all, clamp, clipPlayer, clips, inOut, loaded, sleep, spray } from './paper';

type Work = {
  href: string;
  title: string;
  category: string;
  ar?: { title?: string; category?: string };
  year: string;
  still: string;
  clips: string[];
};

/* ---------- first screen */
type Pose = { x: number; y: number; turn: number };
type Leg = { s: number; at: (t: number) => Pose };
type World = { stage: Stage; frame: [number, number]; r: number; legs: Leg[] };

/** Rolling without slipping: gravity along the slope (5/7 of it for a solid ball), a little friction, until it rests. */
function rolling(ground: (x: number) => number, x: number, v: number, r: number, gravity: number, drag: number): Leg {
  const dt = 1 / 240;
  const path: Pose[] = [];
  let run = 0;
  while (path.length < 240 * 16) {
    const slope = (ground(x + 1) - ground(x - 1)) / 2;
    const long = Math.hypot(1, slope);
    path.push({ x, y: ground(x) - r * long, turn: run / r });
    const pull = ((5 / 7) * gravity * slope) / long;
    const next = v + (pull - Math.sign(v) * drag - v * 0.12) * dt;
    if (Math.sign(next) !== Math.sign(v) && Math.abs(pull) <= drag) break;
    v = next;
    run += v * dt;
    x += (v / long) * dt;
  }
  return { s: path.length * dt, at: (t) => path[Math.min(path.length - 1, Math.floor(t * path.length))] };
}

function wide(): World {
  // The same ground as in scripts/home/art.html: the pencil line outside the frame and the ridge inside it are one line.
  // prettier-ignore
  const line: [number, number][] = [
    [-40, 404], [72, 410], [230, 452], [400, 486], [560, 480], [700, 462], [832, 468], [960, 492], [1130, 500], [1300, 486], [1480, 452],
  ];
  const r = 27;
  const gravity = 700;
  const ground = ridge(line);
  const floor = (x: number) => ground(x) - r;
  const turn = (x: number) => (x - 705) / r;
  // Same hops as the drawn arcs; each lasts as long as its height needs, so the ball falls like a ball.
  const hop = (x0: number, x1: number, top: number): Leg => {
    const rise = (floor(x0) + floor(x1)) / 2 - top;
    return {
      s: Math.sqrt((8 * rise) / gravity),
      at: (t) => {
        const x = x0 + (x1 - x0) * t;
        return { x, y: floor(x0) + (floor(x1) - floor(x0)) * t - rise * 4 * t * (1 - t), turn: turn(x) };
      },
    };
  };
  const drop = floor(1268) - 378;
  const fall: Leg = {
    s: Math.sqrt((2 * drop) / gravity),
    at: (t) => ({ x: 1462 - 194 * t, y: 378 + drop * t * t, turn: turn(1462 - 194 * t) }),
  };
  const last = hop(846, 705, 420);
  return {
    frame: [72, 106],
    r,
    legs: [fall, hop(1268, 1010, 392), hop(1010, 846, 424), last, rolling(ground, 705, -141 / last.s, r, gravity, 55)],
    // prettier-ignore
    stage: {
      size: [760, 428],
      scale: 2,
      sun: { x: 560, from: 238, to: 176, r: 112 },
      far: [[-40, 280], [0, 262], [120, 214], [210, 240], [330, 176], [455, 262], [560, 286], [660, 250], [760, 276], [800, 284]],
      mid: [[-40, 334], [0, 330], [150, 300], [300, 322], [470, 300], [620, 322], [760, 300], [800, 296]],
      near: line.map(([x, y]) => [x - 72, y - 106]),
    },
  };
}

function tall(): World {
  const r = 20;
  const near: [number, number][] = [
    [-40, 175],
    [0, 188],
    [45, 202],
    [80, 207],
    [112, 208.5],
    [160, 204.5],
    [270, 195],
    [358, 187],
    [400, 184],
  ];
  const inside = ridge(near);
  const ground = (x: number) => 118 + inside(x - 16);
  const land = 97.6;
  const drop = ground(land) - r - 34;
  // One throw: up a little, then down onto the ridge, the way the drawn arc shows it.
  const throwIn: Leg = {
    s: 1.4,
    at: (t) => {
      const x = 404 - (404 - land) * t;
      return { x, y: 34 + drop * (-0.555 * t + 1.555 * t * t), turn: (x - land) / r };
    },
  };
  return {
    frame: [16, 118],
    r,
    legs: [throwIn, rolling(ground, land, -105, r, 420, 30)],
    // prettier-ignore
    stage: {
      size: [358, 238],
      scale: 3,
      sun: { x: 262, from: 122, to: 94, r: 58 },
      far: [[-20, 148], [0, 138], [56, 112], [100, 126], [156, 92], [216, 138], [262, 152], [312, 132], [358, 146], [380, 150]],
      mid: [[-20, 176], [0, 172], [80, 158], [170, 172], [260, 160], [358, 166], [380, 168]],
      near,
    },
  };
}

/** The reel plays silently in the frame once the ball has jumped into it; it rests off screen and behind the big player. */
const loop = {
  video: null as HTMLVideoElement | null,
  /** The opening the reel is seen through: a circle as big as the ball, then the whole frame. */
  hole: null as HTMLElement | null,
  on: false,
  seen: true,
  held: false,
  sync() {
    if (!this.video || !this.on) return;
    if (this.seen && !this.held) this.video.play().catch(() => {});
    else this.video.pause();
  },
};

/** The silent copy, ready to start at once; nothing comes back where the browser does not allow it. */
async function silentReel(host: HTMLElement, src: string) {
  const hole = document.createElement('div');
  const video = document.createElement('video');
  video.muted = video.loop = video.playsInline = true;
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.preload = 'auto';
  video.tabIndex = -1;
  hole.className = 'w-reel';
  video.src = src;
  hole.append(video);
  host.append(hole);
  try {
    await video.play();
    video.pause();
    video.currentTime = 0;
    await new Promise<void>((done) => {
      if (video.readyState > 3) done();
      else video.addEventListener('canplaythrough', () => done(), { once: true });
    });
    return { video, hole };
  } catch {
    hole.remove();
    return null;
  }
}

async function hero(alive: () => boolean) {
  const world = all('[data-world]').find((w) => getComputedStyle(w).display !== 'none');
  if (!world) return;
  const { stage, frame, r, legs } = world.dataset.world === 'wide' ? wide() : tall();
  const total = legs.reduce((n, l) => n + l.s, 0);
  const landings = legs.slice(0, -1).map(
    (
      (n) => (l: Leg) =>
        (n += l.s)
    )(0)
  );
  const small = r === 27 ? 27 / 34 : 1;
  const when = (time: number) => {
    let t = time;
    let i = 0;
    while (i < legs.length - 1 && t > legs[i].s) t -= legs[i++].s;
    return legs[i].at(clamp(t / legs[i].s));
  };
  // The film starts to move when the ball touches the edge of its frame.
  let entry = 0;
  while (entry < total) {
    const p = when(entry);
    if (p.x - r < frame[0] + stage.size[0] && p.y + r > frame[1]) break;
    entry += 0.01;
  }

  const canvas = document.createElement('canvas');
  let live: ReturnType<typeof film> = null;

  // A moment after it lands inside, the ball presses itself into the ground and jumps at the visitor: the reel is in it.
  const [w, h] = stage.size;
  const cover = Math.hypot(w, h) / 2 + 6;
  const jump = { from: Infinity, press: 0.2, fly: 0.95 };
  const box = world.querySelector<HTMLElement>('.w-frame');
  const leap = (time: number, p: Pose) => {
    const press =
      Math.sin(clamp((time - jump.from) / jump.press) * Math.PI * 0.5) * (time < jump.from + jump.press ? 1 : 0);
    const t = clamp((time - jump.from - jump.press) / jump.fly);
    // Every moment multiplies its size, so it grows like a thing coming nearer; it leaves softly and arrives softly.
    const size = r * Math.pow(cover / r, t * t * (3 - 2 * t));
    const [x0, y0] = [p.x - frame[0], p.y - frame[1]];
    return {
      x: x0 + (w / 2 - x0) * inOut(t),
      y: y0 + (h / 2 - y0) * inOut(t) - 34 * Math.sin(Math.PI * t) * (1 - t),
      size,
      press,
      t,
    };
  };

  const pose = (time: number) => {
    const p = when(Math.min(time, jump.from + jump.press));
    if (time > jump.from) {
      const l = leap(time, p);
      const [sx, sy] = [1 + l.press * 0.14, 1 - l.press * 0.17];
      live?.draw(time - entry, { x: l.x, y: l.y + l.press * r * 0.17, r: l.size, turn: p.turn - l.t * 1.4, sx, sy });
      const hole = loop.hole;
      if (!hole || !box) return;
      const k = box.clientWidth / w;
      hole.style.clipPath =
        l.t < 1 ? `circle(${(l.size * k).toFixed(1)}px at ${(l.x * k).toFixed(1)}px ${(l.y * k).toFixed(1)}px)` : '';
      hole.style.opacity = inOut(clamp((l.size / r - 1.3) / 3)).toFixed(3);
      // The reel starts while the ball is still pressed down, so its first pictures are ready before they are seen.
      if (!loop.on) {
        loop.on = true;
        loop.sync();
      }
      return;
    }
    // A soft ball flattens for a twentieth of a second when it lands, less at every landing.
    const hit = Math.max(0, ...landings.map((l, n) => (1 - Math.abs(time - l) / 0.055) * (1 - n * 0.28)));
    const [sx, sy] = [1 + hit * 0.11, 1 - hit * 0.13];
    const y = p.y + hit * 3;
    world.style.setProperty('--x', p.x.toFixed(2));
    world.style.setProperty('--y', y.toFixed(2));
    world.style.setProperty('--s', small.toFixed(4));
    world.style.setProperty('--sx', sx.toFixed(3));
    world.style.setProperty('--sy', sy.toFixed(3));
    world.style.setProperty('--f', String(Math.floor(time * 9) % 3));
    live?.draw(time - entry, { x: p.x - frame[0], y: y - frame[1], r, turn: p.turn, sx, sy });
  };

  await Promise.all(all<HTMLImageElement>('img', world).map(loaded));
  if (!alive()) return;
  live = film(canvas, stage);
  if (live) {
    pose(0);
    world.querySelector('.w-frame')?.append(canvas);
    world.classList.add('is-live');
    canvas.addEventListener('webglcontextlost', () => {
      live = null;
      canvas.remove();
      world.classList.remove('is-live');
    });
  } else pose(0);
  await sleep(350);
  all('[data-world]').forEach((w) => w.classList.remove('is-waiting'));

  let seen = true;
  loop.on = false;
  loop.video = null;
  loop.hole = null;
  const io = new IntersectionObserver((es) => {
    seen = loop.seen = es[es.length - 1].isIntersecting;
    loop.sync();
  });
  io.observe(world);
  const wideWorld = world.dataset.world === 'wide';
  const src = (wideWorld ? box?.dataset.reel : box?.dataset.reelSmall) ?? box?.dataset.reel;
  const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  if (live && box && src && !saving)
    silentReel(box, src).then((reel) => {
      if (!reel) return;
      loop.video = reel.video;
      loop.hole = reel.hole;
      jump.from = Math.max(time, landings[landings.length - 1] + 0.6);
    });
  let time = 0;
  let before = 0;
  const step = (now: number) => {
    if (!alive()) {
      io.disconnect();
      live?.end();
      return;
    }
    if (time > jump.from + jump.press + jump.fly) {
      live?.end();
      live = null;
      canvas.remove();
      return;
    }
    const resting = time > total && time < jump.from;
    if (resting && !live) return;
    requestAnimationFrame(step);
    // Once the ball rests only the light and the haze move: thirty pictures a second are enough, and none off screen.
    if (!seen && time > 0) return void (before = now);
    if (resting && now - before < 30) return;
    time += before ? Math.min(0.05, (now - before) / 1000) : 0;
    before = now;
    pose(time);
  };
  requestAnimationFrame(step);
}

/* ---------- what do you want to make */
function chooser(player: ReturnType<typeof clipPlayer> | undefined, calm: boolean) {
  const stage = document.getElementById('stage') as HTMLAnchorElement | null;
  const pic = stage?.querySelector<HTMLElement>('.pp-pic');
  const img = pic?.querySelector('img');
  if (!stage || !pic || !img || !player) return;
  const [title, category, year] = all('.pp-cap > strong, .pp-cap > span > *', stage);
  let turn = 0;

  const say = (el: HTMLElement, en: string, ar?: string) => {
    el.dataset.en = en;
    el.dataset.ar = ar ?? en;
    el.textContent = document.documentElement.classList.contains('lang-ar') ? el.dataset.ar : en;
  };
  const show = async (button: HTMLElement) => {
    const work: Work = JSON.parse(button.dataset.work || '{}');
    if (button.getAttribute('aria-pressed') === 'true') return;
    all('[data-work]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    const mine = ++turn;
    const next = new Image();
    next.src = work.still;
    await loaded(next);
    if (mine !== turn) return;
    player.set(work.clips);
    stage.href = work.href;
    say(title, work.title, work.ar?.title);
    say(category, work.category, work.ar?.category);
    year.textContent = work.year;
    if (!calm) {
      const canvas = document.createElement('canvas');
      pic.append(canvas);
      await spray(canvas, next, 1000, 1);
      if (mine !== turn) return void setTimeout(() => canvas.remove(), 1100);
      img.src = work.still;
      await loaded(img);
      canvas.remove();
      if (mine === turn) player.play();
    } else img.src = work.still;
  };

  all('[data-kind]').forEach((b) =>
    b.addEventListener('click', () => {
      all('[data-kind]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      all('[data-group]').forEach((g) => (g.hidden = g.dataset.group !== b.dataset.kind));
      const first = document.querySelector<HTMLElement>(`[data-group="${b.dataset.kind}"] [data-work]`);
      if (first) show(first);
    })
  );
  all('[data-work]').forEach((b) => b.addEventListener('click', () => show(b)));
}

/* ---------- how we work together: each row is worked on when the visitor reaches it */
function steps(alive: () => boolean) {
  const fill = async (img: HTMLImageElement, ms = 950) => {
    const canvas = document.createElement('canvas');
    img.after(canvas);
    await loaded(img);
    await spray(canvas, img, ms, Math.min(2, devicePixelRatio));
    img.style.visibility = 'visible';
    canvas.remove();
  };
  let turn = Promise.resolve();
  const run = async (row: HTMLElement) => {
    const step = Number(row.dataset.step);
    const fills = all<HTMLImageElement>('[data-fill]', row);
    await Promise.all(all<HTMLImageElement>('img', row).map(loaded));
    if (!alive()) return;
    row.classList.add('is-running', 'is-dry');
    row.classList.remove('is-pre');
    if (step === 2) await sleep(1350);
    if (step === 3) await sleep(300);
    if (step === 5) {
      const fresh = row.querySelector<HTMLImageElement>('.pp-new img');
      const box = row.querySelector<HTMLElement>('.pp-new');
      // The film is delivered, the client's message arrives, there is time to read it, and only then the shot changes.
      await sleep(1500);
      row.classList.remove('no-message');
      await sleep(2200);
      if (!fresh || !box) return;
      fresh.style.visibility = 'hidden';
      box.style.visibility = 'visible';
      box.style.boxShadow = 'none';
      await fill(fresh, 1100);
      box.style.boxShadow = '';
      row.classList.remove('no-answer');
    }
    await Promise.all(fills.map((f, i) => sleep(i * 260).then(() => fill(f))));
    row.classList.remove('is-dry', 'is-apart');
  };

  const rows = all('[data-step]').filter((r) => r.getBoundingClientRect().top > innerHeight * 0.8);
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        // When several rows are in view at once they still go one after the other.
        const row = e.target as HTMLElement;
        turn = turn.then(() => {
          run(row);
          return sleep(700);
        });
      }),
    { rootMargin: '0px 0px -28% 0px' }
  );
  rows.forEach((r) => {
    r.classList.add('is-pre');
    if (r.dataset.step === '4') r.classList.add('is-apart');
    if (r.dataset.step === '5') r.classList.add('no-message', 'no-answer');
    io.observe(r);
  });
}

/* ---------- reel player */
function reel() {
  const dialog = document.getElementById('reel-player') as HTMLDialogElement | null;
  const video = dialog?.querySelector('video') as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
  const seek = dialog?.querySelector<HTMLInputElement>('.pp-controls input');
  if (!dialog || !video || !seek) return;
  // The reel opens and ends on the site's own paper, so the room around it is paper then, and dark in between.
  const room = () => {
    const t = video.currentTime;
    dialog.classList.toggle('is-paper', t < 3.45 || t > 56.9);
    dialog.classList.toggle('is-paused', video.paused);
    dialog.classList.toggle('is-mute', video.muted);
    const part = video.duration ? t / video.duration : 0;
    seek.style.setProperty('--at', `${(part * 100).toFixed(2)}%`);
    if (!seek.matches(':active')) seek.value = String(Math.round(part * 1000));
    if (dialog.open) requestAnimationFrame(room);
  };
  document.getElementById('reel-open')?.addEventListener('click', () => {
    const small = matchMedia('(max-width: 820px)').matches;
    if (!video.src) video.src = (small && video.dataset.small) || video.dataset.src || '';
    dialog.classList.add('is-paper');
    dialog.showModal();
    loop.held = true;
    loop.sync();
    video.currentTime = 0;
    video.play().catch(() => {});
    room();
  });
  const toggle = () => (video.paused ? video.play().catch(() => {}) : video.pause());
  video.addEventListener('click', toggle);
  dialog.querySelector('[data-do="play"]')?.addEventListener('click', toggle);
  dialog.querySelector('[data-do="sound"]')?.addEventListener('click', () => (video.muted = !video.muted));
  dialog.querySelector('[data-do="full"]')?.addEventListener('click', () => {
    if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
    else video.webkitEnterFullscreen?.();
  });
  seek.addEventListener('input', () => {
    if (video.duration) video.currentTime = (Number(seek.value) / 1000) * video.duration;
  });
  dialog.addEventListener('close', () => {
    video.pause();
    loop.held = false;
    loop.sync();
  });
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
}

export function initHome() {
  const page = document.querySelector<HTMLElement>('.pp');
  if (!page || page.dataset.ready) return;
  page.dataset.ready = '1';
  const alive = () => page.isConnected;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const players = clips(calm);
  const stage = document.getElementById('stage');
  chooser(stage ? players.get(stage) : undefined, calm);
  reel();
  if (calm) return;
  hero(alive);
  steps(alive);
}
