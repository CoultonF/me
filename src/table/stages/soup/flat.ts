// The enamel, stock and silverware in gouache for the 2D canvas.
import { context2d, createCanvas } from '../../dom';
import { wood, gingham, grain, tint, createRandom, type Random } from '../../paint';
import { ease } from '../../math';
import type { Light } from '../../day';
import type { Tone } from '../../glucose';
import type { Strand } from './strand';
import { glyphs } from './glyphs';
type Brush = CanvasRenderingContext2D;
const tau = Math.PI * 2,
  { sin, cos } = Math;
function paint(g: Brush, c: string, d?: string) {
  g.fillStyle = c;
  if (d) g.fill(new Path2D(d));
  else g.fill();
}
function line(g: Brush, c: string, width: number, d?: string) {
  g.strokeStyle = c;
  g.lineWidth = width;
  if (d) g.stroke(new Path2D(d));
  else g.stroke();
}
function oval(g: Brush, c: string, x: number, y: number, r: number, h?: number, a?: number) {
  g.beginPath();
  g.ellipse(x, y, r, h || r, a || 0, 0, tau);
  paint(g, c);
}
function arc(g: Brush, c: string, w: number, x: number, y: number, r: number, a: number, b: number) {
  g.beginPath();
  g.arc(x, y, r, a, b);
  line(g, c, w);
}
function edge(g: Brush, c: string, x: number, y: number, r: number, drift: number, n: number) {
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const t = (tau * i) / n,
      k =
        r +
        drift *
          (0.47 * sin(3 * t + r) +
            0.32 * cos(7 * t) +
            0.23 * sin(13 * t + y) +
            0.17 * cos(59 * t + x) +
            0.14 * sin(123 * t + r));
    g.lineTo(x + k * cos(t), y + k * sin(t));
  }
  g.closePath();
  paint(g, c);
}
function cloth(g: Brush, w: number, h: number, x: number, y: number, r: number, L: Light) {
  const scale = (r * 2.46) / 0.24,
    mw = 4.28 * r,
    mh = 3.37 * r;
  wood(g, w, h, scale);
  g.save();
  g.translate(x, y);
  g.rotate(-0.155);
  g.translate(-mw * 0.5, -mh * 0.46);
  g.fillStyle = '#241b2699';
  g.fillRect(-1, r * 0.042, mw + 4, mh);
  g.save();
  g.beginPath();
  g.rect(0, 0, mw, mh);
  g.clip();
  gingham(g, mw, mh, scale, 0);
  g.restore();
  g.strokeStyle = '#213d6e70';
  g.lineWidth = 1.5;
  g.strokeRect(1, 1, mw - 2, mh - 2);
  g.setLineDash([r * 0.019, r * 0.013]);
  g.strokeStyle = '#fffde5cc';
  g.lineWidth = r * 0.005;
  g.strokeRect(r * 0.036, r * 0.036, mw - r * 0.072, mh - r * 0.072);
  g.restore();
  // The cool shadow of a window mullion at the edge of the cloth.
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  if (L.lamp < 0.5) {
    paint(g, '#24395a40', 'M-6 -5H-3.7L.78 5H-6Z M-.62 -5H-.42L4 5H3.78Z');
    paint(g, '#ffdc6820', 'M-3.7 -5H-.62L3.78 5H.78Z');
  } else {
    oval(g, '#ffb43421', 0, 0, 1.85, 1.62);
  }
  g.restore();
}
function bowl(g: Brush, rnd: Random) {
  oval(g, '#1d284559', 63, 151, 1270, 1238);
  oval(g, '#111c3866', 27, 92, 1245, 1238);
  oval(g, '#142245a8', 12, 43, 1230);
  edge(g, '#10284e', 0, 7, 1231, 4, 520);
  edge(g, '#214b92', 0, 0, 1228, 4, 520);
  arc(g, '#4576b3', 19, 0, 0, 1215, 3.03, 5.9);
  arc(g, '#8fb3d6', 7, 0, 0, 1215, 3.79, 4.93);
  arc(g, '#c1daef', 4, 0, 0, 1217, 3.57, 3.73);
  arc(g, '#19396e', 15, 0, 0, 1214, 0.03, 2.61);
  arc(g, '#6488b3', 7, 0, 0, 1195, 0.55, 1.82);
  edge(g, '#c3d0de', 0, 2, 1187, 5, 520);
  edge(g, '#f3f6f8', -3, -4, 1177, 5, 510);
  arc(g, '#fffefa', 58, 0, 2, 1146, 3.5, 5.06);
  arc(g, '#fffefa', 19, 1, -1, 1170, 2.8, 3.47);
  arc(g, '#dbe3e9', 21, 0, 3, 1164, 0.06, 1.93);
  edge(g, '#d3dee4', 0, -4, 1061, 6, 440);
  edge(g, '#a9b6c2', -3, -9, 1044, 7, 440);
  edge(g, '#fff5d6', 7, 13, 1040, 5, 440);
  arc(g, '#fff', 11, 1, 9, 1052, 0.24, 1.08);
  edge(g, '#9e6727', 0, 0, 1010, 4, 512);
  edge(g, '#ffc34c', 0, 0, 1001, 4, 512);
  for (let i = 0; i < 490; i++) {
    const a = rnd() * tau,
      r = 1062 + rnd() * 161;
    oval(g, r > 1185 ? '#b6d8eb66' : '#545c683d', cos(a) * r, sin(a) * r, 1 + rnd() * 3, 1 + rnd() * 2, a);
  }
  for (let i = 0; i < 26; i++) {
    const a = rnd() * tau,
      r = 1191 + rnd() * 30;
    arc(g, i % 4 ? '#0c2a5877' : '#e8f1f999', 2 + rnd() * 7, 0, 1, r, a, a + 0.004 + rnd() * 0.022);
  }
}
function noodle(g: Brush, x: number, y: number, a: number, s: number, t?: number) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(s, s);
  const d = t
    ? 'M-217 49C-152 22 -192 -77 -67 -49S29 15 88 16Q158 20 203 -34'
    : 'M-190 20C-87 -66 -30 58 58 7Q115 -25 155 -15Q214 -2 198 56';
  g.translate(5, 14);
  line(g, '#9c49075e', 51, d);
  g.translate(-5, -14);
  line(g, '#db8a25', 48, d);
  g.translate(-2, -6);
  line(g, '#f6bf56', 39, d);
  g.translate(-3, -8);
  line(g, '#ffe699a8', 12, d);
  g.restore();
}
function chicken(g: Brush, x: number, y: number, a: number, s: number) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(s, s);
  paint(g, '#a34e1899', 'M-92 -24L-51 -42 96 9 66 47 -48 35 -82 23Z');
  paint(g, '#db9451', 'M-95 -36L-46 -49 91 1 59 38 25 23 -47 19 -77 1Z');
  paint(g, '#f8c980', 'M-95 -36L-64 -54 -3 -39 38 -20 104 -2 60 3 87 12 62 20 -47 2 -77 -12Z');
  paint(g, '#ffe5a2', 'M-76 -43L-44 -47 46 -12 -2 -22ZM-66 -26L-22 -21 53 7 8 -4Z');
  line(g, '#c27a3999', 4, 'M-73 -35Q-11 -16 73 4M-57 -12L16 8M-34 -37L31 -16');
  g.restore();
}
export function leaf(g: Brush, x: number, y: number, a: number, s: number) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(s, s);
  line(g, '#4c631e', 9, 'M5 44Q-7 17 0 -16');
  for (let i = -1; i <= 1; i++) {
    g.save();
    g.rotate(i * 1.13);
    g.scale(i ? 0.85 : 1, i ? 0.77 : 1);
    paint(
      g,
      '#465e1c',
      'M2 8Q-26 3 -34 -24L-21 -23 -30 -50 -15 -46 -5 -69 3 -60 14 -68 20 -42 34 -51 25 -21 38 -26Q26 -1 2 8',
    );
    paint(g, '#78922c', 'M-2 0L-31 -24 -20 -23 -27 -48 -11 -43 -6 -67 4 -59 13 -65 15 -34 5 -17Z');
    line(g, '#b4b748', 3, 'M0 3L4 -42M2 -15L-15 -31M3 -22L16 -32');
    g.restore();
  }
  g.restore();
}
function stock(g: Brush, rnd: Random, day: boolean) {
  g.save();
  g.beginPath();
  g.arc(0, 0, 995, 0, tau);
  g.clip();
  edge(g, '#bf6a1a', 0, 0, 1003, 9, 420);
  edge(g, '#df8725', 57, 102, 987, 28, 420);
  edge(g, '#e7992d', 94, 146, 913, 60, 420);
  for (let i = 0; i < 110; i++) {
    const x = (rnd() - 0.5) * 2000,
      y = (rnd() - 0.5) * 2000;
    edge(g, i % 2 ? '#a13d0010' : '#ffdf6217', x, y, 45 + 180 * rnd(), 24, 45);
  }
  for (let i = 0; i < 1400; i++) {
    const a = rnd() * tau,
      r = 1000 * Math.sqrt(rnd());
    oval(g, i % 3 ? '#ffffb637' : '#71400324', r * cos(a), r * sin(a), 1 + rnd() * 4, 1 + rnd() * 3);
  }
  if (!day)
    for (const [x, y, a, s, t] of [
      [-402, -714, 0.32, 0.99],
      [-162, -823, -0.2, 1, 1],
      [403, -690, -0.44, 0.89],
      [743, -473, 0.78, 0.83, 1],
      [394, 717, -0.53, 1],
      [153, 819, -0.53, 0.87, 1],
      [-441, 724, 0.41, 1, 1],
      [-741, 419, -0.81, 0.8],
      [-872, -124, 1.56, 0.83, 1],
    ])
      noodle(g, x!, y!, a!, s!, t);
  for (const [x, y, a, s] of [
    [-501, -634, 0.27, 1.1],
    [293, -788, -0.89, 1],
    [217, -752, -1, 0.76],
    [791, 343, -0.73, 1.1],
    [-306, 829, 0.32, 1.06],
    [75, 674, 0.6, 0.93],
    [-834, -302, 0.87, 0.79],
    [-790, 205, 1.3, 0.95],
  ])
    chicken(g, x!, y!, a!, s!);
  for (const [x, y, a, s] of [
    [-81, -634, 0.85, 0.9],
    [-649, -580, -0.55, 0.97],
    [400, -531, 1, 0.75],
    [747, -342, 0.57, 1.03],
    [-867, 47, 1.8, 0.74],
    [-648, 552, 2.6, 0.9],
    [-277, 633, -1, 0.67],
    [233, 775, 1.9, 0.98],
    [667, 475, 0.96, 0.74],
  ])
    leaf(g, x!, y!, a!, s!);
  for (let i = 0; i < 43; i++) {
    const a = rnd() * tau,
      r = 564 + 389 * rnd();
    oval(g, i % 3 ? '#6e7324' : '#455e1a', r * cos(a), r * sin(a), 3 + rnd() * 13, 3 + rnd() * 6, a + rnd() * 5);
  }
  for (let i = 0; i < 154; i++) {
    const a = rnd() * tau,
      r = i < 18 ? 660 * Math.sqrt(rnd()) : 580 + 395 * rnd();
    const x = r * cos(a),
      y = r * sin(a);
    const b = 5 + Math.pow(rnd(), 3) * (i < 18 ? 10 : 29);
    oval(g, '#ab530872', x + 2, y + 3, b + 2);
    oval(g, '#f7b833', x, y, b);
    arc(g, '#ffea80', b * 0.16, x, y, b * 0.88, 0.22, 1.85);
    oval(g, '#fff3b6', x - b * 0.32, y - b * 0.42, b * 0.21, b * 0.15, -0.4);
  }
  arc(g, '#fff0a9', 8, 0, 0, 987, -0.14, 1.25);
  arc(g, '#ffed9f', 5, 0, 0, 973, 0.44, 1.01);
  arc(g, '#fff7c8', 4, 0, 0, 986, 1.42, 2.28);
  // A broken reflection of the high window, just at the edge of the stock.
  paint(
    g,
    '#fffae035',
    'M-734 -556L-639 -685 -534 -615 -640 -496Z M-610 -701L-549 -764 -429 -710 -518 -637Z M-743 -543L-644 -483 -677 -417 -788 -476Z',
  );
  g.restore();
}

