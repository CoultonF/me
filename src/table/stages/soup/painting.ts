// The two clock faces and the canvas fallback when WebGL is unavailable.
import type { Light } from '../../day';
import { createCanvas, context2d } from '../../dom';
import { lerp } from '../../math';
import * as art from './flat';
import type { Point } from './glyphs';
import type { View } from './kitchen';
import { pose, type State } from './motion';
import type { Piece } from './recipe';
import { hiddenByDrop } from './render';
import { tau, type Strand } from './strand';
const { sin, cos } = Math;
export function clockArt({ radius: R, ratio: D }: View, [rangeStart, rangeEnd]: Point, flat: boolean) {
  let r = Math.ceil(R * 1.23 * D),
    v = createCanvas(2 * r, 2 * r),
    c = context2d(v);
  c.translate(r, r);
  c.scale((R * D) / 1000, (R * D) / 1000);
  c.lineCap = 'round';
  c.strokeStyle = '#63371eab';
  c.lineWidth = 5;
  for (let i = 0; i < 24; i++) {
    let a = (i * tau) / 24;
    c.beginPath();
    c.moveTo(980 * cos(a), 980 * sin(a));
    c.lineTo((i % 3 ? 961 : 940) * cos(a), (i % 3 ? 961 : 940) * sin(a));
    c.stroke();
  }
  c.save();
  c.translate(0, -1113);
  c.fillStyle = '#f4a72d';
  c.beginPath();
  c.arc(0, 0, 37, 0, tau);
  c.fill();
  c.strokeStyle = '#da7921';
  c.lineWidth = 9;
  for (let i = 0; i < 12; i++) {
    c.rotate(tau / 12);
    c.beginPath();
    c.moveTo(51, 0);
    c.lineTo(i % 2 ? 61 : 72, 0);
    c.stroke();
  }
  c.beginPath();
  c.arc(-5, -6, 23, 3.4, 4.9);
  c.strokeStyle = '#ffe383';
  c.stroke();
  c.restore();
  c.translate(0, 1111);
  c.lineJoin = 'round';
  c.fillStyle = '#f6d98d';
  c.strokeStyle = '#c98f37';
  c.lineWidth = 7;
  let moon = new Path2D('M-8 -51A52 52 0 1 0 49 23Q-20 34 -8 -51');
  c.fill(moon);
  c.stroke(moon);
  c.fillStyle = '#e39b32';
  c.fill(new Path2D('M24 -43L29 -29 41 -24 29 -19 24 -6 19 -19 6 -24 19 -29Z'));
  const ticks = v;
  if (!flat) return { ticks, band: null };
  v = createCanvas(r * 2, r * 2);
  c = context2d(v);
  c.translate(r, r);
  c.scale(R * D, R * D);
  c.beginPath();
  c.arc(0, 0, rangeEnd, 0, tau);
  c.moveTo(rangeStart, 0);
  c.arc(0, 0, rangeStart, 0, tau, true);
  c.fillStyle = '#ffe38985';
  c.fill('evenodd');
  c.lineWidth = 0.013;
  c.strokeStyle = '#ffedac57';
  c.stroke();
  return { ticks, band: v };
}
export function drawClock(g: CanvasRenderingContext2D, view: View, clock: ReturnType<typeof clockArt>, day: boolean) {
  for (const layer of [day && clock.band, clock.ticks]) {
    if (!layer) continue;
    const size = layer.width / view.ratio;
    g.drawImage(layer, view.x - size / 2, view.y - size / 2, size, size);
  }
}

