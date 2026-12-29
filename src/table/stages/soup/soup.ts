// A spoon stirs the same alphabet into lunch, the latest reading and two clocks.
import type { Day } from '../../day';
import { el, isStill, say } from '../../dom';
import { createIcon } from '../../icons';
import { createLoop } from '../../loop';
import { clamp } from '../../math';
import type { Stage } from '../../stage';
import { createState, animate, move, settle, type Held } from './motion';
import { describe, labelFor, marks, nearest } from './picking';
import { recipe } from './recipe';
import { createStrand } from './strand';
import { createSurface, position } from './surface';
import './soup.css';

export async function createStage(day: Day): Promise<Stage> {
  const today = await day.data.today();
  const bowl = recipe(today);
  const state = createState(bowl);
  const field = createStrand(today.readings, today.dial, bowl.scale.point);
  const surface = createSurface(day, state, field, today.dial.start);
  const { labels } = bowl;
  let root: HTMLElement,
    first = true,
    open = false,
    page = 0,
    index = -1,
    timeout = 0;
  let held: Held | null = null,
    note: HTMLElement | null = null;
  const summary = el('p.vh#soup-summary');
  const dial = control('stock', bowl.count ? 'Examine the pasta' : 'Stir the soup', () =>
    marks(state).length ? select(1) : stir(1),
  );
  dial.setAttribute('aria-describedby', 'soup-summary');
  const spoon = control('spoon', labels.length > 1 ? 'Stir to the next face' : 'Stir the soup', () => stir(1));
  const buttons = labels.map(({ icon, text }, i) =>
    el(
      'button.face',
      { type: 'button', 'aria-label': text, onclick: () => show(i, i > page ? 1 : -1) },
      createIcon(icon),
    ),
  );
  const loop = createLoop(frame, () => open && day.isShown('soup'));

  function frame(dt: number) {
    if (isStill()) {
      settle(state);
      state.elapsed = 1;
    } else {
      animate(state, Math.max(dt, 0.001));
      if (state.picked) state.elapsed += dt;
      state.time += dt;
    }
    surface.pace(dt);
    surface.draw();
    return !isStill() && !!(state.motion || (state.picked && state.elapsed < 0.41) || state.time < 3.2);
  }
  function clearPick() {
    clearTimeout(timeout);
    note?.remove();
    note = null;
    state.picked = null;
  }
  function placeTag() {
    if (!state.picked || !note) return;
    const { x, y, width, radius } = surface.view;
    const left = x + radius * state.picked.x * 0.8,
      top = y + radius * (state.picked.y * 0.78 - 0.08);
    const half = note.offsetWidth * 0.5 + 10;
    position(
      note,
      clamp(left, half, width - half),
      top < 0.32 * radius + 40 ? top + radius * 0.36 + 18 : top - radius * 0.32 - 18,
    );
  }
  function pick(i: number) {
    clearPick();
    if (state.motion) settle(state);
    const picked = marks(state)[i];
    if (!picked) {
      surface.draw();
      return;
    }
    index = i;
    state.picked = picked;
    state.elapsed = isStill() ? 1 : 0;
    note = labelFor(picked, index, state.face === 'day');
    if (note) {
      root.appendChild(note);
      placeTag();
    }
    day.play('letter', 0.55);
    timeout = window.setTimeout(() => {
      clearPick();
      surface.draw();
    }, 3500);
    surface.draw();
    if (!isStill()) loop.wake();
  }
  function select(d: number) {
    const count = marks(state).length;
    if (count) pick(index < 0 ? (d > 0 ? 0 : count - 1) : (((index + d) % count) + count) % count);
  }
  function update() {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(page === i)));
    const text = describe(state, today.readings.length);
    summary.textContent = text.summary;
    dial.setAttribute(
      'aria-label',
      text.label +
        (state.face === 'day'
          ? '. Examine the noodle.'
          : marks(state).length
            ? '. Examine the pasta.'
            : '. Stir the soup.'),
    );
  }
  function show(to: number, dir: number, manual = false) {
    if (held && !manual) return;
    const changed = page !== to;
    page = to;
    state.face = labels[page]?.kind ?? 'plain';
    if (state.face === 'day' && changed) state.laid = state.afloat = 0;
    index = -1;
    clearPick();
    update();
    day.setAddress('soup', page ? state.face : '');
    if (changed) say(labels[page]!.text);
    if (isStill() || (!changed && !manual && labels.length > 1)) {
      settle(state);
      surface.pace(0);
      surface.draw();
      return;
    }
    if (manual && state.motion) move(state, { kind: 'release', dir, from: [...state.motion.spoon] });
    else {
      move(state, { kind: 'turn', dir });
      day.play('stir', 0.69);
    }
    loop.wake();
  }
  function stir(dir: number, manual = false) {
    show(labels.length ? (page + dir + labels.length) % labels.length : 0, dir, manual);
  }
  function pointer(e: PointerEvent) {
    const { x, y, radius } = surface.view;
    return { x: (e.clientX - x) / radius, y: (e.clientY - y) / radius };
  }
  function down(e: PointerEvent) {
    if (held || e.button || !e.isPrimary || !(e.currentTarget instanceof HTMLButtonElement)) return;
    held = { id: e.pointerId, ...pointer(e), turn: 0, moved: false, spoon: e.currentTarget === spoon };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function drag(e: PointerEvent) {
    if (!held || held.id !== e.pointerId) return;
    const { x, y } = pointer(e),
      r = Math.hypot(x, y);
    if (!held.moved) {
      if (Math.hypot(x - held.x, y - held.y) * surface.view.radius < 7) return;
      held.moved = true;
      day.play('stir', 0.65);
      clearPick();
      if (!isStill()) {
        move(state, { kind: 'drag', held });
        loop.wake();
      }
    }
    if (r > 0.12 && Math.hypot(held.x, held.y) > 0.12)
      held.turn += Math.atan2(held.x * y - held.y * x, held.x * x + held.y * y);
    const k = 0.83 / Math.max(0.83, r);
    held.x = x * k;
    held.y = y * k;
  }
  function up(e: PointerEvent) {
    if (!held || held.id !== e.pointerId) return;
    const h = held,
      { x, y } = pointer(e);
    held = null;
    if (h.moved) {
      day.play('clink', 0.28);
      stir(e.type === 'pointerup' && Math.abs(h.turn) > 4.22 ? Math.sign(h.turn) : 0, true);
    } else if (e.type === 'pointerup') {
      if (h.spoon) stir(1);
      else if (state.picked && Math.hypot(x - state.picked.x * 0.8, y - state.picked.y * 0.78 + 0.08) < 0.18) pick(-1);
      else pick(nearest(state, x, y, surface.view.radius));
    }
  }
  function control(cls: string, label: string, action: () => void) {
    const button = el('button.' + cls, {
      type: 'button',
      'aria-label': label,
      onpointerdown: down,
      onpointermove: drag,
      onpointerup: up,
      onpointercancel: up,
      onlostpointercapture: up,
      onclick: e => {
        if (!e.detail) action();
      },
    });
    return button;
  }
  function key(e: KeyboardEvent) {
    if (held) return false;
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'ArrowRight') stir(k === 'ArrowLeft' ? -1 : 1);
    else if (k === 'ArrowUp' || k === 'ArrowDown') select((k === 'ArrowDown' ? 1 : -1) * (e.shiftKey ? 12 : 1));
    else if (k === 'Home' || k === 'End')
      pick(k === 'Home' ? 0 : (state.face === 'day' ? bowl.count : marks(state).length) - 1);
    else if (k === ' ' && !(e.target instanceof HTMLButtonElement)) stir(1);
    else return false;
    return true;
  }
  function resize() {
    if (!open) return;
    surface.resize(root, dial, spoon, buttons);
    placeTag();
  }
  const pageOf = (sub: string) =>
    Math.max(
      0,
      labels.findIndex(label => label.kind === sub),
    );
  return {
    snapshot: today.dial,
    dispose() {
      loop.dispose();
      surface.dispose();
    },
    mount(node) {
      root = node;
      surface.mount(root);
      for (const child of [summary, dial, spoon, ...buttons]) root.appendChild(child);
      root.addEventListener('pointerdown', e => {
        if (state.picked && e.target !== dial) {
          clearPick();
          surface.draw();
        }
      });
    },
    open({ sub }) {
      open = true;
      page = pageOf(sub);
      state.face = labels[page]?.kind ?? 'plain';
      index = -1;
      state.time = 0;
      settle(state);
      if (state.face === 'day' && !isStill()) state.laid = 0;
      update();
      surface.open();
      resize();
      if (!isStill()) {
        if (first) move(state, { kind: 'nudge', dir: 1 });
        else if (state.face === 'day') move(state, { kind: 'place', dir: 1 });
        loop.wake();
      }
      first = false;
    },
    route(sub) {
      held = null;
      const to = pageOf(sub);
      show(to, to > page ? 1 : -1);
    },
    resize,
    key,
    close() {
      open = false;
      held = state.motion = null;
      loop.stop();
      surface.close();
      clearPick();
      state.fluid.still();
      return 0;
    },
  };
}
