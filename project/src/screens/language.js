import { t } from '../i18n.js';
import { state } from '../state.js';
import { locales } from '../i18n.js';
import { ensureVoices, voicesForLocale, pickVoice, speakWithResult } from '../speech.js';

export const language = {
  mount(container, params, ctx) {
    const lang = state.lang;
    const el = document.createElement('div');
    el.className = 'screen lang-screen';

    if (!state.consented) {
      el.innerHTML = `
        <div class="consent">
          <h2>${t('consentTitle', lang)}</h2>
          <button class="btn btn-primary" id="btn-accept">${t('accept', lang)}</button>
        </div>
      `;
      container.appendChild(el);
      el.querySelector('#btn-accept').onclick = () => {
        state.consented = true;
        this.mount(container, params, ctx);
      };
      return;
    }

    el.innerHTML = `
      <div class="topbar"><button class="back" id="back">&larr; ${t('back', lang)}</button></div>
      <h2>${t('chooseLang', lang)}</h2>
      <button class="lang-btn" data-lang="ta">${t('tamil', lang)}</button>
      <button class="lang-btn" data-lang="hi">${t('hindi', lang)}</button>
      <button class="lang-btn" data-lang="en">${t('english', lang)}</button>
      <button class="btn btn-ghost" id="voice-check">${t('voiceCheck', lang)}</button>
      <div id="voice-check-result"></div>
    `;
    container.appendChild(el);
    el.querySelector('#back').onclick = () => ctx.navigate('landing', {}, ctx);

    const resultEl = el.querySelector('#voice-check-result');
    el.querySelector('#voice-check').onclick = async () => {
      await ensureVoices();
      const ta = voicesForLocale('ta-IN');
      const hi = voicesForLocale('hi-IN');
      const en = voicesForLocale('en-IN');

      const locale = locales[lang] || 'en-IN';
      const sample = {
        'ta-IN': 'வணக்கம், இது குரல் சோதனை.',
        'hi-IN': 'नमस्ते, यह वॉइस टेस्ट है।',
        'en-IN': 'Hello, this is a voice test.',
      }[locale] || 'Hello, this is a voice test.';

      const hasMatch = voicesForLocale(locale).length > 0;
      const chosen = pickVoice(locale);
      const usedName = await speakWithResult(sample, locale);

      let counts = '';
      counts += `<div class="voice-count"><span class="vc-label">தமிழ் ta-IN</span><span class="vc-num ${ta.length ? 'ok' : 'bad'}">${ta.length}</span></div>`;
      counts += `<div class="voice-count"><span class="vc-label">हिन्दी hi-IN</span><span class="vc-num ${hi.length ? 'ok' : 'bad'}">${hi.length}</span></div>`;
      counts += `<div class="voice-count"><span class="vc-label">English en-IN</span><span class="vc-num ${en.length ? 'ok' : 'bad'}">${en.length}</span></div>`;

      let statusLine;
      if (hasMatch && usedName) {
        statusLine = `<div class="voice-status ok">${t('voiceFound', lang)}: ${usedName}</div>`;
      } else if (lang === 'ta') {
        statusLine = `<div class="voice-status bad">${t('voiceNotFound', lang)}</div>`;
      } else if (lang === 'hi') {
        statusLine = `<div class="voice-status bad">${t('voiceNotFound', lang)}</div>`;
      } else {
        statusLine = `<div class="voice-status bad">${t('voiceNotFound', lang)}</div>`;
      }

      let bigText = '';
      if (!hasMatch) {
        bigText = `<div class="voice-big-text">${sample}</div>`;
      }

      resultEl.innerHTML = `
        <div class="voice-panel">
          <div class="voice-counts">${counts}</div>
          ${statusLine}
          ${bigText}
        </div>
      `;

      // If no matching voice, speak the numbers with the English voice as backup
      if (!hasMatch) {
        const numbersSample = '500, 700, 1200';
        const enVoice = pickVoice('en-IN');
        if (enVoice) {
          try { speechSynthesis.cancel(); } catch (_) {}
          const u = new SpeechSynthesisUtterance(numbersSample);
          u.lang = 'en-IN';
          u.voice = enVoice;
          u.rate = 0.9;
          speechSynthesis.speak(u);
        }
      }
    };

    el.querySelectorAll('.lang-btn').forEach((b) => {
      b.onclick = () => {
        state.lang = b.dataset.lang;
        window.dispatchEvent(new Event('langchange'));
        ctx.navigate('entry', {}, ctx);
      };
    });
  },
};
