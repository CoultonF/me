// The rim slider, the dressing button and the dates on either side of the plate.
import { disc, el, tag } from '../../dom';
import { clock, dateLabel } from '../../time';
import { clamp } from '../../math';
import { toneOf, TONE_COLOURS } from '../../glucose';
import { dressing, type Evening } from './evenings';
import { place, type Layout } from './layout';
import { circle } from './brushes';

interface Actions {
  turn(by: number): void;
  settle(): void;
  drip(): void;
}

export function controls(root: HTMLElement, actions: Actions) {
  const previous = disc('prev', 'Previous dinner', () => actions.turn(-1));
  const next = disc('next', 'Next dinner', () => actions.turn(1));
  const summary = el('p.vh', { 'aria-live': 'polite' });
  const slider = el('div.rim', {
    tabindex: 0,
    role: 'slider',
    'aria-label': 'Evening glucose readings',
    'aria-valuemin': 0,
    onfocus: () => showReading(selected),
  });
  const oil = el('button.oil', { type: 'button', onclick: showDose });
  const knob = el('span.bead', { 'aria-hidden': 'true' });
  knob.hidden = true;
  root.replaceChildren(summary, previous, next, slider, oil, knob);

  let view: Layout;
  let dinner: Evening;
  let selected = 0;
  let label: HTMLElement | null = null;
  let hideTimer = 0;
  let oilX = 0,
    oilY = 0;

  function clear() {
    clearTimeout(hideTimer);
    label?.remove();
    label = null;
    knob.hidden = true;
  }

  function dismissLater() {
    clearTimeout(hideTimer);
    hideTimer = window.setTimeout(clear, 3000);
  }

  function show(note: HTMLElement, x: number, y: number) {
    label = root.appendChild(note);
    const width = label.offsetWidth;
    label.style.left = clamp(x - width / 2, 8, view.width - width - 8) + 'px';
    label.style.top = (y > 93 ? y - 68 : y + 33) + 'px';
  }

  function announce(index: number) {
    const point = dinner.points[index]!;
    selected = index;
    slider.setAttribute('aria-valuenow', String(index));
    slider.setAttribute('aria-valuetext', point.value.toFixed(1) + ' millimoles per litre at ' + clock(point.at));
  }

  function showReading(index: number, dragging = false) {
    const point = dinner.points[index];
    if (!point) return;
    clear();
    actions.settle();
    const turn = dinner.angle(point.at);
    const radius = (dinner.radius(point.value) * view.size) / 900;
    const x = view.cx + Math.cos(turn) * radius,
      y = view.cy + Math.sin(turn) * radius;
    knob.hidden = false;
    knob.style.background = TONE_COLOURS[toneOf(point.value)];
    place(knob, x, y, 19);
    announce(index);
    show(tag(point.value.toFixed(1), clock(point.at)), x, y);
    if (!dragging) dismissLater();
  }

  function showDose() {
    if (dinner.kind !== 'served' || !dinner.dose) return;
    clear();
    actions.settle();
    actions.drip();
    show(tag(String(dinner.dose.units), clock(dinner.dose.at), 'drop'), oilX, oilY);
    dismissLater();
  }

  function read(x: number, y: number) {
    let angle = Math.atan2(y - view.cy, x - view.cx);
    if (angle > Math.PI / 2) angle -= circle;
    let distance = Infinity,
      best = 0;
    dinner.points.forEach((point, index) => {
      const delta = Math.abs(dinner.angle(point.at) - angle);
      if (delta < distance) {
        best = index;
        distance = delta;
      }
    });
    // Follow the painted stroke between sparse readings. Only snap to a loose end within a fingertip.
    const point = dinner.points[best]!;
    const neighbour = dinner.points[best + (angle > dinner.angle(point.at) ? 1 : -1)];
    const joined = neighbour && dinner.lines.some(line => line.includes(point) && line.includes(neighbour));
    if (!joined && distance * view.size * 0.39 > 24) clear();
    else if (knob.hidden || selected !== best) showReading(best, true);
  }

  function arrow(button: HTMLButtonElement, target: Evening | undefined) {
    button.hidden = !target;
    if (target) button.setAttribute('aria-label', 'Show ' + dateLabel(target.date));
  }

  function dates(before: Evening | undefined, after: Evening | undefined) {
    const focused = document.activeElement;
    arrow(previous, before);
    arrow(next, after);
    if (focused === previous && !before) next.focus({ preventScroll: true });
    if (focused === next && !after) previous.focus({ preventScroll: true });
  }

  function position(layout: Layout) {
    view = layout;
    const { cx, cy, cardX, offset, arrowsY, size } = layout;
    place(previous, cx + cardX - offset, arrowsY, 46);
    place(next, cx + cardX + offset, arrowsY, 46);
    place(slider, cx, cy, size * 0.954);
    const drops = dressing(dinner);
    if (drops) {
      // Leave a full 44 px target on the inside of the rim even for a single drop.
      const scale = Math.min(size / 900, (size * 0.352 - 22) / Math.hypot(drops.x, drops.y));
      oilX = cx + drops.x * scale;
      oilY = cy + drops.y * scale;
      place(oil, oilX, oilY, Math.max(44, size * 0.126));
    }
  }

  function describe(current: Evening, layout: Layout) {
    dinner = current;
    position(layout);
    const dose = current.kind === 'served' ? current.dose : null;
    slider.hidden = !current.points.length;
    oil.hidden = !dose;
    let text = dateLabel(current.date, { weekday: true }) + '.';
    if (current.points.length) {
      slider.setAttribute('aria-valuemax', String(current.points.length - 1));
      announce(0);
      text +=
        ' The rim shows glucose clockwise from 5 PM to 11 PM. Higher readings are closer to the edge. The green band spans 3.9 to 10 millimoles per litre. Amber is above range and red is below.';
    }
    if (dose) {
      const description = dose.units + (dose.units === 1 ? ' unit' : ' units') + ' of insulin at ' + clock(dose.at);
      oil.setAttribute('aria-label', description);
      text += ' The dressing shows ' + description + '.';
    }
    summary.textContent = text;
  }

  function hit(x: number, y: number) {
    const { cx, cy, size } = view;
    const radius = Math.hypot(x - cx, y - cy);
    if (!oil.hidden && radius < size * 0.352 && Math.hypot(x - oilX, y - oilY) < Math.max(22, size * 0.076))
      return 'oil';
    if (!slider.hidden && radius > size * 0.34 && radius < size * 0.51 && y - cy < radius * 0.78) return 'rim';
    return 'plate';
  }

  function key(key: string, by: number) {
    if (document.activeElement !== slider || (!by && key !== 'Home' && key !== 'End')) return false;
    const last = dinner.points.length - 1;
    showReading(key === 'Home' ? 0 : key === 'End' ? last : clamp(selected + by, 0, last));
    return true;
  }

  return { key, describe, position, dates, clear, hit, read, showDose, dismissLater };
}
