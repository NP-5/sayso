export async function hashRecord(obj) {
  const data = JSON.stringify(obj);
  const buf = new TextEncoder().encode(data);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  const arr = Array.from(new Uint8Array(digest));
  return arr.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function truncateHash(h, len = 12) {
  if (!h) return '';
  return h.slice(0, len);
}
