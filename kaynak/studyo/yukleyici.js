// Tarayıcıdan karta yazılım yükleme (Uno, Nano, Mega).
// Arduino'nun içinde hazır bekleyen "önyükleyici" ile konuşur; Arduino programının "Yükle" düğmesinin yaptığı iştir.
import { KartHatasi } from '../calisma/kart.js';

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

/** Intel HEX metnini ardışık bayta çevirir. */
export function hexCoz(metin) {
  const parcalar = [];
  let ust = 0, son = 0;
  for (const ham of metin.split(/\r?\n/)) {
    const s = ham.trim();
    if (!s) continue;
    if (s[0] !== ':' || s.length % 2 === 0 || /[^0-9a-f]/i.test(s.slice(1))) throw new KartHatasi('hex', 'Kart yazılımı dosyası bozuk.');
    const b = s.slice(1).match(/../g).map((x) => parseInt(x, 16));
    if (b.reduce((a, x) => a + x, 0) & 0xff) throw new KartHatasi('hex', 'Kart yazılımı dosyası bozuk (sağlama tutmuyor).');
    const [n, y, d, tur] = b, veri = b.slice(4, 4 + n);
    if (tur === 0) { const a = ust + y * 256 + d; parcalar.push([a, veri]); son = Math.max(son, a + n); }
    else if (tur === 1) break;
    else if (tur === 2) ust = (veri[0] * 256 + veri[1]) * 16;
    else if (tur === 4) ust = (veri[0] * 256 + veri[1]) * 65536;
  }
  const p = new Uint8Array(son).fill(0xff);
  for (const [a, v] of parcalar) p.set(v, a);
  return p;
}

const KARTLAR = { '1e950f': 'uno', '1e9514': 'uno', '1e9801': 'mega' };
const imzaYaz = (i) => [...i].map((x) => x.toString(16).padStart(2, '0')).join('');
function kartBul(imza) {
  const k = KARTLAR[imzaYaz(imza)];
  if (!k) throw new KartHatasi('imza', `Bu kartın işlemcisi (${imzaYaz(imza)}) desteklenmiyor. Uno, Nano ya da Mega tak; başka kartlar için .ino dosyasını Arduino programıyla yükle.`);
  return k;
}

