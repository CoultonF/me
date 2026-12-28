// Both faces of the medal. The die has a nominal radius of 200.
import type { Race } from '../../data/races';
import { context2d, createCanvas } from '../../dom';
import { ICONS } from '../../icons';
import { createRandom, grain } from '../../paint';
import type { Alloy, Design, Die } from './designs';
import { scene } from './enamel';
import { placing } from './results';
import { type Canvas, arc, box, cream, dot, fill, ink, oval, pi, tau, transform } from './drawing';

export interface Stamp {
  race: Race;
  design: Design;
  rim: Path2D;
}

export function contour(type: Die) {
  const p = new Path2D(),
    n = 120;
  for (let j = 0; j < n; j++) {
    const a = (j * tau) / n,
      y = -Math.cos(a);
    let x = Math.sin(a),
      r = 201;
    switch (type) {
      case 'towers':
        r = 199 + 9 * Math.pow(Math.cos(5 * a), 4);
        break;
      case 'octagon':
        r = 196 / Math.cos(((a + pi / 8) % (pi / 4)) - pi / 8);
        break;
      case 'rock':
        r = Math.min(214, 193 / Math.cos(((a + pi / 6) % (pi / 3)) - pi / 6));
        break;
      case 'dahlia':
        r = 199 - 11 * Math.cos(8 * a);
        break;
      case 'shield':
        r = 195 + 25 * Math.pow(Math.abs(x * y * 2), 4) * Math.max(0, -y) + 23 * Math.pow(Math.max(0, y), 22);
        break;
      case 'petal':
        r = 200 + 8 * Math.cos(13 * a);
        break;
      case 'buckle':
        r = 194 + 23 * Math.pow(2 * x * y, 2);
        x *= 1.04;
        break;
      case 'port':
        r = 198 + 11 * Math.pow(Math.cos(4 * a), 8);
        break;
      case 'arch':
        r = 195 + 22 * Math.pow(2 * x * y, 4) * (y > 0 ? 1 : 0.12);
        break;
    }
    p.lineTo(x * r, y * r);
  }
  p.closePath();
  return p;
}

function reflection(g: Canvas, alloy: Alloy, reverse = false) {
  const gradient = g.createLinearGradient(-173, -117, 173, 117);
  const shades = reverse ? [1, 2, 4, 2, 1, 2, 3, 1, 1, 3, 5, 4, 2] : [3, 4, 5, 4, 3, 2, 1, 2, 4, 5, 4, 3, 1];
  const stops = [0, 0.1, 0.18, 0.24, 0.26, 0.39, 0.51, 0.61, 0.69, 0.76, 0.78, 0.89, 1];
  stops.forEach((stop, index) => gradient.addColorStop(stop, alloy[shades[index]!]!));
  return gradient;
}

function font(g: Canvas, size: number, bold = 750) {
  g.font = bold + ' ' + size + 'px Rubik, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
}

function lettering(g: Canvas, title: string, alloy: Alloy) {
  const letters = [...title.normalize().toUpperCase()],
    radius = 152;
  let size = 31,
    length = 0,
    gap = 2.2;
  function widths() {
    font(g, size);
    length = 0;
    return letters.map(function (letter) {
      const width = g.measureText(letter).width + (letter === ' ' ? 1.85 : 1) * gap;
      length += width;
      return width;
    });
  }
  let advances = widths();
  if (length > radius * 3.62) {
    size *= (radius * 3.5) / length;
    advances = widths();
  } else {
    gap += Math.max(0, Math.min((radius * 2.98 - length) / letters.length, 4));
    advances = widths();
  }
  let angle = (-length * 0.5) / radius;
  letters.forEach(function (letter, j) {
    angle += (advances[j]! * 0.5) / radius;
    transform(g, 0, 0, angle, 1);
    g.fillStyle = alloy[0];
    g.fillText(letter, 1, -radius + 3);
    g.fillStyle = alloy[4];
    g.fillText(letter, 0, -radius + 1);
    g.fillStyle = cream;
    g.fillText(letter, 0, -radius);
    g.restore();
    angle += (advances[j]! * 0.5) / radius;
  });
  return angle;
}

function leafBand(g: Canvas, alloy: Alloy, start: number, end: number, r: number) {
  for (let side = -1; side <= 1; side += 2) {
    transform(g, 0, 0, 0, side, 1);
    ink(g, alloy[3], 2, arc(0, 0, r, start - pi / 2, end - pi / 2));
    const n = Math.floor(((end - start) * r) / 14);
    for (let j = 0; j < n; j++) {
      transform(g, 0, 0, start + ((j + 1) * (end - start)) / n, 1);
      fill(
        g,
        j % 3 ? alloy[4] : alloy[3],
        'M0 -' + r + 'q-15 -1 -18 -12q14 1 18 12M0 -' + r + 'q-14 2 -17 12q11 -1 17 -12',
      );
      g.restore();
    }
    g.restore();
  }
}

