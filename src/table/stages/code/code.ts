// Pull the lever to pour the year's contributions, or inspect a day or a layer of beans.
import type { Day } from '../../day';
import { el, isStill, tag } from '../../dom';
import { createLoop } from '../../loop';
import { clamp } from '../../math';
import type { Stage } from '../../stage';
import { dateLabel } from '../../time';
import { backdrop } from './backdrop';
import { calendar, contributions, fullDate } from './calendar';
import { languageAt, layers } from './hopper';
import { layout, place, type Layout } from './layout';
import { compose, type Selection } from './machine';
import { lighting, loadPictures } from './pictures';
import { createShot, FIRST_DROP } from './shot';
import './code.css';

export async function createStage(day: Day): Promise<Stage> {
  const [code, initial] = await Promise.all([
    day.data.code(),
    loadPictures(lighting(day.light()), innerWidth / innerHeight > 0.84),
    document.fonts.load('600 21px Rubik'),
  ]);
  let pictures = initial;
  const data = calendar(code),
    roasts = layers(code.languages);
  const end = data.slots.length - 1;
  const background = el('canvas', { 'aria-hidden': 'true' }),
    art = el('canvas', { 'aria-hidden': 'true' });
  const lever = el('button.control.pull', { type: 'button' });
  const bin = el('button.control.hopper', {
    type: 'button',
    'aria-label': 'Bean hopper. Select a language roast with the arrow keys.',
  });
  const tray = el('div.control.calendar', {
    tabindex: 0,
    role: 'slider',
    'aria-label': 'Daily GitHub contributions. Left and right move a week. Up and down move a day.',
    'aria-valuemin': 0,
    'aria-valuemax': end,
  });
  const summary = el('p.vh', {}, data.summary + (roasts.length ? ' The layers of beans show language shares.' : ''));
  const shot = createShot(day, data, lever);
  let root: HTMLElement, view: Layout, draw: ReturnType<typeof compose>;
  let listeners: AbortController | null = null;
  let selection: Selection = null;
  let paper: HTMLElement | null = null;
  let timer = 0,
    cursor = end,
    roast = 0,
    lastY = -1;
  let pointer: number | null = null;
  let first = true;

  function frame(seconds: number) {
    const moving = shot.frame(seconds, selection?.kind === 'day' ? selection.index : null);
    draw(shot, selection);
    return moving;
  }
  const loop = createLoop(frame, () => listeners !== null && day.isShown('code'));
  function update() {
    if (isStill()) frame(0);
    else loop.wake();
  }
  function hide() {
    clearTimeout(timer);
    paper?.remove();
    paper = null;
    selection = null;
  }
  function show(next: NonNullable<Selection>, value: string, note: string, x: number, y: number) {
    hide();
    selection = next;
    paper = root.appendChild(tag(value, note));
    const margin = paper.offsetWidth / 2 + 13;
    paper.style.left = clamp(view.centre + x * view.across, margin, view.width - margin) + 'px';
    paper.style.top = clamp(view.top + y * view.scale, 34, view.height - 34) + 'px';
    timer = window.setTimeout(() => {
      hide();
      update();
    }, 3200);
    update();
  }
  function beanInfo(i: number) {
    roast = (roasts.length + i) % roasts.length;
    const { name, percent } = roasts[roast]!;
    show(
      { kind: 'language', index: roast },
      name,
      (percent < 3 ? percent : Math.round(percent)) + '%',
      view.hopper,
      221,
    );
    bin.setAttribute('aria-label', 'Bean hopper. ' + name + ' ' + percent + ' percent. Use arrows to select a roast.');
  }
  function dayCursor(i: number) {
    cursor = i;
    const slot = data.slots[i]!;
    tray.setAttribute('aria-valuenow', String(i));
    tray.setAttribute('aria-valuetext', fullDate(slot.date) + ', ' + contributions(slot.count));
  }
  function dayInfo(i: number) {
    const index = clamp(i, 0, end);
    if (selection?.kind === 'day' && selection.index === index) return;
    const { week, row, count, date } = data.slots[index]!;
    dayCursor(index);
    show(
      { kind: 'day', index },
      String(count),
      dateLabel(date, { short: true, year: true }),
      view.slot(week, row).x,
      492,
    );
  }
  function inspect(e: PointerEvent) {
    const row = clamp(Math.round(((e.clientY - view.top) / view.scale - 556) / 9.9), 0, 6);
    const col = Math.round((e.clientX - view.centre) / view.across / view.pitch + (data.weeks - 1) / 2);
    dayInfo(col * 7 + row - data.offset);
  }
  function press(id: number | string) {
    if (shot.held !== null || pointer !== null) return;
    hide();
    shot.press(id);
    update();
  }
  function key(e: KeyboardEvent) {
    const k = e.key,
      activate = k === ' ' || k === 'Enter';
    if (e.target === bin) {
      if (k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowUp' || k === 'ArrowRight') {
        beanInfo(roast + (k === 'ArrowUp' || k === 'ArrowRight' ? 1 : -1));
        return true;
      }
      return false;
    }
    if (e.target === tray) {
      const steps: Record<string, number> = {
        ArrowDown: 1,
        ArrowUp: -1,
        ArrowLeft: -7,
        ArrowRight: 7,
        Home: -end,
        End: end,
      };
      if (activate || Object.hasOwn(steps, k)) {
        dayInfo(cursor + (steps[k] ?? 0));
        return true;
      }
      return false;
    }
    if (activate && (e.target === lever || e.target === root.parentElement || e.target === document.body)) {
      if (!e.repeat) press(k);
      return true;
    }
    return false;
  }

  function listen(signal: AbortSignal) {
    root.addEventListener(
      'pointerdown',
      e => {
        if (e.target === root && selection) {
          hide();
          update();
        }
      },
      { signal },
    );
    lever.addEventListener(
      'pointerdown',
      e => {
        if (e.button !== 0 || !e.isPrimary) return;
        lever.setPointerCapture(e.pointerId);
        press(e.pointerId);
      },
      { signal },
    );
    lever.addEventListener('pointerup', e => shot.release(e.pointerId), { signal });
    lever.addEventListener('lostpointercapture', e => shot.release(e.pointerId, true), { signal });
    lever.addEventListener(
      'click',
      e => {
        if (!e.detail) {
          press('click');
          shot.release('click');
        }
      },
      { signal },
    );
    bin.addEventListener(
      'click',
      e => {
        const y = (e.clientY - view.top) / view.scale;
        let i = e.detail ? languageAt(roasts, (e.clientX - view.centre) / view.across - view.hopper, y) : roast;
        if (selection?.kind === 'language' && (!e.detail || Math.abs(lastY - y) * view.scale < 9)) i = roast + 1;
        lastY = y;
        beanInfo(i);
      },
      { signal },
    );
    tray.addEventListener(
      'pointerdown',
      e => {
        if (e.button !== 0 || !e.isPrimary || shot.held !== null) return;
        pointer = e.pointerId;
        tray.setPointerCapture(pointer);
        inspect(e);
      },
      { signal },
    );
    tray.addEventListener(
      'pointermove',
      e => {
        if (pointer === e.pointerId) inspect(e);
      },
      { signal },
    );
    tray.addEventListener(
      'lostpointercapture',
      () => {
        pointer = null;
      },
      { signal },
    );
    tray.addEventListener(
      'click',
      e => {
        if (!e.detail) dayInfo(cursor);
      },
      { signal },
    );
    window.addEventListener('keyup', e => shot.release(e.key), { signal });
    window.addEventListener('blur', () => shot.release(shot.held, true), { signal });
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) shot.suspend();
      },
      { signal },
    );
  }

  function resize() {
    if (!listeners) return;
    if (selection) {
      hide();
      update();
    }
    const light = day.light(),
      plate = lighting(light);
    const next = layout(root.clientWidth, root.clientHeight, data.weeks);
    view = next;
    backdrop(background, view, light, day.outlook());
    place(lever, view.lever);
    place(bin, view.bin);
    place(tray, view.tray);
    function paint() {
      draw = compose(art, next, pictures, light.night, data, roasts);
      draw(shot, selection);
    }
    if (pictures.wide === view.wide && pictures.plate === plate) paint();
    else {
      // Keep the previous painting visible until the new casting has decoded.
      if (!draw) paint();
      void loadPictures(plate, next.wide, pictures)
        .then(loaded => {
          if (listeners && view === next) {
            pictures = loaded;
            paint();
          }
        })
        .catch(() => {
          if (listeners && view === next) paint();
        });
    }
  }
  return {
    mount(element) {
      root = element;
      root.replaceChildren(background, art, summary, lever);
      if (roasts.length) root.appendChild(bin);
      if (end >= 0) root.appendChild(tray);
    },
    open() {
      listeners = new AbortController();
      listen(listeners.signal);
      if (end >= 0) dayCursor(end);
      shot.reset(true);
      resize();
      if (first && !isStill()) {
        shot.state.hint = FIRST_DROP;
        loop.wake();
      }
      first = false;
    },
    resize,
    close() {
      listeners?.abort();
      listeners = null;
      hide();
      pointer = null;
      shot.stop();
      loop.stop();
      return 0;
    },
    key,
  };
}
