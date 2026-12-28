// The spoon drives the broth. As it slows, each piece springs back to its place.
import { clamp, ease, lerp } from '../../math';
import { createBroth, type Broth } from './broth';
import type { Drop, Spoon } from './kitchen';
import type { Face } from './layout';
import type { Piece, Recipe } from './recipe';
import { tau } from './strand';
const { sin, cos } = Math;
export interface Held {
  id: number;
  x: number;
  y: number;
  turn: number;
  moved: boolean;
  spoon: boolean;
}
type Action =
  | { kind: 'turn' | 'nudge' | 'place'; dir: number }
  | { kind: 'drag'; held: Held }
  | { kind: 'release'; dir: number; from: Spoon };
type Motion = Action & { time: number; spoon: Spoon; wet: number };
export interface State {
  recipe: Recipe;
  fluid: Broth;
  face: Face;
  home: Spoon;
  motion: Motion | null;
  picked: Piece | null;
  elapsed: number;
  time: number;
  laid: number;
  afloat: number;
  letters: number;
}
export function createState(recipe: Recipe): State {
  return {
    recipe,
    fluid: createBroth(),
    face: 'plain',
    home: [0, 0, 0, 1],
    motion: null,
    picked: null,
    elapsed: 0,
    time: 0,
    laid: 0,
    afloat: 0,
    letters: 1,
  };
}
export function settle(state: State) {
  state.motion = null;
  state.fluid.still();
  state.laid = state.afloat = state.face === 'day' ? 1 : 0;
  state.letters = 1 - state.afloat;
  for (const o of state.recipe.items) {
    o.to = o.targets[state.face];
    [o.x, o.y, o.h, o.a, o.z] = o.to;
    o.vx = o.vy = o.va = 0;
  }
}
export function move(state: State, action: Action) {
  const release = action.kind === 'release' && state.motion;
  if (!release) state.fluid.still();
  state.motion = {
    ...action,
    time: 0,
    spoon: release ? release.spoon : [...state.home],
    wet: release ? release.wet : 0,
  };
  for (const o of state.recipe.items) {
    o.to = o.targets[state.face];
    o.arc = null;
  }
}
export function pose({ face, motion, home, picked, elapsed }: State) {
  const amount =
    !motion || motion.kind === 'nudge'
      ? 1
      : motion.kind === 'drag'
        ? 0
        : ease((motion.time - (motion.kind === 'turn' ? 1 : 0.18)) / 0.44);
  const drop: Drop = face === 'lunch' ? [-0.354, 0.087, amount] : face === 'loop' ? [-0.283, 0.068, amount] : [0, 1, 0];
  const rise = ease((elapsed - 0.22) / 0.19);
  let spoon = motion?.spoon ?? home,
    wet = motion?.wet ?? 0;
  if (picked) {
    const f = ease(elapsed / 0.22);
    spoon = [
      lerp(home[0], picked.x * (1 - 0.2 * rise), f),
      lerp(home[1], picked.y * (1 - 0.22 * rise) - 0.08 * rise, f),
      lerp(home[2], 0.57, f),
      lerp(home[3], 1.12 + 0.19 * rise, f),
    ];
    wet = f;
  }
  return { drop, spoon, wet, rise, lifted: elapsed > 0.22 ? picked : null };
}
function flow(state: State, motion: Motion, dt: number, lock: number, spoon: Spoon, wet: number) {
  const {
    fluid,
    recipe: { items, herbs },
    face,
  } = state;

  fluid.step(Math.min(dt, 0.03));
  herbs.forEach(p => {
    const v = fluid.at(p.x, p.y),
      x = p.x + dt * v[0],
      y = p.y + dt * v[1],
      r = Math.hypot(x, y) || 0.01;
    const k = clamp(lerp(r, p.r, Math.min(1, dt * (2 + 6 * lock))), p.leaf ? 0.48 * lock : 0, 0.95) / r;
    p.x = x * k;
    p.y = y * k;
    p.a += dt * fluid.curl(x, y) * 0.45;
  });
  const steps = Math.ceil(dt * 90),
    h = dt / steps;
  for (const o of items) {
    const t = o.to,
      v = fluid.at(o.x, o.y),
      k = lock * 17,
      drag = (1 - lock) * 9;
    if (o.kind === 'star' && face !== 'loop') continue;
    // Drag alone throws light pieces outwards. Include the inward
    // acceleration from the rotating liquid, strongest at the surface.
    let tx = t[0],
      ty = t[1];
    // Guide returning pieces round the bowl. Straight chords through
    // the centre would pile the entire alphabet on top of the number.
    if (lock > 0 && lock < 1 && (motion.kind === 'turn' || motion.kind === 'release')) {
      if (o.arc === null) {
        o.arc = Math.atan2(tx * o.y - ty * o.x, tx * o.x + ty * o.y);
        const direction = motion.dir;
        if (o.arc * direction > 0.45 && t[2] < 0.12) o.arc -= direction * tau;
      }
      const a = o.arc * (1 - ease((lock - 0.06) / (t[2] > 0.12 ? 0.63 : 0.85)));
      tx = t[0] * cos(a) - t[1] * sin(a);
      ty = t[0] * sin(a) + t[1] * cos(a);
    }
    let vx = v[0],
      vy = v[1],
      rad2 = o.x * o.x + o.y * o.y + 0.024;
    const spin = clamp(fluid.curl(o.x, o.y), -13, 13) * 0.5;
    for (let j = 0; j < steps; j++) {
      const dx = o.x - spoon[0],
        dy = o.y - spoon[1],
        d = Math.sqrt(dx * dx + dy * dy) + 0.001;
      const push = d < 0.207 ? ((wet * (0.207 - d)) / d) * 139 : 0;
      const turn = (o.x * o.vy - o.y * o.vx) / rad2;
      const inward = (1 - lock) * (turn * turn * 0.92 + 18 * (1 - (0.38 + 0.49 * o.seed) / Math.sqrt(rad2)));
      o.vx += h * (drag * (vx - o.vx) + k * k * (tx - o.x) - 2 * k * o.vx + dx * push - o.x * inward);
      o.vy += h * (drag * (vy - o.vy) + k * k * (ty - o.y) - 2 * k * o.vy + dy * push - o.y * inward);
      o.x += o.vx * h;
      o.y += o.vy * h;
      const r = Math.sqrt(o.x * o.x + o.y * o.y),
        lim = 0.986 - o.h * (o.kind === 'dish' ? 0.22 : 0.49);
      rad2 = r * r + 0.024;
      if (r > lim) {
        o.x *= lim / r;
        o.y *= lim / r;
      }
      if (o.arc !== null && r > 0.001) {
        const floor = Math.min(0.82, Math.hypot(tx, ty)) * 0.79 * ease(lock / 0.48);
        if (r < floor) {
          o.x *= floor / r;
          o.y *= floor / r;
        }
      }
      let da = t[3] - o.a;
      da -= tau * Math.round(da / tau);
      o.va += h * (drag * (spin - o.va) + k * k * da - 2 * k * o.va);
      o.a += o.va * h;
      const swell = motion.kind !== 'nudge' && t[2] > 0.12 && o.kind === 'letter' ? ease((lock - 0.76) / 0.225) : 1;
      o.h += (lerp(0.093, t[2], swell) - o.h) * Math.min(1, h * 10);
      o.z += (lerp(0.947, t[4], lock) - o.z) * Math.min(1, h * 9);
    }
  }
}
export function animate(state: State, dt: number) {
  const { motion: m, fluid, face, home } = state;
  if (!m) return;
  m.time += dt;
  const t = m.time,
    spoon = m.spoon,
    ox = spoon[0],
    oy = spoon[1];
  let lock = 1,
    wet = 1,
    end = false;
  if (m.kind === 'place') {
    state.laid = clamp(t / 1.2, 0, 1);
    if (state.laid === 1) state.motion = null;
    return;
  }
  let f;
  if (m.kind === 'nudge') {
    f = ease((t - 0.46) / 0.5) * (1 - ease((t - 1.2) / 0.61));
    spoon[0] = lerp(home[0], home[1] > 0 ? 0.72 - 0.244 * ease((t - 0.9) / 0.34) : 0.71, f);
    spoon[1] = lerp(home[1], home[1] > 0 ? 0.573 : -0.46 + 0.24 * ease((t - 0.9) / 0.34), f);
    spoon[2] = lerp(home[2], 0.66, f);
    wet = f;
    lock = 0.925;
    end = t > 2.19;
  } else if (m.kind === 'turn') {
    const a = Math.atan2(home[1], home[0]) + m.dir * tau * ease((t - 0.12) / 0.87);
    f = ease(t / 0.22) * (1 - ease((t - 0.94) / 0.32));
    wet = f;
    spoon[0] = lerp(home[0], 0.58 * cos(a), f);
    spoon[1] = lerp(home[1], 0.58 * sin(a), f);
    spoon[2] = lerp(home[2], 0.8, f);
    fluid.swirl(m.dir * 6.4, Math.min(0.4, dt * 4.2) * wet);
    lock = ease((t - 0.57) / 0.81);
    end = t > 1.91;
  } else if (m.kind === 'release') {
    f = ease(t / 0.37);
    wet = 1 - f;
    lock = ease(t / 0.45);
    end = t > 1;
    for (let i = 0; i < 3; i++) spoon[i] = lerp(m.from[i]!, home[i]!, f);
  } else if (m.kind === 'drag') {
    const held = m.held;
    spoon[0] = held.x;
    spoon[1] = held.y;
    spoon[2] = 0.77;
    lock = 0.18 * (1 - ease(Math.abs(held.turn) / 3));
    fluid.swirl(clamp(held.turn * 2, -6, 6), Math.min(0.32, dt * 2.3));
  }
  if (face === 'day' && state.laid < 1 && m.kind !== 'drag') {
    const start = m.kind === 'turn' ? 1.23 : m.kind === 'nudge' ? 1.72 : 0.37;
    state.laid = clamp((t - start) / 1.2, 0, 1);
    state.afloat = 1;
    end = end && state.laid === 1;
  } else if (face !== 'day') state.afloat = Math.max(0, state.afloat - dt * 2.7);
  if (face === 'day') state.letters = Math.max(0, state.letters - dt * 2.75);
  else state.letters = 1 - state.afloat;
  m.wet = wet;
  const vx = (spoon[0] - ox) / dt,
    vy = (spoon[1] - oy) / dt,
    k = 5.5 / Math.max(5.5, Math.hypot(vx, vy));
  if (wet > 0.1) fluid.drop(spoon[0], spoon[1], -0.011 * wet * Math.min(1, Math.hypot(vx, vy)), 0.098);
  fluid.ripples();
  fluid.ripples();
  if (wet > 0.1) fluid.push(spoon[0], spoon[1], vx * k, vy * k, 0.19, 0.82 * wet);
  if (end) {
    settle(state);
  } else if (wet || m.kind !== 'nudge' || t > 1) flow(state, m, dt, lock, spoon, wet);
}
