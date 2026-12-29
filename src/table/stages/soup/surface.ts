// Size the bowl and switch between WebGL and the hand-painted canvas.
import { context2d, el } from '../../dom';
import type { Day } from '../../day';
import { clamp } from '../../math';
import { createKitchen, contextOf, type View } from './kitchen';
import type { State } from './motion';
import { clockArt, createFlat, drawClock } from './painting';
import { createRenderer } from './render';
import { angle, type Strand } from './strand';

export function position(element: HTMLElement, x: number, y: number, width?: number, height?: number) {
  element.style.left = x + 'px';
  element.style.top = y + 'px';
  if (width !== undefined && height !== undefined) {
    element.style.width = width + 'px';
    element.style.height = height + 'px';
  }
}
export function createSurface(day: Day, state: State, field: Strand | null, start: number) {
  const canvas = () => el('canvas', { 'aria-hidden': 'true' });
  let surface = canvas();
  const paper = canvas(),
    g = context2d(canvas());
  const render = createRenderer(state.recipe);
  const range = state.recipe.scale.range;
  const flat = createFlat(paper, field, angle(start));
  let kitchen: ReturnType<typeof createKitchen> | null = null;
  let context: WebGL2RenderingContext | null = null;
  let view: View, lighting: ReturnType<Day['light']>, clock: ReturnType<typeof clockArt>;
  let sharp = 1,
    slow = 0;
  function prepare(gl: WebGL2RenderingContext | null) {
    context = gl;
    try {
      kitchen = gl ? createKitchen(surface, gl, field, range) : null;
    } catch {
      kitchen = null;
    }
  }
  function size() {
    surface.hidden = !kitchen;
    paper.hidden = !!kitchen;
    sharp = 1;
    slow = 0;
    if (kitchen) kitchen.size(view, lighting);
    else flat.resize(view, lighting, state.face === 'day');
    clock = clockArt(view, range, !kitchen);
  }
  function draw() {
    const { ratio, width, height } = view;
    if (kitchen) render(kitchen, state);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, width, height);
    if (state.face === 'day' || state.face === 'loop') drawClock(g, view, clock, state.face === 'day');
    if (!kitchen) flat.draw(g, view, lighting, state);
  }
  function pace(dt: number) {
    if (!kitchen || view.ratio <= 1) return;
    if (state.motion && dt > 0.029) slow++;
    const next = state.motion && slow >= 5 ? Math.max(1 / view.ratio, 0.6) : 1;
    if (sharp !== next) {
      sharp = next;
      kitchen.size({ ...view, ratio: view.ratio * sharp }, lighting);
    }
  }
  function resize(root: HTMLElement, dial: HTMLElement, spoon: HTMLElement, buttons: HTMLButtonElement[]) {
    const width = root.clientWidth,
      height = root.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(2, devicePixelRatio || 1),
      phone = width / height < 0.95;
    const radius = Math.min(width * (phone ? 0.48 : 0.368), height * (phone ? 0.371 : 0.37));
    const x = width * 0.5,
      y = phone ? Math.max(radius * 1.245, height * 0.457) : height * 0.493;
    view = { width, height, x, y, ratio, radius };
    const home = (state.home = phone
      ? [0.775, 0.953, 1.181, 1]
      : [Math.min(1.5, (width * 0.5) / radius - 0.184), -0.965, 1.54, 1]);
    lighting = day.light();
    size();
    g.canvas.width = Math.round(width * ratio);
    g.canvas.height = Math.round(height * ratio);
    position(dial, x, y, 2 * radius, 2 * radius);
    const sh = Math.max(44, 0.333 * radius);
    const handle = Math.min(
      kitchen ? 2.24 : 1.5,
      (width - x - radius * home[0]) / (radius * Math.cos(home[2])),
      (height - y - radius * home[1]) / (radius * Math.sin(home[2])),
    );
    position(spoon, x + radius * home[0], y + radius * home[1] - sh / 2, (handle + 0.236) * radius, sh);
    spoon.style.transform = `rotate(${home[2]}rad) translateX(${-0.236 * radius}px)`;
    const step = Math.max(0.297, Math.asin(Math.min(0.46, 23 / (radius * 1.105))) * 2);
    root.style.setProperty('--hit', Math.max(44, radius * 0.2) + 'px');
    root.style.setProperty('--mark', clamp(0.121 * radius, 18, 31) + 'px');
    buttons.forEach((button, i) => {
      // Leave the moon visible between buttons on the clock faces.
      const offset = i - (buttons.length % 2 ? buttons.length : buttons.length - 1) / 2;
      const a = offset * step + Math.sign(offset) * 0.026;
      position(button, x + 1.101 * radius * Math.sin(a), y + 1.101 * radius * Math.cos(a));
    });
    if (state.motion?.kind === 'nudge') state.motion.spoon = [...home];
    draw();
  }
  function mount(root: HTMLElement) {
    root.replaceChildren(surface, paper, g.canvas);
  }
  function lost(event: Event) {
    event.preventDefault();
    kitchen = null;
    size();
    draw();
  }
  function restored() {
    prepare(contextOf(surface));
    size();
    draw();
  }
  return {
    mount,
    draw,
    resize,
    pace,
    get view() {
      return view;
    },
    open() {
      // A context lost while hidden cannot always be restored.
      let gl = contextOf(surface);
      if (gl?.isContextLost()) {
        const fresh = canvas();
        surface.replaceWith(fresh);
        surface = fresh;
        gl = contextOf(surface);
        kitchen = null;
      }
      if (!kitchen) prepare(gl);
      surface.addEventListener('webglcontextlost', lost);
      surface.addEventListener('webglcontextrestored', restored);
    },
    dispose() {
      context?.getExtension('WEBGL_lose_context')?.loseContext();
    },
    close() {
      surface.removeEventListener('webglcontextlost', lost);
      surface.removeEventListener('webglcontextrestored', restored);
    },
  };
}
