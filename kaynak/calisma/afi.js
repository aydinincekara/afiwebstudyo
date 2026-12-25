/*
  AFİ çalışma kitaplığı
  ---------------------
  Bloklar bu kitaplığın işlevlerine dönüşür; elle kod yazarken de aynılarını kullanabilirsin.
  Örnek:
      afi.poz.olunca("kollarYukarida", () => afi.kart.dijitalYaz(13, true));
      dugme1.onclick = () => { yazi1.textContent = "Merhaba"; };
*/
import { Goz } from './goz.js';
import { Kart } from './kart.js';
import { POZLAR, ISARETLER, IFADELER, EKLEMLER, aci, uzaklik, govdeEgimi } from './poz.js';
import { EL, NESNELER } from './noktalar.js';
import { Ogrenen } from './ogren.js';
import { ses, konus } from './ses.js';
import { yuzeyAl } from './ciz.js';
import { bilesenleriTanimla } from './bilesenler.js';
import { SURUM } from '../surum.js';

const kok = document.currentScript?.src ? new URL('.', document.currentScript.src).href : 'afi/';

/* Stüdyonun önizlemesinde kamera ve kart stüdyonundur: her çalıştırmada yeniden açılmaz, yeniden izin sormaz. */
let kopru = null;
try { if (window.parent !== window) kopru = window.parent.__afiStudyo || null; } catch { /* başka bir sitenin içindeyiz */ }

const kayit = (birak) => { if (typeof birak === 'function') kopru?.kayit(birak); return birak; };
const goz = kopru?.goz || new Goz({ kok });
const asilKart = kopru?.kart || new Kart();

/** Öğrencinin işlevini çağırır; hata olursa sayfanın hata kaydına düşer, kamera ve kart çalışmayı sürdürür. */
function cagir(fn, ...veri) {
  try {
    const s = fn(...veri);
    if (s && typeof s.catch === 'function') s.catch((h) => reportError(h));
    return s;
  } catch (h) { reportError(h); return undefined; }
}
const sayi = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const yuzdeYap = (v) => Math.round(v * 1000) / 10;

/* ------------------------------------------------------------------ olay kaynakları
   Her olay, koşul doğruya döndüğünde bir kez çalışır; koşul bozulup yeniden sağlanınca bir daha çalışır. */
const izlenenler = new Set();
function izle(kosul, girince, cikinca) {
  const i = { kosul, girince, cikinca, icinde: false };
  izlenenler.add(i);
  return () => izlenenler.delete(i);
}
const kareIsleri = new Set();
let sonVucut = {}, sonEl = {}, sonYuz = {};

kayit(goz.dinle((s) => {
  for (const [ad, p] of Object.entries(s.vucutlar[0]?.noktalar || {})) if (p.g > 0.35) sonVucut[ad] = p;
  for (const e of s.eller) { sonEl[e.taraf] = e; sonEl.herhangi = e; }
  if (s.yuzler[0]) sonYuz = s.yuzler[0];
  for (const k of document.querySelectorAll('afi-kamera')) k.cizimYuzeyi?.temizle();
  for (const is of [...kareIsleri]) if (!is.suruyor) {
    const r = cagir(is.fn);
    if (r?.then) { is.suruyor = true; r.finally(() => { is.suruyor = false; }); }
  }
  for (const i of [...izlenenler]) {
    const d = !!i.kosul(s);
    if (d === i.icinde) continue;
    i.icinde = d;
    if (d) { if (i.girince) cagir(i.girince); } else if (i.cikinca) cagir(i.cikinca);
  }
}));
kayit(goz.durumDinle((g) => {
  if (g.durum !== 'kapali') return;
  sonVucut = {}; sonEl = {}; sonYuz = {};
  for (const i of izlenenler) if (i.icinde) { i.icinde = false; if (i.cikinca) cagir(i.cikinca); }
}));

