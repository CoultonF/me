/* Objects from back to front, their shadows, screens, steam and candlelight. */
import atlas from './art/objects.json';
import { artOf, GLASS, opacity, SILL_FRONT, type Item, type Layout } from './layout';
import type { Brush, Values } from './gl';
import type { Look } from './look';
import type { SceneState, ThingName } from './types';
import { screens } from './screens';

export interface Frame {
  brush: Brush;
  uniforms: Values;
  textures: Record<string, WebGLTexture>;
  layout: Layout;
  state: SceneState;
  light: Look;
}

export function objects({ layout, state }: Frame) {
  return layout.items.flatMap(item => {
    const { name, x, z, flip } = item;
    const alpha = opacity(name, state);
    if (!alpha) return [];
    const { metres, cell } = artOf(name, state.dog);
    const hint = state.glow[name] ?? 0;
    const hop = Math.min(1, hint * 2.2);
    const base = item.base + hop * 0.009,
      size = item.size * (1 + hop * 0.035);
    const values = {
      uP: [x, base + (1 - alpha) * 0.022, z, size],
      uD: [metres.width, metres.height, metres.below, metres.slope],
      uRc: [cell.x, cell.y, cell.width, cell.height],
      uFlip: Number(flip),
    };
    return [{ ...item, foot: item.base, base, size, alpha, hint, metres, values }];
  });
}
type ObjectInRoom = ReturnType<typeof objects>[number];

export function shadows({ brush, uniforms, textures, layout }: Frame, items: ObjectInRoom[]) {
  const { gl, use, shape } = brush;
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendEquation(gl.MAX);
  gl.blendFunc(gl.ONE, gl.ONE);
  // Fold each cutout along its foot before projecting it along the light.
  shape('fold');
  const set = use('shadow', uniforms, textures, { uSign: 0 });
  for (const item of items) {
    if (item.name === 'mat' || item.alpha < 0.5) continue;
    set(item.values);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 6);
  }
  const { sign, centre, horizon, focal } = layout;
  const scale = GLASS / focal;
  const x = (sign.x + sign.width / 2 - centre) * scale;
  const y = (horizon - sign.y - sign.height) * scale;
  use(
    'shadow',
    uniforms,
    { tA: textures['tG']! },
    {
      uSign: 1,
      uFlip: 0,
      uP: [x, y, GLASS - 0.001, 1],
      uD: [sign.width * scale, sign.height * scale, 0.0001, 0.5],
      uRc: [0, 0, atlas.width, atlas.height],
    },
  );
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 6);
  gl.blendEquation(gl.FUNC_ADD);
  gl.disable(gl.BLEND);
}

const DEPTH: Partial<Record<ThingName, number>> = {
  laptop: 0.125,
  machine: 0.14,
  books: 0.1,
  dog: 0.1,
  radio: 0.06,
  calendar: 0.035,
  frame: 0.035,
};
const FLAT: ThingName[] = ['mat', 'napkin', 'medals', 'keys', 'spoon', 'cutlery'];
function contact({ brush, uniforms, layout, light }: Frame, item: ObjectInRoom) {
  const { name, size, metres, alpha, x, z, on } = item;
  if (name === 'candle' && on === 'books') return;
  let half = metres.width * size * 0.5 - 0.016;
  const depth = DEPTH[name] ?? Math.max(0.012, (metres.below * size - 0.008) / metres.slope);
  if (name === 'mat') half -= 0.02;
  if (name === 'plant') half = 0.09;
  if (name === 'dog') half *= 0.74;
  const flat = FLAT.includes(name);
  const { gl, use, quad } = brush;
  gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
  const set = use(
    'contact',
    uniforms,
    {},
    {
      uE: [x, z, half, depth],
      uP: [0, item.foot + 0.0005, 0, 0],
      uK: (flat ? 0.34 : 0.62) * alpha,
      uTint: [0.34, 0.27, 0.28],
    },
  );
  quad();
  if (light.lamp > 0.02 && !flat && on !== 'sill') {
    const height = metres.height * size * 0.55;
    const k = height / (layout.lamp[1] - item.base - height);
    const cx = x + (x - layout.lamp[0]) * k,
      cz = z + (z - layout.lamp[2]) * k;
    set({
      uE: [cx, Math.min(cz, SILL_FRONT - 0.1), half * (1 + k * 0.8), depth * (1 + k * 0.9)],
      uK: 0.42 * Math.min(1, light.lamp * 1.7) * alpha,
    });
    quad();
  }
}

