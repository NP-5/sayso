import { t } from '../i18n.js';
import { state, setEntry } from '../state.js';
import { speak, startListening, isAffirmative, isNegative, speechSupported } from '../speech.js';
import { locales } from '../i18n.js';
import { buildReceiptSummary } from './check.js';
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
      <div class="cust">${entry.customer}</div>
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

export const confirmation = {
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
    const el = document.createElement('div');
    el.className = 'screen confirm-screen';
    el.innerHTML = `
      <div class="topbar"><button class="back" id="back">&larr; ${t('back', lang)}</button>
      ${state.demoMode ? '<span class="demo-badge">DEMO</span>' : ''}</div>
      <div class="pass-phone">${t('passPhone', lang)}<span class="name">${entry.customer}</span></div>
      <div class="lang-switcher" id="clang">
        <button data-lang="ta" class="${state.customerLang==='ta'?'active':''}">தமிழ்</button>
        <button data-lang="hi" class="${state.customerLang==='hi'?'active':''}">हिन्दी</button>
        <button data-lang="en" class="${state.customerLang==='en'?'active':''}">English</button>
      </div>
      <h2>${t('customerLang', state.customerLang)}</h2>
      ${receiptHTML(entry, state.customerLang)}
      <div class="spoken-text" id="spoken"></div>
      <div class="btn-row">
        <button class="btn btn-green" id="btn-yes">${t('yes', state.customerLang)}</button>
        <button class="btn btn-red" id="btn-no">${t('no', state.customerLang)}</button>
      </div>
    `;
    container.appendChild(el);

    const cLocale = locales[state.customerLang] || 'en-IN';
    const summary = buildReceiptSummary(entry, state.customerLang);
    el.querySelector('#spoken').textContent = `${t('passPhone', state.customerLang)} ${entry.customer}. ${summary}`;
    speak(`${t('passPhone', state.customerLang)} ${entry.customer}. ${summary}`, cLocale);

    function startVoice() {
      if (!speechSupported) return;
      listener = startListening(
        cLocale,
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
      ctx.navigate('seal', { entry }, ctx);
    }
    function proceedNo() {
      stopVoice();
      speak(t('apology', state.customerLang), cLocale);
      ctx.navigate('entry', {}, ctx);
    }

    el.querySelector('#btn-yes').onclick = proceedYes;
    el.querySelector('#btn-no').onclick = proceedNo;
    el.querySelector('#back').onclick = () => { stopVoice(); ctx.navigate('check', { entry }, ctx); };

    el.querySelectorAll('#clang button').forEach((b) => {
      b.onclick = () => {
        state.customerLang = b.dataset.lang;
        this.mount(container, params, ctx);
      };
    });

    if (!params.demo) startVoice();

    if (params.demo) {
      demoTimers.push(setTimeout(() => { proceedYes(); }, 1500));
    }
  },
};
