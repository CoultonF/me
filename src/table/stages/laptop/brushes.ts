// Rounded shapes and broken brushstrokes shared by the screen, keys and icons.
import { createRandom } from '../../paint';

export function brushes(g: CanvasRenderingContext2D, seed: number) {
  const random = createRandom(seed);
  g.lineJoin = g.lineCap = 'round';

  function shape(colour: string, outline: string | Path2D, width = 0) {
    const path = typeof outline === 'string' ? new Path2D(outline) : outline;
    if (width) {
      g.lineWidth = width;
      g.strokeStyle = colour;
      g.stroke(path);
    } else {
      g.fillStyle = colour;
      g.fill(path);
    }
  }

  function box(colour: string, x: number, y: number, width: number, height: number, radius = 0) {
    const path = new Path2D();
    path.roundRect(x, y, width, height, radius);
    shape(colour, path);
  }

  function dot(colour: string, x: number, y: number, radius: number, height = radius) {
    const path = new Path2D();
    path.ellipse(x, y, radius, height, 0, 0, 6.284);
    shape(colour, path);
  }

  function polygon(colour: string, points: number[]) {
    const path = new Path2D();
    path.moveTo(points[0]!, points[1]!);
    for (let i = 2; i < points.length; i += 2) path.lineTo(points[i]!, points[i + 1]!);
    path.closePath();
    shape(colour, path);
  }

  // Break the edge of each long brushstroke into successively smaller strokes.
  function rough(colour: string, points: number[], amount: number) {
    const path = new Path2D();
    function edge(x: number, y: number, endX: number, endY: number, spread: number) {
      if (Math.hypot(endX - x, endY - y) < 5 || spread < 0.22) {
        path.lineTo(endX, endY);
        return;
      }
      const midX = (endX + x) * 0.5 + (random() - 0.5) * spread;
      const midY = (endY + y) * 0.5 + (random() - 0.5) * spread;
      edge(x, y, midX, midY, spread * 0.77);
      edge(midX, midY, endX, endY, spread * 0.77);
    }
    path.moveTo(points[0]!, points[1]!);
    for (let i = 2; i < points.length; i += 2) edge(points[i - 2]!, points[i - 1]!, points[i]!, points[i + 1]!, amount);
    path.closePath();
    shape(colour, path);
  }

  return { g, random, shape, box, dot, polygon, rough };
}

export type Brushes = ReturnType<typeof brushes>;
