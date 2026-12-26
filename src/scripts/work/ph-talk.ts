// The PH Talk page: the lights of the studio, the episode as its editor sees it, the lamp over the covers, the phone cuts.
import { calm, oneFilm, watch } from './bits';

const $ = <T extends Element>(s: string, el: ParentNode = document) => el.querySelector<T>(s);
const $$ = <T extends Element>(s: string, el: ParentNode = document) => [...el.querySelectorAll<T>(s)];
const arabic = () => document.documentElement.classList.contains('lang-ar');
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const soft = (t: number) => t * t * (3 - 2 * t);

/** Everything the page has to let go of when the visitor leaves it. */
let left: AbortController;
const until = (fn: () => void) => left.signal.addEventListener('abort', fn, { once: true });
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export function start(root: HTMLElement) {
  left = new AbortController();
  const mine = left;
  oneFilm();
  labels(root);
  stage(root);
  room(root);
  wall(root);
  shorts(root);
  return () => mine.abort();
}

/** The names that only a screen reader hears follow the language too. */
function labels(root: HTMLElement) {
  const els = $$<HTMLElement>('[data-ar-label]', root);
  const en = els.map((el) => el.getAttribute('aria-label') ?? '');
  const set = () => els.forEach((el, i) => el.setAttribute('aria-label', arabic() ? el.dataset.arLabel! : en[i]));
  set();
  const mo = new MutationObserver(set);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  until(() => mo.disconnect());
}

/** Tells when an element comes on screen and when it leaves. */
function seen(el: Element, share: number, fn: (on: boolean) => void) {
  const io = new IntersectionObserver((list) => fn(list[list.length - 1].isIntersecting), { threshold: share });
  io.observe(el);
  until(() => io.disconnect());
}

/* ---------- the studio */

// Each light owns a part of the picture; the three parts always add up to the whole, so with every light on
// the picture is exactly the one that was filmed.
const shader = `precision mediump float;
varying vec2 p; uniform sampler2D pic; uniform vec3 on; uniform vec4 fit;
float reach(vec2 q, vec2 c, vec2 r) { vec2 d = (q - c) / r; return exp(-dot(d, d)); }
void main() {
  vec2 q = p * fit.xy + fit.zw;
  vec3 w = vec3(reach(q, vec2(.13, .66), vec2(.25, .5)), reach(q, vec2(.51, .24), vec2(.25, .55)), reach(q, vec2(.88, .66), vec2(.25, .5)));
  w /= w.x + w.y + w.z;
  float l = dot(w, on);
  vec3 warm = pow(vec3(l), vec3(.86, 1., 1.18));
  gl_FragColor = vec4(texture2D(pic, q).rgb * mix(vec3(.05, .055, .075), vec3(1.), warm), 1.);
}`;