function bar(g: Canvas, alloy: Alloy, metal: CanvasGradient, inner: CanvasGradient, words: string) {
  font(g, 31, 800);
  const w = Math.min(158, g.measureText(words).width) * 0.5 + 15,
    p = new Path2D(`M${-w} 86H${w}L${w + 11} 104L${w} 122H${-w}L${-w - 11} 104Z`);
  ink(g, '#2c172a55', 19, p);
  ink(g, alloy[0], 14, p);
  ink(g, metal, 10, p);
  ink(g, inner, 4, p);
  fill(g, alloy[0], p);
  ink(g, alloy[5], 1.6, 'M' + (-w + 3) + ' 90.500H' + (w - 3));
  g.fillStyle = '#1b1220';
  g.fillText(words, 1.5, 107, 158);
  g.fillStyle = alloy[4];
  g.fillText(words, 0, 105.5, 158);
}

function reverseSide(g: Canvas, race: Race, alloy: Alloy) {
  const { result } = race,
    watch = result.kind === 'watch',
    place = result.kind === 'chip' ? result.place : null,
    dark = alloy[0];
  const dial = oval(0, 0, 174);
  fill(g, alloy[3], dial);
  ink(g, alloy[0], 4, dial);
  g.save();
  g.clip(dial);
  fill(g, '#fff6d643', 'M-210 -180H184L-176 -31L-210 -21ZM-200 20L190 -135V-48L-172 102Z');
  fill(g, '#60412218', 'M-184 165L180 20L190 127L-143 245Z');
  g.restore();
  for (let j = 0; j < 96; j++) {
    transform(g, 0, 0, (tau * j) / 96, 1);
    box(g, alloy[2], -1.4, -169, 2.8, j % 4 ? 7 : 13);
    box(g, alloy[4], 1, -169, 1, j % 4 ? 7 : 13);
    g.restore();
  }

  function struck(txt: string, x: number, y: number, s: number, max: number) {
    font(g, s, 740);
    g.fillStyle = alloy[5];
    g.fillText(txt, x + 0.5, y + 2, max);
    g.fillStyle = dark;
    g.fillText(txt, x, y, max);
  }

  function sign(name: 'star' | 'watch', x: number, y: number, s: number) {
    const mark = ICONS[name];
    const path = new Path2D(mark.path);
    transform(g, x - s / 2, y - s / 2, 0, s / 24);
    for (let j = 0; j < 2; j++) {
      if (!j) g.translate(0.45, 1.2);
      else g.translate(-0.45, -1.2);
      if (mark.solid) fill(g, j ? dark : alloy[5], path);
      else ink(g, j ? dark : alloy[5], 2.1, path);
    }
    g.restore();
  }
  const dash = 'M-115 -73H-91L-68 -77H-31M31 -77H68L91 -73H115';
  ink(g, alloy[4], 3, dash);
  ink(g, alloy[1], 1.8, dash);
  if (race.personalBest) sign('star', 0, -87, 54);
  else {
    // Tiny pair of engraved mountains on the non-record dies.
    ink(g, alloy[1], 4, 'M-26 -76L-4 -101L4 -91L10 -97L27 -76ZM-12 -88L-3 -86L2 -90');
  }
  struck(result.time, watch ? 17 : 0, -27, 67, watch ? 238 : 278);
  if (watch) sign('watch', -127, -29, 44);
  if (race.pace) struck(race.pace + '/km', 0, 29, 32, 195);
  if (place) struck(placing(place), 0, 69, 28, 232);
  const distanceY = place ? 115 : 93;
  ink(g, alloy[1], 2, 'M-66 ' + (distanceY - 22) + 'h132');
  for (let h = -1; h < 2; h += 2) {
    transform(g, 0, 0, 0, h, 1);
    fill(g, alloy[1], 'M87 ' + (distanceY - 22) + 'l-15 -3v6Z');
    g.restore();
  }
  struck(watch ? result.km + ' km' : race.distance, 0, distanceY, 26, place ? 176 : 204);
}

