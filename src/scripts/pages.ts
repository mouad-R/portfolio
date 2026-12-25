// Motion of the works, about and contact pages. Same rule as the home page: the HTML is the finished page,
// and this file only takes things away before it draws them. A pencil drawing is what is not made yet; colour is what is.
import { all, clamp, clips, grain, loaded, sleep, spray } from './paper';
import { pencil, type Points } from './pencil';

const isArabic = () => document.documentElement.classList.contains('lang-ar');

/** Runs once, when the element is well inside the screen. */
function whenSeen(el: Element, run: () => void, margin = '0px 0px -30% 0px') {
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

/* ---------- works: choosing a kind. What leaves goes as grain, what stays walks to its new place, what comes is sprayed on. */
function filter(calm: boolean) {
  const grid = document.querySelector<HTMLElement>('[data-works]');
  const buttons = all('[data-filter]');
  if (!grid || !buttons.length) return;
  const cards = all<HTMLAnchorElement>(':scope > a', grid);
  const pic = (card: HTMLElement) => card.querySelector<HTMLElement>('.pp-pic') as HTMLElement;
  const ease = 'cubic-bezier(0.62, 0.02, 0.16, 1)';
  let busy = false;
  let wanted = '';

  const arrange = (kind: string) => {
    const shown = cards.filter((c) => kind === 'every' || c.dataset.of === kind);
    cards.forEach((c) => {
      c.hidden = !shown.includes(c);
      c.classList.toggle('is-first', c === shown[0]);
    });
    grid.classList.toggle('is-odd', shown.length % 2 === 1);
    grid.classList.toggle('is-one', shown.length === 1);
    return shown;
  };
  const sprayed = async (card: HTMLElement, back: boolean, wait = 0) => {
    const img = pic(card).querySelector('img') as HTMLImageElement;
    await loaded(img);
    const canvas = document.createElement('canvas');
    pic(card).append(canvas);
    card.classList.add('is-grain');
    if (!back) await sleep(wait);
    await spray(canvas, img, back ? 460 : 850, 1, back);
    card.classList.remove('is-grain');
    canvas.remove();
  };
  // What leaves is a copy left lying in the old place, so the others can already move while it blows away.
  const leave = (card: HTMLElement, x: number, y: number) => {
    const copy = card.cloneNode(true) as HTMLElement;
    copy.classList.add('is-leaving');
    copy.inert = true;
    copy.querySelectorAll('video, canvas').forEach((el) => el.remove());
    const box = card.getBoundingClientRect();
    copy.style.cssText += `;left:${box.left - x}px;top:${box.top - y}px;width:${box.width}px;--h:${pic(card).offsetHeight}px`;
    return copy;
  };

  const change = async (kind: string) => {
    if (calm) return void arrange(kind);
    busy = true;
    const before = cards.filter((c) => !c.hidden);
    const stay = before.filter((c) => kind === 'every' || c.dataset.of === kind);
    const origin = grid.getBoundingClientRect();
    const copies = before.filter((c) => !stay.includes(c)).map((c) => leave(c, origin.left, origin.top));
    const from = new Map(stay.map((c) => [c, pic(c).getBoundingClientRect()] as const));
    const shown = arrange(kind);
    grid.append(...copies);
    const timing = { duration: 720, easing: ease, delay: copies.length ? 130 : 0, fill: 'backwards' as const };
    grid.animate([{ height: `${origin.height}px` }, { height: `${grid.offsetHeight}px` }], timing);
    const moves = stay.map((c) => {
      const a = from.get(c) as DOMRect;
      const b = pic(c).getBoundingClientRect();
      c.style.height = `${c.offsetHeight}px`;
      // The whole card walks and changes width; its picture changes height, so the title stays right under it.
      c.animate(
        [
          {
            width: `${a.width}px`,
            translate: `${isArabic() ? a.right - b.right : a.left - b.left}px ${a.top - b.top}px`,
          },
          { width: `${b.width}px`, translate: '0 0' },
        ],
        timing
      );
      const move = pic(c).animate([{ height: `${a.height}px` }, { height: `${b.height}px` }], timing);
      return move.finished.catch(() => {}).then(() => c.style.removeProperty('height'));
    });
    const go = copies.map((c) => sprayed(c, true).then(() => c.remove()));
    const come = shown.filter((c) => !stay.includes(c)).map((c, i) => sprayed(c, false, i * 110));
    await Promise.all([...moves, ...go, ...come]);
    busy = false;
    if (wanted !== kind) change(wanted);
  };

  const choose = (kind: string, quiet = false) => {
    if (kind === wanted) return;
    wanted = kind;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === kind)));
    if (quiet) return void arrange(kind);
    history.replaceState(history.state, '', kind === 'every' ? location.pathname : `#${kind}`);
    if (!busy) change(kind);
  };
  wanted = 'every';
  buttons.forEach((b) => b.addEventListener('click', () => choose(b.dataset.filter as string)));
  // /work#launch opens the page with that kind already chosen
  const asked = location.hash.slice(1);
  if (buttons.some((b) => b.dataset.filter === asked)) choose(asked, true);
}