function stage(root: HTMLElement) {
  const box = $<HTMLElement>('.ph-stage', root)!;
  const img = $<HTMLImageElement>('img', box)!;
  const canvas = $<HTMLCanvasElement>('canvas', box)!;
  const film = $<HTMLVideoElement>('.ph-film', box)!;
  const play = $<HTMLButtonElement>('.ph-play', root)!;
  const keys = $$<HTMLButtonElement>('.ph-lights button', root);
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });

  const goal = [1, 1, 1];
  const now = [1, 1, 1];
  let picture: HTMLImageElement | HTMLVideoElement = img;
  let running = false;
  let near = false;
  let touched = false;
  let last = 0;

  const live = document.createElement('video');
  Object.assign(live, { muted: true, loop: true, playsInline: true, preload: 'auto' });
  until(() => {
    live.pause();
    live.removeAttribute('src');
    film.pause();
  });

  const press = (i: number, on: boolean) => {
    goal[i] = on ? 1 : 0;
    keys[i].setAttribute('aria-pressed', String(on));
    wake();
  };

  let draw = () => {};
  if (gl) {
    const make = (type: number, text: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(
      prog,
      make(
        gl.VERTEX_SHADER,
        'attribute vec2 a; varying vec2 p; void main() { p = vec2(a.x, 1. - a.y); gl_Position = vec4(a * 2. - 1., 0., 1.); }'
      )
    );
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, shader));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const on = gl.getUniformLocation(prog, 'on');
    const fit = gl.getUniformLocation(prog, 'fit');
    let held: unknown = null;
    draw = () => {
      const moving = picture === live;
      if (moving ? live.readyState >= 2 : held !== img) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
        held = picture;
      }
      const { width: W, height: H } = canvas;
      const wide = W / H / (16 / 9);
      const [x, y] = wide > 1 ? [1, 1 / wide] : [wide, 1];
      gl.uniform4f(fit, x, y, (1 - x) / 2, (1 - y) * 0.12);
      gl.uniform3f(on, now[0], now[1], now[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const size = new ResizeObserver(() => {
      const k = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(Math.min(1920, box.clientWidth * k));
      canvas.height = Math.round((canvas.width * box.clientHeight) / box.clientWidth);
      gl.viewport(0, 0, canvas.width, canvas.height);
      wake();
    });
    size.observe(box);
    until(() => size.disconnect());
  }

  const frame = (time: number) => {
    if (left.signal.aborted && !box.isConnected) return;
    const dt = Math.min(50, time - (last || time));
    last = time;
    let busy = picture === live && !live.paused;
    now.forEach((v, i) => {
      // a lamp warms up slower than it dies
      const k = 1 - Math.exp(-dt / (goal[i] > v ? 190 : 75));
      now[i] = Math.abs(goal[i] - v) < 0.002 ? goal[i] : v + (goal[i] - v) * k;
      if (now[i] !== goal[i]) busy = true;
    });
    draw();
    running = busy && near;
    if (running) requestAnimationFrame(frame);
    else last = 0;
  };
  function wake() {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  }

  /** The seats fill, or empty, only while the studio is dark. */
  const swap = () => {
    if (!live.src) return;
    if (picture === img) {
      picture = live;
      live.play().catch(() => (picture = img));
    } else {
      live.pause();
      picture = img;
    }
  };

  let alone = 0;
  keys.forEach((b, i) =>
    b.addEventListener('click', () => {
      touched = true;
      press(i, goal[i] === 0);
      clearTimeout(alone);
      if (goal.every((g) => g === 0)) alone = window.setTimeout(swap, 420);
    })
  );

  /** On the first visit the lights come up on empty seats, go out, and come up again on the talk. */
  const open = async () => {
    const order = [0, 2, 1];
    await wait(350);
    for (const i of order) {
      if (touched) return;
      press(i, true);
      await wait(430);
    }
    await wait(1300);
    if (touched || live.readyState < 2) return;
    for (const i of order) {
      press(i, false);
      await wait(90);
    }
    await wait(480);
    if (touched) return;
    swap();
    for (const i of order) {
      press(i, true);
      await wait(260);
    }
  };

  const ready = () => {
    if (!gl) return;
    if (!calm()) {
      now.fill(0);
      keys.forEach((_, i) => press(i, false));
    }
    draw();
    box.classList.add('is-lit');
    if (calm()) return;
    live.src = box.dataset.live!;
    open();
  };
  if (img.complete && img.naturalWidth) ready();
  else img.addEventListener('load', ready, { once: true });

  seen(box, 0.05, (on) => {
    near = on;
    if (picture === live && film.hidden) {
      if (on) live.play().catch(() => {});
      else live.pause();
    }
    if (on) wake();
  });

  const shut = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    film.hidden = true;
    film.controls = false;
    box.classList.remove('is-film');
    if (picture === live) live.play().catch(() => {});
    keys.forEach((_, i) => press(i, true));
  };
  play.addEventListener('click', async () => {
    touched = true;
    // the sound starts in the dark, the picture follows it
    film.play().catch(() => {});
    if (!film.hidden) return;
    for (const i of [0, 2, 1]) {
      press(i, false);
      await wait(calm() ? 0 : 90);
    }
    box.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
    await wait(calm() ? 0 : 380);
    live.pause();
    film.hidden = false;
    film.controls = true;
    box.classList.add('is-film');
    film.focus({ preventScroll: true });
  });
  film.addEventListener('ended', shut);
}

