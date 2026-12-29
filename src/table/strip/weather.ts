/* Clouds for doses by hand, and insulin falling as snow, rain, seeds or leaves. */
import type { Insulin } from '../data/today';
import { ease, lerp } from '../math';
import { createRandom } from '../paint';
import type { Season } from '../seasons';
import { DAY, type Dial } from '../time';
import type { Layout } from './paper';

interface Flake {
  along: number;
  x: number;
  y: number;
  end: number;
  phase: number;
  radius: number;
  speed: number;
}

const CLOUD =
  'M-.92 .3C-1.12 -.02 -.91 -.69 -.55 -.55C-.43 -1.42 .12 -1.38 .24 -.72C.54 -1 .74 -.5 .73 -.24C1.01 -.25 1.07 .37 .84 .4Z';
const MAX_FLAKES = 2000;
const MAX_VISIBLE = 480;

export function paintClouds(
  g: CanvasRenderingContext2D,
  { scale, width, xAt }: Layout,
  dial: Dial,
  insulin: Insulin | undefined,
  ground: (x: number) => number,
) {
  const flakes: Flake[] = [];
  if (!insulin) return flakes;
  const bank = new Path2D();
  const cloud = new Path2D(CLOUD);
  const bySlot = new Map<number, { x: number; y: number; radius: number; along: number }>();
  insulin.byHand.forEach(({ at, units }, i) => {
    const x = xAt(at),
      y = (units > 6 ? 19 : i % 2 ? 10 : 18) * scale;
    const radius = (4 + units * 2.1) * scale;
    const height = Math.min(8 * scale, radius * 0.51);
    bySlot.set(Math.min(insulin.delivered.length - 1, Math.floor((at - dial.start) / 300)), {
      x,
      y,
      radius,
      along: dial.along(at),
    });
    bank.addPath(cloud, new DOMMatrix([radius, 0, 0, height, x, y]));
  });
  // Fill the silhouettes together so even many overlapping clouds have a single outline.
  g.save();
  g.globalAlpha = 0.5;
  g.fillStyle = '#bdd1dd';
  g.fill(bank);
  g.fillStyle = '#f9f8eb';
  g.fill(bank);
  g.restore();

  const total = insulin.delivered.reduce((sum, amount) => sum + amount, 0);
  const stride = Math.max(1, Math.round(total * 10) / MAX_FLAKES);
  let sum = 0;
  insulin.delivered.forEach((amount, i) => {
    sum += amount;
    const count = Math.round(Math.round(sum * 10) / stride);
    const dose = bySlot.get(i);
    // Keep each shower's pattern as older doses leave the day.
    const random = createRandom(dose ? Math.round(dose.along) + 1 : Math.round((dial.start + 300 * i) / 300));
    while (flakes.length < count) {
      const x = dose ? dose.x + (random() - 0.5) * dose.radius * 1.88 : xAt(dial.start + 300 * (i + random()));
      const y = dose ? dose.y + 1 : 2;
      flakes.push({
        along: dose?.along ?? (x * DAY) / width,
        x,
        y,
        end: Math.max(ground(x), y + 1),
        phase: random(),
        radius: (0.42 + random() * 0.58) * scale,
        speed: 0.035 + random() * 0.045,
      });
    }
  });
  return flakes;
}

export function falling(
  g: CanvasRenderingContext2D,
  flakes: Flake[],
  colour: string,
  season: Season,
  scale: number,
  seconds: number,
  along: number,
) {
  const rain = season === 'spring';
  g.globalAlpha = rain ? 0.9 : 0.86;
  g.fillStyle = colour;
  g.beginPath();
  let drawn = 0;
  for (const flake of flakes) {
    const distance = Math.abs(along - flake.along);
    if (distance >= 5400) continue;
    if (++drawn > MAX_VISIBLE) break;
    const k = (flake.phase + seconds * flake.speed * (rain ? 2.1 : 1)) % 1,
      progress = Math.min(1, k * 1.14);
    const a = Math.min(1, k * 9, (1 - k) * 8) * flake.radius * ease((5400 - distance) / 1800);
    const x = flake.x + (rain ? 0 : Math.sin(k * Math.PI * 2 + flake.radius * 17) * progress * 2 * scale),
      y = lerp(flake.y, flake.end, progress);
    if (rain) {
      g.moveTo(x, y - a * 2.6);
      g.quadraticCurveTo(x + a * 1.7, y + a, x, y + a);
      g.quadraticCurveTo(x - a * 1.7, y + a, x, y - a * 2.6);
    } else if (season === 'fall') {
      const angle = k * 9 + flake.radius * 20,
        c = Math.cos(angle) * a * 1.7,
        e = Math.sin(angle) * a * 1.7;
      g.moveTo(x - c, y - e);
      g.quadraticCurveTo(x - e * 0.8, y + c * 0.8, x + c, y + e);
      g.quadraticCurveTo(x + e * 0.8, y - c * 0.8, x - c, y - e);
    } else {
      g.moveTo(x + a, y);
      g.arc(x, y, a, 0, Math.PI * 2);
    }
  }
  g.fill();
  g.globalAlpha = 1;
}
