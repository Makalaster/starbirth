/**
 * Colors for gas, heat and stars.
 */
import { SPECTRAL_CLASSES } from '../config.js';
import { settings } from '../settings.js';

/** Color for each of 256 temperatures, as red, green, blue triples. */
export const ramp = new Float32Array(256 * 3);

/** Color of empty space. */
export let voidR = 0;
export let voidG = 0;
export let voidB = 0;

/** Color of the haze over hot areas. */
export let hazeR = 0;
export let hazeG = 0;
export let hazeB = 0;

/** #rrggbb to [red, green, blue]. */
const hexToRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** Blend two colors. */
const mixColors = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);

/** Rebuild the color ramp from the chosen colors. */
export function buildColorRamp() {
  [voidR, voidG, voidB] = hexToRGB(settings.cVoid);
  [hazeR, hazeG, hazeB] = mixColors(hexToRGB(settings.cHigh), hexToRGB(settings.cHeat), 0.3);
  const lo = hexToRGB(settings.cLow);
  const mid = hexToRGB(settings.cHigh);
  const hi = hexToRGB(settings.cHeat);
  const top = mixColors(hi, [255, 255, 255], 0.3);
  const stops = [
    [0, ...lo],
    [0.12, ...lo],
    [0.48, ...mid],
    [0.8, ...hi],
    [1, ...top],
  ];
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let k = 0;
    while (k < stops.length - 2 && t > stops[k + 1][0]) {
      k++;
    }
    const a = stops[k];
    const b = stops[k + 1];
    const f = (t - a[0]) / (b[0] - a[0]);
    for (let c = 0; c < 3; c++) {
      ramp[i * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f;
    }
  }
  buildStarColors();
}

/** Approximate color of a glowing body at a temperature in kelvin. */
export function temperatureToRGB(T) {
  const t = T / 100;
  const warm = t <= 66;
  const c = (v) => Math.max(0, Math.min(255, v | 0));
  const r = warm ? 255 : 329.7 * Math.pow(t - 60, -0.1332);
  const g = warm ? 99.47 * Math.log(t) - 161.1 : 288.1 * Math.pow(t - 60, -0.0755);
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305;
  return [c(r), c(g), c(b)];
}

/** Color of each star class, as a CSS color in the order of SPECTRAL_CLASSES. */
export let classColors = [];

/** Color of red giants: in the star glow's place when it is off, and in the stats panel. */
export let giantColor = '';

/** Goes up each time the star colors change, so pre-drawn stars know to redraw. */
export let starColorsBuilt = 0;

/** How white a tinted star is, so it still stands out from gas of the same color. */
const STAR_WHITE = 0.3;

/** The most a tinted star's color may be brightened, so dark palettes still give bright stars. */
const STAR_BRIGHTEN = 1.7;

/**
 * Color of a star in the chosen palette: the color of cool gas for the coolest stars, through warm, to hot gas for the
 * hottest. The steps follow the star classes, because nearly all stars are in the cooler ones.
 */
function paletteStarColor(T) {
  const k = SPECTRAL_CLASSES.findIndex((c) => T >= c.minTemp);
  const from = Math.max(2600, SPECTRAL_CLASSES[k].minTemp);
  const to = k ? SPECTRAL_CLASSES[k - 1].minTemp : 42000;
  const last = SPECTRAL_CLASSES.length - 1;
  const heat = (last - k + Math.max(0, Math.min(1, (T - from) / (to - from)))) / (last + 1);
  const i = Math.round((0.12 + 0.68 * heat) * 255) * 3;
  const gasColor = [ramp[i], ramp[i + 1], ramp[i + 2]];
  const brighten = Math.min(STAR_BRIGHTEN, 255 / Math.max(1, ...gasColor));
  const bright = gasColor.map((v) => v * brighten);
  return mixColors(bright, [255, 255, 255], STAR_WHITE).map(Math.round);
}

/** Color of a star at a temperature in kelvin: natural, or from the palette when stars are tinted. */
export const starColor = (T) => (settings.starTint ? paletteStarColor(T) : temperatureToRGB(T));

/** Update the star colors after the palette or the tint changes. */
export function buildStarColors() {
  // The middle of each class stands for the whole class
  classColors = SPECTRAL_CLASSES.map((c, k) => {
    if (!settings.starTint) {
      return c.color;
    }
    const top = k ? SPECTRAL_CLASSES[k - 1].minTemp : 42000;
    return `rgb(${paletteStarColor((Math.max(2600, c.minTemp) + top) / 2)})`;
  });
  giantColor = settings.starTint ? `rgb(${paletteStarColor(3300)})` : '#ff6a45';
  starColorsBuilt++;
}

buildColorRamp();
