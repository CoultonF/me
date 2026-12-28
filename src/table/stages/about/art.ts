/* The mountain print, timber rails and paper backing under the brass fittings. */
import type { Light } from '../../day';
import { context2d, createCanvas } from '../../dom';
import { createRandom, grain, rgb, tint } from '../../paint';

export const WIDTH = 360;
export const HEIGHT = 456;

function backing(g: CanvasRenderingContext2D, print: HTMLImageElement) {
  const random = createRandom(940);
  function path(data: string, fill: string | null, line?: string, pen = 1) {
    const shape = new Path2D(data);
    if (fill) {
      g.fillStyle = fill;
      g.fill(shape);
    }
    if (line) {
      g.lineWidth = pen;
      g.strokeStyle = line;
      g.stroke(shape);
    }
  }
  function dot(x: number, y: number, r: number, colour: string) {
    g.fillStyle = colour;
    g.beginPath();
    g.arc(x, y, r, 0, 6.284);
    g.fill();
  }
  function place(x: number, y: number, degrees: number) {
    g.save();
    g.translate(x, y);
    g.rotate((degrees * Math.PI) / 180);
  }
  function scrap(x: number, y: number, width: number, height: number, degrees: number, colour: string, depth = 0) {
    place(x, y, degrees);
    const shape = new Path2D();
    shape.moveTo(0, 0);
    for (let t = 4; t < width; t += 5) shape.lineTo(t, random() * 0.9);
    for (let t = 0; t < height; t += 2) shape.lineTo(width - random() * 2, t);
    for (let t = width; t > 0; t -= 6) shape.lineTo(t, height - random() * 1.1);
    for (let t = height; t > 0; t -= 2) shape.lineTo(random() * 2, t);
    shape.closePath();
    if (depth) {
      g.translate(1.5, depth);
      g.fillStyle = '#48271363';
      g.fill(shape);
      g.translate(-1.5, -depth);
    }
    g.fillStyle = colour;
    g.fill(shape);
    g.restore();
  }
  function screw(x: number, y: number, radius: number) {
    dot(x + 0.4, y + 1, radius + 0.6, '#4d2c17');
    dot(x, y, radius, '#a77239');
    dot(x - 0.4, y - 0.6, radius * 0.86, '#f8d27f');
    place(x, y, random() * 140);
    g.fillStyle = '#53321d';
    g.fillRect(-radius * 0.8, -0.7, 1.6 * radius, 1.45);
    g.restore();
  }
  function tab(x: number, y: number, degrees: number) {
    place(x, y, degrees);
    const edge = 'M0 -6.3 L26 -5 Q34 -4 32 3 Q31 6 26 6 L0 6 Q-9 6 -7 -2 Q-6 -6 0 -6Z';
    g.translate(1, 3);
    path(edge, '#321d18a6');
    g.translate(-1, -3);
    path(edge, '#49352b');
    path('M0 -6 L26 -5 Q32 -5 32 0 L21 0 L14 -1 L4 3 L-6 1 Q-8 -5 0 -6', '#8a6744');
    path('M-5 -4 L0 -6 L26 -5 L30 -4 L2 -4Z', '#e6bb77');
    screw(0, 0, 4.2);
    g.restore();
  }
  g.drawImage(print, 0, 0, WIDTH, HEIGHT);
  g.fillStyle = '#3b180e';
  g.fillRect(20, 20, 320, 416);
  scrap(21, 21, 318, 414, 0, '#d5a56e');
  // A faded ring and some foxing.
  g.save();
  g.beginPath();
  g.rect(23, 22, 314, 411);
  g.clip();
  for (let i = 0; i < 62; i++) {
    g.beginPath();
    g.arc(314 + random() * 2, 332 + random(), 34 + random() * 3, 1.4 + random(), 4 + random());
    g.strokeStyle = '#9e4a1408';
    g.lineWidth = random() * 1.5;
    g.stroke();
  }
  for (let i = 0; i < 800; i++) {
    dot(22 + random() * 316, 23 + random() * 409, 0.12 + random() * random() * 0.85, i % 2 ? '#75371530' : '#fff4d945');
  }
  dot(310, 271, 3.3, '#90420f42');
  dot(317, 264, 1.4, '#90420f47');
  dot(36, 198, 6.4, '#8a4b1a2b');
  g.restore();
  scrap(34, 19, 421, 20, 90.3, '#b57a41d1');
  scrap(347, 15, 424, 22, 90.3, '#c78d51df');
  scrap(12, 15, 334, 18, -0.4, '#dcaa6bdf');
  scrap(16, 423, 329, 18, 0.3, '#c18a50ed');
  // Sawtooth hanger, folded out of a narrow strip of brass.
  place(180, 29, -1);
  let teeth = 'M-47 -8 H46 L49 -6 V6 L47 8 H31 L27 4';
  for (let i = 27; i > -27; i -= 9) teeth += 'l-4.5 5 -4.5 -5';
  teeth += 'L-31 8 H-47 L-49 6 V-6Z';
  g.translate(1, 4);
  path(teeth, '#5927089e');
  g.translate(-1, -4);
  path(teeth, '#b87c31', '#784419', 1);
  path('M-47 -8 H46 L48 -6 H-49Z M-31 -7 H30 L27 0 H-30Z', '#ffe497');
  path('M-27 -4 H-9 L-16 4 L-22 7 L-27 4Z M7 -4 H24 L14 6 L9 4 L2 6Z', '#f5c15b');
  path('M-32 -6 L-30 8 L-35 8Z M32 -6 L35 8 L31 8Z', '#71431e');
  screw(-40, 0, 4.1);
  screw(40, 0, 4.1);
  g.restore();
  tab(12, 178, -7);
  tab(348, 177, 187);
  scrap(45, 265, 270, 73, -1.1, '#fff4d6', 3);
  scrap(35, 269, 48, 15, -22, '#eed298cc');
  scrap(281, 325, 40, 14, -24, '#efcd8bcb');
  path('M65 309 Q124 306 181 306 L297 303', null, '#a4653f77', 0.85);
  path('M49 78 L41 74 M53 71 L46 62 M61 67 L59 58', null, '#653a22b0', 2);
  path('M276 390 Q292 391 302 386 M271 388 L282 388 M62 389 Q76 392 90 388 M70 393 L80 393', null, '#713c2399', 1.1);
}

