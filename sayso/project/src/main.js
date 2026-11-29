import { navigate } from './router.js';
import { detectMock, usingMock } from './extractor.js';
import { t } from './i18n.js';
import { getAllEntries, saveEntry } from './db.js';
import { hashRecord } from './crypto.js';
import { ensureVoices, hasVoiceForLocale } from './speech.js';
import { state } from './state.js';
import './styles/main.css';

// Shared global context passed to screens
const ctx = { navigate, state, t, usingMock: detectMock() };

async function seedSampleEntries() {
  const existing = await getAllEntries();
  if (existing.length > 0) return;
  const samples = [
    {
      customer: 'Ramesh',
      items: [{ name: 'cement', quantity: 2, unit: 'bag', unitPrice: 600 }],
      total: 1200, paid: 500, balance: 700,
      dueDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
      rawText: 'Ramesh took 2 bags of cement on credit, paid 500',
      locale: 'ta-IN',
      missing: [],
    },
    {
      customer: 'Lakshmi',
      items: [{ name: 'rice', quantity: 5, unit: 'kg', unitPrice: 60 }],
      total: 300, paid: 300, balance: 0,
      dueDate: null,
      rawText: 'Lakshmi 5 kg rice credit, fully paid',
      locale: 'ta-IN',
      missing: [],
    },
    {
      customer: 'Imran',
      items: [{ name: 'engine oil', quantity: 2, unit: 'litre', unitPrice: 350 }],
      total: 700, paid: 200, balance: 500,
      dueDate: new Date(Date.now() + 1 * 86400000).toISOString().slice(0, 10),
      rawText: 'Imran ku 2 litre engine oil credit, 200 diya',
      locale: 'hi-IN',
      missing: [],
    },
  ];
  for (const s of samples) {
    const id = 'SS-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const timestamp = new Date().toISOString();
    const hash = await hashRecord({ id, timestamp, ...s });
    await saveEntry({ id, timestamp, ...s, hash, isDemo: false, status: 'confirmed', bothYes: true });
  }
}

function renderBanner() {
  if (!ctx.usingMock) return;
  let bar = document.getElementById('llm-banner');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'llm-banner';
    bar.className = 'llm-banner';
    document.body.prepend(bar);
  }
  bar.textContent = t('llmBanner', state.lang);
}

function renderFooter() {
  let f = document.getElementById('app-footer');
  if (!f) {
    f = document.createElement('div');
    f.id = 'app-footer';
    f.className = 'app-footer';
    document.body.appendChild(f);
  }
  f.textContent = t('footer', state.lang);
}

function renderVoiceBanner() {
  ensureVoices().then(() => {
    const locale = (state.lang === 'ta') ? 'ta-IN' : (state.lang === 'hi' ? 'hi-IN' : 'en-IN');
    const needsBanner = (state.lang === 'ta' || state.lang === 'hi') && !hasVoiceForLocale(locale);
    let bar = document.getElementById('voice-banner');
    if (needsBanner) {
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'voice-banner';
        bar.className = 'llm-banner';
        bar.style.background = 'var(--red-soft)';
        bar.style.color = 'var(--red)';
        bar.style.borderBottomColor = 'var(--red)';
        const llm = document.getElementById('llm-banner');
        if (llm) llm.insertAdjacentElement('afterend', bar);
        else document.body.prepend(bar);
      }
      bar.textContent = t('tamilVoiceBanner', state.lang);
    } else if (bar) {
      bar.remove();
    }
  });
}

async function init() {
  await seedSampleEntries();
  renderBanner();
  renderFooter();
  renderVoiceBanner();
  navigate('landing', {}, ctx);
}

init();

window.addEventListener('langchange', () => {
  renderBanner();
  renderFooter();
  renderVoiceBanner();
});

export { ctx };
