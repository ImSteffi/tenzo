// The scroll stops only at whole steps: the hero, the 69%, the virtual showings with the tour, the photos, the phone with the
// walk, the phone beside the computer with the form. One scroll (or one swipe) goes to the next one. A new scroll is never lost, also
// when the page is still on its way, and a wheel that is kept turning goes on too, once the step has been seen. On a touchpad one
// stroke of the fingers is one step, however long it is. The photos are left only once they have all been taken: a scroll before
// that takes the rest of them quickly, and then goes on.
// After that it scrolls freely.

type Lenis = {
  targetScroll: number;
  isStopped: boolean;
  scrollTo(y: number, options: { duration?: number; immediate?: boolean; lock?: boolean; force?: boolean; easing?: (t: number) => number; onComplete?: () => void }): void;
};

/** A stop is a stretch of the scroll over which the page looks the same. It is come to at the near end and left from the far one. */
type Stop = [from: number, to: number];

/** Where the photo steps are among the stops: after the hero, the 69% and the showings. */
const PHOTOS = 3, WALK = 4, SHARE = 5;

/** The stops in the photo steps, as shares of their scroll (components/ScanStory: three steps of a third each). The photos
    are taken by the clock, not by the scroll, so their whole step is one stop. The walk's is where the phone is at its
    largest: on either side of it every bit of the scroll moves something, so the whole way there is the animation. */
const rests: Stop[] = [[0.01, 0.333], [0.437, 0.53], [1, 1]];
/** Seconds to each stop, the hero's first: going down, and coming back up. */
const seconds = [0.6, 1.1, 0.8, 0.7, 1.2, 1.9, 0.7];
const back = [1.1, 0.8, 0.7, 1, 1.6, 0.7, 1];
/** One scroll by hand is several turns of the wheel with short rests between them. Within this long (ms) after a step has
    started, they still belong to the scroll that started it; after it, a rest this short (ms) already makes a new one. */
const oneScroll = 1300, shortRest = 250;
/** A rest this long (ms) makes a new scroll at any time. */
const longRest = 400;
/** A wheel that never rests goes on once the step it came to has been seen for this long (ms). */
const seen = 700;
/** The photos (2.4 s, and up to 1.5 s for their film to load) are waited for this long (ms) at most, should they come slowly or never. */
const patience = 10000;
/** Once they are all taken, they are looked at for this long (ms) before a scroll goes on. */
const look = 350;
/** The same, when they were taken quickly because of a scroll. */
const quickLook = 150;
/** At the photos and the walk the strokes of one long scroll must not add up to two: a new one counts only once the step has
    been there for this long (ms), and a wheel that never rests after the second time. */
const settled = 1000, keptTurning = 1800;

/** On a touchpad: this long (ms) without moving makes a new stroke, and one counts once it has moved this far (px). */
const lifted = 200, moved = 12;

/** Tells the strokes of the fingers on a touchpad apart. One stroke is a long row of small moves, which runs on by itself, ever
    slower, after the fingers are lifted. A new one begins after a rest, where that run is cut off (the fingers are down again),
    or where it has become slow and then clearly faster. Says true once for every stroke. */
function strokes() {
  let last = -1e9, speed = 0, peak = 0, low = 0, run = 0, way = 0, counted = false;
  return (e: WheelEvent) => {
    const gap = e.timeStamp - last, size = Math.abs(e.deltaY), now = size / Math.min(2 * lifted, Math.max(8, gap));
    last = e.timeStamp;
    // A page that was busy hears of several moves as one: late, but as fast as before. That is not a rest.
    const late = gap < 2 * lifted && speed > 0.3 && now > 0.5 * speed;
    const cut = gap > 50 && speed > 0.3 && now < 0.2 * speed;
    const begins = Math.sign(e.deltaY) !== way || (gap > lifted && !late) || cut;
    way = Math.sign(e.deltaY);
    speed = begins ? now : speed + (now - speed) * 0.4;
    if (begins || (counted && low < 0.35 * peak && speed > 2.5 * low + 0.2)) {
      run = 0;
      counted = false;
      peak = low = speed;
    }
    if (speed > peak) peak = low = speed;
    low = Math.min(low, speed);
    run += size;
    if (counted || run < moved) return false;
    return (counted = true);
  };
}

