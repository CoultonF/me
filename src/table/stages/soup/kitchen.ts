// WebGL2 passes for the table, broth, ingredients, spoon and steam.
import { context2d, createCanvas } from '../../dom';
import type { Light } from '../../day';
import { clamp } from '../../math';
import { wood } from '../../paint';
import { N, M, type Broth } from './broth';
import { distance, keys, type Point } from './glyphs';
import type { Strand } from './strand';
import lightSource from './light.glsl?raw';
import screen from './screen.glsl?raw';
import table from './table.glsl?raw';
import stock from './stock.glsl?raw';
import pieceVertex from './piece-vertex.glsl?raw';
import piece from './piece.glsl?raw';
import herbVertex from './herb-vertex.glsl?raw';
import herb from './herb.glsl?raw';
import spoonVertex from './spoon-vertex.glsl?raw';
import spoon from './spoon.glsl?raw';
import steamVertex from './steam-vertex.glsl?raw';
import steam from './steam.glsl?raw';

const CELL = 96,
  COLS = 8,
  EXT = 0.85;
function atlas() {
  let K = keys,
    rows = Math.ceil(K.length / COLS),
    W = COLS * CELL,
    H = rows * CELL,
    f = new Float32Array(W * H * 4),
    tmp = new Float32Array(CELL * CELL);
  for (let g = 0; g < K.length; g++) {
    let ox = (g % COLS) * CELL,
      oy = Math.floor(g / COLS) * CELL,
      y,
      x;
    for (y = 0; y < CELL; y++)
      for (x = 0; x < CELL; x++)
        tmp[y * CELL + x] = distance(
          K[g]!,
          (((x + 0.5) / CELL) * 2 - 1) * EXT,
          (((y + 0.5) / CELL) * 2 - 1) * EXT,
          0.022,
        );
    let st = (2 * EXT) / CELL;
    for (y = 0; y < CELL; y++)
      for (x = 0; x < CELL; x++) {
        let c = y * CELL + x,
          i = ((oy + y) * W + ox + x) * 4,
          xa = x > 0 ? 1 : 0,
          xb = x < CELL - 1 ? 1 : 0,
          ya = y > 0 ? 1 : 0,
          yb = y < CELL - 1 ? 1 : 0;
        f[i] = tmp[c]!;
        f[i + 1] = (tmp[c + xb]! - tmp[c - xa]!) / ((xa + xb) * st);
        f[i + 2] = (tmp[c + yb * CELL]! - tmp[c - ya * CELL]!) / ((ya + yb) * st);
        f[i + 3] = 1;
      }
  }
  return { w: W, h: H, data: f, rows: rows };
}

export interface View {
  width: number;
  height: number;
  x: number;
  y: number;
  radius: number;
  ratio: number;
}
export type Spoon = [x: number, y: number, angle: number, scale: number];
export type Drop = [y: number, radius: number, opacity: number];
interface Frame {
  pieces: Float32Array;
  count: number;
  beads: Float32Array;
  lift: Float32Array | null;
  day: boolean;
  drop: Drop;
  laid: number;
  time: number;
  spoon: Spoon;
  wet: number;
  steam: number;
}

