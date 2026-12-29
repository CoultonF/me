/* The time and glucose on the face, and three hours of sensor dots in Loop. */
import { freshReading, readingAt, type Reading, type Today } from '../../data/today';
import { RANGE, toneOf, trendOf } from '../../glucose';
import { clamp } from '../../math';
import { clock, DAY, dateLabel, dayOf, type Dial } from '../../time';
import { BLUE, box, circle, GREEN, label, line, ORANGE, symbol, type Pen } from './drawing';

const COLOURS = { in: GREEN, low: '#ff514d', high: '#ffb837' };
const BACKGROUNDS = { in: '#0b281a', high: '#33240a', low: '#34110f' };
const SPAN = 3 * 3600;
const LEFT = 16;
const RIGHT = 302;

function glucoseText(reading: Reading | null) {
  if (!reading) return 'No glucose reading';
  const trend = trendOf(reading.trend);
  return reading.value + ' millimoles per litre' + (trend ? ', ' + trend.words : '');
}

function drawFace(g: Pen, at: number, reading: Reading | null) {
  const time = clock(at).slice(0, -3);
  label(g, time, 159, 115, time.length > 4 ? 104 : 124, 550, '#fff', 287);
  circle(g, 91, 254, 55, '#401d0b');
  symbol(g, 'run', 91, 252, 89, ORANGE);
  if (reading) {
    const tone = toneOf(reading.value);
    circle(g, 227, 254, 51, BACKGROUNDS[tone]);
    circle(g, 227, 254, 50, COLOURS[tone], 8);
  } else circle(g, 227, 254, 50, '#4b515c', 8);
  label(g, reading?.value.toFixed(1) ?? '–', 227, 256, 43, 600, '#fff', 81);
}

function drawValue(g: Pen, at: number, reading: Reading | null, home: boolean) {
  circle(g, 56, 41, 14, GREEN, 5);
  if (home) label(g, clock(at).slice(0, -3), 237, 42, 31, 550);
  else {
    label(g, dateLabel(dayOf(at), { short: true }), 119, 42, 23, 450, '#c2c5ca', 84);
    label(g, clock(at), 236, 42, 26, 550, '#fff', 124);
  }
  if (!reading) {
    label(g, '–', 159, 121, 101, 550, '#a4a8ae');
    return;
  }
  const trend = trendOf(reading.trend);
  const colour = COLOURS[toneOf(reading.value)];
  label(g, reading.value.toFixed(1), trend ? 130 : 159, 121, 101, 550, colour, 176);
  if (trend) {
    g.save();
    g.translate(251, 119);
    g.rotate((trend.turn * Math.PI) / 180);
    line(g, 'M-23 0H22M3 -19L22 0 3 19', colour, 8);
    if (reading.trend === 'rapidFall' || reading.trend === 'rapidRise') line(g, 'M-16 -19L3 0 -16 19', colour, 7);
    g.restore();
  }
}

function drawGraph(
  g: Pen,
  points: readonly Reading[],
  selected: Reading | null,
  edge: number,
  dial: Dial,
  delivered: readonly number[],
) {
  const start = edge - SPAN;
  const max = Math.max(14, ...points.map(({ value }) => value + 0.4));
  const x = (at: number) => LEFT + ((at - start) / SPAN) * (RIGHT - LEFT);
  const y = (value: number) => 302 - (value * 111) / max;
  box(g, 9, y(RANGE.high), 300, y(RANGE.low) - y(RANGE.high), 7, '#112b23');
  const onEdge = selected?.at === edge;
  if (selected && !onEdge) box(g, x(selected.at) - 1.2, 190, 2.4, 139, 1.2, '#ffffff59');
  for (const { at, value } of points) {
    if (at !== selected?.at) circle(g, x(at), y(value), 3.25, COLOURS[toneOf(value)]);
  }
  if (selected) {
    const { at, value } = selected;
    circle(g, x(at), y(value), onEdge ? 7 : 8.4, '#fff');
    circle(g, x(at), y(value), onEdge ? 5 : 6.2, COLOURS[toneOf(value)]);
  }
  // Leave room for the lowest dot and its white rim, even after a large dose.
  const limit = 327 - Math.max(y(RANGE.low), ...points.map(({ value }) => y(value))) - 10;
  for (let slot = Math.max(0, Math.ceil((start - dial.start) / 300)); slot < delivered.length; slot++) {
    const at = dial.start + slot * 300;
    if (at > edge) break;
    const units = delivered[slot]!;
    if (units > 0) {
      const bar = Math.min(limit, 2 + Math.sqrt(units) * 13);
      box(g, x(at) - 2.2, 327 - bar, 4.4, bar, 2, BLUE);
    }
  }
}

