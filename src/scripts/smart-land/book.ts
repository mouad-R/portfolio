// The company profile as a book of real sheets. Every sheet is one curve integrated along its own length, so it
// bends and rolls but never stretches. The numbers are those of the film above it, so both show the same object.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Raycaster,
  SpotLight,
  type Texture,
  Vector2,
  Vector3,
} from 'three';
import { createStage3D, picture, smooth, softRoom } from '../work/stage3d';

const W = 2;
const H = 2.1;
const T = 0.0072;
const NS = 52;
const NV = 8;
const COUNT = 10;
const N = NS + 1;

export interface Book {
  /** Opens the book at a spread: 0 is the closed cover, 10 the closed back. */
  go(to: number): void;
  step(by: number): void;
  readonly at: number;
}

interface Leaf {
  geo: BufferGeometry;
  pos: Float32Array;
  nor: Float32Array;
  col: Float32Array;
  mats: MeshStandardMaterial[];
  /** 0 lies on the left, 1 lies on the right */
  p: number;
  v: number;
  /** a lifted corner under the pointer */
  peel: number;
  move: { from: number; to: number; t: number; wait: number; long: number } | null;
}

function sheet(): Leaf {
  const geo = new BufferGeometry();
  const one = N * (NV + 1);
  // front, back, then the cut edge: free side, foot, head
  const rim = (NV + 1) * 2 + N * 4;
  const total = one * 2 + rim;
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const col = new Float32Array(total * 3).fill(1);
  const uv = new Float32Array(total * 2);
  const ix: number[] = [];
  for (let j = 0; j <= NV; j++)
    for (let i = 0; i < N; i++) {
      const k = j * N + i;
      uv.set([1 - i / NS, j / NV], k * 2);
      uv.set([i / NS, j / NV], (one + k) * 2);
    }
  const grid = (off: number, up: boolean) => {
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NS; i++) {
        const [a, b, c, d] = [j * N + i, (j + 1) * N + i, (j + 1) * N + i + 1, j * N + i + 1].map((x) => x + off);
        if (up) ix.push(a, b, c, a, c, d);
        else ix.push(a, c, b, a, d, c);
      }
  };
  grid(0, true);
  const g1 = ix.length;
  grid(one, false);
  const g2 = ix.length;
  let o = one * 2;
  for (let j = 0; j < NV; j++)
    ix.push(o + j * 2, o + j * 2 + 1, o + j * 2 + 2, o + j * 2 + 1, o + j * 2 + 3, o + j * 2 + 2);
  o += (NV + 1) * 2;
  for (const side of [0, 1]) {
    const q = o + side * N * 2;
    for (let i = 0; i < NS; i++) {
      const [a, b, c, d] = [q + i * 2, q + i * 2 + 1, q + i * 2 + 2, q + i * 2 + 3];
      ix.push(a, b, c, b, d, c);
    }
  }
  geo.setIndex(ix);
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('normal', new BufferAttribute(nor, 3));
  geo.setAttribute('color', new BufferAttribute(col, 3));
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
  geo.addGroup(0, g1, 0);
  geo.addGroup(g1, g2 - g1, 1);
  geo.addGroup(g2, ix.length - g2, 2);
  return { geo, pos, nor, col, mats: [], p: 0, v: 0, peel: 0, move: null };
}

