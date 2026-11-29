import { t } from '../i18n.js';
import { state } from '../state.js';
import { getAllEntries, updateEntry } from '../db.js';
import { hashRecord, truncateHash } from '../crypto.js';
import { speak, startListening, speechSupported } from '../speech.js';
import { locales } from '../i18n.js';

function statusOf(rec) {
  if (rec.status === 'disputed') return 'disputed';
  if (rec.balance <= 0) return 'settled';
  if (rec.bothYes) return 'confirmed';
  return 'pending';
}

function payStatusOf(rec) {
  if (rec.paid <= 0) return 'unpaid';
  if (rec.paid >= rec.total) return 'paid';
  return 'partial';
}

function dueSoon(rec) {
  if (!rec.dueDate) return false;
  const d = new Date(rec.dueDate);
  const now = new Date();
  const diff = (d - now) / 86400000;
  return diff <= 2 && diff >= 0;
}

function summarizeItems(rec) {
  return rec.items.map((it) => `${it.quantity} ${it.unit} ${it.name}`).join(', ');
}

export const dashboard = {
  mount(container, params, ctx) {
    const lang = state.lang;
    const el = document.createElement('div');
    el.className = 'screen dash-screen';
    el.innerHTML = `
      <div class="topbar"><button class="back" id="back">&larr;</button>
      ${state.demoMode ? '<span class="demo-badge">DEMO</span>' : ''}</div>
      <div class="dash-header"><h2>${t('dashboard', lang)}</h2>
      <button class="btn btn-primary" style="width:auto;min-height:48px;padding:8px 16px;font-size:14px" id="btn-new">${t('newEntry', lang)}</button></div>
      <div id="reminders"></div>
      <div class="strip" id="strip"></div>
      <input class="search-input" id="search" placeholder="${t('searchCustomer', lang)}" />
      <div id="list"></div>
    `;
    container.appendChild(el);
    el.querySelector('#back').onclick = () => ctx.navigate('landing', {}, ctx);
    el.querySelector('#btn-new').onclick = () => { state.demoMode = false; ctx.navigate('language', {}, ctx); };

    const search = el.querySelector('#search');
    search.oninput = () => renderList(el, ctx, search.value);

    renderAll(el, ctx);

    // Voice command listener for part-payment / dispute
    if (speechSupported) {
      const micFab = document.createElement('button');
      micFab.className = 'btn btn-ghost';
      micFab.style.cssText = 'position:fixed;bottom:90px;right:16px;width:56px;height:56px;min-height:56px;border-radius:50%;padding:0;font-size:20px;z-index:40;';
      micFab.textContent = '\u{1F3A4}';
      micFab.title = 'Voice command';
      document.body.appendChild(micFab);
      this._micFab = micFab;
      let listening = false;
      let cur = null;
      micFab.onclick = () => {
        if (listening) { if (cur) { try { cur.stop(); } catch (_) {} } listening = false; return; }
        listening = true;
        cur = startListening(locales[lang] || 'en-IN',
          async (combined, finalT, interim, isFinal) => {
            const s = (isFinal ? finalT : interim).toLowerCase();
            const paidMatch = s.match(/(\w+)\s+(?:paid|thara|diya)\s+\u20b9?(\d+)/) || s.match(/(\w+)\s+(?:paid|thara|diya)\s+(\d+)/);
            if (paidMatch) {
              const custName = paidMatch[1];
              const amt = parseInt(paidMatch[2], 10);
              await addPartPayment(custName, amt);
              if (cur) { try { cur.stop(); } catch (_) {} }
              listening = false;
              renderAll(el, ctx);
              speak(t('voiceCmdPaid', lang), locales[lang]);
            }
            if (/\bdispute|தகராறு|विवाद\b/.test(s)) {
              const nameMatch = s.match(/(\w+)\s+(?:dispute|தகராறு|विवाद)/);
              if (nameMatch) {
                await markDispute(nameMatch[1]);
                if (cur) { try { cur.stop(); } catch (_) {} }
                listening = false;
                renderAll(el, ctx);
                speak(t('markedDispute', lang), locales[lang]);
              }
            }
          },
          () => { listening = false; },
          () => { listening = false; }
        );
      };
    }
  },
  unmount() {
    if (this._micFab) { this._micFab.remove(); this._micFab = null; }
  },
};

async function addPartPayment(name, amount) {
  const all = await getAllEntries();
  const rec = all.find((r) => r.customer.toLowerCase() === name.toLowerCase() && r.balance > 0);
  if (!rec) return;
  const newPaid = rec.paid + amount;
  const newBalance = Math.max(0, rec.total - newPaid);
  await updateEntry(rec.id, { paid: newPaid, balance: newBalance });
}

async function markDispute(name) {
  const all = await getAllEntries();
  const rec = all.find((r) => r.customer.toLowerCase() === name.toLowerCase());
  if (!rec) return;
  await updateEntry(rec.id, { status: 'disputed' });
}

