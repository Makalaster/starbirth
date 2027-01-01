/**
 * The live settings, their defaults, and loading of saved settings from any version.
 */
import { BAR_ITEM_IDS, COLORS, PRESETS, SLIDERS, STAR_CLASSES, TOGGLES } from './config.js';

/** The live settings. Everything here is saved, copied and restored. */
export const settings = {};

for (const c of STAR_CLASSES) {
  settings['mix' + c.name] = c.share;
}

for (const k in SLIDERS) {
  settings[k] = SLIDERS[k].initial;
}

for (const k in TOGGLES) {
  settings[k] = TOGGLES[k].on;
}

for (const k in COLORS) {
  settings[k] = COLORS[k].initial;
}

/** What the full-screen bar showed by default before there were presets. */
const BAR_BEFORE_PRESETS = [
  'tool:heat',
  'tool:gas',
  'tool:star',
  'tool:hole',
  'erase',
  'gen:neb',
  'gen:star',
  'gen:bar',
  'gen:bang',
  'gen:flat',
  'sl:nova',
  'sl:vortexG',
  'sl:vortexS',
  'sl:arms',
  'tg:bhSpont',
  'sl:bhChance',
  'tg:showStats',
  'tg:glow',
  'pal:next',
  'rand:go',
];

/** What it shows by default now: the same with the presets after the paint tools, in the order of BAR_ITEMS. */
const DEFAULT_BAR = BAR_BEFORE_PRESETS.toSpliced(
  BAR_BEFORE_PRESETS.indexOf('erase') + 1,
  0,
  ...Object.keys(PRESETS).map((id) => 'preset:' + id),
);

/** Is this a #rrggbb color? */
const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v);

/** Bring settings saved by any older version up to the current format. Returns a new object. */
export function upgradeSettings(saved) {
  const o = { ...saved };
  const has = (k) => k in o && isFinite(+o[k]);

  // Oldest saves had a single vortex slider plus a mode; now there is one slider per kind of vortex.
  if ('vmode' in o && !('vortexS' in o)) {
    const g = +o.vortexG || 0;
    o.vortexS = o.vmode === 'center' ? 0 : o.vmode === 'stars' || o.vmode === 'both' ? g : 0;
    if (o.vmode === 'stars') {
      o.vortexG = 0;
    }
    delete o.vmode;
  }

  // Version 2 put these three sliders in the original's units instead of internal ones.
  if (!(o.sv >= 2)) {
    for (const [k, factor] of [
      ['gasDiss', 0.0015],
      ['heatDiss', 0.01],
      ['cooling', 0.00006],
    ]) {
      if (has(k)) {
        o[k] = +(+o[k] / factor).toPrecision(6);
      }
    }
  }

  // Version 3 did the same for vortex pressure.
  if (!(o.sv >= 3) && has('vortexP')) {
    o.vortexP = +o.vortexP * 20;
  }

  // Version 4 added the Remove button to full-screen bars that already had paint tools.
  if (!(o.sv >= 4) && Array.isArray(o.fsItems) && !o.fsItems.includes('erase')) {
    const lastTool = o.fsItems.findLastIndex((id) => /^tool:/.test(id));
    if (lastTool >= 0) {
      o.fsItems = o.fsItems.toSpliced(lastTool + 1, 0, 'erase');
    }
  }

  // Version 5 turned "Cull red giants" into "Red giants", which means the opposite, here and on the full-screen bar.
  if ('cull' in o && !('redGiants' in o)) {
    o.redGiants = !o.cull;
  }
  delete o.cull;
  if (Array.isArray(o.fsItems)) {
    o.fsItems = o.fsItems.map((id) => (id === 'tg:cull' ? 'tg:redGiants' : id));
  }

  // Version 6 added presets to the full-screen bar. A bar that someone has arranged themselves is left as it is.
  if (!(o.sv >= 6) && Array.isArray(o.fsItems) && o.fsItems.join() === BAR_BEFORE_PRESETS.join()) {
    o.fsItems = [...DEFAULT_BAR];
  }

  // Saves from before drifting waves always used the usual physics.
  if (!('waves' in o)) {
    o.waves = false;
  }
  o.sv = SETTINGS_VERSION;
  return o;
}

/**
 * Copy saved values into the live settings. Every value is checked: unknown keys are ignored, numbers are
 * held to their slider's range and colors must be valid, so a damaged or hand-edited save can't break the simulation.
 */
export function loadSettings(saved) {
  const o = upgradeSettings(saved);
  for (const k in settings) {
    if (!(k in o)) {
      continue;
    }
    const v = o[k];
    if (k === 'fsItems') {
      if (Array.isArray(v)) {
        settings[k] = v.filter((id) => BAR_ITEM_IDS.has(id));
      }
    } else if (typeof settings[k] === 'boolean') {
      settings[k] = !!v;
    } else if (typeof settings[k] === 'string') {
      if (isHex(v)) {
        settings[k] = v;
      }
    } else if (isFinite(+v)) {
      settings[k] = k in SLIDERS ? Math.min(SLIDERS[k].max, Math.max(SLIDERS[k].min, +v)) : Math.max(0, +v);
    }
  }
}

settings.fsItems = [...DEFAULT_BAR];

export const SETTINGS_VERSION = 6;

settings.sv = SETTINGS_VERSION;

/** A copy of the original defaults, for Reset to defaults. */
export const DEFAULTS = structuredClone(settings);
