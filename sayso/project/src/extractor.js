// Mock extractor for Tamil script, Tanglish, Devanagari Hindi, Hinglish and English.
// Synchronous; runs in well under 50ms.

// ---- Digit normalization (Tamil ௦-௯, Devanagari ०-९) ----
const TA_DIGITS = '௦௧௨௩௪௫௬௭௮௯';
const HI_DIGITS = '०१२३४५६७८९';
function normalizeDigits(text) {
  let out = text;
  for (let i = 0; i < 10; i++) {
    out = out.split(TA_DIGITS[i]).join(String(i));
    out = out.split(HI_DIGITS[i]).join(String(i));
  }
  return out;
}

// ---- Number words ----
const NUMBER_WORDS = {
  // English
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  hundred: 100, 'five hundred': 500, 'thousand': 1000, lakh: 100000,
  // Hindi (romanized)
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, chh: 6, saat: 7, aath: 8, nau: 9, das: 10,
  hazaar: 1000, hazar: 1000, sau: 100, 'paanch sau': 500, pachees: 25, bees: 20, tis: 30, challis: 40, pachas: 50,
  // Hindi (Devanagari)
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'दस': 10, 'सौ': 100, 'पाँच सौ': 500, 'हज़ार': 1000,
  // Tamil (romanized / Tanglish)
  onnu: 1, rendu: 2, moonu: 3, naalu: 4, anju: 5, aaru: 6, ezhu: 7, ettu: 8, onpathu: 9, pattu: 10,
  nooru: 100, aayiram: 1000, ainooru: 500, irubathu: 20, muppathu: 30, naapathu: 40, aampathu: 50,
  // Tamil (script)
  'ஒன்று': 1, 'ஒரு': 1, 'இரண்டு': 2, 'ரெண்டு': 2, 'மூன்று': 3, 'நான்கு': 4, 'ஐந்து': 5, 'பத்து': 10,
  'நூறு': 100, 'ஐநூறு': 500, 'ஆயிரம்': 1000, 'இரண்டாயிரம்': 2000,
};

function normalizeNumbers(text) {
  let out = normalizeDigits(text);
  out = out.replace(/(\d+)\s*(?:rupees?|₹|rs\.?|r|rupaye|ரூபாய்|ரூ|रुपये)/gi, '₹$1');
  // multi-word first
  const sorted = Object.keys(NUMBER_WORDS).sort((a, b) => b.length - a.length);
  for (const w of sorted) {
    const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    out = out.replace(re, String(NUMBER_WORDS[w]));
  }
  // combine "2 1000" -> 2000, "5 100" -> 500
  out = out.replace(/(\d+)\s+(\d+)/g, (m, a, b) => {
    const ai = parseInt(a, 10);
    const bi = parseInt(b, 10);
    if (ai > 0 && (bi === 100 || bi === 1000 || bi === 100000)) return String(ai * bi);
    return m;
  });
  return out;
}

// ---- Credit / payment / currency words ----
const CREDIT_WORDS = ['credit', 'udhaar', 'கடன்', 'उधार', 'kadan'];
const PAID_WORDS = ['paid', 'diya', 'दिया', 'दिए', 'kuduthaan', 'kuduthaar', 'kuduthen', 'கொடுத்தான்', 'கொடுத்தார்', 'கொடுத்தேன்', 'குடுத்தான்', 'thara', 'tharu'];
const CURRENCY_WORDS = ['rupees', 'rupee', 'rupaye', 'rs', '₹', 'ரூபாய்', 'ரூ', 'रुपये', 'रुपया'];

// ---- Units ----
const UNIT_MAP = {
  bag: 'bag', bags: 'bag', bori: 'bag', borah: 'bag', 'மூட்டை': 'bag', moottai: 'bag', pocket: 'bag',
  kg: 'kg', kilo: 'kg', kilograms: 'kg', kilogram: 'kg', 'கிலோ': 'kg', 'किलो': 'kg',
  litre: 'litre', liter: 'litre', litres: 'litre', liters: 'litre', 'லிட்டர்': 'litre', 'लीटर': 'litre',
  piece: 'unit', pieces: 'unit', pcs: 'unit', 'துண்டு': 'unit', 'पीस': 'unit', unit: 'unit', units: 'unit',
  box: 'box', boxes: 'box', carton: 'box',
  dozen: 'dozen',
  metre: 'metre', meter: 'metre', metres: 'metre',
  foot: 'foot', feet: 'foot',
};

function parseUnit(word) {
  const w = (word || '').toLowerCase();
  return UNIT_MAP[w] || null;
}

