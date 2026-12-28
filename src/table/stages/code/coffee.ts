// The rising crema, falling jet and steam.
import { clamp, ease } from '../../math';
import { type Calendar, DURATION } from './calendar';
import { brushes, TAU, type Context } from './drawing';
import { DRIPS, TRAIL, FIRST_DROP, type Shot } from './shot';

function surface(k: number) {
  return 505 - 40.5 * Math.sqrt(k);
}
export function cup(g: Context, pic: HTMLImageElement, k: number) {
  const { oval, move, arc } = brushes(g);
  const w = pic.width / 2;
  g.drawImage(pic, k >= 1 ? w : 0, 0, w, pic.height, -74, 418, 168, 128);
  if (k <= 0) return;
  const y = surface(k),
    r = Math.sqrt(51 * 51 - (y - 459.5) * (y - 459.5));
  g.save();
  g.beginPath();
  g.ellipse(0, 459.5, 49.9, 22.65, 0, 0, TAU);
  g.clip();
  move(0, y);
  g.scale(r / 51, r / 51);
  if (k < 1) {
    oval('#52200f', 0, 0, 51, 25.5);
    oval('#c36924', 0, 0, 50, 25);
    oval('#ed9c42', 0, 0, 47, 23.5);
    oval('#88380e', 0, 0, 35, 17.5);
  }
  // Fade in the baked meniscus as the last of the crema reaches the rim.
  if (k > 0.9 && k < 1) {
    g.save();
    g.globalAlpha = ease((k - 0.9) * 10);
    g.drawImage(pic, w, 0, w, pic.height, -74, -46.5, 168, 128);
    g.restore();
  }
  arc('#ffbf60', 0, 0, 42, 21, 0.31, 4.64, 1.4);
  arc('#e49738', -2, 0, 28, 14, 1, 5.43, 1.9);
  arc('#efac4e', -2, 0, 17, 8.5, 3.58, 6.2, 1.2);
  for (let i = 1; i <= 52; i++) {
    const a = i * 2.41,
      b = 48 - (i % 6) * 1.2;
    oval(
      i % 3 ? '#87411e' : '#ffdb7f',
      b * Math.cos(a),
      0.5 * b * Math.sin(a),
      0.46 + (i % 3) * 0.48,
      0.35 + (i % 2) * 0.38,
    );
  }
  g.restore();
  g.restore();
}
function drop(g: Context, y: number, r: number) {
  const { move, fill, oval } = brushes(g);
  move(0, y);
  g.scale(r, r);
  fill('#53200f', 'M0 -2.2C.1 -1.1 1 -.7 1 .15A1 1 0 0 1 -1 .15C-1 -.6 -.14 -1.13 0 -2.2');
  oval('#cf7426', -0.19, 0.1, 0.59, 0.73);
  oval('#ffe7a0', -0.4, -0.15, 0.19, 0.33);
  g.restore();
}
function splash(g: Context, q: number) {
  const { arc, oval } = brushes(g);
  if (q <= 0 || q > 1) return;
  g.save();
  g.globalAlpha = 1 - q;
  arc('#ffde8b', 0, 668, 8 + 48 * q, 2 + 8 * q, 0, TAU, 2.5);
  oval('#ed9b3c', -8 - q * 24, 668 - Math.sin(Math.PI * q) * 12, 2.5, 2.8);
  g.restore();
}

interface Sample {
  i: number;
  x: number;
  y: number;
  r: number;
}

// Connect consecutive samples only, leaving a gap when the pump falls quiet.
function stripe(g: Context, jet: Sample[], colour: string, left: number, right: number) {
  g.fillStyle = colour;
  g.beginPath();
  for (let start = 0; start < jet.length; ) {
    let last = start;
    while (last + 1 < jet.length && jet[last + 1]!.i === jet[last]!.i + 1) last++;
    let v = jet[start]!;
    g.moveTo(v.x + v.r * left, v.y - 1.8);
    for (let m = start; m <= last; m++) {
      v = jet[m]!;
      g.lineTo(v.x + v.r * right, v.y);
    }
    g.lineTo(v.x, v.y + 1.9);
    for (let m = last; m >= start; m--) {
      v = jet[m]!;
      g.lineTo(v.x + v.r * left, v.y);
    }
    g.closePath();
    start = last + 1;
  }
  g.fill();
}

