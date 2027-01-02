/**
 * What a preset changes (the presets themselves are in config.js). A preset lists only what differs from the defaults;
 * everything else in the simulation goes back to its default, so the same preset always gives the same kind of scene.
 * Settings about the person rather than the scene are left alone.
 */
import { COLORS, PRESETS } from './config.js';
import { DEFAULTS, settings } from './settings.js';

/**
 * What presets never change: looks, tools, and what suits the device. The settings version stays with a scene, so one kept
 * from an older version is converted like any other save.
 */
const LEFT_ALONE = new Set([
  'fsItems',
  'brush',
  'speed',
  'maxStars',
  'bhClick',
  'opacity',
  'showStats',
  'glow',
  'starTint',
  'keepAwake',
  'fadeUI',
  'fadeAfter',
  'showVec',
  'showQuad',
  'showContour',
  ...Object.keys(COLORS),
]);

/** The part of some settings that presets change. */
const sceneOf = (all) => Object.fromEntries(Object.entries(all).filter(([k]) => !LEFT_ALONE.has(k)));

/** Every setting a preset puts in place. */
export const presetSettings = (id) => ({ ...sceneOf(DEFAULTS), ...PRESETS[id].changes });

/** The current scene settings, for going back to after trying presets. */
export const currentScene = () => structuredClone(sceneOf(settings));

/** Are two scenes the same? */
export const sameScene = (a, b) => Object.keys(a).every((k) => a[k] === b[k]);
