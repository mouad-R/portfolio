import { createWall } from './wall';

const BASE = '/projects/radd/';
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sine = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));

interface Film {
  init(canvas: HTMLCanvasElement, scale: number): Promise<void>;
  shoot(t: number, n?: number, open?: number): void;
}

export function start(root: HTMLElement): () => void {
  const q = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const all = <T extends Element>(s: string) => [...root.querySelectorAll<T>(s)];
  const off: (() => void)[] = [];
  const on = (el: EventTarget, k: string, f: (e: never) => void, o?: AddEventListenerOptions) => {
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
  const figure = (n: number) => n.toLocaleString('en-US');
  root.classList.add('is-live');
  root.classList.toggle('is-still', still);

  /* ───── The wall ───── */
  const hero = q<HTMLElement>('.rd-hero');
  const count = q<HTMLElement>('[data-left]');
  let shown = 9204;
  let goal = 9204;
  let roll = 0;
  const tickCount = () => {
    roll = 0;
    const d = goal - shown;
    shown = Math.abs(d) < 1.5 || still ? goal : shown + d * 0.12;
    count.textContent = figure(Math.round(shown));
    if (shown !== goal) roll = requestAnimationFrame(tickCount);
  };
  const wall = createWall(q<HTMLCanvasElement>('.rd-wall'), still, (n) => {
    goal = n;
    if (!roll) roll = requestAnimationFrame(tickCount);
  });
  const word = () => (rtl() ? 'ردّ' : 'radd');
  wall.start(word()).then(() => hero.classList.add('is-ready'));
  seen(hero, (v) => wall.run(v));
  on(q('[data-all]'), 'click', () => wall.all());
  off.push(() => {
    wall.destroy();
    cancelAnimationFrame(roll);
  });

  /* ───── The film ───── */
  const box = q<HTMLElement>('.rd-film');
  const video = q<HTMLVideoElement>('.rd-film video');
  on(q('.rd-film button'), 'click', () => {
    box.classList.add('is-on');
    video.controls = true;
    video.play().catch(() => {});
    video.focus();
  });
  seen(box, (v) => !v && !document.fullscreenElement && video.pause());

  /* ───── The thread ───── */
  for (const el of all<HTMLElement>('.rd-pair')) seen(el, (v) => v && el.classList.add('is-in'), '0px 0px -28% 0px');

  /* ───── The live film: the scroll is its playhead ───── */
  const live = q<HTMLElement>('.rd-live');
  const steps = all<HTMLElement>('.rd-step');
  const marks = all<HTMLButtonElement>('.rd-marks button');
  const clock = q<HTMLElement>('[data-clock]');
  const spans = steps.map((s) => [Number(s.dataset.from), Number(s.dataset.to)]);
  let film: Film | null = null;
  let loading = false;
  let near = false;
  let T = -1;
  let raf = 0;
  let step = -1;
  const run = () => live.offsetHeight - innerHeight;
  const place = () => clamp(-live.getBoundingClientRect().top / Math.max(1, run()));
  const play = () => {
    raf = 0;
    if (!near) return;
    const p = place() * spans.length;
    const i = Math.min(spans.length - 1, Math.floor(p));
    const k = clamp((p - i) / 0.94);
    const want = spans[i][0] + (spans[i][1] - spans[i][0]) * k;
    if (i !== step) {
      step = i;
      steps.forEach((s, j) => {
        s.classList.toggle('is-on', j === i);
        s.classList.toggle('is-past', j < i);
      });
      marks.forEach((m, j) => m.setAttribute('aria-current', String(j === i)));
    }
    marks.forEach((m, j) => m.style.setProperty('--p', String(j < i ? 1 : j === i ? k : 0)));
    const d = want - T;
    if (T < 0 || Math.abs(d) > 9 || still) T = want;
    else if (Math.abs(d) > 0.004) T += d * 0.16;
    else {
      if (T !== want) film?.shoot((T = want));
      return;
    }
    film?.shoot(T);
    clock.textContent = `0:${String(Math.floor(T)).padStart(2, '0')}`;
    raf = requestAnimationFrame(play);
  };
  const wake = () => {
    if (!raf && near) raf = requestAnimationFrame(play);
  };
  const load = async () => {
    if (loading) return;
    loading = true;
    try {
      const w = window as unknown as { raddFilm?: Film };
      if (!w.raddFilm)
        await new Promise<void>((ok, no) => {
          const s = document.createElement('script');
          s.src = `${BASE}live.js`;
          s.onload = () => ok();
          s.onerror = no;
          document.head.append(s);
        });
      const cv = q<HTMLCanvasElement>('.rd-stage canvas');
      const need = (cv.clientWidth * Math.min(2, devicePixelRatio || 1)) / 1920;
      await w.raddFilm!.init(cv, need < 0.6 ? 0.5 : need < 0.85 ? 0.75 : need < 1.2 ? 1 : 1.5);
      film = w.raddFilm!;
      film.shoot(T < 0 ? spans[0][0] : T);
      live.classList.add('is-ready');
      T = -1;
      wake();
    } catch {
      // no WebGL: the page keeps its still pictures
      live.classList.add('is-plain');
    }
  };
  seen(live, (v) => v && load(), '120% 0px');
  seen(live, (v) => {
    near = v;
    wake();
  });
  on(window, 'scroll', wake, { passive: true });
  on(window, 'resize', () => {
    T = -1;
    wake();
  });
  marks.forEach((m, i) =>
    on(m, 'click', () => {
      const y = live.getBoundingClientRect().top + scrollY + (run() * (i + 0.5)) / spans.length;
      scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' });
    })
  );
  off.push(() => cancelAnimationFrame(raf));

  /* ───── The mirror ───── */
  const glass = q<HTMLElement>('.rd-glass');
  const grip = q<HTMLElement>('.rd-grip');
  let x = 0.84;
  let glide = 0;
  const cut = (v: number) => {
    x = clamp(v, 0.04, 0.96);
    glass.style.setProperty('--x', `${x * 100}%`);
    grip.setAttribute('aria-valuenow', String(Math.round(x * 100)));
  };
  cut(still ? 0.5 : x);
  const to = (v: number, ms: number) => {
    cancelAnimationFrame(glide);
    if (still) return cut(v);
    const a = x;
    const t0 = performance.now();
    const go = (t: number) => {
      const p = clamp((t - t0) / ms);
      cut(a + (v - a) * sine(p));
      if (p < 1) glide = requestAnimationFrame(go);
    };
    glide = requestAnimationFrame(go);
  };
  const io = new IntersectionObserver(
    (e) => {
      if (!e[0].isIntersecting) return;
      io.disconnect();
      to(0.5, 1700);
    },
    { threshold: 0.45 }
  );
  io.observe(glass);
  let held = false;
  let grab = 0;
  on(grip, 'pointerdown', (e: PointerEvent) => {
    cancelAnimationFrame(glide);
    io.disconnect();
    held = true;
    const r = glass.getBoundingClientRect();
    grab = (e.clientX - r.left) / r.width - x;
    grip.setPointerCapture(e.pointerId);
  });
  on(grip, 'pointermove', (e: PointerEvent) => {
    if (!held) return;
    const r = glass.getBoundingClientRect();
    cut((e.clientX - r.left) / r.width - grab);
  });
  const drop = () => (held = false);
  on(grip, 'pointerup', drop);
  on(grip, 'pointercancel', drop);
  on(grip, 'keydown', (e: KeyboardEvent) => {
    const d = { ArrowLeft: -0.05, ArrowRight: 0.05, Home: -1, End: 1 }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    io.disconnect();
    to(clamp(x + d, 0.04, 0.96), 260);
  });
  off.push(() => {
    io.disconnect();
    cancelAnimationFrame(glide);
  });

  /* ───── The mark leaves the word, and the count goes home to zero ───── */
  const sign = q<HTMLElement>('.rd-sign');
  const shadda = q<SVGGElement>('.rd-shadda');
  const end = q<HTMLElement>('.rd-end');
  const wheels = all<HTMLElement>('.rd-wheel');
  let queued = 0;
  const follow = () => {
    queued = 0;
    const r = sign.getBoundingClientRect();
    const p = still ? 1 : sine((innerHeight * 0.72 - r.top) / (innerHeight * 0.5));
    // from its place over the letter, along an arc, into the bubble
    const px = 838 + (250 - 838) * p;
    const py = 92 + (262 - 92) * p - 120 * Math.sin(Math.PI * p);
    shadda.setAttribute(
      'transform',
      `translate(${px} ${py}) rotate(${-14 * Math.sin(Math.PI * p)}) scale(${92 + 98 * p})`
    );
    const g = end.getBoundingClientRect();
    const k = still ? 1 : sine((innerHeight * 0.95 - g.top) / (innerHeight * 0.75));
    const v = 9204 * (1 - k);
    wheels.forEach((w) => {
      const unit = Number(w.dataset.unit);
      const n = v / unit;
      // a wheel only moves while the one after it passes from 9 to 0
      const f = unit === 1 ? n : Math.floor(n) + clamp((n - Math.floor(n) - (1 - 1 / unit)) * unit);
      w.style.setProperty('--n', String(f % 10));
      w.style.setProperty('--open', String(unit === 1 ? 1 : clamp((n - 0.8) * 5)));
    });
    q<HTMLElement>('.rd-comma').style.setProperty('--open', String(clamp((v / 1000 - 0.8) * 5)));
  };
  const ask = () => {
    if (!queued) queued = requestAnimationFrame(follow);
  };
  on(window, 'scroll', ask, { passive: true });
  on(window, 'resize', ask);
  follow();
  off.push(() => cancelAnimationFrame(queued));

  const lang = new MutationObserver(() => {
    wall.word(word());
    ask();
  });
  lang.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
  off.push(() => lang.disconnect());

  return () => off.forEach((f) => f());
}
