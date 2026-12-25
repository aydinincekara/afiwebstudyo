// Bloklardan okunur JavaScript üretir. Blockly'nin kayıt biçimini (JSON) okur; tarayıcıya ve Blockly'ye ihtiyaç duymaz.
import { kimlik } from '../tasarim/ad.js';

/* Öncelikler: küçük sayı daha sıkı bağlanır. Gerekmeyen parantez yazılmaz. */
export const O = { ATOM: 0, CAGRI: 1, TEKLI: 2, US: 3, CARP: 4, TOPLA: 5, KARSI: 6, ESIT: 7, VE: 8, VEYA: 9, KOSUL: 10, HEPSI: 99 };

export const yazi = (s) => JSON.stringify(String(s ?? '')).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
export const girinti = (s) => s.split('\n').map((x) => (x ? `  ${x}` : x)).join('\n');
/** Elle yazılan kodun ortak girintisini siler; satır içi düzeni korur. */
export function duzelt(kod) {
  const l = String(kod ?? '').replace(/\r/g, '').replace(/^\n+|\s+$/g, '').split('\n');
  const n = Math.min(...l.filter((x) => x.trim()).map((x) => x.match(/^\s*/)[0].length));
  return Number.isFinite(n) ? l.map((x) => x.slice(n)).join('\n') : '';
}

const BAS = '\uE000', ORTA = '\uE001', SON = '\uE002'; // hangi kod parçası hangi bloktan geldi: görünmez işaretler

/** Sabit değerler işaretlenmez: "1000 ile çarpılmış saniye" gibi sadeleştirmeler sayının kendisini görmek ister. */
const SABIT = new Set(['sayi', 'metin', 'serbest', 'renk', 'dogru_yanlis']);