function smallPictures({ brush, uniforms, textures, light, state, layout }: Frame, item: Item) {
  screens(layout, item, state.laptopOn, (name, cell, corners) => {
    const picture = textures[name === 'watch' ? 'watch' : 'sheet'];
    if (!picture) return;
    const on = 0.55 + 0.45 * (1 - light.night);
    const colour =
      name === 'watch'
        ? [on, on, on]
        : name === 'laptop'
          ? [0.95, 0.95, 1]
          : light.room.map((v, i) => v * 0.9 + [1, 0.69, 0.36][i]! * light.lamp * 0.8);
    brush.use(
      'screen',
      uniforms,
      { tD: picture },
      { uQ: corners, uU: [cell.x, cell.y, cell.width, cell.height], uCol: colour, uAl: 1 },
    );
    brush.quad();
  });
}

function candle({ brush, uniforms, textures, state, layout }: Frame, item: Item) {
  const { gl, quad, use } = brush;
  const scale = layout.focal / item.z;
  const x = layout.centre + (item.x + 0.002 * item.size) * scale;
  const y = layout.horizon - (item.base + 0.078 * item.size) * scale;
  gl.blendFunc(gl.ONE, gl.ONE);
  use('glow', uniforms, textures, { uQd: [x, y + 0.11 * scale, 0.34 * scale, 0.34 * scale], uAl: 0.26 * state.flame });
  quad();
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  use('mist', uniforms, textures, {
    uKind: 1,
    uQd: [x, y, 0.03 * scale * item.size, 0.052 * scale * item.size],
    uAl: state.flame,
  });
  quad();
}

const STEAM: Partial<Record<ThingName, [width: number, height: number, above: number]>> = {
  bowl: [0.17, 0.26, 0.055],
  cup: [0.085, 0.22, 0.085],
  plate: [0.17, 0.2, 0.03],
  machine: [0.06, 0.16, 0.115],
};
function steam({ brush, uniforms, textures, state, layout }: Frame, item: ObjectInRoom) {
  const plume = STEAM[item.name];
  const amount = item.name === 'machine' ? state.brewing : state.steam * item.alpha;
  if (!plume || amount <= 0.01) return;
  const [width, height, above] = plume;
  const scale = layout.focal / item.z;
  brush.use('mist', uniforms, textures, {
    uKind: 0,
    uQd: [
      layout.centre + item.x * scale,
      layout.horizon - (item.base + above) * scale,
      width * scale * 1.3,
      height * scale,
    ],
    uAl: amount,
  });
  brush.quad();
}

export function paintObjects(frame: Frame, items: ObjectInRoom[]) {
  const { brush, uniforms, textures, state } = frame;
  const { gl, shape, use, quad } = brush;
  gl.enable(gl.BLEND);
  shape('sheet');
  for (const item of items) {
    contact(frame, item);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    use('object', uniforms, textures, {
      ...item.values,
      uLeafy: Number(item.name === 'plant' || item.name === 'snake'),
      uFill: Number(item.name === 'cup'),
      uAl: item.alpha,
      uHint: item.hint,
    });
    quad();
    smallPictures(frame, item);
    if (item.name === 'candle' && state.flame > 0.02) candle(frame, item);
    steam(frame, item);
  }
  gl.disable(gl.BLEND);
}
