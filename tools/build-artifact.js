/**
 * Bundles the game into one HTML file, for hosting it as a claude.ai artifact, where a page can't load separate modules.
 *
 *   node tools/build-artifact.js [output file, default dist/artifact.html]
 */
import esbuild from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = process.argv[2] ?? `${root}dist/artifact.html`;

/** Describes the artifact in search. It takes the place of the site's own description. */
const SEARCH_META = `<meta name="claude:search" content="A browser sandbox that simulates stochastic self-propagating star formation: a blue nebula of gas pulls into a web under gravity, stars ignite, and their heat blows glowing magenta and orange bubbles whose rims trigger more stars. You paint heat, gas or stars with the mouse, pick gas and heat colors or palettes, and tune gravity, vortex swirl, cooling, nova energy, star lifespans and the mix of star classes from a side panel. Dark space look with tiny star dots on a heat-colored gas field, like a falling-sand or cellular-automaton toy for astronomy.">`;

/** Replaces js/main.js. It keeps the settings, open tab and open sections when the artifact updates while someone has it open. */
const ENTRY = `
import { start } from './js/app.js';
import { settings } from './js/settings.js';
import { tool } from './js/ui/tools.js';
import { openSections } from './js/ui/sections.js';
import { tab } from './js/ui/tabs.js';
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ P: settings, tool, tab, open: openSections() }));
if (location.search.includes('debug')) import('./js/debug.js');
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});`;

const bundle = await esbuild.build({
  bundle: true,
  format: 'iife',
  write: false,
  charset: 'utf8',
  legalComments: 'inline',
  stdin: { resolveDir: root, contents: ENTRY },
});
const script = bundle.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const style = readFileSync(`${root}style.css`, 'utf8');

/** Replace the part that matches, or stop: a silent miss would leave the page half converted. */
function swap(html, pattern, replacement) {
  if (!pattern.test(html)) {
    throw Error(`index.html no longer has ${pattern}`);
  }
  return html.replace(pattern, () => replacement);
}

let html = readFileSync(`${root}index.html`, 'utf8');
html = swap(html, /\s*<link rel="stylesheet" href="style\.css[^"]*" ?\/?>/, `\n<style>\n${style}</style>`);
html = swap(html, /\s*<!-- Versioned addresses[\s\S]*?-->/, '');
html = swap(html, /\s*<script type="importmap">[\s\S]*?<\/script>/, '');
html = swap(html, /\s*<script type="module" src="js\/main\.js[^"]*"><\/script>/, '');
html = swap(html, /<meta\s+name="description"[^>]*>/, SEARCH_META);

// Visit counting and the links in the footer are for the public site only.
html = swap(html, /\s*<footer>[\s\S]*?<\/footer>/, '');
html = swap(html, /\s*<div id="counting" hidden>[\s\S]*?<\/details>\s*<\/div>/, '');
if (/ko-fi\.com|goatcounter/i.test(html)) {
  throw Error('public-site extras left in');
}

html = swap(html, /<\/body>/, `<script>\n${script}</script>\n</body>`);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
process.stdout.write(`${out}, ${Math.round(html.length / 1024)} KB\n`);