export function contextOf(canvas: HTMLCanvasElement) {
  return canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
}
export function createKitchen(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
  field: Strand | null,
  range: Point,
) {
  function shader(type: number, source: string) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  function mesh(n = 0) {
    const vao = gl.createVertexArray(),
      buffer = n ? gl.createBuffer() : null;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    if (buffer) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (let i = 0; i < n; i++) {
        gl.enableVertexAttribArray(i + 1);
        gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, n * 16, i * 16);
        gl.vertexAttribDivisor(i + 1, 1);
      }
    }
    gl.bindVertexArray(null);
    return { vao, buffer };
  }
  const full = mesh(),
    pasta = mesh(3),
    beads = mesh(2);
  function program(vertex: string, fragment: string, geometry = full) {
    const p = gl.createProgram();
    const vs = shader(gl.VERTEX_SHADER, vertex),
      fs = shader(gl.FRAGMENT_SHADER, lightSource + fragment);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    ['a', 'i0', 'i1', 'i2'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(gl.getShaderInfoLog(vs) || gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(p) || 'Shader error');
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    const uniforms = new Map<string, WebGLUniformLocation>();
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(p, i)!.name;
      uniforms.set(name, gl.getUniformLocation(p, name)!);
    }
    return { p, geometry, uniform: (name: string) => uniforms.get(name) ?? null };
  }
  const background = program(screen, table),
    broth = program(screen, stock),
    pieces = program(lightSource + pieceVertex, piece, pasta),
    herbs = program(herbVertex, herb, beads),
    steel = program(spoonVertex, spoon),
    wisp = program(steamVertex, steam);
  function texture() {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  const textures = {
    noodle: texture(),
    bg: texture(),
    atlas: texture(),
    flow: texture(),
    wave: texture(),
    wood: texture(),
  };
  function upload(name: 'noodle' | 'atlas' | 'flow' | 'wave', w: number, h: number, data: Float32Array) {
    gl.bindTexture(gl.TEXTURE_2D, textures[name]);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      name === 'wave' ? gl.R16F : gl.RGBA16F,
      w,
      h,
      0,
      name === 'wave' ? gl.RED : gl.RGBA,
      gl.FLOAT,
      data,
    );
  }
  const dies = atlas();
  upload('atlas', dies.w, dies.h, dies.data);
  upload('noodle', field?.size ?? 1, field?.size ?? 1, field?.pixels ?? new Float32Array(4));
  const framebuffer = gl.createFramebuffer();
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let view: View, light: number[];
  function use({ p, geometry, uniform }: ReturnType<typeof program>) {
    gl.useProgram(p);
    gl.bindVertexArray(geometry.vao);
    gl.uniform3fv(uniform('light'), light);
    gl.uniform2f(uniform('view'), view.width, view.height);
    gl.uniform2f(uniform('ctr'), view.x, view.y);
    gl.uniform1f(uniform('R'), view.radius);
    gl.uniform1f(uniform('dpr'), view.ratio);
    return uniform;
  }
  function bind(uniform: (name: string) => WebGLUniformLocation | null, name: keyof typeof textures, unit: number) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, textures[name]);
    gl.uniform1i(uniform(name), unit);
  }
  function size(next: View, { lamp, night, sun: { azimuth } }: Light) {
    const { width, height, radius, ratio } = next;
    light = [
      Math.max(lamp, night * 0.88),
      clamp((179 - azimuth) / 28, 0, 1),
      clamp((azimuth - 180) / 28, 0, 1) * (1 - lamp),
    ];
    if (!view || view.width !== width || view.height !== height || view.radius !== radius) {
      const plank = createCanvas(width, height);
      wood(context2d(plank), width, height, (radius * 2.444) / 0.24);
      gl.bindTexture(gl.TEXTURE_2D, textures.wood);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, plank);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    }
    view = next;
    const w = Math.round(width * ratio),
      h = Math.round(height * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.bindTexture(gl.TEXTURE_2D, textures.bg);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textures.bg, 0);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    bind(use(background), 'wood', 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function draw(s: Frame, fluid: Broth) {
    upload('flow', N, N, fluid.flow);
    upload('wave', M, M, fluid.wave);
    gl.disable(gl.BLEND);
    let u = use(broth);
    bind(u, 'bg', 0);
    bind(u, 'flow', 1);
    bind(u, 'wave', 2);
    gl.uniform1f(u('band'), Number(s.day));
    gl.uniform2fv(u('range'), range);
    gl.uniform3fv(u('drop'), s.drop);
    gl.uniform1f(u('tm'), s.time);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER, pasta.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, s.pieces, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, beads.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, s.beads, gl.DYNAMIC_DRAW);
    u = use(pieces);
    bind(u, 'atlas', 0);
    bind(u, 'noodle', 3);
    gl.uniform3f(u('lay'), field?.end[0] ?? 0, field?.end[1] ?? 0, s.laid);
    gl.uniform2f(u('grid'), COLS, dies.rows);
    gl.uniform1f(u('pass'), 0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.count);
    use(herbs);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.beads.length / 8);
    u = use(pieces);
    gl.uniform1f(u('pass'), 1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.count);
    u = use(steel);
    gl.uniform2f(u('sp'), s.spoon[0], s.spoon[1]);
    gl.uniform1f(u('sa'), s.spoon[2]);
    gl.uniform1f(u('dunk'), s.wet);
    gl.uniform1f(u('off'), 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.uniform1f(u('off'), 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (s.lift) {
      gl.bindBuffer(gl.ARRAY_BUFFER, pasta.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.lift);
      use(pieces);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
    }
    if (s.steam > 0.004) {
      u = use(wisp);
      gl.uniform1f(u('tm'), s.time);
      gl.uniform1f(u('amt'), s.steam);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindVertexArray(null);
  }
  return { size, draw };
}
