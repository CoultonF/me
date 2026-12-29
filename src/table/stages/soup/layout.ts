// The arches and large pasta numbers, measured in broth radii.
import { freshReading, type Today } from '../../data/today';
import { trendOf, type Trend } from '../../glucose';
import type { IconName } from '../../icons';
import { clock } from '../../time';

export type Lettered = 'lunch' | 'now' | 'loop';
export type Face = Lettered | 'day' | 'plain';
export type Pose = [x: number, y: number, height: number, angle: number, depth: number];
export interface Label {
  kind: Exclude<Face, 'plain'>;
  icon: IconName;
  text: string;
}
type Glyph = [letter: string, pose: Pose];
type Setting = [x: number, y: number, height: number, angle: number];

const advances = {
  lunch: [0.8, 0.93, 0.95, 0.93, 0.9],
  now: [0.95, 1, 1.12],
  loop: [0.8, 0.97, 0.97, 0.9],
};

function word(face: Lettered): Glyph[] {
  const steps = advances[face],
    h = 0.19;
  let left = (-steps.reduce((sum, w) => sum + w, 0) * h) / 2;
  return steps.map((width, i) => {
    const x = left + (width * h) / 2,
      u = x / 0.4;
    left += width * h;
    const y = (face === 'lunch' ? -0.655 : -0.6) + 0.075 * u * u;
    const turn = Math.atan((0.15 * u) / 0.4) * 0.86 + (i % 2 ? 0.035 : -0.03);
    return [face[i]!.toUpperCase(), [x, y, h, turn, 0.998]];
  });
}

// Keep the hand-set spacing for the three usual shapes.
const single: Setting[] = [
  [-0.271, 0.043, 0.563, 0.036],
  [-0.035, 0.238, 0.435, 0],
  [0.257, 0.043, 0.552, -0.041],
];
const withArrow: Setting[] = [
  [-0.47, -0.016, 0.547, -0.04],
  [-0.182, 0.17, 0.418, 0],
  [0.094, -0.012, 0.56, 0.023],
  [0.526, 0.011, 0.39, -0.01],
];
const double: Setting[] = [
  [-0.382, 0.046, 0.372, -0.05],
  [-0.052, 0.046, 0.373, 0.034],
  [0.182, 0.169, 0.273, 0],
  [0.395, 0.046, 0.388, 0.005],
];

function spacing(text: string, face: Lettered): Setting[] {
  if (/^[17]\.\d$/.test(text) && face !== 'loop') return single;
  if (/^\d\.\d\^$/.test(text)) return withArrow;
  if (/^\d\d\.\d$/.test(text)) return double;
  const widths = Array.from(text, c => (c === '.' ? 0.38 : c === '1' ? 0.65 : c === '^' ? 1.02 : 0.91));
  const total = widths.reduce((a, b) => a + b, 0);
  const height = Math.min(face === 'loop' ? 0.388 : 0.55, 1.36 / total);
  let left = (-total * height) / 2;
  return widths.map((w, i) => {
    const x = left + (w * height) / 2;
    left += w * height;
    const y = face === 'now' ? -0.008 : 0.046;
    if (text[i] === '.') return [x, y + 0.34 * height, height * 0.75, 0];
    if (text[i] === '^') return [x, y, height * 0.74, -0.01];
    return [x, y, height * (i % 2 ? 1.012 : 0.99), i % 2 ? 0.034 : -0.04];
  });
}

function lettering(face: Lettered, value: number, trend: Trend | null = null): Glyph[] {
  const text = String(value) + (trend ? '^' : '');
  const digits = spacing(text, face).map<Glyph>(([x, y, h, a], i) => {
    const letter = text[i]!;
    // The die itself points up and to the right.
    if (letter === '^' && trend) {
      a += ((45 + trend.turn) * Math.PI) / 180;
      if (trend.turn === 0) h = Math.min(h, (0.698 - x) / 0.58);
    }
    if (letter === '4' && x === -0.47) x += 0.009;
    return [letter, [x, y, h, a, 0.998]];
  });
  return [...word(face), ...digits];
}

export function layout({ dial, readings, meals: { lunch }, insulin }: Today) {
  const current = freshReading(readings, dial.now);
  const labels: Label[] = [];
  const needed: string[] = [];
  const main: Record<Lettered, Map<number, Pose>> = { lunch: new Map(), now: new Map(), loop: new Map() };
  function add(face: Lettered, glyphs: Glyph[]) {
    const positions = main[face];
    for (const [letter, pose] of glyphs) {
      let index = needed.findIndex((c, i) => c === letter && !positions.has(i));
      if (index < 0) index = needed.push(letter) - 1;
      positions.set(index, pose);
    }
  }
  if (lunch.units !== null) {
    labels.push({ kind: 'lunch', icon: 'drop', text: `Lunch, ${lunch.units} units of insulin at ${clock(lunch.at)}` });
    add('lunch', lettering('lunch', lunch.units));
  }
  if (current) {
    const trend = trendOf(current.trend);
    const words = `${current.value} millimoles per litre${trend ? ', ' + trend.words : ''}`;
    labels.push({ kind: 'now', icon: 'out', text: `Glucose, ${words} at ${clock(current.at)}` });
    add('now', lettering('now', current.value, trend));
  }
  if (readings.length) labels.push({ kind: 'day', icon: 'wave', text: 'Glucose over the last 24 hours' });
  if (insulin.total > 0 || insulin.byHand.length || insulin.automatic.length || insulin.adjustments.length) {
    labels.push({ kind: 'loop', icon: 'drops', text: `Insulin over the last 24 hours, ${insulin.total} units` });
    add('loop', lettering('loop', insulin.total));
  }
  return { labels, needed, main };
}
