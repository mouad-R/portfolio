// The Milkoss page: a tiger with a real transparent edge, a liquid chocolate line, and a pack to turn by hand.
import { calm, oneFilm, watch } from './bits';

const $ = <T extends Element>(s: string, el: ParentNode = document) => el.querySelector<T>(s);

export function initMilkoss() {
  oneFilm();
  const arabic = () => document.documentElement.classList.contains('lang-ar');
  const tiger = $<HTMLButtonElement>('.mk-tiger');
  const label = () => tiger?.setAttribute('aria-label', arabic() ? 'أعد حركة النمر' : 'Play the tiger again');
  label();
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  if (tiger && !calm()) riseTiger(tiger);
  wave();
  leap();
  pack();
}

/** The clip holds colour in its top half and the cut-out in its bottom half; a tiny shader puts them together. */
function painter(canvas: HTMLCanvasElement, video: HTMLVideoElement) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const make = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(
    p,
    make(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}')
  );
  gl.attachShader(
    p,
    make(
      gl.FRAGMENT_SHADER,
      `precision mediump float;varying vec2 v;uniform sampler2D t;
      void main(){
        float y=1.-v.y;
        vec3 c=texture2D(t,vec2(v.x,y*.5)).rgb;
        float m=texture2D(t,vec2(v.x,.5+y*.5)).g;
        m=smoothstep(.04,.96,m);
        gl_FragColor=vec4(c*m,m);
      }`
    )
  );
  gl.linkProgram(p);
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(p, 0, 'a');
  const a = gl.getAttribLocation(p, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  return () => {
    if (video.readyState < 2) return false;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  };
}

function riseTiger(btn: HTMLButtonElement) {
  const lift = $<HTMLElement>('.mk-lift', btn)!;
  const still = $<HTMLImageElement>('img', lift)!;
  const canvas = $<HTMLCanvasElement>('canvas', lift)!;
  document.documentElement.classList.add('js-mk');
  const video = $<HTMLVideoElement>('video', lift)!;
  video.muted = true;
  const paint = painter(canvas, video);

  const move = (from: string, to: string, ms: number, easing: string) =>
    lift.animate([{ transform: `translateY(${from})` }, { transform: `translateY(${to})` }], {
      duration: ms,
      easing,
      fill: 'forwards',
    }).finished;

  let busy = true;
  let raf = 0;
  const loop = () => {
    paint?.();
    raf = video.ended || video.paused ? 0 : requestAnimationFrame(loop);
  };
  // the clip ends where it began, so after a rest he simply starts again
  let seen = true;
  let rest = 0;
  const again = () => {
    clearTimeout(rest);
    rest = window.setTimeout(() => {
      if (busy || !seen || canvas.hidden || !video.ended) return;
      video.play().catch(() => {});
      if (!raf) raf = requestAnimationFrame(loop);
    }, 3600);
  };
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen && video.ended) again();
  }).observe(btn);
  video.addEventListener('ended', () => {
    paint?.();
    again();
  });

  const ready = new Promise<boolean>((ok) => {
    if (!paint) return ok(false);
    if (video.readyState >= 3) return ok(true);
    video.addEventListener('canplay', () => ok(true), { once: true });
    video.addEventListener('error', () => ok(false), { once: true });
    setTimeout(() => ok(video.readyState >= 3), 2500);
  });

  const up = async (live: boolean) => {
    if (live) {
      if (video.currentTime > 0) {
        await new Promise((ok) => {
          video.addEventListener('seeked', ok, { once: true });
          video.currentTime = 0;
        });
      }
      if (paint?.()) {
        canvas.hidden = false;
        still.style.display = 'none';
      } else live = false;
    }
    const rise = move('105%', '0%', 1500, 'cubic-bezier(.18,.72,.2,1)');
    if (live)
      setTimeout(() => {
        video.play().catch(() => {});
        if (!raf) raf = requestAnimationFrame(loop);
      }, 700);
    await rise;
    busy = false;
  };
  Promise.all([ready, still.decode().catch(() => {})]).then(([live]) => up(live));

  btn.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    await move('0%', '105%', 800, 'cubic-bezier(.6,0,.85,.55)');
    up(!!paint && video.readyState >= 2);
  });
}

/** The line of milk: slow swells, pushed up a little where the pointer passes. */
function wave() {
  const svg = $<SVGSVGElement>('.mk-wave');
  if (!svg || calm()) return;
  const [gold, milk] = svg.querySelectorAll('path');
  let px = -400;
  let lift = 0;
  let goal = 0;
  const hero = svg.parentElement!;
  hero.addEventListener('pointermove', (e) => {
    const b = hero.getBoundingClientRect();
    px += (((e.clientX - b.left) / b.width) * 1440 - px) * 0.25;
    goal = 26;
  });
  hero.addEventListener('pointerleave', () => (goal = 0));
  const line = (t: number, off: number) => {
    let d = 'M0 300';
    for (let x = 0; x <= 1440; x += 30) {
      const near = (x - px) / 130;
      const y =
        92 +
        off +
        30 * Math.sin(x * 0.0043 + t * 0.42) +
        13 * Math.sin(x * 0.0091 - t * 0.63 + 1.4) +
        5 * Math.sin(x * 0.021 + t * 0.9) -
        lift * Math.exp(-near * near);
      d += `L${x} ${y.toFixed(1)}`;
    }
    return `${d}V300z`;
  };
  let seen = true;
  const step = (ms: number) => {
    if (!seen) return;
    lift += (goal - lift) * 0.04;
    goal *= 0.985;
    const t = ms / 1000;
    gold.setAttribute('d', line(t - 0.22, -13));
    milk.setAttribute('d', line(t, 0));
    requestAnimationFrame(step);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !seen) requestAnimationFrame(step);
    seen = e.isIntersecting;
  }).observe(svg);
  requestAnimationFrame(step);
}

