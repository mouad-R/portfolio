import { Dot, type Rest, type Spot } from './dot';
import type { Stage } from './stage';

const BASE = '/projects/nuqta-app/';
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function start(root: HTMLElement): () => void {
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const all = <T extends HTMLElement>(s: string) => [...root.querySelectorAll<T>(s)];
  const off: (() => void)[] = [];
  const on = <K extends keyof HTMLElementEventMap>(
    el: HTMLElement | Window | Document,
    k: K | string,
    f: (e: never) => void,
    o?: AddEventListenerOptions
  ) => {
    el.addEventListener(k, f as EventListener, o);
    off.push(() => el.removeEventListener(k, f as EventListener, o));
  };
  const seen = (el: Element, f: (v: boolean) => void, margin = '0px') => {
    const o = new IntersectionObserver((e) => f(e[e.length - 1].isIntersecting), { rootMargin: margin });
    o.observe(el);
    off.push(() => o.disconnect());
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rtl = () => document.documentElement.dir === 'rtl';
  root.classList.toggle('is-still', still);
  root.classList.add('is-live');

  // Document position of an element, independent of the current scroll.
  const box = (el: Element) => {
    const b = el.getBoundingClientRect();
    const o = root.getBoundingClientRect();
    return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height };
  };

  /* ───────── The stage ───────── */
  const hero = q('.nq-hero');
  const canvas = q<HTMLCanvasElement>('.nq-stage');
  const knock = q<HTMLButtonElement>('[data-knock]');
  let stage: Stage | null = null;
  let gone = false;
  let away = false;
  let fallen = false;
  let heroSeen = true;
  const label = () => {
    all('[data-knock] span').forEach((x, i) => (x.hidden = (i === 1) !== fallen));
  };
  label();
  seen(hero, (v) => {
    heroSeen = v;
    stage?.run(v);
  });
  const load = async () => {
    try {
      const { createStage } = await import('./stage');
      const s = await createStage(canvas, BASE + 'letters.glb', still);
      if (gone) return s.destroy();
      stage = s;
      s.onChange = (v) => {
        fallen = v;
        label();
      };
      s.lend(away);
      s.run(heroSeen);
      // The still picture stays until the live stage has really been drawn and has come up over it, however slow the machine.
      const up = (e: TransitionEvent) => {
        if (e.target === canvas) hero.classList.add('is-up');
      };
      on(canvas, 'transitionend', up);
      let frames = 0;
      const drawn = () => {
        if (++frames < 4) requestAnimationFrame(drawn);
        else hero.classList.add('is-ready');
      };
      requestAnimationFrame(drawn);
      dot.layout();
    } catch (e) {
      // No WebGL here: the still picture of the same stage stays up.
      console.warn('nuqta: the live stage is not available', e);
      knock.hidden = true;
      hero.classList.add('is-flat');
    }
  };
  on(canvas, 'click', (e: MouseEvent) => {
    const b = canvas.getBoundingClientRect();
    if (away) window.scrollTo({ top: 0 });
    stage?.throwAt(e.clientX - b.left, e.clientY - b.top);
  });
  on(knock, 'click', () => {
    if (fallen) stage?.reset();
    else stage?.knock();
  });

  /* ───────── Slide to play ───────── */
  const film = q<HTMLVideoElement>('.nq-film video');
  const pill = q<HTMLButtonElement>('.nq-pill');
  const thumb = q('.nq-pill .thumb');
  let slid = 0;
  const PAD = 6;
  const travel = () => pill.clientWidth - thumb.offsetWidth - 2 * PAD;
  const setSlide = (v: number) => {
    slid = clamp(v);
    pill.style.setProperty('--u', String(slid));
    pill.style.setProperty('--x', `${slid * travel() * (rtl() ? -1 : 1)}px`);
  };
  const play = () => {
    setSlide(1);
    q('.nq-film').classList.add('is-on');
    film.controls = true;
    film.play().catch(() => {});
    film.focus({ preventScroll: true });
  };
  const slideTo = (goal: number, then?: () => void) => {
    const from = slid;
    const t0 = performance.now();
    const ms = still ? 1 : 260 * Math.abs(goal - from) + 60;
    const go = (t: number) => {
      const u = clamp((t - t0) / ms);
      setSlide(from + (goal - from) * (1 - (1 - u) ** 2));
      if (u < 1) requestAnimationFrame(go);
      else then?.();
    };
    requestAnimationFrame(go);
  };
  let grab: { x: number; from: number; moved: boolean } | null = null;
  on(pill, 'pointerdown', (e: PointerEvent) => {
    grab = { x: e.clientX, from: slid, moved: false };
    pill.setPointerCapture(e.pointerId);
  });
  on(pill, 'pointermove', (e: PointerEvent) => {
    if (!grab) return;
    const d = (e.clientX - grab.x) * (rtl() ? -1 : 1);
    if (Math.abs(d) > 4) grab.moved = true;
    if (grab.moved) setSlide(grab.from + d / travel());
  });
  let skip = false;
  on(pill, 'pointerup', () => {
    if (grab?.moved) {
      skip = true;
      if (slid > 0.7) slideTo(1, play);
      else slideTo(0);
    }
    grab = null;
  });
  on(pill, 'pointercancel', () => {
    grab = null;
    slideTo(0);
  });
  on(pill, 'click', () => {
    if (skip) {
      skip = false;
      return;
    }
    slideTo(1, play);
  });
  on(film, 'ended', () => {
    film.controls = false;
    film.load();
    setSlide(0);
    q('.nq-film').classList.remove('is-on');
  });

  /* ───────── Storyboard ───────── */
  // Pixels of scrolling for each pixel the row of sheets moves sideways.
  const PACE = 0.82;
  const strip = q('.nq-strip');
  const ground = q('.nq-stone .nq-ground img');
  const track = q('.nq-track');
  const panels = all('.nq-panel');
  const shots = panels.map((p) => p.querySelector<HTMLVideoElement>('video')!);
  type Lane = { x: number; w: number; y: number };
  let lanes: Lane[] = [];
  let strips = { top: 0, run: 0, vw: 0, r: 16 };
  const measureStrip = () => {
    const vw = strip.clientWidth;
    const pin = q('.nq-pin');
    const width = track.scrollWidth;
    const run = Math.max(0, width - vw);
    if (!still) strip.style.height = `${pin.offsetHeight + run * PACE}px`;
    lanes = panels.map((p) => ({
      x: rtl() ? width - p.offsetLeft - p.offsetWidth : p.offsetLeft,
      w: p.offsetWidth,
      y: track.offsetTop + p.offsetTop,
    }));
    strips = { top: box(strip).y, run, vw, r: clamp(vw * 0.0135, 12, 20) };
  };
  /** The dot over the strip: along the top edge of each sheet, and through the air between them. */
  const over = (s: number): Spot & { lane: number; along: number; shift: number } => {
    const len = strips.run * PACE || 1;
    const u = clamp((s - strips.top) / len);
    const shift = u * strips.run;
    const vx = strips.vw * (0.2 + 0.58 * u);
    const wx = shift + vx;
    const r = strips.r;
    let i = lanes.findIndex((l) => wx < l.x + l.w + r * 0.4);
    if (i < 0) i = lanes.length - 1;
    const l = lanes[i];
    let y = l.y - r;
    if (wx < l.x - r * 0.4 && i > 0) {
      const p = lanes[i - 1];
      const a = p.x + p.w + r * 0.4;
      const t = clamp((wx - a) / (l.x - r * 0.4 - a));
      const drop = l.y - p.y;
      const h = Math.max(18, -drop + 18);
      const k = Math.sqrt((drop + h) / h);
      const top = 1 / (1 + k);
      y = p.y - r + (t < top ? -h * (1 - (1 - t / top) ** 2) : -h + (drop + h) * ((t - top) / (1 - top)) ** 2);
    }
    return {
      x: rtl() ? strips.vw - vx : vx,
      // The sheet is pinned to the real scroll position; only the movement along it is smoothed.
      y: y + strips.top + clamp(window.scrollY - strips.top, 0, len),
      r,
      lane: i,
      along: (wx - l.x) / l.w,
      shift,
    };
  };
  let shown = -1;
  const paint = (s: number) => {
    if (still) return;
    const o = over(s);
    if (o.shift === shown) return;
    shown = o.shift;
    track.style.transform = `translate3d(${(rtl() ? 1 : -1) * o.shift}px,0,0)`;
    ground.style.transform = `translate3d(${(rtl() ? 1 : -1) * (o.shift / (strips.run || 1)) * 0.48 * strips.vw}px,0,0)`;
    panels.forEach((p, i) => {
      // The first drawing waits until the dot starts to move along it.
      const wait = i ? 0.07 : Math.max(0.07, (0.2 * strips.vw - lanes[0].x) / lanes[0].w + 0.03);
      const u = i < o.lane ? 1 : i > o.lane ? 0 : clamp((o.along - wait) / 0.5);
      const x = clamp(o.along, 0, 0.6);
      p.style.setProperty('--cx', `${(rtl() ? 1 - x : x) * 100}%`);
      p.style.setProperty('--cr', `${(i < o.lane ? 1 : u * u * (3 - 2 * u)) * 125}%`);
      const l = lanes[i];
      const vis = l.x + l.w > o.shift - 80 && l.x < o.shift + strips.vw + 80;
      const v = shots[i];
      if (vis && v.preload === 'none') v.preload = 'auto';
      if (vis && u > 0 && near) {
        if (v.paused) v.play().catch(() => {});
      } else if (!v.paused) v.pause();
    });
  };
  let near = false;
  seen(strip, (v) => {
    near = v;
    if (still) {
      // Nothing moves by itself here: each sheet shows its drawing with the middle of its shot laid over one side.
      const row = q('.nq-pin');
      if (!v || row.tabIndex === 0) return;
      row.tabIndex = 0;
      shots.forEach((x) => {
        on(x, 'loadedmetadata', () => (x.currentTime = x.duration * 0.6));
        x.preload = 'auto';
      });
      return;
    }
    shown = -1;
    if (!v) shots.forEach((x) => x.pause());
    dot.wake();
  });

  /* ───────── Wire and finish ───────── */
  const cmp = q('.nq-compare');
  const view = q<HTMLCanvasElement>('.nq-compare canvas');
  const both = q<HTMLVideoElement>('.nq-compare video');
  const grip = q('.nq-grip');
  const range = q<HTMLInputElement>('.nq-wave input');
  const toggle = q<HTMLButtonElement>('.nq-toggle');
  const g = view.getContext('2d', { alpha: false })!;
  let split = 0.5;
  let wanted = !still;
  let inView = false;
  const setSplit = (v: number) => {
    split = clamp(v, 0.02, 0.98);
    cmp.style.setProperty('--split', `${split * 100}%`);
    grip.setAttribute('aria-valuenow', String(Math.round(split * 100)));
    paintCmp();
  };
  function paintCmp() {
    if (both.readyState < 2) return;
    const W = both.videoWidth;
    const H = both.videoHeight / 2;
    if (view.width !== W) {
      view.width = W;
      view.height = H;
    }
    const x = Math.round(split * W);
    g.drawImage(both, 0, 0, x, H, 0, 0, x, H);
    g.drawImage(both, x, H, W - x, H, x, 0, W - x, H);
  }
  let cmpRaf = 0;
  const loop = () => {
    paintCmp();
    const u = both.duration ? both.currentTime / both.duration : 0;
    if (document.activeElement !== range || !both.paused) range.value = String(u * 1000);
    cmp.style.setProperty('--t', String(u));
    cmpRaf = both.paused ? 0 : requestAnimationFrame(loop);
  };
  const sync = () => {
    if (inView && wanted) both.play().catch(() => {});
    else both.pause();
    toggle.setAttribute('aria-pressed', String(wanted));
  };
  on(both, 'play', () => {
    if (!cmpRaf) loop();
  });
  on(both, 'seeked', loop);
  on(both, 'loadeddata', () => {
    // The film opens on black, so a paused comparison starts on a frame with something in it.
    if (still && !both.currentTime) both.currentTime = 16.7;
    loop();
  });
  seen(
    cmp,
    (v) => {
      inView = v;
      if (v && !both.src) {
        both.preload = 'auto';
        both.src = BASE + (window.innerWidth < 760 ? 'compare_s.mp4' : 'compare.mp4');
      }
      sync();
    },
    '200px'
  );
  on(toggle, 'click', () => {
    wanted = !wanted;
    sync();
  });
  on(range, 'input', () => {
    if (both.duration) both.currentTime = (Number(range.value) / 1000) * both.duration;
  });
  const wipe = (e: PointerEvent) => {
    const b = view.getBoundingClientRect();
    setSplit((e.clientX - b.left) / b.width);
  };
  let wiping = false;
  const frameEl = q('.nq-screen');
  on(frameEl, 'pointerdown', (e: PointerEvent) => {
    wiping = true;
    frameEl.setPointerCapture(e.pointerId);
    wipe(e);
  });
  on(frameEl, 'pointermove', (e: PointerEvent) => {
    if (wiping) wipe(e);
  });
  on(frameEl, 'pointerup', () => (wiping = false));
  on(frameEl, 'pointercancel', () => (wiping = false));
  on(grip, 'keydown', (e: KeyboardEvent) => {
    const d = { ArrowLeft: -0.05, ArrowRight: 0.05, Home: -1, End: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    setSplit(split + d);
  });
  // The pin field lights up around the dot, and around the pointer.
  const pins = q('.nq-pins');
  on(pins, 'pointermove', (e: PointerEvent) => {
    const b = pins.getBoundingClientRect();
    pins.style.setProperty('--px', `${e.clientX - b.left}px`);
    pins.style.setProperty('--py', `${e.clientY - b.top}px`);
  });

  /* ───────── Blender ───────── */
  const tabs = all<HTMLButtonElement>('.nq-sets button');
  const loops = all<HTMLVideoElement>('.nq-window video');
  const notes = all('.nq-notes p');
  let pick = 0;
  let winSeen = false;
  const show = (n: number) => {
    pick = n;
    tabs.forEach((t, i) => {
      t.setAttribute('aria-selected', String(i === n));
      t.tabIndex = i === n ? 0 : -1;
    });
    notes.forEach((t, i) => t.classList.toggle('is-off', i !== n));
    loops.forEach((v, i) => {
      v.classList.toggle('is-on', i === n);
      if (i === n && winSeen) {
        if (v.preload === 'none') v.preload = 'auto';
        if (!still) v.play().catch(() => {});
      } else v.pause();
    });
  };
  tabs.forEach((t, i) => {
    on(t, 'click', () => show(i));
    on(t, 'keydown', (e: KeyboardEvent) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      const n = (i + d * (rtl() ? -1 : 1) + tabs.length) % tabs.length;
      show(n);
      tabs[n].focus();
    });
  });
  // The first picture of each recording is fetched only when the window is about a screen away.
  seen(
    q('.nq-window'),
    (v) => {
      if (v) loops.forEach((x) => x.dataset.poster && ((x.poster = x.dataset.poster), delete x.dataset.poster));
    },
    '1000px'
  );
  seen(
    q('.nq-window'),
    (v) => {
      winSeen = v;
      show(pick);
    },
    '150px'
  );

  const keys = q('.nq-sets');
  seen(keys, (v) => v && keys.classList.add('is-in'), '0px 0px -12% 0px');

  /* ───────── The last frames ───────── */
  const end = q('.nq-end');
  const endView = q<HTMLCanvasElement>('.nq-end canvas');
  const eg = endView.getContext('2d', { alpha: false })!;
  const COUNT = Number(end.dataset.frames);
  const path: [number, number, number][] = JSON.parse(end.dataset.path || '[]');
  const reel: HTMLImageElement[] = [];
  let drawn = -1;
  const loadReel = () => {
    if (reel.length) return;
    for (let i = 0; i < COUNT; i++) {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => {
        drawn = -1;
        paintEnd(window.scrollY);
      };
      im.src = `${BASE}end/${String(i).padStart(2, '0')}.webp`;
      reel.push(im);
    }
  };
  let ends = { top: 0, run: 1, w: 1, h: 1, k: 1, ox: 0, oy: 0 };
  const measureEnd = () => {
    const w = endView.clientWidth;
    const h = endView.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    endView.width = w * dpr;
    endView.height = h * dpr;
    // Fill the screen, but never crop the word: on a tall phone the picture keeps its full width.
    const k = w / h > 1 ? Math.max(w / 16, h / 9) : (w / 16) * 1.25;
    ends = { top: box(end).y, run: end.offsetHeight - h, w, h, k, ox: (w - 16 * k) / 2, oy: (h - 9 * k) / 2 };
    drawn = -1;
  };
  const endFrame = (s: number) => clamp((s - ends.top) / (ends.run * 0.86)) * (COUNT - 1);
  function paintEnd(s: number) {
    if (!reel.length) return;
    let i = still ? COUNT - 1 : Math.round(endFrame(s));
    if (i === drawn) return;
    while (i > 0 && !(reel[i].complete && reel[i].naturalWidth)) i--;
    const im = reel[i];
    if (!im.complete || !im.naturalWidth) return;
    drawn = i;
    const d = endView.width / ends.w;
    eg.fillStyle = '#000';
    eg.fillRect(0, 0, endView.width, endView.height);
    eg.drawImage(im, ends.ox * d, ends.oy * d, 16 * ends.k * d, 9 * ends.k * d);
    if (ends.oy > 1) {
      // On a tall screen the picture is a band: let its upper edge fade into the dark.
      const fade = eg.createLinearGradient(0, ends.oy * d - 1, 0, (ends.oy + 2.2 * ends.k) * d);
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, 'rgba(0,0,0,0)');
      eg.fillStyle = fade;
      eg.fillRect(0, ends.oy * d - 1, endView.width, 2.2 * ends.k * d);
    }
  }
  seen(end, (v) => v && loadReel(), '120% 0px');

  /* ───────── The dot's way down the page ───────── */
  const ballEl = q('.nq-dot');
  const stops = all('[data-stop]');
  const measure = (): Rest[] => {
    const vh = window.innerHeight;
    measureStrip();
    measureEnd();
    const rests: Rest[] = [];
    const h = box(hero);
    const first = stage?.ball() ?? { x: h.w * 0.6, y: h.h * 0.62, r: 9 };
    rests.push({
      from: -1,
      to: 2,
      hop: 26,
      at: () => {
        const b = stage?.ball() ?? first;
        const out = b.y > h.h || b.x < 0 || b.x > h.w || b.r > 60;
        const p = out ? first : b;
        return { x: h.x + p.x, y: h.y + p.y, r: p.r };
      },
      dock: (v) => {
        away = !v;
        stage?.lend(away);
      },
    });
    const at = (el: Element): Spot => {
      const b = box(el);
      return { x: b.x + b.w / 2, y: b.y + b.h / 2, r: b.w / 2 };
    };
    const hold = (el: HTMLElement, a: number, b: number, extra: Partial<Rest> = {}) => {
      const y = at(el).y;
      rests.push({ from: y - vh * a, to: y - vh * b, at: () => at(el), ...extra });
    };
    const mark = (el: HTMLElement) => (v: boolean) => el.classList.toggle('has-dot', v);
    const [idea, board, wire, inside] = stops;
    // The ball is in its seat before the film is in view, and stays for as long as someone may want to press play.
    hold(thumb, 1.02, 0.44, { dock: mark(pill), hop: 40 });
    hold(idea, 0.58, 0.36, { hop: 50 });
    const [seat, rest] = rests.slice(-2);
    seat.to = Math.max(seat.from, Math.min(seat.to, rest.from - vh * 0.08));
    hold(board, 0.72, 0.24, { hop: 110 });
    rests.push({
      from: strips.top,
      to: strips.top + strips.run * PACE,
      at: over,
      hop: 40,
    });
    hold(wire, 0.72, 0.5, { hop: 40 });
    hold(grip, 0.66, 0.36, { dock: mark(grip), hop: 60 });
    hold(inside, 0.72, 0.5, { hop: 60 });
    const w = box(q('.nq-window'));
    const r = strips.r;
    const dir = rtl() ? -1 : 1;
    const edge = (u: number): Spot => ({ x: dir > 0 ? w.x + w.w * u : w.x + w.w * (1 - u), y: w.y - r, r });
    const wa = w.y - vh * 0.62;
    const wb = w.y - vh * 0.2;
    rests.push({ from: wa, to: wb, at: (s) => edge(0.12 + 0.88 * clamp((s - wa) / (wb - wa))), hop: 14 });
    // Off the end of the window and straight down beside it.
    const clay = box(q('.nq-clay'));
    const side = dir > 0 ? Math.min(w.x + w.w + (clay.w - w.x - w.w) * 0.52, clay.w - r) : Math.max(w.x * 0.48, r);
    const low = clay.y + clay.h - r * 2.2;
    rests.push({ from: low - vh * 0.86, to: low - vh * 0.8, at: () => ({ x: side, y: low, r }), hop: 14 });
    // The film's own dot takes over while it is still below the edge of the screen, so there are never two.
    const enter = (path[0]?.[1] ?? 0.6) * 9 * ends.k + ends.oy - (path[0]?.[2] ?? 0.02) * 16 * ends.k;
    rests.push({
      from: ends.top + Math.min(0, enter - vh),
      to: ends.top + ends.run + vh,
      at: (s) => {
        const [x, y, rr] = path[Math.round(endFrame(s))] ?? [0.5, 0.5, 0.02];
        const k = ends.k;
        return {
          x: ends.ox + x * 16 * k,
          y: ends.top + clamp(window.scrollY - ends.top, 0, ends.run) + ends.oy + y * 9 * k,
          r: rr * 16 * k,
        };
      },
      dock: () => {},
    });
    // Keep them in order even when two places are close together.
    for (let i = 1; i < rests.length; i++) {
      const a = rests[i - 1];
      const b = rests[i];
      if (b.from < a.to + 60) {
        const m = (a.to + b.from) / 2;
        a.to = Math.max(a.from, m - 40);
        b.from = m + 40;
        b.to = Math.max(b.to, b.from);
      }
    }
    trace(rests, rests[rests.length - 1].from);
    return rests;
  };
  /** In the Blender section the dot's way is drawn as Blender draws it: one mark for every frame. */
  const trail = root.querySelector<SVGSVGElement>('.nq-trail')!;
  function trace(rests: Rest[], to: number) {
    const keep = dot.rests;
    dot.rests = rests;
    const sec = box(q('.nq-clay'));
    const i = rests.length - 3;
    const s0 = rests[i].from;
    const s1 = to;
    const pts: string[] = [];
    const n = 190;
    for (let j = 0; j <= n; j++) {
      const { p } = dot.at(s0 + ((s1 - s0) * j) / n);
      if (p.y < sec.y || p.y > sec.y + sec.h) continue;
      pts.push(`<circle cx="${(p.x - sec.x).toFixed(1)}" cy="${(p.y - sec.y).toFixed(1)}" r="2.2"/>`);
    }
    trail.setAttribute('viewBox', `0 0 ${sec.w} ${sec.h}`);
    trail.innerHTML = pts.join('');
    dot.rests = keep;
  }
  const dot = new Dot(ballEl, measure);
  dot.onMove = (p, s) => {
    paint(s);
    paintEnd(s);
    const b = box(pins);
    pins.style.setProperty('--bx', `${p.x - b.x}px`);
    pins.style.setProperty('--by', `${p.y - b.y}px`);
    ballEl.classList.toggle(
      'is-day',
      p.y > stoneTop && p.y < stoneTop + stoneH ? true : p.y > clayTop && p.y < clayTop + clayH
    );
  };
  let stoneTop = 0;
  let stoneH = 0;
  let clayTop = 0;
  let clayH = 0;
  const relayout = () => {
    dot.layout();
    const a = box(q('.nq-stone'));
    const b = box(q('.nq-clay'));
    [stoneTop, stoneH, clayTop, clayH] = [a.y, a.h, b.y, b.h];
    setSlide(slid);
    shown = -1;
  };
  on(window, 'scroll', dot.wake, { passive: true });
  let queued = 0;
  const later = () => {
    cancelAnimationFrame(queued);
    queued = requestAnimationFrame(relayout);
  };
  const ro = new ResizeObserver(later);
  ro.observe(root);
  off.push(() => ro.disconnect());
  const mo = new MutationObserver(later);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['dir', 'lang'] });
  off.push(() => mo.disconnect());
  document.fonts?.ready.then(later);
  setSplit(0.5);
  show(0);
  relayout();
  if (still) {
    loadReel();
  }
  const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
  idle(() => void load());

  return () => {
    gone = true;
    off.forEach((f) => f());
    cancelAnimationFrame(queued);
    cancelAnimationFrame(cmpRaf);
    dot.destroy();
    stage?.destroy();
    film.pause();
  };
}
