// The swinging medal and the light across it.
import type { Light } from '../../day';
import { context2d, createCanvas } from '../../dom';
import { ease, lerp } from '../../math';
import { rgb } from '../../paint';
import { type Canvas, transform } from './drawing';
import { engrave } from './engraving';
import type { Pendant } from './pictures';
import { suspension } from './ribbon';

export interface Layout {
  width: number;
  height: number;
  span: number;
  cy: number;
  ratio: number;
}

export interface Origin {
  x: number;
  y: number;
  d: number;
}

export interface Pose {
  angle: number;
  twist: number;
}

function polish(g: Canvas, colours: string[], height: number) {
  const sheen = g.createLinearGradient(0, -height, 0, height);
  [0, 1, 2, 1, 0, 1, 2, 1, 0, 2, 1].forEach((tone, i) => sheen.addColorStop(i / 10, colours[tone]!));
  return sheen;
}

function surface(medal: Pendant, back: boolean, { span, ratio }: Layout) {
  const face = back ? medal.back : medal.front;
  const pixels = Math.round((span * medal.size * ratio * 480) / 404);
  if (face.canvas?.width === pixels) return face.canvas;
  const canvas = createCanvas(pixels, pixels);
  const g = context2d(canvas);
  g.imageSmoothingQuality = 'high';
  g.translate(pixels / 2, pixels / 2);
  g.scale(pixels / 480, pixels / 480);
  if (face.image) g.drawImage(face.image, -240, -240, 480, 480);
  else {
    g.clip(back ? medal.reverse : medal.rim, 'evenodd');
    if (!back && medal.minis) g.drawImage(medal.minis, medal.cell * 200, 36, 200, 200, -240, -240, 480, 480);
    else {
      g.fillStyle = polish(g, medal.die.edge, 240);
      g.fillRect(-240, -240, 480, 480);
    }
  }
  engrave(g, medal, back);
  face.canvas = canvas;
  return canvas;
}

export function placeButton(button: HTMLButtonElement, x: number, y: number, w: number, h: number) {
  const s = button.style;
  s.width = w + 'px';
  s.height = h + 'px';
  s.left = x - w / 2 + 'px';
  s.top = y - h / 2 + 'px';
}

function reflect(g: Canvas, rim: Path2D, shift: number, light: Light) {
  const sunlight = rgb(light.key.map(v => 0.55 + 0.45 * v));
  const shine = g.createLinearGradient(shift - 120, 60, shift + 120, -60);
  shine.addColorStop(0, 'transparent');
  shine.addColorStop(0.38, sunlight);
  shine.addColorStop(0.52, 'transparent');
  shine.addColorStop(0.6, sunlight);
  shine.addColorStop(0.66, 'transparent');
  g.save();
  g.clip(rim, 'evenodd');
  g.globalCompositeOperation = 'soft-light';
  g.globalAlpha *= 0.48;
  g.fillStyle = shine;
  g.fillRect(-240, -240, 480, 480);
  g.restore();
}

// A stroke flattened vertically sweeps every contour (holes too) across the
// thickness of the die. At a quarter turn only the stroke is left.
function edge(g: Canvas, medal: Pendant, view: number, thickness: number) {
  const outline = new Path2D();
  outline.addPath(medal.rim, new DOMMatrix().scale(view, 20));
  g.save();
  g.scale(1, 1 / 20);
  g.lineJoin = 'round';
  g.lineWidth = thickness;
  g.strokeStyle = medal.die.edge[0]!;
  g.stroke(outline);
  g.lineWidth *= 0.86;
  g.strokeStyle = polish(g, medal.die.edge, 240 * 20);
  g.stroke(outline);
  g.restore();
}

export function drawMedal(
  g: Canvas,
  medal: Pendant,
  layout: Layout,
  light: Light,
  pose: Pose,
  progress: number,
  side: number,
  opening: number,
  from: Origin,
  grip: HTMLButtonElement | null,
) {
  const { width, height, span, cy } = layout;
  const { twist: turn } = pose;
  let tilt = pose.angle;
  let diameter = span * medal.size,
    x = width / 2,
    y = cy;
  const reach = cy + height * 0.19,
    shift = progress * side;
  tilt += shift * 0.58;
  x += Math.sin(tilt) * reach + shift * (width * 0.53 + diameter * 0.62 - reach * 0.54);
  y -= (1 - Math.cos(tilt)) * reach;
  if (opening < 1) {
    x = lerp(from.x, x, opening);
    y = lerp(from.y, y, opening);
    tilt += (1 - opening) * 0.32;
    diameter = lerp(from.d, diameter, opening);
  }
  if (grip) {
    const hit = Math.max(44, diameter * 0.96);
    placeButton(grip, x, y, hit, hit);
  }
  if (x + diameter < 0 || x - diameter > width || diameter <= 0.1) return;
  const scaleFactor = diameter / 404,
    view = Math.cos(turn),
    scale = Math.abs(view);
  transform(g, x, y, -tilt, scaleFactor);
  g.globalAlpha = Math.min(1, opening * 3);
  g.save();
  g.globalAlpha *= ease((opening - 0.07) * 1.6) * ease((1 - progress) * 5);
  const poseTransform = g.getTransform();
  suspension(g, medal.ribbon, (Math.hypot(width, height) * 2) / scaleFactor + 480, turn);
  g.setTransform(poseTransform);
  const back = view < 0;
  const offset = 9 * Math.sin(turn) * (back ? -1 : 1);
  g.globalCompositeOperation = 'source-atop';
  g.translate(offset + 9, 14);
  g.scale(view, 1);
  g.drawImage(medal.shadow, -280, -280, 560, 560);
  g.restore();
  if (Math.abs(offset) > 0.1) edge(g, medal, view, 2 * Math.abs(offset));
  if (scale > 0.001) {
    g.translate(offset, 0);
    g.scale(scale, 1);
    g.drawImage(surface(medal, back, layout), -240, -240, 480, 480);
    const shift = Math.sin(turn) * 370 + tilt * 680 + light.direction[0] * 72 - 58;
    reflect(g, back ? medal.reverse : medal.rim, shift, light);
    const { fold, width, tab } = medal.ribbon;
    if (fold) g.drawImage(fold, -width / 2, tab.y - 46, width, 46);
  }
  g.restore();
}
