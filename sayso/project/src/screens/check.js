import { t } from '../i18n.js';
import { state, setEntry } from '../state.js';
import { speak, startListening, isAffirmative, isNegative, speechSupported } from '../speech.js';
import { locales } from '../i18n.js';
import { clearDemoTimers } from './entry.js';

let listener = null;
let demoTimers = [];

function receiptHTML(entry, lang) {
  const items = entry.items.map((it) =>
    `<div class="item-line">${it.quantity} ${it.unit} ${it.name} \u00d7 \u20b9${it.unitPrice}</div>`
  ).join('');
  const due = entry.dueDate ? entry.dueDate : t('none', lang);
  return `
    <div class="receipt">
      <h3>${t('customer', lang)}</h3>
      <div class="cust-edit"><input type="text" id="cust-name" value="${entry.customer}" /></div>
      <h3>${t('items', lang)}</h3>
      ${items}
      <div class="amounts">
        <div class="amt-box total"><div class="label">${t('total', lang)}</div><div class="val">\u20b9${entry.total}</div></div>
        <div class="amt-box paid"><div class="label">${t('paid', lang)}</div><div class="val">\u20b9${entry.paid}</div></div>
        <div class="amt-box balance"><div class="label">${t('balance', lang)}</div><div class="val">\u20b9${entry.balance}</div></div>
        <div class="amt-box due due-grid"><div class="label">${t('dueDate', lang)}</div><div class="val">${due}</div></div>
      </div>
    </div>
  `;
}

export function buildReceiptSummary(entry, lang) {
  const items = entry.items.map((it) => `${it.quantity} ${it.unit} ${it.name}`).join(', ');
  return `${entry.customer}, ${items}, ${t('total', lang)} \u20b9${entry.total}, ${t('paid', lang)} \u20b9${entry.paid}, ${t('balance', lang)} \u20b9${entry.balance}. ${t('correct', lang)}?`;
}

export const check = {
  unmount() {
    if (listener) { try { listener.stop(); } catch (_) {} listener = null; }
    clearDemoTimers();
    demoTimers.forEach((id) => clearTimeout(id));
    demoTimers = [];
  },
  mount(container, params, ctx) {
    const entry = params.entry || state.currentEntry;
    if (!entry) { ctx.navigate('entry', {}, ctx); return; }
    setEntry(entry);
    const lang = state.lang;
    const locale = locales[lang] || 'en-IN';
    const el = document.createElement('div');
    el.className = 'screen review-screen';
    el.innerHTML = `
      <div class="topbar"><button class="back" id="back">&larr; ${t('back', lang)}</button>
      ${state.demoMode ? '<span class="demo-badge">DEMO</span>' : ''}</div>
      <h2>${t('reviewTitle', lang)}</h2>
      ${receiptHTML(entry, lang)}
      <div class="spoken-text" id="spoken"></div>
      <div class="btn-row">
        <button class="btn btn-green" id="btn-yes">${t('yes', lang)}</button>
        <button class="btn btn-red" id="btn-no">${t('no', lang)}</button>
      </div>
    `;
    container.appendChild(el);

    const summary = buildReceiptSummary(entry, lang);
    // Show spoken text on screen immediately, then speak (never block)
    el.querySelector('#spoken').textContent = summary;
    speak(summary, locale);

    // Editable customer name
    const custInput = el.querySelector('#cust-name');
    custInput.oninput = () => { entry.customer = custInput.value; state.currentEntry = entry; };

    // Voice confirmation — start immediately, no delay
    function startVoice() {
      if (!speechSupported) return;
      listener = startListening(
        locale,
        (combined, finalT, interim, isFinal) => {
          if (isFinal) {
            if (isAffirmative(finalT)) { stopVoice(); proceedYes(); }
            else if (isNegative(finalT)) { stopVoice(); proceedNo(); }
          } else if (isAffirmative(interim)) { stopVoice(); proceedYes(); }
          else if (isNegative(interim)) { stopVoice(); proceedNo(); }
        },
        () => {},
        () => {}
      );
    }
    function stopVoice() {
      if (listener) { try { listener.stop(); } catch (_) {} listener = null; }
    }

    function proceedYes() {
      stopVoice();
      ctx.navigate('confirmation', { entry }, ctx);
    }
    function proceedNo() {
      stopVoice();
      speak(t('apology', lang), locale);
      ctx.navigate('entry', {}, ctx);
    }

    el.querySelector('#btn-yes').onclick = proceedYes;
    el.querySelector('#btn-no').onclick = proceedNo;
    el.querySelector('#back').onclick = () => { stopVoice(); ctx.navigate('entry', {}, ctx); };

    if (!params.demo) startVoice();

    if (params.demo) {
      demoTimers.push(setTimeout(() => { proceedYes(); }, 1500));
    }
  },
};
