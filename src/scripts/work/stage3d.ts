// What the small live scenes of the project pages share: a renderer that only draws when something moved,
// stays asleep off screen, and survives a lost context by handing the page back to its still picture.
import {
  Color,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  WebGLRenderer,
} from 'three';

export type Light = { at: [number, number, number]; size: [number, number]; color: string; power: number };

export interface Stage3D {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  /** Asks for one more frame. */
  wake(): void;
  /** Reads the size of the canvas again; call it once `fit` is in place. */
  measure(): void;
  /** Called before every frame with the seconds since the last one; return true to keep going. */
  tick: (dt: number, now: number) => boolean;
  /** Called when the canvas changes size, in CSS pixels. */
  fit: (w: number, h: number) => void;
  onLost?: () => void;
}

/** Soft boxes in a dark room, for coated paper to reflect. */
export function softRoom(renderer: WebGLRenderer, lights: Light[], floor = '#0b0b0c') {
  const s = new Scene();
  s.background = new Color(floor);
  for (const l of lights) {
    const m = new Mesh(
      new PlaneGeometry(...l.size),
      new MeshBasicMaterial({ color: new Color(l.color).multiplyScalar(l.power), side: 2 })
    );
    m.position.set(...l.at);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const g = new PMREMGenerator(renderer);
  const t = g.fromScene(s, 0.03).texture;
  g.dispose();
  return t;
}

export function createStage3D(canvas: HTMLCanvasElement, fov = 30): Stage3D | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = NeutralToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const camera = new PerspectiveCamera(fov, 1, 0.1, 100);
  let raf = 0;
  let last = 0;
  let seen = false;
  let asked = true;
  const frame = (ms: number) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (ms - last) / 1000) : 1 / 60;
    last = ms;
    asked = false;
    const more = stage.tick(dt, ms / 1000);
    renderer.render(stage.scene, camera);
    if ((more || asked) && seen) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const stage: Stage3D = {
    renderer,
    scene: new Scene(),
    camera,
    tick: () => false,
    fit: () => {},
    measure: () => size(),
    wake() {
      asked = true;
      if (seen) raf ||= requestAnimationFrame(frame);
    },
  };
  const size = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    stage.fit(w, h);
    camera.updateProjectionMatrix();
    stage.wake();
  };
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(
    ([e]) => {
      seen = e.isIntersecting;
      if (seen && asked) stage.wake();
    },
    { rootMargin: '60px' }
  ).observe(canvas);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    stage.onLost?.();
  });
  canvas.addEventListener('webglcontextrestored', () => stage.wake());
  return stage;
}

const loader = new TextureLoader();
export async function picture(src: string, stage: Stage3D, colour = true, tiled = false): Promise<Texture> {
  const t = await loader.loadAsync(src);
  if (tiled) t.wrapS = t.wrapT = RepeatWrapping;
  if (colour) t.colorSpace = SRGBColorSpace;
  t.anisotropy = Math.min(8, stage.renderer.capabilities.getMaxAnisotropy());
  // sent to the card now, not in the middle of a movement
  stage.renderer.initTexture(t);
  return t;
}

export const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (x * (6 * x - 15) + 10);
};
