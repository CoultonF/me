/* The little pictures that change: the calendar's blocks, the laptop, the espresso machine's counter and the watch. */
import { context2d, createCanvas } from './dom';
import { RANGE, toneOf } from './glucose';
import { ICONS } from './icons';
import type { Season } from './seasons';
import { clock, monthName } from './time';

/** Part of a sheet as fractions of its size. */
export interface Cell {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const WIDTH = 1024;
const HEIGHT = 512;

function cell(x: number, y: number, width: number, height: number): Cell {
  return { x: x / WIDTH, y: y / HEIGHT, width: width / WIDTH, height: height / HEIGHT };
}

/** One sheet holds them all, so the scene uploads a single texture. The names match the screens in objects.json. */
export const CELLS = {
  laptop: cell(4, 4, 636, 414),
  tens: cell(652, 264, 120, 120),
  ones: cell(780, 264, 120, 120),
  month: cell(652, 392, 252, 50),
  count: cell(652, 160, 312, 108),
} as const;

const INK = '#2b2a2c';
const RED = '#b5322b';

type Draw = (g: CanvasRenderingContext2D) => void;

function strokeLine(g: CanvasRenderingContext2D, ...points: readonly (readonly [number, number])[]) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.stroke();
}

function fillCircle(g: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  g.beginPath();
  g.arc(x, y, radius, 0, 7);
  g.fill();
}

function fillEllipse(g: CanvasRenderingContext2D, x: number, y: number, across: number, down: number, turn = 0) {
  g.beginPath();
  g.ellipse(x, y, across, down, turn, 0, 7);
  g.fill();
}

const snowflake: Draw = g => {
  g.strokeStyle = '#5b8dbd';
  g.lineWidth = 7;
  for (let i = 0; i < 6; i++) {
    g.save();
    g.rotate((i * Math.PI) / 3);
    strokeLine(g, [0, 0], [0, -50]);
    strokeLine(g, [-13, -45], [0, -31], [13, -45]);
    g.restore();
  }
};

const mitten: Draw = g => {
  g.rotate(0.16);
  g.fillStyle = '#c9463c';
  g.beginPath();
  g.roundRect(-24, -50, 44, 78, 22);
  g.fill();
  fillEllipse(g, 22, 2, 11, 22, 0.62);
  g.fillStyle = '#f4ead6';
  g.beginPath();
  g.roundRect(-28, 22, 52, 22, 8);
  g.fill();
  g.strokeStyle = '#f4ead6';
  g.lineWidth = 6;
  strokeLine(g, [-22, -8], [-13, -18], [-2, -8], [8, -18], [18, -8]);
};

const crocus: Draw = g => {
  g.strokeStyle = '#5f8a4a';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(0, 6);
  g.quadraticCurveTo(3, 30, -2, 50);
  g.stroke();
  g.fillStyle = '#6fa052';
  fillEllipse(g, 15, 36, 17, 6, -0.7);
  for (const [turn, colour] of [
    [-0.55, '#8a74cf'],
    [0.55, '#8a74cf'],
    [0, '#a894e6'],
  ] as const) {
    g.save();
    g.translate(0, 12);
    g.rotate(turn);
    g.fillStyle = colour;
    g.fill(new Path2D('M0 0C-24 -14 -18 -42 0 -58C18 -42 24 -14 0 0'));
    g.restore();
  }
  g.fillStyle = '#f2b632';
  fillEllipse(g, 0, -20, 5, 13);
};

const rainCloud: Draw = g => {
  g.strokeStyle = '#4f86b8';
  g.lineWidth = 6;
  for (const [x, y] of [
    [-22, 20],
    [0, 26],
    [22, 20],
    [-11, 40],
    [11, 42],
  ] as const) {
    strokeLine(g, [x + 3, y - 7], [x - 3, y + 7]);
  }
  g.fillStyle = '#8fb0c8';
  fillCircle(g, -20, -10, 18);
  fillCircle(g, 4, -24, 25);
  fillCircle(g, 27, -8, 16);
  g.fillRect(-22, -12, 50, 20);
};

const sun: Draw = g => {
  g.fillStyle = g.strokeStyle = '#eda62c';
  g.lineWidth = 8;
  for (let i = 0; i < 8; i++) {
    const x = Math.cos((i * Math.PI) / 4);
    const y = Math.sin((i * Math.PI) / 4);
    strokeLine(g, [x * 36, y * 36], [x * 50, y * 50]);
  }
  fillCircle(g, 0, 0, 26);
  g.fillStyle = '#f7c85a';
  fillCircle(g, -5, -6, 15);
};

const popsicle: Draw = g => {
  g.fillStyle = '#c99a63';
  g.fillRect(-6, 26, 12, 28);
  g.fillStyle = '#d8433a';
  g.beginPath();
  g.roundRect(-24, -54, 48, 84, 22);
  g.fill();
  g.fillStyle = '#f0a53a';
  g.fillRect(-24, -26, 48, 28);
  g.fillStyle = '#f7e2b0';
  g.beginPath();
  g.roundRect(-24, 2, 48, 28, 6);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.45)';
  g.beginPath();
  g.roundRect(-15, -42, 8, 54, 4);
  g.fill();
};