function rail(print: HTMLImageElement) {
  const edge = createCanvas(145, 1140);
  const g = context2d(edge);
  g.drawImage(print, 4, 36, 53, 1068, 0, 0, 145, 1140);
  const random = createRandom(144);
  for (let i = 0; i < 110; i++) {
    const x = random() * 145;
    const y = random() * 1310 - 170;
    g.lineWidth = 0.5 + random() * 2;
    g.strokeStyle = random() > 0.42 ? '#4b20152e' : '#ffba6727';
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + 6, y + 36, x - 7, y + 116, x, y + random() * 140 + 120);
    g.stroke();
  }
  g.fillStyle = '#ffd38b77';
  g.fillRect(0, 0, 4, 1140);
  g.fillStyle = '#381d185e';
  g.fillRect(130, 0, 16, 1140);
  grain(g, 145, 1140, 0.31);
  return edge;
}

export function createPaint(print: HTMLImageElement) {
  const front = createCanvas(900, 1140);
  const face = context2d(front);
  face.drawImage(print, 0, 0);
  grain(face, 900, 1140, 0.22);

  const back = createCanvas(900, 1140);
  const board = context2d(back);
  board.scale(2.5, 2.5);
  backing(board, print);
  board.resetTransform();
  grain(board, 900, 1140, 0.42);

  const layers: { source: HTMLCanvasElement; g: CanvasRenderingContext2D }[] = [];
  function layer(source: HTMLCanvasElement, side?: string) {
    const canvas = createCanvas(source.width, source.height);
    canvas.classList.add('paint');
    if (side) canvas.classList.add(side);
    canvas.setAttribute('aria-hidden', 'true');
    layers.push({ source, g: context2d(canvas) });
    return canvas;
  }

  // Repaint the frame when the light changes, leaving the portrait untouched.
  let previous = '';
  function light(frame: HTMLElement, light: Light) {
    const { room, key, lamp, night } = light;
    const signature = [...room, ...key, lamp].map(value => Math.round(value * 30)).join(',');
    if (signature === previous) return;
    previous = signature;
    for (const { source, g } of layers) {
      g.drawImage(source, 0, 0);
      tint(g, source.width, source.height, light);
    }
    frame.style.setProperty('--paper', rgb([1, 0.99 - 0.17 * night, 0.94 - 0.315 * night]));
    frame.style.setProperty('--small', rgb([0.396 - 0.3 * night, 0.231 - 0.19 * night, 0.165 - 0.12 * night]));
  }
  const edge = rail(print);
  return { front: layer(front), back: layer(back), left: layer(edge, 'left'), right: layer(edge, 'right'), light };
}
