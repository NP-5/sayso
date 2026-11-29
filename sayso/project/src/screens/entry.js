import { t } from '../i18n.js';
import { state, setEntry } from '../state.js';
import { startListening, speak, speechSupported } from '../speech.js';
import { extractCreditEntry, SAMPLE_PHRASES } from '../extractor.js';
import { locales } from '../i18n.js';

let activeListener = null;
let demoTimers = [];

export function clearDemoTimers() {
  demoTimers.forEach((id) => clearTimeout(id));
  demoTimers = [];
}

export const entry = {
  unmount() {
    if (activeListener) { try { activeListener.stop(); } catch (_) {} activeListener = null; }
    clearDemoTimers();
  },
  mount(container, params, ctx) {
    const lang = state.lang;
    const locale = locales[lang] || 'en-IN';
    const el = document.createElement('div');
    el.className = 'screen entry-screen';
    el.innerHTML = `
      <div class="topbar"><button class="back" id="back">&larr; ${t('back', lang)}</button>
      ${state.demoMode ? '<span class="demo-badge">DEMO</span>' : ''}</div>
      <h2>${t('tapMic', lang)}</h2>
      <div class="mic-wrap">
        <button class="mic-btn" id="mic"><div class="mic-icon"></div><div class="pulse"></div></button>
        <div class="mic-label" id="mic-label">${t('tapMic', lang)}</div>
      </div>
      <div class="transcript-box" id="transcript"><span class="placeholder">${t('transcript', lang)}\u2026</span></div>
      <div id="error"></div>
      <div class="text-fallback">
        <input type="text" id="text-input" placeholder="${t('typeFallback', lang)}" />
        <button class="btn btn-secondary" id="btn-text">${t('submitText', lang)}</button>
      </div>
      <div class="samples">
        <div class="samples-title">${t('trySample', lang)}</div>
        ${SAMPLE_PHRASES.map((s, i) => `<button class="sample-btn" data-i="${i}">${s.label}</button>`).join('')}
      </div>
    `;
    container.appendChild(el);

    const micBtn = el.querySelector('#mic');
    const micLabel = el.querySelector('#mic-label');
    const transcriptBox = el.querySelector('#transcript');
    const errorBox = el.querySelector('#error');
    const textInput = el.querySelector('#text-input');

    let recording = false;
    let finalText = '';
    let failCount = 0;

    function showError(msg) {
      errorBox.innerHTML = `<div class="error-msg">${msg}</div>`;
    }
    function clearError() { errorBox.innerHTML = ''; }

    function updateTranscript(text) {
      transcriptBox.innerHTML = text ? `<span>${text}</span>` : `<span class="placeholder">${t('transcript', lang)}\u2026</span>`;
    }

    // Extraction is synchronous (mock); show Processing state, then navigate immediately.
    function processText(text) {
      if (!text || !text.trim()) return;
      clearError();
      micLabel.textContent = t('processing', lang);
      const extracted = extractCreditEntry(text, locale);
      // resolve if it's a promise (LLM path); mock returns a value but wrapped async
      Promise.resolve(extracted).then((ex) => {
        setEntry(ex);
        ctx.navigate('check', { entry: ex }, ctx);
      });
    }

    function startRec() {
      if (!speechSupported) {
        showError(t('micDenied', lang));
        textInput.focus();
        return;
      }
      recording = true;
      micBtn.classList.add('recording');
      micLabel.textContent = t('listening', lang);
      finalText = '';
      updateTranscript('');
      clearError();
      failCount = 0;

      activeListener = startListening(
        locale,
        (combined, finalT, interim, isFinal) => {
          if (isFinal && finalT) {
            finalText = finalT;
            updateTranscript(finalText);
            stopRec();
            processText(finalText);
          } else {
            updateTranscript(finalT || interim);
          }
        },
        (finalT) => {
          // onend (no final fired) — only process if we have text and haven't already
          if (recording) {
            stopRec();
            if (finalT && finalT.trim()) {
              processText(finalT);
            }
          }
        },
        (err) => {
          stopRec();
          failCount++;
          if (err === 'no-speech') {
            speak(t('speakAgain', lang), locale);
            showError(t('speakAgain', lang));
          } else if (err === 'network') {
            showError(t('networkError', lang));
            textInput.focus();
          } else if (err === 'not-allowed' || err === 'service-not-allowed') {
            showError(t('micHowTo', lang));
            textInput.focus();
          } else if (err === 'unsupported') {
            showError(t('micDenied', lang));
            textInput.focus();
          } else {
            showError(t('speakAgain', lang));
          }
          if (failCount >= 2) {
            textInput.focus();
          }
        }
      );
    }

    function stopRec() {
      recording = false;
      micBtn.classList.remove('recording');
      micLabel.textContent = t('tapMic', lang);
      if (activeListener) { try { activeListener.stop(); } catch (_) {} activeListener = null; }
    }

    micBtn.onclick = () => {
      if (recording) {
        stopRec();
        if (finalText) processText(finalText);
      } else {
        startRec();
      }
    };

    el.querySelector('#btn-text').onclick = () => {
      const v = textInput.value.trim();
      if (v) { stopRec(); processText(v); }
    };
    textInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const v = textInput.value.trim();
        if (v) { stopRec(); processText(v); }
      }
    });

    // Sample phrases
    el.querySelectorAll('.sample-btn').forEach((b) => {
      b.onclick = () => {
        const s = SAMPLE_PHRASES[parseInt(b.dataset.i, 10)];
        textInput.value = s.text;
        updateTranscript(s.text);
        processText(s.text);
      };
    });

    el.querySelector('#back').onclick = () => {
      stopRec();
      ctx.navigate('landing', {}, ctx);
    };

    if (params && params.demo) {
      runDemo(ctx, el, locale);
    }
  },
};

export function startDemo(ctx) {
  ctx.navigate('entry', { demo: true }, ctx);
}

function runDemo(ctx, el, locale) {
  const transcriptBox = el.querySelector('#transcript');
  const micLabel = el.querySelector('#mic-label');
  const demoText = 'Ramesh ku 2 bag cement credit la kuduthen, 500 rupees kuduthaan, due in 7 days';
  let i = 0;
  micLabel.textContent = t('listening', 'ta');

  const typeTimer = setInterval(() => {
    i += 2;
    transcriptBox.innerHTML = `<span>${demoText.slice(0, i)}</span>`;
    if (i >= demoText.length) {
      clearInterval(typeTimer);
      demoTimers.push(setTimeout(() => {
        micLabel.textContent = t('processing', 'ta');
        const extracted = extractCreditEntry(demoText, 'ta-IN');
        Promise.resolve(extracted).then((ex) => {
          state.currentEntry = ex;
          const summary = `${ex.customer}, ${ex.items.map((it) => it.quantity + ' ' + it.unit + ' ' + it.name).join(', ')}, ${t('paid', 'ta')} ${ex.paid}, ${t('balance', 'ta')} ${ex.balance}. ${t('correct', 'ta')}?`;
          speak(summary, 'ta-IN');
          demoTimers.push(setTimeout(() => {
            ctx.navigate('check', { entry: ex, demo: true }, ctx);
          }, 1500));
        });
      }, 400));
    }
  }, 100);
}
