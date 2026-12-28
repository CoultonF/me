// The tray shares one strip of miniatures. Only nearby medals need large pictures.
import type { Race } from '../../data/races';
import { context2d, createCanvas, loadImage } from '../../dom';
import dies from './art/medals.json';
import { weave } from './ribbon';

const urls = import.meta.glob<string>('./art/*.webp', { eager: true, query: '?url', import: 'default' });

function picture(name: string) {
  return loadImage(urls[`./art/${name}.webp`]!).catch(() => null);
}

function sizeOf(distance: string) {
  if (distance === 'Marathon') return 1;
  if (distance === 'Half Marathon') return 0.92;
  const match = distance.match(/(\d+(?:\.\d+)?)\s*(km?|mi(?:les?)?)\b/i);
  if (!match) return 0.9;
  const km = Number(match[1]) * (match[2]!.toLowerCase().startsWith('mi') ? 1.609 : 1);
  if (km <= 5) return 0.78;
  if (km <= 10) return 0.84;
  if (km <= 21.1) return 0.92;
  return 1;
}

export type Die = (typeof dies)[keyof typeof dies];

function medalFor(race: Race) {
  const entries = Object.entries(dies);
  const key = Object.hasOwn(dies, race.date) ? race.date : 'finisher';
  const cell = entries.findIndex(([name]) => name === key);
  const die = entries[cell]![1];
  return { race, key, cell, die, size: sizeOf(race.distance) };
}

export type Medal = ReturnType<typeof medalFor>;

interface Face {
  image: HTMLImageElement | null;
  canvas: HTMLCanvasElement | null;
}

function shadow(rim: Path2D) {
  const canvas = createCanvas(280, 280);
  const g = context2d(canvas);
  // Cast only the shadow onto this small sheet, leaving the die off to its left.
  g.translate(-160, 140);
  g.scale(0.5, 0.5);
  g.shadowOffsetX = 300;
  g.shadowBlur = 13;
  g.shadowColor = '#00000080';
  g.fill(rim, 'evenodd');
  return canvas;
}

export interface Pendant extends Medal {
  front: Face;
  back: Face;
  rim: Path2D;
  reverse: Path2D;
  shadow: HTMLCanvasElement;
  ribbon: ReturnType<typeof weave>;
  minis: HTMLImageElement | null;
}

function prepare(medal: Medal, changed: (art: Pendant) => void) {
  const { key, die } = medal;
  const front: Face = { image: null, canvas: null };
  const back: Face = { image: null, canvas: null };
  const rim = new Path2D(die.outline);
  const reverse = new Path2D();
  reverse.addPath(rim, new DOMMatrix().scale(-1, 1));
  const art: Pendant = {
    ...medal,
    front,
    back,
    rim,
    reverse,
    shadow: shadow(rim),
    ribbon: weave(die, null),
    minis: null,
  };

  async function loadFace(face: Face, side: string) {
    const image = await picture(`${key}-${side}`);
    if (!image) return;
    face.image = image;
    face.canvas = null;
    changed(art);
  }

  const ready = Promise.all([
    loadFace(front, 'front'),
    picture(key + '-ribbon').then(image => {
      if (!image) return;
      art.ribbon = weave(die, image);
      changed(art);
    }),
  ]);
  let loadingBack: Promise<void> | undefined;
  return { art, ready, loadBack: () => (loadingBack ??= loadFace(back, 'back')) };
}

export async function loadCollection(answer: Promise<readonly Race[]>, wake: () => void) {
  const small = picture('minis');
  const races = await answer;
  const medals = races.map(medalFor);
  let selected: Pendant | undefined;
  const nearby = new Map<Medal, ReturnType<typeof prepare>>();
  function fetchMedal(medal: Medal) {
    let entry = nearby.get(medal);
    if (!entry) {
      entry = prepare(medal, art => {
        if (art === selected) wake();
      });
      nearby.set(medal, entry);
    }
    return entry;
  }

  const last = medals.at(-1);
  if (last) fetchMedal(last);
  const minis = await small;

  /** Loads a medal, then its neighbours. An index without a medal stops at what is already on its way. */
  function select(index: number): Pendant | undefined {
    selected = undefined;
    const current = medals[index];
    if (!current) return;
    const neighbours = [-1, 1].map(step => medals[(index + step + medals.length) % medals.length]!);
    for (const medal of nearby.keys()) {
      if (medal !== current && !neighbours.includes(medal)) nearby.delete(medal);
    }
    const entry = fetchMedal(current);
    selected = entry.art;
    void entry.ready.then(async () => {
      if (entry.art !== selected) return;
      await entry.loadBack();
      if (entry.art === selected) neighbours.forEach(fetchMedal);
    });
    entry.art.minis = minis;
    return entry.art;
  }

  return { races, medals, minis, select };
}
