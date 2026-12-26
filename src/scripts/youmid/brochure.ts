// The brochure of Youmid as a live book: ten pages bound on the left, on a table in the teal of the bird, in the
// same sun as the film above it. The plane of the services spread is a guest that leaves and comes back.
import { Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { type Book, createBook } from '../work/book3d';
import { picture, softRoom, type Stage3D } from '../work/stage3d';
import { createPlane, K } from './plane';

export function createBrochure(
  canvas: HTMLCanvasElement,
  o: { pages: string; film: string; plaster: string; still: boolean; change: (at: number, by: number) => void }
): Promise<Book | null> {
  return createBook(canvas, {
    w: 2,
    h: 2.16 * K,
    thick: 0.0074,
    count: 5,
    bound: 'left',
    tilt: 0.4,
    page: (n) => `${o.pages}/${String(n).padStart(2, '0')}.webp`,
    still: o.still,
    change: o.change,
    room: (st) => outdoors(st, o.plaster),
    // the heading and the strip of spreads keep their own ground above and below
    frame: (w, h) => ({ wide: w < 700 ? 4.24 : 5, high: ((w < 700 ? 2.8 : 2.9) * h) / (h - 150) }),
    guest: (host) => createPlane(host, o),
  });
}

async function outdoors(st: Stage3D, grain: string): Promise<(light: number) => void> {
  const { scene, renderer } = st;
  scene.environment = softRoom(
    renderer,
    [
      { at: [-5, 6, 7], size: [8, 5], color: '#fff1dc', power: 2.2 },
      { at: [6, 3, 6], size: [6, 7], color: '#cfe6ff', power: 1.6 },
      { at: [0, -8, 6], size: [12, 4], color: '#d8ecff', power: 0.9 },
    ],
    '#a3b3c0'
  );
  scene.environmentIntensity = 0.55;
  scene.add(new HemisphereLight('#f0f2ff', '#a3b6b8', 0.72));
  const sun = new DirectionalLight('#fff0dc', 2.5);
  sun.position.set(-5.2, 4.6, 7);
  sun.castShadow = true;
  const low = Math.min(innerWidth, innerHeight) < 600;
  sun.shadow.mapSize.setScalar(low ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -3.6, right: 3.6, top: 3.2, bottom: -3.2, near: 2, far: 18 });
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.012;
  scene.add(sun, sun.target);

  const paint = await picture(grain, st, true, true);
  paint.repeat.set(9, 9);
  const table = new Mesh(
    new PlaneGeometry(60, 60),
    new MeshStandardMaterial({
      map: paint,
      color: new Color().setRGB(0.075, 0.335, 0.325),
      roughness: 0.85,
      envMapIntensity: 0.6,
    })
  );
  table.receiveShadow = true;
  scene.add(table);
  const full = sun.intensity;
  return (light) => (sun.intensity = full * (0.12 + 0.88 * light));
}