/* ------------------------------------------------------------------ kamera */
const kamera = {
  /** Hangi algılayıcıların gerekeceğini önceden bildirir: "vucut", "el", "yuz", "nesne"; "kalabalik" 4 kişiye kadar arar */
  hazirla(...adlar) { goz.iste(...adlar); },
  baslat() {
    const kaynak = kopru?.kameraKaynagi?.() || {};
    return goz.ac(kaynak).catch((h) => { if (h.kod !== 'vazgecildi') console.error(h.message); throw h; });
  },
  durdur() { goz.kapat(); },
  get acik() { return goz.durum === 'acik'; },
  get fps() { return goz.fps; },
  /** Her kamera karesinde çalışır (saniyede 15-30 kez). */
  herKarede(fn) { const is = { fn }; kareIsleri.add(is); return () => kareIsleri.delete(is); },
  fotograf() { return document.querySelector('afi-kamera')?.fotograf() || ''; },
  /** Simgeyi vücut, el ya da yüz noktasına yapıştırır. Boyut 100 iken kafa genişliğindedir. */
  simge(simge, nokta, boyut = 100) {
    const s = goz.sonuc;
    if (!s) return;
    for (const k of document.querySelectorAll('afi-kamera')) {
      const y = k.cizimYuzeyi;
      if (!y) continue;
      const koy = (p, olcu, egim = 0) => y.simge(simge, p.x * 100, p.y * 100, olcu * 100 * (sayi(boyut) / 100), egim);
      if (['sagEl', 'solEl'].includes(nokta)) {
        const e = s.eller.find((x) => x.taraf === (nokta === 'sagEl' ? 'sag' : 'sol'));
        if (e) koy({ x: (e.noktalar[0].x + e.noktalar[9].x) / 2, y: (e.noktalar[0].y + e.noktalar[9].y) / 2 }, uzaklik(e.noktalar[0], e.noktalar[12], s.oran));
        continue;
      }
      const v = s.vucutlar[0]?.noktalar, f = s.yuzler[0];
      const egim = v?.solKulak ? (Math.atan2((v.sagKulak.y - v.solKulak.y), (v.sagKulak.x - v.solKulak.x) * s.oran) * 180) / Math.PI : f?.donus.yan || 0;
      const duz = egim > 90 ? egim - 180 : egim < -90 ? egim + 180 : egim;
      if (f && ['burun', 'bas', 'basUstu', 'agiz', 'gozler'].includes(nokta)) {
        const n = f.noktalar, en = uzaklik(n.sagYanak, n.solYanak, s.oran), o = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        const yer = { burun: n.burun, agiz: o(n.ustDudak, n.altDudak), gozler: o(n.sagGoz, n.solGoz), bas: o(n.alin, n.cene), basUstu: { x: n.alin.x + (n.alin.x - n.cene.x) * 0.25, y: n.alin.y + (n.alin.y - n.cene.y) * 0.25 } }[nokta];
        koy(yer, en, duz);
      } else if (v) {
        const en = Math.max(uzaklik(v.solKulak, v.sagKulak, s.oran) * 1.35, uzaklik(v.solOmuz, v.sagOmuz, s.oran) * 0.55);
        const yer = nokta === 'basUstu' ? { x: v.bas.x, y: v.bas.y - en * 0.75 } : nokta === 'agiz' ? { x: (v.agizSol.x + v.agizSag.x) / 2, y: (v.agizSol.y + v.agizSag.y) / 2 } : nokta === 'gozler' ? { x: (v.solGoz.x + v.sagGoz.x) / 2, y: (v.solGoz.y + v.sagGoz.y) / 2 } : v[nokta];
        if (yer && (yer.g ?? 1) > 0.4) koy(yer, en, ['burun', 'bas', 'basUstu', 'agiz', 'gozler'].includes(nokta) ? duz : 0);
      }
    }
  },
};

