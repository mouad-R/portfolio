import { say } from '~/components/other-line/content';
import { createLanes } from './lanes';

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
  const ar = () => document.documentElement.lang === 'ar';
  root.classList.add('is-live');

  /* ───── The film ───── */
  const box = q<HTMLElement>('.ol-film');
  const video = q<HTMLVideoElement>('.ol-film video');
  const subtitles = () => {
    // the voice is English: Arabic readers get their own subtitles from the start
    for (const t of video.textTracks) t.mode = ar() && t.language === 'ar' ? 'showing' : 'disabled';
  };
  on(q('[data-play]'), 'click', () => {
    hush();
    box.classList.add('is-on');
    video.controls = true;
    subtitles();
    video.play().catch(() => {});
    video.focus();
  });
  on(video, 'play', () => hush());
  seen(box, (v) => !v && !document.fullscreenElement && video.pause());

  /* ───── Pick a line ───── */
  const place = q<HTMLElement>('.ol-lanes');
  const lanes = all<HTMLButtonElement>('.lane');
  const toOne = q<HTMLButtonElement>('[data-one]');
  const toThree = q<HTMLButtonElement>('[data-three]');
  const label = q<HTMLElement>('[data-label]');
  const count = q<HTMLElement>('[data-count]');
  const dots = q<HTMLElement>('[data-dots]');
  const tip = q<HTMLElement>('[data-tip]');
  const tries: boolean[] = [];
  const write = (el: HTMLElement, t: { en: string; ar: string }) => {
    el.dataset.en = t.en;
    el.dataset.ar = t.ar;
    el.textContent = ar() ? t.ar : t.en;
  };
  const times = (n: number) =>
    n === 0 ? 'ولا مرة' : n === 1 ? 'مرة واحدة' : n === 2 ? 'مرتين' : n < 11 ? `${n} مرات` : `${n} مرة`;
  const score = () => {
    const won = tries.filter(Boolean).length;
    write(label, say.label);
    write(count, { en: `${won} of ${tries.length}`, ar: `${times(won)} من ${tries.length}` });
    if (tries.length === 3) write(tip, say.odds);
    const dot = document.createElement('i');
    dot.classList.toggle('y', tries[tries.length - 1]);
    dots.append(dot);
    if (dots.children.length > 12) dots.firstElementChild!.remove();
  };
  const scene = createLanes(q<HTMLCanvasElement>('.ol-lanes canvas'), still, {
    ready: () => place.classList.add('is-ready'),
    result(chosen, fastest) {
      tries.push(chosen === fastest);
      score();
    },
    busy(v) {
      place.classList.toggle('is-busy', v);
      for (const b of [...lanes, toOne, toThree]) b.setAttribute('aria-disabled', String(v));
    },
  });
  lanes.forEach((b, i) => on(b, 'click', () => scene.pick(i)));
  const change = (one: boolean, from: HTMLElement, to: HTMLElement) => {
    const before = scene.mode();
    scene.one(one);
    if (scene.mode() === before && one) return;
    if (from.getAttribute('aria-disabled') === 'true' || still) {
      for (const el of all<HTMLElement>('[data-when]'))
        el.classList.toggle('is-off', (el.dataset.when === 'one') !== one);
      lanes.forEach((b) => (b.hidden = one));
      to.focus({ preventScroll: true });
    }
  };
  on(toOne, 'click', () => toOne.getAttribute('aria-disabled') !== 'true' && change(true, toOne, toThree));
  on(toThree, 'click', () => toThree.getAttribute('aria-disabled') !== 'true' && change(false, toThree, toOne));
  seen(place, (v) => scene.run(v), '80px 0px');
  off.push(() => scene.destroy());

  /* ───── The two tunes: each note lights up as it is played ───── */
  const parts = all<HTMLElement>('.part').map((el) => ({
    el,
    button: el.querySelector<HTMLButtonElement>('button')!,
    notes: [...el.querySelectorAll<SVGRectElement>('[data-t]')].map((n) => ({ n, t: Number(n.dataset.t) })),
    sound: null as HTMLAudioElement | null,
    raf: 0,
  }));
  type Part = (typeof parts)[number];
  const rest = (p: Part) => {
    cancelAnimationFrame(p.raf);
    p.sound?.pause();
    p.el.classList.remove('is-playing');
    p.button.setAttribute('aria-pressed', 'false');
    for (const { n } of p.notes) n.classList.remove('is-on');
  };
  function hush() {
    parts.forEach(rest);
  }
  for (const p of parts)
    on(p.button, 'click', () => {
      const playing = p.el.classList.contains('is-playing');
      hush();
      if (playing) return;
      video.pause();
      if (!p.sound) {
        p.sound = new Audio(p.el.dataset.tune);
        p.sound.addEventListener('ended', () => rest(p));
      }
      const a = p.sound;
      a.currentTime = 0;
      p.el.classList.add('is-playing');
      p.button.setAttribute('aria-pressed', 'true');
      const light = () => {
        for (const { n, t } of p.notes) n.classList.toggle('is-on', a.currentTime >= t - 0.02);
        p.raf = requestAnimationFrame(light);
      };
      a.play()
        .then(() => (p.raf = requestAnimationFrame(light)))
        .catch(() => rest(p));
    });
  seen(q('.ol-sound'), (v) => !v && hush());
  off.push(hush);

  /* ───── The exits ───── */
  const exits = q<HTMLElement>('.exits');
  const io = new IntersectionObserver(
    (e) => {
      if (!e.some((x) => x.isIntersecting)) return;
      exits.classList.add('is-in');
      io.disconnect();
    },
    { threshold: 0.35 }
  );
  io.observe(exits);
  off.push(() => io.disconnect());

  return () => off.forEach((f) => f());
}