/** Lays one sheet out along its curve. `gut` is how steeply it rises out of the spine. */
function bend(leaf: Leaf, z0: number, z1: number, gut: number) {
  const { pos, nor, col, p, v: speed, peel } = leaf;
  const one = N * (NV + 1);
  const ds = W / NS;
  const twist = 0.16 + peel * 1.6;
  const set = (a: Float32Array, k: number, x: number, y: number, z: number) => {
    a[k * 3] = x;
    a[k * 3 + 1] = y;
    a[k * 3 + 2] = z;
  };
  for (let j = 0; j <= NV; j++) {
    const v = j / NV;
    const y = H * (v - 0.5);
    const q = Math.min(1, Math.max(0, p + twist * (0.5 - v) * 4 * p * (1 - p)));
    const base = Math.PI * q;
    // the hand pulls the free edge first; past the top the air holds it back
    const b = 1.15 * Math.sin(2 * Math.PI * q) * (1 - 0.25 * q) - speed * 0.16 * Math.sin(Math.PI * q);
    let x = 0;
    let z = z0 + (z1 - z0) * q;
    for (let i = 0; i < N; i++) {
      const s = i / NS;
      const near = Math.exp((-s * W) / 0.11);
      const g = s * s * (3 - 2 * s);
      const th = base + gut * near * Math.cos(base) + b * (g - 0.25);
      const k = j * N + i;
      const [nx, nz] = [Math.sin(th), Math.cos(th)];
      const zz = Math.max(z, s > 0.2 ? z0 * (1 - q) + z1 * q : z);
      set(pos, k, x + nx * T * 0.5, y, zz + nz * T * 0.5);
      set(pos, one + k, x - nx * T * 0.5, y, zz - nz * T * 0.5);
      set(nor, k, nx, 0, nz);
      set(nor, one + k, -nx, 0, -nz);
      // the fold keeps a little of the light for itself
      const shade = 1 - 0.42 * gut * Math.exp((-s * W) / 0.075);
      set(col, k, shade, shade, shade);
      set(col, one + k, shade, shade, shade);
      x -= Math.cos(th) * ds;
      z += Math.sin(th) * ds;
    }
  }
  let o = one * 2;
  const copy = (to: number, from: number, x: number, y: number, z: number) => {
    set(pos, to, pos[from * 3], pos[from * 3 + 1], pos[from * 3 + 2]);
    set(nor, to, x, y, z);
  };
  for (let j = 0; j <= NV; j++) {
    const k = j * N + NS;
    const [nx, nz] = [nor[k * 3], nor[k * 3 + 2]];
    copy(o + j * 2, k, -nz, 0, nx);
    copy(o + j * 2 + 1, one + k, -nz, 0, nx);
  }
  o += (NV + 1) * 2;
  for (let i = 0; i < N; i++) {
    copy(o + i * 2, one + i, 0, -1, 0);
    copy(o + i * 2 + 1, i, 0, -1, 0);
    copy(o + N * 2 + i * 2, NV * N + i, 0, 1, 0);
    copy(o + N * 2 + i * 2 + 1, one + NV * N + i, 0, 1, 0);
  }
  for (const n of ['position', 'normal', 'color']) leaf.geo.attributes[n].needsUpdate = true;
}

