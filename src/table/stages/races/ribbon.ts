// The two lengths of woven ribbon and the stitched fold through the loop.
import { context2d, createCanvas } from '../../dom';
import { createRandom, grain } from '../../paint';
import type { Design } from './designs';
import { type Canvas, box, fill, ink, transform } from './drawing';

export function ribbon({ die, ground, outer, inner, seed }: Design) {
  const canvas = createCanvas(156, 1024),
    g = context2d(canvas),
    random = createRandom(67 + seed);
  box(g, ground, 0, 0, 156, 1024);
  for (let k = 0; k < 2; k++) {
    transform(g, k * 156, 0, 0, k ? -1 : 1, 1);
    box(g, inner, 0, 0, 16, 1024);
    box(g, outer, 12, 0, 5, 1024);
    box(g, outer, 22, 0, 12, 1024);
    box(g, inner, 34, 0, 5, 1024);
    box(g, '#230f293d', 0, 0, 7, 1024);
    box(g, '#fffcd894', 7, 0, 2, 1024);
    for (let j = 0; j < 1024; j += 12) box(g, '#ffedb898', 18, j, 2, 7);
    g.restore();
  }
  if (die === 'towers' || die === 'shield' || die === 'port')
    for (let y = -20; y < 1070; y += 52) {
      fill(g, outer, 'M78 ' + y + 'l18 26l-18 26l-18 -26Z');
      fill(g, inner, 'M78 ' + (y + 11) + 'l10 15l-10 15l-10 -15Z');
    }
  for (let x = 2; x < 156; x += 3) box(g, random() > 0.5 ? '#ffefb92b' : '#2c102735', x, 0, 1.5, 1024);
  for (let y = 0; y < 1024; y += 4) {
    ink(g, '#120e272e', 1.5, 'M0 ' + y + 'l156 4');
    ink(g, '#fff8dc28', 1.4, 'M0 ' + (y + 2) + 'l156 4');
  }
  fill(g, '#27163628', 'M0 0L130 0L132 305L104 478L125 745L102 1024H84L92 707L68 503L90 301Z');
  grain(g, 156, 1024, 0.34);
  return canvas;
}

function band(ctx: Canvas, stripe: HTMLCanvasElement, h: number, angle: number, side: number) {
  const w = 81;
  transform(ctx, 0, -213, angle, side, 1);
  ctx.drawImage(stripe, -w / 2, -h, w, h);
  fill(ctx, '#210e1d4d', 'M' + -w / 2 + ' 0l0 ' + -w * 1.24 + 'l' + w + ' ' + w * 0.72 + 'v' + w * 0.52 + 'Z');
  fill(ctx, '#fff9d535', 'M' + -w / 2 + ' ' + -w * 0.99 + 'l' + w + ' ' + w * 0.49 + 'v' + w * 0.1 + 'Z');
  ctx.restore();
}

export function suspension(g: Canvas, stripe: HTMLCanvasElement, stretch: number, flip: number) {
  const height = stretch + 380,
    angle = 0.41 + Math.sin(flip) * 0.09;
  band(g, stripe, height, angle, 1);
  band(g, stripe, height, -angle, -1);
}

export function fold(g: Canvas, stripe: HTMLCanvasElement) {
  g.save();
  const tab = 'M-42 -271L42 -291L42 -224Q42 -216 36 -215H-37Q-42 -216 -42 -224Z';
  g.clip(new Path2D(tab));
  g.drawImage(stripe, 0, 873, 156, 151, -43, -293, 86, 79);
  fill(g, '#270e1e50', 'M-43 -271L43 -292V-284L-43 -262ZM-43 -222L43 -226V-213H-43Z');
  ink(g, '#ffdc8f87', 2.3, 'M-39 -224L41 -226');
  ink(g, '#41182d8c', 2, 'M-42 -254L44 -271M-41 -252L41 -237');
  g.setLineDash([4, 3]);
  ink(g, '#f8dca492', 1.4, 'M-42 -253L44 -270M-42 -251L44 -236M-42 -241H42');
  g.restore();
}
