/**
 * Fading out the controls in full screen after a while without input, so only the field is left. Any input brings them
 * back. Outside full screen they always stay.
 *
 * Faded controls can't be pressed, since nobody means to press a button they can't see. Touches there reach the field
 * behind them.
 */
import { settings } from '../settings.js';
import { isFullscreen } from './fullscreen.js';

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

/** Fade the interface out when it is due. Called every frame, so changing the setting or leaving full screen counts at once. */
export function updateFade() {
  if (!settings.fadeUI || !isFullscreen) {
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

// The browser took the touch over, so no click will follow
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

// Coming back to the page, or entering full screen, starts with the controls in view
document.addEventListener('visibilitychange', wake);

document.addEventListener('fullscreenchange', wake);
