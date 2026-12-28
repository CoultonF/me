// Shapes for the walnut tray and the hanging medal.
export type Canvas = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
type Shape = string | Path2D;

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

export function dot(g: Canvas, colour: Paint, x: number, y: number, a: number, b = a) {
  const p = new Path2D();
  p.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
  fill(g, colour, p);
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

export function transform(g: Canvas, x: number, y: number, angle: number, scale = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale, scale);
}
