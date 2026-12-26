// The Milkoss carton as an object: a brick of coated board with rolled edges, a little swollen by what is in it,
// the corners of its tube folded down on the sides. 1 unit = 1 cm.
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  ExtrudeGeometry,
  Vector3,
} from 'three';
import { createStage3D, picture, softRoom } from './stage3d';

const W = 4.8;
const D = 3.8;
const H = 10;
const R = 0.2;
const BROWN = '#35180d';

/** A point on the rounded, slightly swollen carton. `a` is the axis of the face, `s` its side; u and v run -1 to 1. */
function skin(a: number, s: number, u: number, v: number, out: Vector3) {
  const half = [W / 2, H / 2, D / 2];
  const [b, c] = [(a + 1) % 3, (a + 2) % 3];
  const p = [0, 0, 0];
  p[a] = s * half[a];
  p[b] = u * half[b];
  p[c] = v * half[c];
  const q = p.map((x, i) => Math.max(-half[i] + R, Math.min(half[i] - R, x)));
  const d = p.map((x, i) => x - q[i]);
  const l = Math.hypot(...d) || 1;
  const r = q.map((x, i) => x + (d[i] / l) * R);
  // full cartons are never flat: each wall rounds out by a millimetre
  const k = Math.max(0, Math.cos((r[1] / H) * Math.PI)) ** 0.8;
  if (a === 2) r[2] += s * 0.11 * k * Math.max(0, Math.cos((r[0] / W) * Math.PI));
  if (a === 0) r[0] += s * 0.08 * k * Math.max(0, Math.cos((r[2] / D) * Math.PI));
  return out.set(r[0], r[1], r[2]);
}

function wall(a: number, s: number) {
  const n = 26;
  // more points at the edges, where the board bends
  const at = (i: number) => {
    const t = (i / n) * 2 - 1;
    return Math.sin((t * Math.PI) / 2) * 0.72 + t * 0.28;
  };
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const ix: number[] = [];
  const [p, p1, p2, e1, e2] = Array.from({ length: 5 }, () => new Vector3());
  const h = 0.004;
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const [u, v] = [at(i), at(j)];
      skin(a, s, u, v, p);
      const [du, dv] = [u > 0 ? -h : h, v > 0 ? -h : h];
      e1.subVectors(skin(a, s, u + du, v, p1), p).multiplyScalar(Math.sign(du));
      e2.subVectors(skin(a, s, u, v + dv, p2), p).multiplyScalar(Math.sign(dv));
      const m = new Vector3().crossVectors(e1, e2).multiplyScalar(s).normalize();
      pos.push(p.x, p.y, p.z);
      nor.push(m.x, m.y, m.z);
      const y = p.y / H + 0.5;
      if (a === 2) uv.push(s > 0 ? p.x / W + 0.5 : 0.5 - p.x / W, y);
      else if (a === 0) uv.push(s > 0 ? 0.5 - p.z / D : p.z / D + 0.5, y);
      else uv.push(p.x / W + 0.5, p.z / D + 0.5);
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * (n + 1) + i;
      const [b, c, d] = [k + 1, k + n + 2, k + n + 1];
      if (s > 0) ix.push(k, b, c, k, c, d);
      else ix.push(k, c, b, k, d, c);
    }
  const g = new BufferGeometry();
  g.setIndex(ix);
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  return g;
}

/** Broad, shallow dents: board is never optically flat, and the reflections are what gives that away. */
function dents() {
  const n = 128;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d')!;
  x.fillStyle = '#808080';
  x.fillRect(0, 0, n, n);
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const [cx, cy, s] = [r() * n, r() * n, 14 + r() * 26];
    const up = r() > 0.5 ? 255 : 0;
    for (const ox of [-n, 0, n])
      for (const oy of [-n, 0, n]) {
        const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, s);
        g.addColorStop(0, `rgba(${up},${up},${up},.16)`);
        g.addColorStop(1, `rgba(${up},${up},${up},0)`);
        x.fillStyle = g;
        x.fillRect(0, 0, n, n);
      }
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