/* ---------- a drawn frame that takes its colour once, when it is reached */
function colour(calm: boolean) {
  if (calm) return;
  all('[data-colour]').forEach((frame) => {
    const film = frame.querySelector<HTMLImageElement>('.is-film');
    if (!film) return;
    frame.classList.add('is-dry');
    whenSeen(frame, async () => {
      await loaded(film);
      await sleep(700);
      const canvas = document.createElement('canvas');
      frame.append(canvas);
      await spray(canvas, film, 1700, Math.min(2, devicePixelRatio));
      frame.classList.remove('is-dry');
      canvas.remove();
    });
  });
}

/* ---------- about: his photo arrives the way every picture here does */
async function portrait() {
  const box = document.querySelector<HTMLElement>('.pp-portrait.is-dry');
  const img = box?.querySelector('img');
  if (!box || !img) return;
  await loaded(img);
  const canvas = document.createElement('canvas');
  box.append(canvas);
  await spray(canvas, img, 1000, Math.min(2, devicePixelRatio));
  box.classList.remove('is-dry');
  canvas.remove();
}

/* ---------- about: the five stages. A ball comes in along the drawn line and falls from step to step. */
type Spot = { x: number; y: number };
type Leg = { s: number; at: (t: number) => Spot };

function stairs(list: HTMLElement, calm: boolean, alive: () => boolean) {
  const make = (name: string) => {
    const c = document.createElement('canvas');
    c.className = name;
    c.setAttribute('aria-hidden', 'true');
    list.append(c);
    return c;
  };
  // The canvases sit in the list as its last items, so they must not count as steps for a screen reader.
  const [line, arcs] = [make('s-line'), make('s-arcs')];
  const ball = document.createElement('i');
  ball.className = 's-ball';
  ball.setAttribute('aria-hidden', 'true');
  const skin = document.createElement('canvas');
  ball.append(skin);
  list.append(ball);
  list.classList.add('is-drawn');

  const gravity = 1150;
  let r = 20;
  let legs: Leg[] = [];
  let lands = 0;
  let place = (_: Spot) => {};

  const plan = () => {
    const wide = innerWidth >= 1200;
    r = wide ? 20 : 14;
    const rtl = isArabic();
    const box = list.getBoundingClientRect();
    const page = document.documentElement.clientWidth;
    // x is measured from the side the text starts at, from the very edge of the screen
    const edge = rtl ? page - box.right : box.left;
    const treads: { a: number; b: number; y: number }[] = [];
    all(':scope > li', list).forEach((li) => {
      const q = li.getBoundingClientRect();
      const start = edge + (rtl ? box.right - q.right : q.left - box.left);
      treads.push({ a: treads.at(-1)?.b ?? 0, b: start + q.width, y: q.top - box.top });
    });
    const last = treads.length - 1;
    treads[last].b = page;
    for (const c of [line, arcs]) {
      c.style.width = `${page}px`;
      c.style.left = `${-box.left}px`;
    }
    const real = (x: number) => (rtl ? page - x : x);

    // Where it lands: past the middle of a long step, near the edge of a short one.
    const spots = treads.map((t, i) => ({
      x:
        i === last
          ? t.a + (wide ? 96 : 17)
          : wide
            ? Math.max(t.a, edge) + (t.b - Math.max(t.a, edge)) * 0.56
            : t.b - 17,
      y: t.y - r,
    }));
    const hop = (p: Spot, q: Spot, high: number): Leg => {
      const up = Math.sqrt((2 * high) / gravity);
      const s = up + Math.sqrt((2 * (high + q.y - p.y)) / gravity);
      return {
        s,
        at: (t) => ({
          x: p.x + (q.x - p.x) * t,
          y: p.y - gravity * up * (t * s) + (gravity * (t * s) ** 2) / 2,
        }),
      };
    };
    const high = wide ? 34 : 24;
    const first = { x: -r - 4, y: spots[0].y };
    const many = Math.max(1, Math.round((spots[0].x - first.x) / 290));
    legs = Array.from({ length: many }, (_, i) => {
      const at = (k: number) => ({ x: first.x + ((spots[0].x - first.x) * k) / many, y: first.y });
      return hop(at(i), at(i + 1), high + 6);
    });
    spots.slice(0, -1).forEach((p, i) => legs.push(hop(p, spots[i + 1], high)));
    lands = legs.reduce((n, l) => n + l.s, 0);
    // Then it rolls a little and friction stops it.
    const rest = spots[last];
    const far = wide ? 64 : 9;
    legs.push({ s: wide ? 0.95 : 0.5, at: (t) => ({ x: rest.x + far * (1 - (1 - t) ** 2), y: rest.y }) });

    const ink = '#2b2f38';
    const path: Points = [];
    treads.forEach((t, i) => {
      for (let x = i ? t.a : -6; x < t.b; x += 14) path.push([real(x), t.y]);
      path.push([real(i === last ? t.b + 6 : t.b), t.y]);
      if (i < last) for (let y = t.y + 12; y < treads[i + 1].y; y += 12) path.push([real(t.b), y]);
    });
    pencil(line, [
      { points: path, color: ink, width: 1.5, alpha: 1, loose: 1.1 },
      { points: path.map(([x, y]) => [x, y + 3]), color: '#4a93d6', width: 1, alpha: 0.45, loose: 1.8, passes: 2 },
    ]);
    const top = parseFloat(getComputedStyle(arcs).top);
    const ring = (p: Spot): Points =>
      Array.from({ length: 41 }, (_, i) => {
        const a = (i / 40) * 6.2832 - 1.2;
        return [real(p.x) + r * Math.cos(a), p.y - top + r * Math.sin(a)];
      });
    pencil(
      arcs,
      legs.slice(0, -1).flatMap((l) => [
        {
          points: Array.from({ length: 31 }, (_, i): [number, number] => {
            const p = l.at(i / 30);
            return [real(p.x), p.y - top];
          }),
          color: '#4a93d6',
          width: 1.2,
          alpha: 0.9,
          loose: 0.5,
          passes: 2,
        },
        ...[0.22, 0.46, 0.7].map((t) => ({
          points: ring(l.at(t)),
          color: '#4a93d6',
          width: 1,
          alpha: 0.5,
          loose: 0.8,
          passes: 2,
        })),
      ]),
      11
    );
    ball.style.setProperty('--r', `${r}px`);
    place = (p) => {
      ball.style.transform = `translate(${(real(p.x) - box.left).toFixed(2)}px, ${p.y.toFixed(2)}px)`;
      // the drawing of the path appears behind the ball
      const seen = Math.max(0, p.x);
      arcs.style.clipPath = rtl ? `inset(0 0 0 ${page - seen}px)` : `inset(0 ${page - seen}px 0 0)`;
    };
  };

  const image = new Image();
  image.src = '/home/ball.webp';
  let state: 'waiting' | 'running' | 'done' = calm ? 'done' : 'waiting';
  const finish = async () => {
    const end = legs.at(-1) as Leg;
    place(end.at(1));
    await loaded(image);
    grain(skin, image, 2)(1);
    ball.classList.add('is-film');
  };
  const run = async () => {
    state = 'running';
    ball.classList.add('is-on');
    await loaded(image);
    const total = legs.reduce((n, l) => n + l.s, 0);
    let time = 0;
    let before = 0;
    let inked = false;
    const frame = (now: number) => {
      if (!alive() || state !== 'running') return;
      time += before ? Math.min(0.05, (now - before) / 1000) : 0;
      before = now;
      let t = time;
      let i = 0;
      while (i < legs.length - 1 && t > legs[i].s) t -= legs[i++].s;
      place(legs[i].at(clamp(t / legs[i].s)));
      ball.style.setProperty('--f', String(Math.floor(time * 9) % 3));
      if (!inked && time >= lands) {
        inked = true;
        spray(skin, image, 900, 2).then(() => ball.classList.add('is-film'));
      }
      if (time < total) requestAnimationFrame(frame);
      else state = 'done';
    };
    requestAnimationFrame(frame);
  };

  const redraw = () => {
    if (!alive()) return;
    plan();
    if (state === 'waiting') place({ x: -80, y: 0 });
    else {
      state = 'done';
      ball.classList.add('is-on');
      finish();
    }
  };
  redraw();
  if (!calm) whenSeen(list, () => state === 'waiting' && run(), '0px 0px -38% 0px');
  // The drawing follows the layout: a new width or the other language draws it again, already finished.
  let size = `${list.offsetWidth} ${list.offsetHeight} ${isArabic()}`;
  let timer = 0;
  const check = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      const next = `${list.offsetWidth} ${list.offsetHeight} ${isArabic()}`;
      if (next === size) return;
      size = next;
      redraw();
    }, 120);
  };
  new ResizeObserver(check).observe(list);
  const words = new MutationObserver(() => (alive() ? check() : words.disconnect()));
  words.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}

