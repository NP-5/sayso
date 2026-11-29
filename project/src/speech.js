export const speechSupported =
  typeof window !== 'undefined' &&
  ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

function getRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

// Create a fresh SpeechRecognition each tap. continuous=false, interimResults=true, maxAlternatives=3.
// On the first final result, stop immediately and run extraction — do not wait for onend.
export function startListening(locale, onResult, onEnd, onError) {
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    if (onError) onError('unsupported');
    return { stop: () => {}, aborted: true };
  }
  const rec = new Ctor();
  rec.lang = locale || 'en-IN';
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 3;
  let finalText = '';
  let stopped = false;

  rec.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) {
        finalText = res[0].transcript;
        // fire final immediately, stop recognition, run extraction without waiting for onend
        if (!stopped) {
          stopped = true;
          try { rec.stop(); } catch (_) {}
          onResult(finalText, finalText, '', true);
          if (onEnd) onEnd(finalText);
        }
      } else {
        interim += res[0].transcript;
      }
    }
    if (!stopped) onResult(finalText + interim, finalText, interim, false);
  };
  rec.onerror = (e) => {
    if (onError) onError(e.error || 'error');
  };
  rec.onend = () => {
    if (!stopped) {
      stopped = true;
      if (onEnd) onEnd(finalText);
    }
  };

  try {
    rec.start();
  } catch (e) {
    if (onError) onError('start-failed');
  }
  return {
    stop: () => {
      stopped = true;
      try { rec.stop(); } catch (_) {}
    },
  };
}

// ---- Voice loading with voiceschanged + retry up to 2s ----
let voicesCache = [];
let voicesReady = false;

function loadVoices() {
  if (typeof speechSynthesis === 'undefined') return;
  voicesCache = speechSynthesis.getVoices() || [];
  if (voicesCache.length) voicesReady = true;
}
if (typeof speechSynthesis !== 'undefined') {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}

export function ensureVoices() {
  return new Promise((resolve) => {
    if (voicesReady) return resolve(voicesCache);
    if (typeof speechSynthesis === 'undefined') return resolve([]);
    let tries = 0;
    const maxTries = 20; // 20 * 100ms = 2s
    const iv = setInterval(() => {
      tries++;
      loadVoices();
      if (voicesReady || tries >= maxTries) {
        clearInterval(iv);
        resolve(voicesCache);
      }
    }, 100);
  });
}

export function getVoices() {
  return voicesCache;
}

// Pick a voice whose lang starts with the locale or its prefix.
export function pickVoice(locale) {
  if (!voicesCache.length) loadVoices();
  const langPrefix = (locale || 'en-IN').split('-')[0];
  const exact = voicesCache.find((v) => v.lang === locale);
  if (exact) return exact;
  const prefix = voicesCache.find((v) => v.lang && v.lang.startsWith(langPrefix));
  if (prefix) return prefix;
  const en = voicesCache.find((v) => v.lang && v.lang.startsWith('en'));
  return en || null;
}

export function hasVoiceForLocale(locale) {
  if (!voicesCache.length) loadVoices();
  const langPrefix = (locale || 'en-IN').split('-')[0];
  return voicesCache.some((v) => v.lang === locale || (v.lang && v.lang.startsWith(langPrefix)));
}

// Never wait for speech to finish before showing the next screen. Fire-and-forget.
export function speak(text, locale) {
  if (typeof speechSynthesis === 'undefined' || !text) return Promise.resolve();
  return ensureVoices().then(() => {
    try { speechSynthesis.cancel(); } catch (_) {}
    const u = new SpeechSynthesisUtterance(text);
    u.lang = locale || 'en-IN';
    const v = pickVoice(locale);
    if (v) u.voice = v;
    u.rate = 0.9;
    u.onend = () => {};
    u.onerror = () => {};
    speechSynthesis.speak(u);
    return Promise.resolve();
  });
}

// Speak and return the voice name that was used (or null). Sets both lang and voice.
export function speakWithResult(text, locale) {
  if (typeof speechSynthesis === 'undefined' || !text) return Promise.resolve(null);
  return ensureVoices().then(() => {
    try { speechSynthesis.cancel(); } catch (_) {}
    const u = new SpeechSynthesisUtterance(text);
    u.lang = locale || 'en-IN';
    const v = pickVoice(locale);
    if (v) u.voice = v;
    u.rate = 0.9;
    u.onend = () => {};
    u.onerror = () => {};
    speechSynthesis.speak(u);
    return v ? v.name : null;
  });
}

// Return all voices whose lang matches the locale or its prefix.
export function voicesForLocale(locale) {
  if (!voicesCache.length) loadVoices();
  const langPrefix = (locale || 'en-IN').split('-')[0];
  return voicesCache.filter((v) => v.lang === locale || (v.lang && v.lang.startsWith(langPrefix)));
}

export function stopSpeaking() {
  if (typeof speechSynthesis !== 'undefined') {
    try { speechSynthesis.cancel(); } catch (_) {}
  }
}

const YES_WORDS = ['yes', 'yeah', 'ok', 'okay', 'correct', 'right', 'aama', 'aamaa', 'aamam', 'seri', 'sari', 'haan', 'ha', 'ho', 'thik', 'bilkul', 'sahi', 'ஆமா', 'சரி', 'ஆம்', 'हाँ', 'ठीक', 'सही'];
const NO_WORDS = ['no', 'nope', 'wrong', 'illa', 'illai', 'venda', 'vendam', 'nahi', 'nahin', 'galat', 'இல்ல', 'வேண்டாம்', 'नहीं', 'गलत'];

export function isAffirmative(text) {
  const s = (text || '').toLowerCase().trim();
  if (!s) return false;
  return YES_WORDS.some((w) => s.includes(w.toLowerCase()));
}

export function isNegative(text) {
  const s = (text || '').toLowerCase().trim();
  if (!s) return false;
  return NO_WORDS.some((w) => s.includes(w.toLowerCase()));
}
