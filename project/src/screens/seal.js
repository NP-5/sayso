import { t } from '../i18n.js';
import { state, setSealed } from '../state.js';
import { speak } from '../speech.js';
import { hashRecord, truncateHash } from '../crypto.js';
import { saveEntry } from '../db.js';
import { locales } from '../i18n.js';

function makeId() {
  return 'SS-' + Math.random().toString(36).slice(2, 6).toUpperCase();
}

function buildWhatsAppText(rec) {
  const items = rec.items.map((it) => `${it.quantity} ${it.unit} ${it.name} (\u20b9${it.unitPrice})`).join(', ');
  const lines = [
    `SaySo Entry ${rec.id}`,
    `Customer: ${rec.customer}`,
    `Items: ${items}`,
    `Total: \u20b9${rec.total}`,
    `Paid: \u20b9${rec.paid}`,
    `Balance: \u20b9${rec.balance}`,
    rec.dueDate ? `Due: ${rec.dueDate}` : '',
    `Hash: ${rec.hash}`,
    `Time: ${rec.timestamp}`,
    'Both parties voice-confirmed.',
  ].filter(Boolean);
  return lines.join('\n');
}

export const seal = {
  mount(container, params, ctx) {
    const entry = params.entry || state.currentEntry;
    if (!entry) { ctx.navigate('entry', {}, ctx); return; }
    const lang = state.lang;
    const locale = locales[lang] || 'en-IN';
    const el = document.createElement('div');
    el.className = 'screen seal-screen';

    const id = makeId();
    const timestamp = new Date().toISOString();
    const record = { id, timestamp, ...entry, bothYes: true, status: 'confirmed', isDemo: !!state.demoMode, hash: '' };

    // Render immediately with placeholder hash; update hash + save in background.
    renderSeal(el, record, lang, ctx);
    container.appendChild(el);
    speak(`${t('sealed', lang)} ${t('saved', lang)}`, locale);

    // Background: compute hash, then save. Never block the screen.
    const hashContent = { id, timestamp, customer: entry.customer, items: entry.items, total: entry.total, paid: entry.paid, balance: entry.balance, dueDate: entry.dueDate, rawText: entry.rawText, locale: entry.locale };
    hashRecord(hashContent).then((hash) => {
      record.hash = hash;
      setSealed(record);
      saveEntry(record);
      // patch hash display only
      const hashEl = el.querySelector('#hash-display');
      if (hashEl) hashEl.textContent = truncateHash(hash, 16) + '\u2026';
      // patch WhatsApp link
      const waEl = el.querySelector('#wa');
      if (waEl) waEl.href = `https://wa.me/?text=${encodeURIComponent(buildWhatsAppText(record))}`;
    });
  },
};

function renderSeal(el, rec, lang, ctx) {
  const waText = encodeURIComponent(buildWhatsAppText(rec));
  const waLink = `https://wa.me/?text=${waText}`;
  el.innerHTML = `
    <div class="topbar"><button class="back" id="back">&larr;</button>
    ${state.demoMode ? '<span class="demo-badge">DEMO</span>' : ''}</div>
    <div class="stamp-anim">${t('sealed', lang)}</div>
    <h2>${t('sealed', lang)}</h2>
    <div class="tick-row">
      <div class="tick"><div class="circle">\u2713</div>${t('confirmed', lang)}</div>
      <div class="tick"><div class="circle">\u2713</div>${t('confirmed', lang)}</div>
    </div>
    <div class="sealed-id"><strong>${t('recordId', lang)}:</strong> ${rec.id}<br/>
    <strong>${t('hash', lang)}:</strong> <span id="hash-display">\u2026</span></div>
    <a class="btn btn-green" id="wa" href="${waLink}" target="_blank" rel="noopener">${t('sendWhats', lang)}</a>
    <button class="btn btn-primary" id="btn-dash">${t('goToDashboard', lang)}</button>
    <button class="btn btn-ghost" id="btn-new">${t('newEntry', lang)}</button>
  `;
  el.querySelector('#btn-dash').onclick = () => { state.demoMode = false; ctx.navigate('dashboard', {}, ctx); };
  el.querySelector('#btn-new').onclick = () => { state.demoMode = false; ctx.navigate('language', {}, ctx); };
  el.querySelector('#back').onclick = () => ctx.navigate('dashboard', {}, ctx);
}
