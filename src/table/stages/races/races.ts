// The medal on its ribbon above the tray, from the first swing to putting it back.
import type { Day } from '../../day';
import { context2d, el, isStill, loadFont } from '../../dom';
import { createLoop } from '../../loop';
import { clamp, ease } from '../../math';
import type { Box, Stage } from '../../stage';
import { momentOf } from '../../time';
import { drawMedal, type Layout, type Origin, type Pose } from './medal';
import { advance, moving, opening, startMotion } from './motion';
import { loadCollection, type Pendant } from './pictures';
import { description } from './results';
import { layTray } from './tray';
import './races.css';

interface Grab {
  id: number;
  x: number;
  y: number;
  lastX: number;
  time: number;
  start: number;
  angle: number;
  held: boolean;
  slot: number;
  moved: boolean;
}

function origin(box: Box): Origin {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, d: Math.min(box.width, box.height) };
}

export async function createStage(day: Day): Promise<Stage> {
  const [collection] = await Promise.all([
    loadCollection(day.data.races(), () => loop.wake()),
    loadFont('750 32px Rubik'),
  ]);
  const { races, medals, minis } = collection;
  const tray = el('canvas.case', { 'aria-hidden': 'true' });
  const sheet = el('canvas.pendant', { 'aria-hidden': 'true' });
  const g = context2d(sheet);
  const summary = el('p.vh', { 'aria-live': 'polite' });
  const grip = el('button.turn-over', { type: 'button' });
  const buttons = races.map(race => el('button.in-tray', { type: 'button', 'aria-label': description(race) }));

  let root: HTMLElement;
  let layout: Layout;
  let trayLayout: ReturnType<typeof layTray>;
  let from: Origin;
  let active = -1;
  let current: Pendant | undefined;
  let previous: { medal: Pendant; pose: Pose } | null = null;
  let direction = 1;
  let motion = startMotion(true, direction);
  let grab: Grab | null = null;
  let listeners: AbortController;
  const loop = createLoop(paint, () => day.isShown('races'));

  function layOut() {
    const width = root.clientWidth,
      height = root.clientHeight,
      // Every pixel of a phone. Larger screens get two per side, as in the other close-ups
      ratio = Math.min(width * height * 9 <= 4_000_000 ? 3 : 2, window.devicePixelRatio || 1);
    if (layout && width === layout.width && height === layout.height && ratio === layout.ratio) return;
    sheet.width = Math.round(width * ratio);
    sheet.height = Math.round(height * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    trayLayout = layTray(tray, medals, minis, buttons, width, height, ratio);
    const span = Math.min(width * 0.817, trayLayout.top * 0.749, 615);
    layout = { width, height, ratio, span, cy: trayLayout.top * 0.568 };
  }

  function paint(dt: number) {
    const { width, height } = layout;
    const held = grab?.held ?? false;
    advance(motion, dt, isStill(), held, !!grab);
    const show = opening(motion);
    const light = day.light();
    g.clearRect(0, 0, width, height);
    if (previous && motion.pass < 1) {
      drawMedal(g, previous.medal, layout, light, previous.pose, ease(motion.pass * 1.45), -direction, 1, from, null);
    } else previous = null;
    if (current) {
      const progress = 1 - ease((motion.pass - 0.18) / 0.82);
      drawMedal(g, current, layout, light, motion, progress, direction, show, from, grip);
    }
    tray.style.transform = `translateY(${(1 - show) * (height - trayLayout.top)}px)`;
    tray.style.opacity = String(show);
    tray.style.filter = light.night > 0.01 ? `brightness(${1 - 0.3 * light.night})` : '';
    sheet.style.filter = light.night > 0.01 ? `${tray.style.filter} sepia(${0.2 * light.night})` : '';
    return moving(motion, held);
  }

  function announce() {
    const race = races[active]!;
    const back = motion.target !== 0;
    grip.setAttribute('aria-label', `${description(race, back)} Flip to the ${back ? 'front' : 'results'}.`);
    buttons.forEach((button, index) => {
      if (index === active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    const count =
      races.length === 1 ? 'One medal.' : `${races.length} medals in race order. Use left and right to change races.`;
    summary.textContent = `${count} The window shows race morning. ${description(race, back)}`;
  }

  function flip() {
    if (active < 0) return;
    motion.target = motion.target ? 0 : Math.PI;
    motion.enter = 1;
    announce();
    day.play('flip', 0.58);
    loop.wake();
  }

  function release() {
    const id = grab?.id;
    grab = null;
    if (id !== undefined && root.hasPointerCapture(id)) root.releasePointerCapture(id);
  }

  function select(index: number, how: 'open' | 'route' | 'pick', sign = 0) {
    if (how !== 'open' && index === active) return;
    release();
    previous = how === 'open' || !current ? null : { medal: current, pose: motion };
    direction = sign || (index > active ? 1 : -1);
    active = index;
    motion = startMotion(how === 'open', direction);
    current = collection.select(index);
    if (current) {
      day.visit(momentOf(current.race.date, 8.5));
      if (how === 'pick') day.setAddress('races', current.race.date);
      announce();
      day.play('medal', 0.96 - current.size * 0.48);
    } else {
      motion.peek = false;
      motion.angle = motion.velocity = 0;
    }
    trayLayout.stock(active);
    loop.wake();
  }

  function stepRace(step: number) {
    if (races.length > 1) select((active + step + races.length) % races.length, 'pick', step);
  }

  function findDate(sub: string) {
    const index = races.findIndex(race => race.date === sub);
    return index < 0 ? races.length - 1 : index;
  }

  function down(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary || grab) return;
    grab = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      time: event.timeStamp,
      start: event.timeStamp,
      angle: motion.angle,
      held: event.target === grip,
      slot: buttons.findIndex(button => button === event.target),
      moved: false,
    };
    if (grab.held) motion.velocity = 0;
    root.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent) {
    if (!grab || event.pointerId !== grab.id) return;
    const dx = event.clientX - grab.x,
      dy = event.clientY - grab.y;
    if (Math.hypot(dx, dy) > 7) grab.moved = true;
    if (grab.held && grab.moved && !isStill()) {
      const reach = layout.cy + layout.height * 0.19;
      const dt = Math.max(0.009, (event.timeStamp - grab.time) * 0.001);
      motion.velocity = clamp(0.4 * motion.velocity + (0.6 * (event.clientX - grab.lastX)) / reach / dt, -3, 3);
      motion.angle = clamp(grab.angle + Math.atan2(dx, Math.max(70, reach + dy)), -0.94, 0.94);
      motion.enter = motion.pass = 1;
      loop.wake();
    }
    grab.lastX = event.clientX;
    grab.time = event.timeStamp;
  }

  function up(event: PointerEvent) {
    if (!grab || event.pointerId !== grab.id) return;
    const { held, slot, start, time, moved, x, y } = grab;
    grab = null;
    if (held && event.timeStamp - time > 75) motion.velocity = 0;
    if (event.type === 'pointerup') {
      const dx = event.clientX - x,
        dy = event.clientY - y;
      const flick = Math.abs(dx) > Math.max(48, Math.min(layout.width * 0.17, 110), Math.abs(dy) * 1.2);
      if (flick && (!held || event.timeStamp - start < 360)) stepRace(dx < 0 ? 1 : -1);
      else if (!moved && Math.hypot(dx, dy) < 8) {
        if (slot >= 0) select(slot, 'pick');
        else if (held) flip();
      } else if (held && moved) day.play('medal', 0.3);
    }
    loop.wake();
  }

  function listen() {
    listeners = new AbortController();
    const { signal } = listeners;
    root.addEventListener('pointerdown', down, { signal });
    root.addEventListener('pointermove', move, { signal });
    root.addEventListener('pointerup', up, { signal });
    root.addEventListener('pointercancel', up, { signal });
    root.addEventListener('lostpointercapture', up, { signal });
    // A pointer tap was handled on release. A keyboard or screen reader click stands alone.
    root.addEventListener(
      'click',
      event => {
        if (event.detail) return;
        if (event.target === grip) flip();
        const index = buttons.findIndex(button => button === event.target);
        if (index >= 0) select(index, 'pick');
      },
      { signal },
    );
  }

  return {
    mount(element) {
      root = element;
      root.replaceChildren(tray, sheet);
      if (races.length) {
        root.appendChild(summary);
        root.appendChild(grip);
        for (const button of buttons) root.appendChild(button);
      }
    },
    open(options) {
      layOut();
      from = options.from
        ? origin(options.from)
        : { x: layout.width * 0.68, y: layout.height * 0.84, d: layout.span * 0.26 };
      if (races.length) listen();
      select(findDate(options.sub), 'open');
    },
    route(sub) {
      select(findDate(sub), 'route');
    },
    home(box) {
      from = origin(box);
    },
    close(now) {
      listeners?.abort();
      release();
      collection.select(-1);
      previous = null;
      loop.stop();
      if (now || isStill()) return 0;
      motion.leave = 0;
      loop.wake();
      return 395;
    },
    resize() {
      release();
      layOut();
      trayLayout.stock(active);
      loop.wake();
    },
    key(event) {
      if (!races.length) return false;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        stepRace(event.key === 'ArrowRight' ? 1 : -1);
        return true;
      }
      if ((event.key === ' ' || event.key === 'Enter') && event.target === root.parentElement) {
        flip();
        return true;
      }
      return false;
    },
  };
}
