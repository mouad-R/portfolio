// The plane printed on the services spread. It leaves the paper, flies over the other spreads and comes back to
// lie in its own place, where it is a print again. Its shape is the one of the film, built from the printed outline.
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  type Texture,
  Vector2,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { type Guest, type Host, type Leaf, NS, NV } from '../work/book3d';
import { picture, smooth } from '../work/stage3d';

/** one unit of the film in the units of this scene */
export const K = 2 / 1.92;
const PAGE = 2;
/** the height of the printed plane on its spread */
const HOME = 0.077 * K;
const HOVER = 0.6;
const SERVICES = 2;
const ROUTE = 3;
const GLOBE = 4;

// the dashes printed on the spread of Malaysia, in the units of the print file
const PRINTED = [
  [1435, 1047, 1505, 1042, 1580, 1051, 1650, 1076, 1715, 1113, 1760, 1150, 1805, 1200, 1835, 1250, 1843, 1295],
  [1830, 1325, 1805, 1332, 1780, 1326, 1753, 1300, 1738, 1260, 1732, 1215, 1740, 1170, 1758, 1135, 1790, 1107],
  [1835, 1086, 1885, 1080, 1940, 1095, 1990, 1125, 2040, 1175, 2080, 1230, 2125, 1290, 2170, 1340, 2220, 1387],
  [2280, 1433, 2340, 1470, 2412, 1512],
].flat();

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** never a constant speed, never a stop on the way */
const glide = (u: number) => mix(u, smooth(u), 0.6);

/** A line that can be walked at any distance from its start. */
function track(points: Vector2[]) {
  const far = [0];
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + points[i].distanceTo(points[i - 1]));
  const long = far[far.length - 1];
  return (u: number, out: Vector2) => {
    const d = clamp(u) * long;
    let [lo, hi] = [0, far.length - 1];
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (far[m] <= d) lo = m;
      else hi = m;
    }
    return out.lerpVectors(points[lo], points[hi], (d - far[lo]) / Math.max(1e-6, far[hi] - far[lo]));
  };
}

const route = (() => {
  let p: Vector2[] = [];
  for (let i = 0; i < PRINTED.length; i += 2)
    p.push(new Vector2((PRINTED[i] / 1000 - 1.92) * K, (1.08 - PRINTED[i + 1] / 1000) * K));
  for (let n = 0; n < 3; n++)
    p = [p[0], ...p.slice(1).flatMap((q, i) => [p[i].clone().lerp(q, 0.25), p[i].clone().lerp(q, 0.75)]), p.at(-1)!];
  return track(p);
})();

/** From one place and heading to another, as a thing with wings would go. */
function arc(a: Vector2, da: number, b: Vector2, db: number) {
  const reach = Math.max(0.5, a.distanceTo(b) * 0.55);
  const [p, q] = [
    new Vector2(-Math.sin(da), Math.cos(da)).multiplyScalar(reach).add(a),
    new Vector2(-Math.sin(db), Math.cos(db)).multiplyScalar(-reach).add(b),
  ];
  return track(
    Array.from({ length: 41 }, (_, i) => {
      const t = i / 40;
      const m = 1 - t;
      return new Vector2()
        .addScaledVector(a, m * m * m)
        .addScaledVector(p, 3 * m * m * t)
        .addScaledVector(q, 3 * m * t * t)
        .addScaledVector(b, t * t * t);
    })
  );
}

/** Two prints on one page: the spread as it was printed, and the same spread with the plane gone from it. */
function twoPrints(m: MeshStandardMaterial, print: Texture, amount: { value: number }) {
  m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms) => {
    s.uniforms.uPrint = { value: print };
    s.uniforms.uAmount = amount;
    const both = (map: string, uv: string) => `mix( texture2D( ${map}, ${uv} ), texture2D( uPrint, ${uv} ), uAmount )`;
    s.fragmentShader = `uniform sampler2D uPrint;\nuniform float uAmount;\n${s.fragmentShader}`
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec4 sampledDiffuseColor = ${both('map', 'vMapUv')};
          diffuseColor *= sampledDiffuseColor;
        #endif`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#ifdef USE_EMISSIVEMAP
          totalEmissiveRadiance *= ${both('emissiveMap', 'vEmissiveMapUv')}.rgb;
        #endif`
      );
  };
  m.customProgramCacheKey = () => 'two-prints';
  m.needsUpdate = true;
}

