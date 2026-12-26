// The Omraty page: the film, the man who walks from one episode to the next, the line between two outfits, the posts.
import { calm, oneFilm } from './bits';

const $ = <T extends Element>(s: string, el: ParentNode = document) => el.querySelector<T>(s);
const $$ = <T extends Element>(s: string, el: ParentNode = document) => [...el.querySelectorAll<T>(s)];
const arabic = () => document.documentElement.classList.contains('lang-ar');
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const soft = (t: number) => t * t * (3 - 2 * t);

export function initOmraty() {
  oneFilm();
  labels();
  film();
  road();
  outfit();
  posts();
}

/** The names that only a screen reader hears follow the language too. */
function labels() {
  const els = $$<HTMLElement>('[data-ar-label]');
  const en = els.map((el) => el.getAttribute('aria-label') ?? '');
  const set = () => els.forEach((el, i) => el.setAttribute('aria-label', arabic() ? el.dataset.arLabel! : en[i]));
  set();
  onLanguage(set);
}
function onLanguage(fn: () => void) {
  new MutationObserver(fn).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}

/** Tells when an element comes on screen and when it leaves. */
function seen(el: Element, share: number, fn: (on: boolean) => void) {
  new IntersectionObserver(([e]) => fn(e.isIntersecting), { threshold: share }).observe(el);
}

function film() {
  const box = $<HTMLElement>('.om-film');
  if (!box) return;
  const loop = $<HTMLVideoElement>('.om-loop', box)!;
  const full = $<HTMLVideoElement>('.om-full', box)!;
  const play = $<HTMLButtonElement>('.om-play', box)!;
  seen(box, 0.2, (on) => {
    if (on && full.hidden && !calm()) loop.play().catch(() => {});
    else loop.pause();
  });
  play.addEventListener('click', () => {
    full.hidden = false;
    full.controls = true;
    play.hidden = true;
    loop.pause();
    full.play().catch(() => {});
    full.focus({ preventScroll: true });
  });
  full.addEventListener('ended', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    full.hidden = true;
    play.hidden = false;
    if (!calm()) loop.play().catch(() => {});
  });
}

const FRAMES = 24;
const REST = 9; // the frame where his feet meet

