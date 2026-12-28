// A walnut tray with a hollow for each medal and room for one more.
import { context2d, createCanvas } from '../../dom';
import { createRandom, grain } from '../../paint';
import { placeButton, type Medal } from './medal';
import { type Canvas, arc, dot, transform, fill, ink, round } from './drawing';

function walnut(b: Canvas, w: number, h: number, slots: Point[], pitch: number) {
  const rand = createRandom(243);
  const outer = round(1, 1, w - 2, h - 12, 16),
    inner = round(9, 9, w - 18, h - 28, 10);
  fill(b, '#3a201b', round(1, 8, w - 2, h - 9, 16));
  fill(b, '#693725', round(2, 6, w - 4, h - 9, 16));
  fill(b, '#8f5534', outer);
  ink(b, '#4e2c21', 2, outer);
  b.save();
  b.clip(outer);
  for (let j = 0; j < h * 2; j++) {
    const x = rand() * w - w * 0.28,
      y = rand() * h,
      n = rand() * w * 0.63;
    ink(
      b,
      rand() > 0.52 ? '#71341e81' : '#e69c5a58',
      0.5 + rand() * 1.8,
      'M' + x + ' ' + y + 'q' + n * 0.34 + ' ' + (rand() * 7 - 3) + ' ' + n + ' 0',
    );
  }
  ink(b, '#d99556', 4, outer);
  ink(b, '#50291e', 2, inner);
  fill(b, '#582e21', inner);
  b.clip(inner);
  fill(b, '#754028', round(9, 15, w - 18, h - 31, 10));
  for (let j = 0; j < 115; j++) {
    const y = rand() * h,
      x = rand() * w - w * 0.18,
      n = rand() * w * 0.58;
    ink(
      b,
      rand() > 0.4 ? '#3f191738' : '#eea65642',
      rand() * 2 + 0.4,
      'M' + x + ' ' + y + 'q' + n * 0.61 + ' ' + (rand() * 6 - 3) + ' ' + n + ' -1',
    );
  }
  for (const p of slots) {
    const r = pitch * 0.429;
    dot(b, '#bf7946', p.x, p.y + 1.8, r + 1, r * 0.94);
    dot(b, '#3e201b', p.x, p.y, r + 1, r * 0.94);
    dot(b, '#552a1d', p.x, p.y + 2, r - 1, r * 0.89);
    dot(b, '#663523', p.x, p.y + 4, r - 3, r * 0.78);
    ink(b, '#431f1a', 1, arc(p.x, p.y + 1, r - 3.3, 3.3, 5.8));
  }
  b.restore();
  ink(b, '#e3a56a', 1.5, 'M14 2L' + w * 0.52 + ' 2M17 ' + (h - 12) + 'H' + (w - 18));
  ink(b, '#44261b', 1.6, 'M6 ' + (h - 10) + 'L16 ' + (h - 4) + 'H' + (w - 18));
  b.save();
  b.clip(outer);
  grain(b, w, h, 0.3);
  b.restore();
}

interface Point {
  x: number;
  y: number;
}

function tuck(g: Canvas, medal: Medal, { x, y }: Point, pitch: number) {
  const diameter = pitch * (0.39 + medal.design.size * 0.61),
    width = pitch * 0.34;
  transform(g, x, y + pitch * 0.059, medal.design.angle, 1);
  dot(g, '#29121899', 2, 3, diameter * 0.48, diameter * 0.418);
  for (const side of [-1, 1]) {
    transform(g, 0, -diameter * 0.24, side * 0.54, side, 1);
    g.drawImage(medal.ribbon, 0, 500, 156, 204, -width / 2, -width * 1.04, width, width * 1.23);
    fill(g, '#2b102542', `M${-width / 2} ${-width * 0.8}l${width} ${width * 0.23}v${width * 0.52}h-${width}Z`);
    g.restore();
  }
  g.drawImage(medal.mini, -diameter / 2, -diameter * 0.47, diameter, diameter * 0.94);
  g.restore();
}

export function layTray(
  tray: HTMLCanvasElement,
  medals: Medal[],
  buttons: HTMLButtonElement[],
  width: number,
  height: number,
  ratio: number,
) {
  const hollows = Math.max(2, medals.length + 1);
  const capacity = Math.max(1, Math.floor((width - 42) / 44));
  const rows = Math.ceil(hollows / capacity);
  const columns = Math.ceil(hollows / rows);
  const pitch = Math.max(
    44,
    Math.min((width - 42) / columns, rows > 1 ? Math.min(72, (height * 0.36) / rows) : Math.min(100, height * 0.153)),
  );
  const depth = pitch * 1.075;
  const w = Math.round(pitch * columns + 22),
    h = Math.round(depth * rows + 36);
  const left = Math.round((width - w) / 2);
  const top = Math.round(height - h - Math.min(height * 0.039, Math.max(9, (width - 330) * 0.19)));

  // Centre each row, putting any extra hollows in the lower rows.
  const slots: Point[] = [];
  for (let row = 0; row < rows; row++) {
    const count = Math.floor((hollows - slots.length) / (rows - row));
    for (let column = 0; column < count; column++) {
      const x = w / 2 + (column - (count - 1) / 2) * pitch;
      const y = 16 + depth * (row + 0.5);
      const button = buttons[slots.length];
      if (button) placeButton(button, left + x, top + y, pitch, depth);
      slots.push({ x, y });
    }
  }

  const base = createCanvas(w * ratio, h * ratio);
  const wood = context2d(base);
  wood.scale(ratio, ratio);
  walnut(wood, w, h, slots, pitch);
  tray.width = base.width;
  tray.height = base.height;
  tray.style.width = w + 'px';
  tray.style.height = h + 'px';
  tray.style.left = left + 'px';
  tray.style.top = top + 'px';

  function stock(active: number) {
    const g = context2d(tray);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, tray.width, tray.height);
    g.drawImage(base, 0, 0);
    g.scale(ratio, ratio);
    g.imageSmoothingQuality = 'high';
    medals.forEach((medal, index) => {
      if (index !== active) tuck(g, medal, slots[index]!, pitch);
    });
  }

  return { top, stock };
}
