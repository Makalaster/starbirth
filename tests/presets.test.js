import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { PRESETS, SLIDERS, TOGGLES } from '../js/config.js';
import { generate } from '../js/physics/fields.js';
import { step } from '../js/physics/step.js';
import { currentScene, presetSettings, sameScene } from '../js/presets.js';
import { DEFAULTS, SETTINGS_VERSION, loadSettings, settings } from '../js/settings.js';
import { world } from '../js/world.js';

beforeEach(() => loadSettings(DEFAULTS));

/** Load a preset the way its button does. */
const use = (id) => loadSettings(presetSettings(id));

test('every preset changes only real settings, to values their controls can show', () => {
  for (const [id, { changes }] of Object.entries(PRESETS)) {
    for (const [k, v] of Object.entries(changes)) {
      assert.ok(k in DEFAULTS, `${id}: ${k}`);
      assert.notEqual(v, DEFAULTS[k], `${id}: ${k} is the default already`);
      if (k in SLIDERS) {
        assert.ok(v >= SLIDERS[k].min && v <= SLIDERS[k].max, `${id}: ${k}`);
      } else if (k in TOGGLES) {
        assert.equal(typeof v, 'boolean', `${id}: ${k}`);
      }
    }
    use(id);
    assert.ok(sameScene(presetSettings(id), currentScene()), id);
  }
});

test('presets leave colors, speed and the full-screen bar alone', () => {
  const mine = {
    cLow: '#123456',
    speed: 5,
    maxStars: 200,
    opacity: 0.5,
    glow: false,
    fadeUI: true,
    fadeAfter: 20,
    fsItems: ['step'],
  };
  loadSettings({ ...mine, sv: SETTINGS_VERSION, waves: false });
  for (const id in PRESETS) {
    use(id);
    for (const k in mine) {
      assert.deepEqual(settings[k], mine[k], `${id}: ${k}`);
    }
  }
});

test('the same preset gives the same settings whatever came before it', () => {
  use('calm');
  const fresh = currentScene();
  use('feast');
  settings.gravity = 3;
  use('calm');
  assert.deepEqual(currentScene(), fresh);
});

test('going back restores the scene from before', () => {
  settings.gravity = 2.5;
  settings.waves = true;
  const own = currentScene();
  use('storm');
  assert.ok(!sameScene(own, currentScene()));
  loadSettings(own);
  assert.ok(sameScene(own, currentScene()));
});

test('the feast starts with black holes that are soon feeding', () => {
  use('feast');
  generate('feast');
  assert.ok(world.holes.length >= 5);
  for (let i = 0; i < 120; i++) {
    step();
  }
  assert.ok(world.holes.some((b) => b.q > 0));
});

test('every preset says what it does in a few words', () => {
  for (const [id, { about }] of Object.entries(PRESETS)) {
    assert.ok(about.length > 10 && about.length < 50, id);
  }
});

test('every preset starts and runs', () => {
  for (const [id, { field }] of Object.entries(PRESETS)) {
    use(id);
    generate(field);
    for (let i = 0; i < 200; i++) {
      step();
    }
    assert.ok(Number.isFinite(world.totalMass) && world.totalMass > 0, id);
  }
});
