// The signs painted on each project tile.
import type { Repository } from '../../data/code';
import type { Brushes } from './brushes';

const white = '#fff7dc',
  blue = '#203754',
  gold = '#ffc449',
  teal = '#22565c';

function star({ polygon }: Brushes, x: number, y: number, r: number) {
  const a: number[] = [];
  for (let j = 0; j < 10; j++) {
    const t = (j * Math.PI) / 5,
      s = j % 2 ? r * 0.5 : r;
    a.push(x + s * Math.sin(t), y - s * Math.cos(t));
  }
  polygon('#ffce4e', a);
  polygon('#fff1a1', [x, y - r, x - 1, y, x - r * 0.94, y - r * 0.31, x - r * 0.29, y - r * 0.36]);
}

function leaf({ box, shape, dot }: Brushes) {
  box('#315751', 14, 23, 73, 58, 9);
  box(white, 13, 19, 73, 58, 9);
  box('#1a4046', 18, 24, 63, 44, 5);
  box('#d2e1c5', 20, 27, 59, 39, 3);
  shape('#86a597', 'M26 39h20M26 45h10M26 51h6', 2.7);
  dot('#577873', 75, 72, 2.4);
  shape('#113e35', 'M31 65 Q35 43 52 40 Q68 37 74 30 Q73 63 50 62 L38 60 L34 66Z');
  shape('#429348', 'M34 60 Q38 43 51 40 Q68 36 74 30 L56 50Z');
  shape('#f3ed99', 'M29 66 Q36 57 51 51 Q66 43 71 36 Q63 47 52 53 Q35 60 33 67Z');
  shape(white, 'M28 14 Q44 8 52 14 T74 13 M37 9 Q42 6 51 9', 2);
}

function windowCup({ box, shape, dot }: Brushes) {
  box('#733c34', 11, 11, 78, 72, 4);
  box(white, 13, 11, 74, 68, 2);
  box('#5b9fb7', 18, 16, 64, 59);
  dot('#ffda80', 66, 30, 9);
  shape('#fff0c9', 'M18 43L32 26L46 43L53 37L70 52L82 43V69H18Z');
  shape('#446382', 'M18 43L32 26L28 38L37 37L47 46L53 37L59 52V62H18Z');
  shape('#234b50', 'M18 55L26 40L24 50L30 47L27 55L38 51L49 60L65 56L78 41L82 49V75H18Z');
  box(white, 47, 15, 5, 58);
  box(white, 17, 42, 66, 4);
  box('#753a29', 6, 73, 88, 9, 2);
  box('#ecab62', 6, 70, 88, 6, 2);
  dot('#7e3922', 53, 81, 30, 5);
  shape(white, 'M64 60 C88 53 79 78 65 73', 5);
  shape(white, 'M29 57 Q30 81 43 81H55Q67 80 68 57Z');
  shape('#afc7cb', 'M30 57 Q30 81 44 81H55Q38 78 38 57Z');
  dot(blue, 48.5, 57, 20, 5.5);
  dot('#803a1f', 49, 57.5, 16, 3);
  shape(white, 'M44 48 Q40 44 43 39 T43 31 M54 48 Q51 45 54 41', 2.6);
}

function house({ box, shape, dot }: Brushes) {
  shape('#bcdcd8', 'M0 44L28 19L47 42L74 22L100 44V100H0Z');
  shape('#467865', 'M0 51Q20 37 49 52T100 49V100H0Z');
  shape('#91b34a', 'M0 71Q35 55 100 72V100H0Z');
  shape(blue, 'M61 64L86 88', 12);
  shape('#ef9b38', 'M68 71L85 87', 10);
  shape('#ffde85', 'M68 69L85 85', 3);
  dot('#254662', 44, 44, 34);
  dot(white, 43, 42, 31);
  dot('#9cd6e2', 43, 42, 27);
  shape('#78a044', 'M20 54 Q36 44 68 54 Q45 84 20 54');
  box(white, 26, 38, 34, 21, 1);
  box('#c66134', 51, 26, 6, 13);
  shape('#c6412b', 'M20 41L42 22L65 41H57L42 31L28 41Z');
  shape(white, 'M28 42L42 30L58 42Z');
  box('#743d34', 39, 44, 8, 15, 1);
  box(teal, 29, 45, 6, 7);
  box(teal, 50, 45, 6, 7);
  shape('#ffffff', 'M21 34Q24 25 34 21', 3);
}

function server({ box, shape, dot }: Brushes) {
  box('#171e3a', 16, 18, 69, 67, 6);
  box('#9daabc', 15, 15, 69, 63, 6);
  for (let i = 0; i < 3; i++) {
    const y = 18 + i * 21;
    box('#242e43', 19, y, 61, 17, 3);
    box('#46536c', 20, y, 59, 4, 1);
    for (let j = 0; j < 5; j++) box('#8595a4', 24 + j * 4, y + 5, 2, 8, 1);
    dot(i === 1 ? gold : '#80e8a9', 69, y + 8.5, 3.5);
    dot('#4db39d', 59, y + 8.5, 2);
    box(white, 18, y - 2, 42, 1.7, 1);
  }
  shape('#b8d0cc', 'M23 81v4 M76 81v4', 4);
}

