// The wallpaper follows the light outside, from a winter morning to a starry night.
import type { Light } from '../../day';
import { clamp } from '../../math';
import { createRandom, createSheet, grain } from '../../paint';
import { brushes } from './brushes';

export function wallpaper(w: number, h: number, lighting: Light, snow: boolean) {
  const { g, ratio, canvas } = createSheet(w, h);
  const tall = w < h,
    dark = lighting.night > 0.5,
    low = lighting.sun.altitude < 5;
  const { random, polygon, dot, shape, box, rough } = brushes(g, 5763);
  g.scale(w / 1000, h / 700);

  function dab(colour: string, x: number, y: number, w: number, h: number) {
    polygon(colour, [
      x,
      y,
      x + w * 0.24,
      y - h * 0.29,
      x + w * 0.67,
      y - h * 0.53,
      x + w,
      y - h * 0.32,
      x + w * 0.84,
      y + h * 0.24,
      x + w * 0.46,
      y + h * 0.42,
      x + w * 0.13,
      y + h * 0.34,
    ]);
  }

  function fir(x: number, y: number, h: number, colour: string, snow?: string, spread = 0.17) {
    const radius = h * spread,
      step = h / 9,
      lean = random() * 0.03 * h;
    polygon(colour, [x - h * 0.02, y, x + lean, y - h, x + h * 0.023, y]);
    for (let i = 0; i < 7; i++) {
      const scale = 0.28 + i * 0.12,
        width = radius * scale * (0.84 + random() * 0.3),
        top = y - h + i * step * 1.1,
        middle = x + lean * (1 - i / 7);
      polygon(colour, [
        middle,
        top,
        middle - width * 0.47,
        top + step * 1.6,
        middle - width,
        top + step * 2.4,
        middle - width * 0.4,
        top + step * 2.2,
        middle - width * 0.6,
        top + step * 2.7,
        middle,
        top + step * 2.4,
        middle + width * 0.8,
        top + step * 2.6,
        middle + width * 0.63,
        top + step * 2.15,
        middle + width * 1.14,
        top + step * 2.31,
        middle + width * 0.38,
        top + step * 1.5,
      ]);
      if (h > 56) {
        for (let j = 0; j < 7; j++) {
          const side = j % 2 ? 1 : -1,
            tip = middle + side * width * (0.3 + random() * 0.9),
            tipY = top + step * (1.9 + random() * 0.92);
          polygon(colour, [
            middle,
            top + step * 0.67,
            tip,
            tipY,
            tip - side * width * 0.28,
            tipY - step * 0.24,
            tip + side * width * 0.11,
            tipY + step * 0.12,
            middle,
            top + 2 * step,
          ]);
        }
      }
      if (snow && random() > 0.18)
        polygon(snow, [
          middle,
          top + step * 0.41,
          middle - width,
          top + step * 2.36,
          middle - width * 0.3,
          top + step * 1.93,
          middle,
          top + step * 1.2,
          middle + width * 0.53,
          top + step * 1.84,
        ]);
    }
  }

  function skyAndClouds() {
    const sky = dark
      ? ['#101e40', '#21395c', '#394b78', '#706987', '#948397']
      : low
        ? ['#364477', '#796586', '#bd7481', '#ef9668', '#ffd996']
        : ['#326e9f', '#558ec0', '#8db6d2', '#c3d5d3', '#ffe1a0'];
    box(sky[0]!, 0, 0, 1000, 700);
    for (let i = 1; i < 5; i++) {
      const y = 32 + i * 53,
        band = [-10, 400, -10, y];
      for (let x = 0; x <= 1100; x += 80) band.push(x, y - 28 * random() + 0.04 * x);
      rough(sky[i]!, band.concat([1030, 400]), 7);
      for (let j = 0; j < 28; j++)
        dab(sky[i] + '77', random() * 1100 - 180, y - 44 + random() * 58, random() * 240 + 40, random() * 17 + 2);
    }
    if (dark) {
      const stars = createRandom(581);
      for (let i = 0; i < 132; i++) dot('#fff6ceaa', 1000 * stars(), stars() * 291, stars() * 1.6 + 0.4);
    }
    const sunX = tall ? 657 : 592,
      sunY = tall ? 107 : low ? 205 : 133;
    const radius = tall ? Math.min(22, ((17 * w) / h) * 1.8) : Math.min(28, (18 * w) / h),
      rx = (((radius * h) / w) * 1000) / 700;
    for (let i = 0; i < 46; i++) {
      const offset = (random() - 0.5) * radius * 3;
      dab(
        dark ? '#abbdda19' : '#ffeea225',
        sunX - rx * (random() + 0.8),
        sunY + offset,
        rx * (1.6 + random() * 1.6),
        2 + random() * 8,
      );
    }
    dot(dark ? '#e0edec' : '#fff5c0', sunX, sunY, rx, radius);
    for (let i = 0; i < 14; i++) {
      const cloudX = random() * 1200 - 240,
        cloudY = random() * 227,
        cloudWidth = 89 + random() * 205;
      const cloud = dark ? '#809fc530' : low ? '#ffd39e75' : '#ffeccc99';
      rough(
        cloud,
        [
          cloudX,
          cloudY,
          cloudX + cloudWidth * 0.15,
          cloudY - 6,
          cloudX + cloudWidth * 0.58,
          cloudY - 9,
          cloudX + cloudWidth * 0.64,
          cloudY - 15,
          cloudX + cloudWidth * 0.95,
          cloudY - 9,
          cloudX + cloudWidth,
          cloudY - 3,
          cloudX + cloudWidth * 0.83,
          cloudY - 3,
          cloudX + cloudWidth * 0.9,
          cloudY,
          cloudX + cloudWidth * 0.29,
          cloudY + 2,
        ],
        4,
      );
      dab(cloud, cloudX + cloudWidth * 0.27, cloudY + 7, cloudWidth * 0.78, 4);
    }
  }

  skyAndClouds();
  const lit = dark ? '#a1afc8' : low ? '#ffbc8b' : '#fff2d7',
    ice = dark ? '#617796' : '#b0cad8';
  rough(
    '#899aba',
    [
      -10, 292, 68, 256, 168, 276, 254, 232, 364, 282, 441, 255, 480, 271, 605, 209, 630, 231, 665, 222, 710, 267, 850,
      225, 1010, 290, 1010, 560, -10, 560,
    ],
    12,
  );
  rough(ice, [529, 250, 605, 209, 630, 231, 665, 222, 708, 265, 661, 239, 638, 242, 603, 227, 572, 255, 581, 231], 5);

  // Broken snowfields on the sunward faces of the two main peaks.
  function peak(x: number, y: number, w: number, h: number, flip: number) {
    g.save();
    g.translate(x, y);
    g.scale((flip * w) / 280, h / 230);
    rough(
      '#435e87',
      [
        -321, 233, -220, 149, -182, 125, -151, 85, -118, 94, -76, 62, -43, 53, 0, 0, 27, 35, 45, 38, 96, 100, 121, 88,
        154, 137, 198, 150, 305, 246,
      ],
      10,
    );
    rough(
      '#6d8eb2',
      [-237, 166, -146, 94, -90, 92, -43, 53, 0, 0, -22, 76, -95, 166, -86, 128, -162, 165, -140, 133],
      8,
    );
    rough('#334f75', [0, 0, 66, 90, 41, 81, 119, 191, 33, 125, 52, 166, -10, 81], 5);
    rough(ice, [-164, 109, -114, 94, -44, 50, 0, 0, -29, 88, -41, 76, -78, 130, -62, 93, -102, 117, -94, 100], 6);
    rough(
      lit,
      [-124, 98, -74, 63, -45, 54, 0, 0, 25, 34, 48, 41, 65, 74, 25, 47, 0, 22, -21, 60, -21, 39, -64, 87, -51, 68],
      5,
    );
    rough(lit, [68, 124, 121, 88, 149, 131, 120, 110, 111, 126, 105, 117, 94, 138, 96, 120], 5);
    rough(ice, [-211, 159, -150, 84, -120, 96, -170, 108, -162, 110], 6);
    for (let i = 0; i < 64; i++) {
      const offsetY = random() * 180 + 20,
        offsetX = (random() - 0.6) * offsetY * 1.91;
      polygon(i % 3 ? '#bcd2e077' : '#fff2cbaa', [
        offsetX,
        offsetY,
        offsetX - 6 - random() * 23,
        offsetY + 11 + random() * 38,
        offsetX - 8,
        offsetY + 7,
        offsetX + random() * 9,
        offsetY + 3,
      ]);
    }
    g.restore();
  }

  peak(834, 186, 221, 207, 1);
  peak(283, 161, 328, 232, -1);
  rough(
    '#52748e',
    [-20, 254, 140, 292, 246, 354, 451, 375, 636, 333, 742, 328, 958, 249, 1030, 260, 1030, 490, -20, 490],
    12,
  );
  rough('#35586e', [-20, 277, 142, 332, 265, 344, 451, 398, 686, 392, 943, 294, 1010, 305, 1010, 490, -20, 490], 10);
  for (let i = 0; i < 250; i++) {
    const x = random() * 1010;
    const y = 416 - Math.abs(x - 513) * 0.21 + random() * 10;
    fir(x, y, 12 + random() * 31, '#314e62');
  }

  const field = snow ? '#b4cdd5' : '#8caa67',
    light = snow ? '#fff0cf' : '#dbba66';
  rough(field, [-20, 370, 297, 420, 522, 415, 808, 393, 1010, 346, 1010, 710, -20, 710], 6);
  rough(
    light,
    [-20, 366, 277, 411, 566, 416, 711, 404, 1010, 361, 1010, 389, 643, 423, 398, 434, 455, 422, 186, 442, -20, 430],
    6,
  );

  rough(
    '#316889',
    [
      408, 415, 706, 422, 704, 430, 421, 451, 398, 465, 779, 489, 908, 518, 952, 551, 801, 587, 430, 648, 763, 705, -30,
      710, 62, 642, 625, 545, 617, 524, 234, 475, 246, 451, 636, 426,
    ],
    5,
  );
  rough(
    '#60a2af',
    [
      473, 449, 331, 461, 712, 495, 827, 517, 834, 552, 523, 594, 165, 656, 139, 706, 7, 712, 45, 651, 668, 544, 619,
      513, 289, 475, 264, 458,
    ],
    5,
  );
  for (let i = 0; i < 270; i++) {
    const y = random() * 284 + 416;
    const x = random() * 1000;
    dab(i % 3 ? '#e8f0db5c' : '#436b892e', x, y, ((random() * 80 + 10) * (y - 360)) / 280, random() * 3 + 1);
  }

  function bank(right: boolean, colour: string, highlight: string) {
    g.save();
    if (right) {
      g.translate(1000, 0);
      g.scale(-1, 1);
    }
    const end = right ? 350 : 310,
      base = right ? 612 : 505;
    rough(colour, [-10, 418, end * 0.36, base - 45, end, base, end * 0.43, base + 27, -10, base + 85], 8);
    for (let i = 0; i < 39; i++) {
      const x = random() * end * 0.93;
      fir(x, base - (end - x) * 0.12 + random() * 8 - 10, (end - x) * random() * 0.53 + 42, colour, highlight, 0.21);
    }
    rough(field, [-10, base - 23, end, base + 4, end * 0.45, base + 29, -10, base + 67], 5);
    rough(light, [-10, base - 23, end, base + 4, end * 0.7, base + 8, -10, base - 12], 4);
    g.restore();
  }

  bank(false, '#204352', '#527883');
  bank(true, '#193d4a', '#476a77');

  function placeCabin() {
    g.translate(tall ? 771 : 791, 599);
    g.scale(tall ? 1.38 : 0.91, clamp((w / h) * 0.58, 0.62, 1));
  }

  function cabin() {
    g.save();
    placeCabin();
    rough('#33566f', [-46, -27, 56, -27, 85, 5, 103, 8, 16, 14, -72, 9], 3);
    box('#5e3529', -43, -42, 97, 46);
    shape('#a35732', 'M-43 4V-44L-15 -71L14 -42V4Z');
    for (let i = 0; i < 5; i++) {
      box('#582c2261', -42, -35 + i * 8, 96, 1.8);
      box('#ffc77330', -42, -34 + i * 8, 96, 1);
    }
    box('#4d3934', 25, -99, 12, 28);
    box('#93543a', 25, -99, 6, 28);
    box(light, 23, -102, 17, 4);
    shape('#3a2320', 'M-43 -32H12V-42H53V-32H12V4H8V-33Z');
    rough('#293a4c', [-55, -38, -14, -80, 34, -80, 68, -38, 9, -38, -15, -63, -40, -38], 2);
    rough(light, [-57, -40, -15, -84, 34, -84, 69, -42, 8, -42, -14, -69, -43, -40], 3);
    box('#573629', -13, -24, 14, 28);
    [-34, 20, 39].forEach(x => {
      box('#ffbf4e', x, -28, 11, 15);
      box('#fff0a4', x + 2, -27, 6, 8);
      box('#6a382a', x + 5, -28, 1.3, 15);
      box('#6a382a', x, -22, 11, 1.3);
    });
    for (let i = 0; i < 11; i++) dab('#ffefd13b', 25 + i * 2 + Math.sin(i * 0.67) * 7, -106 - i * 5, 10 + i * 2.5, 10);
    dot('#ffca6a', -22, -42, 5);
    shape('#483132', 'M-39 -32L-15 -63L11 -36', 3);
    shape('#df9954', 'M-42 -31L-15 -62L8 -35', 2);
    box('#492a20', -45, -5, 101, 9);
    box(light, -22, 1, 33, 4);
    box('#775136', -24, 5, 38, 3);
    g.restore();
  }
  cabin();
  for (let i = 0; i < 9; i++) {
    const x = random() * 207 - 45;
    fir(x, 740, 185 + random() * 266, '#153643', '#345767', 0.2);
    fir(1020 - random() * 124, 747, 140 + random() * 218, '#142f40', '#36525e', 0.22);
  }
  rough('#193846', [580, 708, 793, 660, 1020, 612, 1020, 716], 7);
  g.save();
  g.globalAlpha = dark ? 0.52 : low ? 0.21 : 0.09;
  box(dark ? '#071539' : low ? '#6b3658' : '#172954', 0, 0, 1000, 700);
  g.restore();
  if (dark) {
    g.save();
    placeCabin();
    dot('#ffc555', -22, -42, 4);
    [-34, 20, 39].forEach(x => {
      box('#ffc555', x, -27, 4, 13);
      box('#ffc555', x + 6, -27, 4, 13);
      box('#fff6bb', x, -27, 4, 5);
      box('#fff6bb', x + 6, -27, 4, 5);
    });
    for (let i = 0; i < 10; i++) dab('#ffd28250', random() * 98 - 55, 4 + random() * 9, random() * 20, 4);
    g.restore();
  }
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  grain(g, w, h, 0.3);
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}
