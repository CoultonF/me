// The striped napkin, silverware and glass of water around the dinner plate.
import { brushes, circle, type Brushes } from './brushes';
import { createSheet, wood } from '../../paint';
import type { Layout } from './layout';
function napkin({ at, path }: Brushes) {
  path('#201e375e', 'M-109 -319L118 -312L124 326L-101 328Z');
  path('#7f8ea1', 'M-123 -320L112 -324L116 320L-115 325Z');
  path('#c8d0d2', 'M-127 -323L100 -328L108 309L-114 321Z');
  path('#e4e4d7', 'M-116 -327L62 -331L93 303L-114 315Z');
  path('#abb7c3', 'M62 -329L89 -325L102 308L76 309L72 79L62 12Z');
  path('#fff5de', 'M-115 -327L-66 -325L-90 -296L-96 -117L-112 -23Z M57 -235L77 132L60 38Z');
  for (let i = 0; i < 2; ++i) {
    at(0, i ? 255 : -270, 0, 1, () => {
      path('#396395', 'M-117 -12L104 -17L104 1L-116 5Z');
      path('#517298', 'M-116 12L105 8M-117 -24L103 -28', 5);
    });
  }
  for (let i = -110; i < 108; i += 6) path('#314a6120', 'M' + i + ' -321l9 625', 1.6);
  for (let i = -317; i < 310; i += 5) path('#fffdeb44', 'M-113 ' + i + 'l216 -6', 1.4);
  path('#fbf5e8', 'M-111 304L94 297M-108 -316L64 -319', 4);
}
export function utensil({ g, path }: Brushes, kind: 'fork' | 'knife') {
  const fork = kind === 'fork';
  const d = fork
    ? 'M-9 -26L-14 -103Q-45 -124 -40 -180L-34 -321L-28 -329L-24 -181Q-21 -166 -16 -181L-10 -326L-6 -329L-2 -179Q2 -168 5 -181L10 -326L15 -329L18 -178Q22 -168 25 -181L32 -326L37 -321L40 -171Q39 -125 15 -107L9 0L12 100L24 267Q30 321 1 322Q-27 321 -23 269L-11 90Z'
    : 'M-21 32Q-53 28 -51 -5L-43 -203Q-39 -314 12 -338Q22 -341 22 -323L21 47L25 277Q26 321 -2 321Q-23 324 -25 295L-19 95Z';
  g.save();
  g.translate(8, 13);
  path('#2416286b', d, 12);
  path('#2416286b', d);
  g.restore();
  path('#424b59', d, 5);
  path('#a0b0ba', d);
  g.clip(new Path2D(d));
  path(
    '#f3f4dc',
    'M-40 -329L28 -328L-35 -166L19 -223L-1 -153L-39 -128Z M-19 320L-6 213L-9 -60L13 74L3 212L24 161L23 207Z',
  );
  path('#748599', 'M-58 -52L39 -157L37 -74L-3 -28L28 -42L33 15L-22 67Z M-9 316L25 261L21 309L9 319Z');
  path('#fff9e6', 'M-13 297L-8 171L-4 75M-35 -154L-33 -225L-19 -310', 5);
  if (fork) path('#fff8d9', 'M-38 -166L-19 -127L-8 -119L-7 -96M23 -177L19 -140', 5);
  else path('#fcf8df', 'M-46 -7L-39 -142L-41 0L-3 21L-45 19Z M-22 40L23 40L23 49L-21 49Z');
  path('#566477', 'M15 -15L15 72L24 256L16 304L13 287L9 23Z');
  path('#ffffff', 'M-13 305Q2 316 13 303M-8 67L-10 162', 3);
}
function water({ oval, arc, path, flakes }: Brushes) {
  oval('#1c192e7a', 18, 40, 123, 132, -0.15);
  oval('#9ac7ca75', 12, 32, 112);
  oval('#4d66738c', 7, 21, 100);
  arc('#fffac38f', 14, 54, 108, 0.63, 2, 9);
  arc('#f8f6b96e', 20, 35, 100, 0.16, 2.2, 5);
  oval('#35566b', 0, 3, 118);
  oval('#89abb5', 0, 0, 114);
  oval('#566f7e', 0, -1, 103);
  oval('#9eb6b9', 2, 4, 97);
  oval('#724e35', 1, 8, 87);
  oval('#6399aeaa', -1, 1, 88);
  path('#9ec9cd', 'M-87 -33Q-70 -96 3 -94L65 -77L16 -56L-42 -53Z M-74 64Q0 115 70 53L45 83Q-21 115 -74 64');
  path('#c7e6e9a6', 'M-69 -47L-43 -68L-11 -70L-10 -2L-63 -3Z M0 -70L37 -63L37 -8L0 -3Z');
  path('#415872', 'M-108 35L-99 4L-88 60L-71 80Z M88 -64L111 -31L108 20Z');
  arc('#f5fffa', 0, 0, 115, -2.96, -1.32, 7);
  arc('#d2e3e4', 0, 0, 114, -0.74, 2.29, 5);
  arc('#ffffe8', 3, 3, 92, 0.57, 1.8, 5);
  arc('#fff7d1', 0, 0, 104, -2.66, -2.34, 6);
  arc('#efffff', 0, 0, 118, 0.11, 0.65, 6);
  oval('#fffce6', -62, -91, 13, 5, -0.54);
  flakes(22, 7, 14, 80, 71, ['#fffcd7', '#d8eff5'], 1.8);
}