export function createGlucose(today: Today) {
  let { dial } = today;
  let history = today.readings;
  let clockAt = dial.now;
  let here: Reading | null = null;
  let selected: Reading | null = null;
  let edge = clockAt;

  function reset() {
    selected = here;
    edge = here?.at ?? clockAt;
  }
  function sync(next: Today, at: number, live: boolean) {
    const home = atHome();
    if (next !== today) {
      today = next;
      dial = today.dial;
      history = [
        ...history.filter(point => point.at > dial.now - 7 * DAY && point.at <= dial.start),
        ...today.readings,
      ];
    }
    clockAt = at;
    here = live ? freshReading(today.readings, clockAt) : readingAt(today.readings, clockAt);
    if (home) reset();
  }
  function visible() {
    return history.filter(({ at }) => at >= edge - SPAN && at <= edge);
  }
  function atHome() {
    return selected?.at === here?.at;
  }
  function select(reading: Reading | undefined) {
    if (!reading || reading.at === selected?.at) return false;
    if (!selected || edge === selected.at || reading.at < edge - SPAN || reading.at > edge) edge = reading.at;
    selected = reading;
    return true;
  }
  function step(delta: number) {
    const at = selected?.at ?? clockAt;
    const first = history[0];
    const last = history.at(-1);
    if (!first || !last || (delta < 0 ? at <= first.at : at >= last.at)) return false;
    const index =
      delta > 0 ? history.findLastIndex(point => point.at <= at) : history.findIndex(point => point.at >= at);
    const from = delta < 0 && index === -1 ? history.length : index;
    return select(history[clamp(from + delta, 0, history.length - 1)]);
  }
  function jump(earliest: boolean) {
    const reading = earliest ? history[0] : history.at(-1);
    if (!reading) return false;
    edge = earliest ? Math.min(reading.at + SPAN, history.at(-1)!.at) : reading.at;
    selected = reading;
    return true;
  }
  function scrub(px: number, hop: number) {
    if (hop) {
      const index = history.findLastIndex(point => point.at <= edge);
      const next = history[clamp(index + hop, 0, history.length - 1)];
      if (!next || next.at === edge) return false;
      edge = next.at;
    }
    const at = edge - ((RIGHT - clamp(px, LEFT, RIGHT)) / (RIGHT - LEFT)) * SPAN;
    const point = readingAt(visible(), at);
    if (!hop && (!point || point.at === selected?.at)) return false;
    selected = point ?? readingAt(history, edge);
    return true;
  }

  function describe() {
    const at = atHome() ? clockAt : (selected?.at ?? clockAt);
    const insulin = today.insulin.delivered.some(
      (units, i) => units > 0 && dial.start + i * 300 >= edge - SPAN && dial.start + i * 300 <= edge,
    );
    return (
      'Loop. ' +
      dateLabel(dayOf(at)) +
      ', ' +
      clock(at) +
      '. ' +
      glucoseText(selected) +
      '. ' +
      (visible().length ? 'Dots show three hours of readings. ' : 'No readings in these three hours. ') +
      'Green from 3.9 to 10, amber above, red below.' +
      (insulin ? ' Blue bars show insulin delivery.' : '') +
      (history.length ? ' Down for earlier readings, up for later readings.' : '')
    );
  }

  return {
    sync,
    reset,
    step,
    jump,
    scrub,
    describe,
    extend(readings: readonly Reading[]) {
      history = readings;
    },
    get at() {
      return atHome() ? null : (selected?.at ?? null);
    },
    get inspectLabel() {
      if (!atHome()) return 'Return to watch face glucose';
      if (history.some(point => point.at < (here?.at ?? clockAt))) return 'Previous glucose reading';
      if (history.some(point => point.at > (here?.at ?? clockAt))) return 'Next glucose reading';
      return null;
    },
    get pageSize() {
      return (selected?.at ?? clockAt) >= dial.start ? 12 : 96;
    },
    get label() {
      return 'Loop. ' + glucoseText(here);
    },
    get faceDescription() {
      return (
        'Watch face, ' +
        clock(clockAt) +
        '. Orange runner for activities. Loop. ' +
        glucoseText(here) +
        '. Swipe or use left and right arrows to change screens.'
      );
    },
    drawFace(g: Pen) {
      drawFace(g, clockAt, here);
    },
    drawLoop(g: Pen) {
      drawValue(g, atHome() ? clockAt : (selected?.at ?? clockAt), selected, atHome());
      drawGraph(g, visible(), selected, edge, dial, today.insulin.delivered);
    },
  };
}
