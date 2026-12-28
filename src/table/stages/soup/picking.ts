// What a spoonful means, and how close a tap came to the pasta.
import { tag } from '../../dom';
import { clock } from '../../time';
import { distance, tube } from './glyphs';
import type { State } from './motion';
import type { Piece } from './recipe';

export function marks({ face, recipe }: State) {
  return face === 'loop' ? recipe.clockMarks : recipe.marks;
}
export function nearest(state: State, x: number, y: number, radius: number) {
  let best = -1,
    dist = 22 / radius;
  marks(state).forEach((o, i) => {
    const dx = x - o.x,
      dy = y - o.y;
    let d = Math.hypot(dx, dy) - o.h * 0.38;
    if (o.kind === 'letter') {
      if (state.face === 'day') d = Math.hypot(x - o.to[0], y - o.to[1]) - 0.0275;
      else if (o.h > 0.1) {
        const c = Math.cos(o.a),
          s = Math.sin(o.a);
        d = (distance(o.letter, (dx * c + dy * s) / o.h, (dy * c - dx * s) / o.h) - tube) * o.h;
      } else if (state.face === 'loop') d += 0.02;
    }
    if (o.kind === 'carrot') {
      if (o.h < 0.04) d -= 0.018;
      if (Math.hypot(dx, dy) < o.h * 0.48) d -= 0.035;
    }
    if (d < dist) {
      best = i;
      dist = d;
    }
  });
  return best;
}
export function labelFor(o: Piece, index: number, day: boolean) {
  if (o.kind === 'dish' || !o.data) return null;
  const time = clock(o.data.at);
  let label: string, element: HTMLElement;
  if (o.kind === 'letter') {
    const name = day
      ? 'Reading ' + (index + 1)
      : o.letter === '^'
        ? 'Trend arrow'
        : o.letter === '.'
          ? 'Point'
          : o.letter;
    label = `${name}, glucose ${o.data.value} millimoles per litre`;
    element = tag(o.data.value.toFixed(1), time);
  } else if (o.data.units === null) {
    label = 'Automatic change of background insulin rate';
    element = tag(time);
  } else {
    label = `${o.kind === 'carrot' ? 'By hand' : 'Automatic bolus'}, ${o.data.units} units`;
    element = tag(String(o.data.units), time, 'drop');
  }
  element.setAttribute('aria-label', label + ' at ' + time);
  return element;
}
export function describe(state: State, n: number) {
  const { recipe, face } = state;
  const label = recipe.labels.find(l => l.kind === face)?.text ?? 'Alphabet soup';
  const summary = [label + '.'];
  if (face === 'day')
    summary.push(
      'The noodle follows the readings. Higher readings are farther from the centre. The clear band runs from 3.9 to 10 millimoles per litre. The plump end marks the latest reading.',
    );
  else if (n)
    summary.push(
      `${recipe.count} pasta ${recipe.count === 1 ? 'letter represents a reading' : 'letters represent readings'}${n > recipe.count ? ' sampled evenly over the day' : ''}.`,
    );
  if (n) summary.push('Orange pasta is above range. Red is below.');
  if (recipe.hand.length) summary.push('Each carrot is a dose by hand.');
  if (face === 'loop' || face === 'day') summary.push('Clockwise from noon at the top. Midnight is at the bottom.');
  if (face === 'loop' && recipe.actions.length)
    summary.push('Each star is an automatic dose or a change in the background rate.');
  summary.push('Left and right stir.');
  if (marks(state).length)
    summary.push('Up and down select an item. Home and End jump to the first and last. Shift skips twelve at once.');
  return { label, summary: summary.join(' ') };
}