export function drop(g: Brush, d: readonly [number, number, number], paper: HTMLCanvasElement) {
  g.save();
  g.globalAlpha = d[2];
  g.translate(0, d[0]);
  g.scale(d[1], d[1]);
  const p = new Path2D('M0 -1.8L.83 -.556A1 1 0 1 1 -.83 -.556Z');
  oval(g, '#86410984', 0.12, 0.25, 1.02, 1.04);
  arc(g, '#fff6a391', 0.19, 0.17, 0.34, 0.94, 0.76, 2.35);
  g.save();
  g.clip(p);
  const m = g.getTransform(),
    s = m.a * 0.7;
  g.drawImage(paper, m.e - s, m.f - 2 * s, 2 * s, 3 * s, -1, -2, 2, 3);
  const sky = g.createRadialGradient(-0.08, 0.16, 0.1, 0, 0, 1.03);
  sky.addColorStop(0, '#93dfef48');
  sky.addColorStop(0.67, '#438bd8ac');
  sky.addColorStop(1, '#123a78f7');
  g.fillStyle = sky;
  g.fill(p);
  g.restore();
  g.lineWidth = 0.066;
  g.strokeStyle = '#225485';
  g.stroke(p);
  line(g, '#acdafa', 0.06, 'M-.866 -.42L0 -1.71L.51 -.92');
  arc(g, '#b4f6ff', 0.13, 0, 0, 0.79, 0.11, 1.92);
  g.translate(-0.42, -0.54);
  g.rotate(0.38);
  g.fillStyle = '#fff';
  g.fillRect(-0.2, -0.29, 0.13, 0.24);
  g.fillRect(-0.02, -0.29, 0.19, 0.24);
  g.fillRect(-0.2, 0, 0.13, 0.19);
  g.fillRect(-0.02, 0, 0.19, 0.19);
  oval(g, 'white', -0.07, 0.38, 0.086);
  g.restore();
}
// The same relief as WebGL, painted once and uncovered clockwise.
export function strand(g: Brush, f: Strand, t: number, alpha: number, angle: number) {
  if (!f.tile) {
    const n = f.size,
      row = 4 * n,
      a = f.pixels;
    f.tile = createCanvas(n, n);
    const c = context2d(f.tile),
      im = c.createImageData(n, n),
      b = im.data;
    for (let k = row; k < a.length - row; k += 4) {
      if (a[k]! > 0.045) continue;
      const x = ((((k / 4) % n) + 0.5) * 2) / n - 1,
        y = ((Math.floor(k / row) + 0.5) * 2) / n - 1;
      const h = 0.0275 - 0.012 * ease(1 - a[k + 1]! / 0.006);
      const cap = Math.hypot(x - f.end[0], y - f.end[1]),
        r = Math.min(cap / 0.04, (0.32 * a[k]! + 0.68 * a[k + 3]!) / h);
      if (r > 1.1) continue;
      let side = (a[k - 1]! - a[k + 7]! + a[k + 3 - row]! - a[k + 3 + row]!) * n * 0.177;
      if (r === cap / 0.04) side = ((f.end[0] - x + f.end[1] - y) * 0.707) / Math.max(0.001, cap);
      const light = 1 - 0.34 * r * r + 0.21 * side * r,
        glow = ease((0.26 - Math.abs(r - 0.41)) / 0.18) * ease(side) * 115;
      const v = a[k + 2]!,
        blend = Math.abs(v);
      b[k] = (255 + Math.min(0, v) * 20) * light + glow;
      b[k + 1] = (235 - (v < 0 ? 195 : 119) * blend) * light + glow;
      b[k + 2] = (187 - 166 * blend) * light + glow;
      b[k + 3] = 255 * ease((1.07 - r) / 0.14);
    }
    c.putImageData(im, 0, 0);
  }
  g.save();
  g.globalAlpha = alpha;
  if (t < 1) {
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 1, angle - 0.012, angle + tau * t);
    g.clip();
  }
  const scale = g.getTransform().a;
  g.shadowOffsetX = 0.018 * scale;
  g.shadowOffsetY = 0.022 * scale;
  g.shadowBlur = 0.02 * scale;
  g.shadowColor = '#722a02ad';
  g.drawImage(f.tile, -1, -1, 2, 2);
  g.restore();
}
export function table(g: Brush, w: number, h: number, x: number, y: number, r: number, L: Light, day: boolean) {
  cloth(g, w, h, x, y, r, L);
  g.save();
  g.translate(x, y);
  g.scale(r / 1000, r / 1000);
  g.lineCap = g.lineJoin = 'round';
  const rnd = createRandom(431);
  bowl(g, rnd);
  stock(g, rnd, day);
  g.restore();
  grain(g, w, h, 0.28);
  tint(g, w, h, L);
  if (L.lamp > 0.1) {
    g.save();
    g.globalAlpha = L.lamp * 0.38;
    g.fillStyle = '#191930';
    g.beginPath();
    g.rect(0, 0, w, h);
    g.arc(x, y, r * 1.24, 0, tau, true);
    g.fill('evenodd');
    g.restore();
  }
}
// One tile per die and flour colour. Relief and the meniscus are baked in.
export function tile(letter: string, tone: Exclude<Tone, 'in'> | boolean | null, size: number) {
  const c = createCanvas(size, size),
    g = context2d(c),
    p = new Path2D();
  g.translate(size * 0.5, size * 0.46);
  g.scale(size * 0.69, size * 0.69);
  g.lineCap = g.lineJoin = 'round';
  if (letter === '.') {
    oval(g, '#903803aa', 0.05, 0.11, 0.51);
    oval(g, '#bd5a16', 0, 0.035, 0.504);
    oval(g, '#ffda80', 0, 0, 0.49);
    oval(g, '#fff2bd', -0.038, -0.06, 0.414);
    oval(g, '#ffffef', -0.218, -0.208, 0.127, 0.079, -0.58);
    return c;
  }
  if (letter === '*') {
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12,
        r = j % 2 ? 0.318 : 0.51;
      p.lineTo(cos(a) * r, sin(a) * r);
    }
    p.closePath();
    g.translate(0.05, 0.11);
    g.fillStyle = '#8a3904a6';
    g.fill(p);
    g.translate(-0.05, -0.11);
    g.fillStyle = tone ? '#fff4cb' : '#ffde85';
    g.fill(p);
    g.strokeStyle = '#a65618';
    g.lineWidth = 0.06;
    g.stroke(p);
    oval(g, '#ad5919', 0, 0, 0.136);
    return c;
  }
  glyphs[letter]!.forEach(function (s) {
    s.forEach(function (pt, i) {
      p[i ? 'lineTo' : 'moveTo'](pt[0], pt[1]);
    });
  });
  const colors: [string, string, string] =
    tone === 'low'
      ? ['#8d2421', '#d0342c', '#ff9d76']
      : tone === 'high'
        ? ['#ab500a', '#ffa51a', '#ffef86']
        : ['#be691e', '#ffdf8e', '#fff9d4'];
  function pass(x: number, y: number, w: number, col: string) {
    g.save();
    g.translate(x, y);
    g.strokeStyle = col;
    g.lineWidth = w;
    g.stroke(p);
    g.restore();
  }
  pass(0.04, 0.078, 0.318, '#7b32029a');
  pass(0.012, 0.036, 0.298, colors[0]);
  pass(0, 0, 0.257, colors[1]);
  pass(-0.022, -0.036, 0.143, colors[2]);
  return c;
}
export function carrot(size: number, seed: number) {
  const c = createCanvas(size, size),
    g = context2d(c),
    rnd = createRandom(seed + 7);
  g.translate(size / 2, size * 0.47);
  g.scale(size / 236, size / 236);
  g.lineCap = 'round';
  g.rotate(0.5 * rnd());
  edge(g, '#8a3904ac', 6, 14, 101, 7, 64);
  edge(g, '#b24114', 2, 6, 100, 6, 74);
  edge(g, '#f4671e', 0, 0, 99, 6, 74);
  edge(g, '#ff8925', 0, -3, 89, 6, 73);
  for (let i = 0; i < 19; i++) {
    const a = rnd() * tau,
      r = 56 + rnd() * 16;
    line(
      g,
      '#ec55145e',
      3 + rnd() * 7,
      'M' + r * cos(a) + ' ' + r * sin(a) + 'L' + 86 * cos(a + 0.04) + ' ' + 86 * sin(a + 0.04),
    );
  }
  edge(g, '#ea5817', 0, -2, 56, 7, 67);
  edge(g, '#ff9c32', -1, -6, 49, 9, 67);
  arc(g, '#ffca6d', 6, 0, -4, 89, 3.54, 4.8);
  arc(g, '#ffbc4e', 5, -2, -7, 43, 0.61, 2.8);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.save();
  g.beginPath();
  g.arc(size * 0.5, size * 0.47, size * 0.41, 0, tau);
  g.clip();
  grain(g, size, size, 0.44);
  g.restore();
  return c;
}
export function silver(size: number, L: Light) {
  const c = createCanvas(size * 1.85, size * 0.45),
    g = context2d(c);
  const scale = size * 0.001,
    x = size * 0.27,
    y = size * 0.19,
    a = 0;
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(scale, scale);
  const shape =
    'M-230 -6C-228 -146 -34 -196 122 -135Q182 -105 212 -52C235 -10 405 -30 530 -31L1260 -62C1380 -69 1449 -85 1492 -31Q1522 22 1468 57C1433 78 1371 65 1270 59L565 31C323 22 243 12 203 61C142 149 26 176 -87 153Q-226 119 -230 -6Z';
  g.translate(19, 36);
  paint(g, '#16213768', shape);
  g.translate(-19, -36);
  paint(g, '#374458', shape);
  paint(
    g,
    '#9eafbb',
    'M-225 -5C-220 -147 -22 -189 114 -129Q178 -99 208 -45C226 -13 433 -26 511 -26L1387 -64Q1499 -65 1499 -1Q1495 68 1378 58L544 26C366 19 238 6 195 59C130 144 22 167 -79 148Q-224 115 -225 -5Z',
  );
  paint(g, '#eaf1f0', 'M174 -79Q219 -13 347 -21L1376 -61Q1486 -68 1493 -10L1454 -31 1350 -34 603 -6 274 1 185 -13Z');
  paint(g, '#617180', 'M169 67Q208 7 323 13L1388 44 1473 29Q1443 64 1365 53L412 19Q213 6 169 67Z');
  paint(g, '#f9ffff', 'M382 -15L1328 -55 1458 -45 1375 -47Z M1404 -26Q1471 -28 1473 11L1440 -12Z');
  oval(g, '#f6f7ef', -5, -4, 217, 151);
  oval(g, '#6e8295', -4, -1, 206, 143);
  paint(g, '#43536b', 'M-208 -7C-187 -149 10 -167 119 -113Q64 -122 7 -84C-134 11 -109 63 -65 133Q-201 101 -208 -7Z');
  paint(g, '#b8c8cd', 'M-113 117C-187 51 -134 -74 42 -124Q150 -136 198 -34C205 96 75 167 -113 117Z');
  paint(
    g,
    '#f5f6eb',
    'M-73 127Q-174 69 -71 -45Q-95 46 91 123Q-4 154 -73 127Z M-173 -75L-124 -109 -111 -87 -158 -52Z M-147 -44L-108 -79 -90 -46 -117 -20Z',
  );
  paint(g, '#7288a3', 'M90 -122Q174 -98 194 -43Q178 53 135 70Q155 7 90 -122Z');
  paint(g, '#77889a', 'M445 10Q1034 6 1328 -20L1449 -18 1361 -8 1233 -3Z');
  paint(g, '#fffdfa', 'M1236 38L1442 25 1401 40Z M-86 117Q24 158 102 100Q65 161 -86 117');
  line(g, '#fffce885', 4, 'M-215 -5Q-215 -64 -141 -117 M-187 50Q-173 89 -130 101 M269 -17L648 -22');
  paint(g, '#adc7db', 'M-164 -66L-139 -88 -126 -67 -149 -49Z');
  paint(g, '#8f9da8', 'M-177 16Q-113 -28 -78 -36L-106 -14 -163 35Z');
  g.clip(new Path2D(shape));
  g.setTransform(1, 0, 0, 1, 0, 0);
  grain(g, c.width, c.height, 0.38);
  tint(g, c.width, c.height, L);
  g.restore();
  return c;
}
export function spoon(g: Brush, x: number, y: number, a: number, scale: number, wet: number, img: HTMLCanvasElement) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(scale, scale);
  g.drawImage(img, -270, -190, 1850, 450);
  if (wet > 0) {
    g.globalAlpha = wet;
    oval(g, '#bd7229', -15, 3, 171, 114);
    oval(g, '#f4b742', -16, 6, 169, 110);
    arc(g, '#ffea95', 5, -36, -38, 132, 0.64, 1.79);
  }
  g.restore();
}