export function createFlat(paper: HTMLCanvasElement, field: Strand | null, start: number) {
  const tiles = new Map<string, HTMLCanvasElement>();
  let silver: HTMLCanvasElement, day: boolean;
  function tile(o: Piece) {
    const big = o.h > 0.115;
    const tone = o.kind === 'letter' && o.tone !== 'in' ? o.tone : null;
    const key =
      o.kind === 'carrot'
        ? String(o.seed)
        : o.kind === 'star'
          ? '*' + String(o.data.units === null)
          : tone + o.letter + big;
    let image = tiles.get(key);
    if (!image) {
      if (o.kind === 'carrot') image = art.carrot(178, Math.floor(o.seed * 1000));
      else if (o.kind === 'star') image = art.tile('*', o.data.units !== null, 48);
      else image = art.tile(o.letter, tone, o.letter === '.' ? 84 : big ? 360 : 64);
      tiles.set(key, image);
    }
    return image;
  }
  function resize({ width, height, x, y, radius, ratio }: View, light: Light, isDay: boolean) {
    day = isDay;
    paper.width = Math.round(width * ratio);
    paper.height = Math.round(height * ratio);
    const g = context2d(paper);
    g.scale(ratio, ratio);
    art.table(g, width, height, x, y, radius, light, day);
    silver = art.silver(Math.ceil(radius * ratio * 1.3), light);
  }
  function draw(g: CanvasRenderingContext2D, view: View, light: Light, state: State) {
    const { radius: R, x: X, y: Y, ratio: D } = view;
    const { face, motion, letters, recipe, laid, afloat } = state;
    const { spoon, drop, wet, lifted, rise } = pose(state);
    if (day !== (face === 'day')) resize(view, light, !day);
    function put(o: Piece, x: number, y: number, h: number, turn: number) {
      const coin = o.kind === 'carrot';
      if (!coin && o.letter === '.') h *= 0.344;
      const z = h * (coin ? 1.18 : 1 / 0.69);
      g.setTransform(cos(turn) * D, sin(turn) * D, -sin(turn) * D, cos(turn) * D, x * D, y * D);
      g.drawImage(tile(o), -0.5 * z, (coin ? -0.47 : -0.46) * z, z, z);
    }
    g.save();
    g.translate(X, Y);
    g.scale(R, R);
    for (const p of recipe.herbs) {
      if (hiddenByDrop(p, drop)) continue;
      if (p.leaf) art.leaf(g, p.x, p.y, p.a, p.h * (day ? 0.016 : 0.028));
      else {
        g.fillStyle = '#ffd56191';
        g.beginPath();
        g.arc(p.x, p.y, p.h, 0, tau);
        g.fill();
        g.strokeStyle = '#fff6a0';
        g.lineWidth = 0.004;
        g.beginPath();
        g.arc(p.x, p.y, p.h, 0.46, 2.1);
        g.stroke();
      }
    }
    if (drop[2]) art.drop(g, drop, paper);
    if (field && afloat > 0 && laid > 0) art.strand(g, field, laid, afloat, start);
    g.restore();
    if (motion && wet > 0.12) {
      g.strokeStyle = 'rgba(255,230,143,' + wet * 0.64 + ')';
      g.lineWidth = R * 0.014;
      g.beginPath();
      g.arc(X + R * spoon[0], Y + R * spoon[1], 0.223 * R, spoon[2] + 1.5, spoon[2] + 4.8);
      g.stroke();
    }
    for (const o of recipe.items) {
      if (
        o.kind === 'dish' ||
        o === lifted ||
        (o.kind === 'star' && face !== 'loop') ||
        (!letters && o.kind === 'letter')
      )
        continue;
      g.globalAlpha = o.kind === 'letter' ? letters * (o.h < 0.1 ? (face === 'loop' ? 0.18 : 0.62 * o.faint) : 1) : 1;
      put(o, X + o.x * R, Y + o.y * R, R * o.h, o.a);
    }
    g.setTransform(D, 0, 0, D, 0, 0);
    g.globalAlpha = 1;
    art.spoon(g, X + spoon[0] * R, Y + spoon[1] * R, spoon[2], spoon[3] * R * 0.001, wet, silver);
    if (lifted)
      put(
        lifted,
        X + R * spoon[0],
        Y + R * spoon[1],
        lerp(
          lifted.h * R,
          lifted.kind === 'letter' && lifted.letter === '.' ? 0.49 * R : Math.min(0.225 * R, Math.max(25, R * 0.185)),
          rise,
        ),
        lerp(lifted.a, 0.08, rise),
      );
  }
  return { draw, resize };
}