function linen(layout: Layout, served: boolean) {
  const { width, height, cx, cy, size, mobile, sideCard } = layout;
  const { canvas, g } = createSheet(width, height);
  const brush = brushes(g);
  const { at } = brush;
  const fork = () => utensil(brush, 'fork');
  const knife = () => utensil(brush, 'knife');
  if (mobile) {
    const top = cy - size / 2,
      linenY = Math.max(81, top * 0.57);
    const scale = (size / 900) * Math.min(0.812, (top / size) * 2.18);
    const tilt = top < 128 ? 1.37 : 1.29;
    at(cx - size * 0.126, linenY, tilt, scale, () => napkin(brush));
    if (served) {
      at(cx - size * 0.14, linenY - size * 0.045, tilt + 0.024, scale, fork);
      at(cx - size * 0.114, linenY + size * 0.045, tilt, scale, knife);
    }
    // Tuck the glass below the dashboard disc on short phones.
    const clearCorner = top * 0.531 < 64 + size * 0.1;
    const glassX = cx + size * (clearCorner ? 0.302 : 0.326);
    const glassY = clearCorner ? Math.max(86, top * 0.62) : top * 0.531;
    at(glassX, glassY, -0.14, (size / 900) * (clearCorner ? 0.83 : 0.943), () => water(brush));
  } else {
    at(cx - size * 0.626, cy + size * 0.075, -0.095, size / 900, () => napkin(brush));
    if (served) {
      at(cx - size * (sideCard ? 0.68 : 0.626), cy + size * 0.057, -0.067, (size / 900) * (sideCard ? 0.93 : 1), fork);
      at(
        cx + size * (sideCard ? -0.575 : 0.601),
        cy + size * (sideCard ? 0.076 : 0.162),
        sideCard ? -0.09 : 0.043,
        (size / 900) * (sideCard ? 0.923 : 0.964),
        knife,
      );
    }
    at(cx + size * 0.511, cy - size * 0.394, -0.21, (size / 900) * 0.94, () => water(brush));
  }
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = '#ffddb912';
  g.fillRect(0, 0, width, height);
  return { canvas, between: brush.between };
}

export function backdrop(layout: Layout, night: number) {
  const { width, height, size, cx, cy, mobile } = layout;
  const base = createSheet(width, height);
  wood(base.g, width, height, size / 0.271, 177);
  const { canvas, g } = createSheet(width, height);
  const { canvas: served, between } = linen(layout, true);
  // Broken bands of cool shadow around the lamplight.
  for (let band = 0; band < 18; band++) {
    const scale = 0.54 + band * 0.043;
    g.beginPath();
    g.rect(0, 0, width, height);
    for (let i = 0; i < 104; i++) {
      const turn = (i * circle) / 104,
        radius = scale * size * between(0.992, 1.008);
      const x = cx + Math.cos(turn) * radius * (mobile ? 1.01 : 1.03),
        y = cy + Math.sin(turn) * radius * (mobile ? 1.29 : 1.06);
      if (!i) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fillStyle = 'rgba(15,32,66,' + (0.087 + 0.023 * night) + ')';
    g.fill('evenodd');
  }
  return { base: base.canvas, shade: canvas, served, eaten: linen(layout, false).canvas };
}