/* ------------------------------------------------------------------ vücut ve poz */
const vucut = {
  /** Noktanın yeri, 0-100. Nokta görünmüyorsa son bilinen yer döner; servo birden sıçramaz. */
  nokta(ad, eksen = 'x') { goz.iste('vucut'); const p = sonVucut[ad]; return p ? yuzdeYap(p[eksen]) : 50; },
  gorunuyor(ad) { goz.iste('vucut'); return (goz.sonuc?.vucutlar[0]?.noktalar[ad]?.g || 0) > 0.5; },
  /** Eklem açısı, 0-180 derece: "sagDirsek", "solDiz"... */
  aci(eklem) { goz.iste('vucut'); const l = EKLEMLER[eklem]?.map((a) => sonVucut[a]); return l?.every(Boolean) ? Math.round(aci(...l, goz.sonuc?.oran || 4 / 3)) : 0; },
  /** İki nokta arası, görüntü yüksekliğinin yüzdesi olarak. */
  uzaklik(a, b) { goz.iste('vucut'); return sonVucut[a] && sonVucut[b] ? yuzdeYap(uzaklik(sonVucut[a], sonVucut[b], goz.sonuc?.oran || 4 / 3)) : 0; },
  /** Gövdenin eğimi, derece. Artı: sağa, eksi: sola. */
  get egim() { goz.iste('vucut'); return sonVucut.solKalca && sonVucut.solOmuz ? Math.round(govdeEgimi(sonVucut, goz.sonuc?.oran || 4 / 3)) : 0; },
  get var() { goz.iste('vucut'); return (goz.sonuc?.vucutlar.length || 0) > 0; },
  /** Görünen kişi sayısı, en çok 4. Birden çok kişiyi aramak daha yavaştır. */
  get kisiSayisi() { goz.iste('vucut', 'kalabalik'); return goz.sonuc?.vucutlar.length || 0; },
  gorununce(fn) { goz.iste('vucut'); return izle((s) => s.vucutlar.length > 0, fn); },
  kaybolunca(fn) { goz.iste('vucut'); return izle((s) => s.vucutlar.length > 0, null, fn); },
};

const hazirMi = (ad) => Object.hasOwn(POZLAR, ad);
const pozKosulu = (ad, sure) => (s) => (hazirMi(ad) ? s.poz.hazir === ad && s.poz.sure >= sure : s.poz.ozel === ad && s.poz.ozelSure >= sure);
const poz = {
  /** Poz görülünce bir kez çalışır. sure: pozun kaç saniye tutulması gerektiği. */
  olunca(ad, fn, sure = 0) { goz.iste('vucut'); return izle(pozKosulu(ad, sayi(sure)), fn); },
  bitince(ad, fn) { goz.iste('vucut'); return izle(pozKosulu(ad, 0), null, fn); },
  mi(ad) { goz.iste('vucut'); return !!goz.sonuc && pozKosulu(ad, 0)(goz.sonuc); },
  /** Şu anki pozun adı; öğrettiğin pozlar hazır olanlardan önce gelir. Poz yoksa boş yazı. */
  get ad() { goz.iste('vucut'); const p = goz.sonuc?.poz; return p?.ozel || POZLAR[p?.hazir] || ''; },
  /** Öğrettiğin pozlardan en benzeyeninin benzerliği, 0-100. */
  get guven() { return goz.sonuc?.poz.guven || 0; },
};

/* ------------------------------------------------------------------ el */
const elAl = (taraf) => (taraf === 'sag' || taraf === 'sol' ? goz.sonuc?.eller.find((e) => e.taraf === taraf) : goz.sonuc?.eller[0]);
const isaretKosulu = (ad, taraf) => (s) => (Object.hasOwn(ISARETLER, ad)
  ? (taraf === 'herhangi' ? s.isaret.sag === ad || s.isaret.sol === ad : s.isaret[taraf] === ad) : s.isaret.ozel === ad);