/** Uno ve Nano: STK500 sürüm 1 */
class Stk1 {
  constructor(hat) { this.hat = hat; this.sayfa = 128; }
  async #komut(baytlar, yanitBoyu = 0, sure = 1000) {
    await this.hat.yaz(Uint8Array.from([...baytlar, 0x20]));
    const y = await this.hat.oku(yanitBoyu + 2, sure);
    if (!y || y[0] !== 0x14 || y.at(-1) !== 0x10) throw new KartHatasi('uyum', 'Kart beklenen yanıtı vermedi.');
    return y.slice(1, -1);
  }
  async baslat() {
    for (let i = 0; i < 7; i++) {
      this.hat.temizle();
      try { await this.#komut([0x30], 0, 160); break; } catch (h) { if (i === 6) throw h; }
    }
    await bekle(20); this.hat.temizle();
    await this.#komut([0x30]);
    this.kart = kartBul(await this.#komut([0x75], 3));
    await this.#komut([0x50]);
    return this.kart;
  }
  async #adres(a) { const w = a >> 1; await this.#komut([0x55, w & 255, w >> 8]); }
  async yaz(a, veri) { await this.#adres(a); await this.#komut([0x64, 0, veri.length, 0x46, ...veri], 0, 2000); }
  async oku(a, n) { await this.#adres(a); return this.#komut([0x74, 0, n, 0x46], n, 2000); }
  async bitir() { await this.#komut([0x51]).catch(() => {}); }
}

/** Mega: STK500 sürüm 2 */
class Stk2 {
  constructor(hat) { this.hat = hat; this.sayfa = 256; this.sira = 0; }
  async #komut(govde, sure = 1000) {
    const s = (this.sira = (this.sira + 1) & 255);
    const c = [0x1b, s, govde.length >> 8, govde.length & 255, 0x0e, ...govde];
    c.push(c.reduce((a, b) => a ^ b, 0));
    await this.hat.yaz(Uint8Array.from(c));
    const bas = await this.hat.oku(5, sure);
    if (!bas || bas[0] !== 0x1b || bas[1] !== s || bas[4] !== 0x0e) throw new KartHatasi('uyum', 'Kart beklenen yanıtı vermedi.');
    const n = bas[2] * 256 + bas[3], g = await this.hat.oku(n + 1, sure);
    if (!g || g[0] !== govde[0] || g[1] !== 0) throw new KartHatasi('uyum', 'Kart beklenen yanıtı vermedi.');
    return g.slice(2, -1);
  }
  async baslat() {
    for (let i = 0; i < 7; i++) {
      this.hat.temizle(); this.sira = 0;
      try { await this.#komut([0x01], 160); break; } catch (h) { if (i === 6) throw h; }
    }
    const imza = [];
    for (let i = 0; i < 3; i++) imza.push((await this.#komut([0x1d, 4, 4, 0, 0x30, 0, i, 0]))[3]);
    this.kart = kartBul(imza);
    await this.#komut([0x10, 200, 100, 25, 32, 0, 0x53, 3, 0xac, 0x53, 0, 0]);
    return this.kart;
  }
  async #adres(a) { const w = a >>> 1; await this.#komut([0x06, 0x80, (w >> 16) & 255, (w >> 8) & 255, w & 255]); }
  async yaz(a, veri) { await this.#adres(a); await this.#komut([0x13, veri.length >> 8, veri.length & 255, 0xc1, 10, 0x40, 0x4c, 0x20, 0, 0, ...veri], 2500); }
  async oku(a, n) { await this.#adres(a); return (await this.#komut([0x14, n >> 8, n & 255, 0x20], 2500)).slice(0, n); }
  async bitir() { await this.#komut([0x11, 1, 1]).catch(() => {}); }
}

/** Denenecek önyükleyiciler: yeni Uno/Nano, eski Nano, Mega */
const YOLLAR = [
  { hiz: 115200, tur: Stk1 },
  { hiz: 57600, tur: Stk1 },
  { hiz: 115200, tur: Stk2 },
];

/**
 * @param hatAc (hiz) => hat; hat: {yaz, oku(n, ms), temizle, sifirla, kapat}
 * @param programAl (kart: 'uno'|'mega') => Promise<Uint8Array>
 * @param ilerle ({asama: 'ariyor'|'yaziyor'|'denetliyor', yuzde, kart})
 */
export async function yukle(hatAc, programAl, ilerle = () => {}) {
  let hat = null, k = null, kart = null;
  for (const y of YOLLAR) {
    ilerle({ asama: 'ariyor', yuzde: 0 });
    hat = await hatAc(y.hiz);
    try { await hat.sifirla(); k = new y.tur(hat); kart = await k.baslat(); break; }
    catch (h) { await hat.kapat(); hat = null; k = null; if (h.kod !== 'uyum') throw h; }
  }
  if (!k) throw new KartHatasi('onyukleyici', 'Kart yanıt vermedi. USB kablosu veri taşıyan bir kablo mu bak, kartın üstündeki sıfırlama düğmesine bas ve yeniden dene.');
  try {
    const p = await programAl(kart), n = Math.ceil(p.length / k.sayfa);
    const sayfaAl = (i) => { const s = new Uint8Array(k.sayfa).fill(0xff); s.set(p.subarray(i * k.sayfa, (i + 1) * k.sayfa)); return s; };
    for (let i = 0; i < n; i++) { await k.yaz(i * k.sayfa, sayfaAl(i)); ilerle({ asama: 'yaziyor', yuzde: Math.round(((i + 1) / n) * 100), kart }); }
    for (let i = 0; i < n; i++) {
      const o = await k.oku(i * k.sayfa, k.sayfa), b = sayfaAl(i);
      if (o.length !== b.length || o.some((v, j) => v !== b[j])) throw new KartHatasi('denetim', 'Yazılan program karttakiyle aynı değil. Kabloyu değiştirip yeniden dene.');
      ilerle({ asama: 'denetliyor', yuzde: Math.round(((i + 1) / n) * 100), kart });
    }
    await k.bitir();
    return { kart, bayt: p.length };
  } catch (h) {
    if (h.kod === 'uyum') throw new KartHatasi('koptu', 'Yükleme yarıda kaldı. Kabloyu oynatmadan yeniden dene; kart bozulmaz, yükleme baştan başlar.');
    throw h;
  } finally { await hat.kapat(); }
}

/** Web Serial kapısını yükleyicinin beklediği hatta çevirir. */
export class SeriHat {
  constructor(kapi) { this.kapi = kapi; this.tampon = []; }
  static async ac(kapi, hiz) {
    const h = new SeriHat(kapi);
    try { await kapi.open({ baudRate: hiz, bufferSize: 1024 }); }
    catch { throw new KartHatasi('mesgul', 'Kart açılamadı. Arduino programı ya da başka bir sekme kullanıyor olabilir; onu kapatıp yeniden dene.'); }
    h.yazici = kapi.writable.getWriter();
    h.okuyucu = kapi.readable.getReader();
    h.dongu = (async () => { try { for (;;) { const { value, done } = await h.okuyucu.read(); if (done) break; h.tampon.push(...value); h.geldi?.(); } } catch { /* kapanıyor */ } })();
    return h;
  }
  async yaz(b) { await this.yazici.write(b); }
  temizle() { this.tampon.length = 0; }
  async oku(n, ms) {
    const bitis = performance.now() + ms;
    while (this.tampon.length < n) {
      const kalan = bitis - performance.now();
      if (kalan <= 0) return null;
      await Promise.race([new Promise((r) => { this.geldi = r; }), bekle(kalan)]);
    }
    return Uint8Array.from(this.tampon.splice(0, n));
  }
  /** Kartı yeniden başlatır: önyükleyici yaklaşık bir saniye yükleme bekler. */
  async sifirla() {
    await this.kapi.setSignals({ dataTerminalReady: false, requestToSend: false });
    await bekle(120);
    await this.kapi.setSignals({ dataTerminalReady: true, requestToSend: true });
    await bekle(110);
    this.temizle();
  }
  async kapat() {
    try { await this.okuyucu.cancel(); } catch { /* kart çekilmiş */ }
    await this.dongu;
    try { this.okuyucu.releaseLock(); } catch { /* aynı */ }
    try { this.yazici.releaseLock(); } catch { /* aynı */ }
    try { await this.kapi.close(); } catch { /* aynı */ }
  }
}
