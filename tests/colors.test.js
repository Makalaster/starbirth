import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { COLORS, PALETTES, SPECTRAL_CLASSES } from '../js/config.js';
import {
  buildColorRamp,
  classColors,
  starColor,
  starColorsBuilt,
  temperatureToRGB,
} from '../js/render/colors.js';
import { DEFAULTS, loadSettings, settings } from '../js/settings.js';

beforeEach(() => {
  loadSettings(DEFAULTS);
  buildColorRamp();
});

/** Switch to a named palette, as its button does. */
function choosePalette(name) {
  Object.keys(COLORS).forEach((k, i) => (settings[k] = PALETTES[name][i]));
  buildColorRamp();
}

test('stars keep their natural colors unless tinted, whatever the palette', () => {
  choosePalette('Emerald');
  assert.deepEqual(starColor(5800), temperatureToRGB(5800));
  assert.deepEqual(
    classColors,
    SPECTRAL_CLASSES.map((c) => c.color),
  );
});

test('tinted stars follow the palette', () => {
  settings.starTint = true;
  choosePalette('Emerald');
  const [r, g, b] = starColor(3000);
  assert.ok(g > r && g > b, 'cool stars are green, like cool gas');
  const before = starColorsBuilt;
  choosePalette('Crimson');
  const [r2, g2, b2] = starColor(3000);
  assert.ok(r2 > g2 && r2 > b2, 'and red in a red palette');
  assert.ok(starColorsBuilt > before, 'pre-drawn stars are told to redraw');
});

test('every star temperature gets a valid tint', () => {
  settings.starTint = true;
  for (const name in PALETTES) {
    choosePalette(name);
    for (let T = 500; T < 90000; T *= 1.1) {
      assert.ok(
        starColor(T).every((v) => v >= 0 && v <= 255),
        `${name} at ${T} K`,
      );
    }
  }
});