function flask(brush: Brushes, design: 'running' | 'gate' | 'key', stars = 0) {
  const { g, shape, box, dot } = brush;
  const run = design === 'running',
    gate = design === 'gate';
  g.save();
  if (run) {
    shape('#90beea', 'M13 38h25M7 49h29M16 60h13', 3);
    g.translate(19, -6);
    g.rotate(0.19);
    g.scale(0.91, 0.91);
  } else g.translate(-9, 4);
  shape('#172e47', 'M40 23V44L21 75Q18 86 30 86H72Q84 86 81 75L62 44V23Z');
  shape(white, 'M39 19V42L19 74Q16 83 28 83H71Q83 83 79 74L59 42V19Z');
  box('#bad4d8', 33, 16, 32, 9, 4);
  box(white, 33, 15, 32, 6, 3);
  shape('#a9c9d9', 'M46 25H54V44L74 75L73 77H26L46 44Z');
  shape(run ? '#29c8c3' : gate ? '#4a989c' : '#c45950', 'M39 55Q46 50 54 55L62 56L74 75Q74 78 70 78H28Q24 78 26 74Z');
  shape(run ? '#08859d' : gate ? teal : '#932e3c', 'M29 73Q54 72 62 56L74 75Q74 78 70 78H28Z');
  dot(white, 46, 62, 3.6);
  dot(white, 53, 47, 2);
  dot(white, 38, 70, 1.7);
  g.restore();
  if (run) {
    for (let j = 0; j < Math.min(stars, 4); j++) star(brush, 26 + 16 * j, 87, 7.8);
    dot('#98e3f4', 65, 10, 3);
    dot('#98e3f4', 77, 16, 2);
  } else if (gate) {
    shape('#633b26', 'M53 83V49Q67 35 83 49V83Z');
    shape('#de923b', 'M56 80V50Q67 41 80 50V80Z');
    shape('#895133', 'M62 47V80 M73 48V80', 2);
    shape('#ffd683', 'M55 55H80 M55 75H80 M55 74L79 55', 4);
    box('#653739', 49, 45, 6, 39, 2);
    box('#653739', 81, 45, 6, 39, 2);
    dot('#ffca6d', 52, 44, 4.5);
    dot('#ffca6d', 84, 44, 4.5);
    box('#ffeab0', 49, 49, 2, 31);
    box('#ffeab0', 81, 49, 2, 31);
  } else {
    g.save();
    g.translate(73, 49);
    g.rotate(0.65);
    shape('#88452c', 'M0 12V40H10M0 30H7', 10);
    shape(gold, 'M-1 11V39H9M0 29H6', 7);
    dot('#9b5328', 0, 1, 16);
    dot(gold, -1, -1, 15);
    dot('#654541', -1, -1, 7);
    shape('#fff1b2', 'M-12 2Q-14 -11 -2 -12', 3);
    g.restore();
  }
}

function dots({ g, box, dot, shape }: Brushes, name: string) {
  const old = name === '.dotfiles',
    two = name === 'dotfiles2';
  g.save();
  g.translate(50, 50);
  g.rotate(old ? -0.13 : two ? 0.095 : -0.055);
  box('#814633', -33, -31, 64, 66, 5);
  box('#e89f39', -35, -34, 31, 12, 4);
  box('#efba59', -35, -28, 70, 62, 4);
  if (two) {
    g.rotate(-0.21);
    box('#a05335', -27, -29, 60, 59, 4);
  }
  box('#c08d56', -29, -30, 58, 61, 4);
  box('#fff1ca', -29, -33, 58, 61, 4);
  const cols = old ? ['#785743', '#557e76', '#ad6641'] : ['#cf4f34', '#1e515c', '#ed9b21'];
  for (let i = 0; i < 9; i++) {
    const x = -17 + (i % 3) * 17,
      y = -20 + Math.floor(i / 3) * 17;
    dot(cols[(two ? 8 - i : i + Math.floor(i / 3)) % 3]!, x, y, 6);
    dot('#fff2', x - 1, y - 2, 4, 3);
  }
  if (old) shape('#ceac73', 'M14 28L29 12L29 28Z');
  if (two) {
    box(blue, 10, 6, 26, 25, 6);
    dot(white, 17, 18, 3.8);
    dot(white, 28, 18, 3.8);
  }
  g.restore();
}

