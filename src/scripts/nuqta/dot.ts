// The green dot that travels the page. Its place depends only on the scroll position, so scrolling back plays it backwards.

export interface Spot {
  x: number;
  y: number;
  r: number;
}
/** A place where the dot rests, in document coordinates. It sits there while the scroll is between `from` and `to`. */
export interface Rest {
  from: number;
  to: number;
  at: (scroll: number) => Spot;
  /** Set when something on the page shows the dot itself while it rests here (a slider thumb, a film frame). */
  dock?: (here: boolean) => void;
  /** How the dot leaves: height of the hop, in pixels, before it falls to the next place. */
  hop?: number;
}

export class Dot {
  rests: Rest[] = [];
  private s = -1;
  private raf = 0;
  private last = 0;
  /** Undefined until the first frame: the page is served with the dot hidden, so it never shows before it has a place. */
  private docked?: Rest | null;
  onMove?: (p: Spot, scroll: number) => void;

  constructor(
    private el: HTMLElement,
    private measure: () => Rest[]
  ) {}

  layout() {
    this.rests = this.measure();
    this.s = -1;
    this.wake();
  }

  /** Where the dot is for a given scroll position, and which resting place holds it, if any. */
  at(s: number): { p: Spot; rest: Rest | null } {
    const r = this.rests;
    if (!r.length) return { p: { x: 0, y: 0, r: 0 }, rest: null };
    let i = r.findIndex((x) => s < x.from) - 1;
    if (i === -2) i = r.length - 1;
    if (i < 0) return { p: r[0].at(s), rest: r[0] };
    const a = r[i];
    if (s <= a.to || i === r.length - 1) return { p: a.at(s), rest: a };
    const b = r[i + 1];
    const u = (s - a.to) / (b.from - a.to);
    const p = a.at(a.to);
    const q = b.at(b.from);
    // Thrown, not eased: steady sideways, and up and down as gravity has it.
    const h = Math.max(a.hop ?? 40, p.y - q.y + (a.hop ?? 40));
    const down = q.y - p.y + h;
    const k = Math.sqrt(down / h);
    const top = 1 / (1 + k);
    const y = u < top ? p.y - h * (1 - (1 - u / top) ** 2) : p.y - h + down * ((u - top) / (1 - top)) ** 2;
    return { p: { x: p.x + (q.x - p.x) * u, y, r: p.r + (q.r - p.r) * u }, rest: null };
  }

  wake = () => {
    if (!this.raf) this.raf = requestAnimationFrame(this.tick);
  };

  private tick = (t: number) => {
    this.raf = 0;
    const goal = window.scrollY;
    const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 1 / 60;
    this.last = t;
    if (this.s < 0) this.s = goal;
    this.s += (goal - this.s) * (1 - Math.exp(-dt * 16));
    if (Math.abs(goal - this.s) < 0.3) this.s = goal;
    const { p, rest } = this.at(this.s);
    const dock = rest?.dock ? rest : null;
    if (dock !== this.docked) {
      this.docked?.dock?.(false);
      dock?.dock?.(true);
      this.docked = dock;
      this.el.classList.toggle('is-docked', !!dock);
    }
    this.el.style.transform = `translate3d(${p.x - p.r}px, ${p.y - p.r}px, 0) scale(${(p.r * 2) / 64})`;
    this.onMove?.(p, this.s);
    if (this.s !== goal) this.wake();
    else this.last = 0;
  };

  destroy() {
    cancelAnimationFrame(this.raf);
  }
}