async function renderAll(el, ctx) {
  const all = await getAllEntries();
  // reminders
  const remindersEl = el.querySelector('#reminders');
  const dueSoonRecs = all.filter(dueSoon);
  if (dueSoonRecs.length) {
    remindersEl.innerHTML = dueSoonRecs.map((r) =>
      `<div class="reminder-banner"><div class="title">\u26a0\ufe0f ${t('reminders', state.lang)}</div>${r.customer} ${t('dueReminder', state.lang)} ${Math.ceil((new Date(r.dueDate) - new Date())/86400000)} ${t('days', state.lang)}</div>`
    ).join('');
    // speak first reminder once
    speak(`${dueSoonRecs[0].customer} ${t('dueReminder', state.lang)} ${Math.ceil((new Date(dueSoonRecs[0].dueDate) - new Date())/86400000)} ${t('days', state.lang)}`, locales[state.lang] || 'en-IN');
  } else {
    remindersEl.innerHTML = '';
  }
  // strip
  const confirmed = all.filter((r) => r.bothYes).reduce((s, r) => s + r.balance, 0);
  const unconfirmed = all.filter((r) => !r.bothYes).reduce((s, r) => s + r.balance, 0);
  el.querySelector('#strip').innerHTML = `
    <div class="box"><div class="val">\u20b9${confirmed}</div><div class="lbl">${t('confirmed', state.lang)}</div></div>
    <div class="box"><div class="val">\u20b9${unconfirmed}</div><div class="lbl">${t('pending', state.lang)}</div></div>
  `;
  renderList(el, ctx, el.querySelector('#search').value);
}

async function renderList(el, ctx, query) {
  const lang = state.lang;
  let all = await getAllEntries();
  all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  if (query && query.trim()) {
    const q = query.toLowerCase();
    all = all.filter((r) => r.customer.toLowerCase().includes(q));
  }
  // group by customer
  const groups = {};
  for (const r of all) {
    if (!groups[r.customer]) groups[r.customer] = [];
    groups[r.customer].push(r);
  }
  const listEl = el.querySelector('#list');
  if (!all.length) {
    listEl.innerHTML = `<div style="text-align:center;color:var(--grey);padding:30px">${t('noEntries', lang)}</div>`;
    return;
  }
  let html = '';
  for (const [cust, recs] of Object.entries(groups)) {
    const bal = recs.reduce((s, r) => s + r.balance, 0);
    html += `<div class="cust-group">
      <div class="cust-head">
        <div class="cust-name">${cust} <span style="font-size:12px;color:var(--grey)">(${recs.length})</span></div>
        <div class="cust-bal ${bal<=0?'zero':''}">\u20b9${bal}</div>
      </div>`;
    for (const r of recs) {
      const ps = payStatusOf(r);
      const st = statusOf(r);
      const date = new Date(r.timestamp).toLocaleDateString();
      html += `<div class="entry-row ${r.isDemo?'demo':''}">
        <div class="top">
          <span>${date}</span>
          <span class="chip ${ps}">${t(ps, lang)}</span>
        </div>
        <div class="items-sum">${summarizeItems(r)} \u00b7 \u20b9${r.total} / \u20b9${r.paid} / \u20b9${r.balance}</div>
        <div class="chips" style="margin:4px 0">
          <span class="chip ${st}">${t(st, lang)}</span>
          ${r.isDemo?'<span class="chip demo">DEMO</span>':''}
          ${dueSoon(r)?`<span class="chip duesoon">${t('dueSoon', lang)}</span>`:''}
        </div>
        <div class="actions">
          <button class="verify" data-id="${r.id}">${t('verify', lang)}</button>
          <button class="tamper" data-id="${r.id}">${t('tamperTest', lang)}</button>
        </div>
        <div class="verify-msg" id="vm-${r.id}"></div>
      </div>`;
    }
    html += `</div>`;
  }
  listEl.innerHTML = html;

  // wire buttons
  listEl.querySelectorAll('.verify').forEach((b) => {
    b.onclick = async () => {
      const id = b.dataset.id;
      const rec = all.find((r) => r.id === id);
      const content = { id: rec.id, timestamp: rec.timestamp, customer: rec.customer, items: rec.items, total: rec.total, paid: rec.paid, balance: rec.balance, dueDate: rec.dueDate, rawText: rec.rawText, locale: rec.locale };
      const h = await hashRecord(content);
      const ok = h === rec.hash;
      const vm = listEl.querySelector(`#vm-${id}`);
      if (ok) {
        vm.innerHTML = `${t('untampered', lang)}`;
        vm.className = 'verify-msg ok';
        b.className = 'verify verify-ok';
      } else {
        vm.innerHTML = `${t('changed', lang)}`;
        vm.className = 'verify-msg bad';
        b.className = 'verify verify-bad';
      }
    };
  });
  listEl.querySelectorAll('.tamper').forEach((b) => {
    b.onclick = async () => {
      const id = b.dataset.id;
      const rec = all.find((r) => r.id === id);
      // mutate paid field (not re-hashing) to demonstrate detection
      await updateEntry(id, { paid: rec.paid + 1 });
      b.textContent = 'Mutated \u2713';
      // re-render to show failure on verify
      renderAll(el, ctx);
    };
  });
}