/** Off at once, as the wheel has already been turned, and to a soft stop. */
const smooth = (t: number) => 1 - (1 - t) ** 3;
/** Between the photo steps the pictures start and stop softly by themselves (ScanStory), so there the scroll is even. */
const even = (t: number) => t;
/** To the last step the phone moves in the first third of the way, and the computer and the button come in the rest: half the
    time for each. The other way round going back. */
const toShare = (t: number) => (t < 0.5 ? 0.64 * t : 1 - 1.36 * (1 - t));
const fromShare = (t: number) => 1 - toShare(1 - t);
const within = (stop: Stop | undefined, y: number) => !!stop && y >= stop[0] - 3 && y <= stop[1] + 3;

export function snapScroll(page: Window) {
  const doc = page.document;
  const lenisOf = () => (page as Window & { __lxLenis?: Lenis | null }).__lxLenis;
  let busy = false, going = true, until = 0, at = -1, restY = 0, started = 0, lastWheel = 0, lastDelta = 0, lastY = page.scrollY, down = true, touching = false, swiped = false, timer = 0, arrived = 0, level = 0, takenAt = 0, watching = 0, ahead = false, pad = false, notch = 0, notches = 0;
  const stroke = strokes();

  /** A scroll while the photos are being taken: the rest are taken quickly (components/ScanStory), and then the page goes on. */
  const hurry = (on: boolean) => {
    ahead = on;
    const steps = doc.querySelector<HTMLElement>(".lx-chapters");
    if (on) steps?.setAttribute("data-hurry", "true");
    else steps?.removeAttribute("data-hurry");
  };

  const stops = (): Stop[] => {
    const buyers = doc.querySelector<HTMLElement>("#abroad"), tour = doc.querySelector<HTMLElement>(".lx-demo"), steps = doc.querySelector<HTMLElement>(".lx-chapters");
    if (!buyers || !tour || !steps) return [];
    const topOf = (el: HTMLElement) => el.getBoundingClientRect().top + page.scrollY;
    /** In the middle of the screen, or from its top where it is taller than that. */
    const middle = (el: HTMLElement) => Math.round(topOf(el) - Math.max(0, (page.innerHeight - el.offsetHeight) / 2));
    const margin = parseFloat(page.getComputedStyle(tour).scrollMarginTop) || 0;
    // The showings' title, the buyer's phone and the tour under them are on the screen together (preview.tsx, layout).
    // Where the tour is hidden (preview.tsx, hideTour) the showings are the title and the phone alone, in the middle.
    const anywhere = tour.offsetParent ? null : doc.querySelector<HTMLElement>("#anywhere");
    const showings = anywhere ? middle(anywhere) : Math.round(topOf(tour) - margin), number = middle(buyers), top = topOf(steps), length = steps.offsetHeight - page.innerHeight;
    // The tour lies over the top of the photo steps (preview.tsx, layout): they are come to once it has left the screen.
    const gone = anywhere ? topOf(anywhere) + anywhere.offsetHeight : topOf(tour) + tour.offsetHeight;
    const all: Stop[] = [[0, 0], [number, number], [showings, showings], ...rests.map(([from, to]): Stop => [Math.round(Math.max(gone, top + from * length)), Math.round(top + to * length)])];
    // The form lies over the last step (preview.tsx, layout). Where it is taller than the room there, the stop is at its foot.
    const form = doc.querySelector<HTMLElement>("#quote .lx-quote-form");
    if (form) {
      // Where it is laid out, not where it is seen: it glides in from a little lower, and a stop must not move under the page.
      let top = 0;
      for (let el: Element | null = form; el instanceof (page as Window & typeof globalThis).HTMLElement; el = el.offsetParent) top += el.offsetTop;
      const foot = Math.round(top + form.offsetHeight + 16 - page.innerHeight);
      if (foot > all[SHARE][0]) all[SHARE] = [foot, foot];
    }
    // Last the team and the footer, together at the foot of the page. Where they are taller than the screen, from the team's top.
    const team = doc.querySelector<HTMLElement>("#founders");
    if (team) {
      const foot = Math.floor(doc.documentElement.scrollHeight - page.innerHeight), top = Math.round(topOf(team));
      const y = foot - top > 24 ? top : foot;
      if (y > all[SHARE][1] + 3) all.push([y, y]);
    }
    return all;
  };

  const go = (all: Stop[], i: number, forward: boolean) => {
    const lenis = lenisOf();
    if (!lenis) return;
    // Nothing changes on the screen between the two ends of a stop, so that part of the way is not scrolled but skipped.
    const here = all.find(stop => within(stop, page.scrollY));
    const from = here ? here[forward ? 1 : 0] : page.scrollY;
    if (from !== page.scrollY) lenis.scrollTo(from, { immediate: true, force: true });
    const y = all[i][forward ? 0 : 1], before = all[forward ? i - 1 : i + 1]?.[forward ? 1 : 0];
    // A short rest of the way is not stretched out, and a longer one takes no longer.
    const share = before === undefined ? 1 : Math.abs(y - from) / Math.max(1, Math.abs(y - before));
    const between = from >= all[PHOTOS][0] - 3 && y >= all[PHOTOS][0] - 3 && Math.max(from, y) <= all[SHARE][1] + 3;
    const easing = !between ? smooth : share < 0.95 || share > 1.05 ? even : forward && i === SHARE ? toShare : !forward && i === WALK ? fromShare : even;
    busy = true;
    going = forward;
    hurry(false);
    at = i;
    restY = y;
    started = arrived = page.performance.now();
    const duration = Math.max(0.4, (forward ? seconds : back)[i] * Math.min(1, share));
    until = started + duration * 1000 + 400;
    lenis.scrollTo(y, { duration, easing, lock: true, force: true, onComplete: () => {
      busy = false;
      arrived = page.performance.now();
    } });
  };

  /** Whether the photos are still being taken. Until they all are, the page does not go on from them. */
  const taking = (forward: boolean) => {
    const now = page.performance.now();
    if (!forward || at !== PHOTOS || now - arrived > patience) return false;
    if (doc.querySelector<HTMLElement>(".lx-chapters")?.dataset.taken !== "true") {
      takenAt = 0;
      // Looked at again by itself, so the moment they are done is known also when nothing is scrolled.
      if (!watching) watching = page.setInterval(() => {
        if (busy || touching || taking(true)) return;
        page.clearInterval(watching);
        watching = 0;
        // Scrolled on while they were being taken: that one scroll counts now, and takes the page one step.
        const all = stops();
        if (ahead && at === PHOTOS && within(all[PHOTOS], page.scrollY)) go(all, WALK, true);
        hurry(false);
      }, 50);
      return true;
    }
    if (watching && !takenAt) takenAt = now;
    return now - takenAt < (ahead ? quickLook : look);
  };

  const next = (all: Stop[], y: number, forward: boolean) =>
    forward ? all.findIndex(stop => stop[0] > y + 3) : all.findLastIndex(stop => stop[1] < y - 3);

  /** Whether this is a new scroll, and not the rest of the one that brought the page here. */
  const pushed = (e: WheelEvent) => {
    const now = page.performance.now(), rest = e.timeStamp - lastWheel, size = Math.abs(e.deltaY);
    const turned = e.deltaY > 0 !== lastDelta > 0;
    const fresh = stroke(e);
    // A wheel turns by large and equal notches, a touchpad moves by whatever the fingers do.
    if (rest > longRest || !notch) { notch = size; notches = 0; }
    if (size >= 50 && Math.abs(size / notch - Math.round(size / notch)) < 0.01) { if (++notches > 3) pad = false; }
    else { pad = true; notch = size; notches = 0; }
    // A touchpad runs on by itself after a swipe, ever slower. Faster again is a new swipe; as fast as before is a hand.
    const faster = size > level * 1.6 + 3;
    level = rest > shortRest ? size : level + (size - level) * 0.15;
    const steady = size >= 4 && size >= level * 0.9;
    lastWheel = e.timeStamp;
    lastDelta = e.deltaY;
    if (pad) return fresh;
    if (turned) return true;
    // While the photos are being taken a new scroll only hurries them, so it counts as early as anywhere else.
    if (at === PHOTOS && e.deltaY > 0 && taking(true)) return now - started > oneScroll && rest > shortRest;
    if (at === PHOTOS || at === WALK) return !busy && now - arrived > settled && (rest > longRest || (steady && now - arrived > keptTurning));
    if (rest > longRest) return true;
    return now - started > oneScroll && (rest > shortRest || faster || (!busy && steady && now - arrived > seen));
  };

  const onWheel = (e: WheelEvent) => {
    const lenis = lenisOf();
    // (stopped: the opening screen is still there, or the tour fills the screen)
    if (!lenis || lenis.isStopped || e.ctrlKey || !e.deltaY) return;
    const push = pushed(e), y = page.scrollY, forward = e.deltaY > 0, all = stops();
    const hold = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    // (an animation that was cut short never says that it is done)
    if (busy && page.performance.now() > until) busy = false;
    if (busy) {
      hold();
      if (!push) return;
      // On the way already: a new scroll the same way goes on to the step after it at once, one the other way turns round.
      const on = forward === going ? at + (forward ? 1 : -1) : next(all, y, forward);
      if (forward === going && taking(forward)) hurry(true);
      else if (all[on]) go(all, on, forward);
      return;
    }
    const i = next(all, y, forward);
    if (i < 0) {
      // Past the last stop, or before the first: free, but not on the same scroll that brought the page here.
      if (within(all[at], y) && !push) return hold();
      at = -1;
      return;
    }
    const between = y >= all[0][0] - 3 && y <= all[all.length - 1][1] + 3;
    const want = lenis.targetScroll + e.deltaY, edge = all[i][forward ? 0 : 1];
    if (!between && (forward ? want < edge : want > edge)) return;
    hold();
    if (between && push && taking(forward)) hurry(true);
    else if (!between || push) go(all, i, forward);
  };

  // Swipes, keys and links: once the page has come to rest between two stops, it goes on to the next.
  const settle = () => {
    if (busy || touching) return;
    const y = page.scrollY, all = stops(), here = all.findIndex(stop => within(stop, y)), swipe = swiped;
    swiped = false;
    // A swipe runs on by itself, and could run past a step: it goes one step from where it began.
    const one = at + (down ? 1 : -1);
    const past = swipe && at >= 0 && all[one] && (down ? y > all[one][1] + 3 : y < all[one][0] - 3);
    // Not on from the photos too soon.
    if (taking(down) && (swipe || here <= PHOTOS)) {
      if (here !== PHOTOS) go(all, PHOTOS, false);
      if (swipe) hurry(true);
      if (here !== PHOTOS) return;
      restY = y;
      return;
    }
    if (past) return go(all, one, !down);
    // Come to a stop, or still at it. Moved on inside the one it was at already, it goes on: there is nothing to see there.
    if (here >= 0 && (here !== at || Math.abs(y - restY) <= 3)) {
      if (here !== at) arrived = page.performance.now();
      at = here;
      restY = y;
      return;
    }
    const i = next(all, y, down);
    if (i < 0 || (here < 0 && (y < all[0][0] || y > all[all.length - 1][1]))) {
      at = -1;
      return;
    }
    go(all, i, down);
  };
  const later = () => { page.clearTimeout(timer); timer = page.setTimeout(settle, 160); };
  const onScroll = () => {
    const y = page.scrollY;
    if (y !== lastY) down = y > lastY;
    lastY = y;
    later();
  };
  const onTouch = (e: TouchEvent) => { touching = e.touches.length > 0; swiped = true; if (!touching) later(); };
  const onResize = () => {
    const stop = stops()[at];
    if (!stop || touching) return;
    busy = false;
    restY = stop[0];
    lenisOf()?.scrollTo(restY, { immediate: true, force: true });
  };

  page.addEventListener("wheel", onWheel, { capture: true, passive: false });
  page.addEventListener("scroll", onScroll);
  page.addEventListener("resize", onResize);
  for (const type of ["touchstart", "touchend", "touchcancel"] as const) page.addEventListener(type, onTouch, { passive: true });
  return () => {
    page.clearTimeout(timer);
    page.clearInterval(watching);
    page.removeEventListener("wheel", onWheel, true);
    page.removeEventListener("scroll", onScroll);
    page.removeEventListener("resize", onResize);
    for (const type of ["touchstart", "touchend", "touchcancel"] as const) page.removeEventListener(type, onTouch);
  };
}
