// Both strands start at the tab. Their last 60 units turn under the stitched fold.
import { context2d, createCanvas } from '../../dom';
import type { Canvas } from './drawing';
import type { Die } from './pictures';

function strand(image: HTMLImageElement, front: boolean) {
  const w = image.width / 2,
    h = image.height;
  const strip = createCanvas(w, h);
  const g = context2d(strip);
  g.drawImage(image, front ? 0 : -w, 0);
  for (let y = 0; y < h; y += 4) {
    g.fillStyle = '#0000001c';
    g.fillRect(0, y, w, 1.6);
    g.fillStyle = '#ffffff16';
    g.fillRect(0, y + 1.6, w, 1.2);
  }
  for (let x = 0; x < w; x += 3) {
    g.fillStyle = (x * 7) % 13 > 6 ? '#ffffff0e' : '#00000014';
    g.fillRect(x, 0, 1.6, h);
  }
  for (const x of [0, w - 7]) {
    g.fillStyle = '#00000030';
    g.fillRect(x, 0, 7, h);
    g.fillStyle = '#ffffff22';
    g.fillRect(x || 7, 0, 1.6, h);
  }

  const across = g.createLinearGradient(0, 0, w, 0);
  across.addColorStop(0, front ? '#ffffff20' : '#00000018');
  across.addColorStop(0.5, '#ffffff08');
  across.addColorStop(1, front ? '#00000030' : '#0000003c');
  g.fillStyle = across;
  g.fillRect(0, 0, w, h);
  const along = g.createLinearGradient(0, 0, 0, h);
  along.addColorStop(0, '#00000022');
  along.addColorStop(0.65, '#00000000');
  along.addColorStop(0.89, front ? '#00000022' : '#00000060');
  along.addColorStop(1, '#00000022');
  g.fillStyle = along;
  g.fillRect(0, 0, w, h);

  if (!front) {
    // The front strand crosses this one at twice the hanging angle.
    const x = w / 2 - w / (2 * Math.cos(0.6));
    const rise = 44 * Math.tan(0.6);
    const shade = g.createLinearGradient(x - 44, h - 120 - rise, x + 44, h - 120 + rise);
    shade.addColorStop(0, '#00000000');
    shade.addColorStop(0.5, '#00000059');
    shade.addColorStop(1, '#00000000');
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
  }

  const pattern = g.createPattern(strip, 'repeat-y')!;
  pattern.setTransform(new DOMMatrix().translate(-w / 4, 60).scale(0.5));
  return pattern;
}

type Band = CanvasPattern | string;

function stitch(width: number, band: Band) {
  const fold = createCanvas(2 * width, 92);
  const g = context2d(fold);
  g.scale(2, 2);
  g.translate(width / 2, 0);
  g.beginPath();
  g.roundRect(-width / 2, 0, width, 46, [0, 0, 5, 5]);
  g.clip();
  g.save();
  g.translate(0, -14);
  g.fillStyle = band;
  g.fillRect(-width / 2, 14, width, 46);
  g.restore();
  const roll = g.createLinearGradient(0, 0, 0, 46);
  roll.addColorStop(0, '#00000040');
  roll.addColorStop(0.12, '#ffffff26');
  roll.addColorStop(0.6, '#00000000');
  roll.addColorStop(0.88, '#00000038');
  roll.addColorStop(1, '#00000090');
  g.fillStyle = roll;
  g.fillRect(-width / 2, 0, width, 46);
  g.setLineDash([4, 3]);
  g.lineWidth = 1.2;
  g.strokeStyle = '#ffffff70';
  g.beginPath();
  g.moveTo(-width / 2 + 3, 7);
  g.lineTo(width / 2 - 3, 7);
  g.stroke();
  return fold;
}

export function weave({ ribbon: width, tones, tab }: Die, image: HTMLImageElement | null) {
  const front = image ? strand(image, true) : tones[0]!;
  const back = image ? strand(image, false) : tones[1]!;
  return { front, back, width, tab, fold: tab.behind ? null : stitch(width, front) };
}

export function suspension(
  g: Canvas,
  { front, back, width, tab }: ReturnType<typeof weave>,
  length: number,
  turn: number,
) {
  const lean = 0.3 + Math.sin(turn) * 0.06;
  const scale = Math.abs(Math.cos(turn));
  const foot = (width * scale) / 2 + 9 * Math.abs(Math.sin(turn));
  g.translate(0, tab.y);
  // The cloth twists more at the bar than it does higher up.
  g.beginPath();
  g.moveTo(-foot, 0);
  g.lineTo(foot, 0);
  g.lineTo(foot + length, -length);
  g.lineTo(-foot - length, -length);
  g.clip();
  g.scale(0.5 + 0.5 * scale, 1);
  // Leave only the two strands exposed to the medal's shadow.
  g.beginPath();
  function draw(band: Band, angle: number) {
    g.save();
    g.rotate(angle);
    g.fillStyle = band;
    g.fillRect(-width / 2, -length, width, length + 60);
    g.rect(-width / 2, -length, width, length + 60);
    g.restore();
  }
  draw(back, -lean);
  draw(front, lean);
  g.clip();
}
