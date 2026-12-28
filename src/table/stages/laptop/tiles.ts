// The enamel tiles, sun-faded by age, and the folder of smaller ones.
import type { Repository } from '../../data/code';
import { context2d, createCanvas } from '../../dom';
import { grain } from '../../paint';
import { DAY } from '../../time';
import { brushes, type Brushes } from './brushes';
import { paintingFor } from './paintings';

const SHELL = 'M50 1C90 1 99 5 99 49S95 99 50 99S1 95 1 50S6 1 50 1';
const GLINT = 'M5 26Q6 3 32 3L68 3Q92 4 94 19L89 12Q81 5 65 6L26 6Q11 7 5 26';
const SHADE = 'M0 69Q24 98 56 91T100 66V100H0Z';

function tile(seed: number, paint: (brush: Brushes, shell: Path2D) => void) {
  const canvas = createCanvas(200, 200);
  canvas.setAttribute('aria-hidden', 'true');
  const g = context2d(canvas);
  g.scale(2, 2);
  const shell = new Path2D(SHELL);
  g.clip(shell);
  paint(brushes(g, seed), shell);
  g.resetTransform();
  grain(g, 200, 200, 0.32);
  return canvas;
}

export function projectTile(repo: Repository, newest: number) {
  const painting = paintingFor(repo.name);
  return tile(painting.seed, (brush, shell) => {
    const { g, shape, random, polygon, box } = brush;
    shape(painting.colour, shell);
    shape('#fff2', 'M0 0H100V28L56 40L63 42L0 58Z');
    shape('#17253745', SHADE);
    painting.draw(brush, repo.stars);
    shape('#fff5', GLINT);
    for (let n = 0; n < 205; n++) {
      const x = random() * 100,
        y = random() * 100;
      polygon(n % 2 ? '#fff2' : '#3424411a', [x, y, x + random() * 7, y - 1.8, x + 0.4, y + random() * 1.6]);
    }
    const age = (newest - repo.pushedAt) / DAY;
    g.globalAlpha = 0.22 * (1 - Math.exp(-age / 740));
    box('#ffe4b5', 0, 0, 100, 100);
    g.globalAlpha = 1;
  });
}

export function folderTile(tiles: HTMLCanvasElement[]) {
  return tile(377, ({ g, shape, box }, shell) => {
    shape('#6f8fa8', shell);
    shape('#fff3', 'M0 0H100V30L52 42L60 44L0 60Z');
    shape('#17253738', SHADE);
    tiles.slice(0, 9).forEach((art, i) => {
      const x = 11 + (i % 3) * 27.4,
        y = tiles.length > 6 ? 10 + Math.floor(i / 3) * 27.4 : 17 + Math.floor(i / 3) * 35;
      box('#1a2f4a55', x + 0.4, y + 1.6, 24, 24, 6.4);
      g.drawImage(art, x, y, 24, 24);
    });
    shape('#fff6', GLINT);
  });
}
