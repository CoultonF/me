/* Scrubbing, keyboard steps and the spoken version of the trail. */
import type { Day } from '../day';
import { readingAt, type Today } from '../data/today';
import { el, isStill } from '../dom';
import { toneOf, trendOf } from '../glucose';
import { createIcon } from '../icons';
import { clamp } from '../math';
import { DAY, clock, dayOf } from '../time';
import { createMeals, placeMeals, type Disc } from './meals';
import type { Layout } from './paper';

const STEPS = new Map([
  ['ArrowLeft', -300],
  ['ArrowRight', 300],
  ['ArrowDown', -300],
  ['ArrowUp', 300],
  ['PageUp', 3600],
  ['PageDown', -3600],
  ['Home', -DAY],
  ['End', DAY],
]);

interface Press {
  id: number;
  x: number;
  left: number;
  button: boolean;
  drag: boolean;
}

function summaryOf(day: Day, today: Today | null) {
  const words = ['From 4 AM to 4 AM. The flag marks now, ' + clock(day.dial.now) + '.'];
  if (day.dial.seam < DAY - 60) words.push('Past the flag, the trail picks up one day earlier.');
  if (today?.readings.length) {
    words.push('The ridge follows glucose in millimoles per litre.');
    const tones = new Set(today.readings.map(({ value }) => toneOf(value)));
    if (tones.has('in')) words.push('Green from 3.9 to 10.');
    if (tones.has('high')) words.push('Amber above 10 in the snow.');
    if (tones.has('low')) words.push('Red below 3.9 by the blue water.');
  }
  if (today?.insulin.byHand.length) words.push('Clouds mark doses by hand.');
  if (today && today.insulin.delivered.reduce((sum, amount) => sum + amount, 0) >= 0.05) {
    words.push('Each falling speck represents a tenth of a unit of insulin.');
  }
  return words.join(' ');
}