const el = {
  isaretOlunca(ad, fn, taraf = 'herhangi') { goz.iste('el'); return izle(isaretKosulu(ad, taraf), fn); },
  isaretBitince(ad, fn, taraf = 'herhangi') { goz.iste('el'); return izle(isaretKosulu(ad, taraf), null, fn); },
  isaretMi(ad, taraf = 'herhangi') { goz.iste('el'); return !!goz.sonuc && isaretKosulu(ad, taraf)(goz.sonuc); },
  /** Gösterilen işaretin adı; işaret yoksa boş yazı. */
  isaret(taraf = 'herhangi') { goz.iste('el'); const i = goz.sonuc?.isaret; if (!i) return ''; return i.ozel || ISARETLER[taraf === 'herhangi' ? i.sag || i.sol : i[taraf]] || ''; },
  /** Açık parmak sayısı; "herhangi" iki eli toplar. */
  parmak(taraf = 'herhangi') { goz.iste('el'); return taraf === 'herhangi' ? (goz.sonuc?.eller || []).reduce((t, e) => t + e.parmak, 0) : elAl(taraf)?.parmak || 0; },
  /** Başparmak ile işaret parmağının açıklığı, 0-100. El kaybolursa son değer kalır. */
  cimdik(taraf = 'herhangi') { goz.iste('el'); return (elAl(taraf) || sonEl[taraf])?.cimdik ?? 0; },
  nokta(ad, eksen = 'x', taraf = 'herhangi') { goz.iste('el'); const p = (elAl(taraf) || sonEl[taraf])?.noktalar[EL.indexOf(ad)]; return p ? yuzdeYap(p[eksen]) : 50; },
  var(taraf = 'herhangi') { goz.iste('el'); return !!elAl(taraf); },
  gorununce(fn) { goz.iste('el'); return izle((s) => s.eller.length > 0, fn); },
  kaybolunca(fn) { goz.iste('el'); return izle((s) => s.eller.length > 0, null, fn); },
};

/* ------------------------------------------------------------------ yüz */
const yuz = {
  /** 0-100: "gulumseme", "agizAcikligi", "sagGozKirpma", "solGozKirpma", "kasKaldirma", "dudakBuzme" */
  ifade(ad) { goz.iste('yuz'); return goz.sonuc?.yuzler[0]?.ifade[ad] ?? 0; },
  /** Eşik aşılınca bir kez çalışır. Öğrettiğin bir ifadenin adını da verebilirsin. */
  ifadeOlunca(ad, fn, esik = 50) {
    goz.iste('yuz');
    let acik = false;
    return izle((s) => {
      if (!Object.hasOwn(IFADELER, ad)) return s.ifade.ozel === ad;
      const v = s.yuzler[0]?.ifade[ad] ?? 0;
      acik = acik ? v > sayi(esik) - 12 : v >= sayi(esik); // eşikte titremesin diye biraz geç kapanır
      return acik;
    }, fn);
  },
  /** Başın dönüşü, derece: "yatay" (artı: sağa), "dikey" (artı: yukarı), "yan" */
  donus(yon = 'yatay') { goz.iste('yuz'); return sonYuz.donus?.[yon] ?? 0; },
  nokta(ad, eksen = 'x') { goz.iste('yuz'); const p = sonYuz.noktalar?.[ad]; return p ? yuzdeYap(p[eksen]) : 50; },
  get var() { goz.iste('yuz'); return (goz.sonuc?.yuzler.length || 0) > 0; },
  gorununce(fn) { goz.iste('yuz'); return izle((s) => s.yuzler.length > 0, fn); },
  kaybolunca(fn) { goz.iste('yuz'); return izle((s) => s.yuzler.length > 0, null, fn); },
};

