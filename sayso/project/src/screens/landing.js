import { t } from '../i18n.js';
import { state } from '../state.js';
import { startDemo } from './entry.js';

export const landing = {
  mount(container, params, ctx) {
    const lang = state.lang;
    const el = document.createElement('div');
    el.className = 'screen landing';
    el.innerHTML = `
      <div class="brand">Say<span class="dot">So</span></div>
      <div class="tagline">${t('tagline', lang)}<span class="alt">${t('taglineTa', lang)} · ${t('taglineHi', lang)}</span></div>
      <div class="hero">
        <h1>${t('hero', lang)}</h1>
        <p>${t('subline', lang)}</p>
      </div>
      <div class="ctas">
        <button class="btn btn-primary" id="btn-start">${t('start', lang)}</button>
        <button class="btn btn-secondary" id="btn-demo">${t('watchDemo', lang)}</button>
        <button class="btn btn-ghost" id="btn-dash">${t('dashboard', lang)}</button>
      </div>
      <div class="steps">
        <div class="step"><div class="step-icon">1</div><div class="step-text"><h3>${t('stepSay', lang)}</h3><p>${t('stepSayD', lang)}</p></div></div>
        <div class="step"><div class="step-icon">2</div><div class="step-text"><h3>${t('stepThey', lang)}</h3><p>${t('stepTheyD', lang)}</p></div></div>
        <div class="step"><div class="step-icon">3</div><div class="step-text"><h3>${t('stepSeal', lang)}</h3><p>${t('stepSealD', lang)}</p></div></div>
      </div>
      <div class="problem-strip">${t('problemStrip', lang)}</div>
      <div class="lang-switcher">
        <button data-lang="ta" class="${lang==='ta'?'active':''}">தமிழ்</button>
        <button data-lang="hi" class="${lang==='hi'?'active':''}">हिन्दी</button>
        <button data-lang="en" class="${lang==='en'?'active':''}">English</button>
      </div>
    `;
    container.appendChild(el);

    el.querySelector('#btn-start').onclick = () => ctx.navigate('language', {}, ctx);
    el.querySelector('#btn-demo').onclick = () => {
      state.demoMode = true;
      state.lang = 'ta';
      state.customerLang = 'hi';
      state.consented = true;
      window.dispatchEvent(new Event('langchange'));
      startDemo(ctx);
    };
    el.querySelector('#btn-dash').onclick = () => ctx.navigate('dashboard', {}, ctx);
    el.querySelectorAll('.lang-switcher button').forEach((b) => {
      b.onclick = () => {
        state.lang = b.dataset.lang;
        window.dispatchEvent(new Event('langchange'));
        this.mount(container, params, ctx);
        // re-mount by navigating
        ctx.navigate('landing', {}, ctx);
      };
    });
  },
};
