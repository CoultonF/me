/* An object on the table opens into a close-up, and Back puts it down again. */
import type { Day, StageId } from './day';
import { disc, discLink, el, isShortcut, isStill, say } from './dom';
import type { Box, Stage } from './stage';
import { isStageId, STAGES, type StageEntry } from './stages';

export interface HostEvents {
  /** The object's button on the table, or null when it is not there right now. */
  doorOf(id: StageId): HTMLElement | null;
  /** A close-up opened (with where it came from) or closed. */
  changed(open: { entry: StageEntry; box: Box | null } | null): void;
  /** A close-up still has to be fetched, or null when that is over. */
  waiting(id: StageId | null): void;
  /** Its data or its code could not be fetched. */
  failed(id: StageId): void;
}

export interface Host {
  readonly openStage: StageId | null;
  isShown(id: StageId): boolean;
  open(id: StageId, options?: { sub?: string; door?: HTMLElement }): Promise<void>;
  tick(): void;
  close(): void;
  /** Fetches a close-up ahead of time. */
  prepare(id: StageId): void;
  /** Opens what the address asks for. */
  route(): void;
  setAddress(id: StageId, sub: string): void;
}

interface BuiltStage {
  readonly id: StageId;
  readonly entry: StageEntry;
  readonly stage: Stage;
  readonly dialog: HTMLElement;
  readonly root: HTMLElement;
  readonly backButton: HTMLElement;
  /** What moves while it opens or closes. */
  animations: Animation[];
  box: Box | null;
}

/** A tap that was made this soon after an opening was meant for the table: it is the second half of a double tap. */
const DOUBLE_TAP = 480;

function boxOf(element: HTMLElement | null): Box | null {
  if (!element?.isConnected) return null;
  const box = element.getBoundingClientRect();
  return box.width > 0 ? box : null;
}

/** The browser has gone back by then, or never will. */
const BACK_MILLISECONDS = 1000;

/** A tab that opens in the background can be without a size until someone looks at it. */
const hasSize = () => innerWidth > 0 && innerHeight > 0;

/** What follows the # in the address bar. A mangled address leads to the table. */
function readAddress(): string {
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch {
    return '';
  }
}

