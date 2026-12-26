// The Youmid page: a film of the brochure, then the brochure itself, with the printed plane that leaves its page.
import { calm } from './bits';
import { bookPage, films } from './bookpage';

export function initYoumid() {
  const page = document.querySelector<HTMLElement>('.ym');
  if (!page || page.dataset.ready) return;
  page.dataset.ready = '1';
  films([...page.querySelectorAll<HTMLVideoElement>('.ym-film')]);
  const root = page.querySelector<HTMLElement>('[data-book]');
  if (!root) return;
  const { pages, film, plaster } = root.dataset;
  const name = (n: number) => `${String(n).padStart(2, '0')}${n === 4 || n === 5 ? 'p' : ''}.webp`;
  void bookPage(root, {
    name: 'ym',
    bound: 'left',
    pages: 10,
    flat: (n) => `${pages}/${name(n)}`,
    // it opens where the plane is
    open: 2,
    create: async (canvas, small, change) =>
      (await import('../youmid/brochure')).createBrochure(canvas, {
        pages: small ? `${pages}/s` : pages!,
        film: film!,
        plaster: plaster!,
        still: calm(),
        change,
      }),
  });
}