export function controls(root: HTMLElement, day: Day, wake: () => void) {
  const { dial, film } = day;
  const summary = el('span.vh#ridge-summary');
  const slider = el('div.trail', {
    role: 'slider',
    tabindex: 0,
    'aria-label': 'Time of day',
    'aria-describedby': 'ridge-summary',
    'aria-valuemin': 0,
    'aria-valuemax': 1440,
  });
  const flag = el('button.flag', {
    type: 'button',
    'aria-label': 'Return to now, ' + clock(dial.now),
    onclick: () => move(dial.now, 'jump'),
  });
  const play = el('button.play', { type: 'button', onclick: () => film.toggle() });
  const tag = el('span.time', { 'aria-hidden': 'true' });
  const back = el('canvas', { 'aria-hidden': 'true' });
  const front = el('canvas', { 'aria-hidden': 'true' });
  root.replaceChildren(summary, back, el('i.dusk'), slider, flag, play, front, tag);
  let today: Today | null = null;
  let discs: Disc[] = [];
  let destination: number | undefined;
  let told = 0;
  let pressed: Press | null = null;
  let until = 0;
  let suppress = false;
  let moving = false;
  let current: Disc | undefined;

  function describe(at: number) {
    const along = dial.along(at);
    const minute = along >= DAY - 1 ? 1440 : Math.floor(along / 60);
    const reading = readingAt(today?.readings ?? [], at);
    let words = (dayOf(at) !== dayOf(dial.now) ? 'Yesterday, ' : '') + clock(minute === 1440 ? dial.dawn : at);
    if (reading) {
      const trend = trendOf(reading.trend);
      words += '. Glucose ' + reading.value.toFixed(1) + (trend ? ', ' + trend.words : '');
    }
    for (const disc of discs) if (Math.abs(disc.at - at) < 150) words += '. ' + disc.name;
    for (const dose of today?.insulin.byHand ?? []) {
      if (Math.abs(dose.at - at) < 150)
        words += ', ' + dose.units + (dose.units === 1 ? ' unit' : ' units') + ' of insulin';
    }
    if (slider.ariaValueNow !== String(minute)) slider.ariaValueNow = String(minute);
    if (slider.ariaValueText !== words + '.') slider.ariaValueText = words + '.';
    told = along;
  }

  function move(at: number, how: 'jump' | 'drag') {
    destination = how === 'jump' ? at : undefined;
    describe(at);
    film.seek(at, how);
  }

  function update(at: number, playing: boolean) {
    const along = dial.along(at);
    const active = discs.findLast(disc => dial.along(disc.at) <= along) ?? discs[0];
    if (active !== current) {
      moving = !!current && !isStill();
      current?.button.removeAttribute('aria-current');
      current = active;
      current?.button.setAttribute('aria-current', 'true');
    }
    if (playing || (destination !== undefined && Math.abs(at - destination) < 0.1)) destination = undefined;
    if (playing ? Math.abs(along - told) >= 1800 && document.activeElement !== slider : destination === undefined)
      describe(at);
    const icon = playing ? 'pause' : 'play';
    if (play.dataset.icon !== icon) {
      play.dataset.icon = icon;
      play.setAttribute('aria-label', playing ? 'Pause the day' : 'Play the day');
      play.replaceChildren(createIcon(icon));
    }
  }

  function setToday(value: Today | null) {
    today = value;
    summary.textContent = summaryOf(day, today);
    for (const disc of discs) disc.button.remove();
    current = undefined;
    discs = today
      ? createMeals(
          today,
          at => move(at, 'jump'),
          () => {
            moving = false;
            wake();
          },
        )
      : [];
    for (const disc of discs) root.insertBefore(disc.button, front);
    describe(film.at);
    update(film.at, film.playing);
  }

  function place(layout: Layout, ground: (x: number) => number) {
    const { width, height, xAt, scale } = layout;
    placeMeals(discs, layout, ground);
    const x = xAt(dial.now);
    flag.style.left = clamp(x, 22, width - 22) + 'px';
    const top = ground(x) - 31 * Math.min(scale, height / 115) - 10;
    const flagTop = Math.min(top, x < 44 ? height - 88 : height - 44);
    flag.style.top = flagTop + 'px';
    for (const disc of discs) {
      if (Math.abs(disc.x - x) < layout.badge / 2 + 18 * scale) disc.y = Math.min(disc.y, flagTop - layout.badge / 2);
      disc.button.style.top = disc.y - 22 + 'px';
    }
  }

  function seek(e: PointerEvent, press: Press, how: 'jump' | 'drag') {
    const along = clamp(Math.round(((e.clientX - press.left) / root.clientWidth) * DAY), 0, DAY - 0.01);
    move(dial.at(along), how);
  }
  root.addEventListener('pointerdown', e => {
    if (pressed || e.button !== 0 || !(e.target instanceof Element) || day.openStage) return;
    suppress = false;
    pressed = {
      id: e.pointerId,
      x: e.clientX,
      left: root.getBoundingClientRect().left,
      button: !!e.target.closest('button'),
      drag: false,
    };
    e.target.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointermove', e => {
    if (!pressed || e.pointerId !== pressed.id) return;
    if (!pressed.drag && Math.abs(e.clientX - pressed.x) < 3) return;
    pressed.drag = true;
    tag.classList.add('show');
    seek(e, pressed, 'drag');
    wake();
  });
  function end(e: PointerEvent) {
    if (!pressed || e.pointerId !== pressed.id) return;
    if (pressed.drag) {
      if (e.type === 'pointerup') seek(e, pressed, 'drag');
      until = performance.now() + (isStill() ? 0 : 680);
      suppress = true;
      wake();
    } else if (!pressed.button && e.type === 'pointerup') seek(e, pressed, 'jump');
    pressed = null;
  }
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
  root.addEventListener('lostpointercapture', end);
  root.addEventListener(
    'click',
    e => {
      if (suppress && e.detail) {
        suppress = false;
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  slider.onfocus = () => describe(film.at);
  slider.onkeydown = e => {
    const by = STEPS.get(e.key);
    if (!by) return;
    e.preventDefault();
    e.stopPropagation();
    // Use the destination so holding a key keeps its pace even during a jump.
    const next = dial.along(film.goal);
    move(dial.at(clamp((next >= DAY - 1 ? DAY : next) + by, 0, DAY - 0.01)), Math.abs(by) < 600 ? 'drag' : 'jump');
  };

  return {
    back,
    front,
    tag,
    flag,
    update,
    setToday,
    place,
    get discs() {
      return discs;
    },
    get moving() {
      return moving;
    },
    get pressed() {
      return !!pressed;
    },
    get until() {
      return until;
    },
  };
}

export type Controls = ReturnType<typeof controls>;
