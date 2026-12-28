// The window, the worktop and a few stray beans.
import type { Light, Outlook } from '../../day';
import { context2d, createCanvas } from '../../dom';
import { clamp } from '../../math';
import { createRandom, gingham, grain, tint, wood } from '../../paint';
import { brushes, type Context } from './drawing';
import type { Layout } from './layout';

function polygon(g: Context, colour: string, p: number[]) {
  g.beginPath();
  g.moveTo(p[0]!, p[1]!);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
  g.closePath();
  g.fillStyle = colour;
  g.fill();
}

function trees(g: Context, W: number, horizon: number, desk: number, s: number, rand: () => number) {
  const { oval, move } = brushes(g);
  const cx = W / 2;
  // Slashes of high cloud seen through the bay.
  for (let i = 0; i < 55; i++) {
    const x = rand() * W;
    const y = rand() * horizon;
    oval(i % 3 ? '#fdf6d736' : '#5987a132', x, y, s * (30 + rand() * 280), s * (2 + rand() * 10), -0.025);
  }
  for (let i = 0; i < 5; i++) {
    const yy = horizon - s * (132 - i * 17);
    polygon(g, ['#efe4c577', '#fff0c98a', '#ffe9b9a8', '#fff0ce', '#f9eac9'][i]!, [
      0,
      yy + 8 * s,
      cx * 0.6,
      yy - 5 * s,
      cx,
      yy + 3 * s,
      W,
      yy + 6 * s,
      W,
      desk,
      0,
      desk,
    ]);
  }
  for (let i = 0; i < 5; i++) {
    const p = [-10, desk],
      base = horizon + s * (i * 33 - 42);
    for (let x = -10; x < W + 20; x += 7 * s)
      p.push(x, base + s * (Math.sin((x / s) * 0.012 + i * 1.7) * 18 + rand() * 4));
    p.push(W + 20, desk);
    polygon(g, ['#93afb8', '#718b9a', '#d0d9d3', '#fff6e2', '#e9e6d7'][i]!, p);
  }
  for (let i = 0; i < W / (s * 10); i++) {
    const x = rand() * W;
    const y = horizon + s * (rand() * 74 + 42);
    move(x, y);
    const h = (30 + rand() * 98) * s;
    g.scale(h / 80, h / 80);
    const pine = rand() < 0.4 ? '#57777a' : '#3e6168';
    g.fillStyle = pine;
    g.fillRect(-1, -68, 2, 69);
    for (let j = 0; j < 9; j++) {
      const w = 3 + j * 1.7,
        v = -80 + j * 7;
      polygon(g, pine, [0, v, -w, v + 19 + rand() * 5, -w * 0.4, v + 18, 0, v + 23, w, v + 17 + rand() * 4]);
      polygon(g, '#d8e3dc99', [0, v, -w * 0.8, v + 16, -w * 0.4, v + 13, 0, v + 9]);
    }
    g.restore();
  }
}