async function body(url: string, skin: Texture) {
  const raw = await fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))));
  const [count, top, ...groups] = new Uint32Array(raw, 0, 8);
  const small = new Int16Array(raw, 32, count * 3);
  const shape = Float32Array.from(small, (v) => v / 10000);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(shape.slice(), 3));
  geo.setAttribute('uv', new BufferAttribute(new Uint16Array(raw, 32 + count * 6, count * 2), 2, true));
  geo.setIndex(new BufferAttribute(new Uint16Array(raw, 32 + count * 10), 1));
  let from = 0;
  groups.forEach((n, i) => {
    geo.addGroup(from, n, i);
    from += n;
  });
  geo.computeVertexNormals();
  const paint = (color: string, roughness: number, metalness = 0) =>
    new MeshStandardMaterial({ color, roughness, metalness });
  const mesh = new Mesh(geo, [
    new MeshStandardMaterial({ map: skin, roughness: 0.5, envMapIntensity: 0.9 }),
    paint('#c4cad4', 0.45),
    paint('#d9101f', 0.42),
    paint('#d6dbe3', 0.36),
    paint('#1c1f24', 0.6),
    paint('#dde1e6', 0.24, 0.85),
  ]);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  return { mesh, shape, up: (geo.attributes.normal.array as Float32Array).slice(), top };
}

interface Pose {
  p: Vector3;
  yaw: number;
  size: number;
}
/** Where the plane should be `t` seconds into this part of the flight; nothing once the part is over. */
type Leg = (t: number) => Pose | null;