export function createHost(container: HTMLElement, day: Day, events: HostEvents): Host {
  const loading = new Map<StageId, Promise<BuiltStage>>();
  const built = new Map<StageId, BuiltStage>();
  let current: BuiltStage | null = null;
  let leaving: BuiltStage | null = null;
  /** What the focus goes back to. */
  let door: HTMLElement | null = null;
  /** Goes up with every opening and closing, so a slow fetch can tell that it is no longer wanted. */
  let turn = 0;
  let finishLeaving: (() => void) | null = null;
  let calmUntil = 0;
  let swallowClick = false;
  /** The browser's Back leads from this close-up to the table. */
  let madeHistory = false;
  /** The browser is still on its way back to the table's address. Until it is there nothing else may open. */
  let goingBack: Promise<void> | null = null;
  let arrive: (() => void) | null = null;

  function build(id: StageId, stage: Stage): BuiltStage {
    const entry = STAGES[id];
    const root = el('div.inside');
    const backButton = disc('back', 'Back to the table', () => {
      if (!stage.back?.()) close();
    });
    backButton.classList.add('back');
    const more = entry.more && discLink('chart', entry.more.label, entry.more.href);
    more?.classList.add('more');
    const dialog = el(
      `section.stage#stage-${id}`,
      { role: 'dialog', 'aria-modal': 'true', 'aria-label': `${entry.object}: ${entry.name}`, tabindex: -1 },
      [root, backButton, more],
    );
    dialog.style.visibility = 'hidden';
    container.appendChild(dialog);
    stage.mount(root);
    dialog.hidden = true;
    dialog.style.visibility = '';
    const result: BuiltStage = { id, entry, stage, dialog, root, backButton, animations: [], box: null };
    built.set(id, result);
    return result;
  }

  function load(id: StageId): Promise<BuiltStage> {
    let result = loading.get(id);
    if (!result) {
      result = STAGES[id]
        .load()
        .then(({ createStage }) => createStage(day))
        .then(stage => build(id, stage));
      loading.set(id, result);
      // The next tap may try again
      result.catch(() => loading.delete(id));
    }
    return result;
  }

  function stopAnimations(target: BuiltStage) {
    for (const animation of target.animations) animation.cancel();
    target.animations = [];
  }

  /** The round opening. It cuts the picture only: Back stands there from the first moment. */
  function iris(target: BuiltStage, direction: 'in' | 'out'): number {
    stopAnimations(target);
    if (isStill()) return 0;
    const { box, root, backButton } = target;
    const x = box ? box.x + box.width / 2 : innerWidth / 2;
    const y = box ? box.y + box.height / 2 : innerHeight * 0.6;
    const small = box ? Math.max(24, Math.min(box.width, box.height) * 0.42) : 40;
    const large = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 4;
    const circles = [small, large].map(radius => `circle(${radius}px at ${x}px ${y}px)`);
    if (direction === 'in') {
      target.animations = [
        backButton.animate({ opacity: [0, 1] }, 150),
        root.animate(
          { clipPath: circles, opacity: [0, 1, 1], offset: [0, 0.18, 1] },
          { duration: 620, easing: 'cubic-bezier(.3,.05,.15,1)' },
        ),
      ];
      return 620;
    }
    target.animations = [
      backButton.animate({ opacity: [1, 0] }, { duration: 170, fill: 'forwards' }),
      root.animate(
        { clipPath: circles.reverse(), opacity: [1, 1, 0], offset: [0, 0.8, 1] },
        { duration: 420, easing: 'cubic-bezier(.6,0,.7,.4)', fill: 'forwards' },
      ),
    ];
    return 420;
  }

  /** `now` when another close-up takes its place: then there is no way out to watch. */
  function putAway(target: BuiltStage, now: boolean) {
    const home = now ? null : boxOf(door);
    if (home) {
      target.box = home;
      target.stage.home?.(home);
    }
    target.dialog.inert = true;
    let wait = target.stage.close(now);
    if (!now && !target.entry.ownEntrance) wait = Math.max(wait, iris(target, 'out'));

    finishLeaving?.();
    let timer = 0;
    leaving = target;
    finishLeaving = () => {
      clearTimeout(timer);
      finishLeaving = null;
      leaving = null;
      target.dialog.hidden = true;
      stopAnimations(target);
    };
    if (now || isStill() || wait === 0) finishLeaving();
    else timer = window.setTimeout(finishLeaving, wait);
  }

  function show(target: BuiltStage, sub: string, from: HTMLElement | null) {
    const { id, entry, stage, dialog } = target;
    finishLeaving?.();
    if (current) {
      day.visit(null);
      putAway(current, true);
    }
    door = from ?? events.doorOf(id);
    current = target;
    dialog.hidden = false;
    dialog.inert = false;
    if (from) calmUntil = performance.now() + DOUBLE_TAP;
    document.documentElement.dataset.stage = id;
    document.documentElement.classList.toggle('covered', entry.covers);
    target.box = boxOf(from);
    events.changed({ entry, box: target.box });
    if (!entry.ownEntrance) iris(target, 'in');
    stage.open({ from: target.box, sub });
    dialog.focus({ preventScroll: true });
    say(`${entry.object}. ${entry.name}.`);
    setAddress(id, sub, from !== null);
  }

  async function open(id: StageId, options: { sub?: string; door?: HTMLElement } = {}): Promise<void> {
    const { sub = '', door: from } = options;
    if (current?.id === id) {
      turn++;
      current.stage.route?.(sub);
      setAddress(id, sub);
      return;
    }
    const mine = ++turn;
    let target = built.get(id);
    if (!target) {
      events.waiting(id);
      try {
        target = await load(id);
      } catch (error) {
        console.error(error);
        if (mine === turn) {
          events.waiting(null);
          events.failed(id);
        }
        return;
      }
      if (mine !== turn) return;
      events.waiting(null);
    }
    await goingBack;
    while (!hasSize()) await new Promise(done => addEventListener('resize', done, { once: true }));
    if (mine !== turn) return;
    if (target.stage.snapshot && target.stage.snapshot !== day.dial) {
      if (leaving === target) finishLeaving?.();
      target.stage.dispose?.();
      target.dialog.remove();
      built.delete(id);
      loading.delete(id);
      return open(id, options);
    }
    show(target, sub, from ?? null);
  }

  function close() {
    turn++;
    events.waiting(null);
    if (!current) return;
    const target = current;
    current = null;
    delete document.documentElement.dataset.stage;
    document.documentElement.classList.remove('covered');
    day.visit(null);
    putAway(target, false);
    events.changed(null);
    if (door?.isConnected) door.focus({ preventScroll: true });
    door = null;
    if (madeHistory) goBack();
    else if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    madeHistory = false;
  }

  function goBack() {
    goingBack = new Promise(done => {
      const timer = setTimeout(() => arrive?.(), BACK_MILLISECONDS);
      arrive = () => {
        clearTimeout(timer);
        goingBack = arrive = null;
        done();
      };
    });
    history.back();
  }

  function setAddress(id: StageId, sub: string, fromTable = false) {
    const address = sub ? `${id}/${sub}` : id;
    if (readAddress() === address) return;
    if (fromTable) {
      history.pushState(null, '', `#${address}`);
      madeHistory = true;
    } else history.replaceState(null, '', `#${address}`);
  }

  function route() {
    const wasGoingBack = goingBack !== null;
    arrive?.();
    const [id = '', ...sub] = readAddress().split('/');
    if (isStageId(id)) void open(id, { sub: sub.join('/') });
    else if (!wasGoingBack) {
      // The browser's Back brought us here, so there is nothing left to go back over
      madeHistory = false;
      close();
    }
  }

  // Swallows the second tap of a double tap. What counts is when it was made: a slow phone may only get round to it
  // later. Back always works, and long after an opening nothing is swallowed, whatever clock the browser stamps on it.
  function hush(event: MouseEvent) {
    const made = event.timeStamp || performance.now();
    if (performance.now() > calmUntil + 2500) {
      swallowClick = false;
      return;
    }
    if (event.type === 'pointerdown') swallowClick = made < calmUntil;
    if (!swallowClick && made >= calmUntil) return;
    const fromKeyboard = event.type === 'click' && event.detail === 0;
    if (fromKeyboard || (event.target instanceof Element && event.target.closest('.back'))) return;
    event.stopPropagation();
    event.preventDefault();
    if (event.type === 'click') swallowClick = false;
  }
  container.addEventListener('pointerdown', hush, true);
  container.addEventListener('click', hush, true);

  function keepFocusInside(event: KeyboardEvent, dialog: HTMLElement) {
    const stops = [...dialog.querySelectorAll<HTMLElement>('a[href], button:enabled, [tabindex="0"]')].filter(
      stop => stop.offsetParent !== null && getComputedStyle(stop).visibility !== 'hidden',
    );
    const at = stops.findIndex(stop => stop === document.activeElement);
    const atEnd = event.shiftKey ? at <= 0 : at === stops.length - 1;
    if (!atEnd) return;
    event.preventDefault();
    stops.at(event.shiftKey ? -1 : 0)?.focus();
  }

  addEventListener(
    'keydown',
    event => {
      // A key that is held down presses once
      if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (!current || isShortcut(event)) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!current.stage.back?.()) close();
      } else if (current.stage.key(event)) {
        event.preventDefault();
        event.stopPropagation();
      } else if (event.key === 'Tab') keepFocusInside(event, current.dialog);
    },
    true,
  );

  let resizing = 0;
  addEventListener('resize', () => {
    cancelAnimationFrame(resizing);
    resizing = requestAnimationFrame(() => {
      if (!hasSize()) return;
      for (const { dialog, stage } of built.values()) if (!dialog.hidden) stage.resize();
    });
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && hasSize()) current?.stage.resize();
  });
  addEventListener('hashchange', route);

  return {
    get openStage() {
      return current?.id ?? null;
    },
    isShown: id => current?.id === id || leaving?.id === id,
    open,
    tick: () => current?.stage.tick?.(),
    close,
    prepare: id => {
      load(id).catch(() => {});
    },
    route,
    setAddress,
  };
}