export function backdrop(canvas: HTMLCanvasElement, layout: Layout, light: Light, outlook: Outlook | null) {
  const { width: W, height: H, centre: cx, top, half, across, scale, ratio, pixelHeight } = layout;
  const side = ((half - 17) * across) / (scale * 0.688);
  const rand = createRandom(209);
  canvas.width = Math.round(W * ratio);
  canvas.height = Math.round(H * ratio);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  const g = context2d(canvas);
  g.scale(ratio, ratio);
  const { oval, move } = brushes(g);
  function box(colour: string, x: number, y: number, w: number, h: number) {
    g.fillStyle = colour;
    g.fillRect(x, y, w, h);
  }
  const s = pixelHeight / ratio / 1000;
  const horizon = top + s * 320,
    sill = top + s * 475,
    desk = top + s * 594;
  box('#acc9da', 0, 0, W, desk);
  if (outlook) {
    const { picture, horizon: line } = outlook;
    const zoom = Math.max(
      (W * 1.25) / picture.width,
      horizon / (line * picture.height),
      (sill - horizon) / ((1 - line) * picture.height),
    );
    g.imageSmoothingQuality = 'high';
    g.drawImage(
      picture,
      cx - picture.width * zoom * 0.5,
      horizon - line * picture.height * zoom,
      picture.width * zoom,
      picture.height * zoom,
    );
  } else trees(g, W, horizon, desk, s, rand);
  for (let i = -1; i <= 1; i += 2) {
    const x = cx + i * (side + 126) * s;
    box('#8b897a', x - 50 * s, 0, 100 * s, sill);
    box('#fef4dc', x - 44 * s, 0, 80 * s, sill);
    box('#d0c9b2', x + s * 33, 0, 12 * s, sill);
    box('#fffbe8', x - 40 * s, 0, 8 * s, sill);
  }
  box('#9c957f', 0, sill - 38 * s, W, 42 * s);
  box('#f8eed9', 0, sill - 33 * s, W, 28 * s);
  box('#f4c484', 0, sill, W, desk - sill);
  box('#c98d4f', 0, sill + 26 * s, W, desk - sill - 26 * s);
  for (let i = 0; i < 140; i++) {
    const x = rand() * W;
    const y = sill + s * (30 + rand() * 90);
    oval(i % 2 ? '#8c50293d' : '#ffecb94d', x, y, s * (4 + rand() * 128), s * rand() * 2);
  }
  box('#72402c', 0, desk - 12 * s, W, 15 * s);
  // Soften the distant ridge and the joinery behind the machine.
  const far = createCanvas(W / 3, H / 3),
    fg = context2d(far);
  fg.imageSmoothingQuality = 'high';
  fg.drawImage(canvas, 0, 0, far.width, far.height);
  g.drawImage(far, 0, 0, W, H);
  move(0, desk);
  wood(g, W, H - desk, 1490 * s, 34);
  g.restore();
  if (light.night > 0.15) {
    if (outlook) {
      for (let i = -1; i <= 1; i += 2)
        box('rgba(20,30,58,' + light.night * 0.72 + ')', cx + i * (side + 126) * s - 50 * s, 0, 100 * s, sill - 38 * s);
      box('rgba(20,30,58,' + light.night * 0.72 + ')', 0, sill - 38 * s, W, 38 * s);
    } else box('rgba(15,29,60,' + light.night * 0.88 + ')', 0, 0, W, sill);
    box('rgba(46,28,37,' + light.night * 0.34 + ')', 0, sill, W, H - sill);
  } else {
    polygon(g, '#ffcc784f', [0, desk, W, desk, W, H, cx + 190 * s, H, cx - 530 * s, desk + 93 * s, 0, desk + 130 * s]);
    polygon(g, '#66393160', [
      cx + (side + 84) * s,
      desk,
      cx + (side + 165) * s,
      desk,
      W,
      desk + 342 * s,
      W,
      desk + 295 * s,
    ]);
  }
  move(cx, top);
  g.scale(s, s);
  // A towel just coming into frame.
  move(side + 134 - clamp(top / s - 90, 0, 105), 714, 0.25);
  g.save();
  g.beginPath();
  g.roundRect(0, 0, W / s, 500, 12);
  g.clip();
  gingham(g, W / s, 500, 1790, 0);
  box('#1c407997', 8, 0, 3, 500);
  box('#1c407997', 16, 0, 1, 500);
  g.restore();
  g.restore();
  polygon(g, '#3c231f75', [
    -side - 10,
    948,
    -side,
    714,
    side,
    724,
    side + 217,
    1000,
    side + 61,
    1049,
    -side + 50,
    1003,
  ]);
  oval('#2d1c1bc4', 17, 978, side + 24, 38);
  oval('#251e20c4', 4, 978, side, 23);
  const scatter = [
    [68, 876],
    [97, 853],
    [110, 882],
    [180, 917],
    [127, 943],
  ] as const;
  for (const [offset, y] of scatter) {
    const x = -side - offset;
    oval('#43231fcc', x + 4, y + 5, 18, 9);
    bean(g, x, y, 1.2, rand() * Math.PI);
  }
  if (top / s > 105) {
    for (const [x, y] of [
      [-147, 1078],
      [-116, 1087],
      [-201, 1127],
    ] as const) {
      oval('#43231fcc', x + 4, y + 5, 18, 9);
      bean(g, x, y, 1.28, rand() * Math.PI);
    }
  }
  g.restore();
  grain(g, W, H, 0.33);
  tint(g, W, H, light);
}
// Stray beans on the wood beside the feet.
function bean(g: Context, x: number, y: number, k: number, a: number) {
  const { move, oval, fill } = brushes(g);
  move(x, y, a);
  g.scale(k, k);
  const c = ['#211616', '#4e291d', '#804028'] as const;
  oval(c[0], 0, 0, 14, 9.3);
  oval(c[1], -0.6, -1.6, 12.8, 7.4);
  fill(c[0], 'M-13 -1Q-5 -4 1 -1Q6 2 13 -1Q8 3 1 1Q-5 -2 -13 -1');
  fill(c[2], 'M-11 -3Q-6 -10 3 -7L-1 -6L1 -5Q-6 -6 -11 -3');
  g.strokeStyle = c[2];
  g.lineWidth = 0.8;
  g.stroke(new Path2D('M2 2Q6 4 9 1'));
  g.restore();
}
