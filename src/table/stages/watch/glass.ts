/* The rolling crown and the light on the glass. */
import { box, fill, line, type Pen } from './drawing';
export function ridges(g: Pen, turn: number) {
  g.clearRect(0, 0, 30, 90);
  box(g, 0, 1, 24, 87, 9, '#4b5051');
  box(g, 1, 3, 22, 81, 8, '#b5b7b1');
  box(g, 3, 6, 17, 70, 4, '#e6e5da');
  g.save();
  g.beginPath();
  g.roundRect(2, 4, 20, 78, 6);
  g.clip();
  for (let i = -1; i < 14; i++) {
    const y = 6 + i * 6.3 + (turn % 1) * 6.3;
    line(g, 'M2 ' + y + 'l18 -1', y < 24 ? '#9a9d98' : '#717674', 2.7);
    line(g, 'M2 ' + (y + 2) + 'l16 -1', '#fffbe7', 1.45);
  }
  const glint = 42 + Math.sin(turn * 0.43) * 29;
  box(g, 1, glint - 3, 21, 5, 1, 'rgba(51,53,52,.47)');
  g.restore();
  line(g, 'M22 13L22 67', '#737877', 2.1);
}
export function reflection(g: Pen, tilt: number, lift: number) {
  g.clearRect(0, 0, 318, 378);
  g.save();
  g.translate(tilt * 27, 0);
  g.globalAlpha = 0.08 + 0.16 * (1 - lift) + Math.abs(tilt) * 0.04;
  fill(g, 'M-48 0L96 0 74 39 -48 126Z M103 0L135 0 108 15 80 36Z M-49 136L62 55 -30 191Z', '#b9d8ed');
  g.globalAlpha = 0.18 + 0.28 * (1 - lift);
  line(g, 'M-6 91Q-4 8 63 4L87 4', '#e1edff', 2.6);
  g.restore();
}
