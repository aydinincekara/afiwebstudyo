// Projeler bu tarayıcıda, IndexedDB içinde durur. Depo kullanılamıyorsa bellekte tutulur ve kullanıcı uyarılır.
const AD = 'afi-web-studyo', BELLEK = new Map();
let vt = null, bellekte = false;

function ac() {
  vt ||= new Promise((tamam, olmadi) => {
    const i = indexedDB.open(AD, 1);
    i.onupgradeneeded = () => i.result.createObjectStore('projeler', { keyPath: 'kimlik' });
    i.onsuccess = () => tamam(i.result);
    i.onerror = () => olmadi(i.error);
    i.onblocked = () => olmadi(new Error('depo meşgul'));
  });
  return vt;
}
async function islem(kip, fn) {
  const db = await ac();
  return new Promise((tamam, olmadi) => { const t = db.transaction('projeler', kip), s = fn(t.objectStore('projeler')); t.oncomplete = () => tamam(s?.result); t.onerror = () => olmadi(t.error); t.onabort = () => olmadi(t.error); });
}
const yedekli = async (is, bellekIsi) => { if (!bellekte) { try { return await is(); } catch (h) { console.warn('Depo kullanılamıyor, projeler bellekte tutuluyor.', h); bellekte = true; } } return bellekIsi(); };

export const depo = {
  get bellekte() { return bellekte; },
  yaz: (p) => yedekli(() => islem('readwrite', (d) => d.put(p)), () => BELLEK.set(p.kimlik, structuredClone(p))),
  oku: (k) => yedekli(() => islem('readonly', (d) => d.get(k)), () => structuredClone(BELLEK.get(k))),
  adet: () => yedekli(() => islem('readonly', (d) => d.count()), () => BELLEK.size),
  sil: (k) => yedekli(() => islem('readwrite', (d) => d.delete(k)), () => BELLEK.delete(k)),
  liste: async () => (await yedekli(() => islem('readonly', (d) => d.getAll()), () => [...BELLEK.values()])).sort((a, b) => b.degisim - a.degisim),
};
