/* A year of activities around the dial, and the workout picked by the crown. */
import { formatDuration, type Activities, type Workout, type WorkoutKind } from '../../data/activities';
import { clamp } from '../../math';
import { clock, dateLabel, dayOf } from '../../time';
import { BLUE, box, circle, fill, GREEN, label, ORANGE, symbol, YELLOW, type Pen } from './drawing';

const COLOURS: Record<WorkoutKind, string> = { run: ORANGE, walk: YELLOW, ride: GREEN, ski: BLUE, other: '#a4a8ae' };

// Race week was eight hours ahead. The clock changed on the two travel days.
const TRIP = { out: '2026-09-22', back: '2026-09-28', ahead: 8 * 3600 };
export function localStart({ at, date, kind }: Workout) {
  return kind === 'run' && date > TRIP.out && date < TRIP.back ? at + TRIP.ahead : at;
}

function yearDistance(km: number) {
  return km < 1 ? km.toFixed(2) : String(Math.round(km)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function describeActivities({ workouts, runs, runKm }: Activities, workout: Workout | undefined) {
  if (!workout) {
    if (!workouts.length) return 'Activities. No workouts recorded in the past year.';
    const total = runs
      ? `${runs} ${runs === 1 ? 'run' : 'runs'} in the past year. ` +
        (runKm > 0 ? `${yearDistance(runKm)} kilometres. ` : '')
      : '';
    return (
      'Activities. ' +
      total +
      `One tick per workout, ${workouts.length} in the past year. Longer ticks show longer distances. Orange for running, yellow for walking, blue for skiing, green for cycling and grey for other workouts. Turn the crown or use the up and down arrows.`
    );
  }
  const at = localStart(workout);
  const { date, km, seconds, pace, heartRate, name } = workout;
  const time = date === TRIP.out || date === TRIP.back ? '' : ', ' + clock(at);
  return [
    name + ', ' + dateLabel(dayOf(at), { year: true }) + time + '.',
    km > 0 && km + ' kilometres.',
    seconds > 0 && 'Watch time ' + formatDuration(seconds) + '.',
    pace && 'Pace ' + pace + ' per kilometre.',
    heartRate && 'Heart rate ' + heartRate + ' beats per minute.',
  ]
    .filter(Boolean)
    .join(' ');
}

const RADIUS = 65;
const HORIZONTAL = 82;
const VERTICAL = 89;
const ARC = (RADIUS * Math.PI) / 2;
const QUARTER = HORIZONTAL + VERTICAL + ARC;

// Measure along the straight sides and the quarter circles, starting at the top centre.
function tickAt(distance: number) {
  const side = Math.floor(distance / QUARTER);
  const along = distance - side * QUARTER;
  const angle = (side * Math.PI) / 2;
  const before = side % 2 ? VERTICAL : HORIZONTAL;
  const after = side % 2 ? HORIZONTAL : VERTICAL;
  const bend = clamp((along - before) / RADIUS, 0, Math.PI / 2);
  const x = Math.min(before, along) + RADIUS * Math.sin(bend);
  const y = -after - RADIUS * Math.cos(bend) + Math.max(0, along - before - ARC);
  return {
    x: 159 + x * Math.cos(angle) - y * Math.sin(angle),
    y: 166 + y * Math.cos(angle) + x * Math.sin(angle),
    angle: angle + bend,
    corner: bend > 0 && bend < Math.PI / 2,
  };
}

export function createDialOfActivities({ workouts, longestKm, runKm }: Activities) {
  const spacing = (4 * QUARTER) / Math.max(1, workouts.length);
  const ticks = workouts.map(({ km, kind }, i) => ({
    ...tickAt(spacing * i),
    colour: COLOURS[kind],
    length: 5 + (longestKm ? (47 * km) / longestKm : 0),
  }));
  // Shorten the whole scale together if a tick would reach the runner, distance or date.
  const crowded = ticks.some(({ x, y, length, corner }, i) => {
    // Adjacent long ticks also converge on the inside of a corner.
    if (corner && length > 32 && ticks[(i + 1) % ticks.length]!.length > 32) return true;
    if (y < 77) return Math.abs(x - 159) < 35 && length > 23;
    if (y > 255) return Math.abs(x - 159) < 90 && length > 27;
    return length > 38;
  });
  if (crowded) for (const tick of ticks) tick.length = 5 + (tick.length - 5) * 0.4;
  const longestRun = workouts.reduce((best, workout, i) => {
    if (workout.kind !== 'run') return best;
    return best < 0 || workout.km > workouts[best]!.km ? i : best;
  }, -1);
  const first = longestRun < 0 ? workouts.length - 1 : longestRun;

  function nearest(x: number, y: number) {
    let best = 35;
    let index = -1;
    ticks.forEach((tick, i) => {
      const distance = Math.hypot(x - tick.x, y - tick.y);
      if (distance < best) {
        best = distance;
        index = i;
      }
    });
    return index;
  }

  function draw(g: Pen, selected: number) {
    const width = Math.min(3.44, spacing * 0.46);
    ticks.forEach(({ x, y, angle, length, colour }, i) => {
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      if (selected >= 0 && selected !== i) g.globalAlpha = 0.56;
      box(g, -width / 2, 0, width, length, width / 2, colour);
      if (selected === i) {
        const highlight = Math.min(4.9, spacing * 0.75);
        box(g, -highlight / 2, -3, highlight, length + 6, highlight / 2, '#fff');
        circle(g, 0, length + 9, 4, colour);
      }
      g.restore();
    });
    const workout = workouts[selected];
    if (workout) drawWorkout(g, workout);
    else if (runKm > 0) {
      symbol(g, 'run', 159, 97, 70, ORANGE);
      label(g, yearDistance(runKm), 159, 173, 79, 550, '#fff', 219);
      label(g, 'km', 159, 229, 35, 500, ORANGE);
    } else symbol(g, 'run', 159, 166, 70, ORANGE);
    if (!workout && workouts.length) label(g, 'past year', 159, 266, 22, 450, '#c5c8ce', 130);
  }
  return { first, nearest, draw };
}

function drawWorkout(g: Pen, workout: Workout) {
  const { kind, km, seconds, pace, heartRate } = workout;
  const colour = COLOURS[kind];
  symbol(g, kind === 'other' ? 'watch' : kind, 159, 70, 47, colour);
  if (km > 0) {
    const amount = km.toFixed(2);
    label(g, amount, amount.length > 4 ? 140 : 138, 129, 58, 550, '#fff', 161);
    label(g, 'km', amount.length > 4 ? 245 : 228, 138, 24, 500, colour);
  }
  if (seconds > 0) label(g, formatDuration(seconds), 159, km ? 181 : 143, 31, 550, YELLOW);
  if (pace) label(g, pace + '/km', heartRate ? 119 : 159, 223, 25, 500, BLUE, 120);
  if (heartRate) {
    g.save();
    if (!pace) g.translate(-56, 0);
    fill(g, 'M188 221C180 212 195 207 196 216C199 207 211 212 205 221L196 231Z', '#ff526a');
    label(g, String(heartRate), 233, 223, 25, 500, '#ff667a');
    g.restore();
  }
  label(g, dateLabel(dayOf(localStart(workout)), { short: true, year: true }), 159, 267, 23, 450, '#c5c8ce', 150);
}
