/* The bay window, its paintings and the table in front of it. */
import { loadImage } from '../dom';
import type { Season } from '../seasons';
import { layout } from './layout';
import { look } from './look';
import { createPlain, type Pictures } from './plain';
import { createRenderer } from './renderer';
import type { Scene, SceneOptions, SceneState } from './types';
import objects from './art/objects.webp?url';
import normals from './art/objects-normal.webp?url';
import gloss from './art/objects-gloss.webp?url';
import valley from './art/valley-normal.webp?url';
import mask from './art/valley-mask.webp?url';
import winterMask from './art/valley-mask-winter.webp?url';
import winter from './art/valley-winter.webp?url';
import spring from './art/valley-spring.webp?url';
import summer from './art/valley-summer.webp?url';
import fall from './art/valley-fall.webp?url';

const PAINTINGS = { winter, spring, summer, fall };
const RETRY_MILLISECONDS = 5000;
const MAPS = { tB: normals, tM: gloss, vNn: valley, vM: mask, vMw: winterMask };

export function createScene(canvas: HTMLCanvasElement, options: SceneOptions): Scene {
  canvas.setAttribute('aria-hidden', 'true');
  function measure() {
    return layout(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight, options.stripHeight());
  }
  let view = measure();
  let renderer: ReturnType<typeof createRenderer> | null = null;
  let plain: ReturnType<typeof createPlain> | null = null;
  const screens: Pictures = {};
  const paintings = new Map<Season, HTMLImageElement>();
  const loading = new Map<Season, Promise<void>>();
  let atlas: HTMLImageElement | undefined;
  const art = loadImage(objects).then(image => {
    atlas = image;
    return image;
  });
  let maps: Promise<[string, HTMLImageElement][]> | undefined;
  // The context can disappear while the first pictures are still loading.
  let markReady: () => void;
  const ready = new Promise<void>((resolve, reject) => {
    markReady = resolve;
    art.catch(reject);
  });

  void document.fonts.load('700 100px Rubik').then(
    () => {
      if (!renderer && !plain) return;
      renderer?.letter();
      options.changed();
    },
    () => {},
  );
  let generation = 0;
  let lossTimer = 0;

  function prepare(season: Season) {
    let request = loading.get(season);
    if (!request) {
      request = loadImage(PAINTINGS[season]).then(
        image => {
          paintings.set(season, image);
          renderer?.picture(season, image);
          options.changed();
        },
        (error: unknown) => {
          // Every frame asks for a painting it misses. Do not ask the network that often.
          setTimeout(() => loading.delete(season), RETRY_MILLISECONDS);
          throw error;
        },
      );
      loading.set(season, request);
    }
    return request;
  }

  async function fallback(turn: number) {
    if (!(await art.catch(() => null)) || turn !== generation) return;
    plain ??= createPlain(canvas);
    renderer = null;
    markReady();
    options.changed();
  }

  async function start() {
    const turn = ++generation;
    let painter: ReturnType<typeof createRenderer> | null = null;
    try {
      const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
      if (gl) painter = createRenderer(canvas, gl);
    } catch {
      // A browser can expose WebGL but refuse to link one of the shaders.
    }
    if (!painter) return fallback(turn);
    maps ??= Promise.all(
      Object.entries(MAPS).map(
        async ([name, url]): Promise<[string, HTMLImageElement]> => [name, await loadImage(url)],
      ),
    );
    try {
      const [image, layers] = await Promise.all([art, maps]);
      if (turn !== generation) return;
      painter.picture('tA', image);
      for (const [name, layer] of layers) painter.picture(name, layer, false);
      painter.letter();
      for (const [season, painting] of paintings) painter.picture(season, painting);
      if (screens.watch) painter.picture('watch', screens.watch);
      if (screens.sheet) painter.picture('sheet', screens.sheet);
      painter.resize(view);
      renderer = painter;
      plain?.remove();
      plain = null;
    } catch {
      maps = undefined;
      return fallback(turn);
    }
    markReady();
    options.changed();
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    const turn = ++generation;
    renderer = null;
    clearTimeout(lossTimer);
    lossTimer = window.setTimeout(() => void fallback(turn), 1500);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(lossTimer);
    void start();
  });

  function draw(state: SceneState) {
    const current = paintings.get(state.season);
    const next = state.turning && paintings.get(state.turning.to);
    if (!current) void prepare(state.season).catch(() => {});
    if (state.turning && !next) void prepare(state.turning.to).catch(() => {});
    if (!current || !atlas) return false;
    if (renderer) renderer.draw(view, state);
    else if (plain)
      plain.draw(view, state, atlas, next && state.turning && state.turning.mix > 0.5 ? next : current, screens);
    else return false;
    return true;
  }

  void start();
  return {
    ready,
    prepare,
    draw,
    resize() {
      view = measure();
      renderer?.resize(view);
    },
    lightIn: state => look(state),
    outlook: () => renderer?.outlook() ?? null,
    boxOf: (name, pose) => view.boxOf(name, pose),
    get sill() {
      return view.sill;
    },
    get pixelsPerDegree() {
      return view.ppd;
    },
    nearestAzimuth: azimuth => view.azimuth(azimuth),
    setWatchFace(face) {
      screens.watch = face;
      renderer?.picture('watch', face);
    },
    setSmallScreens(sheet) {
      screens.sheet = sheet;
      renderer?.picture('sheet', sheet);
    },
  };
}