function road() {
  const box = $<HTMLElement>('.om-road');
  if (!box) return;
  const eps = $$<HTMLElement>('.om-ep', box);
  const names = $$<HTMLElement>('.om-name', box);
  const man = $<HTMLElement>('.om-man', box)!;
  const body = $<HTMLElement>('i', man)!;
  const past = $<HTMLElement>('.om-ground i', box)!;
  const videos = eps.map((e) => $<HTMLVideoElement>('video', e)!);
  const dots = $$<HTMLButtonElement>('.om-steps button');
  const last = eps.length - 1;

  let at = 0; // the chosen episode
  let p = 0; // where he is on the road, in episodes
  let phase = REST / FRAMES;
  let facing = 1; // 1: onwards, -1: back
  let raf = 0;
  let loud = false;
  const g = { W: 0, big: 0, small: 0, gap: 0, pad: 0, top: 0, low: 0, man: 0, follow: false };

  const measure = () => {
    g.W = box.clientWidth;
    const css = getComputedStyle(box);
    const v = (n: string) => parseFloat(css.getPropertyValue(n));
    g.follow = v('--follow') === 1;
    const k = g.follow ? 1 : Math.min(1, g.W / 1290);
    g.big = v('--big') * k;
    g.small = v('--small') * k;
    g.gap = v('--gap') * k;
    g.pad = v('--pad') * k;
    g.top = v('--name') + 6;
    g.low = g.top + v('--sink') * k;
    g.man = v('--man') * k;
    box.style.height = `${g.top + (g.big * 16) / 9 + 14}px`;
    box.style.setProperty('--w', `${g.big}px`);
    box.style.setProperty('--h', `${g.man}px`);
    draw();
  };

  const draw = () => {
    const rtl = arabic();
    const step = g.small + g.gap;
    const start = g.pad + p * step;
    const shift = g.follow ? g.W / 2 - (start + g.big / 2) : 0;
    const flip = (x: number) => (rtl ? g.W - x : x);
    let x = g.pad + shift;
    eps.forEach((ep, i) => {
      const near = Math.max(0, 1 - Math.abs(i - p));
      const w = mix(g.small, g.big, near);
      const y = mix(g.low, g.top, near);
      const mid = flip(x + w / 2);
      ep.style.transform = `translate3d(${mid - g.big / 2}px, ${y}px, 0) scale(${w / g.big})`;
      names[i].style.transform =
        `translate3d(${mid}px, ${y - 8}px, 0) translate(-50%, -100%) scale(${mix(0.88, 1, near)})`;
      names[i].style.setProperty('--on', near.toFixed(3));
      x += w + g.gap;
    });
    const mx = start + shift - g.man * 0.2;
    man.style.transform = `translate3d(${flip(mx)}px, 0, 0)`;
    // he is drawn walking to the left
    body.style.transform = `scaleX(${(rtl ? 1 : -1) * facing})`;
    const f = Math.floor((((phase % 1) + 1) % 1) * FRAMES) % FRAMES;
    body.style.backgroundPositionX = `${(f / (FRAMES - 1)) * 100}%`;
    past.style.transform = `scaleX(${Math.max(0, Math.min(1, mx / g.W))})`;
  };

  /** He turns to look at the screen he has reached. */
  const turn = () => {
    if (facing === 1) return;
    const t0 = performance.now();
    const go = (now: number) => {
      const t = Math.min(1, (now - t0) / 420);
      facing = mix(-1, 1, soft(t));
      draw();
      if (t < 1) raf = requestAnimationFrame(go);
    };
    raf = requestAnimationFrame(go);
  };

  const show = () => {
    dots.forEach((d, i) => d.setAttribute('aria-current', i === at ? 'step' : 'false'));
    eps.forEach((ep, i) => {
      ep.classList.toggle('is-on', i === at && !loud);
      if (i === at) return;
      videos[i].pause();
      videos[i].controls = false;
      ep.classList.remove('is-loud', 'is-live');
    });
  };
  const start = () => {
    const v = videos[at];
    if (!v.src) v.src = v.dataset.src!;
    eps[at].classList.toggle('is-loud', loud);
    v.muted = !loud;
    v.loop = !loud;
    v.controls = loud;
    v.play().catch(() => {});
  };

  const walk = (to: number) => {
    if (to < 0 || to > last) return;
    at = to;
    show();
    cancelAnimationFrame(raf);
    const from = p;
    const far = Math.abs(to - from);
    if (calm() || far < 0.001) {
      p = to;
      facing = 1;
      draw();
      start();
      return;
    }
    facing = to > from ? 1 : -1;
    const stride = g.man * 0.62 * (1 + 0.12 * Math.max(0, far - 1));
    const steps = Math.max(1, Math.round((far * (g.small + g.gap)) / stride));
    const from0 = phase;
    const all = steps + ((((REST / FRAMES - from0) % 1) + 1) % 1);
    const time = 1200 + 450 * far;
    const t0 = performance.now();
    const go = (now: number) => {
      const t = Math.min(1, (now - t0) / time);
      const e = soft(t);
      p = mix(from, to, e);
      phase = from0 + all * e;
      draw();
      if (t < 1) raf = requestAnimationFrame(go);
      else {
        phase = REST / FRAMES + 0.001;
        draw();
        start();
        turn();
      }
    };
    raf = requestAnimationFrame(go);
  };

  eps.forEach((ep, i) => {
    $('button', ep)!.addEventListener('click', () => {
      loud = true;
      if (i !== at) return walk(i);
      videos[i].currentTime = 0;
      start();
    });
    videos[i].addEventListener('playing', () => ep.classList.add('is-live'));
    videos[i].addEventListener('ended', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      if (i === at && at < last) walk(at + 1);
    });
  });
  dots.forEach((d, i) => d.addEventListener('click', () => walk(i)));
  names.forEach((n, i) => n.addEventListener('click', () => $<HTMLButtonElement>('button', eps[i])!.click()));

  // on a phone the road also answers to a swipe
  let x0 = 0;
  let y0 = 0;
  box.addEventListener('touchstart', (e) => ([x0, y0] = [e.touches[0].clientX, e.touches[0].clientY]), {
    passive: true,
  });
  box.addEventListener(
    'touchend',
    (e) => {
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(e.changedTouches[0].clientY - y0) * 1.4) return;
      walk(at + (dx < 0 === arabic() ? -1 : 1));
    },
    { passive: true }
  );

  seen(box, 0.45, (on) => {
    if (loud) return;
    if (on && !calm()) start();
    else videos[at].pause();
  });
  box.classList.add('is-ready');
  show();
  measure();
  new ResizeObserver(measure).observe(box.parentElement!);
  onLanguage(draw);
}