/* ---------- the edit */

const colours: Record<string, string> = { guest: '#e8763d', wide: '#ece7de', host: '#5fae74' };
const lanes = ['guest', 'wide', 'host'];

function room(root: HTMLElement) {
  const box = $<HTMLElement>('.ph-room', root)!;
  const video = $<HTMLVideoElement>('.ph-cut', box)!;
  const map = $<HTMLElement>('.ph-map', box)!;
  const canvas = $<HTMLCanvasElement>('canvas', map)!;
  const c = canvas.getContext('2d')!;
  const sound = $<HTMLButtonElement>('.ph-sound', box)!;
  const clock = $<HTMLElement>('.ph-time', box)!;
  const cut = JSON.parse(box.dataset.cut!) as [number, string | null][];
  const length = Number(box.dataset.length);
  const voice = box.dataset.voice!.match(/../g)!.map((v) => Number(v) / 99);
  const cams = new Map(
    $$<HTMLElement>('[data-cam]', box).map((el) => [
      el.dataset.cam!,
      { el, c: $<HTMLCanvasElement>('canvas', el)!.getContext('2d')! },
    ])
  );
  // the preview stays where the angles change quickly, right after the opening title
  const [from, to] = [20.4, 60];
  let at = from;
  let loud = false;
  let chosen = false;
  let near = false;

  const angle = (t: number) => {
    let cam: string | null = null;
    for (const [s, id] of cut) if (t + 0.02 >= s) cam = id;
    return cam;
  };

  let W = 0;
  let H = 0;
  const paint = () => {
    const k = Math.min(devicePixelRatio || 1, 2);
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, W, H);
    const row = H / 3;
    const x = (t: number) => (t / length) * W;
    cut.forEach(([s, id], i) => {
      if (!id) return;
      const end = cut[i + 1]?.[0] ?? length;
      const y = lanes.indexOf(id) * row;
      const here = at >= s && at < end;
      c.fillStyle = colours[id];
      c.globalAlpha = here ? 0.26 : 0.09;
      c.fillRect(x(s) + 0.75, y + 4, Math.max(1.5, x(end) - x(s) - 1.5), row - 8);
    });
    const step = W / voice.length < 2.4 ? 3 : W / voice.length;
    for (let px = step / 2; px < W; px += step) {
      const t = (px / W) * length;
      const id = angle(t);
      const loudness = voice[Math.min(voice.length - 1, Math.floor((px / W) * voice.length))];
      const y = (id ? lanes.indexOf(id) + 0.5 : 1.5) * row;
      const h = Math.max(2, loudness * (row - 18));
      c.fillStyle = id ? colours[id] : '#8b8780';
      c.globalAlpha = t <= at ? 1 : 0.42;
      c.fillRect(px - step * 0.3, y - h / 2, step * 0.6, h);
    }
    c.globalAlpha = 1;
    c.fillStyle = '#fff';
    c.fillRect(clamp(x(at) - 1, 0, W - 2), 0, 2, H);
  };
  const size = new ResizeObserver(() => {
    const k = Math.min(devicePixelRatio || 1, 2);
    W = map.clientWidth;
    H = map.clientHeight;
    canvas.width = W * k;
    canvas.height = H * k;
    paint();
  });
  size.observe(map);
  until(() => {
    size.disconnect();
    video.pause();
  });

  let lit: string | null = '';
  const show = (t: number, picture: boolean) => {
    at = t;
    const cam = angle(t) ?? 'wide';
    if (picture) cams.get(cam)!.c.drawImage(video, 0, 0, 768, 432);
    if (cam !== lit) {
      lit = cam;
      cams.forEach((v, id) => v.el.classList.toggle('is-live', id === cam));
    }
    const s = Math.floor(t);
    const text = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (clock.textContent !== text) {
      clock.textContent = text;
      map.setAttribute('aria-valuenow', String(s));
      map.setAttribute('aria-valuetext', text);
    }
    paint();
  };

  const each = (_: number, meta?: { mediaTime: number }) => {
    if (video.readyState >= 2) show(meta?.mediaTime ?? video.currentTime, true);
    if (!loud && !chosen && video.currentTime > to) video.currentTime = from;
    if (!video.paused) next();
  };
  const next = () =>
    'requestVideoFrameCallback' in video
      ? video.requestVideoFrameCallback(each)
      : requestAnimationFrame((n) => each(n));
  video.addEventListener('playing', next);
  video.addEventListener('seeked', () => show(video.currentTime, true));
  video.addEventListener('ended', () => {
    chosen = false;
    voiceOn(false);
    video.currentTime = from;
    if (near && !calm()) video.play().catch(() => {});
  });

  const go = (t: number) => {
    at = clamp(t, 0, length - 0.5);
    video.currentTime = at;
    show(at, false);
  };
  let begun = false;
  const begin = () => {
    if (begun) return;
    begun = true;
    video.preload = 'auto';
    video.currentTime = at;
  };
  const voiceOn = (on: boolean) => {
    loud = on;
    video.muted = !on;
    sound.setAttribute('aria-pressed', String(on));
    box.classList.toggle('is-loud', on);
  };
  sound.addEventListener('click', () => {
    begin();
    voiceOn(!loud);
    if (loud) $$<HTMLVideoElement>('.ph video[controls]').forEach((v) => v.pause());
    video.play().catch(() => {});
  });
  // a film with controls takes the floor
  document.addEventListener(
    'play',
    (e) => {
      if (e.target !== video && !(e.target as HTMLVideoElement).muted) voiceOn(false);
    },
    { capture: true, signal: left.signal }
  );

  seen(box, 0.3, (on) => {
    near = on;
    if (on && !calm()) {
      begin();
      video.play().catch(() => {});
    } else if (!on && !loud) video.pause();
  });

  let held = false;
  const place = (e: PointerEvent) => {
    const r = map.getBoundingClientRect();
    go(((e.clientX - r.left) / r.width) * length);
  };
  map.addEventListener('pointerdown', (e) => {
    begin();
    held = chosen = true;
    map.setPointerCapture(e.pointerId);
    place(e);
  });
  map.addEventListener('pointermove', (e) => held && place(e));
  const drop = () => {
    if (held && video.paused) video.play().catch(() => {});
    held = false;
  };
  map.addEventListener('pointerup', drop);
  map.addEventListener('pointercancel', drop);
  map.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 30, PageDown: -30 }[e.key];
    if (!d) return;
    e.preventDefault();
    begin();
    chosen = true;
    go(at + d);
  });
  show(from, false);
}