const ITEM_KEYWORDS = ['cement', 'rice', 'wheat', 'atta', 'oil', 'sugar', 'salt', 'tea', 'milk', 'onion', 'onions', 'potato', 'potatoes', 'tomato', 'tomatoes', 'dal', 'toor dal', 'soap', 'biscuit', 'biscuits', 'fertilizer', 'seed', 'seeds', 'cloth', 'fabric', 'thread', 'engine oil', 'spark plug', 'brake pad', 'tyre', 'tire', 'tube', 'battery', 'copper', 'wire', 'pipe', 'sand', 'brick', 'bricks', 'steel', 'rod', 'rods', 'paint', 'mobile', 'sim',
  'சிமெண்ட்', 'அரிசி', 'எண்ணெய்', 'உப்பு', 'பால்', 'தேநீர்', 'துணி',
  'सीमेंट', 'चावल', 'तेल', 'नमक', 'दूध', 'चाय', 'कपड़ा'];

function findItems(text) {
  const items = [];
  const lower = text.toLowerCase();
  for (const kw of ITEM_KEYWORDS) {
    const idx = lower.indexOf(kw.toLowerCase());
    if (idx >= 0) {
      const before = lower.slice(Math.max(0, idx - 30), idx);
      const qMatch = before.match(/(\d+)\s*$/);
      const qty = qMatch ? parseInt(qMatch[1], 10) : 1;
      const after = lower.slice(idx + kw.length, idx + kw.length + 40);
      const pMatch = after.match(/(?:₹|rs\.?|rupees?)?\s*(\d+)/);
      const unitPrice = pMatch ? parseFloat(pMatch[1]) : 0;
      const unit = (kw === 'cement' || kw === 'சிமெண்ட்' || kw === 'सीमेंट') ? 'bag' : 'unit';
      items.push({ name: kw, quantity: qty, unit, unitPrice });
    }
  }
  return items;
}

function findDueDate(text) {
  const lower = text.toLowerCase();
  const m = lower.match(/(\d+)\s*days?/) || lower.match(/(\d+)\s*naal/) || lower.match(/(\d+)\s*deen/) || lower.match(/(\d+)\s*दिन/) || lower.match(/(\d+)\s*நாள்/);
  if (m) {
    const d = new Date();
    d.setDate(d.getDate() + parseInt(m[1], 10));
    return d.toISOString().slice(0, 10);
  }
  if (/next week|अगले हफ्ते|அடுத்த வார/.test(lower)) {
    const d = new Date(); d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  }
  if (/tomorrow|कल|நாளை/.test(lower)) {
    const d = new Date(); d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  }
  return null;
}

// Strip Tamil case suffixes and Hindi markers from a name token.
function cleanName(token) {
  let name = token;
  const suffixes = ['க்கு', 'கு', 'இடம்', 'ை', 'ோட', 'ோடு', 'ால்', 'ில்', 'ने', 'को', 'से', 'का', 'की', 'ke', 'ku', 'ko'];
  for (const s of suffixes) {
    if (name.length > s.length + 2 && name.endsWith(s)) {
      name = name.slice(0, name.length - s.length);
    }
  }
  return name;
}

function findCustomer(text) {
  // Pattern 1: proper-noun-like token near credit/paid words
  const patterns = [
    /([A-Z][a-z]+)\s+(?:took|ku|ko|ke|credit|udhaar|kuduthen|kuduthaar|kudutha|kuduthaan|paadi|paid|pay|thara)/,
    /([A-Z][a-z]+)\s+(?:க்கு|கு|இடம்)/,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) return cleanName(m[1]);
  }
  // Tamil script name: a run of Tamil letters at start before a number
  const taMatch = text.match(/([\u0B80-\u0BFF]{2,})/);
  if (taMatch) {
    const candidate = cleanName(taMatch[1]);
    // skip if it's a known keyword
    if (!['கடன்', 'கொடுத்தேன்', 'கொடுத்தான்', 'கொடுத்தார்', 'ரூபாய்', 'மூட்டை', 'கிலோ', 'லிட்டர்'].includes(candidate)) {
      return candidate;
    }
  }
  // Hindi script name
  const hiMatch = text.match(/([\u0900-\u097F]{2,})/);
  if (hiMatch) {
    const candidate = cleanName(hiMatch[1]);
    if (!['उधार', 'दिया', 'दिए', 'रुपये', 'किलो', 'लीटर', 'सीमेंट', 'चावल'].includes(candidate)) {
      return candidate;
    }
  }
  // fallback: first capitalized ASCII word
  const words = text.split(/\s+/);
  for (const w of words) {
    if (/^[A-Z][a-z]{2,}$/.test(w) && !['The', 'He', 'She', 'They', 'Credit', 'Paid'].includes(w)) return cleanName(w);
  }
  return 'Customer';
}

function extractAmounts(text) {
  const nums = [];
  const re = /₹?\s*(\d+(?:,\d{2,3})*(?:\.\d+)?)/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    nums.push(parseFloat(m[1].replace(/,/g, '')));
  }
  return nums;
}

