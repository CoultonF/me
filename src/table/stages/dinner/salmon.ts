// Salmon with potatoes, asparagus, tomatoes, dill and lemon.
import { circle, type Brushes } from './brushes';
export function dill(brush: Brushes, x: number, y: number, turn: number, scale: number) {
  const { at, path, pick, between } = brush;
  at(x, y, turn, scale, () => {
    path('#385b20', 'M0 0Q7 -49 -4 -108', 3);
    for (let i = 0; i < 10; i++) {
      at(i < 6 ? 2 : -1, -10 - i * 8, (i % 2 ? -1 : 1) * between(0.47, 1.04), 1 - i * 0.041, () => {
        path(
          pick(['#305820', '#476823', '#678d33']),
          'M0 0L1 -42M1 -20L-7 -37M1 -24L10 -34M2 -10L13 -26M1 -10L-9 -26',
          2.6,
        );
        path('#aec54c', 'M0 -3L-2 -26M0 -20L8 -35', 1.4);
      });
    }
  });
}

export function salmon(brush: Brushes) {
  const { g, at, between, path, rough, oval, arc, flakes } = brush;
  function lemon(x: number, y: number, turn: number, scale: number) {
    at(x, y, turn, scale, () => {
      oval('#81421a88', 2, 7, 67);
      rough('#e99717', 0, 3, 65, 65, 0.023, 46);
      oval('#ffcf2c', 0, -2, 64);
      oval('#fffaea', 0, -2, 58);
      for (let j = 0; j < 9; ++j) {
        at(0, -2, (j * circle) / 9, between(0.94, 1), () => {
          path('#ffe674', 'M-1 -7L-16 -49Q-17 -55 -9 -55Q14 -57 16 -51L3 -9Z');
          path('#ffc025', 'M0 -10L-13 -49L-7 -51L0 -26L0 -48L5 -53L3 -27L12 -50L13 -44Z');
          flakes(8, 0, -40, 10, 9, ['#fff9b8', '#ffffffa0'], 2);
        });
      }
      oval('#fff8cf', 0, -2, 7);
      arc('#fff7b2', 0, -2, 62, -2.7, -1.43, 3.7);
    });
  }
  function potato(x: number, y: number, turn: number, scale: number) {
    at(x, y, turn, scale, () => {
      rough('#85502161', 4, 9, 58, 50, 0.08);
      rough('#82411c', 0, 0, 57, 49, 0.05);
      rough('#c07124', -2, -5, 54, 44, 0.1);
      rough('#efa735', -4, -10, 49, 40, 0.085);
      rough('#ffcf67', -9, -14, 41, 34, 0.1);
      path('#ffeb9f', 'M-48 -10Q-38 -47 -5 -46L18 -39L-12 -37L-36 -26Z');
      path('#ad5119', 'M15 -44L33 -34L40 -17L31 -24L18 -22L24 -32Z M-44 4L-23 20L-10 21L-25 28L-46 15Z');
      flakes(42, 0, -5, 50, 40, ['#ffea9a', '#bc681d', '#9a421d', '#69421b'], 2.4);
      flakes(7, -8, -13, 32, 31, ['#5c7421', '#455321'], 4);
    });
  }
  function tomato(x: number, y: number, scale: number) {
    at(x, y, between(-0.35, 0.35), scale, () => {
      oval('#81351c80', 3, 6, 31, 29);
      rough('#902419', 0, 0, 31, 29, 0.05);
      rough('#d3331d', -2, -3, 29, 25, 0.04);
      rough('#f55326', -8, -10, 20, 16, 0.09);
      path('#ffb373', 'M-21 -9Q-18 -22 -5 -21L-10 -16Z');
      oval('#fff2bb', -17, -16, 4, 2, -0.5);
      path('#5a4619', 'M4 -7L0 -19L7 -12L19 -15L11 -8L15 0L4 -4L-6 0Z');
    });
  }
  function asparagus(x: number, y: number, turn: number, scale: number) {
    at(x, y, turn, scale, () => {
      path('#63471575', 'M-11 176L-8 -148L4 -195L17 -150L17 178Z');
      path('#395724', 'M-11 172L-12 -143L-5 -169L5 -190L16 -153L14 170Z');
      path('#779528', 'M-9 168L-11 -147L-1 -172L6 -159L8 159Z');
      path('#bacc52', 'M-8 169L-7 -99L-3 -119L-1 94L-3 166Z');
      for (let j = 0; j < 6; ++j) {
        const height = j * 50 - 99;
        at(0, height, 0, 1, () => {
          path('#395a23', 'M-11 -18L0 0L12 -10L8 1L-6 4Z');
          path('#bed558', 'M-11 -18L-2 0L-11 -4Z');
        });
      }
      for (let j = 0; j < 10; ++j) {
        at(j % 2 ? 5 : -4, -119 - j * 5, j % 2 ? 0.35 : -0.35, 1 - j * 0.039, () => {
          path(j % 2 ? '#304620' : '#546928', 'M0 0Q-13 -11 0 -32Q12 -17 0 0');
          path('#98af43', 'M-4 -5Q-8 -14 0 -29L-2 -9Z');
        });
      }
      flakes(23, 0, 10, 9, 145, ['#4a4a1a', '#c5d458', '#5b631d'], 2);
      oval('#dfdf87', 1, 169, 12, 4);
    });
  }
  at(0, 12, -0.57, 1, () => {
    const potatoes: [number, number, number, number][] = [
      [-179, -81, -0.5, 0.85],
      [-118, -157, -0.8, 0.99],
      [-195, -3, 0.4, 0.88],
      [-105, -70, 0.7, 0.83],
      [-107, 9, -1, 0.77],
      [-162, 78, -0.55, 0.9],
      [-116, 144, 0.41, 0.84],
    ];
    for (const position of potatoes) potato(...position);
    for (let j = 0; j < 6; j++) asparagus(94 + 23 * j, between(-8, 20), 0.04 * j - 0.1, 1 - j * 0.025);
    tomato(136, 139, 0.84);
    tomato(90, 187, 0.98);
    tomato(150, 185, 0.74);
    at(-13, 20, 0.01, 1, () => {
      const shape =
        'M-104 -184Q-96 -208 -59 -210L45 -201Q81 -195 84 -168L95 -40L85 66L88 196Q89 226 60 221L-54 207L-76 194L-85 132L-98 59L-110 -88Z';
      g.save();
      g.translate(6, 14);
      path('#7034116b', shape, 21);
      path('#63341c', shape);
      g.restore();
      path('#984420', shape, 11);
      path('#c95423', shape);
      g.save();
      g.clip(new Path2D(shape));
      path('#f7793d', 'M-108 -183L-66 -208L57 -199L78 -166L85 -61L74 123L78 207L-32 196L-68 183L-91 51Z');
      path('#ff9a5e', 'M-99 -178L-40 -205L20 -184L-1 -63L7 67L51 199L-48 183L-78 111Z');
      for (let i = 0; i < 13; ++i) {
        at(between(-6, 6) + (i - 6) * 1.6, -199 + i * 33, between(-0.05, 0.05), 1, () => {
          path('#cc4921', 'M-117 -19Q-47 17 -5 18Q46 10 93 -27L88 -11Q15 33 -10 28Q-78 20 -117 1Z');
          path('#ffcf93', 'M-103 -12Q-22 27 2 21Q28 19 82 -17Q40 23 4 28Q-31 31 -105 -3Z');
          path('#ffb270', 'M-107 -22Q-70 1 -35 3L-5 16L-56 5Z');
          path('#ffe6ae', 'M-79 3L-18 24L-41 20Z');
          path('#b53e18', 'M75 -7L90 -14L87 -4L53 10Z');
        });
      }
      flakes(530, -6, 0, 124, 268, ['#9e311866', '#ffe79499', '#ffca7266', '#e8672c99'], 3.2);
      flakes(87, -3, 0, 95, 221, ['#673314', '#6c471e', '#fff5be', '#ad4018'], 2.6);
      path(
        '#853912',
        'M-110 -190L-81 -201L-99 -168L-96 -149L-110 -161ZM-100 62L-83 80L-89 106ZM61 155L92 121L88 162L67 173Z',
      );
      g.restore();
      dill(brush, -24, 138, 0.34, 1.17);
      dill(brush, -23, 137, -0.42, 0.91);
      dill(brush, 10, -59, 0.28, 1.2);
      lemon(-23, -84, 0.35, 1.04);
      dill(brush, -39, -50, 1.15, 0.84);
    });
  });
}