/* ---------- the covers under one lamp */

function wall(root: HTMLElement) {
  const box = $<HTMLElement>('.ph-wall', root)!;
  const cards = $$<HTMLButtonElement>('button', box);
  const look = $<HTMLDialogElement>('.ph-look', root)!;
  const pics = cards.map((b) => $<HTMLElement>('.ph-pic', b)!);
  let rects: { x: number; y: number; w: number; h: number }[] = [];
  const lamp = { x: 0, y: 0 };
  const goal = { x: 0, y: 0 };
  let reach = 1;
  let hand = false;
  let near = false;
  let running = false;
  let before = 0;
  let turn = 1;
  let rest = 0;

  const measure = () => {
    const o = box.getBoundingClientRect();
    rects = pics.map((p) => {
      const r = p.getBoundingClientRect();
      return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
    });
    reach = Math.max(230, rects[1].h * 1.12);
    box.style.setProperty('--r', `${reach}px`);
  };
  const middle = (i: number) => ({ x: rects[i].x + rects[i].w / 2, y: rects[i].y + rects[i].h * 0.45 });
  const paint = () =>
    rects.forEach((r, i) => {
      const [x, y] = [lamp.x - r.x, lamp.y - r.y];
      const far = Math.hypot(x - clamp(x, 0, r.w), y - clamp(y, 0, r.h));
      pics[i].style.setProperty('--lx', `${x.toFixed(1)}px`);
      pics[i].style.setProperty('--ly', `${y.toFixed(1)}px`);
      cards[i].style.setProperty('--lit', soft(clamp(1 - far / (reach * 0.45))).toFixed(3));
    });
  const frame = (time: number) => {
    const dt = before ? Math.min(50, time - before) : 16;
    before = time;
    if (!hand && time > rest) {
      // left alone, the lamp walks to the next face that is on screen
      const o = box.getBoundingClientRect();
      for (let n = 0; n < cards.length; n++) {
        turn = (turn + 1) % cards.length;
        const y = o.top + middle(turn).y;
        if (y > innerHeight * 0.18 && y < innerHeight * 0.82) break;
      }
      Object.assign(goal, middle(turn));
      rest = time + 2300;
    }
    const k = 1 - Math.exp(-dt / (hand ? 110 : 420));
    lamp.x += (goal.x - lamp.x) * k;
    lamp.y += (goal.y - lamp.y) * k;
    paint();
    running = near;
    if (running) requestAnimationFrame(frame);
    else before = 0;
  };

  const size = new ResizeObserver(() => {
    measure();
    if (!hand) Object.assign(goal, middle(turn));
    if (!running) Object.assign(lamp, goal);
    paint();
  });
  size.observe(box);
  until(() => size.disconnect());

  if (calm()) box.classList.add('is-day');
  else
    seen(box, 0.05, (on) => {
      near = on;
      if (on && !running) {
        running = true;
        requestAnimationFrame(frame);
      }
    });
  box.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    hand = true;
    const o = box.getBoundingClientRect();
    goal.x = e.clientX - o.left;
    goal.y = e.clientY - o.top;
  });
  box.addEventListener('pointerleave', () => {
    hand = false;
    rest = performance.now() + 900;
  });
  cards.forEach((b, i) =>
    b.addEventListener('focus', () => {
      if (!b.matches(':focus-visible')) return;
      Object.assign(goal, middle(i));
      rest = performance.now() + 4000;
    })
  );

  const img = $('img', look) as HTMLImageElement;
  let at = 0;
  const show = (i: number) => {
    at = (i + cards.length) % cards.length;
    img.src = cards[at].dataset.full!;
    img.alt = $('.ph-name', cards[at])!.textContent!.trim();
  };
  cards.forEach((b, i) =>
    b.addEventListener('click', () => {
      show(i);
      look.showModal();
    })
  );
  look.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button');
    if (b?.dataset.go) show(at + Number(b.dataset.go));
    else if (e.target !== img) look.close();
  });
  look.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d) show(at + (arabic() ? -d : d));
  });
}

/* ---------- the phone cuts */

function shorts(root: HTMLElement) {
  const all = $$<HTMLElement>('.ph-short', root);
  const io = watch(all, 0.45);
  until(() => io.disconnect());
  // whoever arrives from below, or jumps to the end, finds the two halves already joined
  const past = new IntersectionObserver((list) =>
    list.forEach((e) => e.boundingClientRect.top < 0 && e.target.classList.add('is-in'))
  );
  all.forEach((el) => past.observe(el));
  until(() => past.disconnect());
  all.forEach((el) => {
    const video = $<HTMLVideoElement>('video', el)!;
    const button = $<HTMLButtonElement>('button', el)!;
    button.addEventListener('click', () => {
      video.hidden = false;
      video.controls = true;
      button.hidden = true;
      video.play().catch(() => {});
      video.focus({ preventScroll: true });
    });
    video.addEventListener('ended', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      video.hidden = true;
      video.controls = false;
      button.hidden = false;
    });
  });
}
