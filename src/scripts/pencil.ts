// The pencil of scripts/home/art.js, for lines that depend on the layout and so have to be drawn on the page itself.

export type Points = [number, number][];

/** Repeatable random numbers, so a line looks the same every time it is drawn again. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let tile: HTMLCanvasElement | undefined;
function tooth() {
  if (tile) return tile;
  tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const ctx = tile.getContext('2d') as CanvasRenderingContext2D;
  const px = ctx.createImageData(256, 256);
  const next = random(3);
  for (let i = 3; i < px.data.length; i += 4) px.data[i] = 255 * (0.45 + 0.55 * Math.sqrt(next()));
  ctx.putImageData(px, 0, 0);
  return tile;
}

type Line = { points: Points; color: string; width: number; alpha: number; loose?: number; passes?: number };

/** Draws the lines on a fresh sheet of the canvas's own size: a few loose passes, then the tooth of the paper. */
export function pencil(canvas: HTMLCanvasElement, lines: Line[], seed = 7) {
  const scale = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx || !canvas.width || !canvas.height) return;
  const next = random(seed);
  ctx.scale(scale, scale);
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const { points, color, width, alpha, loose = 1, passes = 3 } of lines) {
    ctx.strokeStyle = color;
    for (let pass = 0; pass < passes; pass++) {
      const f = 0.04 + next() * 0.06;
      const [o, q] = [next() * 9, next() * 9];
      const off = loose * (pass ? 1 : 0.35);
      ctx.globalAlpha = alpha * (pass ? 0.42 : 0.95);
      ctx.lineWidth = width * (pass ? 0.75 : 1);
      ctx.beginPath();
      points.forEach(([x, y], i) => {
        const at: [number, number] = [
          x + off * Math.sin(y * f + o + i * 0.05),
          y + off * Math.sin(x * f + q + i * 0.06),
        ];
        if (i) ctx.lineTo(...at);
        else ctx.moveTo(...at);
      });
      ctx.stroke();
    }
  }
  // One small tile of paper tooth, laid over everything: reading the whole sheet back pixel by pixel blocks a phone.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = ctx.createPattern(tooth(), 'repeat') as CanvasPattern;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}
