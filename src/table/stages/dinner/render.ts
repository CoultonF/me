// Dinners turn past on a circle. The card peeks out from under the lip of each plate.
import type { Day } from '../../day';
import { clamp, ease } from '../../math';
import { createSheet, tint } from '../../paint';
import { brushes, circle, type Brushes } from './brushes';
import { card } from './card';
import type { Evening } from './evenings';
import type { Layout } from './layout';
import { plate } from './plate';
import { backdrop } from './setting';

const step = circle / 7;
export function illustrate(dinner: Evening) {
  return { dinner, plate: plate(dinner), card: card(dinner.date) };
}
type Picture = ReturnType<typeof illustrate>;

function steam({ g, at, path }: Brushes, progress: number) {
  g.globalAlpha = 0.3 * Math.sin(Math.PI * progress);
  for (let i = 0; i < 3; i++) {
    at((i - 1) * 83 + Math.sin(progress * 5 + i) * 12, -165 + 110 * progress + i * 18, -0.07, 0.94, () => {
      path('#fffdf1', 'M-10 19C-76 -55 42 -84 -2 -158C71 -98 -51 -45 -10 19');
    });
  }
}

export function createRenderer(day: Day, layout: Layout) {
  const { width, height, cx, cy, size, distance, cardWidth, cardHeight, cardX, cardY } = layout;
  const { canvas, g } = createSheet(width, height);
  canvas.setAttribute('aria-hidden', 'true');
  g.imageSmoothingQuality = 'high';
  const brush = brushes(g);
  const { at, oval } = brush;
  const setting = backdrop(layout, day.light().night);

  function around(turn: number, draw: () => void) {
    const x = cx + distance * Math.sin(turn),
      y = cy + distance * (Math.cos(turn) - 1);
    if (x + size * 0.8 < 0 || x - size * 0.8 > width || y + size * 0.9 < 0) return;
    at(x, y, -turn, 1, draw);
  }

  function slip(picture: Picture, opacity: number, shadow: boolean) {
    at(cardX, cardY, -0.062, 1, () => {
      g.globalAlpha = opacity;
      if (shadow) {
        g.fillStyle = '#1e14267a';
        g.fillRect(-cardWidth / 2 + 3, -cardHeight / 2 + 7, cardWidth, cardHeight);
      }
      g.drawImage(picture.card, -cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight);
    });
  }

  function serve(picture: Picture, turn: number, warmth: number) {
    around(turn, () => {
      if (Math.abs(turn) < 0.646) slip(picture, ease((0.646 - Math.abs(turn)) / 0.22), true);
      oval('#1a13243b', size * 0.018, size * 0.043, size * 0.506, size * 0.5);
      oval('#20142267', size * 0.009, size * 0.027, size * 0.498);
      oval('#2b182780', size * 0.002, size * 0.022, size * 0.493);
      g.drawImage(picture.plate, -size / 2, -size / 2, size, size);
      if (picture.dinner.kind === 'served' && warmth > 0 && Math.abs(turn) < 0.15) {
        at(0, 0, 0, size / 900, () => steam(brush, warmth));
      }
    });
  }

  function draw(pictures: Picture[], position: number, warmth: number) {
    g.drawImage(setting.base, 0, 0, width, height);
    const centre = clamp(Math.round(position), 0, pictures.length - 1);
    const current = pictures[centre]!;
    const turn = (centre - position) * step;
    around(turn, () => {
      g.globalAlpha = ease((step / 2 - Math.abs(turn)) / 0.217);
      g.drawImage(setting[current.dinner.kind], -cx, -cy, width, height);
    });
    for (let i = centre - 2; i <= centre + 2; i++) {
      const picture = pictures[i];
      if (picture) serve(picture, (i - position) * step, warmth);
    }
    g.drawImage(setting.shade, 0, 0, width, height);
    if (Math.abs(turn) < 0.44) {
      around(turn, () => {
        g.beginPath();
        g.rect(-size * 2, -size * 2, size * 4, size * 4);
        g.moveTo(size * 0.496, 0);
        g.arc(0, 0, size * 0.496, 0, circle, true);
        g.clip('evenodd');
        slip(current, 0.73 * ease((0.44 - Math.abs(turn)) / 0.18), false);
      });
    }
    tint(g, width, height, day.light());
  }
  return { canvas, draw };
}