/** He clears the edge of the chocolate as the page scrolls past it. */
function leap() {
  const box = $<HTMLElement>('.mk-leap');
  const img = box && $<HTMLImageElement>('img', box);
  if (!box || !img || calm()) return;
  let now = -1;
  let raf = 0;
  const read = () => {
    const b = box.getBoundingClientRect();
    return Math.max(0, Math.min(1, (innerHeight - b.top) / (innerHeight + b.height)));
  };
  const step = () => {
    const to = read();
    now = now < 0 ? to : now + (to - now) * 0.12;
    const w = img.offsetWidth;
    const p = Math.max(0, Math.min(1, (now - 0.14) / 0.72));
    const x = -w * 1.05 + p * (innerWidth + w * 1.1);
    const high = 4 * p * (1 - p);
    const y = box.offsetHeight * 0.5 - high * Math.min(170, box.offsetHeight * 0.68) - w * 0.2;
    img.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${(-13 + p * 26).toFixed(2)}deg)`;
    raf = Math.abs(to - now) > 0.0006 ? requestAnimationFrame(step) : 0;
  };
  const go = () => (raf ||= requestAnimationFrame(step));
  addEventListener('scroll', go, { passive: true });
  addEventListener('resize', go);
  step();
}

function pack() {
  const stage = $<HTMLElement>('.mk-stage');
  if (!stage) return;
  const room = $<HTMLElement>('.mk-room', stage)!;
  let live: Awaited<ReturnType<typeof import('./pack3d').createPack>> = null;
  const beans = [...stage.querySelectorAll<HTMLElement>('.mk-bean')];
  const keys = [...document.querySelectorAll<HTMLButtonElement>('.mk-faces button')];
  const REST = -28;
  let turn = calm() ? REST : -208;
  let goal = turn;
  let raf = 0;
  let from = 0;
  let speed = 0.055;

  const draw = () => {
    live?.set(turn);
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const rx = Math.min(W * 0.46, H * 0.55);
    beans.forEach((b, i) => {
      const a = ((turn * 0.72 + i * (360 / beans.length) + 33) * Math.PI) / 180;
      const deep = Math.sin(a);
      const k = 0.78 + deep * 0.24;
      const y = H * (0.3 + (i % 3) * 0.085) + deep * H * 0.045;
      b.style.zIndex = deep > 0 ? '4' : '1';
      b.style.transform = `translate(-50%,-50%) translate(${(Math.cos(a) * rx).toFixed(1)}px,${y.toFixed(1)}px) scale(${k.toFixed(3)}) rotate(${(turn * (i % 2 ? 0.5 : -0.35) + i * 47).toFixed(1)}deg)`;
    });
    const at = (((-turn + 45) % 360) + 360) % 360;
    keys.forEach((k, i) => k.setAttribute('aria-pressed', String(Math.floor(at / 90) === i)));
    stage.setAttribute('aria-valuenow', String(Math.round(((-turn % 360) + 360) % 360)));
  };
  const step = () => {
    turn += (goal - turn) * speed;
    if (Math.abs(goal - turn) < 0.05) turn = goal;
    draw();
    raf = turn === goal ? 0 : requestAnimationFrame(step);
  };
  const go = (to: number, v: number) => {
    goal = to;
    speed = calm() ? 1 : v;
    raf ||= requestAnimationFrame(step);
  };
  draw();
  addEventListener('resize', draw);
  const soon = new IntersectionObserver(
    async ([e]) => {
      if (!e.isIntersecting) return;
      soon.disconnect();
      const { createPack } = await import('./pack3d');
      live = await createPack($<HTMLCanvasElement>('canvas', room)!, room.dataset.dir!).catch(() => null);
      if (!live) return;
      draw();
      room.classList.add('is-live');
    },
    { rootMargin: '700px' }
  );
  soon.observe(stage);

  // first look: it comes round from its Arabic side
  if (!calm()) {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        if (goal === -208) go(REST, 0.034);
      },
      { threshold: 0.45 }
    );
    io.observe(stage);
  }

  let x0: number | null = null;
  let last = 0;
  let fling = 0;
  stage.addEventListener('pointerdown', (e) => {
    x0 = e.clientX;
    last = e.clientX;
    fling = 0;
    from = turn;
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('is-held');
  });
  stage.addEventListener('pointermove', (e) => {
    if (x0 === null) return;
    fling = e.clientX - last;
    last = e.clientX;
    go(from + (e.clientX - x0) * 0.42, 0.24);
  });
  const end = () => {
    if (x0 === null) return;
    x0 = null;
    stage.classList.remove('is-held');
    go(goal + Math.max(-70, Math.min(70, fling * 5)), 0.055);
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: 30, ArrowRight: -30 }[e.key];
    if (!d) return;
    e.preventDefault();
    go(goal + d, 0.07);
  });
  keys.forEach((k) =>
    k.addEventListener('click', () => {
      // the shortest way round, stopping a little off square so the pack keeps its depth
      const to = Number(k.dataset.at) - 14;
      go(to + 360 * Math.round((turn - to) / 360), 0.05);
    })
  );
  watch([stage]);
}
