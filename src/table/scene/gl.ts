/* The programs, textures and drawing surfaces of one WebGL context. */
import { PROGRAMS } from './programs';
import { context2d, createCanvas } from '../dom';

type GL = WebGL2RenderingContext;
type Program = keyof typeof PROGRAMS;
export type Values = Record<string, number | readonly number[] | Float32Array<ArrayBuffer>>;
type Textures = Record<string, WebGLTexture>;

function compile(gl: GL, name: string, sources: readonly [string, string]) {
  const program = gl.createProgram()!;
  function attach(type: number, source: string) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? name);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  const [vertex, fragment] = sources;
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.bindAttribLocation(program, 0, 'a');
  gl.bindAttribLocation(program, 1, 'b');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Cannot link ${name}`);
  const count: number = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  let unit = 0;
  const uniforms = Array.from({ length: count }, (_, i) => {
    const info = gl.getActiveUniform(program, i)!;
    return {
      key: info.name.replace(/\[0\]$/, ''),
      location: gl.getUniformLocation(program, info.name),
      type: info.type,
      unit: info.type === gl.SAMPLER_2D ? unit++ : -1,
    };
  });
  function set(values: Values, defaults?: Values, samplers?: Textures) {
    for (const { key, location, type, unit } of uniforms) {
      if (unit >= 0) {
        if (!samplers) continue;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, samplers[key]!);
        gl.uniform1i(location, unit);
        continue;
      }
      const value = values[key] ?? defaults?.[key];
      if (value === undefined) continue;
      if (typeof value === 'number') gl.uniform1f(location, value);
      else if (value instanceof Float32Array) gl.uniform2fv(location, value);
      else if (type === gl.FLOAT_VEC2) gl.uniform2f(location, value[0]!, value[1]!);
      else if (type === gl.FLOAT_VEC3) gl.uniform3f(location, value[0]!, value[1]!, value[2]!);
      else gl.uniform4f(location, value[0]!, value[1]!, value[2]!, value[3]!);
    }
  }
  return { program, set };
}

function texture(gl: GL, repeat = false) {
  const result = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, result);
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return result;
}

export function upload(
  gl: GL,
  image: HTMLImageElement | HTMLCanvasElement | Uint8Array<ArrayBuffer>,
  premultiply = false,
  existing?: WebGLTexture,
) {
  const result = existing ?? texture(gl, image instanceof Uint8Array);
  gl.bindTexture(gl.TEXTURE_2D, result);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
  if (image instanceof Uint8Array)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, image);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  return result;
}

export function target(gl: GL) {
  const frame = gl.createFramebuffer()!,
    picture = texture(gl);
  let width = 0,
    height = 0;
  function begin(w: number, h: number) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    if (w !== width || h !== height) {
      width = w;
      height = h;
      gl.bindTexture(gl.TEXTURE_2D, picture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
    }
    gl.viewport(0, 0, w, h);
  }
  function finish() {
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  function snapshot() {
    const w = 640,
      h = Math.max(1, Math.round((w * height) / width));
    const canvas = createCanvas(w, h),
      g = context2d(canvas),
      image = g.createImageData(w, h);
    const copy = gl.createFramebuffer(),
      small = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, small);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, copy);
    gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, small, 0);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, copy);
    const pixels = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(copy);
    gl.deleteTexture(small);
    // WebGL counts rows from the foot of the picture.
    for (let y = 0; y < h; y++) image.data.set(pixels.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    g.putImageData(image, 0, 0);
    return canvas;
  }
  return { begin, finish, picture, snapshot };
}

export function createBrush(gl: GL) {
  const programs = new Map<string, ReturnType<typeof compile>>();
  for (const [name, sources] of Object.entries(PROGRAMS)) programs.set(name, compile(gl, name, sources));
  function use(name: Program, values: Values, samplers: Textures, overrides: Values = {}) {
    const { program, set } = programs.get(name)!;
    gl.useProgram(program);
    set(overrides, values, samplers);
    return set;
  }
  function vertices(data: number[]) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return buffer;
  }
  const shapes = {
    full: vertices([-1, -1, 3, -1, -1, 3]),
    sheet: vertices([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]),
    fold: vertices([0, 0, 0, 1, 0, 0, 0, 0.5, 0, 1, 0.5, 0, 0, 1, 0, 1, 1, 0]),
  };
  function shape(kind: keyof typeof shapes) {
    gl.bindBuffer(gl.ARRAY_BUFFER, shapes[kind]);
    gl.disableVertexAttribArray(1);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, kind === 'full' ? 2 : 3, gl.FLOAT, false, 0, 0);
  }
  const dots = gl.createBuffer();
  function points(data: Float32Array<ArrayBuffer>) {
    gl.bindBuffer(gl.ARRAY_BUFFER, dots);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
    }
    gl.drawArrays(gl.POINTS, 0, data.length / 8);
  }
  return { gl, use, shape, points, quad: () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) };
}
export type Brush = ReturnType<typeof createBrush>;