function outfit() {
  const box = $<HTMLElement>('.om-split');
  if (!box) return;
  const canvas = $<HTMLCanvasElement>('canvas', box)!;
  const video = $<HTMLVideoElement>('video', box)!;
  const c = canvas.getContext('2d')!;
  const { width: W, height: H } = canvas;
  // the line rests on the middle of the presenter, who stands left of the middle of the picture
  const rest = () => (arabic() ? 0.69 : 0.31);
  let cut = calm() ? rest() : 0.97; // how much of the picture is still "before", from the reading side
  let moved = false;
  let held = false;
  let touched = false;

  // one file holds both versions side by side, so they can never drift apart
  const paint = () => {
    if (video.readyState < 2) return;
    const x = arabic() ? 1 - cut : cut;
    const k = Math.round(x * W);
    const half = video.videoWidth / 2;
    const tall = video.videoHeight;
    const s = half / W;
    const [l, r] = arabic() ? [half, 0] : [0, half];
    if (k > 0) c.drawImage(video, l, 0, k * s, tall, 0, 0, k, H);
    if (k < W) c.drawImage(video, r + k * s, 0, half - k * s, tall, k, 0, W - k, H);
  };
  const place = (v: number) => {
    cut = Math.max(0, Math.min(1, v));
    box.style.setProperty('--x', `${(arabic() ? 1 - cut : cut) * 100}%`);
    box.setAttribute('aria-valuenow', String(Math.round(cut * 100)));
    paint();
  };
  const tick = () => {
    paint();
    if (!video.paused) next();
  };
  const next = () =>
    'requestVideoFrameCallback' in video ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick);

  video.addEventListener('playing', next);
  video.addEventListener('loadeddata', paint);
  seen(box, 0.3, (on) => {
    if (!on) return video.pause();
    video.play().catch(() => {});
    if (moved || calm()) return;
    // the line crosses once by itself, so it is clear that it moves
    moved = true;
    const t0 = performance.now() + 500;
    const go = (now: number) => {
      if (held || touched) return;
      const t = Math.max(0, Math.min(1, (now - t0) / 1900));
      place(mix(0.97, rest(), soft(t)));
      if (t < 1) requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  });

  const to = (e: PointerEvent) => {
    const r = box.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    place(arabic() ? 1 - x : x);
  };
  box.addEventListener('pointerdown', (e) => {
    held = touched = true;
    box.setPointerCapture(e.pointerId);
    to(e);
  });
  box.addEventListener('pointermove', (e) => held && to(e));
  const drop = () => (held = false);
  box.addEventListener('pointerup', drop);
  box.addEventListener('pointercancel', drop);
  box.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    touched = true;
    place(cut + d * (arabic() ? -0.05 : 0.05));
  });
  onLanguage(() => place(cut));
  place(cut);
}

function posts() {
  const box = $<HTMLDialogElement>('.om-look');
  const all = $$<HTMLButtonElement>('.om-post');
  if (!box) return;
  const img = $('img', box) as HTMLImageElement;
  let at = 0;
  const show = (i: number) => {
    at = (i + all.length) % all.length;
    img.src = all[at].dataset.full!;
  };
  const go = (d: number) => show(at + d);
  all.forEach((b, i) =>
    b.addEventListener('click', () => {
      show(i);
      box.showModal();
    })
  );
  box.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button');
    if (b?.dataset.go) go(Number(b.dataset.go));
    else if (e.target !== img) box.close();
  });
  box.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d) go(arabic() ? -d : d);
  });
}