/* ------------------------------------------------------------------ nesne */
const nesneUyar = (ad) => (n) => n.kod === ad || n.ad === ad;
let sonNesne = {};
const nesne = {
  gorununce(ad, fn) { goz.iste('nesne'); return izle((s) => s.nesneler.some(nesneUyar(ad)), fn); },
  kaybolunca(ad, fn) { goz.iste('nesne'); return izle((s) => s.nesneler.some(nesneUyar(ad)), null, fn); },
  varMi(ad) { goz.iste('nesne'); return !!goz.sonuc?.nesneler.some(nesneUyar(ad)); },
  sayi(ad) { goz.iste('nesne'); return (goz.sonuc?.nesneler || []).filter(nesneUyar(ad)).length; },
  /** Görünen nesnelerin Türkçe adları. */
  get liste() { goz.iste('nesne'); return (goz.sonuc?.nesneler || []).map((n) => n.ad); },
  nokta(ad, eksen = 'x') {
    goz.iste('nesne');
    const n = goz.sonuc?.nesneler.find(nesneUyar(ad));
    if (n) sonNesne[ad] = { x: n.kutu.x + n.kutu.w / 2, y: n.kutu.y + n.kutu.h / 2 };
    return sonNesne[ad] ? yuzdeYap(sonNesne[ad][eksen]) : 50;
  },
};

/* ------------------------------------------------------------------ kart
   Önizlemede stüdyonun kartı kullanılır; dinleyenler her çalıştırmada temizlensin diye kaydedilir. */
const DINLEYEN = new Set(['dinle', 'baglaninca', 'kopunca', 'mesajGelince', 'dugme', 'analogDegisince']);
const kart = new Proxy(asilKart, {
  get(hedef, ad) {
    const v = hedef[ad];
    if (typeof v !== 'function') return v;
    if (ad === 'baglan') {
      return async (yol, secenek) => {
        if (kopru) return kopru.kartBaglan(yol, secenek);
        return hedef.baglan(yol, secenek);
      };
    }
    if (DINLEYEN.has(ad)) return (...p) => kayit(v.apply(hedef, p.map((x) => (typeof x === 'function' ? (...d) => cagir(x, ...d) : x))));
    return v.bind(hedef);
  },
});

