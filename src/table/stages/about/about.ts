/* A framed print that rises off the table and turns over in the hand. */
import portraitUrl from '@/assets/profile.jpg?url';
import { NAME } from '../../about-copy';
import type { Day } from '../../day';
import { el, isStill, loadImage } from '../../dom';
import { createLoop } from '../../loop';
import { ease, lerp } from '../../math';
import type { Box, Stage } from '../../stage';
import { createPaint, HEIGHT, WIDTH } from './art';
import printUrl from './art/frame.webp?url';
import { createBack, summary } from './back';
import './about.css';

interface Motion {
  start: number;
  end: number;
  time: number;
  ms: number;
}

interface Hand {
  id: number;
  x: number;
  startAngle: number | null;
}

export async function createStage(day: Day): Promise<Stage> {
  const [print, portrait] = await Promise.all([loadImage(printUrl), loadImage(portraitUrl)]);
  const paint = createPaint(print);
  const shade = el('div.shade');
  const glint = el('i');
  const front = el('button.print', { type: 'button', 'aria-label': `Turn the mountain print over to see ${NAME}` }, [
    paint.front,
    el('span.glass', {}, glint),
  ]);
  const back = createBack(day, portrait, paint.back);
  const frame = el('div.frame', {}, [front, back.reverse, paint.left, paint.right, el('div.top'), el('div.bottom')]);
  let stage: HTMLElement;
  let width = 0;
  let origin: Box | null = null;
  let lift = 0;
  let angle = 0;
  let spin: Motion | null = null;
  let pickup: Motion | null = null;
  let hand: Hand | null = null;
  let listeners: AbortController;
  let dragged = false;
  let autoTimer = 0;
  let lightTimer = 0;

  function light() {
    clearTimeout(lightTimer);
    if (day.openStage !== 'about' || document.hidden) return;
    paint.light(frame, day.light());
    lightTimer = window.setTimeout(light, 1000);
  }

  function showBack(turned: boolean) {
    if (front.inert === turned && back.reverse.inert !== turned) return;
    const active = document.activeElement;
    const transfer = (turned ? front : back.reverse).contains(active) && active?.matches(':focus-visible');
    front.inert = turned;
    back.reverse.inert = !turned;
    if (transfer) (turned ? back.board : front).focus({ preventScroll: true });
  }

  function pose() {
    const radians = (angle * Math.PI) / 180;
    const mid = Math.abs(Math.sin(radians));
    const x = origin ? origin.x + origin.width / 2 : innerWidth * 0.5;
    const y = origin ? origin.y + origin.height / 2 : innerHeight * 0.64;
    const resting = 1 - lift;
    const initial = origin ? Math.min(origin.width, (origin.height * WIDTH) / HEIGHT) / width : 0.13;
    // Pull away a little halfway round to keep the near rail in view.
    const scale = lerp(initial, 1 - mid * 0.115, lift);
    const yaw = angle + 5.5 + 10 * resting;
    const tilt = -2.65 * Math.cos(radians) - 4 * mid;
    frame.style.transform = `translate3d(${(x - innerWidth * 0.5) * resting}px,${(y - innerHeight * 0.5) * resting}px,0)
      scale3d(${scale},${scale},${scale}) rotateZ(${tilt}deg) rotateX(${-3.5 - 7 * resting}deg) rotateY(${yaw}deg)`;
    shade.style.opacity = String(lift);
    glint.style.transform = `translateX(${Math.sin(radians) * 195}%) skewX(-21deg)`;
    front.style.setProperty('--turn-shade', String(mid * 0.28));
    showBack(Math.cos((yaw * Math.PI) / 180) < 0);
  }

  const loop = createLoop(
    (_, now) => {
      if (pickup) {
        const progress = ease((now - pickup.time) / pickup.ms);
        lift = lerp(pickup.start, pickup.end, progress);
        if (progress === 1) pickup = null;
      }
      if (spin) {
        const progress = ease((now - spin.time) / spin.ms);
        angle = lerp(spin.start, spin.end, progress);
        if (progress === 1) {
          spin = null;
          angle %= 360;
        }
      }
      pose();
      return !!(spin || pickup);
    },
    () => day.isShown('about'),
  );

  function settle(end: number, ms: number) {
    clearTimeout(autoTimer);
    back.clear();
    if (isStill() || Math.abs(end - angle) < 1) {
      spin = null;
      angle = end % 360;
      pose();
    } else {
      spin = { start: angle, end, time: performance.now(), ms };
      loop.wake();
    }
  }

  function flip(direction: number, ms = 780) {
    if (hand) return;
    const end = spin ? spin.end - Math.sign(spin.end - angle) * 180 : (Math.round(angle / 180) + direction) * 180;
    day.play('flip', 0.36);
    settle(end, ms);
  }

  function start(event: PointerEvent) {
    if (hand || !event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
    dragged = false;
    clearTimeout(autoTimer);
    const target = event.target.closest('a,button') ?? frame;
    target.setPointerCapture(event.pointerId);
    hand = { id: event.pointerId, x: event.clientX, startAngle: null };
  }

  function move(event: PointerEvent) {
    if (!hand || hand.id !== event.pointerId) return;
    const dx = event.clientX - hand.x;
    if (hand.startAngle === null) {
      if (Math.abs(dx) < 6) return;
      hand.startAngle = angle;
      dragged = true;
      frame.setPointerCapture(event.pointerId);
      spin = null;
      back.clear();
    }
    if (!isStill()) {
      angle = hand.startAngle + (dx / width) * 232;
      loop.wake();
    }
  }

  function release(event: PointerEvent) {
    if (!hand || hand.id !== event.pointerId) return;
    const { x, startAngle } = hand;
    hand = null;
    if (startAngle === null) return;
    const dx = event.clientX - x;
    let end = Math.round(angle / 180) * 180;
    if (event.type === 'pointerup' && Math.abs(dx) > width * 0.14 && Math.round(startAngle / 180) === end / 180) {
      end += Math.sign(dx) * 180;
    }
    settle(end, 385);
  }

  function lose(event: PointerEvent) {
    // A drag hands the pointer from the thing under it to the frame, which loses nothing.
    if (event.target === frame || hand?.startAngle === null) release(event);
  }

  function click(event: MouseEvent) {
    if (dragged && event.detail) {
      event.stopPropagation();
      event.preventDefault();
      return;
    }
    if (event.target instanceof Element && event.target.closest('a,.sketch')) return;
    // On the back only the rim turns the frame. Leave room to handle the scraps.
    if (event.detail && front.inert) {
      const rect = back.board.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      if (x > 0.13 && x < 0.87 && y > 0.11 && y < 0.92) return;
    }
    flip(1);
  }

  function resize() {
    width = Math.min(innerWidth * 0.842, innerHeight * 0.65, 590);
    if (innerWidth < 600 && innerHeight > innerWidth) width = Math.min(width, (innerHeight - 148) * 0.72);
    // A hundred units of the print make 1em: far too large for a visitor's smallest font size to change it.
    stage.style.fontSize = `${(100 * width) / WIDTH}px`;
    pose();
    light();
  }

  return {
    mount(root) {
      stage = root;
      root.replaceChildren(shade, frame, summary());
    },
    open({ from }) {
      loop.stop();
      spin = pickup = null;
      dragged = false;
      origin = from;
      const still = isStill();
      angle = still ? 180 : 0;
      lift = still ? 1 : 0;
      resize();
      listeners = new AbortController();
      const { signal } = listeners;
      back.listen(signal);
      frame.addEventListener('pointerdown', start, { signal });
      frame.addEventListener('pointermove', move, { signal });
      frame.addEventListener('pointerup', release, { signal });
      frame.addEventListener('pointercancel', release, { signal });
      frame.addEventListener('lostpointercapture', lose, { signal });
      frame.addEventListener('click', click, { capture: true, signal });
      if (!still) {
        pickup = { start: 0, end: 1, time: performance.now(), ms: 520 };
        loop.wake();
        autoTimer = window.setTimeout(() => flip(-1, 1110), 1380);
      }
    },
    home(box) {
      origin = box;
    },
    close(now) {
      listeners.abort();
      clearTimeout(autoTimer);
      clearTimeout(lightTimer);
      hand = null;
      back.clear();
      loop.stop();
      if (now || isStill()) return 0;
      pickup = { start: lift, end: 0, time: performance.now(), ms: 395 };
      settle(Math.round(angle / 360) * 360, 370);
      loop.wake();
      return 400;
    },
    resize,
    key(event) {
      if (event.key === 'Enter' && event.target instanceof Element && event.target.closest('a,.sketch,.back'))
        return false;
      if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Enter'].includes(event.key)) return false;
      if (!event.repeat) flip(event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1);
      return true;
    },
  };
}
