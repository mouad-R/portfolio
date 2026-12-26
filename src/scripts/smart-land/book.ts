// The company profile of Smart Land: twenty pages bound on the right, on a plaster table, in daylight that falls
// through the group's own mark. The numbers are those of the film above it, so both show the same object.
import { HemisphereLight, Mesh, MeshStandardMaterial, PlaneGeometry, SpotLight } from 'three';
import { type Book, createBook as bind } from '../work/book3d';
import { picture, softRoom, type Stage3D } from '../work/stage3d';

export type { Book };

export function createBook(
  canvas: HTMLCanvasElement,
  o: { pages: string; gobo: string; plaster: string; still: boolean; change: (at: number, by: number) => void }
): Promise<Book | null> {
  return bind(canvas, {
    w: 2,
    h: 2.1,
    thick: 0.0072,
    count: 10,
    bound: 'right',
    page: (n) => `${o.pages}/${String(n).padStart(2, '0')}.webp`,
    still: o.still,
    change: o.change,
    room: (st) => daylight(canvas, st, o),
    // the heading and the strip of spreads keep their own ground above and below
    frame: (w, h) => ({ wide: w < 700 ? 4.24 : 4.9, high: ((w < 700 ? 2.7 : 2.76) * h) / (h - 170) }),
  });
}

async function daylight(
  canvas: HTMLCanvasElement,
  st: Stage3D,
  o: { gobo: string; plaster: string; still: boolean }
): Promise<(light: number) => void> {
  const { scene, renderer } = st;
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
  const full = sun.intensity;
  return (light) => (sun.intensity = full * (0.12 + 0.88 * light));
}
