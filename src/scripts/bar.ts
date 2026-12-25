// The header of the light pages stays with the visitor and gets lower once the top of the page is left behind.

import { clamp, inOut } from './paper';
import { pencil, type Points } from './pencil';

/** The header is low after this many pixels of scroll, or at the end of a page that is shorter than that. */
const settle = 150;

export function initBar() {
  const bar = document.querySelector<HTMLElement>('.pp-bar');
  const rail = bar?.querySelector<HTMLCanvasElement>('.pp-rail');
  const room = bar?.querySelector<HTMLElement>('.pp-header');
  if (!bar || !rail || !room || bar.dataset.ready) return;
  bar.dataset.ready = '1';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let end = 1;
  let at = 0;

  const measure = () => {
    end = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const width = room.clientWidth;
    if (rail.style.width === `${width}px`) return;
    rail.style.width = `${width}px`;
    const points = Array.from({ length: Math.ceil(width / 24) + 1 }, (_, i) => [Math.min(width, i * 24), 4]) as Points;
    pencil(rail, [{ points, color: '#8f9aa5', width: 1, alpha: 1, loose: 0.7 }]);
  };
  const paint = () => {
    bar.style.setProperty('--q', inOut(clamp(at / Math.min(settle, end))).toFixed(4));
    bar.style.setProperty('--paper', clamp(at / 12).toFixed(3));
  };

  // It moves only while the page does.
  let before = 0;
  let running = false;
  const gone = new AbortController();
  const frame = (time: number) => {
    if (!bar.isConnected) return gone.abort();
    const goal = Math.max(0, scrollY);
    at += (goal - at) * (calm ? 1 : 1 - Math.exp(-(before ? Math.min(60, time - before) : 16) / 70));
    if (Math.abs(goal - at) < 0.2) at = goal;
    before = time;
    paint();
    running = at !== goal;
    if (running) requestAnimationFrame(frame);
    else before = 0;
  };
  const wake = () => {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  };
  const size = new ResizeObserver(() => {
    if (!bar.isConnected) return gone.abort();
    measure();
    wake();
  });
  gone.signal.addEventListener('abort', () => size.disconnect());
  addEventListener('scroll', wake, { passive: true, signal: gone.signal });

  measure();
  at = Math.max(0, scrollY);
  bar.classList.add('is-set');
  paint();
  size.observe(document.body);
}
