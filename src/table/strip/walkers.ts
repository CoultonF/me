/* The yellow jacket, the dog and their lead. */
import { setShadow, clearShadow } from '../paint';
import type { Season } from '../seasons';
import { brushes, type Layout } from './paper';

const ink = '#152238',
  cream = '#fff9e9';

export function walkers(g: CanvasRenderingContext2D, { scale, ratio }: Layout, season: Season) {
  const { oval, line, poly } = brushes(g);
  const snap = (value: number) => Math.round(value * ratio) / ratio;
  function hiker(x: number, y: number, dir: number, step: number, speed: number, idle: number, dark: boolean) {
    const warm = season === 'summer',
      mild = warm || season === 'spring',
      stride = Math.sin(step) * speed,
      lift = Math.abs(Math.cos(step)) * speed,
      bob = -lift * 0.9,
      lean = dir * speed * 0.56;
    g.save();
    g.translate(snap(x), snap(y));
    g.scale(dir * scale, scale);
    oval('#132a3959', 0, 0.5, 5, 1.1);
    for (let i = -1; i <= 1; i += 2) {
      const toe = stride * i * 3.2,
        up = Math.max(0, i * Math.cos(step)) * speed * 1.8;
      const knee = toe * 0.46 + up * 0.72 + 0.55;
      if (warm) {
        line(i === 1 ? '#f2b06d' : '#c98a4f', 2, [knee, -5 - up * 0.4, toe + i, -1.6 - up]);
        line(i === 1 ? '#2b4666' : '#1d3049', 2.9, [i, -8 + bob, knee, -5.2 - up * 0.4]);
      } else line(i === 1 ? '#20334a' : '#162236', 2.5, [i, -8 + bob, knee, -4.4 - up * 0.45, toe + i, -1.6 - up]);
      line('#151825', 2, [toe + i - 0.35, -0.85 - up, toe + i + 1.55, -0.85 - up]);
    }
    g.translate(lean * dir, bob);
    poly('#b9701c', [-4, -14, 2, -16, 4, -10, 3, -7, -4.6, -7]);
    poly('#ffd23f', [-3.8, -15, 2, -16, 3.7, -9, -3.5, -8.3]);
    poly('#fff294', [-3.6, -15, -0.5, -16, 2, -14.5, -2, -13]);
    line('#ef9d20', 2.9, [-2, -13, -3 - stride, -10.7, -2 - stride * 2, -9.6]);
    oval(ink, -2 - stride * 2, -9.3, 1.25);
    if (warm) {
      line('#f2b06d', 2.1, [2.6, -12.6, 3.8, -11.6, 5.4, -12.3]);
      line('#ffcb33', 3, [1.5, -13.8, 2.9, -12.3]);
    } else line('#ffcb33', 2.9, [1.6, -13.8, 3.8, -11.6, 5.4, -12.3]);
    oval(ink, 5.6, -12.5, 1.25);
    g.translate(idle * 0.72, -0.4 * idle);
    if (dark) {
      poly('#ffef925e', [4, -20, 23, -21.6, 26, -11, 4, -18]);
      poly('#fffbb854', [4, -20, 16, -20, 19, -15, 4, -18]);
    }
    oval('#493127', 0, -18, 3.8, 3.6);
    oval('#ffbf7b', 1.5, -17.6, 2.45, 2.5);
    oval('#ffba73', 3.6, -17.4, 1, 0.72);
    oval(ink, 2.3, -18, 0.54, 0.66);
    if (mild) {
      poly('#be3329', [-3.9, -18.9, -3.5, -21.3, -1.6, -22.9, 1.3, -22.8, 3.2, -21.2, 3.6, -19.7]);
      poly('#f5542d', [-1.7, -19.6, -1.1, -22.3, 1.2, -22.5, 2.9, -21, 3.3, -19.9]);
      line('#a52a22', 1.5, [2.9, -19.7, 7, -18.9]);
    } else {
      line('#bd3727', 1.8, [-3, -15.9, 1, -15.1, 2.8, -15.7]);
      poly('#d93f2b', [-2.3, -16.3, -7, -17, -6, -15, -8, -14, -4, -14, -2.4, -15]);
      oval('#be3329', 0, -20, 3.9, 2.6);
      oval('#f5542d', 0.9, -20.8, 2.4, 1.65);
      oval('#ffdf7b', -0.65, -23.2, 1.5);
      line('#17263a', 1.65, [-3.55, -19.2, 3.5, -19.9]);
    }
    if (dark) {
      setShadow(g, { ratio, blur: 4, x: 0, y: 0, colour: '#ffeb88' });
      oval('#fffacc', 3.65, -19.8, 1.25);
      clearShadow(g);
    }
    g.restore();
  }
  function dog(x: number, y: number, dir: number, step: number, speed: number, sit: number, sniff: number) {
    g.save();
    g.translate(snap(x), snap(y));
    g.scale(1.12 * scale * dir, 1.12 * scale);
    const run = Math.cos(step * 1.5) * speed,
      b = -Math.abs(run) * 0.9;
    oval('#14244055', 0, 0.4, 6, 1);
    line(cream, 1.8, [-3, -4 + b + sit, -6, -6 + b + sit, -6.5, -8 + b + sit + run, -5, -8.5 + b + sit]);
    for (let i = 0; i < 4; i++) {
      const u = i < 2 ? 2 : -2.7,
        v = i % 2 ? 1 : -1,
        foot = u + run * v * 2;
      line(i % 2 ? cream : '#b3bdc1', 1.65, [u, -4 + b + sit, foot, -1, foot + 0.7, -0.8]);
    }
    g.translate(0, b);
    oval('#d8dddb', -0.5, -4.4 + sit, 5, 2.9);
    for (let i = 0; i < 5; i++) oval(cream, -3.6 + i * 1.54, -5.2 + sit * (2.3 - i * 0.64), 1.94, 2.35);
    line('#5f8e14', 2.55, [0.8, -7.6, -0.1, -2.5 + sit]);
    line('#b7ed2f', 1.6, [0.6, -7.6, 1.9, -3.7, -0.4, -3.3]);
    g.translate(3.2, -8 + sniff * 3.7 - sit * 0.65);
    g.rotate(sniff * 0.55 - sit * 0.45);
    oval(ink, 1.6, -0.8, 1.5, 2.6, -0.4);
    oval(cream, 0, 0, 3.2, 3.05);
    oval(cream, 1, -2, 1.55, 1.34);
    oval(cream, -0.7, -2, 1.44, 1.3);
    oval(cream, 2.25, 1.16, 2.05, 1.65);
    oval(ink, 4, 1, 1, 0.85);
    oval(ink, 1.43, -0.37, 0.6, 0.7);
    oval('#111b28', -1.93, 0.15, 1.72, 2.94, 0.29);
    g.restore();
  }

  return function draw(
    x: number,
    y: number,
    dx: number,
    dy: number,
    dir: number,
    step: number,
    speed: number,
    sit: number,
    sniff: number,
    dark: boolean,
  ) {
    const s = scale;
    const behind = (dx - x) * dir < 0,
      hand = x + dir * (behind ? -2 : 5) * s,
      wrist = y - (behind ? 9 : 12) * s;
    g.beginPath();
    g.moveTo(hand, wrist);
    g.quadraticCurveTo((hand + dx) * 0.5, (wrist + dy - 7 * s) * 0.5 + 4 * s, dx, dy - 7 * s);
    g.strokeStyle = '#6b2822';
    g.lineWidth = 2 * s;
    g.stroke();
    g.strokeStyle = '#ff392c';
    g.lineWidth = 1.4 * s;
    g.stroke();
    g.save();
    setShadow(g, { ratio, blur: 1, x: 0.5, y: 1, colour: '#0f203b88' });
    dog(dx, dy, dir, step, speed, sit, sniff);
    g.restore();
    hiker(x, y, dir, step, speed, sit, dark);
  };
}
