// Small moving parts shared by the project pages that have their own cut-outs.

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Turns a flat drawing on its own axis and hands over to the next one while it is edge-on. */
export function turnTo(img: HTMLImageElement, src: string, mirrored = false) {
  const to = mirrored ? -1 : 1;
  const from = img.dataset.flip === '1' ? -1 : 1;
  img.dataset.flip = mirrored ? '1' : '';
  const swap = () => {
    img.src = src;
    img.style.transform = `scaleX(${to})`;
  };
  img.getAnimations().forEach((a) => a.cancel());
  if (calm()) return swap();
  const next = new Image();
  next.src = src;
  const out = img.animate([{ transform: `scaleX(${from})` }, { transform: `scaleX(${from * 0.06})` }], {
    duration: 260,
    easing: 'cubic-bezier(.5,0,.9,.5)',
    fill: 'forwards',
  });
  return Promise.all([out.finished, next.decode().catch(() => {})])
    .then(() => {
      swap();
      out.cancel();
      img.animate([{ transform: `scaleX(${to * 0.06})` }, { transform: `scaleX(${to})` }], {
        duration: 560,
        easing: 'cubic-bezier(.12,.7,.2,1)',
      });
    })
    .catch(() => {});
}

/** Adds `is-in` once the element is well on screen; `is-near` follows it in and out so loops can rest. */
export function watch(els: Iterable<Element>, share = 0.3) {
  const io = new IntersectionObserver(
    (list) =>
      list.forEach((e) => {
        e.target.classList.toggle('is-near', e.isIntersecting);
        if (e.intersectionRatio >= share || (e.isIntersecting && e.intersectionRect.height > innerHeight * 0.45))
          e.target.classList.add('is-in');
      }),
    { threshold: [0, share] }
  );
  for (const el of els) io.observe(el);
  return io;
}

/** Drag left and right over an element; `step` gets how many steps the hand has moved since it went down. */
export function drag(el: HTMLElement, px: number, start: () => void, step: (n: number) => void) {
  let x0: number | null = null;
  el.addEventListener('pointerdown', (e) => {
    x0 = e.clientX;
    start();
    el.setPointerCapture(e.pointerId);
    el.classList.add('is-held');
  });
  el.addEventListener('pointermove', (e) => x0 !== null && step(Math.round((e.clientX - x0) / px)));
  const end = () => {
    x0 = null;
    el.classList.remove('is-held');
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

/** One film with sound at a time. */
export function oneFilm() {
  document.addEventListener(
    'play',
    (e) => {
      const now = e.target as HTMLVideoElement;
      if (now.controls)
        document.querySelectorAll<HTMLVideoElement>('video[controls]').forEach((v) => v !== now && v.pause());
    },
    true
  );
}

export type Pt = [number, number];

/** A smooth line through the points, cut into `steps` short pieces between each two. */
export function curve(q: Pt[], steps = 14) {
  const out: Pt[] = [];
  for (let i = 0; i < q.length - 1; i++) {
    const [a, b, c, d] = [q[Math.max(0, i - 1)], q[i], q[i + 1], q[Math.min(q.length - 1, i + 2)]];
    // centripetal knots: close points next to far ones make no loops
    const gap = (m: Pt, n: Pt) => Math.max(1e-3, Math.hypot(n[0] - m[0], n[1] - m[1])) ** 0.5;
    const t1 = i ? gap(a, b) : gap(b, c);
    const t2 = t1 + gap(b, c);
    const t3 = t2 + (i < q.length - 2 ? gap(c, d) : gap(b, c));
    const [A, D] = [
      i ? a : ([2 * b[0] - c[0], 2 * b[1] - c[1]] as Pt),
      i < q.length - 2 ? d : ([2 * c[0] - b[0], 2 * c[1] - b[1]] as Pt),
    ];
    const mix = (m: Pt, n: Pt, u: number, v: number, t: number): Pt => [
      (m[0] * (v - t) + n[0] * (t - u)) / (v - u),
      (m[1] * (v - t) + n[1] * (t - u)) / (v - u),
    ];
    for (let s = 0; s < steps; s++) {
      const t = t1 + ((t2 - t1) * s) / steps;
      const [k, l, m] = [mix(A, b, 0, t1, t), mix(b, c, t1, t2, t), mix(c, D, t2, t3, t)];
      out.push(mix(mix(k, l, 0, t2, t), mix(l, m, t1, t3, t), t1, t2, t));
    }
  }
  out.push(q[q.length - 1]);
  return out;
}
