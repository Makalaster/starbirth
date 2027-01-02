/**
 * The preset buttons on the Play tab, and the way back from them.
 */
import { PRESETS } from '../config.js';
import { generate } from '../physics/fields.js';
import { currentScene, presetSettings, sameScene } from '../presets.js';
import { countAction } from '../visits.js';
import { $ } from './dom.js';
import { applySettings, remember } from './saves.js';
import { readStoredJSON, removeStored, writeStored } from './storage.js';

/** Where the way back is kept, so that a reload on a phone doesn't lose someone's own settings. */
const OWN_KEY = 'starbirth-own';

const stored = readStoredJSON(OWN_KEY);

/** The person's own settings from before they started trying presets, or null. */
let own = stored?.own ?? null;

/** The scene as the last preset left it, to tell whether anything has been changed since. */
let lastPreset = stored?.lastPreset ?? null;

/** Keep or forget the way back, and switch its button on or off. */
function keepOwn(scene) {
  own = scene;
  $('ownScene').disabled = !own;
  if (own && remember) {
    writeStored(OWN_KEY, JSON.stringify({ own, lastPreset }));
  } else {
    removeStored(OWN_KEY);
  }
}

/** Set up a preset and start its field. */
export function usePreset(id) {
  // Going from one preset straight to another keeps the way back to the person's own settings.
  const now = currentScene();
  const before = own && lastPreset && sameScene(now, lastPreset) ? own : now;
  applySettings(presetSettings(id));
  lastPreset = currentScene();
  keepOwn(before);
  generate(PRESETS[id].field);
  countAction('preset-' + id);
}

$('presets').insertAdjacentHTML(
  'afterbegin',
  Object.entries(PRESETS)
    .map(
      ([id, { name, about }]) => `<button data-preset="${id}"><b>${name}</b><span>${about}</span></button>`,
    )
    .join(''),
);

$('presets').addEventListener('click', (e) => {
  const id = e.target.closest('[data-preset]')?.dataset.preset;
  if (id) {
    usePreset(id);
  }
});

$('ownScene').onclick = () => {
  applySettings(own);
  keepOwn(null);
};

$('ownScene').disabled = !own;
