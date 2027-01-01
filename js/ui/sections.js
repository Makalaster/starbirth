/**
 * Folding sections of the panel, and remembering which ones were left open. Each has a data-section name, which is what
 * gets remembered, so renaming one only means that it starts out folded. The "What do these do?" texts aren't included:
 * they are for reading once.
 */
import { $ } from './dom.js';
import { readStoredJSON, writeStored } from './storage.js';

const OPEN_KEY = 'starbirth-open';

const panel = document.querySelector('aside');

/** Every section: an arrow beside a toggle, or a <details> group. */
const sections = () => [...panel.querySelectorAll('[data-section]')];

const isArrow = (section) => section.matches('.unfold');

const isOpen = (section) =>
  isArrow(section) ? section.getAttribute('aria-expanded') === 'true' : section.open;

/** Fold or unfold one section. The browser folds groups itself, but an arrow's details are ours to show. */
function setOpen(section, open) {
  if (isArrow(section)) {
    section.setAttribute('aria-expanded', open);
    $(section.getAttribute('aria-controls')).hidden = !open;
  } else {
    section.open = open;
  }
}

/** Names of the sections that are open now. */
export const openSections = () =>
  sections()
    .filter(isOpen)
    .map((section) => section.dataset.section);

/** Names of the sections left open on an earlier visit, or null. */
export const readOpenSections = () => readStoredJSON(OPEN_KEY);

/** Open the named sections and fold the rest. Anything but a list, such as a damaged save, is ignored. */
export function showOpenSections(names) {
  if (Array.isArray(names)) {
    for (const section of sections()) {
      setOpen(section, names.includes(section.dataset.section));
    }
  }
}

const rememberOpen = () => writeStored(OPEN_KEY, JSON.stringify(openSections()));

panel.addEventListener('click', (e) => {
  const arrow = e.target.closest('.unfold');
  if (arrow) {
    setOpen(arrow, !isOpen(arrow));
    rememberOpen();
  }
});

// Groups tell us after the browser has folded them. These events don't bubble, so catch them on the way down.
panel.addEventListener(
  'toggle',
  (e) => {
    if (e.target.matches('[data-section]')) {
      rememberOpen();
    }
  },
  true,
);
