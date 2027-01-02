/**
 * Fading out the whole interface after a while without input, so only the field is left. Any input brings it back.
 *
 * Faded controls can't be pressed, since nobody means to press a button they can't see. Touches there reach whatever is
 * behind them: the field in full screen, or the empty page.
 */
import { settings } from '../settings.js';

/** How long a tap's click may take to arrive after the finger lifts, in milliseconds. */
const CLICK_WAIT = 350;

/** When something was last pressed, moved, scrolled or typed. */
let lastInput = performance.now();

/** Is the interface faded out? */
let faded = false;

/** Did the current touch or click begin while the interface was faded? Its tap then only brings the interface back. */
export let waking = false;

/** Fingers and mouse buttons that are down, by pointer id. The interface never fades while one is. */
const pressed = new Set();

/** Where the mouse was last, on the screen. */
let mouse = '';

let clickTimer = 0;

/** Let the controls be pressed again, once the tap that brought them back is over. */
function finishWaking() {
  clearTimeout(clickTimer);
  waking = false;
  document.body.classList.toggle('untouchable', faded);
}

/** Note some input, and bring the interface back if it was faded. */
function wake() {
  lastInput = performance.now();
  if (faded) {
    faded = false;
    document.body.classList.remove('faded');
    finishWaking();
  }
}

/** Fade the interface out when it is due. Called every frame, so a change to the setting counts at once. */
export function updateFade() {
  if (!settings.fadeUI) {
    if (faded) {
      wake();
    }
  } else if (!faded && !pressed.size && performance.now() - lastInput > settings.fadeAfter * 1000) {
    faded = true;
    document.body.classList.add('faded', 'untouchable');
  }
}

// These listen on the way down to the target, so they run before the field or a button reacts.
const listen = (type, fn) => addEventListener(type, fn, { capture: true, passive: true });

listen('pointerdown', (e) => {
  pressed.add(e.pointerId);
  const wasFaded = faded;
  wake();
  if (wasFaded) {
    waking = true;
    document.body.classList.add('untouchable');
  }
});

listen('pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    // A release outside the window is never reported
    if (!e.buttons) {
      pressed.delete(e.pointerId);
    }

    // Browsers also report a move when the page changes under a mouse that is lying still
    const at = `${e.screenX},${e.screenY}`;
    if (at === mouse) {
      return;
    }
    mouse = at;
  }
  wake();
});

listen('pointerup', (e) => {
  pressed.delete(e.pointerId);
  wake();
  if (waking && !pressed.size) {
    clearTimeout(clickTimer);
    clickTimer = setTimeout(finishWaking, CLICK_WAIT);
  }
});

// The browser took the touch over, to scroll the page, so no click will follow
listen('pointercancel', (e) => {
  pressed.delete(e.pointerId);
  wake();
  if (waking && !pressed.size) {
    finishWaking();
  }
});

for (const type of ['keydown', 'input', 'wheel', 'touchmove']) {
  listen(type, wake);
}

// Scrolling puts off fading, for scroll bars and for pages still gliding after a swipe. It doesn't undo it, since the
// full-screen bar also scrolls by itself.
listen('scroll', () => {
  if (!faded) {
    wake();
  }
});

// Coming back to the page, or leaving full screen with the phone's back button, should never show an empty page
document.addEventListener('visibilitychange', wake);

document.addEventListener('fullscreenchange', wake);