const leaf: Draw = g => {
  g.rotate(0.35);
  g.strokeStyle = '#8a5a2b';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(0, 20);
  g.quadraticCurveTo(4, 40, -5, 54);
  g.stroke();
  g.fillStyle = '#e0a02c';
  g.fill(new Path2D('M0 -52C14 -30 44 -26 40 2C37 24 14 26 0 24C-14 26 -37 24 -40 2C-44 -26 -14 -30 0 -52'));
  g.strokeStyle = '#b9761f';
  g.lineWidth = 4;
  strokeLine(g, [0, 22], [0, -34]);
  strokeLine(g, [0, 6], [-22, -10]);
  strokeLine(g, [0, 6], [22, -10]);
};

const pumpkin: Draw = g => {
  g.fillStyle = '#d9752a';
  fillEllipse(g, -24, 12, 20, 32);
  fillEllipse(g, 24, 12, 20, 32);
  fillEllipse(g, 0, 12, 24, 32);
  g.fillStyle = '#ee9340';
  fillEllipse(g, -3, 12, 13, 29);
  g.strokeStyle = '#5f7a3c';
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(0, -18);
  g.quadraticCurveTo(-1, -34, 11, -42);
  g.stroke();
};

const BLOCK_PICTURES: Record<Season, readonly [tens: Draw, ones: Draw]> = {
  winter: [snowflake, mitten],
  spring: [crocus, rainCloud],
  summer: [sun, popsicle],
  fall: [leaf, pumpkin],
};

export interface SmallScreens {
  /** The day the window shows. */
  readonly day: string;
  /** Set when that day only stands for a season: then the blocks show pictures, because nothing here is about it. */
  readonly season: Season | null;
  /** Null until it has arrived. */
  readonly laptop: CanvasImageSource | null;
  /** GitHub contributions of the last year. Null until they are known. */
  readonly count: number | null;
}

export function drawSmallScreens(sheet: HTMLCanvasElement, { day, season, laptop, count }: SmallScreens): void {
  sheet.width = WIDTH;
  sheet.height = HEIGHT;
  const g = context2d(sheet);
  if (laptop) g.drawImage(laptop, 4, 4, 636, 414);

  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  if (season) {
    BLOCK_PICTURES[season].forEach((draw, i) => {
      g.save();
      g.translate(712 + 128 * i, 325);
      g.scale(0.92, 0.92);
      g.lineCap = g.lineJoin = 'round';
      draw(g);
      g.restore();
    });
  } else {
    g.fillStyle = INK;
    g.font = '800 128px Rubik, sans-serif';
    g.fillText(day.slice(8, 9), 712, 371);
    g.fillText(day.slice(9), 840, 371);
  }
  g.fillStyle = RED;
  g.font = '800 46px Rubik, sans-serif';
  // Hair spaces, as on a printed block
  g.fillText([...monthName(day).slice(0, 3).toUpperCase()].join('\u200a'), 778, 434);

  if (count !== null) {
    g.fillStyle = '#fff7d3';
    g.font = '700 100px Rubik, sans-serif';
    [...String(Math.min(count, 9999)).padStart(4)].forEach((digit, i) => g.fillText(digit, 652 + 78 * (i + 0.5), 249));
  }
}

const FACE_COLOURS = { low: '#ff5a4d', in: '#53e689', high: '#ffb340' } as const;

export function createWatchFace(): HTMLCanvasElement {
  return createCanvas(256, 320);
}

/** The time, the way into the activities and a ring with the glucose. `glucose` is null when the sensor was silent. */
export function drawWatchFace(face: HTMLCanvasElement, at: number, glucose: number | null): void {
  const g = context2d(face);
  g.fillStyle = '#05070b';
  g.fillRect(0, 0, 256, 320);

  const time = clock(at).slice(0, -3);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.font = `700 ${time.length > 4 ? 88 : 108}px Rubik, sans-serif`;
  g.fillText(time, 128, 148);

  g.fillStyle = '#4a200c';
  fillCircle(g, 72, 232, 47);
  g.save();
  g.translate(34, 193);
  g.scale(3.2, 3.2);
  g.strokeStyle = '#ff7a33';
  g.lineWidth = 2.7;
  g.lineCap = g.lineJoin = 'round';
  g.stroke(new Path2D(ICONS.run.path));
  g.restore();

  g.strokeStyle = glucose === null ? '#4b515c' : FACE_COLOURS[toneOf(glucose)];
  g.lineWidth = 11;
  g.beginPath();
  g.arc(184, 232, 42, 0, 7);
  g.stroke();
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  g.font = `700 ${glucose !== null && glucose >= RANGE.high ? 34 : 40}px Rubik, sans-serif`;
  g.fillText(glucose === null ? '–' : glucose.toFixed(1), 184, 235);
}
