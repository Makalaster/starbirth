/**
 * Keyboard shortcuts.
 */
import { isFullscreen, setFullscreen, toggleFullscreen } from './fullscreen.js';
import { showWholeField } from './gestures.js';
import { erase, moving, paused, setErase, setMoving, setPause, setTool } from './tools.js';

/** Keyboard shortcuts, by key name. */
const SHORTCUTS = {
  ' ': () => setPause(!paused),
  1: () => setTool('heat'),
  2: () => setTool('gas'),
  3: () => setTool('star'),
  4: () => setTool('hole'),
  x: () => setErase(!erase),
  m: () => setMoving(!moving),
  0: () => showWholeField(),
  f: () => toggleFullscreen(),
  escape: () => {
    if (isFullscreen) {
      setFullscreen(false);
    }
  },
};

addEventListener('keydown', (e) => {
  const t = e.target;

  // Leave browser shortcuts alone
  if (e.ctrlKey || e.metaKey || e.altKey) {
    return;
  }

  // Typing, not steering
  if (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !/checkbox|range|color/.test(t.type))) {
    return;
  }
  const action = SHORTCUTS[e.key.toLowerCase()];
  if (!action) {
    return;
  }
  if (e.key === ' ') {
    e.preventDefault();
  }
  action();
});
