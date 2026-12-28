/* The valley, shadow map, room and objects, in painting order. */
import { clamp, lerp, smooth } from '../math';
import { hourOf } from '../time';
import type { Season } from '../seasons';
import type { SceneState } from './types';
import { look } from './look';
import { GLASS, SILL_FRONT, SILL_DEPTH, TABLE_DEPTH, type Layout } from './layout';
import { createBrush, target, upload } from './gl';
import { objects, paintObjects, shadows, type Frame } from './objects';
import { createPace } from './pace';
import { rails, traffic, trainAt, stringLights } from './traffic';
import { air, train } from './details';
import { frost } from './frost';
import { boards, noise, sign } from './textures';
import { fly } from './flights';
import atlas from './art/objects.json';

const LEAVES = { winter: 0, spring: 0.5, summer: 1, fall: 0.8 };
const WEATHER = { snow: 1, rain: 2, leaves: 3 };

function lighting(layout: Layout, state: SceneState, scale: number, next: Season, mix: number) {
  const { sun, moon, lamp, season, blind } = state;
  const { width, height, horizon, centre, focal, post, mullion, top, sill, ppd } = layout;
  const altitude = moon.altitude > 0 ? 14.2 * (1 - Math.exp(-moon.altitude / 19)) : moon.altitude;
  const light = look(state, altitude);
  const near = Math.ceil(sill + 3);
  const snow = lerp(Number(season === 'winter'), Number(next === 'winter'), mix);
  const leaf = lerp(LEAVES[season], LEAVES[next], mix);
  const view = layout.azimuth(state.azimuth);
  const uniforms = {
    uR: [width, height],
    uS: scale,
    uC: [centre, horizon, focal, GLASS],
    uB: [post, mullion, SILL_FRONT, -SILL_DEPTH + 0.02 + (top + SILL_DEPTH - 0.02) * blind],
    uH: [SILL_DEPTH, TABLE_DEPTH],
    zen: light.zenith,
    mid: light.middle,
    hor: light.horizon,
    glow: light.glow,
    room: light.room,
    shade: light.shade,
    lit: light.lit,
    key: light.key,
    dir: light.direction,
    uL: layout.lamp,
    uEx: light.exposure,
    uSun: [sun.azimuth, sun.altitude, 0, Number(light.useSun)],
    uMoon: [moon.azimuth, altitude, moon.phase, moon.lit],
    uF: [light.morning, light.night, snow, leaf],
    uKI: light.strength,
    uLamp: lamp,
    uT: state.seconds % 100000,
    uS0: [-2.1, -0.56, 4.2, 1.9],
    uHv: near,
    uV: [view, ppd, ppd * 0.74, 24 / ppd],
    uAt: [atlas.width, atlas.height],
    uZw: GLASS,
  };
  return { light, near, snow, uniforms, view };
}

function outside(frame: Frame, next: Season, mix: number, near: number, snow: number) {
  const { brush, uniforms, textures, state, light } = frame;
  const { gl, use, shape, points } = brush;
  const { sun, hour, weather } = state;
  const train = trainAt(hourOf(state.traffic));
  const ski = snow * smooth(-3, -8, sun.altitude) * (hour > 12 ? 1 - smooth(21.4, 21.7, hour) : 0);
  shape('full');
  use('valley', uniforms, textures, {
    uMixS: mix,
    uKey: [light.keyAzimuth, light.keyAltitude],
    uSki: ski,
    uCloud: state.clouds,
    uFx: weather ? WEATHER[weather.kind] : 0,
    uFxK: [weather?.amount ?? 0, state.rainbow],
    uTown: smooth(-1, -8, sun.altitude),
    uTrain: train ?? [-9999, 1],
    uRail: rails,
  });
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  fly(frame, state.season, 1 - mix, near);
  fly(frame, next, mix, near);
  const dark = smooth(1.5, -5, sun.altitude);
  use('traffic', uniforms, textures, { uHour: hour, uDark: dark, uSki: ski });
  points(traffic(state, train, dark));
  gl.disable(gl.BLEND);
}

function room(frame: Frame, snow: number, view: number, lights: Float32Array<ArrayBuffer>) {
  const { brush, layout, uniforms, textures, state } = frame;
  const { gl, shape, use, points } = brush;
  const { sign, centre, horizon, focal, ppd } = layout;
  const { altitude, azimuth } = state.sun;
  const cold = snow * (0.29 + 0.13 * smooth(2, -40, altitude));
  const x = centre + (((azimuth - view + 540) % 360) - 180) * ppd;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  shape('full');
  use('room', uniforms, textures, {
    uFrost: Math.min(1, cold),
    uNm: [sign.x, sign.y, sign.width, sign.height],
    uSp: [x, horizon - altitude * ppd * 0.74, Math.max(13, focal * 0.023), smooth(-1.2, 6, altitude)],
  });
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (snow > 0.25) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    use('string', uniforms, textures, { uOn: smooth(0.02, 0.5, state.lamp), uAl: smooth(0.25, 0.75, snow) });
    points(lights);
    gl.disable(gl.BLEND);
  }
}

export function createRenderer(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
  const brush = createBrush(gl),
    pace = createPace(canvas);
  const valley = target(gl),
    shadow = target(gl);
  const wood = upload(gl, boards(2048, 1024, 788));
  const filter = gl.getExtension('EXT_texture_filter_anisotropic');
  if (filter)
    gl.texParameterf(
      gl.TEXTURE_2D,
      filter.TEXTURE_MAX_ANISOTROPY_EXT,
      Math.min(8, gl.getParameter(filter.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
    );
  const textures: Record<string, WebGLTexture> = {
    tN: upload(gl, noise()),
    tW: wood,
    tTr: upload(gl, train(), true),
    tF: upload(gl, frost()),
    air: upload(gl, air(), true),
    tV: valley.picture,
    tS: shadow.picture,
  };
  // The first picture may have no directional light. Keep its shadow sampler complete.
  shadow.begin(1, 1);
  shadow.finish();
  let horizon: number | null = null;
  let lights = new Float32Array(0);
  function picture(name: string, image: HTMLImageElement | HTMLCanvasElement, premultiply = true) {
    textures[name] = upload(gl, image, premultiply, textures[name]);
  }
  function resize(layout: Layout) {
    pace.resize(layout.width, layout.height);
    lights = stringLights(layout);
  }
  function draw(layout: Layout, state: SceneState) {
    const scale = pace.frame(state.moving);
    const next = state.turning && textures[state.turning.to] ? state.turning.to : state.season;
    const mix = next === state.season ? 0 : state.turning!.mix;
    const { light, near, snow, uniforms, view } = lighting(layout, state, scale, next, mix);
    textures['vA'] = textures[state.season]!;
    textures['vB'] = textures[next]!;
    const frame = { brush, layout, state, uniforms, textures, light };
    valley.begin(Math.max(2, Math.round(layout.width * scale)), Math.max(2, Math.round(near * scale)));
    outside(frame, next, mix, near, snow);
    valley.finish();
    horizon = clamp(layout.horizon / near, 0.1, 0.9);
    const items = objects(frame);
    if (light.direction[2] > 0.03 && light.strength > 0.004) {
      shadow.begin(1024, 512);
      shadows(frame, items);
      shadow.finish();
    }
    room(frame, snow, view, lights);
    paintObjects(frame, items);
  }
  return {
    picture,
    resize,
    draw,
    letter: () => picture('tG', sign(), false),
    outlook: () => (horizon === null ? null : { picture: valley.snapshot(), horizon }),
  };
}
