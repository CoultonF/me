/* Where the objects stand, in metres, with the eye at the origin looking along z. */
import atlas from './art/objects.json';
import { clamp, type Vec3 } from '../math';
import type { Box } from '../stage';
import type { ThingName, DogPose, SceneState } from './types';

type Surface = 'table' | 'sill' | 'books';
type Place = [name: ThingName, x: number, z: number, on: Surface, size: number, flip?: boolean];
const WIDE: Place[] = [
  ['mat', -0.02, 1.1, 'table', 1],
  ['bowl', -0.04, 1.12, 'table', 1],
  ['cup', -0.04, 1.12, 'table', 1],
  ['plate', -0.04, 1.12, 'table', 1],
  ['spoon', 0.145, 1.09, 'table', 1],
  ['cutlery', 0.155, 1.1, 'table', 1],
  ['napkin', -0.02, 1.1, 'table', 1],
  ['machine', -0.7, 1.44, 'table', 1],
  ['laptop', 0.47, 1.3, 'table', 1],
  ['headphones', -0.4, 1.13, 'table', 1],
  ['notebook', -0.6, 1.0, 'table', 1],
  ['watch', 0.325, 1.02, 'table', 1.18],
  ['medals', 0.6, 0.985, 'table', 1.16],
  ['books', 0.98, 1.46, 'table', 1],
  ['fruit', -0.3, 1.46, 'table', 0.95],
  ['candle', 0.965, 1.44, 'books', 1],
  ['keys', -0.8, 1.12, 'table', 1],
  ['ball', 0.205, 1.42, 'table', 1],
  ['plant', -1.27, 1.93, 'sill', 1],
  ['snake', 1.235, 1.9, 'sill', 1],
  ['frame', -0.42, 1.93, 'sill', 1.1],
  ['radio', -0.145, 1.92, 'sill', 0.95],
  ['dog', 0.24, 1.93, 'sill', 1, true],
  ['calendar', 0.955, 1.9, 'sill', 1.05],
];
const TALL: Place[] = [
  ['mat', -0.01, 0.93, 'table', 0.86],
  ['bowl', -0.01, 0.945, 'table', 0.98],
  ['cup', -0.01, 0.945, 'table', 1.05],
  ['plate', -0.01, 0.945, 'table', 0.98],
  ['spoon', 0.14, 0.925, 'table', 0.95],
  ['cutlery', 0.145, 0.93, 'table', 0.95],
  ['napkin', -0.01, 0.93, 'table', 0.95],
  ['machine', -0.332, 1.43, 'table', 0.93],
  ['laptop', 0.292, 1.25, 'table', 0.85],
  ['headphones', -0.035, 1.245, 'table', 0.82],
  ['watch', -0.268, 0.92, 'table', 1.02],
  ['medals', 0.205, 0.845, 'table', 0.72],
  ['frame', 0.04, 1.93, 'sill', 0.95],
  ['dog', 0.4, 1.94, 'sill', 0.95, true],
  ['calendar', -0.16, 1.9, 'sill', 0.95],
  ['candle', -0.185, 1.33, 'table', 0.8],
];
export interface Item {
  name: ThingName;
  x: number;
  z: number;
  base: number;
  size: number;
  flip: boolean;
  on: Surface;
}

export const GLASS = 2.15,
  SILL_FRONT = 1.75,
  SILL_DEPTH = 0.45,
  TABLE_DEPTH = 0.507;
interface Camera {
  centre: number;
  horizon: number;
  focal: number;
}
const tight: Partial<Record<ThingName | DogPose, [number, number]>> = {
  machine: [0.88, 0.96],
  laptop: [0.88, 0.92],
  dog: [0.66, 0.86],
  'dog-sleep': [0.86, 0.55],
  plant: [0.86, 0.96],
  mat: [0.9, 0.8],
  watch: [0.86, 0.92],
  medals: [0.88, 0.8],
};

export function artOf(name: ThingName, pose: DogPose) {
  return atlas.objects[name === 'dog' ? pose : name];
}

