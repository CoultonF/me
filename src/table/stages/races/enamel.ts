// The little scenes inside the bezel, drawn in a 260 pixel square.
import { createRandom } from '../../paint';
import type { Design } from './designs';
import { type Canvas, box, cream, dot, fill, ink, round, tau, transform } from './drawing';

const white = '#fff9df';

export function scene(g: Canvas, { die, seed }: Design) {
  const rand = createRandom(seed + 87);
  function wash(c: string) {
    box(g, c, -4, -4, 268, 268);
  }

  function horizon(c: string, y: number) {
    box(g, c, -4, y, 268, 265 - y);
  }

  function sun(x: number, y: number, r: number, col: string) {
    for (let j = 0; j < 32; j++) {
      transform(g, x, y, (j * tau) / 32, 1);
      fill(g, '#fff3bd48', 'M-1 -12L-4 -176L7 -176L2 -12Z');
      g.restore();
    }
    dot(g, col, x, y, r);
  }

  function cloud(x: number, y: number, s: number, c: string) {
    transform(g, x, y, 0, s);
    fill(g, c, 'M-48 1L-28 -3Q-23 -10 -15 -9Q-6 -25 8 -13L14 -6Q29 -9 34 -4L53 0L21 2L0 1L-19 4Z');
    g.restore();
  }

  function fir(x: number, y: number, h: number, c: string) {
    transform(g, x, y, 0, h / 100);
    fill(
      g,
      c,
      'M-2 1L-3 -12L-24 -11L-14 -20L-19 -18L-8 -39L-16 -34L-6 -55L-11 -53L-4 -73L-7 -74L0 -100L8 -66L5 -69L14 -48L8 -53L20 -27L10 -35L24 -13L4 -15L3 0Z',
    );
    g.restore();
  }

  function forest(c: string, y: number, s: number) {
    for (let x = -4; x < 267; x += 7 + rand() * 8) fir(x, y + rand() * 8, s * (0.3 + rand() * 0.9), c);
  }

  function water(y: number, a: string, b: string, c: string) {
    horizon(a, y);
    for (let j = 0; j < 72; j++) {
      const x = rand() * 260,
        yy = y + rand() * (260 - y),
        n = rand() * 51 + 4;
      transform(g, x, yy, -rand() * 0.044, 1);
      fill(g, j % 3 ? b : c, 'M0 0L' + n + ' -1L' + n * 0.61 + ' 2L-4 2Z');
      g.restore();
    }
  }

  function bird(x: number, y: number, s: number, c: string) {
    transform(g, x, y, -0.14, s);
    ink(g, c, 2.6, 'M-10 -3Q-4 -4 0 1Q4 -5 11 -5');
    g.restore();
  }

  function roof(x: number, y: number, s: number) {
    transform(g, x, y, 0, s);
    box(g, '#713e2d', -19, 0, 38, 150);
    box(g, '#edaa62', -19, 0, 26, 140);
    box(g, cream, -18, 0, 4, 140);
    for (let j = 0; j < 3; j++) {
      box(g, '#a65736', -20, 9 + j * 35, 40, 4);
      box(g, '#ffe094', -20, 9 + j * 35, 40, 2);
      for (let k = -10; k <= 12; k += 9) {
        fill(g, '#472c32', round(k - 3, 17 + j * 35, 6, 21, 3));
        box(g, '#fff3c7', k - 4, 21 + j * 35, 1.7, 17);
      }
    }
    fill(g, '#1d444b', 'M-21 4Q-26 -16 -15 -24Q-3 -31 0 -43Q3 -33 14 -26Q25 -17 21 4Z');
    fill(g, '#50987e', 'M-19 1Q-24 -17 -12 -24L-2 -35L-9 -17L-9 -2L2 1Z');
    ink(g, '#a7ddba', 3, 'M-19 -7Q-20 -18 -13 -21');
    box(g, '#372a27', -23, 1, 46, 5);
    box(g, cream, -23, 1, 40, 2);
    ink(g, '#433738', 2.5, 'M0 -41V-53M-4 -49H4');
    dot(g, cream, 0, -40, 3);
    g.restore();
  }

  function mountains() {
    fill(
      g,
      '#537784',
      'M-8 133L20 104L39 110L58 88L80 115L103 85L120 87L158 57L185 92L198 89L220 110L249 76L268 85V181H-8Z',
    );
    fill(
      g,
      cream,
      'M25 115L58 88L80 115L58 100L58 108L50 104L42 114L40 111ZM128 82L158 57L185 92L157 72L154 80L149 72ZM219 110L249 76L268 85L250 84L240 94L238 91Z',
    );
  }

  function flower(n: number, x: number, y: number, r: number, angle: number, col: string, deep: string, light: string) {
    transform(g, x, y, angle, r / 70);
    for (let j = 0; j < n; j++) {
      transform(g, 0, 0, (tau * j) / n, 1, 1);
      fill(g, deep, 'M0 0C-11 -9 -44 -48 -19 -65Q-9 -73 -3 -68Q14 -77 22 -59Q30 -42 0 0Z');
      fill(g, col, 'M0 -5Q-9 -21 -17 -28Q-33 -64 -4 -67L0 -64Q15 -73 20 -56Q25 -42 3 -21Z');
      fill(g, light, 'M-19 -39Q-28 -65 -4 -67L0 -64Q16 -72 19 -54Q13 -64 4 -55L0 -59Q-14 -59 -19 -39Z');
      fill(g, deep, 'M0 -16L-8 -47L2 -29L9 -45L4 -20Z');
      g.restore();
    }
    dot(g, '#933e28', 0, 0, 18);
    dot(g, '#ffb734', 0, -2, 15);
    for (let a = 0; a < 14; a++) dot(g, a % 2 ? cream : '#c2661e', Math.cos(a * 2.4) * a, Math.sin(a * 2.4) * a, 2.2);
    g.restore();
  }

  function leaf(x: number, y: number, a: number, s: number) {
    transform(g, x, y, a, s);
    fill(g, '#245844', 'M0 0Q-44 -25 -10 -79Q27 -51 0 0Z');
    fill(g, '#84a452', 'M0 0Q-43 -27 -10 -79L-8 -58L-4 -56L-10 -55L-6 -34L-2 -32L-6 -32Z');
    ink(g, '#d3ce72', 1.8, 'M0 0L-10 -72');
    g.restore();
  }

  function towers() {
    wash('#4884b2');
    sun(137, 76, 54, '#ffce65');
    cloud(42, 55, 1.2, cream);
    cloud(235, 97, 1.1, white);
    mountains();
    horizon('#276075', 166);
    roof(91, 82, 1.07);
    roof(166, 80, 1.07);
    fill(g, '#78362b', 'M49 197L128 114L207 196V234H49Z');
    fill(g, '#e07942', 'M56 190L127 119L135 189Z');
    fill(g, '#f5cb80', 'M86 190L128 140L168 191V260H86Z');
    ink(g, cream, 5, 'M77 194L128 132L175 193');
    for (let x = 108; x < 151; x += 14) fill(g, '#56373a', round(x, 183, 8, 36, 4));
    dot(g, '#794331', 128, 165, 9);
    dot(g, cream, 128, 165, 5);
    for (let x = -8; x < 270; x += 24) {
      const y = 207 + rand() * 25;
      box(g, rand() > 0.5 ? cream : '#d89355', x, y, 24, 62);
      fill(g, '#9c3f2f', 'M' + (x - 3) + ' ' + y + 'l14 -17l15 17Z');
      box(g, '#443937', x + 6, y + 6, 5, 7);
    }
    bird(205, 58, 0.85, '#243856');
    bird(223, 65, 0.6, '#243856');
  }

  function octagon() {
    wash('#d87d51');
    sun(97, 100, 76, '#ffda83');
    cloud(48, 94, 0.92, '#fff2c2');
    cloud(222, 63, 1.12, cream);
    mountains();
    horizon('#273448', 199);
    for (let j = 0; j < 2; j++)
      for (let x = -6; x < 260; ) {
        const w = 14 + rand() * 26;
        const y = 115 + rand() * 50 + j * 37;
        box(g, j ? '#22334a' : '#486179', x, y, w, 100);
        box(g, j ? '#76423c' : '#cb7955', x, y, w * 0.23, 100);
        box(g, cream, x, y, w, 2);
        for (let k = 0; k < 7; k++) box(g, k % 3 ? '#d69a69' : '#ffdb8e', x + w * 0.35, y + k * 9 + 5, w * 0.41, 2);
        x += w + 2;
      }
    fill(g, '#4d2b32', 'M102 228L124 104H144L160 228Z');
    fill(g, cream, 'M107 228L125 100H139L127 226Z');
    ink(g, '#743331', 3, 'M133 19V51');
    dot(g, cream, 133, 19, 3);
    fill(g, '#a62d28', 'M99 59L120 50L124 38H142L147 51L168 59L162 91L143 110H122L102 92Z');
    fill(g, '#f35e38', 'M99 59L120 50L124 38H131L130 106L102 92Z');
    box(g, '#273850', 93, 62, 80, 22);
    box(g, '#5392a4', 97, 65, 42, 15);
    for (let x = 97; x <= 168; x += 10) box(g, cream, x, 64, 2, 17);
    box(g, cream, 91, 59, 84, 4);
    box(g, cream, 94, 83, 78, 3);
    box(g, '#602735', 99, 93, 67, 4);
    water(219, '#23475a', '#477f92', '#e6a465');
  }

  function rock() {
    wash('#4e9ea8');
    sun(86, 72, 39, '#ffcf71');
    cloud(181, 46, 1.25, cream);
    cloud(33, 91, 0.9, cream);
    mountains();
    fill(g, '#243e53', 'M-3 161L54 115L110 91L157 62L179 56L186 78L194 80L211 111L218 112L252 155V196H0Z');
    fill(g, '#517484', 'M-3 161L54 115L110 91L157 62L179 56L155 85L141 93L105 137L128 126L114 159Z');
    fill(
      g,
      '#b6d2c8',
      'M3 158L88 103L125 89L171 62L132 98L107 107L78 131L71 127ZM139 139L167 83L156 124L181 87L175 115L190 97L204 127L189 117L183 128L177 122L161 144L166 125Z',
    );
    fill(
      g,
      white,
      'M40 125L104 91L155 61L179 56L186 79L178 72L175 84L170 71L153 86L154 77L124 103L130 94L95 110L99 105L69 122L72 115Z',
    );
    forest('#1c4e49', 178, 41);
    water(177, '#27888a', '#65bdac', '#fff0bb');
    fill(g, '#193b3c', 'M0 175L110 187L0 200ZM260 159L154 179L260 191Z');
    [24, 49, 65, 203, 227, 251].forEach((x, j) => {
      fir(x, 199, 60 + 36 * Math.sin(j * 1.7), '#123936');
    });
    fill(g, '#a53626', 'M78 216Q120 225 168 213L156 226L95 227Z');
    ink(g, '#ffc05b', 3, 'M79 216Q124 222 168 213');
  }

  function flowers() {
    wash(die === 'dahlia' ? '#ffdf9c' : '#eadfbe');
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 10; k++)
        leaf(130 + Math.sin(k * 3) * j * 49, 145 + Math.cos(k) * j * 50, k * 0.66 + j, 1.58 - j * 0.64);
    if (die === 'dahlia') {
      flower(5, 77, 163, 49, 0.38, '#ef8367', '#ba3a47', cream);
      flower(5, 177, 166, 47, -0.18, '#f5969b', '#ce5162', white);
      flower(6, 128, 96, 74, 0.09, '#e34b5d', '#9b2845', '#ffa386');
    } else {
      flower(10, 172, 77, 45, 0.34, '#c7769c', '#873e62', '#ffcbaf');
      flower(9, 87, 100, 50, 0, '#ba76a6', '#753364', '#fbbdb6');
      flower(10, 147, 157, 85, 0.25, '#fff1ce', '#c97855', '#fffff0');
    }
  }

  function shield() {
    wash('#efab52');
    sun(125, 103, 90, '#ffe098');
    mountains();
    forest('#395f53', 188, 57);
    horizon('#153e3c', 186);
    forest('#153e3c', 220, 100);
    for (let j = -1; j <= 1; j += 2) {
      transform(g, 130, 112, 0, j * 0.89, 0.79);
      const horns =
        'M14 -2C32 -25 111 -30 66 -92M66 -32Q85 -52 96 -67M50 -23Q72 -49 47 -87M30 -15Q47 -45 28 -70M23 -11Q18 -28 15 -40';
      ink(g, '#4a2b20', 8, horns);
      g.translate(-1, -2);
      ink(g, '#af6130', 4, horns);
      g.restore();
    }
    fill(
      g,
      '#472d24',
      'M107 113Q87 95 66 100Q75 124 101 127L103 148L85 174L82 187L54 224L104 269L185 270L164 193L155 152L160 126Q191 121 195 100Q174 96 149 111Z',
    );
    fill(g, '#b36533', 'M75 104L104 115L149 112L188 104L151 123L145 147L137 179L121 179L108 145L100 123Z');
    fill(g, '#eeaa56', 'M108 115L143 114L123 125L134 137L125 166L114 167L118 144L108 133Z');
    fill(g, '#291f20', 'M104 128L118 133L111 136ZM136 133L149 128L143 136Z');
    fill(g, '#e8ad68', 'M114 166L140 163L144 181L132 192L113 187Z');
    fill(g, '#241e21', 'M114 165Q127 159 142 165L139 174L127 179L117 176Z');
    fill(g, '#814026', 'M99 165L106 189L128 207L143 195L139 215L151 206L133 254L88 242L103 216L85 222L97 196L89 199Z');
  }

  function buckle() {
    wash('#357a83');
    sun(171, 80, 69, '#ffcc69');
    cloud(36, 114, 1.4, cream);
    mountains();
    horizon('#d4954d', 158);
    fill(g, '#873d29', 'M0 167L77 182L165 169L270 191V260H0Z');
    fill(g, '#2c4345', 'M26 224L111 197L166 215L260 183V260H0Z');
    transform(g, 138, 139, 0.16, 1);
    fill(g, '#782b27', round(-84, -26, 155, 96, 10));
    ink(g, '#ffc469', 6, 'M-82 42H70M-79 60H70');
    for (let j = -7; j < 5; j++) fill(g, cream, 'M' + j * 12 + ' 51l6 -7l6 7l-6 6Z');
    g.restore();
    const saddle =
      'M47 94Q34 77 43 68Q54 57 63 74Q82 114 155 101Q166 97 170 79Q174 70 182 71L186 54Q176 52 176 44Q190 37 205 48L202 55L194 56L191 77Q219 103 218 133L199 163L164 156L154 183L118 187L113 164L57 163Q15 156 47 94Z';
    fill(g, '#a54f27', saddle);
    ink(g, '#57291e', 6, saddle);
    ink(g, '#f0ab52', 2.5, saddle);
    fill(
      g,
      '#682a1f',
      'M50 86Q84 119 155 103L143 121L82 128L53 114ZM175 90Q208 114 202 134L190 150L159 140L147 181L119 184L134 130Z',
    );
    ink(g, '#f9bf69', 4, 'M58 98Q94 130 152 107M53 116Q36 153 65 150L116 151');
    fill(g, '#d8813d', 'M111 131L168 115L154 149L134 203L117 200Z');
    ink(g, '#59291c', 5, 'M112 134L116 200L134 204L159 140');
    ink(g, cream, 6, 'M119 193Q102 209 111 222H140Q146 203 130 193Z');
    dot(g, '#55291f', 135, 135, 13);
    dot(g, '#f9c474', 134, 134, 10);
    dot(g, '#32808a', 134, 134, 5);
    for (let j = 0; j < 8; j++) dot(g, cream, 61 + 7 * j, 139, 1.7);
  }

  function port() {
    wash('#50899e');
    sun(85, 94, 58, '#ffd38a');
    cloud(40, 120, 1.2, white);
    cloud(214, 75, 1.3, cream);
    fill(g, '#3d6472', 'M-9 146L24 125L42 138L88 123L124 146L170 106L226 140L263 119V200H0Z');
    water(157, '#235976', '#4c969d', cream);
    fill(g, '#293a46', 'M260 130L181 155L143 161L133 179L115 182L111 197L260 203Z');
    fill(g, '#647372', 'M260 130L181 155L143 161L133 179L167 169L163 184L200 166L228 175L226 160Z');
    fir(224, 165, 90, '#203d43');
    fir(204, 169, 58, '#203d43');
    fill(g, '#b4c0b6', 'M146 65H176L188 171H131Z');
    fill(g, white, 'M146 65H163L159 171H131Z');
    fill(g, '#b82e29', 'M142 95H179L182 119H139Z');
    box(g, '#1d3440', 153, 141, 11, 29);
    box(g, '#293746', 145, 43, 31, 30);
    box(g, '#ffba43', 149, 46, 22, 15);
    box(g, white, 151, 46, 6, 15);
    box(g, '#212f42', 137, 64, 47, 6);
    fill(g, '#af3430', 'M138 44L160 27L182 44Z');
    ink(g, '#1b3046', 3, 'M160 19V32');
    ink(g, '#23364c', 3, 'M66 112V193');
    fill(g, cream, 'M62 120L21 179L62 179ZM69 130L91 171L69 175Z');
    fill(g, '#a63529', 'M20 186L103 181L91 196H31Z');
    ink(g, white, 3, 'M20 186L103 181');
    bird(74, 66, 1.1, '#24384c');
    bird(99, 48, 0.8, '#24384c');
  }

  function arch() {
    wash('#5f9fa8');
    sun(154, 70, 54, '#ffdf93');
    cloud(72, 63, 1, cream);
    mountains();
    for (let x = 5; x < 270; x += 18) {
      const y = 86 + rand() * 40;
      box(g, '#3b6271', x, y, 17, 65);
      box(g, '#a0bbb1', x, y, 5, 65);
      box(g, cream, x, y, 17, 3);
    }
    forest('#305646', 161, 48);
    water(150, '#1b7881', '#58b5a4', '#f7d694');
    fill(g, '#253f41', 'M0 166L37 166L97 178L0 199ZM260 148L209 169L260 185Z');
    transform(g, 0, 161, -0.106, 1);
    const bridge = 'M-20 10C60 -75 198 -75 291 10';
    ink(g, '#6f2524', 15, bridge);
    ink(g, '#e84a2b', 10, bridge);
    ink(g, '#ffb869', 3, bridge);
    for (let j = 0; j < 9; j++) {
      const x = j * 31;
      const y = -50 + Math.pow((x - 125) / 130, 2) * 42;
      const brace = 'M' + (x - 23) + ' 3L' + x + ' ' + y + 'L' + (x + 29) + ' 3';
      ink(g, '#9e2924', 9, brace);
      ink(g, '#ff6335', 4, brace);
    }
    box(g, '#482127', -10, 0, 291, 15);
    box(g, '#f05a29', -10, 0, 291, 7);
    box(g, '#ffcf7a', -10, 0, 291, 3);
    g.restore();
    for (let j = 0; j < 15; j++) box(g, '#d67b45', rand() * 123 + 64, 169 + rand() * 32, rand() * 26, 3);
    bird(80, 42, 0.8, '#234553');
    bird(109, 54, 0.9, '#234553');
  }

  function mint() {
    wash('#235170');
    sun(131, 114, 99, '#e45136');
    cloud(16, 94, 1.15, '#ebaf68');
    cloud(241, 73, 1.06, '#ffdc83');
    fill(g, '#f99943', 'M0 116L260 107V232H0Z');
    horizon('#ffd377', 151);
    horizon('#344958', 190);
    for (let x = -6; x < 275; x += 14) {
      const y = 153 + rand() * 30;
      box(g, '#863831', x, y, 16, 42);
      box(g, '#482d31', x, y, 11, 5);
    }
    box(g, '#493028', -3, 121, 270, 11);
    box(g, '#ffdb82', 0, 120, 275, 4);
    for (let x = 4; x <= 266; x += 13) box(g, '#d28941', x, 130, 5, 61);
    box(g, '#392630', 23, 89, 214, 34);
    box(g, '#cf7834', 26, 92, 208, 24);
    box(g, '#f2ac4c', 37, 83, 184, 12);
    box(g, '#653427', 29, 100, 202, 12);
    for (let x = 32; x < 231; x += 9) {
      box(g, '#e49d49', x, 101, 5, 9);
      box(g, '#ffdb84', x, 101, 2.5, 9);
    }
    box(g, '#ffe496', 19, 88, 222, 5);
    box(g, '#fac568', 21, 112, 218, 4);
    box(g, '#5d3023', 66, 73, 128, 14);
    box(g, '#e3a347', 71, 76, 117, 8);
    box(g, '#ffe697', 64, 72, 132, 4);
    for (let j = 0; j < 6; j++) {
      const x = [39, 74, 108, 152, 186, 221][j]!;
      box(g, '#643021', x - 10, 121, 22, 75);
      box(g, '#b8632a', x - 10, 125, 17, 71);
      box(g, '#fac05e', x - 9, 125, 11, 71);
      box(g, '#ffe297', x - 9, 125, 4, 71);
      box(g, '#dc8735', x - 14, 119, 28, 6);
      box(g, '#ffdf8d', x - 14, 119, 25, 2.5);
      box(g, '#ffcf69', x - 13, 190, 25, 5);
      box(g, '#a65326', x - 13, 195, 27, 5);
    }
    box(g, '#392431', 0, 199, 263, 62);
    for (let j = 0; j < 4; j++) {
      box(g, '#c77a38', 14 - 4 * j, 200 + 7 * j, 231 + 8 * j, 3);
      box(g, '#ffe092', 19 - 4 * j, 200 + 7 * j, 113 + 8 * j, 2);
    }
    fill(g, '#9f5730', 'M109 227L165 227L198 264L66 264Z');
    box(g, '#142d37', 90, 67, 80, 6);
    for (let j = 0; j < 4; j++) {
      transform(g, [105, 120, 140, 155][j]!, 70, 0, j > 1 ? -1 : 1, 1);
      fill(
        g,
        '#152e35',
        'M-6 0L-5 -12Q-10 -18 -7 -26L-13 -21L-16 -24L-10 -33L-10 -37L-5 -34Q0 -33 0 -25L5 -20L6 -10L3 -1H0L0 -12L-3 0Z',
      );
      ink(g, '#c89652', 1.8, 'M-9 -32L-6 -32L-3 -24L1 -21');
      g.restore();
    }
    ink(g, '#162e34', 3, 'M130 20V68');
    dot(g, '#142e34', 130, 39, 5);
    fill(g, '#162e34', 'M130 27Q123 21 116 20L123 30L130 33L137 30L144 20Q134 21 130 27ZM121 61L127 44L134 44L139 62Z');
    bird(61, 52, 0.73, cream);
    bird(200, 46, 0.84, cream);
  }

  function sunrise() {
    wash('#4389a2');
    sun(112, 93, 65, '#ffcf71');
    cloud(44, 91, 0.9, cream);
    cloud(202, 65, 1.1, white);
    mountains();
    horizon('#315d64', 139);
    forest('#1c4e49', 171, 55);
    water(170, '#27888a', '#65bdac', '#fff0bb');
    fir(48, 198, 95, '#123936');
    fir(207, 191, 70, '#123936');
    bird(134, 49, 0.85, '#234553');
    bird(154, 39, 0.7, '#234553');
  }

  const scenes = { towers, octagon, rock, dahlia: flowers, shield, petal: flowers, buckle, port, arch, mint, sunrise };
  scenes[die]();
}