class Sarma {
  constructor(g, j) { this.g = g; this.j = j; this.id = j.id; this.tip = j.type; this.ek = j.extraState || {}; }
  /** Alan değeri */
  alan(ad) { const v = this.j.fields?.[ad]; return v && typeof v === 'object' ? v.id : v; }
  #girdi(ad) { const i = this.j.inputs?.[ad]; return i?.block || i?.shadow || null; }
  dolu(ad) { return !!this.#girdi(ad); }
  /** Girdiye takılı değer bloğunun kodu; boşsa `yoksa`. sinir: gerekirse paranteze alınacağı öncelik. */
  deger(ad, yoksa = '0', sinir = O.HEPSI) {
    const c = this.#girdi(ad);
    if (!c) return yoksa;
    const [kod, o] = this.g.deger(c);
    return o > sinir ? `(${kod})` : kod;
  }
  tipi(ad) { const c = this.#girdi(ad); return c ? this.g.tipi(c) : null; }
  /** C biçimli bloğun içi */
  govde(ad) { return this.g.zincir(this.#girdi(ad)); }
  /** Şapkalı olay bloğunun altındaki zincir */
  get alt() { return this.g.zincir(this.j.next?.block); }
}

export class Uretici {
  /**
   * @param tanimlar tip -> {js, bekler, gerek, tip}
   * @param ortam { bilesenler: Map(ad -> tur bilgisi), iz: boolean }
   */
  constructor(tanimlar, ortam = {}) { this.tanimlar = tanimlar; this.ortam = { bilesenler: new Map(), ...ortam }; }

  uret(durum) {
    const kokler = (durum?.blocks?.blocks || []).filter((b) => !this.#kapali(b));
    this.sorunlar = [];
    this.kullanilan = new Set(); // bileşenler
    this.gerek = new Set(); // vucut, el, yuz, nesne
    this.css = [];
    this.baglam = [{ bekler: false, dongu: 0 }];
    this.#adlariKur(durum, kokler);
    this.#bekleyenIslevler(kokler);
    this.#tipleriBul(kokler);

    const islevler = [], olaylar = [], baslangic = [];
    for (const k of kokler) {
      const t = this.tanimlar[k.type];
      if (!t) { this.sorun(k.id, `Bilinmeyen blok: ${k.type}`); continue; }
      if (t.kok === 'islev') islevler.push(this.#kokUret(k));
      else if (t.kok === 'basla') baslangic.push(this.#kokUret(k));
      else if (t.kok) { const c = this.#kokUret(k); if (c) olaylar.push(c); }
      else if (!t.deger) this.sorun(k.id, 'Bu blok bir olaya bağlı değil, çalışmaz.', 'bosta');
    }
    const parcalar = ['// Bu dosyayı AFİ Web Stüdyo bloklardan yazar. Elle ekleyeceğin kod için ek.js dosyasını ya da kod bloklarını kullan.'];
    const bil = [...this.kullanilan].sort((a, b) => [...this.ortam.bilesenler.keys()].indexOf(a) - [...this.ortam.bilesenler.keys()].indexOf(b));
    if (bil.length) parcalar.push(`// Bileşenler\n${bil.map((ad) => `const ${ad} = document.getElementById(${yazi(ad)});`).join('\n')}`);
    if (this.degiskenler.size) parcalar.push(`// Değişkenler\n${[...this.degiskenler.values()].map((ad) => `let ${ad} = 0;`).join('\n')}`);
    if (this.gerek.size) parcalar.push(`afi.kamera.hazirla(${[...this.gerek].map(yazi).join(', ')});`);
    parcalar.push(...islevler, ...olaylar, ...baslangic);
    return { ...this.#isaretleriCoz(`${parcalar.join('\n\n')}\n`), sorunlar: this.sorunlar, gerek: this.gerek, css: this.css.join('\n\n'), degiskenler: [...this.degiskenler.values()], islevler: [...this.islevAdlari.values()], afi: /\bafi\./.test(parcalar.slice(1).join('')) };
  }

  /** Tek bir bloğun (ve altındakilerin) kodu: "Bu bloğu koda çevir" için. */
  parca(durum, id, zincir = true) {
    this.uret(durum);
    const bul = (b) => { if (!b) return null; if (b.id === id) return b; for (const i of Object.values(b.inputs || {})) { const r = bul(i.block) || bul(i.shadow); if (r) return r; } return bul(b.next?.block); };
    let hedef = null;
    for (const k of durum.blocks.blocks) if ((hedef = bul(k))) break;
    if (!hedef) return null;
    const t = this.tanimlar[hedef.type];
    this.baglam = [{ bekler: false, dongu: 0 }];
    if (t.deger) return { deger: true, kod: this.#isaretleriCoz(this.deger(hedef)[0]).kod };
    const kod = this.zincir(zincir ? hedef : { ...hedef, next: undefined });
    return { deger: false, kod: this.#isaretleriCoz(kod).kod };
  }

  #kapali(b) { return b.enabled === false || (b.disabledReasons || []).length > 0; }
  sorun(id, mesaj, tur = 'uyari') { if (!this.sorunlar.some((s) => s.id === id && s.mesaj === mesaj)) this.sorunlar.push({ id, mesaj, tur }); }

  /* ---- adlar: bileşen, değişken ve işlev adları birbirine çarpmaz */
  #adlariKur(durum, kokler) {
    const dolu = new Set(this.ortam.bilesenler.keys());
    this.doluAdlar = dolu;
    const al = (ad, yoksa) => { const k = kimlik(ad, yoksa); let s = k; for (let i = 2; dolu.has(s); i++) s = k + i; dolu.add(s); return s; };
    this.degiskenler = new Map((durum?.variables || []).map((v) => [v.id, al(v.name, 'degisken')]));
    this.islevAdlari = new Map();
    for (const k of kokler) if (k.type.startsWith('procedures_def')) { const ad = k.fields?.NAME || 'islev'; this.islevAdlari.set(ad, al(ad, 'islev')); }
  }
  degisken(id) {
    if (!this.degiskenler.has(id)) this.degiskenler.set(id, kimlik(id, 'degisken'));
    return this.degiskenler.get(id);
  }
  islev(ad) { return this.islevAdlari.get(ad) || null; }

  /* ---- değişkene hangi türde değerler konuyor? Hep sayıysa toplama gibi işlerde dönüştürme yazılmaz. */
  #tipleriBul(kokler) {
    this.degiskenTipi = new Map();
    const gez = (b, fn) => { for (let x = b; x; x = x.next?.block) { fn(x); for (const i of Object.values(x.inputs || {})) gez(i.block || i.shadow, fn); } };
    for (let tur = 0; tur < 4; tur++) {
      const bulunan = new Map();
      const yaz = (id, tip) => { if (!id) return; if (!bulunan.has(id)) bulunan.set(id, new Set()); bulunan.get(id).add(tip); };
      for (const k of kokler) gez(k, (x) => {
        const v = x.fields?.V?.id;
        if (x.type === 'deg_ayarla') { const c = x.inputs?.X?.block || x.inputs?.X?.shadow; yaz(v, c ? this.tipi(c) : 'Number'); }
        else if (x.type === 'say' || x.type === 'deg_artir') yaz(v, 'Number');
        else if (v && x.type !== 'deg_al' && x.type !== 'veri_sakla') yaz(v, x.type === 'kart_mesaj_olay' ? 'String' : null);
        if (x.type.startsWith('procedures_def')) for (const p of x.extraState?.params || []) yaz(p.id, null);
      });
      this.degiskenTipi = new Map([...bulunan].map(([id, s]) => [id, s.size === 1 ? [...s][0] : null]));
    }
  }

  /* ---- beklemek: içinde "bekle" olan işlev async olur, onu çağıran da beklemek zorundadır */
  #bekleyenIslevler(kokler) {
    this.bekleyen = new Set();
    const tara = (b, bak) => { for (let x = b; x; x = x.next?.block) { if (this.#kapali(x)) continue; if (bak(x)) return true; for (const i of Object.values(x.inputs || {})) if (tara(i.block || i.shadow, bak)) return true; } return false; };
    const bekler = (x) => { const t = this.tanimlar[x.type]; if (x.type.startsWith('procedures_call')) return this.bekleyen.has(x.extraState?.name); return typeof t?.bekler === 'function' ? t.bekler(new Sarma(this, x)) : !!t?.bekler; };
    for (let degisti = true; degisti;) {
      degisti = false;
      for (const k of kokler) if (k.type.startsWith('procedures_def') && !this.bekleyen.has(k.fields?.NAME)) {
        if (Object.values(k.inputs || {}).some((i) => tara(i.block || i.shadow, bekler))) { this.bekleyen.add(k.fields.NAME); degisti = true; }
      }
    }
  }
  /** "await " yazar ve içinde bulunulan işlevi async yapar. */
  bekle() { this.baglam.at(-1).bekler = true; return 'await '; }

  /** Bir işlev gövdesi: () => {...} ya da async () => {...}. blokId verilirse önizlemede blok parlar. */
  islevGovdesi(govdeFn, blokId = null, parametre = '') {
    this.baglam.push({ bekler: false, dongu: 0 });
    let govde;
    try { govde = govdeFn(); } finally { this.sonBaglam = this.baglam.pop(); }
    const { bekler } = this.sonBaglam;
    const iz = this.ortam.iz && blokId ? ` afi.iz(${yazi(blokId)});` : '';
    return `${bekler ? 'async ' : ''}(${parametre}) => {${iz}${govde ? `\n${girinti(govde)}\n` : ''}}`;
  }
  #kokUret(b) {
    const t = this.tanimlar[b.type];
    this.#gerekEkle(t, b);
    this.baglam = [{ bekler: false, dongu: 0 }];
    let kod;
    try { kod = t.js(new Sarma(this, b), this); }
    catch (h) { if (!(h instanceof Atla)) throw h; kod = `// ${h.message}`; }
    const not = b.icons?.comment?.text?.trim();
    return kod ? this.#isaretle(b.id, (not ? `${not.split('\n').map((s) => `// ${s}`).join('\n')}\n` : '') + kod) : '';
  }

  #isaretle(id, kod) { return `${BAS}${id}${ORTA}${kod}${SON}`; }

  /** Alt alta dizili blokların kodu */
  zincir(b) {
    const satirlar = [];
    for (let x = b; x; x = x.next?.block) {
      if (this.#kapali(x)) continue;
      const t = this.tanimlar[x.type];
      if (!t) { this.sorun(x.id, `Bilinmeyen blok: ${x.type}`); continue; }
      this.#gerekEkle(t, x);
      let kod;
      try { kod = t.js(new Sarma(this, x), this); }
      catch (h) { if (!(h instanceof Atla)) throw h; kod = `// ${h.message}`; }
      const not = x.icons?.comment?.text?.trim();
      if (not) kod = `${not.split('\n').map((s) => `// ${s}`).join('\n')}\n${kod}`;
      if (kod) satirlar.push(this.#isaretle(x.id, kod));
    }
    return satirlar.join('\n');
  }

  deger(b) {
    if (this.#kapali(b)) return ['0', O.ATOM];
    const t = this.tanimlar[b.type];
    if (!t) { this.sorun(b.id, `Bilinmeyen blok: ${b.type}`); return ['0', O.ATOM]; }
    this.#gerekEkle(t, b);
    let r;
    try { r = t.js(new Sarma(this, b), this); }
    catch (h) { if (!(h instanceof Atla)) throw h; r = [h.yerine, O.ATOM]; }
    const [kod, o = O.ATOM] = Array.isArray(r) ? r : [r];
    return [SABIT.has(b.type) ? kod : this.#isaretle(b.id, kod), o];
  }
  tipi(b) { const t = this.tanimlar[b.type]; return typeof t?.tip === 'function' ? t.tip(new Sarma(this, b), this) : t?.tip || null; }

  /** Bileşenin koddaki adı. Sayfada yoksa blok atlanır, programın geri kalanı çalışır. */
  bilesen(b, alan = 'B', yerine = '""') {
    const ad = b.alan(alan);
    if (!ad || !this.ortam.bilesenler.has(ad)) {
      const mesaj = ad ? `"${ad}" sayfada yok, bu blok atlandı.` : 'Sayfaya uygun bir bileşen ekle, sonra burada seç. Bu blok atlandı.';
      this.sorun(b.id, mesaj);
      throw new Atla(mesaj, yerine);
    }
    this.kullanilan.add(ad);
    return ad;
  }
  bilesenTuru(ad) { return this.ortam.bilesenler.get(ad); }

  #gerekEkle(t, b) { for (const x of [].concat((typeof t.gerek === 'function' ? t.gerek(new Sarma(this, b)) : t.gerek) || [])) this.gerek.add(x); }

  /** İç içe döngülerde i, j, k...; başka bir şeyin adıysa numara alır. */
  sayac() { const ad = 'ijkmn'[this.baglam.at(-1).dongu - 1] || 'i'; let s = ad; for (let n = 2; this.doluAdlar.has(s); n++) s = ad + n; return s; }
  dongu(fn) { const c = this.baglam.at(-1); c.dongu++; try { return fn(); } finally { c.dongu--; } }
  get dongude() { return this.baglam.at(-1).dongu > 0; }

  /** Elle yazılan kod: söz dizimi bozuksa yalnızca o blok atlanır. */
  elle(b, kod, tur) {
    const h = this.ortam.sozdizimi?.(kod, tur);
    if (!h) return;
    this.sorun(b.id, `Elle yazılan kodda hata: ${h}`, 'hata');
    throw new Atla(`Elle yazılan kodda hata var: ${h.split('\n')[0]}`, '0');
  }

  /** İşaretleri siler, her bloğun kod içindeki yerini satır numarasıyla verir. */
  #isaretleriCoz(ham) {
    let kod = '';
    const yigin = [], araliklar = new Map();
    for (let i = 0; i < ham.length; i++) {
      const c = ham[i];
      if (c === BAS) { const j = ham.indexOf(ORTA, i); yigin.push([ham.slice(i + 1, j), kod.length]); i = j; }
      else if (c === SON) { const [id, bas] = yigin.pop(); araliklar.set(id, [bas, kod.length]); }
      else kod += c;
    }
    return { kod, araliklar };
  }
}

export class Atla extends Error { constructor(mesaj, yerine) { super(mesaj); this.yerine = yerine; } }

/** Kod satırından (1'den başlar) o satırı üreten en içteki blok. */
export function satirdakiBlok(kod, araliklar, satir) {
  let bas = 0; for (let i = 1; i < satir; i++) { bas = kod.indexOf('\n', bas) + 1; if (!bas) return null; }
  const son = kod.indexOf('\n', bas) < 0 ? kod.length : kod.indexOf('\n', bas), ilk = bas + kod.slice(bas, son).search(/\S|$/);
  let iyi = null, boy = Infinity;
  for (const [id, [a, b]] of araliklar) if (a <= ilk && b >= Math.min(ilk + 1, son) && b - a < boy && (a <= ilk)) { iyi = id; boy = b - a; }
  return iyi;
}
