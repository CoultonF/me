/* Sky and room colours by the height and direction of the sun. */
import { lerp, smooth, type Rgb } from '../math';
import type { Light } from '../day';
import type { SceneState } from './types';

function colour(hex: string): Rgb {
  const channel = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255;
  return [channel(0), channel(2), channel(4)];
}
function mix(a: Rgb, b: Rgb, k: number): Rgb {
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

type Row = [
  altitude: number,
  zenith: string,
  middle: string,
  horizon: string,
  glow: string,
  room: string,
  shade: string,
  lit: string,
  sun: string,
  strength: number,
];
function palette(rows: Row[]) {
  return rows.map(([altitude, zenith, middle, horizon, glow, room, shade, lit, sun, strength]) => ({
    altitude,
    colours: [zenith, middle, horizon, glow, room, shade, lit, sun].map(colour),
    strength,
  }));
}
const PM = palette([
  [16, '5f97c6', '9cc2da', 'e0e7da', 'ffe9ac', 'd6d2ca', '9fb8d2', 'fbf6e6', 'ffe9b8', 1],
  [9, '6496c4', 'a2c0d4', 'efdcb6', 'ffdc8c', 'c9c3ba', '8fabcb', 'fdeccb', 'ffd98c', 1],
  [5.6, '6187b6', 'a5b3c4', 'f7cb88', 'ffc862', 'a5a0a5', '7f96be', 'fbd3a0', 'ffba62', 1],
  [0.6, '5674a6', 'a595ab', 'f8ab62', 'ff9e4a', '8a8496', '6d7fae', 'f0ae86', 'ff9444', 0.75],
  [-2, '4c5f87', '83749c', 'ee8b62', 'ff8250', '6c6a86', '6175a2', '7d84ac', 'ff8a50', 0],
  [-5, '374a76', '55618d', 'c17f78', 'e57d62', '4d5273', '536793', '5f719b', 'ff8a50', 0],
  [-9, '22335d', '344a78', '6c6d92', '8b6e88', '353f62', '3f527d', '465983', 'ff8a50', 0],
  [-16, '152242', '213459', '304a72', '304a72', '27324f', '32466c', '32466c', 'ff8a50', 0],
]);
const AM = palette([
  [16, '5f97c6', '9cc2da', 'd9e4e0', 'e8e9d8', 'd2d1ca', '9fb8d2', 'fbf6e6', 'ffe9b8', 1],
  [9, '74a1c9', 'a8c6d9', 'dbe0dc', 'e9e3d6', 'c4c4c1', '95afcd', 'f8ecd6', 'ffdf9e', 1],
  [4, '7c9fc6', 'b4c0d4', 'e4d3cf', 'ecd0c4', 'a2a6ae', '87a0c4', 'f6d9c0', 'ffc77c', 1],
  [0.6, '7291bd', 'bfb0c8', 'd9b6c0', 'efb6ae', '8b90a3', '7990b8', 'eebfae', 'ffa866', 0.8],
  [-2, '587aa9', 'a98fb4', '9f95b6', 'e0a0ac', '6e7792', '6a81ac', '7487b0', 'ff8a50', 0],
  [-5, '405a8b', '6f76a4', '6a78a2', '97849f', '515c7d', '556c98', '5b719c', 'ff8a50', 0],
  [-9, '293d69', '425882', '4a6391', '4a6391', '384668', '42577f', '465c86', 'ff8a50', 0],
  [-16, '152242', '213459', '304a72', '304a72', '27324f', '32466c', '32466c', 'ff8a50', 0],
]);
function sample(rows: typeof PM, height: number) {
  let i = 0;
  while (i < rows.length - 2 && height < rows[i + 1]!.altitude) i++;
  const a = rows[i]!,
    b = rows[i + 1]!;
  const k = smooth(a.altitude, b.altitude, height);
  return { colours: a.colours.map((c, j) => mix(c, b.colours[j]!, k)), strength: lerp(a.strength, b.strength, k) };
}
export interface Look extends Light {
  zenith: Rgb;
  middle: Rgb;
  horizon: Rgb;
  glow: Rgb;
  shade: Rgb;
  lit: Rgb;
  morning: number;
  useSun: boolean;
  keyAzimuth: number;
  keyAltitude: number;
  exposure: number;
}
export function look({ sun, moon, lamp }: SceneState, moonAltitude = moon.altitude): Look {
  const { altitude, azimuth } = sun;
  let morning = altitude < -16 ? 0 : 1 - smooth(135, 178, azimuth);
  if (azimuth > 300 || azimuth < 10) morning = altitude > -30 && azimuth < 10 ? 1 : 0;
  const pm = sample(PM, altitude),
    am = morning > 0 ? sample(AM, altitude) : pm;
  const sky = (i: number) => mix(pm.colours[i]!, am.colours[i]!, morning);
  const night = smooth(-4, -12, altitude);
  const moonlight = night * smooth(-1, 9, moonAltitude) * (0.12 + 0.88 * Math.pow(moon.lit, 1.4));
  const lift = (index: number, hex: string, k: number) => mix(sky(index), colour(hex), k * moonlight);
  const horizon = lift(2, '5d7ba8', 0.8);
  let room = lift(4, '3a4a70', 0.75);
  if (night > 0 && moonlight < 0.3) room = mix(room, colour('26324f'), night * (0.3 - moonlight) * 1.5);
  const low = smooth(-9, -1.5, altitude) * smooth(11, 3, altitude) * 0.85;
  const reflected = (i: number) => room[i]! * 0.74 + horizon[i]! * 0.37;
  room = mix(room, [reflected(0), reflected(1), reflected(2)], low);
  const useSun = altitude > -3.5;
  const keyAzimuth = useSun ? azimuth : moon.azimuth;
  const keyAltitude = Math.max(useSun ? altitude : moonAltitude, 0.5);
  const strength = useSun ? lerp(pm.strength, am.strength, morning) * smooth(-0.6, 2.2, altitude) : moonlight * 0.62;
  const key = useSun ? sky(7) : colour('9fb9ea');
  const turn = ((keyAzimuth - 238) * Math.PI) / 180,
    angle = (keyAltitude * Math.PI) / 180;
  return {
    sun,
    lamp,
    night,
    room,
    morning,
    zenith: lift(0, '20376a', 0.85),
    middle: lift(1, '37558c', 0.8),
    horizon,
    glow: sky(3),
    shade: lift(5, '405888', 0.7),
    lit: lift(6, 'a9c0dc', 0.95),
    useSun,
    keyAzimuth,
    keyAltitude,
    strength,
    key: mix([0, 0, 0], key, strength),
    direction: [Math.sin(turn) * Math.cos(angle), Math.sin(angle), Math.cos(turn) * Math.cos(angle)],
    exposure: 1 + 1.05 * smooth(-2.5, 3, altitude) * (1 - lamp),
  };
}