function frontSide(g: Canvas, { race, design }: Stamp, metal: CanvasGradient, inner: CanvasGradient) {
  const { die, alloy } = design;
  const edge = lettering(g, race.name, alloy);
  for (let j = -1; j < 2; j += 2) {
    transform(g, 0, 0, (edge + 0.105) * j, 1);
    dot(g, alloy[1], 0, -151, 6);
    dot(g, alloy[4], 0, -153, 5);
    dot(g, alloy[5], -1, -154, 2);
    g.restore();
  }
  leafBand(g, alloy, edge + 0.25, pi - 0.43, 153);
  font(g, 41, 800);
  const year = race.date.slice(0, 4);
  g.fillStyle = alloy[0];
  g.fillText(year, 1, 151);
  g.fillStyle = alloy[4];
  g.fillText(year, 0, 149);
  const bezel = oval(0, -5, 126);
  ink(g, alloy[0], 15, bezel);
  ink(g, metal, 11, bezel);
  ink(g, inner, 5, bezel);
  g.save();
  g.clip(bezel);
  g.translate(-130, -135);
  scene(g, design);
  ink(g, '#2c172a48', 13, oval(133, 135, 126));
  ink(g, '#fff0ad5c', 4, oval(129, 128, 126));
  g.restore();
  ink(g, inner, 4, bezel);
  ink(g, alloy[4], 1.6, oval(0, -5, 130));
  if (race.distance !== 'Marathon' || die === 'sunrise')
    bar(g, alloy, metal, inner, race.distance === 'Half Marathon' ? 'HALF' : race.distance.toUpperCase());
}

function strike(g: Canvas, stamp: Stamp, back: boolean) {
  const { race, design, rim } = stamp;
  const { die, alloy } = design,
    metal = reflection(g, alloy),
    inner = reflection(g, alloy, true);
  g.lineJoin = g.lineCap = 'round';
  // A solid loop, cast with the flan.
  const loop = new Path2D();
  loop.roundRect(-58, -230, 116, 54, 14);
  loop.roundRect(-45, -219, 90, 22, 6);
  g.fillStyle = alloy[0];
  g.fill(loop, 'evenodd');
  ink(g, alloy[0], 4, loop);
  g.fillStyle = metal;
  g.fill(loop, 'evenodd');
  ink(g, inner, 3, loop);
  ink(g, alloy[5], 3, 'M-54 -215Q-54 -227 -44 -227H23M-44 -200H41');
  transform(g, 1, 7, 0, 1);
  fill(g, inner, rim);
  ink(g, alloy[0], 3, rim);
  g.restore();
  fill(g, metal, rim);
  ink(g, alloy[0], 3, rim);
  g.save();
  g.clip(rim);
  for (let j = 0; j < 144; j++) {
    transform(g, 0, 0, (j * tau) / 144, 1);
    if (die === 'mint' || die === 'octagon' || die === 'port') {
      box(g, alloy[1], -2, -201, 3, 17);
      box(g, alloy[5], 1, -200, 2, 14);
    } else {
      fill(g, j % 2 ? '#fff6bf4c' : '#55261443', 'M0 -176L-6 -230L6 -230Z');
    }
    g.restore();
  }
  ink(g, metal, 8, rim);
  ink(g, inner, 5, oval(0, 0, 185));
  ink(g, alloy[0], 3, oval(0, 0, 181));
  fill(g, design.enamel, oval(0, 0, 179));
  ink(g, metal, 5, oval(0, 0, 178));
  if (back) reverseSide(g, race, alloy);
  else frontSide(g, stamp, metal, inner);
  // Broken burnish marks and flecks in the stamping.
  const rand = createRandom(137 + design.seed);
  for (let j = 0; j < 740; j++) {
    const x = rand() * 440 - 220,
      y = rand() * 440 - 220;
    box(g, j % 2 ? '#fff7cf50' : '#331b193a', x, y, rand() * 2.6 + 0.5, rand() * 1.3 + 0.4);
  }
  for (let j = 0; j < 44; j++) {
    const a = rand() * tau,
      radius = 184 + rand() * 15;
    ink(g, j % 3 ? '#fffacd8a' : '#6b280d61', 0.4 + rand() * 1.4, arc(0, 0, radius, a, a + rand() * 0.18));
  }
  g.translate(-226, -226);
  grain(g, 452, 452, 0.31);
  g.restore();
  ink(g, alloy[5], 2.5, arc(0, 0, 180, 3.72, 4.44));
  ink(g, alloy[5], 2, arc(0, 0, 183, 0.12, 1.11));
}

export function coin(stamp: Stamp, back: boolean, pixels: number) {
  const canvas = createCanvas(pixels, pixels),
    g = context2d(canvas);
  g.translate(pixels / 2, pixels / 2);
  g.scale(pixels / 480, pixels / 480);
  strike(g, stamp, back);
  return canvas;
}
