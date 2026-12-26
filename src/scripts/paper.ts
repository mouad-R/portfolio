// What every light page shares: small helpers, colour that arrives as grain, and silent clips over the pictures.

export const all = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [
  ...root.querySelectorAll<T>(sel),
];
export const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const inOut = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

export const loaded = async (img: HTMLImageElement) => {
  img.loading = 'eager';
  await img.decode().catch(() => {});
  return img;
};

/** Runs once, when the element is well inside the screen. */
export function whenSeen(el: Element, run: () => void, margin = '0px 0px -30% 0px') {
  const io = new IntersectionObserver(
    (es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      run();
    },
    { rootMargin: margin }
  );
  io.observe(el);
}

/* ---------- grain: an image that can be shown in part, as grain spreading from the light at its upper right */
export function grain(canvas: HTMLCanvasElement, img: HTMLImageElement, scale: number) {
  const w = Math.max(1, Math.round(canvas.clientWidth * scale));
  const h = Math.max(1, Math.round(canvas.clientHeight * scale));
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !img.naturalWidth) return () => {};
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const [iw, ih] = [img.naturalWidth * k, img.naturalHeight * k];
  // The same crop as the picture underneath, so the two never shift against each other.
  const [ox, oy] = getComputedStyle(img)
    .objectPosition.split(' ')
    .map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));
  ctx.drawImage(img, (w - iw) * (ox ?? 0.5), (h - ih) * (oy ?? 0.5), iw, ih);
  const px = ctx.getImageData(0, 0, w, h);
  const when = new Uint8Array(w * h);
  const own = new Uint8Array(w * h);
  const [lx, ly] = [w * 0.72, h * 0.24];
  const far = Math.hypot(lx, h - ly);
  for (let i = 0, a = 3; i < own.length; i++, a += 4) own[i] = px.data[a];
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++)
      when[i] = Math.min(255, (Math.hypot(x - lx, y - ly) / far) * 168 + (Math.random() + Math.random()) * 43);
  const alpha = new Uint8ClampedArray(256);
  /** 0 shows nothing, 1 the whole picture. */
  const show = (part: number) => {
    const edge = part * 285;
    for (let v = 0; v < 256; v++) alpha[v] = (edge - v) * 9;
    for (let i = 0, a = 3; i < when.length; i++, a += 4) px.data[a] = Math.min(alpha[when[i]], own[i]);
    ctx.putImageData(px, 0, 0);
  };
  show(0);
  return show;
}

/** Sprays the picture on, or off again with `back`. */
export function spray(canvas: HTMLCanvasElement, img: HTMLImageElement, ms: number, scale: number, back = false) {
  const show = grain(canvas, img, scale);
  if (back) show(1);
  return new Promise<void>((resolve) => {
    let start = 0;
    const frame = (now: number) => {
      start ||= now;
      const t = clamp((now - start) / ms);
      show(back ? 1 - inOut(t) : inOut(t));
      if (t < 1 && canvas.isConnected) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
}

/* ---------- silent clips over the pictures: on hover, or on phones when the picture is mid-screen */
export function clipPlayer(host: HTMLElement) {
  const pic = host.querySelector<HTMLElement>('.pp-pic');
  if (!pic) return { play() {}, stop() {}, set() {} };
  let clips: string[] = JSON.parse(host.dataset.clips || '[]');
  let video: HTMLVideoElement | undefined;
  let index = 0;
  let wanted = false;

  const load = () => {
    if (!video || !clips.length) return;
    video.src = clips[index % clips.length];
    video.loop = clips.length === 1;
    video.play().catch(() => {});
  };
  const play = () => {
    if (!clips.length || wanted) return;
    wanted = true;
    if (!video) {
      video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('aria-hidden', 'true');
      video.addEventListener('playing', () => wanted && video?.classList.add('is-on'));
      video.addEventListener('ended', () => {
        index++;
        load();
      });
      pic.insertBefore(video, pic.querySelector('canvas'));
    }
    if (video.src && !video.ended) video.play().catch(() => {});
    else load();
  };
  const stop = () => {
    wanted = false;
    video?.classList.remove('is-on');
    video?.pause();
  };
  const set = (next: string[]) => {
    stop();
    clips = next;
    index = 0;
    video?.remove();
    video = undefined;
  };
  return { play, stop, set };
}

export function clips(calm: boolean) {
  const players = new Map(all('[data-clips]').map((h) => [h, clipPlayer(h)] as const));
  if (matchMedia('(hover: hover)').matches) {
    players.forEach((p, h) => {
      h.addEventListener('mouseenter', p.play);
      h.addEventListener('focus', p.play);
      h.addEventListener('mouseleave', p.stop);
      h.addEventListener('blur', p.stop);
    });
  } else if (!calm) {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => players.get(e.target as HTMLElement)?.[e.isIntersecting ? 'play' : 'stop']()),
      { rootMargin: '-48% 0px -48% 0px' }
    );
    players.forEach((_, h) => io.observe(h));
  }
  return players;
}