function jet(g: Context, shot: Shot, calendar: Calendar, night: number, level: number) {
  const { time, index, finish, trail, running } = shot.state;
  const now = time + (time === DURATION ? DRIPS - finish : trail > 0 ? TRAIL - trail : 0);
  const reach = Math.min(123, (surface(level) - 419.5) / 0.5);
  const samples: Sample[] = [];
  let pos = index;
  for (let i = 0; i <= 36; i++) {
    const f = i / 36,
      seen = now - (0.045 * f + 0.11 * Math.sqrt(f));
    while (pos > 0 && calendar.slots[pos]!.start > seen) pos--;
    const slot = calendar.slots[pos];
    if (seen < 0 || seen > time) continue;
    let r = 5 * (1.1 - 0.35 * f);
    if (calendar.sum && slot) {
      if (!slot.count) continue;
      r = Math.min(8.5, 1.4 + Math.sqrt(slot.count) * 1.05) * (1.1 - 0.35 * f);
      if (slot.count < 4) {
        const q = (seen - slot.start) / slot.span;
        if (q < 0.1 || q > 0.85) continue;
        r = 4.6 * Math.sin(((q - 0.1) * Math.PI) / 0.75);
      }
    }
    samples.push({ i, x: Math.sin(96 * seen) * f, y: 575 + reach * f, r });
  }
  stripe(g, samples, '#551e0b', -1, 1);
  stripe(g, samples, '#c05c16', -0.85, 0.39);
  stripe(g, samples, night > 0.25 ? '#ffce72' : '#ffe5a2', -0.72, -0.42);
  if (running && (!calendar.sum || calendar.slots[pos]!.count) && now > 0.155) {
    const { oval } = brushes(g);
    oval('#803519', 0, 575 + reach, 13, 3);
    oval('#ffd782', 1, 574 + reach, 6, 2);
  }
}

export function flow(g: Context, shot: Shot, calendar: Calendar, night: number, level: number) {
  const { time, hint, running, trail, finish, steam } = shot.state;
  const { move } = brushes(g);
  move(0, 418);
  g.scale(0.54, 0.5);
  g.translate(0, -575);
  if (hint > 0) {
    const a = FIRST_DROP - hint;
    if (a > 0.75 && a < 1.31)
      drop(g, 578 + 86 * Math.pow(clamp((a - 1.04) / 0.27, 0, 1), 2), 6 * ease((a - 0.75) / 0.29));
    splash(g, (a - 1.31) / 0.52);
  }
  if (time > 0 && (running || trail > 0 || finish > 0)) jet(g, shot, calendar, night, level);
  if (finish > 0) {
    for (let i = 0; i < 2; i++) {
      const k = (DRIPS - finish - 0.18 - i * 0.36) / 0.29;
      if (k > 0 && k < 1) drop(g, 578 + k * k * 87, 4.7 - i * 0.95);
      splash(g, (k - 1) * 0.74);
    }
  }
  if (steam > 0) {
    g.save();
    for (let j = 0; j < 3; j++) {
      const phase = (time + DRIPS - finish) * 2 + j * 2,
        start = -48 + j * 45;
      g.globalAlpha = steam * (0.13 + 0.04 * j);
      g.beginPath();
      g.moveTo(start, 654);
      g.bezierCurveTo(start - 13, 624, start + 26 * Math.sin(phase), 622, start + 5, 600);
      g.bezierCurveTo(start - 13, 577, start + 22 * Math.cos(phase), 564, start - 3, 550);
      g.bezierCurveTo(start + 24 * Math.cos(phase), 564, start - 4, 577, start + 12, 598);
      g.bezierCurveTo(start + 40 * Math.sin(phase), 622, start - 10, 624, start, 654);
      g.fillStyle = '#fffbe9';
      g.fill();
    }
    g.restore();
  }
  g.restore();
}
