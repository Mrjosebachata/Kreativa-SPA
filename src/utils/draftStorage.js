export function readDraft(key) {
  if (!key || typeof window === 'undefined') return null;
  try { return JSON.parse(window.localStorage.getItem(key) || 'null'); }
  catch (error) { console.warn('No se pudo recuperar el borrador:', error); return null; }
}

export function writeDraft(key, value) {
  if (!key || typeof window === 'undefined') return;
  try { window.localStorage.setItem(key, JSON.stringify(value)); }
  catch (error) { console.warn('No se pudo guardar el borrador:', error); }
}

export function clearDraft(key) {
  if (!key || typeof window === 'undefined') return;
  window.localStorage.removeItem(key);
}
