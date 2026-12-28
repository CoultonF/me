// The enamel casting, drip tray and moving parts.
import { context2d, createCanvas } from '../../dom';
import { ICONS } from '../../icons';
import { grain } from '../../paint';
import type { Calendar } from './calendar';
import { cup, flow } from './coffee';
import { brushes, TAU, type Context } from './drawing';
import { paintHopper, markRoast, type Layers } from './hopper';
import { place, type Layout } from './layout';
import type { Pictures } from './pictures';
import type { Shot } from './shot';

export type Selection = { kind: 'day'; index: number } | { kind: 'language'; index: number } | null;

function transform(g: Context, layout: Layout, y = 0) {
  const { across, scale, ratio, pixelWidth } = layout;
  g.setTransform(across * ratio, 0, 0, scale * ratio, pixelWidth / 2, -y * scale * ratio);
  g.lineCap = g.lineJoin = 'round';
}

function casting(g: Context, layout: Layout, pictures: Pictures, night: number, roasts: Layers) {
  const { half } = layout;
  const { move, fill, oval } = brushes(g);
  transform(g, layout);
  g.imageSmoothingQuality = 'high';
  g.drawImage(pictures.body, -half, 0, half * 2, 688);
  paintHopper(g, layout, roasts, night);
  move(-8, 322);
  g.scale(0.67, 0.67);
  fill('#50443a', ICONS.github.path);
  g.restore();
  oval('#34201644', 21, 521, 75, 17);
  oval('#29201db5', 3, 518, 43, 16);
  // Keep the paper tooth inside the silhouette.
  const paper = createCanvas(256, 256);
  grain(context2d(paper), 256, 256, 1);
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = 0.087;
  g.fillStyle = g.createPattern(paper, 'repeat')!;
  g.fillRect(-half, 0, half * 2, 688);
  g.restore();
}

function grate(dry: Context, wet: Context, layout: Layout, calendar: Calendar, night: number) {
  const { oval } = brushes(dry);
  const coffee = brushes(wet);
  transform(wet, layout, 549);
  for (const { week, row, count } of calendar.slots) {
    const { x, y, r } = layout.slot(week, row);
    oval(night > 0.4 ? '#dec093' : '#fff9e5', x, y + 0.93, r + 0.55, 3.87);
    oval('#3a4240', x, y - 0.35, r + 0.24, 3.6);
    oval(night > 0.4 ? '#8e7f72' : '#96a09b', x, y + 0.53, r - 0.39, 2.65);
    if (!count) continue;
    const depth = count > 15 ? 4 : count > 7 ? 3 : count > 3 ? 2 : 1;
    const colour = ['#cf995c', '#b66c31', '#87401d', '#441f18'][depth - 1]!;
    coffee.oval('#432016', x, y, r + 0.1, 3.53);
    coffee.oval(colour, x, y + 1 - depth * 0.32, r - 0.25, 1.98 + depth * 0.36);
    coffee.arc(
      depth === 4 ? '#c78848' : '#ffda92',
      x,
      y + 1 - depth * 0.32,
      r - 0.67,
      1.69 + depth * 0.34,
      3.44,
      4.54,
      0.85,
    );
  }
}

function reveal(g: Context, wet: HTMLCanvasElement, layout: Layout, calendar: Calendar, index: number) {
  const { half, pitch, across, scale, ratio } = layout;
  const current = calendar.slots[index];
  if (!current) return;
  g.save();
  if (index !== calendar.slots.length - 1) {
    g.beginPath();
    for (let row = 0; row < 7; row++) {
      const columns = current.week + (row <= current.row ? 1 : 0);
      g.rect(-half, 551.05 + row * 9.9, half + pitch * (columns - calendar.weeks / 2), 9.9);
    }
    g.clip();
  }
  const width = wet.width / (across * ratio);
  g.drawImage(wet, -width / 2, 549, width, wet.height / (scale * ratio));
  g.restore();
}

