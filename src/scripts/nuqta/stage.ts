// The film's opening set, live: the same eleven letters, the same stage, and a full stop you can throw.
// Coordinates are the film's own (z is up), so positions and cameras can be copied across as they are.
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Quaternion,
  Raycaster,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SpotLight,
  SRGBColorSpace,
  Vector2,
  Vector3,
  Vector4,
  VSMShadowMap,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import RAPIER from '@dimforge/rapier3d-compat';

const R = 0.27;
const LIP = -5;
const RISER = { y: 3.1, z: 2.32 };
const HOME = new Vector3(0, 0, R);

export interface Stage {
  /** Where the full stop is on screen, in canvas pixels. */
  ball(): { x: number; y: number; r: number };
  /** Hands the ball over to the page, or takes it back. */
  lend(away: boolean): void;
  throwAt(x: number, y: number): void;
  knock(): void;
  reset(): void;
  run(on: boolean): void;
  destroy(): void;
  onChange?: (fallen: boolean) => void;
}

const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

/** Soft boxes for the letters and the ball to reflect: the film's rim strip, its window and a low fill. */
function studio(renderer: WebGLRenderer) {
  const s = new Scene();
  s.background = new Color(0.006, 0.007, 0.009);
  const box = (w: number, h: number, at: [number, number, number], c: [number, number, number], k: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(...c).multiplyScalar(k) }));
    m.position.set(...at);
    m.up.set(0, 0, 1);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  box(24, 3, [-3, 14, 10], [0.8, 0.9, 1], 9);
  box(3, 3, [-4, -7, 7], [1, 0.98, 0.94], 16);
  box(14, 8, [4, -14, 9], [1, 0.97, 0.92], 0.5);
  const g = new PMREMGenerator(renderer);
  const t = g.fromScene(s, 0.02).texture;
  g.dispose();
  return t;
}

