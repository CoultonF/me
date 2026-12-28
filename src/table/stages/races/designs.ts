// Each edition has its own die, alloy, enamel and striped ribbon.
import type { Race } from '../../data/races';

export type Alloy = readonly [string, string, string, string, string, string];
export type Die =
  | 'towers'
  | 'octagon'
  | 'rock'
  | 'dahlia'
  | 'shield'
  | 'petal'
  | 'buckle'
  | 'port'
  | 'arch'
  | 'mint'
  | 'sunrise';
export interface Design {
  die: Die;
  alloy: Alloy;
  enamel: string;
  ground: string;
  outer: string;
  inner: string;
  size: number;
  seed: number;
  angle: number;
}

const brass: Alloy = ['#57321d', '#935224', '#cf8b39', '#f5bd62', '#ffe39b', '#fff8d5'],
  pewter: Alloy = ['#2e394a', '#546579', '#8692a1', '#bdc7c8', '#e5e9e5', '#fffdf3'],
  copper: Alloy = ['#522722', '#974b35', '#c77550', '#eda372', '#ffc89a', '#ffeacf'],
  champagne: Alloy = ['#523624', '#91673c', '#c99f60', '#e4bf85', '#ffdfa3', '#fffae1'],
  steel: Alloy = ['#21353a', '#425953', '#819184', '#bac6a9', '#e0dfba', '#fff5d6'];

function edition(
  date: string,
  nameKey: number,
  seed: number,
  die: Die,
  alloy: Alloy,
  enamel: string,
  ground: string,
  outer: string,
  inner: string,
  size: number,
  angle: number,
) {
  const design: Design = { die, alloy, enamel, ground, outer, inner, size, seed, angle };
  return { date, nameKey, design };
}

// Match the full event name without keeping a second list of place names.
function keyOf(name: string) {
  let key = 0;
  for (const letter of name.toLowerCase()) key = (key * 31 + letter.codePointAt(0)!) >>> 0;
  return key;
}

const editions = [
  edition('2017-10-08', 2314876078, 0, 'towers', champagne, '#245080', '#3580c1', '#dfefed', '#173567', 0.72, -0.12),
  edition('2018-05-27', 3446838311, 1, 'octagon', pewter, '#713033', '#b73232', '#ffe6a4', '#6f202a', 0.86, 0.09),
  edition('2019-06-16', 1677991047, 2, 'rock', steel, '#174945', '#247f77', '#ffe9b9', '#143f4e', 0.86, -0.03),
  edition('2023-05-14', 2630827039, 3, 'dahlia', copper, '#7e283e', '#cf4060', '#ffd4b2', '#7d2647', 0.72, -0.08),
  edition('2023-06-18', 1677991047, 4, 'shield', brass, '#234a38', '#2e5949', '#ffc35a', '#972f23', 0.86, 0.12),
  edition('2024-05-12', 2630827039, 5, 'petal', champagne, '#4e3462', '#9a5685', '#ffca90', '#5b385d', 0.72, 0.07),
  edition('2024-05-26', 3446838311, 6, 'buckle', copper, '#582d27', '#a33a25', '#ffd68a', '#273e4c', 1, -0.11),
  edition('2025-10-12', 1217689630, 7, 'port', pewter, '#1b3857', '#1d517c', '#edead1', '#b1373b', 0.86, 0.04),
  edition('2026-05-24', 4141232531, 8, 'arch', champagne, '#104454', '#178995', '#ffdf93', '#c34431', 0.86, 0.09),
  edition('2026-09-27', 3060698304, 9, 'mint', brass, '#162f47', '#b82e29', '#ffbd48', '#222f40', 1, -0.09),
];

function sizeOf(distance: string) {
  if (distance === 'Marathon') return 1;
  if (distance === 'Half Marathon') return 0.86;
  const match = distance.match(/(\d+(?:\.\d+)?)\s*(km?|mi(?:les?)?)\b/i);
  if (!match) return 0.8;
  const km = Number(match[1]) * (match[2]!.toLowerCase().startsWith('mi') ? 1.609 : 1);
  if (km <= 5) return 0.65;
  if (km <= 10) return 0.72;
  if (km <= 21.1) return 0.86;
  return 1;
}

export function designFor({ name, date, distance }: Race): Design {
  const nameKey = keyOf(name);
  const match = editions.find(entry => entry.date === date && entry.nameKey === nameKey);
  if (match) return match.design;
  const { design } = editions[nameKey % editions.length]!;
  return { ...design, die: 'sunrise', size: sizeOf(distance) };
}