/* ------------------------------------------------------------------ sayfa */
const HAREKETLER = {
  salla: [[{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(0)' }], 420],
  zipla: [[{ transform: 'translateY(0)' }, { transform: 'translateY(-26px)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-10px)' }, { transform: 'translateY(0)' }], 620],
  buyut: [[{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], 380],
  dondur: [[{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], 700],
  belir: [[{ opacity: 0 }, { opacity: 1 }], 500],
  parla: [[{ filter: 'brightness(1)' }, { filter: 'brightness(1.7)' }, { filter: 'brightness(1)' }], 500],
};
const basiliTuslar = new Set();
addEventListener('keydown', (o) => basiliTuslar.add(o.key.length === 1 ? o.key.toLocaleLowerCase('tr') : o.key));
addEventListener('keyup', (o) => basiliTuslar.delete(o.key.length === 1 ? o.key.toLocaleLowerCase('tr') : o.key));
addEventListener('blur', () => basiliTuslar.clear());

const depoOn = `afi:${document.documentElement.dataset.afiProje || location.pathname}:`;

const afi = {
  surum: SURUM,
  kamera, vucut, poz, el, yuz, nesne, kart, ses, konus,
  ciz: yuzeyAl,

  bekle: (saniye) => new Promise((r) => setTimeout(r, sayi(saniye) * 1000)),
  /** Bir sonraki ekran karesine kadar bekler; uzun döngülerde sayfanın donmasını önler. */
  kare: () => new Promise((r) => { let y; const b = () => { clearTimeout(y); r(); }; y = setTimeout(b, 120); requestAnimationFrame(b); }),
  /** Her ekran karesinde çalışır; oyun döngüsü için. */
  herKare(fn) {
    let sur = true, mesgul = false;
    const don = () => {
      if (!sur) return;
      requestAnimationFrame(don);
      if (mesgul) return;
      const r = cagir(fn);
      if (r?.then) { mesgul = true; r.finally(() => { mesgul = false; }); }
    };
    requestAnimationFrame(don);
    return () => { sur = false; };
  },
  rastgele(en, cok) { const a = Math.ceil(Math.min(sayi(en), sayi(cok))), b = Math.floor(Math.max(sayi(en), sayi(cok))); return a + Math.floor(Math.random() * (b - a + 1)); },
  /** Bir aralıktaki değeri başka bir aralığa taşır: donustur(50, 0, 100, 0, 180) -> 90 */
  donustur(v, en1, cok1, en2, cok2) {
    const a = sayi(en1), b = sayi(cok1), c = sayi(en2), d = sayi(cok2);
    const o = b === a ? 0 : Math.max(0, Math.min(1, (sayi(v) - a) / (b - a)));
    return Math.round((c + (d - c) * o) * 100) / 100;
  },

  depo: {
    sakla(ad, deger) { try { localStorage.setItem(depoOn + ad, JSON.stringify(deger)); } catch { /* gizli sekmede saklanamaz */ } },
    oku(ad, yoksa = 0) { try { const v = localStorage.getItem(depoOn + ad); return v === null ? yoksa : JSON.parse(v); } catch { return yoksa; } },
    sil(ad) { try { localStorage.removeItem(depoOn + ad); } catch { /* aynı */ } },
  },

  async getir(adres) {
    let y;
    try { y = await fetch(adres); }
    catch { throw new Error(`"${adres}" adresine ulaşılamadı. İnternet bağlantısını ve adresi kontrol et; bazı siteler başka sayfalardan okunmaya izin vermez.`); }
    if (!y.ok) throw new Error(`"${adres}" adresi ${y.status} hatası verdi.`);
    const metin = await y.text();
    try { return JSON.parse(metin); } catch { return metin; }
  },
  /** İç içe veriden değer alır: afi.al(veri, "hava.sicaklik") */
  al(veri, yol) { return String(yol).split('.').reduce((v, k) => (v === null || v === undefined ? undefined : v[k.trim()]), veri) ?? ''; },

  /** Sahnedeki bileşenin orta noktasını (x, y) yüzdesine götürür. */
  tasi(e, x, y) {
    if (x !== null && x !== undefined) e.style.left = `${sayi(x) - (parseFloat(e.style.width) || (e.offsetWidth / (e.offsetParent?.clientWidth || 1)) * 100) / 2}%`;
    if (y !== null && y !== undefined) e.style.top = `${sayi(y) - (parseFloat(e.style.height) || (e.offsetHeight / (e.offsetParent?.clientHeight || 1)) * 100) / 2}%`;
  },
  konum(e, eksen) {
    const p = e.offsetParent;
    if (!p) return 50;
    return Math.round((eksen === 'y' ? (e.offsetTop + e.offsetHeight / 2) / p.clientHeight : (e.offsetLeft + e.offsetWidth / 2) / p.clientWidth) * 1000) / 10;
  },
  degiyor(a, b) {
    if (!a || !b || a.hidden || b.hidden) return false;
    const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    return p.width > 0 && q.width > 0 && p.left < q.right && p.right > q.left && p.top < q.bottom && p.bottom > q.top;
  },
  canlandir(e, ad) {
    const h = HAREKETLER[ad];
    if (!h || matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
    return e.animate(h[0], { duration: h[1], easing: 'ease-in-out' }).finished.catch(() => {});
  },
  tus: (ad) => basiliTuslar.has(ad),
  /** Tuşa her basılışta bir kez çalışır. Bir yazı kutusuna yazarken çalışmaz. */
  tusBasilinca(ad, fn) {
    addEventListener('keydown', (o) => {
      const k = o.key.length === 1 ? o.key.toLocaleLowerCase('tr') : o.key;
      if (k !== ad || o.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(o.target.tagName || '') || o.target.isContentEditable) return;
      if (k === ' ' || k.startsWith('Arrow')) o.preventDefault(); // sayfa kaymasın
      cagir(fn);
    });
  },

  /** Yazıyı sayıya çevirir: "3,5" -> 3.5; boş ya da sayı olmayan yazı 0 olur. */
  sayi(v) { const n = typeof v === 'number' ? v : Number(String(v ?? '').trim().replace(',', '.')); return Number.isFinite(n) ? n : 0; },
  listeyeEkle(e, yazi) { const li = document.createElement('li'); li.textContent = String(yazi); e.append(li); },
  /** Tablonun sonuna satır ekler: afi.tabloyaEkle(tablo1, ["Ada", 12]) */
  tabloyaEkle(e, hucreler) {
    const r = (e.tBodies[0] || e.createTBody()).insertRow();
    for (const h of Array.isArray(hucreler) ? hucreler : [hucreler]) r.insertCell().textContent = String(h ?? '');
  },
  /** Çubuk grafikte adı verilen çubuğun değerini değiştirir; yoksa ekler. */
  cubuk(e, ad, deger) {
    const sayiAl = (li) => Number(li.lastElementChild.textContent.replace(',', '.').replace(/[^\d.-]+$/, '')) || 0, birim = e.dataset.birim || '';
    let li = [...e.children].find((x) => x.firstElementChild.textContent === String(ad));
    if (!li) { li = document.createElement('li'); li.append(Object.assign(document.createElement('span'), { textContent: String(ad) }), document.createElement('b')); e.append(li); }
    li.lastElementChild.textContent = `${String(sayi(deger)).replace('.', ',')}${birim}`;
    const cok = Number(e.dataset.encok) || Math.max(...[...e.children].map(sayiAl), 0) || 1;
    for (const x of e.children) x.style.setProperty('--d', `${Math.max(0, Math.min(100, (sayiAl(x) / cok) * 100))}%`);
  },
  /** Bir tarihe kalan süre: afi.kalan("01.09.2027 09:00", "gun"). Tarih geçtiyse 0. */
  kalan(tarih, birim = 'gun') {
    const m = /^\s*(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:[\sT,]+(\d{1,2})[:.](\d{2}))?\s*$/.exec(String(tarih)), t = m ? new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)) : null;
    if (!t || t.getDate() !== +m[1]) throw new Error(`"${tarih}" tarihi anlaşılmadı. Şöyle yaz: 01.09.2027 09:00`);
    const s = Math.max(0, Math.floor((t - Date.now()) / 1000));
    return { gun: Math.floor(s / 86400), saat: Math.floor(s / 3600) % 24, dakika: Math.floor(s / 60) % 60, saniye: s % 60 }[birim] ?? s;
  },
  /** Sayfanın altında kısa bir bildirim gösterir. */
  mesaj(metin, saniye = 3) {
    let kutu = document.getElementById('afi-mesajlar');
    if (!kutu) {
      kutu = Object.assign(document.createElement('div'), { id: 'afi-mesajlar', role: 'status' });
      kutu.style.cssText = 'position:fixed;left:50%;bottom:24px;translate:-50% 0;z-index:999;display:grid;gap:8px;justify-items:center;pointer-events:none;width:min(92vw,560px)';
      document.body.append(kutu);
    }
    const m = document.createElement('div');
    m.textContent = String(metin);
    m.style.cssText = 'padding:12px 18px;border-radius:10px;background:#1B1A3D;color:#fff;font:600 16px/1.4 "Segoe UI",system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.3);max-width:100%;overflow-wrap:anywhere';
    kutu.append(m);
    while (kutu.children.length > 3) kutu.firstChild.remove();
    setTimeout(() => m.remove(), sayi(saniye) * 1000);
  },

  /** Önizlemede çalışan olayın bloğunu parlatır. Dışa aktarılan sitede kullanılmaz. */
  iz(blok) { kopru?.iz(blok); },
};

/* Öğretilen pozlar sitede pozlar.js dosyasından gelir. */
if (!kopru && window.AFI_POZLAR) {
  for (const tur of ['vucut', 'el', 'yuz']) if (window.AFI_POZLAR[tur]?.length) goz.ogrenen[tur] = new Ogrenen(tur, window.AFI_POZLAR[tur]);
}

window.afi = afi;
bilesenleriTanimla(afi, { goz, kayit, kuklaTut: kopru?.kuklaTut });
if (!kopru) addEventListener('pagehide', () => { goz.kapat(); asilKart.kes(); });
export { NESNELER };
