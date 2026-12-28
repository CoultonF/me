/* The paper layers and the brush strokes shared by the landscape and the walkers. */
import { context2d } from '../dom';
import { DAY, type Dial } from '../time';

export function layout(root: HTMLElement, dial: Dial) {
  const width = root.clientWidth;
  const height = root.clientHeight;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const scale = height >= 140 ? 1.5 : height >= 112 && width > 690 ? 1.25 : 1;
  const badge = scale > 1.3 ? 38 : scale > 1 ? 34 : height < 96 ? 28 : 31;
  const pad = Math.ceil(36 * scale + badge / 2 + 22);
  const xAt = (at: number) => (width * dial.along(at)) / DAY;
  root.style.setProperty('--badge', badge + 'px');
  return { width, height, scale, badge, pad, ratio, xAt };
}

export type Layout = ReturnType<typeof layout>;

export function layer(canvas: HTMLCanvasElement, { width, height, pad, ratio }: Layout) {
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round((height + pad) * ratio);
  canvas.style.height = `calc(100% + ${pad}px)`;
  const g = context2d(canvas);
  g.scale(ratio, ratio);
  g.translate(0, pad);
  g.lineCap = g.lineJoin = 'round';
  return g;
}

export function brushes(g: CanvasRenderingContext2D) {
  function path(points: number[]) {
    g.beginPath();
    g.moveTo(points[0]!, points[1]!);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i]!, points[i + 1]!);
  }
  function fill(colour: string) {
    g.fillStyle = colour;
    g.fill();
  }
  function poly(colour: string, points: number[]) {
    path(points);
    fill(colour);
  }
  function line(colour: string, width: number, points: number[]) {
    path(points);
    g.lineWidth = width;
    g.strokeStyle = colour;
    g.stroke();
  }
  function oval(colour: string, x: number, y: number, a: number, b = a, rotation = 0) {
    g.beginPath();
    g.ellipse(x, y, a, b, rotation, 0, Math.PI * 2);
    fill(colour);
  }
  function rect(colour: string, x: number, y: number, width: number, height: number) {
    g.fillStyle = colour;
    g.fillRect(x, y, width, height);
  }
  return { path, fill, poly, line, oval, rect };
}
