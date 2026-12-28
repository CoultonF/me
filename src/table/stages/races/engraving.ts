// Measure at one size, then scale the whole inscription, sign included, into its field.
import { ICONS } from '../../icons';
import type { Canvas } from './drawing';
import type { Medal } from './pictures';
import { placing } from './results';

type Sign = 'star' | 'watch';

function field(rect: number[]) {
  const [x, y, width, height] = rect;
  return { centre: x! + width! / 2, top: y! + 2, width: width! - 10, height: height! - 4 };
}

function measure(g: Canvas, text: string, sign?: Sign) {
  const { width, actualBoundingBoxAscent, actualBoundingBoxDescent } = g.measureText(text);
  const height = actualBoundingBoxAscent + actualBoundingBoxDescent;
  const icon = sign && ICONS[sign];
  const path = icon && new Path2D(icon.path);
  const space = sign === 'star' ? height * 1.2 : sign === 'watch' ? height * 0.8 : 0;
  const length = width + space;
  function draw(x: number, y: number, size: number, colours: string[]) {
    g.save();
    g.translate(x, y);
    g.scale(size / 100, size / 100);
    for (const i of [1, 0]) {
      g.save();
      g.translate(-length / 2, i * 2.8);
      g.fillStyle = g.strokeStyle = colours[i]!;
      g.fillText(text, space, (actualBoundingBoxAscent - actualBoundingBoxDescent) / 2);
      if (icon && path) {
        g.translate((space - height * 0.18) / 2, 0);
        const scale = height / (icon.solid ? 17 : 20.5);
        g.scale(scale, scale);
        g.translate(-12, -12);
        g.lineWidth = 2.1;
        if (icon.solid) g.fill(path);
        else g.stroke(path);
      }
      g.restore();
    }
    g.restore();
  }
  return { draw, fit: (width: number) => (100 * width) / length };
}

function results(g: Canvas, { die, race }: Medal) {
  const { result, pace, personalBest, distance } = race;
  const watch = result.kind === 'watch';
  const time = measure(g, result.time, watch ? 'watch' : personalBest ? 'star' : undefined);
  const details = [];
  if (pace) details.push(measure(g, pace + '/km'));
  if (result.kind === 'chip' && result.place) details.push(measure(g, placing(result.place)));
  details.push(measure(g, watch ? result.km + ' km' : distance));

  const plate = field(die.plate);
  const separate = 'time' in die;
  const clock = separate ? field(die.time) : plate;
  const small = die.plate[3]! < 80;
  const row = separate ? clock.height : clock.height * (small ? 0.49 : 0.43);
  const size = Math.min(time.fit(clock.width), row);
  time.draw(clock.centre, clock.top + row / 2, size, die.engraving);

  const offset = separate ? 0 : row;
  const height = plate.height - offset;
  if (small) {
    details.length = Math.min(details.length, 2, Math.floor(height / 14));
    const tooWide = details.findIndex(line => line.fit(plate.width) < 13);
    if (tooWide >= 0) details.length = tooWide;
    if (!details.length) return;
  }
  const step = height / details.length;
  const font = Math.min(step * 0.9, small ? 15 : size * 0.48, ...details.map(line => line.fit(plate.width)));
  details.forEach((line, i) => {
    line.draw(plate.centre, plate.top + offset + (i + 0.5) * step, font, die.engraving);
  });
}

function title(g: Canvas, { race, die }: Medal) {
  if (!('title' in die)) return;
  const { name, distance, date } = race;
  const { centre, top, width, height } = field(die.title);
  const extra = name.endsWith(distance) ? [] : [distance];
  extra.push(date.slice(0, 4));

  const words = name.trim().split(/\s+/);
  let size = 42;
  let lines: string[];
  do {
    lines = [];
    let line = '';
    for (const word of words) {
      const next = line ? line + ' ' + word : word;
      if (line && g.measureText(next).width * size > width * 100) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
    if (lines.length <= 3 && (lines.length * 1.12 + extra.length) * size <= height) break;
    size *= 0.95;
  } while (true);
  const rows = lines.concat(extra).map(text => measure(g, text));
  const step = Math.min(height / rows.length, Math.max(22, size * 1.2));
  rows.forEach((line, i) => {
    const font = i < lines.length ? size : Math.min(26, step * 0.8);
    line.draw(
      centre,
      top + height / 2 + (i - (rows.length - 1) / 2) * step,
      Math.min(font, line.fit(width)),
      die.engraving,
    );
  });
}

export function engrave(g: Canvas, medal: Medal, back: boolean) {
  g.font = '750 100px Rubik, sans-serif';
  if (back) results(g, medal);
  else title(g, medal);
}
