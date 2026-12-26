// Draws the home page art in headless Chrome and saves it as webp. Run: node scripts/home/export.mjs [name ...]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const out = 'public/home';
const flat = new Set([
  'scene',
  'mscene',
  'night',
  'nightsky',
  'film1',
  'film2',
  'film3',
  'film4',
  'film5',
  'film6',
  'film4b',
  'nextfilm',
  'tellfilm',
]);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'art-'));
const chrome = spawn(
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] }
);
const url = await new Promise((res) =>
  chrome.stderr.on('data', (d) => {
    const m = String(d).match(/listening on (ws:\S+)/);
    if (m) res(m[1]);
  })
);
const ws = new WebSocket(url);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const wait = new Map();
ws.onclose = () => {
  console.error('Chrome connection closed');
  process.exit(1);
};
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  wait.get(m.id)?.(m);
};
const send = (method, params = {}, sessionId) =>
  new Promise((r) => {
    wait.set(++id, r);
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
const {
  result: { targetId },
} = await send('Target.createTarget', { url: 'file://' + path.resolve('scripts/home/art.html') });
const {
  result: { sessionId },
} = await send('Target.attachToTarget', { targetId, flatten: true });
await new Promise((r) => setTimeout(r, 700));
const run = async (x) => {
  const { result } = await send('Runtime.evaluate', { expression: x, returnByValue: true }, sessionId);
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
  return result.result.value;
};
const names = process.argv.slice(2).length ? process.argv.slice(2) : (await run('Object.keys(ART).join()')).split(',');
fs.mkdirSync(out, { recursive: true });
try {
  for (const n of names) {
    // Node's WebSocket drops messages over 4 MB, so large pictures come over in slices.
    const size = await run(`(window.pic = ART[${JSON.stringify(n)}]().toDataURL().split(',')[1]).length`);
    let b64 = '';
    while (b64.length < size) b64 += await run(`pic.slice(${b64.length}, ${b64.length + 2e6})`);
    const png = Buffer.from(b64, 'base64');
    const img = sharp(png);
    const { width, height } = await img.metadata();
    const f = `${out}/${n}.webp`;
    await (
      n === 'paper'
        ? img.greyscale().webp({ lossless: true, effort: 6 })
        : n === 'grain'
          ? img.webp({ lossless: true, effort: 6 })
          : flat.has(n)
            ? img.flatten().webp({ quality: 74, effort: 6 })
            : img.webp({ quality: 80, alphaQuality: 80, effort: 6 })
    ).toFile(f);
    console.log(n, width, height, Math.round(fs.statSync(f).size / 1024) + 'KB');
  }
} finally {
  ws.onclose = null;
  chrome.kill();
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
}
process.exit(0);
