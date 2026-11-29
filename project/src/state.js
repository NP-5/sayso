// Shared app state (module-level, simple)
export const state = {
  lang: 'en', // shopkeeper language
  customerLang: 'en',
  consented: false,
  currentEntry: null, // extracted entry being processed
  sealedRecord: null,
  demoMode: false,
};

export function setLang(l) {
  state.lang = l;
}
export function setCustomerLang(l) {
  state.customerLang = l;
}
export function setEntry(e) {
  state.currentEntry = e;
}
export function setSealed(r) {
  state.sealedRecord = r;
}
