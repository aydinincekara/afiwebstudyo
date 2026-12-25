// Proje geçmişi: çalışırken arada bir saklanan eski hâller. Projelerden ayrı bir depoda durur; bozulursa projelere dokunmaz.
// Resimler ve uzun dosyalar içeriğine göre bir kez saklanır; yirmi hâlde duran aynı fotoğraf bir fotoğraf kadar yer tutar.
import { gez } from '../tasarim/model.js';
import { ikiliMi } from './proje.js';

const AD = 'afi-web-gecmis', EN_COK = { oto: 24, el: 40 }, BUYUK = 2048;
let vt = null;
const ac = () => (vt ||= new Promise((tamam, olmadi) => {
  const i = indexedDB.open(AD, 1);
  i.onupgradeneeded = () => { i.result.createObjectStore('anlar', { keyPath: 'no', autoIncrement: true }).createIndex('kimlik', 'kimlik'); i.result.createObjectStore('icerik'); };
  i.onsuccess = () => { i.result.onversionchange = () => { i.result.close(); vt = null; }; tamam(i.result); }; i.onerror = () => { vt = null; olmadi(i.error); };
}));
const son = (istek) => new Promise((tamam, olmadi) => { istek.onsuccess = () => tamam(istek.result); istek.onerror = () => olmadi(istek.error); });
/** fn(anlar, icerik) içinde yalnızca depo istekleri beklenir; hata olursa hiçbiri yazılmaz. */
async function islem(kip, fn) {
  const t = (await ac()).transaction(['anlar', 'icerik'], kip), bitti = new Promise((tamam, olmadi) => { t.oncomplete = () => tamam(); t.onerror = () => olmadi(t.error); t.onabort = () => olmadi(t.error); });
  let s; try { s = await fn(t.objectStore('anlar'), t.objectStore('icerik')); } catch (h) { bitti.catch(() => {}); try { t.abort(); } catch { /* bitmiş */ } throw h; }
  await bitti; return s;
}

const ozetler = new WeakMap();
/** İçeriğin kısa özeti (cyrb53). Aynı içerik aynı özeti verir. */
export function ozet(v) {
  const ikili = typeof v !== 'string'; if (ikili && ozetler.has(v)) return ozetler.get(v);
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < v.length; i++) { const c = ikili ? v[i] : v.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  const o = `${ikili ? 'i' : 'm'}${v.length.toString(36)}-${(b >>> 0).toString(36)}-${(a >>> 0).toString(36)}`; if (ikili) ozetler.set(v, o); return o;
}

/** Fazlalık olunca hangisi silinsin: yeniler sık, eskiler seyrek kalır. @param l zamana göre sıralı [{zaman}] @returns silinecekler */
export function seyrelt(l, enCok, simdi = Date.now()) {
  const kalan = [...l], giden = [];
  while (kalan.length > enCok) {
    let en = 1, enKucuk = Infinity; // ilk ve son hâl hep kalır
    for (let i = 1; i < kalan.length - 1; i++) { const p = (kalan[i + 1].zaman - kalan[i - 1].zaman) / (simdi - kalan[i].zaman + 600000); if (p < enKucuk) { enKucuk = p; en = i; } }
    giden.push(...kalan.splice(en, 1));
  }
  return giden;
}

const blokSay = (p) => { let n = 0; const g = (b) => { for (let x = b; x; x = x.next?.block) { n++; for (const i of Object.values(x.inputs || {})) g(i.block); } }; for (const s of p.sayfalar) for (const b of s.bloklar.blocks.blocks) g(b); return n; };
export const sayilar = (p) => (p.mod === 'kod' ? { dosya: Object.keys(p.dosyalar).length } : { sayfa: p.sayfalar.length, bilesen: p.sayfalar.reduce((t, s) => t + [...gez(s.tasarim)].length - 1, 0), blok: blokSay(p) });

/** Projeyi, saklanacak parçalarına ayırır. */
export function parcala(proje) {
  const { dosyalar, degisim, dis, surum, ...ust } = proje, icerik = new Map(), yerler = {}; void degisim; void dis; void surum;
  for (const [yol, v] of Object.entries(dosyalar)) if (ikiliMi(v) || v.length > BUYUK) { const o = ozet(v); icerik.set(o, v); yerler[yol] = { o }; } else yerler[yol] = { v };
  const metin = JSON.stringify({ ...ust, dosyalar: yerler }), govde = ozet(metin); icerik.set(govde, metin); return { govde, icerik };
}
/** @param oku (özet) => içerik */
export async function birlestir(govde, oku) {
  const metin = await oku(govde); if (metin === undefined) throw new Error('Bu hâl okunamadı.');
  const p = JSON.parse(metin); for (const [yol, y] of Object.entries(p.dosyalar)) { const v = y.o ? await oku(y.o) : y.v; if (v === undefined) throw new Error(`"${yol}" dosyası geçmişte yok.`); p.dosyalar[yol] = v; }
  return p;
}

export const gecmis = {
  /** @param secenek { tur: 'oto' | 'el', ad } @returns yeni bir hâl saklandıysa numarası, öncekiyle aynıysa null */
  sakla(proje, { tur = 'oto', ad = '' } = {}) {
    const { govde, icerik } = parcala(proje), an = { kimlik: proje.kimlik, zaman: Date.now(), tur, ad, govde, parcalar: [...icerik.keys()], sayi: sayilar(proje) };
    return islem('readwrite', async (anlar, dep) => {
      const l = (await son(anlar.index('kimlik').getAll(proje.kimlik))).sort((a, b) => a.zaman - b.zaman || a.no - b.no), onceki = l.at(-1);
      if (onceki?.govde === govde) { if (tur === 'el') await son(anlar.put({ ...onceki, tur, ad, zaman: an.zaman })); return null; }
      for (const [o, v] of icerik) if ((await son(dep.getKey([proje.kimlik, o]))) === undefined) dep.put(v, [proje.kimlik, o]);
      const no = await son(anlar.add(an)), hepsi = [...l, { ...an, no }], giden = new Set();
      for (const t of ['oto', 'el']) for (const x of seyrelt(hepsi.filter((y) => y.tur === t), EN_COK[t])) { giden.add(x.no); anlar.delete(x.no); }
      if (giden.size) { const gerekli = new Set(hepsi.filter((x) => !giden.has(x.no)).flatMap((x) => x.parcalar)); for (const k of await son(dep.getAllKeys(IDBKeyRange.bound([proje.kimlik], [proje.kimlik, []])))) if (!gerekli.has(k[1])) dep.delete(k); }
      return no;
    });
  },
  /** En yenisi başta. */
  liste: async (kimlik) => (await islem('readonly', (anlar) => son(anlar.index('kimlik').getAll(kimlik)))).sort((a, b) => b.zaman - a.zaman || b.no - a.no),
  oku: (an) => islem('readonly', (_, dep) => birlestir(an.govde, (o) => son(dep.get([an.kimlik, o])))),
  /** Projeyle birlikte geçmişi de silinir. */
  sil: (kimlik) => islem('readwrite', async (anlar, dep) => { for (const no of await son(anlar.index('kimlik').getAllKeys(kimlik))) anlar.delete(no); dep.delete(IDBKeyRange.bound([kimlik], [kimlik, []])); }),
};
