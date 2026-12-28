/* A freight train across the river, two balloons and a flock of geese. */
import { context2d, createCanvas } from '../dom';

export function train() {
  const canvas = createCanvas(1024, 64),
    g = context2d(canvas);
  let x = 4;
  const colours = ['#23272c', '#2b2f35', '#7d5a45', '#23272c', '#b9b4a6', '#23272c', '#3e5f86', '#23272c', '#23272c'];
  function wheels(x: number, width: number) {
    g.fillStyle = '#17191c';
    [0.14, 0.24, 0.76, 0.86].forEach(offset => {
      g.beginPath();
      g.arc(x + width * offset, 56, 4.6, 0, 7);
      g.fill();
    });
    g.fillRect(x - 3, 47, width + 6, 4);
  }
  function engine() {
    wheels(x, 92);
    g.fillStyle = '#b5322b';
    g.fillRect(x, 22, 92, 26);
    g.fillRect(x + 4, 14, 24, 12);
    g.fillStyle = '#8e2520';
    g.fillRect(x + 30, 18, 62, 6);
    g.fillStyle = '#e7e2d3';
    g.fillRect(x, 40, 92, 3);
    g.fillStyle = '#2b3036';
    g.fillRect(x + 8, 17, 8, 7);
    g.fillRect(x + 18, 17, 7, 7);
    x += 97;
  }
  engine();
  engine();
  colours.forEach((colour, i) => {
    const width = 82,
      kind = i % 4;
    wheels(x, width);
    if (colour === '#23272c') {
      g.fillStyle = colour;
      g.beginPath();
      g.roundRect(x + 2, 21, width - 4, 27, 12);
      g.fill();
      g.fillStyle = '#3a4047';
      g.fillRect(x + 8, 24, width - 16, 5);
      g.fillStyle = '#23272c';
      g.fillRect(x + width / 2 - 6, 16, 12, 7);
    } else if (kind === 2 || kind === 0) {
      g.fillStyle = colour;
      g.beginPath();
      g.moveTo(x + 1, 18);
      g.lineTo(x + width - 1, 18);
      g.lineTo(x + width - 1, 40);
      g.lineTo(x + width - 14, 49);
      g.lineTo(x + 14, 49);
      g.lineTo(x + 1, 40);
      g.fill();
      g.fillStyle = 'rgba(0,0,0,.16)';
      for (let j = 1; j < 6; j++) g.fillRect(x + (j * width) / 6, 19, 2, 26);
    } else {
      g.fillStyle = colour;
      g.fillRect(x + 2, 13, width - 4, 33);
      g.fillStyle = 'rgba(255,255,255,.12)';
      g.fillRect(x + 2, 13, width - 4, 4);
    }
    x += width + 5;
  });
  return canvas;
}

export function air() {
  const canvas = createCanvas(512, 256),
    g = context2d(canvas);
  function gore(width: number) {
    const p = new Path2D();
    p.moveTo(0, -58);
    p.bezierCurveTo(width * 0.65, -58, width, -32, width, -4);
    p.bezierCurveTo(width, 26, width * 0.46, 50, width * 0.21, 74);
    p.lineTo(-width * 0.21, 74);
    p.bezierCurveTo(-width * 0.46, 50, -width, 26, -width, -4);
    p.bezierCurveTo(-width, -32, -width * 0.65, -58, 0, -58);
    return p;
  }
  [
    ['#cf3b2d', '#f2c23c', '#cf3b2d', '#fff0cf'],
    ['#2f62ad', '#f2ecdd', '#2f62ad', '#eeb23a'],
  ].forEach((colours, j) => {
    g.save();
    g.translate(64 + j * 128, 62);
    [56, 41, 23, 7].forEach((width, i) => {
      g.fillStyle = colours[i]!;
      g.fill(gore(width));
    });
    g.save();
    g.clip(gore(56));
    g.fillStyle = 'rgba(44,30,70,.24)';
    g.beginPath();
    g.ellipse(-20, -22, 74, 84, 0.3, 0, 7);
    g.rect(140, -80, -280, 200);
    g.fill('evenodd');
    g.restore();
    g.strokeStyle = '#54412f';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-10, 74);
    g.lineTo(-7, 93);
    g.moveTo(10, 74);
    g.lineTo(7, 93);
    g.stroke();
    g.fillStyle = '#8f5e36';
    g.fillRect(-9, 92, 18, 14);
    g.fillStyle = '#623d22';
    g.fillRect(-9, 92, 18, 4);
    g.restore();
  });
  const flock: [number, number][] = [
    [14, 50],
    [42, 40],
    [72, 31],
    [101, 22],
    [133, 12],
    [40, 59],
    [69, 67],
    [97, 77],
    [126, 84],
    [158, 92],
  ];
  g.strokeStyle = g.fillStyle = '#332d2b';
  g.lineCap = g.lineJoin = 'round';
  [0, 1].forEach(frame => {
    flock.forEach((bird, i) => {
      const up = (i + frame) % 2 ? -1 : 0.8;
      g.save();
      g.translate(256 + 20 + bird[0] * 1.25, 8 + frame * 110 + bird[1]);
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(-12, -1);
      g.lineTo(-4, 0);
      g.stroke();
      g.beginPath();
      g.ellipse(1, 0.4, 6.4, 2.5, 0.05, 0, 7);
      g.fill();
      g.lineWidth = 3.1;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(3, 4 * up, 10, 11 * up);
      g.moveTo(-1, 0);
      g.quadraticCurveTo(-1, 5 * up, 3, 10 * up);
      g.stroke();
      g.restore();
    });
  });
  return canvas;
}
