import { createIcon, type IconName } from './icons';

type AttributeValue = string | number | boolean | null | undefined;
type Handlers = {
  [Name in keyof HTMLElementEventMap as `on${Name}`]?: (event: HTMLElementEventMap[Name]) => void;
};

interface Attributes extends Handlers {
  [name: `aria-${string}` | `data-${string}`]: AttributeValue;
  href?: string;
  rel?: string;
  role?: string;
  src?: string;
  style?: string;
  tabindex?: number;
  target?: string;
  type?: 'button';
}

type Child = Node | string | null;

type TagName<Selector extends string> = Selector extends `${infer Before}#${string}`
  ? TagName<Before>
  : Selector extends `${infer Before}.${string}`
    ? TagName<Before>
    : Selector;
type ElementOf<Selector extends string> =
  TagName<Selector> extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[TagName<Selector>] : HTMLElement;

/** `el('button.disc#back', { 'aria-label': 'Back' }, child)`. Attributes that are null, undefined or false are left out. */
export function el<Selector extends string>(
  selector: Selector,
  attributes: Attributes = {},
  children: Child | readonly Child[] = [],
): ElementOf<Selector> {
  const [tag = 'div', ...marks] = selector.split(/(?=[.#])/);
  const element = document.createElement(tag);
  for (const mark of marks) {
    if (mark.startsWith('.')) element.classList.add(mark.slice(1));
    else element.id = mark.slice(1);
  }
  for (const [name, value] of Object.entries(attributes)) {
    if (typeof value === 'function') element.addEventListener(name.slice(2), value as EventListener);
    else if (value === true) element.setAttribute(name, '');
    else if (value !== null && value !== undefined && value !== false) element.setAttribute(name, String(value));
  }
  const nodes = [children].flat() as Child[];
  element.replaceChildren(...nodes.filter(node => node !== null));
  return element as ElementOf<Selector>;
}

/** The control for everything that has no object of its own: a small enamel disc with a sign on it. */
export function disc(icon: IconName, label: string, onclick: () => void): HTMLButtonElement {
  return el('button.disc', { type: 'button', 'aria-label': label, onclick }, createIcon(icon));
}

/** The same disc as a link. */
export function discLink(icon: IconName, label: string, href: string): HTMLAnchorElement {
  return el('a.disc', { href, 'aria-label': label }, createIcon(icon));
}

/** What a tapped thing says: one value and one short line, like `tag('8.35', '7:29 PM', 'drop')`. Never a sentence. */
export function tag(value: string, note?: string, icon?: IconName): HTMLSpanElement {
  return el('span.tag', { role: 'status' }, [
    icon ? createIcon(icon) : null,
    el('b', {}, value),
    note === undefined ? null : el('span', {}, note),
  ]);
}

/** Tells screen readers what just changed. */
export function say(text: string): void {
  document.getElementById('say')!.textContent = text;
}

/** Keys held with a modifier belong to the browser. Option and Tab do not: they walk through the links in Safari. */
export function isShortcut({ metaKey, ctrlKey, altKey, key }: KeyboardEvent): boolean {
  return metaKey || ctrlKey || (altKey && key !== 'Tab');
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/** True when the visitor asked for less motion: everything jumps to where it would end. */
export function isStill(): boolean {
  return reducedMotion.matches;
}

export function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

export function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No 2D canvas');
  return context;
}

/** Resolves once the picture can be drawn without a hitch. */
export async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/** Resolves once a canvas can use the font. If it cannot be fetched, the canvas does with the next best one. */
export async function loadFont(font: string): Promise<void> {
  await document.fonts.load(font).catch(() => {});
}
