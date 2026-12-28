// The glass grinder holds one layer per language, starting at the bottom.
import type { Code } from '../../data/code';
import { clamp } from '../../math';
import { brushes, type Context } from './drawing';
import type { Layout } from './layout';

export function layers(languages: Code['languages']) {
  const list = languages.toSorted((a, b) => b.percent - a.percent);
  if (list.length > 12) {
    const rest = list.splice(11);
    list.push({ name: 'Other', percent: Number(rest.reduce((sum, l) => sum + l.percent, 0).toFixed(6)) });
  }
  const total = list.reduce((sum, l) => sum + l.percent, 0);
  let level = 0;
  return list.map(language => {
    const depth = total ? language.percent / total : 1 / list.length;
    level += depth;
    return { ...language, level, middle: level - depth / 2 };
  });
}
export type Layers = ReturnType<typeof layers>;

function surface(x: number, level: number) {
  const radius = 63.51 + 15.47 * level;
  return 155 - 91 * level + 0.5 * Math.sqrt(Math.max(0, radius * radius - x * x));
}

export function languageAt(roasts: Layers, x: number, y: number) {
  const found = roasts.findIndex(({ level }) => y >= surface(x, level));
  return found < 0 ? roasts.length - 1 : found;
}

export function markRoast(g: Context, hopper: number, level: number) {
  const { move, fill } = brushes(g);
  const edge = 56 + 15 * level;
  for (const sign of [-1, 1]) {
    move(hopper + sign * edge, surface(edge, level));
    g.scale(-sign, 1);
    fill('#fff4b1', 'M-5 -3L10 3L-5 3Z');
    g.restore();
  }
}

// Heights and pigments baked into the casting. Keep its bean texture and reflections when the blend changes.
const EDGES = [0.478521, 0.645355, 0.735265, 0.819181, 0.9001, 0.956044, 0.981019, 0.993007, 0.998002, 0.999001, 1];
const ROASTS = [
  [0.51, 0.253, 0.137],
  [0.88, 0.485, 0.217],
  [0.595, 0.265, 0.117],
  [0.96, 0.669, 0.33],
  [0.73, 0.335, 0.14],
  [0.54, 0.277, 0.171],
  [0.97, 0.65, 0.27],
  [0.5, 0.23, 0.135],
  [0.95, 0.51, 0.23],
  [0.72, 0.31, 0.12],
  [0.84, 0.55, 0.23],
  [0.51, 0.253, 0.137],
];

export function paintHopper(g: Context, layout: Layout, roasts: Layers, night: number) {
  const { hopper, pixelWidth, across, scale, ratio } = layout;
  if (!roasts.length) {
    emptyGlass(g, hopper, night);
    return;
  }
  if (roasts.length === EDGES.length && roasts.every(({ level }, i) => Math.abs(level - EDGES[i]!) < 0.000001)) return;
  const sx = across * ratio,
    sy = scale * ratio;
  const centre = pixelWidth / 2 + hopper * sx;
  const left = Math.floor(centre - 80 * sx),
    top = Math.floor(64 * sy);
  const image = g.getImageData(left, top, Math.ceil(160 * sx), Math.ceil(124 * sy));
  const { data, width, height } = image;
  for (let col = 0; col < width; col++) {
    const x = (left + col + 0.5 - centre) / sx;
    const original = EDGES.map(level => surface(x, level));
    const blend = roasts.map(({ level }) => surface(x, level));
    for (let row = 0; row < height; row++) {
      const y = (top + row + 0.5) / sy;
      if (y > surface(x, 0) || y < surface(x, 1) || Math.abs(x) > 63.8 + (155 - y) * 0.17) continue;
      const from = original.findIndex(edge => y >= edge),
        to = blend.findIndex(edge => y >= edge);
      if (from === to || from < 0 || to < 0) continue;
      const i = 4 * (row * width + col);
      // Neutral highlights are in front of the beans.
      const colour = clamp((data[i]! - data[i + 2]!) / 45, 0, 1);
      for (let c = 0; c < 3; c++) {
        const tint = ROASTS[to]![c]! / ROASTS[from]![c]!;
        data[i + c] = data[i + c]! * (1 + colour * (tint - 1));
      }
    }
  }
  g.putImageData(image, left, top);
}

function emptyGlass(g: Context, hopper: number, night: number) {
  const { move, oval, fill } = brushes(g);
  move(hopper, 0);
  const glass = g.createLinearGradient(-78, 0, 78, 0);
  glass.addColorStop(0, '#6f8586');
  glass.addColorStop(0.25, '#bed1c8');
  glass.addColorStop(0.68, '#899e9b');
  glass.addColorStop(1, '#405053');
  g.beginPath();
  g.ellipse(0, 64, 79, 39.5, 0, 0, Math.PI);
  g.lineTo(-64, 155);
  g.ellipse(0, 155, 64, 32, 0, Math.PI, 0, true);
  g.closePath();
  g.clip();
  g.fillStyle = glass;
  g.fill();
  oval('#35434199', 0, 160, 62, 28);
  oval('#afbdb8', 0, 163, 60, 25);
  oval('#4c5858', 0, 163, 22, 10);
  fill('#eef8ed73', 'M-71 65L-61 65L-49 180L-56 180Z M-57 72L-52 72L-43 181L-47 181Z M50 78L59 78L46 181L40 181Z');
  g.globalAlpha = night * 0.52;
  g.fillStyle = '#322539';
  g.fillRect(-80, 60, 160, 130);
  g.restore();
}
