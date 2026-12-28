// The plank table, cloth and the keys just below the hinge.
import type { Light } from '../../day';
import { ICONS, type IconName } from '../../icons';
import { createSheet, grain, wood, gingham, tint } from '../../paint';
import { brushes } from './brushes';

const signs: readonly (IconName | null)[] = [
  'back',
  'sun',
  'sun',
  null,
  null,
  null,
  'moon',
  'prev',
  'play',
  'next',
  'mute',
  null,
  null,
  null,
];

export function keyboard(w: number, h: number, x: number, y: number, width: number, small: boolean, light: Light) {
  const { canvas, g } = createSheet(w, h);
  const span = small ? Math.max(width, h * 1.5) : width,
    left = (w - span) / 2;
  const { polygon, rough, dot, shape, box } = brushes(g, 342);
  wood(g, w, h, span * 2.9);
  g.save();
  g.beginPath();
  g.moveTo(0, h * 0.59);
  g.lineTo(w, h * 0.4);
  g.lineTo(w, h);
  g.lineTo(0, h);
  g.clip();
  gingham(g, w, h, span * 2.9, -0.092);
  g.restore();
  polygon('#1a1c2e49', [x, y - 76, x + width, y - 76, x + width + 100, h, x + 5, h]);
  g.save();
  g.translate(left, y);
  g.scale(span / 1000, span / 1000);
  polygon('#d2d5d1', [0, -3, 1000, -3, 1100, 300, -100, 300]);
  polygon('#aeb5ba', [0, 0, 1000, 0, 1005, 15, -6, 22]);
  polygon('#fff4cd', [-6, 21, 1005, 15, 1006, 18, -6, 25]);
  box('#252b36', 62, -7, 876, 19, 5);
  box('#111421', 81, 1, 838, 8, 2);
  for (let row = 0; row < 3; row++) {
    g.save();
    g.translate(500, 24 + row * 31);
    g.scale(1 + row * 0.021, 1);
    for (let column = 0; column < 14; column++) {
      const keyX = -450 + column * 64.6;
      box('#727884', keyX - 2, -1, 62, 30, 6);
      box('#131923', keyX, 0, 59, 27, 5);
      box('#333b46', keyX, 0, 59, 23, 5);
      rough('#48505c', [keyX + 2, 5, keyX + 4, 1, keyX + 54, 1, keyX + 56, 4, keyX + 46, 3, keyX + 8, 4], 1.2);
      polygon('#202b373d', [keyX + 4, 20, keyX + 39, 18, keyX + 55, 13, keyX + 56, 22, keyX + 6, 22]);
      if (row === 0) {
        keySign(keyX, column);
      } else box('#8c9398', keyX + 25, 9, 9, 3, 1);
    }
    g.restore();
  }
  for (let side = 0; side < 2; side++)
    for (let row = 0; row < 24; row++)
      for (let column = 0; column < 9; column++)
        dot('#69707c', (side ? 963 : 5) + column * 3 + (side ? row : -row) * 0.9, 25 + row * 3, 0.73);
  g.restore();
  grain(g, w, h, 0.22);
  tint(g, w, h, light);
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;

  function keySign(keyX: number, column: number) {
    g.save();
    g.translate(keyX + 29, 11);
    g.scale(0.54, 0.54);
    g.translate(-12, -12);
    const sign = signs[column];
    if (sign) {
      const icon = ICONS[sign];
      shape('#d1d4d3', icon.path, icon.solid ? 0 : 2);
    } else if (column === 3) {
      shape('#c2c9cb', 'M2 5H22V18H2Z M10 5V18M11 11H22', 2);
    } else if (column === 4) {
      dot('#c2c9cb', 10, 10, 8);
      dot('#333b46', 10, 10, 6);
      shape('#c2c9cb', 'M15 15L22 22', 2.7);
    } else if (column === 5) {
      box('#c2c9cb', 9, 1, 7, 13, 3);
      shape('#c2c9cb', 'M5 11C5 20 20 20 20 11M12 18V23', 2);
    } else if (column === 13) {
      dot('#131923', 12, 12, 11);
      dot('#222a35', 12, 12, 9);
    } else {
      shape('#c2c9cb', 'M2 9H6L12 4V20L6 15H2Z');
      shape('#c2c9cb', 'M16 8Q19 12 16 16', 2);
      if (column === 12) shape('#c2c9cb', 'M20 5Q25 12 20 19', 2);
    }
    g.restore();
  }
}