export async function createStage(canvas: HTMLCanvasElement, letters: string, still: boolean): Promise<Stage> {
  const [gltf] = await Promise.all([new GLTFLoader().loadAsync(letters), RAPIER.init()]);
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 2 : 1.75));
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;

  const scene = new Scene();
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.3;
  const cam = new PerspectiveCamera(30, 1, 0.5, 200);
  cam.up.set(0, 0, 1);

  // Light: one lamp per word from above the front, exactly where the film has them, plus the ball itself.
  const lamp = (x: number, y: number, z: number, k: number, wide: number) => {
    const l = new SpotLight(0xfffcf8, k, 0, wide, 0.9, 2);
    l.position.set(x + 1.6, y - 6.2, z + 7.6);
    l.target.position.set(x, y, z + 0.8);
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.radius = 5;
    l.shadow.blurSamples = 12;
    l.shadow.bias = -0.0006;
    l.shadow.camera.near = 3;
    l.shadow.camera.far = 18;
    scene.add(l, l.target);
  };
  lamp(-3.4, 0, 0, 520, 0.5);
  lamp(-4.7, 2.6, 2.32, 400, 0.42);
  lamp(2.3, 2.6, 2.32, 480, 0.5);
  const rim = new SpotLight(0xccdfff, 900, 0, 0.7, 1, 2);
  rim.position.set(-3, 17, 10);
  rim.target.position.set(-1, 1, 1.6);
  scene.add(rim, rim.target);

  const paint = new MeshPhysicalMaterial({
    color: new Color(0.8, 0.8, 0.775),
    roughness: 0.38,
    clearcoat: 0.25,
    clearcoatRoughness: 0.2,
  });
  const candy = new MeshPhysicalMaterial({
    color: new Color(0.0, 0.42, 0.035),
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    emissive: new Color(0.0, 0.34, 0.03),
    emissiveIntensity: 0.62,
  });

  const world = new RAPIER.World({ x: 0, y: 0, z: -14 });
  world.timestep = 1 / 120;
  const solid = (hx: number, hy: number, hz: number, x: number, y: number, z: number) =>
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(0.6).setRestitution(0.12)
    );
  solid(60, 30, 2.3, 0, LIP + 30, -2.3);
  solid(60, 20, RISER.z / 2, 0, RISER.y + 20, RISER.z / 2);

  const cast = new Group();
  scene.add(cast);
  type Letter = {
    mesh: Mesh;
    body: RAPIER.RigidBody;
    at: Vector3;
    hung: boolean;
    from: Vector3;
    turn: Quaternion;
    order: number;
  };
  const set: Letter[] = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const at = m.getWorldPosition(new Vector3());
    const mesh = new Mesh(m.geometry as BufferGeometry, paint);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.copy(at);
    const hung = !m.name.startsWith('back');
    const body = world.createRigidBody(
      (hung ? RAPIER.RigidBodyDesc.fixed() : RAPIER.RigidBodyDesc.dynamic().setSleeping(true))
        .setTranslation(at.x, at.y, at.z)
        .setLinearDamping(0.05)
        .setAngularDamping(0.25)
    );
    const p = (mesh.geometry.getAttribute('position').array as Float32Array).map(
      (v, i) => v * (i % 3 === 0 ? 0.93 : 0.985)
    );
    const hull = RAPIER.ColliderDesc.convexHull(p);
    if (hull) world.createCollider(hull.setDensity(0.55).setFriction(0.5).setRestitution(0.08), body);
    cast.add(mesh);
    set.push({ mesh, body, at, hung, from: new Vector3(), turn: new Quaternion(), order: 0 });
  });

  const dot = new Mesh(new SphereGeometry(R, 48, 32), candy);
  dot.castShadow = true;
  scene.add(dot);
  const glow = new PointLight(0x00ff3c, 12, 9, 1.7);
  scene.add(glow);
  const ball = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(HOME.x, HOME.y, still ? HOME.z : 6.4)
      .setLinearDamping(0.12)
      .setAngularDamping(0.7)
      .setCcdEnabled(true)
  );
  world.createCollider(
    RAPIER.ColliderDesc.ball(R)
      .setDensity(9)
      .setFriction(0.7)
      .setRestitution(0.42)
      .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max),
    ball
  );

  // The floor: polished ink. What stands on it is drawn a second time from below and blurred with distance.
  const mirror = new WebGLRenderTarget(512, 512, {
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    type: HalfFloatType,
  });
  const mcam = new PerspectiveCamera();
  mcam.up.set(0, 0, 1);
  const vp = new Matrix4();
  const ink = new ShaderMaterial({
    uniforms: {
      tex: { value: mirror.texture },
      vp: { value: vp },
      px: { value: new Vector2(1 / 512, 1 / 512) },
      bead: { value: new Vector4(0, 0, R, 1) },
      top: { value: 1 },
    },
    vertexShader: `uniform mat4 vp; varying vec4 vM; varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vM = vp * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D tex; uniform vec2 px; uniform vec4 bead; uniform float top; varying vec4 vM; varying vec3 vW;
      float h(vec2 p){ return fract(sin(p.x*127.1+p.y*311.7)*43758.5453); }
      void main(){
        vec2 uv = vM.xy / vM.w * .5 + .5; vec3 c = vec3(0.);
        if (top > .5) {
          float a = h(gl_FragCoord.xy) * 6.2831; float k = 0.;
          for (int i = 0; i < 14; i++) { float t = (float(i) + .5) / 14.; float g = a + float(i) * 2.39996; vec2 o = vec2(cos(g) * .8, sin(g) * 2.6) * sqrt(t) * 13.; float w = 1. - t * .6; c += texture2D(tex, uv + o * px).rgb * w; k += w; }
          c = c / k * .34 * smoothstep(9., -3., vW.y);
          float d = length(vec3(vW.xy - bead.xy, bead.z)); c += vec3(.0, .30, .035) * bead.w * exp(-d * 1.15) * .5;
          c += vec3(.005, .006, .0075) * smoothstep(-6., 4., vW.y) + vec3(.020, .022, .025) * exp(-pow((vW.y + 2.6) / 1.5, 2.)) * smoothstep(-14., -6., vW.x) * smoothstep(12., 3., vW.x);
          float e = smoothstep(.0, .035, vW.y - (${LIP.toFixed(1)})); c += vec3(.05, .056, .062) * (1. - e);
        } else {
          c = vec3(.0016, .0018, .0022) * (1. + 1.6 * smoothstep(-4., 2.3, vW.z)) + vec3(.010, .0118, .0135) * smoothstep(2.27, 2.33, vW.z) * smoothstep(16., 3., vW.y) * step(3., vW.y);
          float d = length(vW - vec3(bead.xy, bead.z)); c += vec3(.0, .15, .018) * bead.w * exp(-d * .9) * .4;
        }
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const wall = new ShaderMaterial({
    uniforms: { ...ink.uniforms, top: { value: 0 } },
    vertexShader: ink.vertexShader,
    fragmentShader: ink.fragmentShader,
  });
  const quad = (pts: number[][], m: ShaderMaterial) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pts.flat(), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const q = new Mesh(g, m);
    scene.add(q);
    return q;
  };
  const W = 90;
  const boards = [
    quad(
      [
        [-W, LIP, 0],
        [W, LIP, 0],
        [W, RISER.y, 0],
        [-W, RISER.y, 0],
      ],
      ink
    ),
    quad(
      [
        [-W, LIP, -30],
        [W, LIP, -30],
        [W, LIP, 0],
        [-W, LIP, 0],
      ],
      wall
    ),
    quad(
      [
        [-W, RISER.y, 0],
        [W, RISER.y, 0],
        [W, RISER.y, RISER.z],
        [-W, RISER.y, RISER.z],
      ],
      wall
    ),
    quad(
      [
        [-W, RISER.y, RISER.z],
        [W, RISER.y, RISER.z],
        [W, 60, RISER.z],
        [-W, 60, RISER.z],
      ],
      wall
    ),
  ];
  // Contact shade under everything that touches the floor.
  const blob = document.createElement('canvas');
  blob.width = blob.height = 64;
  const bx = blob.getContext('2d')!;
  const gr = bx.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,.95)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  bx.fillStyle = gr;
  bx.fillRect(0, 0, 64, 64);
  const shade = new MeshBasicMaterial({
    map: new CanvasTexture(blob),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const under = new Mesh(new PlaneGeometry(R * 2.6, R * 2.6), shade);
  under.position.z = 0.006;
  scene.add(under);

  let w = 1;
  let h = 1;
  let half = 0.3;
  function size() {
    const b = canvas.getBoundingClientRect();
    w = Math.max(1, b.width);
    h = Math.max(1, b.height);
    renderer.setSize(w, h, false);
    // The film's framing: seen from the right of the full stop, wide enough for the sentence, the lip low in the frame.
    const a = w / h;
    const fit = a > 1.2 ? 0.7 : a > 0.8 ? 0.84 : 0.92;
    cam.aspect = a;
    cam.fov = 26;
    half = Math.tan((cam.fov * Math.PI) / 360);
    const dist = Math.max(13.4 / (2 * half * a * fit), 9.6 / (2 * half * (a > 1.2 ? 1 : 1.3)));
    const dir = new Vector3(-0.186, 0.9825, -0.05).normalize();
    const mid = new Vector3(-0.55, 1.3, 1.95);
    cam.position.copy(mid).addScaledVector(dir, -dist);
    cam.lookAt(mid);
    cam.setViewOffset(w, h, 0, h * (a > 1.2 ? 0.085 : 0.07), w, h);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const s = small ? 0.5 : 0.6;
    mirror.setSize(Math.round(w * s), Math.round(h * s));
    ink.uniforms.px.value.set(1 / 512, 1 / 512);
    dirty = true;
  }

  let dirty = true;
  let on = false;
  let raf = 0;
  let away = false;
  let fallen = false;
  let home = still;
  let back = -1;
  let last = 0;
  let acc = 0;
  let clock = 0;
  const wait: { l: Letter; t: number }[] = [];
  const api: Stage = {
    ball() {
      const p = dot.position.clone();
      const d = p.distanceTo(cam.position);
      p.project(cam);
      return { x: (p.x * 0.5 + 0.5) * w, y: (0.5 - p.y * 0.5) * h, r: ((R / d / half) * h) / 2 };
    },
    lend(v) {
      if (v === away) return;
      away = v;
      dot.visible = under.visible = !v;
      if (!v && !fallen && !home) settle();
      dirty = true;
      wake();
    },
    throwAt(x, y) {
      const ray = new Raycaster();
      ray.setFromCamera(new Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), cam);
      const hit = ray.intersectObjects(cast.children, false)[0];
      const to = hit?.point ?? ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -1.6), new Vector3());
      if (to) shoot(to);
    },
    knock() {
      shoot(new Vector3(4.7, 2.2, 3.2));
    },
    reset,
    run(v) {
      on = v;
      last = 0;
      if (v) wake();
    },
    destroy() {
      cancelAnimationFrame(raf);
      watch.disconnect();
      scene.traverse((o) => (o as Mesh).geometry?.dispose());
      mirror.dispose();
      renderer.dispose();
      world.free();
    },
  };

  function settle() {
    ball.setTranslation({ x: HOME.x, y: HOME.y, z: HOME.z }, true);
    ball.setLinvel({ x: 0, y: 0, z: 0 }, true);
    ball.setAngvel({ x: 0, y: 0, z: 0 }, true);
    home = true;
  }
  function drop(l: Letter) {
    if (!l.hung || l.body.isDynamic()) return;
    l.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    const s = Math.sin(l.at.x * 12.9);
    l.body.setLinvel({ x: 0.15 * s, y: -1.5 - 0.4 * Math.abs(s), z: 0 }, true);
    l.body.setAngvel({ x: 0.9, y: 0.7 * s, z: 0.4 * s }, true);
  }
  function shoot(to: Vector3) {
    if (back >= 0) return;
    home = false;
    const p = ball.translation();
    if (p.z < -1 || Math.abs(p.x) > 14) ball.setTranslation({ x: 1.6, y: -3.6, z: 0.6 }, true);
    const a = ball.translation();
    const d = Math.hypot(to.x - a.x, to.y - a.y, to.z - a.z);
    const t = Math.max(0.16, Math.min(0.42, d / 19));
    ball.setLinvel({ x: (to.x - a.x) / t, y: (to.y - a.y) / t, z: (to.z - a.z) / t + 7 * t }, true);
    wake();
  }
  function reset() {
    if (back >= 0) return;
    wait.length = 0;
    back = 0;
    set.forEach((l) => {
      l.from.copy(l.mesh.position);
      l.turn.copy(l.mesh.quaternion);
      l.body.setBodyType(RAPIER.RigidBodyType.Fixed, false);
      l.order = (l.at.x + 7) / 13;
    });
    ball.setTranslation({ x: 40, y: 20, z: 40 }, false);
    ball.setLinvel({ x: 0, y: 0, z: 0 }, false);
    ball.setGravityScale(0, false);
    wake();
  }
  const events = new RAPIER.EventQueue(true);
  const upright = new Quaternion();
  const q = new Quaternion();
  function step(dt: number) {
    clock += dt;
    if (back >= 0) {
      back += dt;
      let done = true;
      for (const l of set) {
        const u = Math.min(1, Math.max(0, (back - l.order * 0.5) / 0.75));
        if (u < 1) done = false;
        const e = ease(u);
        l.mesh.position.lerpVectors(l.from, l.at, e);
        l.mesh.position.z += Math.sin(Math.PI * e) * 0.9;
        l.mesh.quaternion.slerpQuaternions(l.turn, upright, e);
      }
      if (done) {
        back = -1;
        for (const l of set) {
          l.body.setTranslation({ x: l.at.x, y: l.at.y, z: l.at.z }, false);
          l.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, false);
          l.body.setBodyType(l.hung ? RAPIER.RigidBodyType.Fixed : RAPIER.RigidBodyType.Dynamic, false);
          if (!l.hung) l.body.sleep();
        }
        ball.setGravityScale(1, true);
        ball.setTranslation({ x: 0, y: 0, z: 6.4 }, true);
        ball.setLinvel({ x: 0, y: 0, z: 0 }, true);
        fallen = false;
        api.onChange?.(false);
      }
      return true;
    }
    acc = Math.min(acc + dt, 0.1);
    while (acc >= world.timestep) {
      acc -= world.timestep;
      world.step(events);
      // A letter that has been touched lets go of the step, and its neighbours follow it down.
      if (!home) {
        const p = ball.translation();
        for (const l of set) {
          if (!l.hung || l.body.isDynamic() || wait.some((x) => x.l === l)) continue;
          const hw = 1.05 + R;
          if (Math.abs(p.x - l.at.x) < hw && Math.abs(p.y - l.at.y) < 0.55 + R && Math.abs(p.z - l.at.z) < hw) {
            const v = ball.linvel();
            l.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
            l.body.applyImpulse({ x: v.x * 0.12, y: v.y * 0.1, z: v.z * 0.05 }, true);
            for (const n of set)
              if (n !== l && n.hung) wait.push({ l: n, t: clock + 0.09 + Math.abs(n.at.x - l.at.x) * 0.075 });
            if (!fallen) {
              fallen = true;
              api.onChange?.(true);
            }
          }
        }
        if (!fallen && set.some((l) => !l.hung && l.body.isMoving() && Math.abs(l.body.linvel().x) > 0.6)) {
          fallen = true;
          api.onChange?.(true);
        }
      }
      for (let i = wait.length - 1; i >= 0; i--) if (clock >= wait[i].t) drop(wait.splice(i, 1)[0].l);
    }
    let moving = !ball.isSleeping() || wait.length > 0;
    for (const l of set) {
      const p = l.body.translation();
      const r = l.body.rotation();
      l.mesh.position.set(p.x, p.y, p.z);
      l.mesh.quaternion.copy(q.set(r.x, r.y, r.z, r.w));
      if (l.body.isDynamic() && !l.body.isSleeping()) moving = true;
    }
    const p = ball.translation();
    dot.position.set(p.x, p.y, p.z);
    if (!home && !fallen && Math.abs(p.x) < 0.05 && ball.isSleeping()) home = true;
    if (p.z < -9) {
      // Rolled off the stage: it comes back from above, like in the film.
      ball.setTranslation({ x: fallen ? 2.6 : 0, y: fallen ? -3 : 0, z: 6 }, true);
      ball.setLinvel({ x: 0, y: 0, z: 0 }, true);
      ball.setAngvel({ x: 0, y: 0, z: 0 }, true);
    }
    return moving;
  }

  function draw() {
    const b = dot.position;
    const lit = away || back >= 0 ? 0 : 1;
    dot.visible = !away && back < 0;
    glow.position.set(b.x, b.y, b.z);
    glow.intensity = 12 * lit;
    ink.uniforms.bead.value.set(b.x, b.y, b.z, lit);
    const lift = Math.max(0, b.z - R);
    under.visible = dot.visible && b.z > 0 && b.y > LIP && b.y < RISER.y;
    under.position.set(b.x, b.y, 0.006);
    under.scale.setScalar(1 + lift * 0.8);
    shade.opacity = Math.max(0, 0.9 - lift * 0.9);
    // Mirror pass: the same camera under the floor.
    const f = new Vector3();
    cam.getWorldDirection(f);
    mcam.position.set(cam.position.x, cam.position.y, -cam.position.z);
    mcam.lookAt(mcam.position.x + f.x, mcam.position.y + f.y, mcam.position.z - f.z);
    mcam.projectionMatrix.copy(cam.projectionMatrix);
    // A mirrored view also flips the vertical shift of the frame.
    mcam.projectionMatrix.elements[9] *= -1;
    mcam.projectionMatrixInverse.copy(mcam.projectionMatrix).invert();
    mcam.updateMatrixWorld();
    vp.multiplyMatrices(mcam.projectionMatrix, mcam.matrixWorldInverse);
    boards.forEach((x) => (x.visible = false));
    const u = under.visible;
    under.visible = false;
    renderer.shadowMap.autoUpdate = true;
    renderer.setRenderTarget(mirror);
    renderer.clear();
    renderer.render(scene, mcam);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = false;
    boards.forEach((x) => (x.visible = true));
    under.visible = u;
    renderer.render(scene, cam);
  }

  function frame(t: number) {
    raf = 0;
    if (!on) return;
    const dt = last ? Math.min((t - last) / 1000, 0.05) : 1 / 60;
    last = t;
    const moving = step(dt);
    if (moving || dirty) draw();
    dirty = false;
    if (moving) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function wake() {
    if (on && !raf) raf = requestAnimationFrame(frame);
  }
  const watch = new ResizeObserver(() => {
    size();
    wake();
  });
  watch.observe(canvas);
  size();
  return api;
}
