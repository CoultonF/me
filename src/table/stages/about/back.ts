/* The portrait, name card, stickers, pencil sketches and printer's credits. */
import { ABOUT, LINKS, NAME, ROLE } from '../../about-copy';
import type { Day } from '../../day';
import { context2d, createCanvas, el } from '../../dom';
import { createIcon } from '../../icons';

const sketches = [
  {
    name: 'Cooking',
    quote: 'I love to cook',
    colour: '#c65d39',
    wash: 'M8 21 Q15 23 33 21 L31 32 Q23 37 11 33Z',
    ink: 'M8 20 Q12 22 33 20 L32 31 Q30 36 12 33 Q9 32 8 20 M7 19 Q10 15 21 15 Q30 15 34 19 M17 15 Q15 11 20 12 Q24 12 22 15 M8 23 Q1 21 4 25 L9 26 M33 22 Q40 20 37 24 L33 25 M14 11 C9 8 17 7 13 3 M22 9 C19 6 25 5 22 2 M29 13 Q27 11 30 8 M13 25 L14 30 M16 29 L16 31',
  },
  {
    name: 'Tech projects',
    quote: 'dive deep into tech side projects',
    colour: '#3b786b',
    wash: 'M5 12 L34 11 L35 29 L5 31Z',
    ink: 'M5 7 Q20 6 35 7 L36 31 Q26 30 5 32 Q4 22 5 7 M5 13 L35 12 M9 10h.5 M13 10h.5 M17 10h.5 M11 17 L17 21 L11 26 M20 25 L28 25 M4 34 L24 33',
  },
  {
    name: 'Outdoors',
    quote: 'get active in the outdoors',
    colour: '#547d94',
    wash: 'M2 31 L15 12 L24 20 L29 16 L39 31Z',
    ink: 'M2 32 Q7 25 15 10 L26 29 M21 21 L28 13 Q34 23 39 30 M9 20 L15 17 L17 20 L19 17 M25 19 L29 21 L31 18 M13 24 L9 29 M16 24 L12 31 M6 33 Q15 31 35 32 M25 9 Q21 9 22 6 C23 2 31 6 25 9Z M33 10 L36 8',
  },
  {
    name: 'Type-one diabetes',
    quote: 'I am a type-one diabetic',
    colour: '#428899',
    wash: 'M20 6 C16 14 7 20 10 28 C13 37 31 35 31 24 Q30 18 20 6Z',
    ink: 'M20 4 C17 12 7 20 10 27 C13 37 31 36 31 24 Q30 17 20 5 M14 24 Q13 29 18 30 M27 24 L24 29 M34 12 L37 9 M34 16 L39 15',
  },
];

function sketch({ name, colour, wash, ink }: (typeof sketches)[number]) {
  const canvas = createCanvas(140, 140);
  canvas.setAttribute('aria-hidden', 'true');
  const g = context2d(canvas);
  g.scale(3.5, 3.5);
  g.lineJoin = g.lineCap = 'round';
  g.globalAlpha = 0.65;
  g.fillStyle = colour;
  g.fill(new Path2D(wash));
  const pencil = new Path2D(ink);
  g.strokeStyle = '#372a27';
  g.globalAlpha = 0.94;
  g.lineWidth = 1.7;
  g.stroke(pencil);
  g.translate(0.8, 0.55);
  g.globalAlpha = 0.4;
  g.lineWidth = 0.8;
  g.stroke(pencil);
  return el('button.sketch', { type: 'button', 'aria-label': name, 'aria-pressed': 'false' }, canvas);
}

function link(href: string, label?: string) {
  const anchor = el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label ? el('span', {}, label) : null);
  anchor.draggable = false;
  return anchor;
}

function sticker(id: keyof typeof LINKS, label: string) {
  const anchor = link(LINKS[id]);
  anchor.setAttribute('aria-label', label);
  anchor.classList.add('sticker', id);
  if (id === 'loop') anchor.appendChild(createIcon('drop'));
  anchor.appendChild(createIcon(id));
  return anchor;
}

function nameCard() {
  const angles = [1, -3, 2, -1, 2, 0, -2];
  const offsets = [0, 0.018, -0.022, 0.005, -0.014];
  const letters = [...NAME].map((letter, i) => {
    const transform = `rotate(${angles[i % angles.length]}deg) translateY(${offsets[i % offsets.length]}em)`;
    return el('span', { style: `transform:${transform}` }, letter === ' ' ? '\u00a0' : letter);
  });
  const name = el('strong', { 'aria-label': NAME, role: 'heading', 'aria-level': 2 }, letters);
  return el('div.label', {}, [name, el('span', {}, ROLE)]);
}

export function summary() {
  return el('div.vh', {}, [
    el(
      'p',
      {},
      'A framed mountain print. On the back are a photo, three stickers with links, four pencil sketches that reveal quotes from Coulton, and map and terrain credits.',
    ),
    ...ABOUT.map(text => el('p', {}, text)),
  ]);
}

export function createBack(day: Day, portrait: HTMLImageElement, paint: HTMLCanvasElement) {
  portrait.alt = NAME;
  portrait.draggable = false;
  const board = el(
    'button.board',
    { type: 'button', 'aria-label': 'Turn the frame over to see the mountain print' },
    paint,
  );
  const note = el('div.quote', { role: 'status' });
  const marks = sketches.map(sketch);
  const credits = el('div.credits', {}, [
    link('https://www.openstreetmap.org/copyright', 'Map © OpenStreetMap contributors'),
    link('https://github.com/tilezen/joerd/blob/master/docs/attribution.md', 'Terrain by Mapzen'),
  ]);
  const reverse = el('div.reverse', {}, [
    board,
    el('div.photo', {}, [portrait, el('i'), el('i')]),
    nameCard(),
    sticker('github', `${NAME} on GitHub`),
    sticker('linkedin', `${NAME} on LinkedIn`),
    sticker('loop', 'Tidepool Loop'),
    el('div.drawings', {}, marks),
    note,
    credits,
  ]);

  let timer = 0;
  function clear() {
    clearTimeout(timer);
    for (const mark of marks) mark.setAttribute('aria-pressed', 'false');
    note.textContent = '';
  }
  function listen(signal: AbortSignal) {
    marks.forEach((mark, i) => {
      mark.addEventListener(
        'click',
        () => {
          const pressed = mark.getAttribute('aria-pressed') === 'true';
          clear();
          if (pressed) return;
          mark.setAttribute('aria-pressed', 'true');
          note.textContent = sketches[i]!.quote;
          day.play('page', 0.25);
          timer = window.setTimeout(clear, 5000);
        },
        { signal },
      );
    });
  }
  return { reverse, board, clear, listen };
}
