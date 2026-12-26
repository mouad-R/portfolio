// The Qatra page: the film runs silently in its frame until the visitor wants it with sound;
// below, the same take is flown from gate to gate, always forwards, and the drop falls down the list with it.
import { calm } from './bits';

type Stop = { at: number; gate?: { x: number; y: number; w: number } };

export function start(root: HTMLElement) {
  const gone = new AbortController();
  const { signal } = gone;
  const q = <T extends Element = HTMLElement>(s: string, from: ParentNode = root) => from.querySelector<T>(s)!;
  const page = document.documentElement;
  const arabic = () => page.classList.contains('lang-ar');
  const still = calm();
  const watchers: { disconnect(): void }[] = [];
  const seen = (el: Element, fn: (on: boolean) => void, options: IntersectionObserverInit = {}) => {
    const io = new IntersectionObserver((list) => fn(list[list.length - 1].isIntersecting), options);
    io.observe(el);
    watchers.push(io);
  };

  /* ───── the film ───── */
  const screen = q('.qt-screen');
  const loop = q<HTMLVideoElement>('.qt-loop');
  const film = q<HTMLVideoElement>('.qt-film');
  let near = false;
  const idle = () => {
    if (near && !still && !screen.classList.contains('is-film')) loop.play().catch(() => {});
    else loop.pause();
  };
  const words = () => {
    // the words stand in the film in Arabic; whoever reads English gets them below
    for (const t of film.textTracks) t.mode = !arabic() && t.language === 'en' ? 'showing' : 'disabled';
  };
  seen(screen, (on) => {
    near = on;
    idle();
    if (!on && !document.fullscreenElement) film.pause();
  });
  q('.qt-play').addEventListener(
    'click',
    () => {
      film.hidden = false;
      film.controls = true;
      film.currentTime = 0;
      words();
      film.play().catch(() => {});
    },
    { signal }
  );
  film.addEventListener(
    'playing',
    () => {
      screen.classList.add('is-film');
      idle();
    },
    { signal }
  );
  // its last frame is its first: the silent one takes over where it ends
  film.addEventListener(
    'ended',
    () => {
      if (document.fullscreenElement) return;
      loop.currentTime = 0;
      screen.classList.remove('is-film');
      film.hidden = true;
      idle();
    },
    { signal }
  );

  /* ───── the flight ───── */
  const trip = q('.qt-trip');
  const stops: Stop[] = JSON.parse(trip.dataset.stops!);
  const whole = Number(trip.dataset.length);
  const frame = q('.qt-frame');
  const video = q<HTMLVideoElement>('video', frame);
  const first = q<HTMLImageElement>('img', frame);
  const gate = q('.qt-gate');
  const drop = q<SVGElement>('.qt-drop');
  const rows = [...root.querySelectorAll<HTMLElement>('.qt-line li')];
  const buttons = rows.map((r) => q<HTMLButtonElement>('button', r));
  const glow = q<HTMLCanvasElement>('.qt-glow');
  const light = glow.getContext('2d')!;
  /** The flight begins at the counter, a moment before the first stop. */
  const begin = 2.97;
  let goal = 0;
  let speed = 1;
  let flying = false;
  let begun = false;
  let raf = 0;
  let marks: number[] = [];

  const shine = (from: CanvasImageSource) => light.drawImage(from, 0, 0, glow.width, glow.height);
  const left = () => (stops[goal].at - video.currentTime + whole) % whole;

  const measure = () => {
    marks = rows.map((r) => r.offsetTop + 23);
    place(begun ? video.currentTime : begin);
  };
  /** The drop hangs between the two places the film is between; after the glass it goes back up. */
  const place = (t: number) => {
    let i = stops.findIndex((s) => s.at > t) - 1;
    if (i === -2) i = stops.length - 1;
    const from = (i + stops.length) % stops.length;
    const to = (from + 1) % stops.length;
    const span = (stops[to].at - stops[from].at + whole) % whole;
    const u = Math.min(1, ((t - stops[from].at + whole) % whole) / span);
    const e = u * u * (3 - 2 * u);
    drop.style.transform = `translateY(${(marks[from] + (marks[to] - marks[from]) * e).toFixed(1)}px)`;
  };
  const rest = () => {
    flying = false;
    video.pause();
    place(stops[goal].at);
    shine(video);
    // a slow machine flies a little too far: back to the very picture of the stop
    if (Math.abs(video.currentTime - stops[goal].at) > 0.05) video.currentTime = stops[goal].at;
    frame.classList.toggle('is-open', !!stops[goal].gate);
  };
  const tick = () => {
    if (!flying) return;
    const far = left();
    // a passed stop reads as almost a whole round
    if (far < 0.03 || far > whole - 0.6) return rest();
    // it gathers speed and lands softly; a browser takes a moment to slow a film down, so it brakes early
    const rate = Math.round(Math.max(0.5, Math.min(speed, far * 1.7)) * 4) / 4;
    if (video.playbackRate !== rate) video.playbackRate = rate;
    place(video.currentTime);
    shine(video);
    raf = requestAnimationFrame(tick);
  };
  const fly = (to: number) => {
    goal = to % stops.length;
    const { gate: hole } = stops[goal];
    buttons.forEach((b, i) =>
      i === goal ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')
    );
    frame.classList.remove('is-open');
    frame.dataset.go = hole ? 'gate' : goal === stops.length - 1 ? 'round' : 'on';
    // the ring moves to its new place only once it has faded out of the old one
    if (hole)
      setTimeout(
        () => {
          gate.style.setProperty('--x', `${hole.x}%`);
          gate.style.setProperty('--y', `${hole.y}%`);
          gate.style.setProperty('--w', `${hole.w}%`);
        },
        begun ? 320 : 0
      );
    begun = true;
    const jump = () => {
      video.addEventListener('seeked', rest, { once: true, signal });
      video.currentTime = stops[goal].at;
    };
    if (still) return jump();
    const far = left();
    if (far < 0.05 || far > whole - 0.05) return rest();
    speed = Math.max(1, Math.min(8, far / 2.4));
    video.play().then(
      () => {
        flying = true;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(tick);
      },
      // a phone saving its battery plays nothing by itself
      () => !flying && jump()
    );
  };

  video.loop = true;
  frame.dataset.go = 'gate';
  if (first.complete) shine(first);
  else first.addEventListener('load', () => shine(first), { once: true, signal });
  measure();
  const size = new ResizeObserver(measure);
  size.observe(q('.qt-line'));
  watchers.push(size);

  let ready = false;
  const load = () => {
    if (ready) return;
    ready = true;
    video.preload = 'auto';
    video.currentTime = begin;
  };
  seen(trip, (on) => on && load(), { rootMargin: '600px 0px' });
  seen(
    frame,
    (on) => {
      if (on && !begun) fly(0);
      else if (!on && flying) video.pause();
      else if (on && flying) video.play().catch(() => {});
    },
    { threshold: 0.55 }
  );
  buttons.forEach((b, i) => b.addEventListener('click', () => (load(), fly(i)), { signal }));
  gate.addEventListener('click', () => fly(goal + 1), { signal });
  q('.qt-go').addEventListener('click', () => (load(), fly(begun ? goal + 1 : 0)), { signal });

  /* ───── language ───── */
  const named = [...root.querySelectorAll<HTMLElement>('[data-ar-label]')];
  const english = named.map((el) => el.getAttribute('aria-label')!);
  const speak = () => {
    named.forEach((el, i) => el.setAttribute('aria-label', arabic() ? el.dataset.arLabel! : english[i]));
    words();
  };
  speak();
  const lang = new MutationObserver(speak);
  lang.observe(page, { attributes: true, attributeFilter: ['class'] });
  watchers.push(lang);

  return () => {
    gone.abort();
    cancelAnimationFrame(raf);
    flying = false;
    watchers.forEach((w) => w.disconnect());
    [loop, film, video].forEach((v) => v.pause());
  };
}