export async function createPlane({ st, still, leaves }: Host, dir: { film: string; pages: string }): Promise<Guest> {
  const [left, right] = await Promise.all([picture(`${dir.pages}/04p.webp`, st), picture(`${dir.pages}/05p.webp`, st)]);
  const print = { value: 1 };
  twoPrints(leaves[SERVICES - 1].mats[1], left, print);
  twoPrints(leaves[SERVICES].mats[0], right, print);
  // with less motion asked for, the spread stays as it was printed
  if (still) return { leave: () => 0, tick: () => false };

  const skin = await picture(`${dir.film}/plane.webp`, st);
  const { mesh, shape, up, top } = await body(`${dir.film}/plane.bin`, skin);
  const ship = new Group();
  ship.add(mesh);
  ship.visible = false;
  ship.rotation.order = 'ZYX';
  st.scene.add(ship);

  // ---------- the plane as a print: every point of it on the curve of the two open pages
  const flat = new Float32Array(shape.length);
  const row = (l: Leaf, back: boolean) => {
    // the middle line of the sheet, on the side that faces up
    const start = (NS + 1) * ((back ? NV + 1 : 0) + NV / 2);
    return (d: number) => {
      const t = Math.min(NS - 1e-4, (d / PAGE) * NS);
      const i = Math.floor(t);
      const [a, b] = [(start + i) * 3, (start + i + 1) * 3];
      const f = t - i;
      return [Math.abs(mix(l.pos[a], l.pos[b], f)), mix(l.pos[a + 2], l.pos[b + 2], f)];
    };
  };
  const settle = () => {
    const [l, r] = [row(leaves[SERVICES - 1], true), row(leaves[SERVICES], false)];
    for (let i = 0; i < shape.length; i += 3) {
      const x = shape[i] * K;
      const [d, z] = (x < 0 ? l : r)(Math.abs(x));
      // first the upper skin, then the lower one, then fin and engines, which go under
      const over = i / 3 < top / 2 ? 0.006 : i / 3 < top ? 0.003 : -0.04;
      flat[i] = (Math.sign(x) * d) / K;
      flat[i + 1] = shape[i + 1];
      flat[i + 2] = (z + over) / K;
    }
  };
  let pressed = -1;
  const press = (f: number) => {
    if (f === pressed) return;
    pressed = f;
    const { position, normal } = mesh.geometry.attributes;
    const [p, n] = [position.array as Float32Array, normal.array as Float32Array];
    for (let i = 0; i < p.length; i++) {
      p[i] = mix(shape[i], flat[i], f);
      n[i] = mix(up[i], i % 3 === 2 ? 1 : 0, f);
    }
    position.needsUpdate = normal.needsUpdate = true;
  };

  // ---------- the flight
  const pose: Pose = { p: new Vector3(0, HOME, 0), yaw: 0, size: 1 };
  let air = false;
  let down = 1;
  let high = 0;
  let roll = 0;
  let pitch = 0;
  let clock = 0;
  let time = 0;
  let legs: Leg[] = [];
  let landing = false;
  /** lifting off or touching down: that part of the flight rules the shape and the print itself */
  let ruled = false;
  const hand = new Vector2();
  const lean = new Vector2();
  const at2 = new Vector2();
  const ahead = new Vector2();

  const along = (line: (u: number, out: Vector2) => Vector2, u: number): number => {
    line(Math.max(0, u - 0.012), at2);
    line(Math.min(1, u + 0.012), ahead);
    return Math.atan2(ahead.y - at2.y, ahead.x - at2.x) - Math.PI / 2;
  };
  /** One flight to a place, from wherever the plane is when it begins. */
  const fly = (x: number, y: number, z: number, yaw: number, size: number, speed: number): Leg => {
    let line: ReturnType<typeof track> | null = null;
    const a = { z: 0, size: 1, long: 1, short: false, from: new Vector2(), to: new Vector2(x, y) };
    const out: Pose = { p: new Vector3(), yaw: 0, size: 1 };
    return (t) => {
      if (!line) {
        a.from.set(pose.p.x, pose.p.y);
        const far = a.from.distanceTo(a.to);
        line = arc(a.from, pose.yaw, a.to, yaw);
        Object.assign(a, { z: pose.p.z, size: pose.size, long: 0.9 + far / speed, short: far < 0.7 });
      }
      if (t > a.long) return null;
      const u = glide(t / a.long);
      // almost there already: it slides over, it does not go round
      if (a.short) at2.lerpVectors(a.from, a.to, smooth(t / a.long));
      else line(u, at2);
      out.p.set(at2.x, at2.y, mix(a.z, z, smooth(t / a.long)));
      out.size = mix(a.size, size, smooth(t / a.long));
      out.yaw = a.short ? yaw : along(line, u);
      return out;
    };
  };
  const hover: Leg = () => ({
    p: new Vector3(lean.x * 0.05, HOME + 0.05 + lean.y * 0.03, HOVER + 0.03 * Math.sin(clock * 1.1)),
    yaw: 0.02 * Math.sin(clock * 0.7),
    size: 1,
  });
  const first = route(0, new Vector2());
  const aim0 = Math.atan2(route(0.03, new Vector2()).y - first.y, route(0.03, new Vector2()).x - first.x) - Math.PI / 2;
  const small = 0.18;
  /** along the dashes, then round over the map to their beginning, again and again */
  const dashes = (): Leg => {
    const LONG = 6.2;
    const out: Pose = { p: new Vector3(), yaw: 0, size: small };
    return (t) => {
      if (t > LONG) return null;
      const u = mix(t / LONG, smooth(t / LONG), 0.3);
      route(u, at2);
      out.p.set(at2.x, at2.y, 0.19);
      out.yaw = along(route, u);
      return out;
    };
  };
  const lap = (): void => {
    const again: Leg = () => {
      lap();
      return null;
    };
    legs.push(dashes(), fly(first.x, first.y, 0.19, aim0, small, 0.62), again);
  };
  const ring = (a: number) => at2.set((-1.18 + 0.86 * Math.cos(a)) * K, (-0.1 + 0.74 * Math.sin(a)) * K);
  const START = 1.9;
  const around: Leg = (t) => {
    const a = START + t * 0.62;
    const { x, y } = ring(a);
    const yaw = Math.atan2(0.74 * Math.cos(a), -0.86 * Math.sin(a)) - Math.PI / 2;
    return { p: new Vector3(x, y, 0.46 + 0.05 * Math.sin(a)), yaw, size: 0.23 };
  };
  const rise: Leg = (t) => {
    ruled = true;
    // first the print gives way under the plane that lies on it, then the plane lifts
    print.value = 1 - smooth(t / 0.4);
    const u = smooth((t - 0.25) / 1.5);
    down = 1 - smooth((t - 0.25) / 0.85);
    if (t > 1.75) return null;
    return { p: new Vector3(0, HOME + 0.05 * u, HOVER * u), yaw: 0, size: 1 };
  };
  const land = (): Leg => {
    let from: Vector3 | null = null;
    return (t) => {
      ruled = true;
      from ??= pose.p.clone();
      const u = smooth(t / 0.8);
      down = smooth((t - 0.25) / 0.6);
      print.value = smooth((t - 0.72) / 0.22);
      if (t > 0.96) {
        away();
        return null;
      }
      return { p: from.clone().lerp(new Vector3(0, HOME, 0), u), yaw: 0, size: 1 };
    };
  };
  const away = () => {
    air = ship.visible = landing = false;
    print.value = 1;
    legs = [];
  };
  const begin = (list: Leg[]) => {
    legs = list;
    time = 0;
  };
  const enter = () => {
    air = ship.visible = true;
    down = 0;
    high = 1;
    pose.p.set(-5.2, 2.6, 0.7);
    pose.yaw = -2;
    pose.size = 0.5;
  };

  return {
    leave(from, to) {
      if (to === SERVICES) {
        if (!air) return 0;
        landing = false;
        begin([fly(0, HOME + 0.05, HOVER, 0, 1, 2.6), hover]);
        return 0.3;
      }
      if (to === ROUTE || to === GLOBE) {
        const was = air;
        if (!air) enter();
        landing = false;
        if (to === ROUTE) {
          begin([fly(first.x, first.y, 0.19, aim0, small, 1.9)]);
          lap();
        } else {
          const { x, y } = ring(START);
          const yaw = Math.atan2(0.74 * Math.cos(START), -0.86 * Math.sin(START)) - Math.PI / 2;
          begin([fly(x, y, 0.5, yaw, 0.23, 2.1), around]);
        }
        return was ? 0.3 : 0;
      }
      if (!air) return 0;
      if (from === SERVICES && Math.hypot(pose.p.x, pose.p.y - HOME) < 0.4) {
        settle();
        landing = true;
        begin([land()]);
        return 0.98;
      }
      begin([fly(6.4, 4.2, 1.2, -1.0, 0.6, 3.4), () => (away(), null)]);
      return 0.25;
    },
    tick(dt, at, quiet) {
      const k = (s: number) => 1 - Math.exp(-dt / s);
      if (!air) {
        if (!quiet || at !== SERVICES) return false;
        settle();
        air = ship.visible = true;
        pose.p.set(0, HOME, 0);
        pose.yaw = high = roll = pitch = 0;
        pose.size = 1;
        begin([rise, hover]);
      }
      // the spread it left is under other pages now: it can lose its print unseen
      if (print.value && at !== SERVICES && quiet && !landing) print.value = 0;
      clock += dt;
      time += dt;
      lean.lerp(hand, k(0.5));
      ruled = false;
      let to = legs[0]?.(time);
      while (!to && legs.length) {
        legs.shift();
        time = 0;
        to = legs[0]?.(0);
      }
      if (!to || !air) return false;
      if (!ruled) {
        down = down < 0.002 ? 0 : down * (1 - k(0.12));
        if (at === SERVICES) print.value = Math.max(0, print.value - dt / 0.3);
      }
      // while a page is on its way over, it keeps well above it
      high += ((quiet || landing ? 0 : 1) - high) * k(quiet ? 0.42 : 0.2);
      const was = pose.yaw;
      const z = pose.p.z;
      pose.p.copy(to.p);
      pose.size = to.size;
      pose.yaw += near(to.yaw - pose.yaw) * (down > 0.02 ? k(0.08) : k(0.13));
      const turning = clamp((pose.yaw - was) / Math.max(dt, 0.004), -5, 5);
      const calm = 1 - down;
      roll += ((-turning * 0.2 - lean.x * 0.07 * pose.size ** 2) * calm - roll) * k(0.2);
      pitch +=
        ((clamp((pose.p.z - z) / Math.max(dt, 0.004), -1, 1) * 0.12 + lean.y * 0.05 * pose.size ** 2) * calm - pitch) *
        k(0.25);
      ship.position.set(pose.p.x, pose.p.y, pose.p.z + 1.75 * high);
      ship.rotation.set(pitch * calm, roll * calm, pose.yaw * (down > 0.98 ? 0 : 1));
      ship.scale.setScalar(K * pose.size);
      press(down);
      return true;
    },
    over(p) {
      hand.set(p ? clamp(p.x / 2.4, -1, 1) : 0, p ? clamp(p.y / 1.6, -1, 1) : 0);
    },
  };
}
