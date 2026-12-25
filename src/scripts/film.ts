// The small film in the first screen, drawn live: the same sprayed colour as scripts/home/art.js, but the light moves.
// Without WebGL2 the still picture under the canvas stays, so nothing here is required for the page to work.

type Point = [number, number];
export type Stage = {
  /** Size of the frame in the drawing's own units, and how many pixels one unit gets. */
  size: Point;
  scale: number;
  sun: { x: number; from: number; to: number; r: number };
  /** Ridges from the farthest to the one the ball rolls on. */
  far: Point[];
  mid: Point[];
  near: Point[];
};
export type Ball = { x: number; y: number; r: number; turn: number; sx: number; sy: number };

/** A smooth line through the points, read at x (Catmull-Rom, as in the drawing script). */
export function ridge(points: Point[]) {
  return (x: number) => {
    const i = Math.min(points.length - 2, Math.max(0, points.findIndex((p) => p[0] > x) - 1));
    const [b, c] = [points[i], points[i + 1]];
    const [a, d] = [points[i - 1] ?? b, points[i + 2] ?? c];
    const at = (j: number, t: number) =>
      0.5 *
      (2 * b[j] +
        (c[j] - a[j]) * t +
        (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
        (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    let [lo, hi] = [0, 1];
    for (let n = 0; n < 16; n++) {
      const mid = (lo + hi) / 2;
      if (at(0, mid) < x) lo = mid;
      else hi = mid;
    }
    return at(1, lo);
  };
}

const vertex = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const fragment = `#version 300 es
precision highp float; precision highp int;
uniform vec2 size; uniform float S; uniform float up; uniform float clock;
uniform vec3 sun; uniform vec2 sun0; uniform vec4 ball; uniform vec2 squash;
uniform sampler2D ridges;
out vec4 o;

uvec2 pcg(uvec2 v){ v = v*1664525u + 1013904223u; v.x += v.y*1664525u; v.y += v.x*1664525u; v ^= v>>16u; v.x += v.y*1664525u; v.y += v.x*1664525u; return v ^ (v>>16u); }
// two random numbers make the soft grain of the spray
float grain(vec2 cell, float layer){ uvec2 h = pcg(uvec2(ivec2(floor(cell)) + ivec2(4096 + int(layer)*977, 4096))); return (float(h.x) + float(h.y)) / 4294967295. - 1.; }
float sm(float t){ return t*t*(3. - 2.*t); }
vec3 paint(vec3 li, vec3 ba, vec3 da, float t, float G, float n){
  float v = clamp(t + n*G*(.35 + .65*min(1., max(0., t)*1.4)), 0., 1.);
  return v < .5 ? mix(li, ba, sm(v*2.)) : mix(ba, da, sm(v*2. - 1.));
}
vec3 c(int h){ return vec3(float((h>>16)&255), float((h>>8)&255), float(h&255)) / 255.; }
float line(float x, int row){ float u = clamp(x*2., 0., size.x*2. - 1.); int i = int(u); int m = int(size.x)*2 - 1;
  return mix(texelFetch(ridges, ivec2(i, row), 0).r, texelFetch(ridges, ivec2(min(i + 1, m), row), 0).r, fract(u)); }
float below(vec2 q, int row){ float y = line(q.x, row); float m = (line(q.x + 1., row) - line(q.x - 1., row))*.5; return clamp((q.y - y)/sqrt(1. + m*m)*S + .5, 0., 1.); }
float soft(vec2 x){ vec2 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f);
  vec2 a = vec2(pcg(uvec2(ivec2(i) + 512)))/4294967295., b = vec2(pcg(uvec2(ivec2(i) + ivec2(513, 512))))/4294967295.;
  vec2 d = vec2(pcg(uvec2(ivec2(i) + ivec2(512, 513))))/4294967295., e = vec2(pcg(uvec2(ivec2(i) + 513)))/4294967295.;
  return mix(mix(a.x, b.x, f.x), mix(d.x, e.x, f.x), f.y); }

void main(){
  vec2 px = vec2(gl_FragCoord.x, size.y*S - gl_FragCoord.y), q = px/S;
  float k = size.x/760.;                       // the phone's frame is the same picture, smaller
  vec2 rise = sun.xy - sun0;                   // how far the sun has come
  float sway = sin(clock*.21)*up;              // far things drift, the ground the ball rolls on stays

  // sky, lit from the sun; thin haze passes in front of it
  vec2 far = vec2(sway*7.*k, 0.);
  float d = length(q - sun.xy - vec2(0., 12.*k))/(620.*k*(1. + .16*up));
  vec2 h = q/k;
  float haze = soft(vec2(h.x/210. - clock*.045, h.y/19.)) * .6 + soft(vec2(h.x/96. - clock*.07 + 7., h.y/11. + 3.)) * .4;
  haze = smoothstep(.52, .86, haze) * smoothstep(20., 110., h.y) * smoothstep(300., 190., h.y);
  float t = d - haze*.17*up*(.35 + .65*smoothstep(.75, .2, d));
  vec3 col = paint(mix(c(0xffb067), c(0xffc476), up), mix(c(0xcf553f), c(0xe0643e), up), mix(c(0x4b1537), c(0x5a1c45), up), t, .5, grain(px - far*S, 0.));

  // sun
  vec2 w = q - sun.xy;
  float disc = clamp((sun.z - length(w))*S + .5, 0., 1.);
  float sunT = length(w - vec2(40., -48.)*k)/(215.*k*(1. + .22*up));
  vec3 sunC = paint(mix(c(0xfff0cf), c(0xfff7e2), up), mix(c(0xffa24e), c(0xffb257), up), mix(c(0xd23d34), c(0xe85a38), up), sunT, .42, grain(px - floor(sun.xy*S), 1.));
  col = mix(col, mix(sunC, col, haze*.32*up*step(0., w.y + sun.z)), disc);

  // ridges, each lit from where the sun stands
  vec2 a = q - far, b = q - far*.45;
  col = mix(col, paint(mix(c(0xb8443f), c(0xd4614a), up), mix(c(0x74253b), c(0x8c3143), up), mix(c(0x33102b), c(0x441733), up),
    length(q - vec2(640., 160.)*k - rise*vec2(1., .35))/(560.*k*(1. + .1*up)), .6, grain(px - far*S, 2.)), below(a, 0));
  col = mix(col, paint(mix(c(0x8f2f42), c(0xa93d48), up), mix(c(0x4b1833), c(0x5f2039), up), mix(c(0x1e0c22), c(0x2a1029), up),
    length(q - vec2(700., 210.)*k - rise*vec2(1., .3))/(620.*k*(1. + .1*up)), .6, grain(px - far*.45*S, 3.)), below(b, 1));
  vec3 ground = paint(mix(c(0x64203a), c(0x7a2b42), up), mix(c(0x2f1029), c(0x3a1430), up), c(0x120817),
    length(q - vec2(760., 300.)*k)/(640.*k), .62, grain(px, 4.));
  // the ball's shadow lies towards us, away from the sun
  vec2 lit = normalize(sun.xy - ball.xy);
  float high = max(0., line(ball.x, 2) - ball.y - ball.z);
  vec2 sh = (q - vec2(ball.x - lit.x*ball.z*.42, line(ball.x, 2) + ball.z*.16)) / (ball.z*vec2(1.1, .34)*(1. + high*.03));
  ground *= 1. - .55*smoothstep(1.25, .1, length(sh) + grain(px, 5.)*.22)/(1. + high*.09);
  col = mix(col, ground, below(q, 2));

  // the ball: its light stays with the sun while its band and its grain turn with it
  vec2 e = (q - ball.xy)/squash; float r = ball.z;
  if (length(e) < r + 1.5) {
    float cs = cos(ball.w), sn = sin(ball.w);
    vec2 g = vec2(cs*e.x + sn*e.y, -sn*e.x + cs*e.y);
    vec3 s = vec3(g/r, sqrt(max(0., 1. - dot(g, g)/(r*r))));
    float n = grain(g*S + 300., 6.), bt = length(e - lit*r*.66)/(r*1.72);
    vec3 skin = paint(c(0xfff2d6), c(0xff8e3e), c(0x8d1c35), bt, .5, n);
    vec3 band = paint(c(0xff9d5a), c(0xd8512f), c(0x661430), bt, .5, n);
    float side = abs(dot(s, normalize(vec3(.8, .2, .56))) - .3);
    skin = mix(skin, band, smoothstep(.2, .15, side));
    col = mix(col, skin, clamp((r - length(e))*S + .5, 0., 1.));
  }
  o = vec4(col, 1.);
}`;

export function film(canvas: HTMLCanvasElement, stage: Stage) {
  const [w, h] = stage.size;
  canvas.width = w * stage.scale;
  canvas.height = h * stage.scale;
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('home film:', gl.getShaderInfoLog(shader));
      return null;
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

  const data = new Float32Array(w * 2 * 3);
  [stage.far, stage.mid, stage.near].forEach((points, row) => {
    const read = ridge(points);
    for (let i = 0; i < w * 2; i++) data[row * w * 2 + i] = read(i / 2);
  });
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, w * 2, 3, 0, gl.RED, gl.FLOAT, data);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = { up: at('up'), clock: at('clock'), sun: at('sun'), ball: at('ball'), squash: at('squash') };
  gl.uniform2f(at('size'), w, h);
  gl.uniform1f(at('S'), stage.scale);
  gl.uniform2f(at('sun0'), stage.sun.x, stage.sun.from);
  gl.viewport(0, 0, canvas.width, canvas.height);

  return {
    /** `seconds` counts from the moment the ball comes in; before that the picture stands still. */
    draw(seconds: number, ball: Ball) {
      const t = Math.max(0, seconds);
      // The sun starts from rest and arrives without a stop you could see, then keeps creeping up a little.
      const up = 1 - (1 + 0.62 * t) * Math.exp(-0.62 * t);
      const { x, from, to, r } = stage.sun;
      gl.uniform1f(u.up, up);
      gl.uniform1f(u.clock, t);
      gl.uniform3f(u.sun, x, from + (to - from) * up, r);
      gl.uniform4f(u.ball, ball.x, ball.y, ball.r, ball.turn);
      gl.uniform2f(u.squash, ball.sx, ball.sy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    end: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
