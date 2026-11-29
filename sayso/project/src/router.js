// Simple state-based router. Each screen exports mount(container, params, ctx) and optional unmount().
import { landing } from './screens/landing.js';
import { language } from './screens/language.js';
import { entry } from './screens/entry.js';
import { check } from './screens/check.js';
import { confirmation } from './screens/confirmation.js';
import { seal } from './screens/seal.js';
import { dashboard } from './screens/dashboard.js';

const screens = {
  landing,
  language,
  entry,
  check,
  confirmation,
  seal,
  dashboard,
};

let current = null;
let currentName = null;

export function navigate(name, params = {}, ctx) {
  const container = document.getElementById('app');
  if (current && current.unmount) {
    try { current.unmount(); } catch (_) {}
  }
  container.innerHTML = '';
  container.className = '';
  const screen = screens[name];
  if (!screen) throw new Error('Unknown screen: ' + name);
  currentName = name;
  current = screen;
  screen.mount(container, params, ctx);
  // smooth scroll top
  container.scrollTop = 0;
  window.scrollTo(0, 0);
}

export function getCurrentName() {
  return currentName;
}