function extent(camera: Camera, item: Item, pose: DogPose = 'dog-look'): Box {
  const { name, size, base, x, z } = item;
  const { metres } = artOf(name, pose);
  const scale = (camera.focal / z) * size;
  const [across, down] = (name === 'dog' && tight[pose]) || tight[name] || [0.88, 0.88];
  const width = metres.width * scale * across;
  const height = (metres.height + metres.below) * scale;
  const bottom = camera.horizon - (base * camera.focal) / z + metres.below * scale;
  return {
    x: camera.centre + (x * camera.focal) / z - width / 2,
    y: bottom - (height * (1 + down)) / 2,
    width,
    height: height * down,
  };
}

export function layout(width: number, height: number, strip: number) {
  const tall = width / height < 0.85;
  const bottom = height - strip - (height < 430 ? 34 : height < 560 ? 40 : 52);
  const centre = width / 2;
  const focal = tall ? Math.min(width * 1.425, height * 0.86) : Math.min(width * 0.625, height);
  const near = clamp(0.8 - (bottom / focal - 0.86) * 0.3, 0.66, 0.82);
  const horizon = tall ? bottom - (focal * TABLE_DEPTH) / near : Math.max(40, bottom - focal * 0.51);
  const camera = { centre, focal, horizon };
  const ppd = tall ? (8.5 * width) / 393 : Math.max(width / 95, 0.0135 * focal);
  const post = tall ? (centre / focal) * GLASS * 0.9 : Math.min(1.16, (centre / focal) * GLASS * 0.7);
  const mullion = post * (tall ? 0.46 : 0.34);
  const stretch = tall ? centre / focal / 0.3509 : clamp(centre / focal / 0.8, 0.85, 1.34);
  const sill = horizon + (focal * SILL_DEPTH) / SILL_FRONT;
  const top = Math.min(((horizon - Math.max(12, height * 0.026)) / focal) * GLASS, 1.05);
  const lamp: Vec3 = tall ? [0.02, 0.46, 1] : [0.06, 0.52, 1.1];
  const pane = (2 * (mullion - 0.03) * focal) / GLASS;
  const span = Math.min(pane * 0.94, tall ? 240 : 340);
  const y = Math.max(
    horizon - (top * focal) / GLASS + 6,
    Math.min(horizon - ppd * 3.9 - span * 0.5, horizon * 0.5 - span * 0.25),
  );
  let sign = { x: centre - span / 2, y, width: span, height: span * 0.5 };
  const items = (tall ? TALL : WIDE).map(
    ([name, x, z, on, size, flip = false]): Item => ({
      name,
      x: x * stretch,
      z,
      on,
      size,
      flip,
      base: on === 'sill' ? -SILL_DEPTH : on === 'books' ? -TABLE_DEPTH + 0.102 : -TABLE_DEPTH,
    }),
  );
  const find = (name: ThingName) => items.find(item => item.name === name);
  if (!tall) {
    const dog = find('dog')!;
    const seen = extent(camera, dog);
    const room = Math.max(0, extent(camera, find('laptop')!).x - width * 0.012 - seen.x - seen.width);
    dog.x += (room * dog.z) / focal;
    // Keep the lettering clear of the dog's ears.
    if (seen.y < y + sign.height && seen.x + room < centre + span / 2 + 5) {
      const x = centre - pane / 2 + 2;
      const width = Math.min(span, seen.x + room - 5 - x);
      sign = { x, y, width, height: width * 0.5 };
    }
  }
  const depth = (item: Item) => item.z + (item.name === 'mat' ? 0.13 : 0);
  items.sort((a, b) => depth(b) - depth(a));
  return {
    ...camera,
    width,
    height,
    ppd,
    post,
    mullion,
    sill,
    top,
    lamp,
    sign,
    items,
    boxOf(name: ThingName, pose?: DogPose) {
      const item = find(name);
      return item ? extent(camera, item, pose) : null;
    },
    azimuth(want: number) {
      const half = centre / ppd;
      return half > 49.6 ? 240 : clamp(want, 190 + half + 0.4, 290 - half - 0.4);
    },
  };
}

export type Layout = ReturnType<typeof layout>;

export function opacity(name: ThingName, state: SceneState) {
  switch (name) {
    case 'cup':
    case 'bowl':
    case 'plate':
      return state.dish === name ? state.dishShown : 0;
    case 'cutlery':
      return state.dish === 'plate' ? state.dishShown : 0;
    case 'spoon':
      return state.dish !== 'plate' ? state.dishShown : 0;
    case 'napkin':
      return state.dish === null ? state.dishShown : 0;
    default:
      return 1;
  }
}
