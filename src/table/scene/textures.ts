/* Grain, wood and the gold leaf sign on the glass. */
import { createRandom, wood, type Random } from '../paint';
import { context2d, createCanvas } from '../dom';
import { clamp, ease } from '../math';

const SIDE = 256;
function lattice(random: Random, columns: number, rows: number) {
  const values = Array.from({ length: columns * rows }, random);
  const value = (x: number, y: number) => values[(y % rows) * columns + (x % columns)]!;
  return (x: number, y: number) => {
    x *= columns / SIDE;
    y *= rows / SIDE;
    const left = Math.floor(x),
      top = Math.floor(y),
      u = ease(x - left),
      v = ease(y - top);
    const a = value(left, top),
      b = value(left + 1, top),
      c = value(left, top + 1),
      d = value(left + 1, top + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

export function noise() {
  const random = createRandom(7);
  function layers(contrast: number, ...grids: [number, number, number][]) {
    const samples = grids.map(([columns, rows, weight]) => ({ sample: lattice(random, columns, rows), weight }));
    return (x: number, y: number) => {
      let sum = 0;
      for (const { sample, weight } of samples) sum += sample(x, y) * weight;
      return 255 * clamp((sum - 0.5) * contrast + 0.5, 0, 1);
    };
  }
  const broad = layers(1.7, [4, 4, 0.5], [9, 9, 0.27], [21, 21, 0.15], [50, 50, 0.08]);
  const fine = layers(1.7, [6, 6, 0.45], [13, 13, 0.3], [31, 31, 0.25]);
  const streaks = layers(1.8, [3, 40, 0.5], [6, 90, 0.3], [12, 128, 0.2]);
  const pixels = new Uint8Array(SIDE * SIDE * 4);
  for (let y = 0, i = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      pixels[i++] = broad(x, y);
      pixels[i++] = fine(x, y);
      pixels[i++] = 255 * random();
      pixels[i++] = streaks(x, y);
    }
  return pixels;
}

export function boards(width: number, height: number, scale: number) {
  const canvas = createCanvas(width, height);
  wood(context2d(canvas), width, height, scale, 21);
  return canvas;
}

export function sign() {
  const canvas = createCanvas(1024, 512),
    g = context2d(canvas);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 1024, 512);
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.globalCompositeOperation = 'lighter';
  function arch(text: string, width: number, y: number, bend: number, tracking: number) {
    const letters = [...text];
    let size = 200;
    for (let i = 0; i < 3; i++) {
      g.font = `700 ${size}px Rubik, sans-serif`;
      const measured =
        letters.reduce((total, letter) => total + (g.measureText(letter).width + tracking * size), 0) - tracking * size;
      size *= width / measured;
    }
    g.font = `700 ${size}px Rubik, sans-serif`;
    let x = -width / 2;
    return letters.map(letter => {
      const advance = g.measureText(letter).width;
      const centre = x + advance / 2,
        t = centre / 512;
      x += advance + tracking * size;
      return { letter, x: 512 + centre, y: y + bend * t * t, angle: Math.atan2(2 * bend * t, 512), font: g.font };
    });
  }
  const letters = [...arch('COULTON', 950, 196, 66, 0.055), ...arch('FRASER', 806, 462, 0, 0.06)];
  // Green stores the painted edge and its shadow, red the gilding.
  g.strokeStyle = '#00ff00';
  g.lineWidth = 11;
  g.fillStyle = '#ff0000';
  for (const { letter, x, y, angle, font } of letters) {
    g.font = font;
    for (let i = 0; i <= 9; i++) {
      g.save();
      if (i < 9) g.translate(x - i * 0.9, y + i);
      else g.translate(x, y);
      g.rotate(angle);
      if (i < 9) g.strokeText(letter, 0, 0);
      else g.fillText(letter, 0, 0);
      g.restore();
    }
  }
  return canvas;
}