export async function createBook(
  canvas: HTMLCanvasElement,
  o: { pages: string; gobo: string; plaster: string; still: boolean; change: (at: number, by: number) => void }
): Promise<Book | null> {
  const st = createStage3D(canvas, 26);
  if (!st) return null;
  const { scene, camera, renderer } = st;
  camera.up.set(0, 1, 0);
  const name = (n: number) => `${o.pages}/${String(n).padStart(2, '0')}.webp`;

  // ---------- the room: a plaster table, daylight through the group's own mark
  scene.environment = softRoom(
    renderer,
    [
      { at: [-5, 6, 7], size: [8, 5], color: '#fff3e2', power: 2.6 },
      { at: [7, 2, 5], size: [5, 7], color: '#dbe8ff', power: 1.5 },
      { at: [0, -8, 6], size: [12, 4], color: '#e8eefb', power: 0.8 },
    ],
    '#8d99a8'
  );
  scene.environmentIntensity = 0.62;
  scene.add(new HemisphereLight('#f1f5ff', '#a9b4c2', 0.75));
  const [mark, plaster] = await Promise.all([picture(o.gobo, st), picture(o.plaster, st, true, true)]);
  const sun = new SpotLight('#fff3e2', 3.1, 0, 0.58, 0.12, 0);
  sun.position.set(-5.4, 5.2, 8.6);
  sun.target.position.set(0.2, -0.1, 0);
  sun.map = mark;
  sun.castShadow = true;
  const small = Math.min(innerWidth, innerHeight) < 600;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 20;
  scene.add(sun, sun.target);

  plaster.repeat.set(9, 9);
  const table = new Mesh(
    new PlaneGeometry(60, 60),
    new MeshStandardMaterial({ map: plaster, color: '#dbe4ee', roughness: 0.9, envMapIntensity: 0.7 })
  );
  table.receiveShadow = true;
  scene.add(table);

  // ---------- the sheets
  const cut = new MeshStandardMaterial({ color: '#d9d6cf', roughness: 0.9 });
  const leaves = Array.from({ length: COUNT }, () => sheet());
  for (const l of leaves) {
    const face = () =>
      new MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, vertexColors: true, envMapIntensity: 0.9 });
    l.mats = [face(), face()];
    const m = new Mesh(l.geo, [...l.mats, cut]);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
  }
  const dress = (m: MeshStandardMaterial, t: Texture) => {
    m.map = t;
    // a little of the print shows even with the light behind the sheet
    m.emissiveMap = t;
    m.emissive = new Color('#ffffff');
    m.emissiveIntensity = 0.05;
    m.needsUpdate = true;
    st.wake();
  };
  const load = (i: number) =>
    Promise.all([picture(name(i * 2 + 1), st), picture(name(i * 2 + 2), st)]).then(([a, b]) => {
      dress(leaves[i].mats[0], a);
      dress(leaves[i].mats[1], b);
    });
  await Promise.all([load(0), load(1)]);
  void (async () => {
    for (let i = 2; i < COUNT; i++) await load(i).catch(() => {});
  })();

  // ---------- where everything is
  let at = 0;
  let aim = 0;
  let shift = -W / 2;
  let light = o.still ? 1 : 0;
  let reach = 9;
  const eye = new Vector2();
  const look = new Vector2();

  const lay = () => {
    const sum = leaves.reduce((s, l) => s + l.p, 0);
    const right = leaves.filter((l) => l.p > 0.5).length;
    leaves.forEach((l, i) => {
      const zl = (COUNT - 1 - i + 0.5) * T * 1.04;
      const zr = (i + 0.5) * T * 1.04;
      let g = 0.95 * (l.p < 0.5 ? Math.min(1, sum) : Math.min(1, COUNT - sum));
      if (sum > 0 && sum < COUNT) g *= 0.35 + 0.65 * Math.min(1, Math.min(right, COUNT - right) / 2);
      bend(l, zl, zr, g);
    });
  };
  const place = () => {
    const tilt = 0.24 - look.y * 0.035;
    camera.position.set(shift + look.x * 0.16, -Math.sin(tilt) * reach, Math.cos(tilt) * reach);
    camera.lookAt(shift, -0.02, 0);
  };
  st.fit = (w, h) => {
    // the open spread, with air around it for a page on its way over
    const half = Math.tan((camera.fov * Math.PI) / 360);
    // the heading and the strip of spreads keep their own ground above and below
    const wide = w < 700 ? 4.24 : 4.9;
    reach = Math.max(wide / 2 / (half * (w / h)), ((w < 700 ? 2.7 : 2.76) * h) / (h - 170) / 2 / half);
    place();
  };

  const turn = (i: number, to: number, wait = 0) => {
    const l = leaves[i];
    const far = Math.abs(to - l.p);
    if (o.still) {
      l.p = to;
      l.move = null;
    } else l.move = { from: l.p, to, t: 0, wait, long: 0.55 + 0.8 * Math.sqrt(far) };
  };
  const go = (to: number) => {
    const next = Math.min(COUNT, Math.max(0, to));
    if (next === at) return;
    const by = Math.sign(next - at);
    const many = Math.abs(next - at);
    // several sheets go over one after the other, as a thumb lets them
    for (let k = 0; k < many; k++) turn(by > 0 ? at + k : at - 1 - k, by > 0 ? 1 : 0, k * (many > 3 ? 0.09 : 0.13));
    at = next;
    aim = at === 0 ? -W / 2 : at === COUNT ? W / 2 : 0;
    if (o.still) shift = aim;
    o.change(at, by);
    st.wake();
  };

  // ---------- the hand
  const ray = new Raycaster();
  const hit = new Vector3();
  const under = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    eye.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
    ray.setFromCamera(eye, camera);
    const d = ray.ray.direction;
    const k = -ray.ray.origin.z / d.z;
    return hit.copy(ray.ray.origin).addScaledVector(d, k);
  };
  /** which way a press at this place would turn: 1 for the left page, -1 for the right one */
  const side = (p: Vector3) => {
    if (Math.abs(p.y) > H / 2 + 0.06 || Math.abs(p.x) > W + 0.08) return 0;
    if (p.x < 0) return at < COUNT ? 1 : 0;
    return at > 0 ? -1 : 0;
  };
  let hover = 0;
  let held: { i: number; by: number; x0: number; p0: number; far: boolean; goal: number; last: number } | null = null;

  canvas.addEventListener('pointermove', (e) => {
    const p = under(e);
    look.set(eye.x, eye.y);
    if (held) {
      const go = held.by * (p.x - held.x0);
      if (Math.abs(go) > 0.05) held.far = true;
      const span = Math.max(1.5, Math.abs(held.x0) * 1.9);
      const u = Math.min(0.985, Math.max(0.015, go / span + 0.02));
      held.goal = held.by > 0 ? u : 1 - u;
      st.wake();
      return;
    }
    if (e.pointerType === 'mouse') {
      hover = side(p);
      canvas.style.cursor = hover ? 'grab' : '';
      st.wake();
    }
  });
  canvas.addEventListener('pointerleave', () => {
    hover = 0;
    look.set(0, 0);
    st.wake();
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const p = under(e);
    const by = side(p);
    if (!by) return;
    const i = by > 0 ? at : at - 1;
    if (leaves[i].move) return;
    held = { i, by, x0: p.x, p0: leaves[i].p, far: false, goal: leaves[i].p, last: leaves[i].p };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  const drop = (e: PointerEvent, off = false) => {
    if (!held) return;
    const h = held;
    held = null;
    hover = 0;
    canvas.style.cursor = '';
    const l = leaves[h.i];
    const gone = h.by > 0 ? l.p : 1 - l.p;
    const flick = l.v * h.by > 0.9;
    // a plain press turns the page; a drag turns it once it is past the middle, or thrown
    if (!off && (!h.far || gone > 0.42 || flick)) go(at + h.by);
    else turn(h.i, h.by > 0 ? 0 : 1);
    void e;
    st.wake();
  };
  canvas.addEventListener('pointerup', (e) => drop(e));
  canvas.addEventListener('pointercancel', (e) => drop(e, true));

  // ---------- time
  const lamp = sun.intensity;
  const seat = { x: 0, y: 0 };
  let glide = { x: 0, y: 0 };
  st.tick = (dt) => {
    let busy = false;
    const k = (s: number) => 1 - Math.exp(-dt / s);
    if (light < 1) {
      light = Math.min(1, light + dt / 1.5);
      busy = true;
    }
    sun.intensity = lamp * (0.12 + 0.88 * smooth(light));
    leaves.forEach((l, i) => {
      const was = l.p;
      if (held?.i === i) {
        l.p += (held.goal - l.p) * k(0.07);
        if (Math.abs(held.goal - l.p) > 0.0005) busy = true;
      } else if (l.move) {
        const m = l.move;
        busy = true;
        if (m.wait > 0) m.wait -= dt;
        else {
          m.t += dt / m.long;
          l.p = m.from + (m.to - m.from) * smooth(m.t);
          if (m.t >= 1) {
            l.p = m.to;
            l.move = null;
          }
        }
      } else {
        // the corner that would turn lifts a little to meet the pointer
        const mine = !held && ((hover > 0 && i === at) || (hover < 0 && i === at - 1));
        const rest = i < at ? 1 : 0;
        const to = mine && !o.still ? Math.abs(rest - 0.045) : rest;
        l.p += (to - l.p) * k(0.16);
        if (Math.abs(to - l.p) > 0.0004) busy = true;
        else l.p = to;
        l.peel += ((mine ? 1 : 0) - l.peel) * k(0.16);
      }
      if (l.move || held?.i === i) l.peel += (0 - l.peel) * k(0.25);
      l.v += ((l.p - was) / Math.max(dt, 0.001) - l.v) * k(0.06);
      if (Math.abs(l.v) > 0.004) busy = true;
      else l.v = 0;
    });
    shift += (aim - shift) * k(0.42);
    if (Math.abs(aim - shift) > 0.0006) busy = true;
    glide = { x: look.x, y: look.y };
    seat.x += (glide.x - seat.x) * k(0.3);
    seat.y += (glide.y - seat.y) * k(0.3);
    if (Math.abs(glide.x - seat.x) + Math.abs(glide.y - seat.y) > 0.002) busy = true;
    const keep = look.clone();
    if (!o.still) look.set(seat.x, seat.y);
    else look.set(0, 0);
    lay();
    place();
    look.copy(keep);
    return busy;
  };
  // the sun moves on while the page is read
  if (!o.still) {
    const home = sun.position.clone();
    addEventListener(
      'scroll',
      () => {
        const b = canvas.getBoundingClientRect();
        if (b.bottom < 0 || b.top > innerHeight) return;
        const u = (b.top + b.height / 2 - innerHeight / 2) / innerHeight;
        sun.position.x = home.x + u * 1.1;
        st.wake();
      },
      { passive: true }
    );
  }
  st.measure();
  return {
    go,
    step: (by) => go(at + by),
    get at() {
      return at;
    },
  };
}
