// Brushes for the machine and the table.
export const TAU = Math.PI * 2;
export type Context = CanvasRenderingContext2D;

export function brushes(g: Context) {
  function fill(colour: string, path: string) {
    g.fillStyle = colour;
    g.fill(new Path2D(path));
  }
  function oval(colour: string, x: number, y: number, w: number, h = w, angle = 0) {
    g.fillStyle = colour;
    g.beginPath();
    g.ellipse(x, y, w, h, angle, 0, TAU);
    g.fill();
  }
  function arc(colour: string, x: number, y: number, w: number, h: number, start: number, end: number, weight: number) {
    g.strokeStyle = colour;
    g.lineWidth = weight;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, start, end);
    g.stroke();
  }
  function move(x: number, y: number, angle = 0) {
    g.save();
    g.translate(x, y);
    if (angle) g.rotate(angle);
  }
  return { fill, oval, arc, move };
}
