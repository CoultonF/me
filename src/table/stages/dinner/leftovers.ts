// What was left on the plate when the fork and knife were put down.
import type { Brushes } from './brushes';
import { dill } from './salmon';
import { utensil } from './setting';

function lemon({ path, oval, flakes }: Brushes) {
  path('#81421a52', 'M-77 2Q-54 45 -25 42L-4 40Q55 55 80 -1L62 -14L8 -1L-49 -12Z');
  path('#a45817', 'M-81 -10Q-53 40 -23 34L-4 31Q51 50 77 -12L67 -24L20 -7L-26 -12L-73 -25Z');
  path('#e99717', 'M-81 -14L-74 -27L-17 4L10 2L71 -25L74 -12Q46 41 1 27Q-8 23 -19 29Q-56 37 -81 -14');
  path('#ffcf2c', 'M-81 -14L-74 -29L-9 -8L69 -27L75 -19Q38 29 8 20L-4 16Q-53 31 -81 -14');
  path('#fff8cf', 'M-74 -27L-63 -27Q-29 -18 -3 -19L15 -13L66 -28Q40 21 3 13L-6 10Q-51 21 -74 -27');
  path('#ffe674', 'M-65 -22L-29 -16L-21 -20L-6 -12L2 -17L13 -11L26 -19L31 -13L60 -23Q38 14 5 8L-8 5Q-52 13 -65 -22');
  path(
    '#ffc025',
    'M-62 -20L-39 -12L-45 -6L-25 -11L-35 -1L-49 -6ZM-31 2L-15 -13L-17 1L-7 -9L-10 3ZM1 -12L13 4L25 -11L21 5L32 -8L51 -17L36 0L19 7L5 5Z',
  );
  path('#fffde5', 'M-66 -24L-46 -19L-31 -16M-37 3L-20 -15M-6 6L-3 -13L8 6M24 7L30 -12L39 -9M46 -15L63 -24', 3);
  path('#ffec87', 'M-71 -6Q-45 17 -33 13L-22 14Q-47 24 -71 -6M11 16Q34 21 59 -6Q41 19 25 20Z');
  flakes(23, -5, -6, 52, 11, ['#fff9b8', '#ffffffa0'], 2);
  oval('#a85c1a70', 21, -4, 7, 3, -0.69);
  oval('#fffce0', 20, -6, 6, 3, -0.69);
}

function sauce({ path, rough, oval, flakes }: Brushes) {
  path('#e9971729', 'M-229 85Q-225 18 -153 -2Q-66 -27 9 -75L-83 -8L-32 -24Q-185 46 -193 102Q-211 142 -229 85');
  path('#df7e2059', 'M-219 93Q-218 29 -137 4L-81 -17Q-196 36 -201 89L-205 111Q-222 109 -219 93');
  path('#ce571870', 'M-212 89Q-211 39 -150 18Q-209 47 -204 95Z M-185 63Q-167 29 -103 8L-156 35Z');
  path('#fffdf3', 'M-195 79Q-192 28 -72 -10Q-187 34 -195 79M-200 83Q-173 25 -105 4Q-170 29 -200 83');
  rough('#bf541bba', -214, 92, 12, 18, 0.18);
  oval('#ffa72b', -216, 90, 7, 15, 0.2);
  oval('#fff7b3', -219, 87, 2, 6, 0.18);
  for (const [x, y, size] of [
    [-186, 122, 7],
    [-172, 144, 4],
    [-96, 45, 11],
    [-120, 54, 5],
    [150, -81, 8],
    [169, -95, 3],
  ] as const) {
    rough('#a853168f', x, y, size, size * 0.82, 0.14);
    oval('#e49129', x - 1, y - 2, size * 0.83, size * 0.72);
    oval('#fff3ab', x - size * 0.39, y - size * 0.46, size * 0.34, size * 0.19, -0.4);
  }
  flakes(24, -158, 20, 72, 38, ['#a85619a0', '#f4b32d87', '#fffdf3'], 2.2);
}

const settings = [
  { turn: -0.63, lemon: [-165, -113, -0.32], dill: [-78, -50, -1.17], smear: 0 },
  { turn: -0.28, lemon: [-129, 149, 0.52], dill: [-187, 113, 0.74], smear: 0.84 },
  { turn: -0.91, lemon: [-210, -42, 1.12], dill: [-105, 145, -0.84], smear: -0.28 },
] as const;

export function leftovers(brush: Brushes, variation: number) {
  const { at, between, rough, flakes, path } = brush;
  const setting = settings[variation]!;
  at(0, 0, setting.turn, 1, () => {
    at(0, 0, setting.smear, 1, () => sauce(brush));
    for (const [x, y] of [
      [-100, -159],
      [-132, 102],
      [160, 36],
      [-93, -29],
    ] as const) {
      for (let i = 0; i < 4; i++) {
        const size = between(2.8, 9);
        at(x + between(-37, 37), y + between(-38, 38), between(-1.5, 1.5), size, () => {
          rough('#85502161', 0.25, 0.31, 1.07, 0.86, 0.24, 8);
          rough('#a3501a', 0, 0, 1, 0.83, 0.29, 7);
          rough('#efa735', -0.12, -0.14, 0.84, 0.63, 0.29, 7);
          path('#ffeb9f', 'M-.78 -.2L-.43 -.77L.47 -.61L.06 -.29Z');
        });
      }
      flakes(13, x, y, 50, 44, ['#bc681d', '#69421b', '#5c7421', '#ffcf67'], 2.5);
    }
    const [x, y, turn] = setting.lemon;
    at(x, y, turn, 1, () => lemon(brush));
    const [stemX, stemY, lean] = setting.dill;
    dill(brush, stemX, stemY, lean, 1.13);
    at(-3, 7, 0.018, 0.853, () => utensil(brush, 'fork'));
    at(95, 12, -0.027, 0.824, () => utensil(brush, 'knife'));
  });
}