export async function createPack(canvas: HTMLCanvasElement, dir: string) {
  const st = createStage3D(canvas, 24);
  if (!st) return null;
  const { scene, camera, renderer } = st;
  const names = ['front', 'right', 'back', 'left'] as const;
  const faces = await Promise.all(names.map((n) => picture(`${dir}/face-${n}.webp`, st)));

  scene.environment = softRoom(
    renderer,
    [
      { at: [-9, 5, 8], size: [5, 14], color: '#fff6ea', power: 5.5 },
      { at: [10, 3, 3], size: [2.4, 15], color: '#ffd9a0', power: 6 },
      { at: [0, 13, 2], size: [12, 8], color: '#fff2dc', power: 3 },
      { at: [2, 1, 14], size: [16, 10], color: '#ffe9cc', power: 0.55 },
      { at: [0, -10, 5], size: [14, 6], color: '#8a4a1e', power: 1.2 },
    ],
    '#2a130a'
  );
  scene.environmentIntensity = 0.62;
  scene.add(new HemisphereLight('#fff4e4', '#6a3516', 0.9));
  const key = new DirectionalLight('#fff3e0', 2.5);
  key.position.set(-7, 9, 11);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(1024);
  key.shadow.radius = 4;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 8, bottom: -8, near: 2, far: 32 });
  scene.add(key);

  const bump = dents();
  const board = (o: object) =>
    new MeshPhysicalMaterial({
      roughness: 0.42,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2,
      bumpMap: bump,
      bumpScale: 1.6,
      ...o,
    });
  const pack = new Group();
  const add = (g: BufferGeometry, m: MeshPhysicalMaterial) => {
    const x = new Mesh(g, m);
    x.castShadow = x.receiveShadow = true;
    pack.add(x);
    return x;
  };
  add(wall(2, 1), board({ map: faces[0] }));
  add(wall(0, 1), board({ map: faces[1] }));
  add(wall(2, -1), board({ map: faces[2] }));
  add(wall(0, -1), board({ map: faces[3] }));
  const brown = board({ color: new Color(BROWN) });
  add(wall(1, 1), brown);
  add(wall(1, -1), brown);

  // a folded piece of the same board, its edge rounded over
  const flap = (pts: [number, number][], thick: number, round: number) => {
    const s = new Shape();
    pts.forEach(([x, y], i) => {
      const [a, b] = [pts[(i + pts.length - 1) % pts.length], pts[(i + 1) % pts.length]];
      const to = (q: [number, number]) => {
        const l = Math.hypot(q[0] - x, q[1] - y);
        return [x + ((q[0] - x) / l) * round, y + ((q[1] - y) / l) * round] as const;
      };
      const [p, q] = [to(a), to(b)];
      if (i) s.lineTo(...p);
      else s.moveTo(...p);
      s.quadraticCurveTo(x, y, ...q);
    });
    s.closePath();
    return new ExtrudeGeometry(s, {
      depth: thick,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.025,
      bevelSegments: 3,
      curveSegments: 5,
    });
  };
  // the sealed seam, lying flat on top and turned to the back
  const seam = add(
    flap(
      [
        [-W / 2 + 0.12, -0.36],
        [W / 2 - 0.12, -0.36],
        [W / 2 - 0.12, 0.36],
        [-W / 2 + 0.12, 0.36],
      ],
      0.012,
      0.05
    ),
    brown
  );
  seam.rotation.x = -Math.PI / 2;
  seam.position.set(0, H / 2 + 0.012, -0.24);
  for (const s of [1, -1]) {
    // the ear: a triangle with its point cut off, held to the wall by a spot of glue
    const ear = add(
      flap(
        [
          [-D / 2 + 0.2, 0],
          [D / 2 - 0.2, 0],
          [0.24, -1.6],
          [-0.24, -1.6],
        ],
        0.03,
        0.08
      ),
      brown
    );
    ear.rotation.set(0, (s * Math.PI) / 2, 0);
    ear.position.set(s * (W / 2 + 0.012), H / 2 - 0.13, 0);
    const rib = add(
      flap(
        [
          [-0.16, 0.02],
          [0.2, 0.02],
          [0.2, -1.47],
          [-0.16, -1.47],
        ],
        0.022,
        0.05
      ),
      brown
    );
    rib.rotation.set(0, (s * Math.PI) / 2, 0);
    rib.position.set(s * (W / 2 + 0.085), H / 2 - 0.15, 0);
  }
  scene.add(pack);

  // where it stands: the dark right under it
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 14, 64, 64, 62);
  g.addColorStop(0, 'rgba(20,7,2,.75)');
  g.addColorStop(0.5, 'rgba(20,7,2,.34)');
  g.addColorStop(1, 'rgba(20,7,2,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const under = new Mesh(
    new PlaneGeometry(9.4, 8.2),
    new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false })
  );
  under.rotation.x = -Math.PI / 2;
  under.position.y = -H / 2 + 0.005;
  scene.add(under);

  st.fit = (w, h) => {
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const far = Math.max(13.2 / 2 / half, 9.4 / 2 / (half * (w / h)));
    camera.position.set(0, far * 0.2, far * 0.98);
    camera.lookAt(0, -0.15, 0);
  };
  st.measure();
  return {
    set(turn: number) {
      pack.rotation.y = (turn * Math.PI) / 180;
      st.wake();
    },
  };
}
