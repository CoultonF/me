/*
 * The paint box: plank table, gingham, paper tooth and soft shadows, all in gouache.
 * Everything takes a 2D context and draws in CSS pixels.
 */
import { clamp, ease, type Rgb } from './math';
import { context2d, createCanvas } from './dom';
import type { Light } from './day';

export type Random = () => number;

/** The same numbers for the same seed, so a picture looks the same every time it is drawn. */
export function createRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

/** A canvas sized for the screen whose context is already scaled to CSS pixels. */
export interface Sheet {
  readonly canvas: HTMLCanvasElement;
  readonly g: CanvasRenderingContext2D;
  /** Canvas pixels per CSS pixel. */
  readonly ratio: number;
}

export function createSheet(width: number, height: number, maxRatio = 2): Sheet {
  const ratio = Math.min(maxRatio, window.devicePixelRatio || 1);
  const canvas = createCanvas(width * ratio, height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const g = context2d(canvas);
  g.scale(ratio, ratio);
  return { canvas, g, ratio };
}

const TOOTH = 256;
let tooth: HTMLCanvasElement | null = null;

/** Smooth noise on a coarse grid that repeats at the edge of the tile. */
function lattice(random: Random, cells: number): (x: number, y: number) => number {
  const values = Array.from({ length: cells * cells }, random);
  const value = (column: number, row: number) => values[(row % cells) * cells + (column % cells)]!;
  return (x, y) => {
    const column = Math.floor((x * cells) / TOOTH);
    const row = Math.floor((y * cells) / TOOTH);
    const u = ease((x * cells) / TOOTH - column);
    const v = ease((y * cells) / TOOTH - row);
    const top = value(column, row) * (1 - u) + value(column + 1, row) * u;
    const bottom = value(column, row + 1) * (1 - u) + value(column + 1, row + 1) * u;
    return top * (1 - v) + bottom * v;
  };
}

/** A tile of paper tooth: broad pigment drift under fine grain. */
function paperTooth(): HTMLCanvasElement {
  if (tooth) return tooth;
  const canvas = createCanvas(TOOTH, TOOTH);
  const g = context2d(canvas);
  const image = g.createImageData(TOOTH, TOOTH);
  const random = createRandom(77);
  const broad = lattice(random, 6);
  const middle = lattice(random, 17);
  const fine = lattice(random, 53);
  for (let y = 0, i = 0; y < TOOTH; y++) {
    for (let x = 0; x < TOOTH; x++, i += 4) {
      const drift = (broad(x, y) - 0.5) * 70 + (middle(x, y) - 0.5) * 46 + (fine(x, y) - 0.5) * 38;
      image.data.fill(128 + drift + (random() - 0.5) * 34, i, i + 3);
      image.data[i + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
  tooth = canvas;
  return tooth;
}

/** Paper tooth over what is already drawn. */
export function grain(g: CanvasRenderingContext2D, width: number, height: number, strength = 0.16): void {
  g.save();
  g.globalAlpha = strength;
  g.globalCompositeOperation = 'overlay';
  g.fillStyle = g.createPattern(paperTooth(), 'repeat')!;
  g.fillRect(0, 0, width, height);
  g.restore();
}

/** The plank table seen from straight above. `scale` is CSS pixels per metre: a 24 cm bowl drawn 300 px wide is 1250. */
export function wood(g: CanvasRenderingContext2D, width: number, height: number, scale: number, seed = 21): void {
  const random = createRandom(seed);
  const plank = 0.052 * scale;
  let y = -random() * plank;
  while (y < height) {
    let x = -random() * 0.62 * scale;
    while (x < width) {
      const length = 0.62 * scale * (0.85 + random() * 0.3);
      const dark = random();
      const colour = [158 - 34 * dark, 98 - 26 * dark, 60 - 18 * dark].map(Math.round);
      g.fillStyle = `rgb(${colour.join()})`;
      g.fillRect(x, y, length, plank + 0.6);
      g.save();
      g.beginPath();
      g.rect(x, y, length, plank);
      g.clip();
      for (let i = 0; i < 9; i++) {
        const from = y + random() * plank;
        const bend = (random() - 0.5) * plank * 0.22;
        g.strokeStyle =
          random() < 0.6 ? `rgba(70,34,16,${0.07 + random() * 0.14})` : `rgba(255,206,150,${0.04 + random() * 0.08})`;
        g.lineWidth = 0.6 + random() * plank * 0.06;
        g.beginPath();
        g.moveTo(x, from);
        g.bezierCurveTo(x + length * 0.3, from + bend, x + length * 0.6, from - bend, x + length, from + bend * 0.4);
        g.stroke();
      }
      g.restore();
      g.fillStyle = 'rgba(48,22,10,.5)';
      g.fillRect(x + length - 1, y, 1.2, plank);
      x += length;
    }
    g.fillStyle = 'rgba(48,22,10,.55)';
    g.fillRect(0, y + plank - 1, width, 1.3);
    y += plank;
  }
  grain(g, width, height, 0.2);
}

/** Blue gingham, turned a little, as under the soup. The same `scale` as `wood`. */
export function gingham(
  g: CanvasRenderingContext2D,
  width: number,
  height: number,
  scale: number,
  turn = -0.175,
): void {
  const check = 0.0148 * scale;
  const reach = Math.hypot(width, height);
  const random = createRandom(5);
  g.save();
  g.fillStyle = '#eef2f7';
  g.fillRect(0, 0, width, height);
  g.translate(width / 2, height / 2);
  g.rotate(turn);
  g.fillStyle = 'rgba(34,82,158,.60)';
  for (let x = -reach; x < reach; x += 2 * check) {
    g.fillRect(x, -reach, check, 2 * reach);
    g.fillRect(-reach, x, 2 * reach, check);
  }
  g.globalAlpha = 0.1;
  g.lineWidth = 1;
  g.strokeStyle = '#0d2a5c';
  for (let y = -reach; y < reach; y += 3) {
    g.beginPath();
    g.moveTo(-reach, y + random());
    g.lineTo(reach, y + random());
    g.stroke();
  }
  g.strokeStyle = '#fff';
  for (let x = -reach; x < reach; x += 3) {
    g.beginPath();
    g.moveTo(x + random(), -reach);
    g.lineTo(x + random(), reach);
    g.stroke();
  }
  g.restore();
  grain(g, width, height, 0.18);
}

interface Shadow {
  /** Canvas pixels per CSS pixel: shadows ignore the context's own scale. */
  ratio: number;
  blur: number;
  x?: number;
  y?: number;
  colour?: string;
}

/** A soft shadow for everything drawn from now on, until `clearShadow`. */
export function setShadow(g: CanvasRenderingContext2D, { ratio, blur, x = 0, y = 0, colour }: Shadow): void {
  g.shadowColor = colour ?? 'rgba(16,20,34,.5)';
  g.shadowBlur = blur * ratio;
  g.shadowOffsetX = x * ratio;
  g.shadowOffsetY = y * ratio;
}

export function clearShadow(g: CanvasRenderingContext2D): void {
  g.shadowColor = 'transparent';
  g.shadowBlur = g.shadowOffsetX = g.shadowOffsetY = 0;
}

const LAMP: Rgb = [1, 0.72, 0.42];

/** Lays the room's light over finished art, so a dish at dusk belongs to the same evening as the window. */
export function tint(g: CanvasRenderingContext2D, width: number, height: number, { room, key, lamp }: Light): void {
  const colour = room.map((value, i) => value * 0.62 + 0.3 + key[i]! * 0.3 + LAMP[i]! * lamp * 0.62);
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = rgb(colour);
  g.fillRect(0, 0, width, height);
  g.restore();
}

/** Colour values from 0 to 1 as a CSS colour. */
export function rgb(colour: readonly number[], alpha?: number): string {
  const channels = colour.map(value => Math.round(clamp(value, 0, 1) * 255)).join();
  return alpha === undefined ? `rgb(${channels})` : `rgba(${channels},${alpha})`;
}
