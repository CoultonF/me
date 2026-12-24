/** Text measurement, and the choice of which axis labels fit. */

interface Size {
  width: number;
  height: number;
}

const sizes = new Map<string, Size>();
let ruler: HTMLSpanElement | undefined;

/** The size of `text` in the page's font. Without `fontSize`, also at the page's font size. */
function textSize(text: string, fontSize?: number): Size {
  const key = `${fontSize ?? ''}|${text}`;
  const known = sizes.get(key);
  if (known) return known;
  if (!ruler?.isConnected) {
    ruler = document.createElement('span');
    ruler.ariaHidden = 'true';
    ruler.style.cssText = 'position:absolute;top:-20000px;left:0;white-space:pre';
    document.body.appendChild(ruler);
  }
  ruler.style.fontSize = fontSize === undefined ? '' : `${fontSize}px`;
  ruler.textContent = text;
  const { width, height } = ruler.getBoundingClientRect();
  const size = { width, height };
  sizes.set(key, size);
  return size;
}

export interface Tick {
  /** Position along the axis, in pixels from the left or top of the chart. */
  at: number;
  text: string;
}

export interface Label extends Tick {
  /** Where to write the text. Differs from `at` when the text would otherwise leave the chart. */
  textAt: number;
}

const LABEL_GAP = 5;

export interface LabelFit {
  side: 'width' | 'height';
  /** Size of the whole chart along the axis. */
  length: number;
  fontSize?: number | undefined;
  /** Keep the first and last label and thin out between them, instead of thinning out from the last one. */
  keepEnds: boolean;
}

/** Drops the labels that would run into each other. The outermost label moves inwards if it would leave the chart. */
export function visibleLabels(ticks: Tick[], { side, length, fontSize, keepEnds }: LabelFit): Label[] {
  // Work with the distance along the axis, so that vertical axes, which count upwards, need no special case.
  const backwards = ticks.length > 1 && ticks[1]!.at < ticks[0]!.at;
  const flip = (position: number) => (backwards ? length - position : position);
  const last = ticks.length - 1;
  const order = [...ticks.keys()].reverse();
  if (keepEnds) order.push(...order.splice(1).reverse());

  const shown: Label[] = [];
  let start = 0;
  let end = length;
  for (const i of order) {
    const tick = ticks[i]!;
    let position = flip(tick.at);
    // Measuring is slow, so leave out the ticks that already lie under a placed label first.
    if (position < start || position > end) continue;
    const half = textSize(tick.text, fontSize)[side] / 2;
    if (i === last) position = Math.min(position, length - half);
    else if (keepEnds && i === 0) position = Math.max(position, half);
    if (position - half < start || position + half > end) continue;
    shown.push({ ...tick, textAt: flip(position) });
    if (keepEnds && i !== last) start = position + half + LABEL_GAP;
    else end = position - half - LABEL_GAP;
  }
  return shown;
}

/**
 * Breaks a label into lines that fit `width`. It measures at the page's font size rather than the label's, as Recharts
 * does; the y axes rely on this to put a unit such as "kcal" on its own line.
 */
export function wrapLabel(text: string, width: number): string[] {
  const space = textSize('\u00a0').width;
  const lines: { text: string; width: number }[] = [];
  for (const word of text.split(/ +/)) {
    const wordWidth = textSize(word).width;
    const line = lines.at(-1);
    if (line && line.width + wordWidth + space < width) {
      line.text += ` ${word}`;
      line.width += wordWidth + space;
    } else {
      lines.push({ text: word, width: wordWidth });
    }
  }
  return lines.map((line) => line.text);
}