function pull(g: Context, pictures: Pictures, pivot: number, handle: number) {
  const { oval } = brushes(g);
  const frame = Math.round(handle * 19),
    angle = 0.42 + handle * 1.57;
  const { arm, knob } = pictures,
    w = arm.width / 5,
    h = arm.height / 4;
  const x = pivot + 65 * Math.sin(angle),
    y = 336.5 - 65 * Math.cos(angle);
  oval('#1b141441', x + 5, y + 9, 25, 26);
  g.drawImage(arm, (frame % 5) * w, (3 - Math.floor(frame / 5)) * h, w, h, pivot - 27, 248, 100, 124);
  g.drawImage(knob, x - 30, y - 33, 60, 66);
}

function wheels(g: Context, wide: boolean, amount: number) {
  const n = Math.min(9999, amount);
  g.save();
  g.translate(wide ? -160 : -103, 298);
  g.beginPath();
  g.roundRect(-36, -13, 72, 26, 1);
  g.clip();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '600 21px Rubik,sans-serif';
  g.fillStyle = '#fff2cd';
  for (let i = 0; i < 4; i++) {
    const place = 10 ** (3 - i),
      value = Math.floor(n / place);
    const turn = Math.max(0, n - value * place - place + 1);
    for (let j = 0; j < 2; j++) g.fillText(String((value + j) % 10), -27 + 18 * i, 1 + 26 * (j - turn), 15);
  }
  g.restore();
}

function gauge(g: Context, pressure: number) {
  const { move, fill, oval } = brushes(g);
  move(0, 304.5, (-0.76 + 1.52 * pressure) * Math.PI);
  fill('#47312169', 'M2 -34L5 11L1 11Z');
  fill('#b6381b', 'M0 -36L2.9 10L-2.9 10Z');
  oval('#242322', 0, 0, 5.9);
  oval('#c18c4f', 0, -0.5, 3.7);
  oval('#f4d88f', -1, -1.5, 1.5);
  g.restore();
}

export function compose(
  canvas: HTMLCanvasElement,
  layout: Layout,
  pictures: Pictures,
  night: number,
  calendar: Calendar,
  roasts: Layers,
) {
  const { scale, ratio, centre, top, pixelWidth, pixelHeight } = layout;
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;
  place(canvas, {
    x: centre - pixelWidth / (2 * ratio),
    y: top,
    width: pixelWidth / ratio,
    height: pixelHeight / ratio,
  });
  const dry = createCanvas(pixelWidth, pixelHeight);
  const wet = createCanvas(pixelWidth, Math.ceil(75 * scale * ratio));
  casting(context2d(dry), layout, pictures, night, roasts);
  grate(context2d(dry), context2d(wet), layout, calendar, night);
  const g = context2d(canvas);
  const { move, arc } = brushes(g);
  return (shot: Shot, selection: Selection) => {
    const { time, index, running, needle, handle } = shot.state;
    const level = shot.fraction(),
      amount = shot.amount(level);
    g.resetTransform();
    g.clearRect(0, 0, pixelWidth, pixelHeight);
    g.drawImage(dry, 0, 0);
    transform(g, layout);
    if (time > 0) reveal(g, wet, layout, calendar, index);
    gauge(g, calendar.max ? needle / calendar.max : 0);
    wheels(g, layout.wide, running ? amount : Math.round(amount));
    if (selection?.kind === 'language') markRoast(g, layout.hopper, roasts[selection.index]!.middle);
    const shake = running && time >= 0 ? 0.55 * Math.sin(144 * time) : 0;
    move(0, shake);
    pull(g, pictures, layout.pivot, handle);
    g.restore();
    cup(g, pictures.cups, level);
    const active = selection?.kind === 'day' ? selection.index : running && time >= 0 ? index : -1;
    const slot = calendar.slots[active];
    if (slot) {
      const { x, y, r } = layout.slot(slot.week, slot.row);
      arc('#382317', x, y, r + 2, 5.5, 0, TAU, 3);
      arc('#ffdf60', x, y, r + 2, 5.5, 0, TAU, 1.8);
    }
    move(0, shake);
    flow(g, shot, calendar, night, level);
    g.restore();
  };
}
