/* The real buttons over the painted things, and how a thing shows that it can be touched. */
import type { Dish, DogPose, Scene, SceneState, ThingName } from './scene/types';
import { el, isStill, say } from './dom';
import { createIcon } from './icons';
import { clamp } from './math';
import type { Box } from './stage';

/** What can be touched, in the order of the Tab key. The dish stands on the mat, so the mat is its button. */
const LABELS = {
  calendar: 'Calendar',
  frame: 'Picture frame: who Coulton is',
  radio: 'Radio: quiet music that plays the day',
  dog: 'The dog at the window',
  ball: 'Dog ball',
  machine: 'Espresso machine: code',
  candle: 'Candle',
  laptop: 'Laptop: projects on GitHub',
  headphones: 'Headphones: quiet music that plays the day',
  mat: 'Table mat',
  watch: 'Watch: activities and glucose',
  medals: 'Medals: the races',
} as const satisfies Partial<Record<ThingName, string>>;

const DISHES: Record<Dish, string> = {
  cup: 'Coffee: code',
  bowl: 'Soup bowl: lunch, and the insulin for it',
  plate: 'Dinner plate: dinner, and the insulin for it',
};

export type Touchable = keyof typeof LABELS;

const NAMES = Object.keys(LABELS) as Touchable[];

function forEachThing<Value>(make: (name: Touchable) => Value) {
  return Object.fromEntries(NAMES.map(name => [name, make(name)])) as Record<Touchable, Value>;
}

const INVITING: readonly Touchable[] = [
  'machine',
  'mat',
  'laptop',
  'watch',
  'medals',
  'frame',
  'calendar',
  'radio',
  'headphones',
];
const MUSIC = ['radio', 'headphones'] as const;

const HOVERED = 0.15;
const WINK_SECONDS = 0.95;
const SMALLEST = 44;

export interface Things {
  readonly buttons: Readonly<Record<Touchable, HTMLButtonElement>>;
  /** How much every painted thing lights up now. */
  readonly glow: SceneState['glow'];
  /** Lays the buttons over the things again, after something has moved. */
  place(dish: Dish | null, dog: DogPose): void;
  /** True while something lights up or fades. */
  step(seconds: number): boolean;
  wink(name: Touchable, strength: number): void;
  /** Winks at the visitor until they have touched something: with everything in turn, then with one thing now and then. */
  invite(): void;
  /** The thing whose close-up is still being fetched, or null. */
  wait(name: Touchable | null): void;
  /** Its close-up could not be fetched. */
  fail(name: Touchable): void;
  /** Forgets what the mouse or the focus was on. */
  release(): void;
  showMusic(isOn: boolean): void;
}

interface ThingsOptions {
  readonly scene: Scene;
  press(name: Touchable, button: HTMLButtonElement): void;
  /** Someone is about to press it. */
  approach(name: Touchable): void;
  changed(): void;
}

function unite(a: Box, b: Box): Box {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y,
  };
}