export let usingMock = true;

export function detectMock() {
  const key = import.meta.env.VITE_LLM_API_KEY;
  usingMock = !key || String(key).trim() === '' || String(key).trim() === 'your_key_here';
  return usingMock;
}

// Synchronous mock extraction.
function mockExtract(text, locale) {
  const normalized = normalizeNumbers(text);
  const customer = findCustomer(text);
  const items = findItems(normalized);
  const nums = extractAmounts(normalized);

  // paid: look for paid-word followed by a number
  let paid = 0;
  for (const w of PAID_WORDS) {
    const re = new RegExp(w + '[^0-9₹]*₹?\\s*(\\d+)', 'i');
    const m = normalized.match(re);
    if (m) { paid = parseFloat(m[1]); break; }
  }
  if (paid === 0 && nums.length >= 2) paid = nums[nums.length - 1];

  // total: sum of item prices; else largest number that isn't paid; else first number
  let total = items.reduce((s, it) => s + (it.unitPrice * it.quantity), 0);
  if (total === 0) {
    const candidates = nums.filter((n) => n !== paid);
    if (candidates.length) total = Math.max(...candidates);
    else if (nums.length) total = nums[0];
  }

  const balance = Math.max(0, total - paid);
  const dueDate = findDueDate(normalized);

  const missing = [];
  if (!customer || customer === 'Customer') missing.push('customer');
  if (items.length === 0) missing.push('items');
  if (total === 0) missing.push('total');
  if (paid === 0) missing.push('paid');

  return {
    customer,
    items: items.length ? items : [{ name: 'item', quantity: 1, unit: 'unit', unitPrice: total || 0 }],
    total: Math.round(total),
    paid: Math.round(paid),
    balance: Math.round(balance),
    dueDate,
    rawText: text,
    locale,
    missing,
  };
}

// LLM extraction (replaceable). Only used when VITE_LLM_API_KEY is set.
async function llmExtract(text, locale) {
  const key = import.meta.env.VITE_LLM_API_KEY;
  const url = 'https://api.openai.com/v1/chat/completions';
  const prompt = `Extract a credit ledger entry from this shopkeeper statement. Return JSON only with fields: customer (string), items (array of {name, quantity (number), unit, unitPrice (number)}), total (number), paid (number), balance (number), dueDate (YYYY-MM-DD or null), missing (array of strings). Locale: ${locale}. Statement: "${text}"`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }], temperature: 0 }),
  });
  if (!res.ok) throw new Error('LLM request failed');
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || '{}';
  const parsed = JSON.parse(content.replace(/```json|```/g, '').trim());
  parsed.rawText = text;
  parsed.locale = locale;
  parsed.missing = parsed.missing || [];
  return parsed;
}

// extractCreditEntry is async for API compatibility; mock path is synchronous inside.
export async function extractCreditEntry(text, locale = 'en-IN') {
  if (detectMock()) {
    return mockExtract(text, locale);
  }
  try {
    return await llmExtract(text, locale);
  } catch (e) {
    usingMock = true;
    return mockExtract(text, locale);
  }
}

// Exported test phrases (6) for the Entry screen "Try a sample" list.
export const SAMPLE_PHRASES = [
  { label: 'ரமேஷுக்கு 2 மூட்டை சிமெண்ட் கடன் கொடுத்தேன் 500 ரூபாய் கொடுத்தான்', text: 'ரமேஷுக்கு 2 மூட்டை சிமெண்ட் கடன் கொடுத்தேன் 500 ரூபாய் கொடுத்தான்', locale: 'ta-IN' },
  { label: 'லட்சுமி ஐந்து கிலோ அரிசி கடன் முழுசா கொடுத்தா', text: 'லட்சுமி ஐந்து கிலோ அரிசி கடன் முழுசா கொடுத்தா 300 ரூபாய்', locale: 'ta-IN' },
  { label: 'Ramesh ku 2 bag cement credit la kuduthen, 500 rupees kuduthaan', text: 'Ramesh ku 2 bag cement credit la kuduthen, 500 rupees kuduthaan, due in 7 days', locale: 'ta-IN' },
  { label: 'रमेश को 2 बोरी सीमेंट उधार, 500 रुपये दिए', text: 'रमेश को 2 बोरी सीमेंट उधार दिए, 500 रुपये दिए, 7 दिन में', locale: 'hi-IN' },
  { label: 'Imran ko 2 litre engine oil udhaar, 200 diya', text: 'Imran ko 2 litre engine oil udhaar, 200 diya', locale: 'hi-IN' },
  { label: 'Ramesh took 2 bags of cement on credit, paid 500', text: 'Ramesh took 2 bags of cement on credit, paid 500, due in 7 days', locale: 'en-IN' },
];
