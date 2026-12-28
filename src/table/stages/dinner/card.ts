// The date, in blue ink on the slip tucked under the plate.
import { createCanvas, context2d } from '../../dom';
import { grain } from '../../paint';
import { dateLabel } from '../../time';
import { brushes } from './brushes';

const digits: Record<string, string> = {
  '0': 'M11 2Q4 2 2 15Q0 26 7 26Q14 27 16 11Q18 1 11 2',
  '1': 'M3 9L11 2L8 26',
  '2': 'M1 8C6 -2 19 0 14 10Q11 16 0 25L15 24',
  '3': 'M1 5Q10 -1 16 3L6 13Q17 11 14 19Q8 30 0 24',
  '4': 'M14 1L0 18L17 17M13 8L10 26',
  '5': 'M17 2L5 3L2 13Q17 7 14 19Q11 29 0 24',
  '6': 'M15 2C4 5 -4 26 7 26C18 26 19 7 4 15',
  '7': 'M1 4L17 2L3 26M4 15L14 14',
  '8': 'M9 12C-6 2 22 -4 14 7C9 13 -5 18 3 25C12 31 23 17 9 12',
  '9': 'M14 11C-5 26 0 -3 14 3Q17 9 8 26',
};

const months: Record<string, string> = {
  Jan: 'M8 4L24 2M19 3Q18 29 7 26Q1 25 3 19M37 13C26 6 19 31 29 25L37 13L36 26M44 12L42 26Q55 0 55 16L54 25',
  Feb: 'M4 26L7 4L24 2M6 15L19 13M24 19C44 15 31 5 25 17Q19 31 38 23M44 2L40 25Q47 7 53 13Q60 22 41 26',
  Mar: 'M2 26L6 3L15 21L27 2L25 26M43 13C32 6 25 31 35 25L43 13L42 26M50 12L48 26Q53 10 60 12',
  Apr: 'M0 27L16 2L21 26M6 18L21 16M28 12L25 33M27 20Q37 6 40 14Q43 24 27 26M48 12L46 26Q51 10 58 12',
  May: 'M2 26L6 3L15 21L27 2L25 26M43 13C32 6 25 31 35 25L43 13L42 26M49 13Q48 38 61 12Q59 35 46 33',
  Jun: 'M8 4L24 2M19 3Q18 29 7 26Q1 25 3 19M27 12Q21 38 38 12L36 26M44 12L42 26Q55 0 55 16L54 25',
  Jul: 'M8 4L24 2M19 3Q18 29 7 26Q1 25 3 19M27 12Q21 38 38 12L36 26M49 2L45 22Q44 28 52 24',
  Aug: 'M0 27L16 2L21 26M6 18L21 16M28 12Q22 38 39 12L37 26M58 13C47 6 40 31 50 25L58 13Q56 37 43 32',
  Sep: 'M22 6C18 -4 -6 7 11 13C32 21 3 31 2 22M24 19C44 15 31 5 25 17Q19 31 38 23M45 12L42 33M44 20Q54 6 57 14Q60 24 44 26',
  Oct: 'M15 2C-1 3 -2 31 13 26C23 23 28 0 15 2M37 13Q34 9 28 18Q22 31 40 22M50 6Q44 36 57 23M43 13L59 11',
  Nov: 'M2 26L6 3L21 26L24 2M37 12C27 11 25 27 33 26C42 25 45 11 37 12M47 12L50 26L61 11',
  Dec: 'M3 4L1 26M0 3C27 -5 24 26 0 26M22 19C42 15 29 5 23 17Q17 31 36 23M48 13Q45 9 39 18Q33 31 51 22',
};

export function card(date: string) {
  const canvas = createCanvas(276, 136);
  const g = context2d(canvas);
  const { at, path } = brushes(g);
  path('#ceaf85', 'M0 5L274 2L276 134L3 136Z');
  path('#fff5d9', 'M0 2L273 0L275 128L1 131Z');
  path('#de9385', 'M1 48L274 45', 2);
  path('#a3b4b9', 'M1 113L275 110', 1.5);
  const [number, month] = dateLabel(date, { short: true }).split(/\s+/);
  at(number!.length === 2 ? 58 : 74, 63, -0.037, 1.61, () => {
    g.transform(1, 0, -0.12, 1, 0, 0);
    for (const digit of number!) {
      path('#264d7b', digits[digit]!, 2.7);
      g.translate(20, 2);
    }
    g.translate(7, -2);
    path('#264d7b', months[month!]!, 2.5);
  });
  grain(g, canvas.width, canvas.height, 0.29);
  return canvas;
}
