/* The cut sky, snow line, woods and lakes behind the trail. */
import type { Day } from '../day';
import { clamp, ease, lerp } from '../math';
import { createRandom, grain, setShadow, clearShadow } from '../paint';
import { DAY } from '../time';
import { brushes, type Layout } from './paper';
import type { Ridge } from './ridge';
import { paintClouds } from './weather';
import type { Today } from '../data/today';

const YEAR = {
  winter: { ridge: '#8ba385', edge: '#e6ecd9', wood: '#213f48', fall: '#fffdf4' },
  spring: { ridge: '#9dc06d', edge: '#e8f4ba', wood: '#24554a', fall: '#cbe8f7' },
  summer: { ridge: '#c3b464', edge: '#f5ebb4', wood: '#1f493d', fall: '#ffdc74' },
  fall: { ridge: '#bb8f52', edge: '#f3dfb0', wood: '#403b37', fall: '#f2a640' },
};

export function landscape(
  g: CanvasRenderingContext2D,
  day: Day,
  layout: Layout,
  ridge: Ridge,
  meals: number[],
  today: Today | null,
) {
  const { width: w, height: h, scale, ratio, badge, pad } = layout;
  const { ground, ice, edge, lakes } = ridge;
  const { path, fill, poly, line, oval, rect } = brushes(g);
  const rand = createRandom(182);
  const year = YEAR[day.season];
  const dial = today?.dial ?? day.dial;
  const sun = Array.from({ length: w + 1 }, (_, x) => day.sunAt(dial.at((DAY * x) / w)).altitude);

  // Pick the nearest open spot to solar noon or the middle of the night.
  function clearOfMeals(x: number, radius: number) {
    const gap = radius + badge / 2 + 2;
    const spots = [x, ...meals.flatMap(center => [center - gap, center + gap])];
    return (
      spots
        .filter(
          spot => spot >= radius && spot <= w - radius && meals.every(center => Math.abs(center - spot) >= gap - 0.01),
        )
        .sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0] ?? x
    );
  }
  function paper(c: string, edge: string, xy: number[]) {
    path(xy);
    setShadow(g, { ratio, blur: 5, x: 1, y: -1.6, colour: '#101a3675' });
    fill(c);
    clearShadow(g);
    g.lineJoin = 'round';
    g.strokeStyle = edge;
    g.lineWidth = 1;
    g.stroke();
  }
  function star(x: number, y: number, r: number) {
    poly('#fff5ce', [
      x,
      y - r * 1.35,
      x + r * 0.23,
      y - r * 0.26,
      x + r,
      y,
      x + r * 0.22,
      y + r * 0.2,
      x,
      y + r * 1.3,
      x - r * 0.23,
      y + r * 0.25,
      x - r,
      y,
      x - r * 0.2,
      y - r * 0.2,
    ]);
  }
  function sky() {
    let x: number, y: number, i: number, a: number, k: number;
    const lip = [-2, h],
      s = scale;
    for (x = -2; x <= w + 2; x += 2) lip.push(x, 1.2 + rand() * 0.7 + Math.sin(x / 52) * 0.6);
    lip.push(w + 2, h);
    paper('#152a4a', '#fff1cf', lip);
    g.save();
    g.clip();
    // Short horizontal dabs across solar altitude bands, cooler at dawn than at dusk.
    const night = [
      [36, 48, 82],
      [50, 70, 107],
      [84, 110, 147],
    ];
    const dawn = night.concat([
      [160, 144, 170],
      [218, 170, 164],
      [238, 207, 173],
      [194, 214, 217],
      [138, 182, 205],
    ]);
    const dusk = night.concat([
      [142, 122, 152],
      [214, 142, 122],
      [238, 178, 126],
      [243, 212, 167],
      [144, 187, 208],
    ]);
    const stops = [-28, -18, -12, -7, -3, 1, 6, 12];
    for (y = 0; y < h; y += 4) {
      for (x = 0; x < w; x += 2) {
        a = sun[x]! + (rand() - 0.5) * 0.58 + Math.sin(x * 0.05 + y * 0.45) * 0.56;
        const palette = x < w * 0.4 ? dawn : dusk;
        for (i = 1; i < 7 && a > stops[i]!; i++) {}
        k = Math.round(clamp((a - stops[i - 1]!) / (stops[i]! - stops[i - 1]!), 0, 1) * 9) / 9;
        const color =
          'rgb(' +
          palette[i]!.map(function (v, n) {
            return Math.round(lerp(palette[i - 1]![n]!, v, k) + (y / h) * 25);
          }) +
          ')';
        rect(color, x, y, 2.5, 4.5);
      }
    }
    for (i = 0; i < w * 0.25; i++) {
      x = rand() * w;
      y = rand() * h * 0.6;
      a = rand() * w * 0.046;
      poly(rand() < 0.5 ? '#fef4ce25' : '#4a5e9b1c', [x - a, y, x - a * 0.4, y - 1, x + a, y, x, y + rand() * 2]);
    }
    for (i = 0; i < w * 0.072; i++) {
      x = (0.16 + rand() * 0.49) * w;
      y = (0.04 + rand() * 0.34) * h;
      a = rand() * w * 0.078;
      poly(rand() < 0.55 ? '#fff6dc44' : '#8653921f', [
        x - a,
        y,
        x - a * 0.27,
        y - 1.4,
        x + a * 0.62,
        y - 1.8,
        x + a,
        y - 0.26,
        x + a * 0.13,
        y + 0.5,
      ]);
    }
    // A few cut stars, deliberately spaced so they can't be mistaken for snow.
    [
      [0.032, 0.23],
      [0.094, 0.115],
      [0.577, 0.17],
      [0.68, 0.29],
      [0.712, 0.11],
      [0.755, 0.37],
      [0.842, 0.31],
      [0.912, 0.095],
      [0.947, 0.28],
      [0.982, 0.15],
    ].forEach(function (p) {
      x = p[0]! * w;
      y = p[1]! * h;
      if (sun[Math.floor(x)]! < -9 && y < ground(x) - 5 * s) star(x, y, (1.6 + rand() * 0.65) * s);
    });
    x = clearOfMeals(sun.indexOf(Math.min(...sun)), 8 * s);
    y = 0.145 * h;
    a = s * 8;
    setShadow(g, { ratio, blur: 2, x: 1, y: 1 });
    oval('#fff5d3', x, y, a);
    clearShadow(g);
    oval('#a09f9b55', x - a * 0.32, y - a * 0.24, a * 0.39, a * 0.25, -0.55);
    oval('#aaa9a351', x + a * 0.31, y - a * 0.07, a * 0.27, a * 0.36, 0.45);
    oval('#92999e49', x - a * 0.15, y + a * 0.42, a * 0.23, a * 0.16);
    x = clearOfMeals(sun.indexOf(Math.max(...sun)), 13.5 * s);
    y = 0.158 * h;
    a = 8.2 * s;
    for (i = 0; i < 12; i++) {
      k = (i * Math.PI) / 6;
      line('#ffedab', 1.6 * s, [
        x + Math.cos(k) * a * 1.28,
        y + Math.sin(k) * a * 1.28,
        x + Math.cos(k) * a * 1.64,
        y + Math.sin(k) * a * 1.64,
      ]);
    }
    setShadow(g, { ratio, blur: 2, x: 0.5, y: 1, colour: '#84513275' });
    oval('#ffe291', x, y, a);
    clearShadow(g);
    oval('#ffefae', x - 1, y - 1, a - 0.9);
    g.restore();
  }
  function pine(x: number, y: number, b: number, c: string) {
    const a = b * (0.17 + rand() * 0.1);
    rect(c, x - b * 0.035, y - b * 0.4, b * 0.07, b * 0.44);
    for (let i = 0; i < 3; i++) {
      const t = y - b * (1 - i * 0.235),
        r = a * (0.54 + i * 0.23);
      poly(c, [x, t, x + r, t + b * 0.405, x, t + b * 0.37, x - r, t + b * 0.4]);
    }
  }
  function hill() {
    let i: number, x: number, y: number, r: number;
    path(edge.concat([w + 4, h + 4, -4, h + 4]));
    fill(year.ridge);
    g.save();
    g.clip();
    rect('#7f8c8a', 0, 0, w, ice + 2 * scale);
    rect('#fff9e9', 0, 0, w, ice);
    for (i = 1; i < edge.length / 2; i++) {
      x = edge[i * 2 - 2]!;
      y = edge[i * 2 - 1]!;
      const xx = edge[i * 2]!,
        yy = edge[i * 2 + 1]!,
        t = (yy - y) / Math.max(0.001, xx - x);
      r = rand() * h * 0.28;
      if (t > 0.08) poly('#204a4b28', [x, y - 1, xx, yy - 1, xx + r * 0.61, yy + r, x + r * 0.34, y + r * 0.75]);
      else if (t < -0.07) poly('#fff0ad1f', [x, y, xx, yy - 1, x - r * 0.5, y + r]);
      if (y < ice && t > 0.1) {
        const foot = Math.min(ice - y, 10 * scale);
        poly('#a4b6c7', [x, y, xx, yy, xx + foot * 0.7, ice, x + foot * 0.4, ice, x + foot * 0.35, y + foot * 0.55]);
        poly('#5b7485', [
          x,
          y + foot * 0.23,
          xx,
          yy + foot * 0.53,
          xx + foot * 0.6,
          ice + r * 0.28,
          x + foot * 0.42,
          ice,
          x + foot * 0.28,
          y + foot * 0.8,
        ]);
      }
    }
    for (i = 0; i < w * 0.8; i++) {
      x = rand() * w;
      y = rand() * h;
      r = rand() * 8 * scale;
      poly(rand() < 0.5 ? '#f9eebe37' : '#2b485023', [x, y, x + r, y - r * 0.2, x + r * 0.1, y + 1.3]);
    }
    g.restore();
    line(year.edge, 1, edge);
  }
  function forest() {
    const s = scale,
      edge = [-4, h + 4];
    let x: number, y: number;
    for (x = -3; x < w + 5; x += 2) {
      const foot = h * (0.91 + 0.033 * Math.sin((21 * x) / w) + 0.031 * Math.cos((43 * x) / w));
      y = Math.max(foot, ground(x) + 10 * s);
      y = lerp(h - 29 + 2 * Math.sin(x * 0.14), y, ease((x - 18) / 23));
      edge.push(x, y + rand() * 1.2);
    }
    edge.push(w + 5, h + 4);
    poly(year.wood, edge);
    for (let i = 2; i < edge.length - 2; i += 2) {
      x = edge[i]!;
      y = edge[i + 1]!;
      if (rand() < 0.58 && x > 26) pine(x, y + 2, s * (3 + rand() * 8), year.wood);
    }

    for (let i = 0; i < lakes.length; i++) {
      const { x, y: bottom } = lakes[i]!;
      const left = lakes[i - 1],
        right = lakes[i + 1];
      const s = Math.min(scale, left ? (x - left.x) / 29 : scale, right ? (right.x - x) / 29 : scale);
      const y = Math.min(bottom, h - 6.5 * s);
      oval('#16485f', x, y + 3 * s, 14 * s, 3.4 * s);
      oval('#52b8ce', x, y + 2 * s, 12 * s, 2.6 * s);
      line('#e1faf1', 1, [x - 7 * s, y + 1.6 * s, x + 4 * s, y + 1.4 * s]);
      line('#aee9ea', 1, [x + 2 * s, y + 3 * s, x + 9 * s, y + 3 * s]);
    }
  }

  g.clearRect(0, -pad, w, h + pad);
  sky();
  hill();
  forest();
  const flakes = paintClouds(g, layout, dial, today?.insulin, ground);
  g.save();
  g.beginPath();
  g.rect(0, 2, w, h - 2);
  g.clip();
  grain(g, w, h, 0.26);
  g.restore();
  return { sun, flakes, colour: year.fall };
}
