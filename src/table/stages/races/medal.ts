// The swinging medal, including the ribbed edge and the light across it.
import type { Light } from '../../day';
import type { Race } from '../../data/races';
import { clamp, ease, lerp } from '../../math';
import { rgb, tint } from '../../paint';
import { coin, contour, type Stamp } from './coin';
import { designFor } from './designs';
import { ribbon, fold, suspension } from './ribbon';
import { type Canvas, arc, box, fill, ink, pi, transform } from './drawing';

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

export function createMedal(race: Race) {
  const design = designFor(race);
  const stamp: Stamp = { race, design, rim: contour(design.die) };
  return {
    ...stamp,
    ribbon: ribbon(design),
    mini: coin(stamp, false, 168),
    faces: new Map<boolean, HTMLCanvasElement>(),
  };
}

export type Medal = ReturnType<typeof createMedal>;

function surface(medal: Medal, back: boolean, { span, ratio }: Layout) {
  let face = medal.faces.get(back);
  if (!face) {
    face = coin(medal, back, Math.round(clamp(span * 1.5 * ratio, 540, 1200)));
    medal.faces.set(back, face);
  }
  return face;
}

export function placeButton(button: HTMLButtonElement, x: number, y: number, w: number, h: number) {
  const s = button.style;
  s.width = w + 'px';
  s.height = h + 'px';
  s.left = x - w / 2 + 'px';
  s.top = y - h / 2 + 'px';
}

function reflect(g: Canvas, { design: { alloy }, rim }: Medal, shift: number, light: Light) {
  const sunlight = rgb(
    light.key.map(function (v, j) {
      return 0.44 + v * 0.52 + [0.22, 0.15, 0.08][j]! * light.lamp;
    }),
  );
  g.save();
  g.clip(rim);
  g.translate(shift, 0);
  g.globalAlpha *= 0.085;
  fill(g, sunlight, 'M-168 -231L-73 -231L166 226L85 226ZM-55 -231L-36 -231L194 226L181 226Z');
  g.globalAlpha *= 1.5;
  ink(g, sunlight, 8, 'M-76 -233L160 233');
  g.restore();
  const angle = 3.99 + shift * 0.006;
  ink(g, alloy[5], 3, arc(0, 0, 178, angle - 0.17, angle + 0.17));
  ink(g, sunlight, 2, arc(0, 0, 131, angle - 0.12, angle + 0.12));
  ink(g, alloy[5], 4, arc(0, 0, 184, angle + pi - 0.1, angle + pi + 0.1));
}

// Extrude the actual die along the turning axis. A narrow ribbed strip
// remains visible between the front and the back even precisely edge-on.
function edge(g: Canvas, { design: { alloy }, rim }: Medal, scale: number, side: number) {
  const sheen = g.createLinearGradient(0, -211, 0, 215);
  [1, 2, 4, 5, 3, 2, 1, 3, 4, 2, 0].forEach(function (t, j) {
    sheen.addColorStop(j / 10, alloy[t]!);
  });
  g.save();
  g.translate(-side, 0);
  g.scale(scale, 1);
  fill(g, alloy[0], rim);
  for (let j = 0; j < 9; j++) {
    g.translate(side / (scale * 4.5), 0);
    fill(g, sheen, rim);
  }
  g.restore();
  g.save();
  g.translate(-side, 0);
  g.scale(scale, 1);
  g.clip(rim);
  for (let j = -210; j < 220; j += 7) {
    box(g, '#4c261c59', -225, j, 450, 1.7);
    box(g, '#fff7da45', -225, j + 2, 450, 1.3);
  }
  g.restore();
}

export function drawMedal(
  g: Canvas,
  medal: Medal,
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
  let diameter = span * medal.design.size,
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
    scale = Math.max(0.012, Math.abs(view));
  transform(g, x, y, -tilt, scaleFactor);
  g.globalAlpha = Math.min(1, opening * 3);
  g.save();
  g.translate(0, 50 * (1 - opening));
  g.globalAlpha *= ease((opening - 0.07) * 1.6) * ease((1 - progress) * 5);
  g.scale(0.5 + 0.5 * scale, 1);
  suspension(g, medal.ribbon, (y + height * 0.33) / scaleFactor, turn);
  g.restore();
  const offset = 9 * Math.sin(turn) * (view < 0 ? -1 : 1);
  if (scale < 0.997) edge(g, medal, scale, offset);
  g.translate(offset, 0);
  g.scale(scale, 1);
  const face = surface(medal, view < 0, layout);
  g.drawImage(face, -240, -240, 480, 480);
  fold(g, medal.ribbon);
  reflect(g, medal, clamp(Math.sin(turn) * 370 + tilt * 680 + light.direction[0] * 72 - 58, -410, 410), light);
  if (light.night > 0.01) {
    g.save();
    g.clip(medal.rim);
    g.translate(-225, -225);
    tint(g, 450, 450, light);
    g.restore();
  }
  g.restore();
}
