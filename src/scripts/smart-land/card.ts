// The business card on thick cotton paper: three sheets glued into one, the mark pressed into the face.
// The light stands low at the side, so every fibre throws a shadow and the pressing shows as it turns.
import {
  type BufferGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  ShadowMaterial,
  ShapeGeometry,
  type Texture,
} from 'three';
import { createStage3D, picture, softRoom } from '../work/stage3d';

const W = 9;
const H = 5;
const T = 0.2;

function outline(r: number) {
  const [x, y] = [W / 2, H / 2];
  const s = new Shape();
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r);
  s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y);
  s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r);
  s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}

/** Cotton paper: the relief is read from a sheet of fibres, flattened wherever the die came down. */
function cotton(art: Texture, die: Texture, fibre: Texture) {
  const m = new MeshStandardMaterial({ map: art, bumpMap: die, bumpScale: 1, roughness: 0.8, envMapIntensity: 0.55 });
  m.onBeforeCompile = (s) => {
    s.uniforms.fibre = { value: fibre };
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <bumpmap_pars_fragment>',
        `uniform sampler2D bumpMap; uniform float bumpScale; uniform sampler2D fibre;
        float relief(vec2 u){
          float d=texture2D(bumpMap,u).r;
          float f=texture2D(fibre,u*vec2(3.24,1.8)*2.5).r;
          return f*mix(.016,.004,d)-d*.034;
        }
        vec2 dHdxy_fwd(){
          vec2 a=dFdx(vBumpMapUv),b=dFdy(vBumpMapUv);
          float h=relief(vBumpMapUv);
          return vec2(relief(vBumpMapUv+a)-h,relief(vBumpMapUv+b)-h)*bumpScale;
        }
        vec3 perturbNormalArb(vec3 p,vec3 n,vec2 dH,float side){
          vec3 vx=dFdx(p.xyz),vy=dFdy(p.xyz);
          vec3 r1=cross(vy,n),r2=cross(n,vx);
          float det=dot(vx,r1)*side;
          vec3 g=sign(det)*(dH.x*r1+dH.y*r2);
          return normalize(abs(det)*n-g);
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float pressed=texture2D(bumpMap,vBumpMapUv).r;
        float roughnessFactor=mix(.84,.46,pressed);
        diffuseColor.rgb*=mix(.86+.26*texture2D(fibre,vBumpMapUv*vec2(3.24,1.8)*2.5).r,1.,pressed*.7);`
      );
  };
  return m;
}

export async function createCard(canvas: HTMLCanvasElement, o: { art: string; light: string }) {
  const st = createStage3D(canvas, 24);
  if (!st) return null;
  const { scene, camera, renderer } = st;
  const get = (n: string, colour = true) => picture(`${o.art}/${n}.webp`, st, colour);
  const [a, b, da, db, fibre] = await Promise.all([
    get('card-a'),
    get('card-b'),
    get('card-a-die', false),
    get('card-b-die', false),
    picture(`${o.light}/cotton.webp`, st, false, true),
  ]);

  scene.environment = softRoom(
    renderer,
    [
      { at: [-8, 4, 5], size: [3, 9], color: '#fff0dc', power: 5 },
      { at: [8, 5, 6], size: [6, 5], color: '#d4e4ff', power: 2 },
      { at: [0, 9, 2], size: [12, 3], color: '#eef4ff', power: 2.4 },
    ],
    '#7f8b9a'
  );
  scene.environmentIntensity = 0.5;
  scene.add(new HemisphereLight('#eef4ff', '#8f9bab', 0.5));
  // one lamp rakes the paper from the side; the daylight from above only draws the shadow behind the card
  const lamp = new DirectionalLight('#fff0da', 3.9);
  const day = new DirectionalLight('#f4f8ff', 1.15);
  day.position.set(-2.4, 4.6, 14);
  day.castShadow = true;
  day.shadow.mapSize.setScalar(1024);
  day.shadow.radius = 11;
  day.shadow.blurSamples = 20;
  Object.assign(day.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 2, far: 34 });
  scene.add(lamp, day);
  const wall = new Mesh(new PlaneGeometry(80, 60), new ShadowMaterial({ color: '#24344f', opacity: 0.34 }));
  wall.position.z = -4.8;
  wall.receiveShadow = true;
  scene.add(wall);

  const group = new Group();
  const shape = outline(0.05);
  const face = new ShapeGeometry(shape, 6);
  const map = (g: BufferGeometry) => {
    const [p, u] = [g.attributes.position, g.attributes.uv];
    for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
  };
  map(face);
  const front = new Mesh(face, cotton(a, da, fibre));
  front.position.z = T / 2 + 0.001;
  const back = new Mesh(face, cotton(b, db, fibre));
  back.position.z = -T / 2 - 0.001;
  back.rotation.y = Math.PI;
  group.add(front, back);
  // navy, the group's blue in the middle, navy
  const layers: [number, string][] = [
    [0.34, '#16223f'],
    [0.32, '#4aa6d8'],
    [0.34, '#16223f'],
  ];
  let z = -T / 2;
  for (const [part, color] of layers) {
    const g = new ExtrudeGeometry(shape, { depth: T * part, bevelEnabled: false, curveSegments: 6 });
    const m = new Mesh(g, new MeshStandardMaterial({ color, roughness: 0.92, envMapIntensity: 0.6 }));
    m.position.z = z;
    z += T * part;
    group.add(m);
  }
  group.traverse((x) => {
    if (x instanceof Mesh) x.castShadow = true;
  });
  scene.add(group);

  st.fit = (w, h) => {
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const wide = w < 700 ? 10.6 : 17;
    camera.position.set(0, -1.2, Math.max(wide / 2 / (half * (w / h)), 8.6 / 2 / half));
    camera.lookAt(0, -0.35, 0);
  };
  lamp.position.set(-10, 7, 9);
  st.measure();
  return {
    /** Turns the card, in degrees. */
    set(ry: number, rx: number) {
      group.rotation.set((rx * Math.PI) / 180, (ry * Math.PI) / 180, -0.045, 'XYZ');
      st.wake();
    },
    /** Walks the lamp a little with the pointer, -1 to 1. */
    lamp(x: number, y: number) {
      lamp.position.set(-10 + x * 9, 7 + y * 7, 9);
      st.wake();
    },
  };
}
