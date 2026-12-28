/* Shapes and lettering on the watch. */
import { context2d, createCanvas } from '../../dom';
import { ICONS, type IconName } from '../../icons';

export type Pen = CanvasRenderingContext2D;
export const ORANGE = '#ff762f',
  GREEN = '#54e78a',
  BLUE = '#55bdff',
  YELLOW = '#ffd153';

export function fill(g: Pen, shape: string | Path2D, colour: string) {
  g.fillStyle = colour;
  g.fill(typeof shape === 'string' ? new Path2D(shape) : shape);
}
export function line(g: Pen, shape: string | Path2D, colour: string, width: number) {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.stroke(typeof shape === 'string' ? new Path2D(shape) : shape);
}
export function circle(g: Pen, x: number, y: number, radius: number, colour: string, width?: number) {
  const path = new Path2D();
  path.arc(x, y, radius, 0, 2 * Math.PI);
  if (width) line(g, path, colour, width);
  else fill(g, path, colour);
}
export function box(g: Pen, x: number, y: number, width: number, height: number, radius: number, colour: string) {
  const path = new Path2D();
  path.roundRect(x, y, width, height, radius);
  fill(g, path, colour);
}
export function sheet(width: number, height: number, scale = 2) {
  const g = context2d(createCanvas(width * scale, height * scale));
  g.scale(scale, scale);
  g.lineJoin = g.lineCap = 'round';
  return g;
}
export function label(
  g: Pen,
  text: string,
  x: number,
  y: number,
  size: number,
  weight: number,
  colour = '#fff',
  maxWidth = 310,
) {
  g.font = weight + ' ' + size + 'px Rubik,sans-serif';
  g.fillStyle = colour;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (size > 52) {
    g.lineWidth = size * 0.038;
    g.strokeStyle = g.fillStyle;
    g.strokeText(text, x, y, maxWidth);
  }
  g.fillText(text, x, y, maxWidth);
}

// Solid heads keep the figures legible on the small buttons.
const HEADS: Partial<Record<IconName, [number, number]>> = { run: [15.1, 4.4], walk: [13.2, 3.9], ski: [13.7, 3.7] };
export function symbol(g: Pen, name: IconName, x: number, y: number, size: number, colour: string) {
  g.save();
  g.translate(x, y);
  g.scale(size / 24, size / 24);
  g.translate(-12, -12);
  const { path, solid } = ICONS[name];
  const head = HEADS[name];
  if (solid) fill(g, path, colour);
  else line(g, head ? path.slice(path.indexOf('z') + 1) : path, colour, 2.25);
  if (head) circle(g, head[0], head[1], 2.3, colour);
  g.restore();
}
