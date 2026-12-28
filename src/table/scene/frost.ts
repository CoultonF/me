/* Ferns of ice. Each point remembers when it grew so the frost can creep across the glass. */
import { context2d, createCanvas } from '../dom';
import { createRandom } from '../paint';

export function frost() {
  const random = createRandom(99);
  const canvas = createCanvas(1024, 640),
    g = context2d(canvas);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 1024, 640);
  g.globalCompositeOperation = 'lighten';
  function grey(age: number) {
    const v = Math.round(255 * Math.max(0, 1 - age));
    return `rgb(${v},${v},${v})`;
  }
  // A blade tapers towards its younger end.
  function blade(x: number, y: number, angle: number, length: number, width: number, start: number, end: number) {
    const ex = x + Math.cos(angle) * length,
      ey = y + Math.sin(angle) * length,
      mx = (x + ex) / 2,
      my = (y + ey) / 2,
      nx = (-Math.sin(angle) * width) / 2,
      ny = (Math.cos(angle) * width) / 2,
      q = g.createLinearGradient(x, y, ex, ey);
    q.addColorStop(0, grey(start));
    q.addColorStop(1, grey(end));
    g.fillStyle = q;
    g.beginPath();
    g.moveTo(x + nx, y + ny);
    g.quadraticCurveTo(mx + nx, my + ny, ex, ey);
    g.quadraticCurveTo(mx - nx, my - ny, x - nx, y - ny);
    g.fill();
  }
  function frond(x: number, y: number, angle: number, length: number, bend: number, born: number) {
    const step = 25,
      n = Math.round(length / step),
      pace = 0.00092;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        b = born + i * step * pace,
        side = length * 0.36 * Math.pow(1 - t, 0.8) * Math.min(1, 0.5 + t * 4);
      blade(x, y, angle, step * 2, 13 * (1 - t * 0.55), b, b + step * 2 * pace);
      [-1, 1].forEach(s => {
        const branchAngle = angle + s * (0.94 - 0.16 * t + (random() - 0.5) * 0.26),
          reach = side * (0.5 + random() * 0.85),
          o = random() * 14,
          rootX = x + Math.cos(angle) * o,
          rootY = y + Math.sin(angle) * o;
        let direction = s;
        if (reach < 9) return;
        blade(rootX, rootY, branchAngle, reach, (8 + random() * 5) * (1 - t * 0.3), b, b + reach * pace * 1.2);
        for (let d = 9 + random() * 12; d < reach - 9; d += 9 + random() * 13) {
          const twig = Math.min(34, (reach - d) * 0.7) * (0.5 + random() * 0.7);
          direction = -direction;
          blade(
            rootX + Math.cos(branchAngle) * d,
            rootY + Math.sin(branchAngle) * d,
            branchAngle + direction * (0.72 + random() * 0.42),
            twig,
            4.5 + random() * 4.5,
            b + d * pace * 1.2,
            b + (d + twig) * pace * 1.3,
          );
        }
      });
      x += Math.cos(angle) * step;
      y += Math.sin(angle) * step;
      angle += bend + (random() - 0.5) * 0.04;
    }
  }
  const branches: [number, number, number, number, number, number][] = [
    [-10, 652, -0.52, 470, 0.012, 0],
    [-10, 630, -1.28, 430, 0.024, 0.02],
    [-8, 380, -0.92, 270, 0.03, 0.13],
    [250, 656, -0.95, 230, 0.04, 0.13],
    [-8, 190, -0.75, 190, 0.03, 0.24],
    [470, 656, -1.25, 190, 0.03, 0.19],
    [640, 656, -0.8, 150, 0.02, 0.25],
    [850, 656, -1.4, 150, -0.02, 0.25],
  ];
  for (const branch of branches) frond(...branch);
  // Red records age, green keeps the bloom soft on coarse screens.
  const image = g.getImageData(0, 0, 1024, 640),
    d = image.data;
  for (let i = 0; i < d.length; i += 4) d[i + 1] = Math.min(255, d[i]! * 2.8);
  g.globalCompositeOperation = 'source-over';
  g.putImageData(image, 0, 0);
  return canvas;
}
