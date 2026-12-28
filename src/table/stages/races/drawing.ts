// Shapes shared by the stamped metal, enamel and wood.
export type Canvas = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
type Shape = string | Path2D;
export const pi = Math.PI,
  tau = 2 * pi;
export const cream = '#fff1ce';

function path(p: Shape) {
  return typeof p === 'string' ? new Path2D(p) : p;
}

export function fill(g: Canvas, colour: Paint, p: Shape) {
  g.fillStyle = colour;
  g.fill(path(p));
}

export function ink(g: Canvas, colour: Paint, width: number, p: Shape) {
  g.lineWidth = width;
  g.strokeStyle = colour;
  g.stroke(path(p));
}

export function box(g: Canvas, colour: Paint, x: number, y: number, w: number, h: number) {
  g.fillStyle = colour;
  g.fillRect(x, y, w, h);
}

export function oval(x: number, y: number, a: number, b = a) {
  const p = new Path2D();
  p.ellipse(x, y, a, b, 0, 0, tau);
  return p;
}

export function dot(g: Canvas, colour: Paint, x: number, y: number, a: number, b = a) {
  fill(g, colour, oval(x, y, a, b));
}

export function round(x: number, y: number, w: number, h: number, r: number) {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
}

export function arc(x: number, y: number, r: number, start: number, end: number) {
  const p = new Path2D();
  p.arc(x, y, r, start, end);
  return p;
}

export function transform(g: Canvas, x: number, y: number, angle: number, sx: number, sy = sx) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(sx, sy);
}
