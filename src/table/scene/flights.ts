/* Balloons and geese crossing the sky. */
import { lerp, smooth } from '../math';
import type { Season } from '../seasons';
import { GLASS } from './layout';
import type { Frame } from './objects';

type Flight = [start: number, end: number, from: number, to: number, height: number, degrees: number, cell: number];
const FLIGHTS: Partial<Record<Season, Flight[]>> = {
  summer: [
    [6.2, 9.9, 243, 268, 0.25, 2.5, 0],
    [7.1, 10.4, 262, 236, 0.2, 1.5, 1],
    [18.9, 22, 268, 244, 0.26, 2.5, 1],
    [19.7, 21.8, 240, 256, 0.19, 1.4, 0],
  ],
  fall: [
    [7.5, 8.6, 274, 196, 0.28, 7.2, 2],
    [17.35, 18.4, 272, 192, 0.29, 7.2, 2],
  ],
};
export function fly(
  { brush, layout, state, light, uniforms, textures }: Frame,
  season: Season,
  share: number,
  near: number,
) {
  const flights = FLIGHTS[season];
  if (!flights || share < 0.02) return;
  const { horizon, top, focal, ppd, centre, width } = layout;
  const { hour, seconds, sun } = state;
  const azimuth = layout.azimuth(state.azimuth);
  flights.forEach(([start, end, from, to, height, degrees, cell], i) => {
    const k = (hour - start) / (end - start);
    if (k <= 0 || k >= 1) return;
    const geese = cell === 2;
    const w = degrees * ppd,
      h = w * (geese ? 0.45 : 1.32);
    const x = centre + (lerp(from, to, k) - azimuth) * ppd;
    if (x < -w || x > width + w) return;
    const lift = geese ? 1 : Math.pow(Math.sin(Math.PI * k), 0.55);
    const y =
      horizon -
      ((top * focal) / GLASS) * height * lift +
      (geese ? 0 : h * 0.3) +
      Math.sin(seconds * (geese ? 0.9 : 0.35) + i * 2) * w * 0.03;
    const fire = geese
      ? 0
      : Math.pow(Math.max(0, Math.sin(seconds * 0.8 + i * 2.1)), 12) * smooth(9, 0, sun.altitude) * 0.55;
    const colour = light.shade.map(
      (v, j) =>
        v * 1.3 * (1 - 0.55 * light.strength) +
        light.lit[j]! * 1.05 * 0.55 * light.strength +
        [1, 0.62, 0.26][j]! * fire,
    );
    const source = geese
      ? [0.5, Math.floor(seconds * 4.5) % 2 ? 110 / 256 : 0, 0.5, 108 / 256]
      : [cell * 0.25, 0, 0.25, 168 / 256];
    brush.shape('sheet');
    brush.use(
      'screen',
      uniforms,
      { tD: textures['air']! },
      {
        uR: [width, near],
        uQ: new Float32Array([x - w / 2, y - h / 2, x + w / 2, y - h / 2, x + w / 2, y + h / 2, x - w / 2, y + h / 2]),
        uU: source,
        uCol: colour,
        uAl: Math.min(1, k * 16, (1 - k) * 16) * share,
      },
    );
    brush.quad();
  });
}