function neovim({ shape }: Brushes) {
  shape('#113f36', 'M17 85V24L36 15L65 61V30L85 15V78L67 87L36 43V73Z');
  shape('#67a441', 'M16 82V21L35 12V69Z');
  shape('#bcd951', 'M16 82L35 12V69Z');
  shape('#72b447', 'M64 82V27L84 12V72Z');
  shape('#bad959', 'M64 82L84 12V72Z');
  shape('#368054', 'M16 21L35 12L83 72L64 82Z');
  shape('#69b76a', 'M16 21L35 12L83 72Z');
  shape('#d4e37a', 'M20 23L64 74', 1.6);
}

function initial({ shape }: Brushes) {
  shape('#772f29', 'M81 26Q66 13 47 16C4 19 2 88 49 88Q67 88 83 70L68 58Q58 72 44 67C24 58 36 23 57 36L66 46Z');
  shape(white, 'M81 22Q66 10 47 12C4 15 2 84 49 84Q67 84 83 66L68 54Q58 68 44 63C24 54 36 19 57 32L66 42Z');
  shape('#edb451', 'M39 73Q59 81 75 62 Q63 80 39 73');
}

function sliders({ box, dot }: Brushes) {
  for (let i = 0; i < 3; i++) {
    const x = 25 + 25 * i,
      y = [40, 65, 30][i]!;
    box('#172d44', x - 4, 17, 8, 68, 4);
    box('#7bcaca', x - 2, y, 4, 80 - y, 2);
    dot('#173452', x, y + 3, 10);
    dot(i === 1 ? gold : white, x, y, 10);
    dot(i === 1 ? '#ea9a29' : '#b5d9dc', x, y + 3, 7, 5);
    box(blue, x - 5, y - 1, 10, 2, 1);
  }
}

interface Painting {
  colour: string;
  seed: number;
  draw: (brush: Brushes, stars: number) => void;
}

const paintings = new Map<string, Painting>([
  ['trmnl-aranet', { colour: '#3e956b', seed: 213, draw: leaf }],
  ['me', { colour: '#d56637', seed: 214, draw: windowCup }],
  ['home-search', { colour: '#4c98bf', seed: 215, draw: house }],
  ['homelab', { colour: '#544575', seed: 216, draw: server }],
  ['inertia-flask', { colour: '#234994', seed: 217, draw: (brush, stars) => flask(brush, 'running', stars) }],
  ['dotfiles', { colour: '#227472', seed: 218, draw: brush => dots(brush, 'dotfiles') }],
  ['.dotfiles', { colour: '#945b3e', seed: 219, draw: brush => dots(brush, '.dotfiles') }],
  ['opa-flask', { colour: '#c45636', seed: 220, draw: brush => flask(brush, 'gate') }],
  ['casbin-flask', { colour: '#237076', seed: 221, draw: brush => flask(brush, 'key') }],
  ['dotfiles2', { colour: '#544978', seed: 222, draw: brush => dots(brush, 'dotfiles2') }],
  ['nvim', { colour: '#254650', seed: 223, draw: neovim }],
  ['coultonf', { colour: '#b6352c', seed: 224, draw: initial }],
  ['vscode-config', { colour: '#355693', seed: 225, draw: sliders }],
]);

const colours = ['#337f81', '#a4433c', '#875280', '#2c6092', '#cb672c', '#3b7652', '#a44d65', '#65599c'];

const lettering = '800 100px Rubik, sans-serif';

function original(name: string) {
  return paintings.get(name.endsWith('-home-search') ? 'home-search' : name);
}

export async function loadLettering(repositories: readonly Repository[]) {
  if (repositories.some(repo => !original(repo.name))) {
    // Keep the canvas fallback font if the web font cannot load.
    await document.fonts.load(lettering).catch(() => {});
  }
}

export function paintingFor(name: string): Painting {
  const known = original(name);
  if (known) return known;

  let seed = 1;
  for (const letter of name) seed = (seed * 31 + letter.charCodeAt(0)) % 2147483647;
  return {
    colour: colours[seed % colours.length]!,
    seed,
    draw({ g, shape, dot }) {
      const pattern = Math.floor(seed / colours.length) % 3;
      if (pattern === 0) {
        for (let x = -100; x < 100; x += 23) shape('#fff2', 'M' + x + ' 100l100 -100', 8);
      } else if (pattern === 1) {
        for (let y = 8; y < 100; y += 15) for (let x = 6 + (y % 2) * 8; x < 100; x += 16) dot('#fff3', x, y, 4, 3);
      } else {
        for (let y = 10; y < 110; y += 20) shape('#fff2', 'M-10 ' + y + ' q15 -10 30 0t30 0t30 0t30 0', 7);
      }
      const letter = name.charAt(0).toUpperCase();
      g.font = lettering;
      g.textAlign = 'center';
      const metrics = g.measureText(letter);
      const height = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
      g.save();
      g.translate(50, 48);
      g.scale(1, 72 / Math.max(50, height));
      const baseline = (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
      g.fillStyle = '#18264699';
      g.fillText(letter, 1, baseline + 4, 76);
      g.fillStyle = white;
      g.fillText(letter, 0, baseline, 76);
      g.restore();
    },
  };
}