function moveOver(element: HTMLElement, { x, y, width, height }: Box) {
  Object.assign(element.style, { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` });
}

export function createThings(container: HTMLElement, { scene, press, approach, changed }: ThingsOptions): Things {
  const touched = new Set<Touchable>();
  const winks = new Map<Touchable, { progress: number; strength: number }>();
  const hovers = forEachThing(() => 0);
  let glow: SceneState['glow'] = {};
  let waiting: Touchable | null = null;
  let waited = 0;
  /** Seconds until the next invitation, or null when nobody needs one. */
  let untilInvitation: number | null = null;
  let invitations = 0;

  function createButton(name: Touchable): HTMLButtonElement {
    const enter = () => {
      touched.add(name);
      approach(name);
      changed();
    };
    const leave = () => {
      touched.delete(name);
      changed();
    };
    const button = el(`button.thing.is-${name}`, {
      type: 'button',
      'aria-label': LABELS[name],
      onclick: () => press(name, button),
      onpointerenter: event => event.pointerType !== 'touch' && enter(),
      onpointerdown: () => approach(name),
      onpointerleave: leave,
      onpointercancel: leave,
      onfocus: () => button.matches(':focus-visible') && enter(),
      onblur: leave,
    });
    return button;
  }
  const buttons = forEachThing(createButton);
  for (const name of MUSIC) buttons[name].setAttribute('aria-pressed', 'false');
  const notes = el(
    'span.notes',
    { 'aria-hidden': 'true' },
    [1, 2, 3].map(() => createIcon('note')),
  );
  container.replaceChildren(...Object.values(buttons), notes);

  for (const event of ['pointerdown', 'keydown']) {
    addEventListener(event, () => (untilInvitation = null), { capture: true });
  }

  function boxOf(name: Touchable, dish: Dish | null, dog: DogPose): Box | null {
    const box = scene.boxOf(name, dog);
    if (name !== 'mat') return box;
    const served = dish && scene.boxOf(dish);
    return box && served && unite(box, served);
  }

  /** At least as large as a fingertip, and never beyond the edge. */
  function spread({ x, y, width, height }: Box, above = 0): Box {
    const left = clamp(x + width / 2 - Math.max(SMALLEST, width) / 2, 0, innerWidth - 30);
    const tall = Math.max(SMALLEST, height);
    return {
      x: left,
      y: y + height / 2 - tall / 2 - above,
      width: Math.min(Math.max(SMALLEST, width), innerWidth - left),
      height: tall + above,
    };
  }

  function invitationFor(name: Touchable, order: number) {
    if (!buttons[name].hidden) winks.set(name, { progress: -0.4 - order * 0.42, strength: 0.34 });
  }

  function stepInvitations(seconds: number) {
    if (untilInvitation === null) return;
    untilInvitation -= seconds;
    if (untilInvitation > 0) return;
    untilInvitation = 13;
    const visible = INVITING.filter(name => !buttons[name].hidden);
    const next = visible[invitations++ % visible.length];
    if (next) winks.set(next, { progress: 0, strength: 0.5 });
  }

  /** A short flash: up and down once. */
  function stepWink(name: Touchable, seconds: number): number {
    const wink = winks.get(name);
    if (!wink) return 0;
    wink.progress += seconds / WINK_SECONDS;
    if (wink.progress >= 1) winks.delete(name);
    return wink.progress > 0 && wink.progress < 1 ? Math.sin(Math.PI * wink.progress) ** 2 * wink.strength : 0;
  }

  function stepHover(name: Touchable, seconds: number): number {
    const goal = touched.has(name) ? HOVERED : 0;
    const level = hovers[name];
    hovers[name] = Math.abs(goal - level) < 0.002 ? goal : level + (goal - level) * Math.min(1, seconds * 9);
    return hovers[name];
  }

  function pulse(): number {
    return isStill() ? 0.2 : 0.16 * (1 - Math.cos(waited * 5));
  }

  return {
    buttons,
    get glow() {
      return glow;
    },
    place(dish, dog) {
      for (const name of NAMES) {
        const button = buttons[name];
        const box = boxOf(name, dish, dog);
        const hadFocus = button === document.activeElement;
        button.hidden = !box;
        if (box) moveOver(button, spread(box, name === 'headphones' ? 9 : 0));
        else if (hadFocus)
          document.querySelector<HTMLElement>('#strip [role="slider"]')?.focus({ preventScroll: true });
      }
      if (dish) buttons.mat.setAttribute('aria-label', DISHES[dish]);
      const player = MUSIC.map(name => scene.boxOf(name)).find(box => box !== null);
      if (player) moveOver(notes, { x: player.x + player.width * 0.6, y: player.y, width: 0, height: 0 });
    },
    step(seconds) {
      stepInvitations(seconds);
      const isMoving =
        winks.size > 0 || waiting !== null || NAMES.some(name => hovers[name] !== (touched.has(name) ? HOVERED : 0));
      if (waiting) waited += seconds;
      const { mat, ...others } = forEachThing(
        name => stepHover(name, seconds) + stepWink(name, seconds) + (name === waiting ? pulse() : 0),
      );
      glow = { ...others, cup: mat, bowl: mat, plate: mat };
      return isMoving;
    },
    wink(name, strength) {
      if (!isStill()) winks.set(name, { progress: 0, strength });
    },
    invite() {
      INVITING.forEach(invitationFor);
      untilInvitation = 14;
    },
    wait(name) {
      if (waiting) buttons[waiting].removeAttribute('aria-busy');
      waiting = name;
      waited = 0;
      if (name) buttons[name].setAttribute('aria-busy', 'true');
      changed();
    },
    fail(name) {
      const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = buttons[name];
      const sign = el('span.tag', {}, createIcon('offline'));
      Object.assign(sign.style, {
        left: `${offsetLeft + offsetWidth / 2}px`,
        top: `${offsetTop + offsetHeight / 2}px`,
      });
      container.appendChild(sign);
      setTimeout(() => sign.remove(), 2600);
      say('That could not be fetched. Try again in a moment.');
    },
    release() {
      touched.clear();
    },
    showMusic(isOn) {
      for (const name of MUSIC) buttons[name].setAttribute('aria-pressed', String(isOn));
      notes.classList.toggle('on', isOn);
      say(isOn ? 'Music on.' : 'Music off.');
    },
  };
}