/* ---------- contact: every field that is filled in gives the drawing a quarter of its colour */
async function tell(calm: boolean, alive: () => boolean) {
  const form = document.getElementById('tell-form') as HTMLFormElement | null;
  const frame = document.getElementById('tell-frame');
  const film = frame?.querySelector<HTMLImageElement>('.is-film');
  if (!form || !frame || !film) return;

  const note = document.getElementById('sent');
  const sent = new URLSearchParams(location.search).get('sent') === 'true';
  if (sent && note) {
    note.hidden = false;
    history.replaceState(history.state, '', location.pathname);
    if (!calm) {
      note.classList.add('is-up');
      await sleep(500);
      note.classList.remove('is-up');
    }
    return;
  }

  frame.classList.add('is-dry');
  await loaded(film);
  if (!alive()) return;
  const canvas = document.createElement('canvas');
  frame.append(canvas);
  let show = grain(canvas, film, Math.min(2, devicePixelRatio));
  let [now, goal, moving] = [0, 0, false];

  let last = 0;
  const step = (time: number) => {
    // Eased by the clock, so a slow phone takes the same time as a fast one.
    const gone = last ? Math.min(100, time - last) : 16;
    last = time;
    now += (goal - now) * (1 - Math.exp(-gone / 230));
    if (Math.abs(goal - now) < 0.004) now = goal;
    show(now);
    moving = now !== goal && alive();
    if (moving) requestAnimationFrame(step);
    else last = 0;
  };
  const count = () => {
    const field = (n: string) => form.elements.namedItem(n) as HTMLInputElement;
    const done = [
      field('name').value.trim().length > 1,
      field('email').value.length > 3 && field('email').validity.valid,
      new FormData(form).has('service'),
      field('message').value.trim().length > 9,
    ].filter(Boolean).length;
    // The grain spreads from one corner, so these are the points where a quarter, a half and three quarters are covered.
    goal = [0, 0.31, 0.42, 0.53, 1][done];
    if (calm) show((now = goal));
    else if (!moving) {
      moving = true;
      requestAnimationFrame(step);
    }
  };
  form.addEventListener('input', count);
  count();
  new ResizeObserver(() => {
    if (Math.abs(canvas.width - canvas.clientWidth * Math.min(2, devicePixelRatio)) < 2) return;
    show = grain(canvas, film, Math.min(2, devicePixelRatio));
    show(now);
  }).observe(frame);
}

export function initPages() {
  const page = document.querySelector<HTMLElement>('.pp[data-page]');
  if (!page || page.dataset.ready) return;
  page.dataset.ready = '1';
  const alive = () => page.isConnected;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  clips(calm);
  filter(calm);
  colour(calm);
  portrait();
  // Drawn when the visitor comes near it, so it never holds back the top of the page.
  all('[data-stairs]').forEach((list) => whenSeen(list, () => stairs(list, calm, alive), '0px 0px 500px 0px'));
  tell(calm, alive);
}
