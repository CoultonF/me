// Brushes for the food, enamel and place setting, in the drawing's own coordinates.
import { createRandom } from '../../paint';

export const circle = 2 * Math.PI;

export type Brushes = ReturnType<typeof brushes>;

export function brushes(g: CanvasRenderingContext2D, seed = 23) {
  g.lineCap = g.lineJoin = 'round';
  const random = createRandom(seed);
  const between = (low: number, high: number) => low + (high - low) * random();
  const pick = (colours: string[]) => colours[Math.floor(random() * colours.length)]!;

  function at(x: number, y: number, turn: number, scale: number, paint: () => void) {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.scale(scale, scale);
    paint();
    g.restore();
  }

  function line(colour: string, width: number, shape?: Path2D) {
    g.strokeStyle = colour;
    g.lineWidth = width;
    if (shape) g.stroke(shape);
    else g.stroke();
  }

  function path(colour: string, outline: string, width?: number) {
    const shape = new Path2D(outline);
    if (width) line(colour, width, shape);
    else {
      g.fillStyle = colour;
      g.fill(shape);
    }
  }

  function oval(colour: string, x: number, y: number, rx: number, ry = rx, turn = 0) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, turn, 0, circle);
    g.fillStyle = colour;
    g.fill();
  }

  function arc(colour: string, x: number, y: number, radius: number, from: number, to: number, width: number) {
    g.beginPath();
    g.arc(x, y, radius, from, to);
    line(colour, width);
  }

  function rough(colour: string, x: number, y: number, rx: number, ry: number, jitter: number, steps = 22) {
    g.beginPath();
    for (let i = 0; i < steps; i++) {
      const angle = (i * circle) / steps,
        scale = 1 + between(-jitter, jitter);
      g.lineTo(x + rx * scale * Math.cos(angle), y + ry * scale * Math.sin(angle));
    }
    g.closePath();
    g.fillStyle = colour;
    g.fill();
  }

  function flakes(count: number, x: number, y: number, rx: number, ry: number, colours: string[], size: number) {
    for (let i = 0; i < count; i++) {
      const angle = between(0, circle),
        distance = Math.sqrt(random());
      oval(
        pick(colours),
        x + rx * distance * Math.cos(angle),
        y + ry * distance * Math.sin(angle),
        size * between(0.4, 1.9),
        size * between(0.26, 0.7),
        between(-Math.PI, Math.PI),
      );
    }
  }

  return { g, between, pick, at, line, path, oval, arc, rough, flakes };
}
