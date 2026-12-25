// AFİ Web Stüdyo: bütün parçaları birbirine bağlayan yer.
import { $, $$, el, simge, bildir, pencere, onayla, sor, menuAc, gecikmeli, tercih, indir, indirmeYolu } from './dom.js';
import { depo } from './depo.js';
import { gecmis } from './gecmis.js';
import { gecmisPenceresi, anAdi } from './gecmis-penceresi.js';
import { projeYap, projeDuzelt, sayfaYap, damgala, derle, kodaCevir, adYansit, dosyaYolu, bilesenHaritasi, ikiliMi, METIN_UZANTI } from './proje.js';
import { zipSync } from 'fflate';
import { zipYap, zipAc, tekHtml } from './zip.js';
import { sablondan, SABLONLAR } from './sablonlar.js';
import { bloklariKoy } from './kisayazim.js';
import { denetle } from './denetim.js';
import { hataTurkce } from './bekci.js';
import { Onizleme } from './onizleme.js';
import { Konsol } from './konsol.js';
import { Hat } from './hat.js';
import { KartPaneli } from './kart-paneli.js';
import { KameraPaneli, kuklaTut } from './kamera-paneli.js';
import { Ogret } from './ogret.js';
import { KodSekmesi } from './kod-sekmesi.js';
import { KodDuzenleyici } from './kod-duzenleyici.js';
import { Karsilama } from './karsilama.js';
import { surumleriOku, yenilikListesi } from './yenilikler.js';
import { SURUM } from '../surum.js';
import DEGISIKLIKLER from '../../DEGISIKLIKLER.md';
import { Kukla } from './kukla.js';
import { Goz, KAMERA_ILETILERI } from '../calisma/goz.js';
import { Kart } from '../calisma/kart.js';
import { Tasarimci } from '../tasarim/tasarimci.js';
import { gez, bul } from '../tasarim/model.js';
import { turBul, SUZGEC } from '../tasarim/katalog.js';
import { sayfaHtml, stilCss } from '../tasarim/uretici.js';
import { yaziTipiKurallari, YAZITIPLERI } from '../tasarim/tema.js';
import { dosyaAdi } from '../tasarim/ad.js';
import { BlokDuzenleyici } from '../blok/duzenleyici.js';
import { satirdakiBlok } from '../blok/uretici.js';
import { denetle as denetle1 } from '../blok/sozdizimi.js';
import UNO_HEX from '../../kart-yazilimi/hex/afi_kart_uno.hex';
import MEGA_HEX from '../../kart-yazilimi/hex/afi_kart_mega.hex';
import KART_INO from '../../kart-yazilimi/afi_kart/afi_kart.ino';
import BASLAT from '../../BASLAT.bat';
import SUNUCU from '../../afi/sunucu.ps1';

const KOK = new URL('kutuphane/', document.baseURI).href;
const METINLER = { 'kart-yazilimi/hex/afi_kart_uno.hex': UNO_HEX, 'kart-yazilimi/hex/afi_kart_mega.hex': MEGA_HEX, 'kart-yazilimi/afi_kart/afi_kart.ino': KART_INO };
const DOSYADAN = location.protocol === 'file:', KURULU = new URLSearchParams(location.search).has('kurulu'); // KURULU: AFI Web Studyo.exe penceresindeyiz

/* ------------------------------------------------------------------ durum */
const S = { proje: null, sayfa: 0, sekme: 'blok', derleme: null, imza: '', otomatik: tercih.oku('otomatik', true), blokSayfasi: null, tasarimSayfasi: null };
const sayfa = () => S.proje.sayfalar[S.sayfa];
const kodMu = () => S.proje?.mod === 'kod';

const kukla = new Kukla(), goz = new Goz({ kok: KOK }), kart = new Kart();
goz.kukla = kukla;

/* ------------------------------------------------------------------ bileşenlerin blok ve kod için adları */
const bilesenler = (suz = '') => (kodMu() ? [] : [...bilesenHaritasi(sayfa())].filter(([, t]) => SUZGEC[suz](t, t.sahnede)).map(([ad]) => ad));
const degiskenler = () => (S.derleme?.sayfalar[S.sayfa]?.degiskenler || []);
const adListesi = () => (kodMu() ? [] : [...bilesenler().map((ad) => ({ ad, tur: turBul(bul(sayfa().tasarim, ad).tur).tr.toLocaleLowerCase('tr') })), ...degiskenler().map((ad) => ({ ad, tur: 'değişken' })), ...(S.derleme?.sayfalar[S.sayfa]?.islevler || []).map((ad) => ({ ad, tur: 'işlev' }))]);
const dosyalar = (tur) => Object.keys(S.proje.dosyalar).filter((d) => ({ resim: /\.(png|jpe?g|gif|webp|svg)$/i, ses: /\.(mp3|wav|ogg|m4a)$/i, video: /\.(mp4|webm)$/i })[tur].test(d));
const ortam = {
  bilesenler, bilesenTuru: (ad) => bilesenHaritasi(sayfa()).get(ad), bilesenHaritasi: () => bilesenHaritasi(sayfa()),
  ozelPozlar: (tur) => S.proje.pozlar[tur].map((p) => p.ad), sayfalar: () => S.proje.sayfalar.map((s) => s.dosya), dosyalar, kart: () => S.proje?.kart?.tur || 'uno', kodYaz: (x) => kodYaz(x),
};

/* ------------------------------------------------------------------ elle kod yazma penceresi */
const KOD_BASLIK = { js: 'JavaScript', deger: 'JavaScript değeri', html: 'HTML', css: 'CSS' };
const KOD_YARDIM = { js: 'Bloğun yerinde bu satırlar çalışır.', deger: 'Bir değer veren tek ifade yaz. Örnek: Math.max(puan, 100)', html: '${puan} yazarsan yerine değişkenin değeri konur.', css: 'Bileşenleri # ve adıyla seç: #dugme1 { … }' };
function kodYaz({ kod, dil, baslik = null, kaydet }) {
  let d = null;
  return pencere(baslik || KOD_BASLIK[dil], (kapat) => {
    const kap = el(`div.kod-penceresi${dil === 'deger' ? '.tek' : ''}`), adlar = adListesi().slice(0, 40), hata = el('p.sorun.kod-hata', { role: 'status' });
    const denet = gecikmeli((m) => { const h = m.trim() && (dil === 'js' || dil === 'deger') ? denetle1(m, dil === 'deger' ? 'deger' : 'deyim') : null; hata.textContent = h ? (dil === 'deger' ? h.mesaj : `${h.satir}. satır: ${h.mesaj}`) : ''; }, 400);
    const tamam = () => { kaydet(d.metin); kapat(true); };
    setTimeout(() => { d = new KodDuzenleyici(kap, { metin: kod, dil, adlar: adListesi, odak: true, degisti: denet }); denet(kod); });
    kap.addEventListener('keydown', (o) => { if (o.key === 'Enter' && (o.ctrlKey || o.metaKey)) { o.preventDefault(); o.stopPropagation(); tamam(); } else if (o.key === 'Escape' && !kap.querySelector('.cm-tooltip-autocomplete, .cm-search')) { o.preventDefault(); o.stopPropagation(); kapat(); } }, true);
    return [el('p.kucuk-yazi', { text: KOD_YARDIM[dil] }), kap, (dil === 'js' || dil === 'deger') && hata, adlar.length > 0 && el('div.cipler.ad-cipleri', {}, el('span', { text: 'Ekle:' }), adlar.map((a) => el('button.cip', { type: 'button', text: a.ad, title: a.tur, onclick: () => d.ekle(dil === 'css' ? `#${a.ad}` : dil === 'html' ? `\${${a.ad}}` : a.ad) }))),
      el('footer', {}, el('button.dugme.sade', { type: 'button', text: 'Vazgeç', onclick: () => kapat() }), el('button.dugme.ana', { type: 'button', onclick: tamam }, 'Tamam', el('kbd', { text: 'Ctrl+Enter' })))];
  }, { genis: true, sinif: 'kod-pencere' }).then((tamamMi) => {
    const yazilan = d?.metin; d?.kapat();
    if (!tamamMi && yazilan !== undefined && yazilan !== kod) bildir('Yazdığın kod kaydedilmedi.', 'uyari', { sure: 9000, eylem: { ad: 'Geri getir', is: () => kaydet(yazilan) } });
  });
}

/* ------------------------------------------------------------------ dosya yükleme */
const dosyaIste = (kabul) => new Promise((r) => { const g = el('input', { type: 'file', accept: kabul, hidden: true }); g.addEventListener('change', () => { r(g.files[0] || null); g.remove(); }); g.addEventListener('cancel', () => { r(null); g.remove(); }); document.body.append(g); g.click(); });
/** Fotoğraflar küçültülür ve yeniden kaydedilir: telefonun içine yazdığı konum bilgisi siteye girmez. */
async function resmiHazirla(f) {
  if (!/^image\/(jpeg|webp|png)$/.test(f.type)) return { veri: new Uint8Array(await f.arrayBuffer()), ad: f.name, tur: f.type };
  const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1920 / Math.max(b.width, b.height));
  if (f.type === 'image/png' && k === 1) return { veri: new Uint8Array(await f.arrayBuffer()), ad: f.name, tur: f.type };
  const t = el('canvas'); t.width = Math.round(b.width * k); t.height = Math.round(b.height * k); t.getContext('2d').drawImage(b, 0, 0, t.width, t.height);
  const y = await new Promise((r) => t.toBlob(r, f.type, 0.88)); return { veri: new Uint8Array(await y.arrayBuffer()), ad: f.name, tur: y.type };
}
async function dosyaEkle(kabul = '') {
  const f = await dosyaIste(kabul); if (!f) return null;
  if (f.size > 40e6) { bildir('Bu dosya çok büyük. 40 MB altında bir dosya seç.', 'hata'); return null; }
  let v; try { v = f.type.startsWith('image/') ? await resmiHazirla(f) : { veri: new Uint8Array(await f.arrayBuffer()), ad: f.name, tur: f.type }; } catch { bildir('Bu resim açılamadı.', 'hata'); return null; }
  const yol = dosyaYolu(S.proje, v.ad, v.tur); S.proje.dosyalar[yol] = METIN_UZANTI.test(yol) && !v.tur.startsWith('image/svg') ? new TextDecoder().decode(v.veri) : v.veri; degisti('dosya'); return yol;
}
async function dosyaSec(tur) {
  const l = dosyalar(tur), kabul = { resim: 'image/*', ses: 'audio/*', video: 'video/mp4,video/webm' }[tur];
  if (!l.length) return dosyaEkle(kabul);
  return pencere({ resim: 'Resim seç', ses: 'Ses seç', video: 'Video seç' }[tur], (kapat) => [el('div.dosya-izgara', {}, l.map((d) => el('button', { type: 'button', onclick: () => kapat(d) }, tur === 'resim' ? el('img', { src: dosyaAdresi(d), alt: '' }) : simge('dosya', 30), el('span', { text: d.split('/').pop() })))), el('footer', {}, el('button.dugme.ana', { type: 'button', text: 'Bilgisayardan yükle', onclick: async () => { const y = await dosyaEkle(kabul); if (y) kapat(y); } }))]);
}
/* Tasarım yüzeyi ve kod sekmesi için dosyaların bellekteki adresleri */
const adresler = new Map();
function dosyaAdresi(yol) { const v = S.proje.dosyalar[yol]; if (v === undefined) return yol; const e = adresler.get(yol); if (e?.v === v) return e.a; if (e) URL.revokeObjectURL(e.a); const a = URL.createObjectURL(new Blob([v], { type: { svg: 'image/svg+xml' }[yol.split('.').pop()] || '' })); adresler.set(yol, { v, a }); return a; }

/* ------------------------------------------------------------------ önizleme, kamera ve kart */
const konsol = new Konsol($('#p-konsol'), { git: (y) => yereGit(y), sayi: (n) => rozet('konsol', n, 'hata') });
const kameraPaneli = new KameraPaneli($('#p-kamera'), { goz, kukla, kaynakDegisti: () => hat.guncelle(), ac: () => gozAc(), kapat: () => goz.kapat() });
const kartPaneli = new KartPaneli($('#p-kart'), { kart, metin: async (y) => METINLER[y], turDegisti: (t) => { if (S.proje && S.proje.kart.tur !== t) { S.proje.kart.tur = t; blok?.yenile(); degisti('kart'); } }, degisti: () => hat?.guncelle() });
const gozAc = () => goz.ac(kameraPaneli.secenek).catch((h) => { if (h.kod !== 'vazgecildi') { bildir(h.message, 'hata', kameraPaneli.kaynak === 'kamera' ? { eylem: { ad: 'Kuklayla dene', is: () => { kameraPaneli.kaynakSec('kukla'); gozAc(); } } } : {}); dokSec('kamera'); } });

const onizleme = new Onizleme($('#o-kagit'), {
  kok: KOK, derle: () => derle(S.proje, { iz: true, yazitipi: `${KOK}yazitipleri/` }),
  basladi(d, r) {
    $('#o-bos').hidden = true; $('#o-baslik').textContent = S.proje.sayfalar.length > 1 || kodMu() ? d : 'Önizleme'; S.hataBildirildi = false; konsol.temizle();
    goz.birak(); if (r.gerek.kamera) goz.iste(...r.gerek.algilayici); if (S.sekme === 'ogret') goz.iste(ogret.tur);
    ogret.guncelle(); hat.sifirla(); if (kart.bagli) kart.dur(); kartPaneli.program(programMetni(r.dosyalar), S.proje.kart?.tur, true);
    if (r.gerek.kart && kartPaneli.yol === 'sanal' && !kart.bagli) kartPaneli.baglan().catch(() => {});
    calistirDugmesi(true);
  },
  bitti() { $('#o-bos').hidden = false; goz.kapat(); if (kart.bagli) kart.dur(); hat.sifirla(); calistirDugmesi(false); },
  konsol: (tur, metin) => konsol.yaz(tur, metin), sayfaYok: (d) => { konsol.yaz('uyari', `"${d}" adında bir sayfa yok.`); bildir(`"${d}" adında bir sayfa yok.`, 'uyari'); },
});
/* Önizlemedeki site kamerayı, kartı ve kuklayı bu köprüden kullanır (afi.js bakar). */
window.__afiStudyo = {
  goz, kart, kayit: (b) => onizleme.kayit(b), kartBaglan: (yol, secenek) => kartPaneli.baglan(secenek), kameraKaynagi: () => kameraPaneli.secenek, dosyaAdresi: (y) => onizleme.dosyaAdresi(y), git: (h) => onizleme.git(h), kucult: () => buyut(false),
  kuklaTut: (tuval) => kuklaTut(tuval, kukla, { olur: () => goz.kaynak === 'kukla' && goz.durum === 'acik' }), iz(id) { hat.iz(id); if (S.sekme === 'blok') blok?.parlat(id); }, konsol: (tur, metin) => konsol.yaz(tur, metin),
  hata(mesaj, adres, satir) {
    const y = onizleme.yer(adres, satir), metin = hataTurkce(mesaj); let yer = null;
    if (y) { const s = S.derleme.sayfalar.find((x) => x.dosya.replace(/\.html$/, '.js') === y.dosya), id = !kodMu() && s && satirdakiBlok(s.kod, s.araliklar, y.satir); yer = id ? { sayfa: s.dosya, blok: id, yazi: 'bloğu göster' } : { dosya: y.dosya, satir: y.satir, yazi: `${y.dosya}, ${y.satir}. satır` }; }
    konsol.yaz('hata', metin, yer);
    if (!S.hataBildirildi) { S.hataBildirildi = true; bildir('Program çalışırken hata oldu.', 'hata', { eylem: { ad: 'Göster', is: () => { dokSec('konsol'); if (yer) yereGit(yer); } } }); }
  },
};

const hat = new Hat($('#hat'), { goz, kart, aygitlar: () => kartPaneli.aygitlar, kartAdi: () => kartPaneli.ad, blokMetni: (id) => blokMetni(id), kodMu, algiMi: (id) => /^(poz|vuc|el|yuz|nes|kam)_/.test(kokBlok(id)?.type || ''),
  git(ad, id) { if (ad === 'blok') { if (id && !kodMu()) yereGit({ blok: id }); else sekmeSec('blok'); return; } sagAc(true); dokSec(ad === 'kart' ? 'kart' : 'kamera'); if (ad === 'goz' && goz.durum === 'kapali') gozAc(); if (ad === 'kart' && kart.durum === 'kapali') kartPaneli.baglan().catch(() => {}); } });
goz.dinle(() => { const t = performance.now(); if (t - (S.hatZaman || 0) > 125) { S.hatZaman = t; hat.guncelle(); } });
goz.durumDinle(() => { hat.guncelle(); rozet('kamera', goz.durum === 'acik' ? '' : null); }); kart.dinle('durum', (d) => { hat.guncelle(); rozet('kart', d === 'bagli' ? '' : null); }); kart.dinle('mesaj', (m) => konsol.yaz('kart', m)); kart.dinle('hata', (m) => konsol.yaz('uyari', `Kart: ${m}`));

/* ------------------------------------------------------------------ bloklar */
let blok = null;
const blokBos = () => { $('#blok-bos').hidden = !blok || blok.ws.getAllBlocks(false).length > 0; };
const blokBekleyen = gecikmeli(() => { if (S.blokSayfasi === null || kodMu()) return; blokBos(); S.proje.sayfalar[S.blokSayfasi].bloklar = blok.kaydet(); degisti('blok'); }, 120);
function blokHazirla() {
  blok ||= new BlokDuzenleyici($('#blok-alan'), ortam, { degisti: () => blokBekleyen(), secildi: (id) => aynaParlat(id) }, { sor: (b, s) => sor(b, s), onayla, bildir }, `${KOK}blockly/`);
  blok.takim(!$('#takim').checked);
  if (S.blokSayfasi !== S.sayfa) {
    const bozuk = blok.yukle(sayfa().bloklar); S.blokSayfasi = S.sayfa;
    if (S.diz) { S.diz = false; blok.yukleniyor = true; blok.ws.cleanUp(); blok.ws.clearUndo(); sayfa().bloklar = blok.kaydet(); setTimeout(() => { blok.yukleniyor = false; }); }
    if (bozuk.length) bildir(`${bozuk.length} blok bu sürümde yok, atlandı.`, 'uyari');
    requestAnimationFrame(() => blok.ortala());
  }
  blok.boyutla(); blok.yenile(); blokUyarilari(); blokBos();
}
const kokBlok = (id) => S.proje?.sayfalar.flatMap((x) => x.bloklar.blocks.blocks).find((b) => b.id === id);
function blokMetni(id) { if (blok && S.blokSayfasi === S.sayfa) { const m = blok.metni(id); if (m) return m; } const s = kokBlok(id); return s ? { olay_kare: 'her ekran karesinde', kam_kare: 'her kamera karesinde' }[s.type] || 'Olay bloğu' : ''; }
const blokUyarilari = () => { if (blok && S.blokSayfasi === S.sayfa) blok.uyarilar((S.sorunlar || []).filter((s) => (s.yer?.sayfa || s.sayfa) === sayfa().dosya && (s.yer?.blok || s.id)).map((s) => ({ id: s.yer?.blok || s.id, mesaj: s.mesaj }))); };
new ResizeObserver(() => { if (blok && S.sekme === 'blok') blok.boyutla(); }).observe($('#blok-alan'));
/* Blok arama: yazdıkça listelenir, Esc kapatır. Enter ilkini ekler; eklenen blok görünsün diye liste kapalı kalır. */
const araKutusu = $('#blok-ara'); araKutusu.before(simge('ara', 16));
const araSimdi = gecikmeli(() => { S.bulunan = blok.ara(araKutusu.value); }, 70);
let araHedef = null; const araHedefAl = () => { if (document.activeElement !== araKutusu) araHedef = blok.seciliId; }; // odak kutuya geçince seçim kaybolur
$('.blok-ara').addEventListener('pointerdown', araHedefAl);
araKutusu.addEventListener('input', () => araSimdi());
araKutusu.addEventListener('focus', () => { if (S.araSessiz) S.araSessiz = false; else if (araKutusu.value.trim() && !blok.aramaAcik) araSimdi(); });
araKutusu.addEventListener('keydown', (o) => {
  if (o.key === 'Enter') { o.preventDefault(); araSimdi.hemen(); const b = S.bulunan?.[0]; if (b && araKutusu.value.trim()) { blok.ara(''); araHedef = blok.bulunaniEkle(b, araHedef).id; S.araSessiz = document.activeElement !== araKutusu; araKutusu.focus(); araKutusu.select(); } }
  else if (o.key === 'Escape') { o.preventDefault(); araSimdi.iptal(); araKutusu.value = ''; blok.ara(''); araKutusu.blur(); }
  o.stopPropagation();
});

/* ------------------------------------------------------------------ tasarım */
const tasarimci = new Tasarimci($('#b-tasarim'), {
  durum: () => ({ proje: S.proje, sayfa: !S.proje || kodMu() ? null : sayfa() }), degisti: () => degisti('tasarim'), dosyaSec, dosyaAdresi, kodYaz,
  stil: () => `${stilCss([sayfa()], S.proje.tema, { yazitipiKurallari: yaziTipiKurallari(S.proje.tema.yazi, `${KOK}yazitipleri/`) })}\n${S.proje.dosyalar['ek.css'] || ''}`,
  onizlemeBelgesi: async () => sayfaHtml({ ...sayfa(), tasarim: { cocuklar: [] } }, { stiller: [] }).replace('</head>', () => `<style id="afi-stil"></style><style>html{height:100%;overflow:auto}body{min-height:100%;cursor:default}.afi-gizli{opacity:.35}.afi-bos{min-height:64px;outline:2px dashed #B9BDD6;outline-offset:-2px}.afi-bos-sayfa::before{content:"Soldan bir bileşen sürükle ya da çift tıkla";display:grid;place-content:center;min-height:60vh;color:#5B5A80;font:600 20px "Segoe UI",system-ui,sans-serif}</style><script>window.__afiTasarim=true</script><script src="${KOK}afi.js"></script></head>`),
  adDegisti(eski, yeni) { blokBekleyen.hemen(); adYansit(S.proje, sayfa(), eski, yeni); S.blokSayfasi = null; },
  olaylari: (ad) => new Set(sayfa().bloklar.blocks.blocks.filter((b) => b.type === 'olay_bilesen' && b.fields?.B === ad).map((b) => b.fields.O)),
  olayAc(ad, olay) { sekmeSec('blok'); blok.olayBlogu(ad, olay); },
  /** Bloklarıyla gelen bölüm. yaz(v) blokları kısaca verir; v(ad), sayfada kullanılmayan bir değişken adı döndürür. */
  blokEkle(yaz) {
    blokBekleyen.hemen(); const s = sayfa(), dolu = new Set(s.bloklar.variables.map((x) => x.name)), adlar = new Map();
    bloklariKoy(s, yaz((ad) => { if (!adlar.has(ad)) { let y = ad; for (let i = 2; dolu.has(y); i++) y = `${ad}${i}`; adlar.set(ad, y); } return adlar.get(ad); }));
    S.blokSayfasi = null; degisti('blok'); bildir('Bu bölüm bloklarıyla geldi.', 'bilgi', { eylem: { ad: 'Blokları gör', is: () => sekmeSec('blok') } });
  },
});

/* ------------------------------------------------------------------ kod sekmesi, kod aynası, poz öğretme */
const kodSekmesi = new KodSekmesi($('#b-kod'), { proje: () => S.proje, uretilen: () => S.derleme?.dosyalar || new Map(), sayfa: () => (kodMu() ? 'index.html' : sayfa().dosya), degisti: () => degisti('kod'), adlar: adListesi, dosyaEkle: () => dosyaEkle(), kodaGec, adres: dosyaAdresi, sorunlar: () => S.derleme?.sorunlar || [] });
let ayna = null;
function aynaTazele() {
  if (kodMu() || !$('#p-kod').offsetParent) return;
  const k = S.derleme?.sayfalar[S.sayfa]?.kod || '';
  ayna ||= new KodDuzenleyici($('#p-kod'), { metin: '', dil: 'js', salt: true, imlec: (satir) => { if (S.aynaSessiz) return; const s = S.derleme.sayfalar[S.sayfa], id = satirdakiBlok(s.kod, s.araliklar, satir); if (id && S.sekme === 'blok') blok.goster(id); } });
  S.aynaSessiz = true; ayna.guncelle(k); S.aynaSessiz = false;
}
function aynaParlat(id) {
  if (!ayna || !$('#p-kod').offsetParent) return;
  const s = S.derleme?.sayfalar[S.sayfa], a = id && s?.araliklar.get(id); if (!a) { ayna.parlat(null); return; }
  const satir = (i) => s.kod.slice(0, i).split('\n').length; ayna.parlat(satir(a[0]), satir(Math.max(a[0], a[1] - 1)));
}
const pozBlogu = (tur, ad) => { let n = 0; const alan = { vucut: 'P', el: 'P', yuz: 'I' }[tur], on = { vucut: 'poz_', el: 'el_', yuz: 'yuz_' }[tur]; const g = (b, fn) => { for (let x = b; x; x = x.next?.block) { if (x.type.startsWith(on) && x.fields?.[alan] === ad) fn(x); for (const i of Object.values(x.inputs || {})) g(i.block || i.shadow, fn); } }; return { say() { for (const s of S.proje.sayfalar) for (const b of s.bloklar.blocks.blocks) g(b, () => { n++; }); return n; }, degistir(yeni) { for (const s of S.proje.sayfalar) for (const b of s.bloklar.blocks.blocks) g(b, (x) => { x.fields[alan] = yeni; }); }, ilk() { let r = null; for (const s of S.proje.sayfalar) for (const b of s.bloklar.blocks.blocks) g(b, (x) => { r ||= { sayfa: s.dosya, blok: x.id }; }); return r; } }; };
const ogret = new Ogret($('#b-ogret'), {
  goz, kukla, proje: () => S.proje, degisti: () => degisti('ogret'), ac: gozAc, kullanan: (t, ad) => pozBlogu(t, ad).say(), adDegisti: (t, e, y) => { blokBekleyen.hemen(); pozBlogu(t, e).degistir(y); S.blokSayfasi = null; },
  blogaGit(t, ad) {
    const y = pozBlogu(t, ad).ilk(); if (y) { yereGit(y); return; }
    sekmeSec('blok'); blok.blokEkle(t === 'vucut' ? { type: 'poz_olunca', fields: { P: ad, T: 'olunca' } } : t === 'el' ? { type: 'el_isaret', fields: { T: 'herhangi', P: ad, O: 'olunca' } } : { type: 'yuz_ifade_olunca', fields: { I: ad }, inputs: { S: { shadow: { type: 'sayi', fields: { NUM: 50 } } } } });
  },
});

/* ------------------------------------------------------------------ değişiklik: kaydet, derle, denetle, önizle */
const kayitYaz = (m, tur = '') => { const k = $('#kayit'); k.textContent = m; k.dataset.tur = tur; };
/** Projenin şu anki hâlini geçmişe koyar. Geçmiş yazılamazsa çalışma aksamaz. */
const ANLIK_ARA = 180000;
const anlikSakla = (secenek, p = S.proje) => { S.anlikZaman = Date.now(); return gecmis.sakla(p, secenek).catch((h) => { console.warn('Geçmiş yazılamadı.', h); return null; }); };
const kaydet = gecikmeli(async () => {
  if (!S.proje) return;
  if (Date.now() - S.anlikZaman > ANLIK_ARA) anlikSakla();
  try { await depo.yaz(damgala(S.proje)); kayitYaz(depo.bellekte ? 'Kaydedilemiyor' : 'Kaydedildi', depo.bellekte ? 'uyari' : ''); if (depo.bellekte && !S.bellekUyarisi) { S.bellekUyarisi = true; bildir('Tarayıcı bu sayfada kayda izin vermiyor. Çıkmadan önce zip indir.', 'uyari', { sure: 9000 }); } }
  catch (h) { kayitYaz('Kaydedilemedi', 'uyari'); bildir(`Proje kaydedilemedi: ${h.message}`, 'hata'); }
}, 500);
function degisti(kaynak) { if (!S.proje) return; S.proje.degisim = Date.now(); kayitYaz('Kaydediliyor'); kaydet(); yenileSonra(); if (kaynak === 'tasarim' && blok) S.blokYenile = true; }
const yenileSonra = gecikmeli(() => yenile(), 140);
const yenidenCalistir = gecikmeli(() => { if (onizleme.calisiyor) onizleme.calistir(); }, 550);
const programMetni = (dosyalar) => [...dosyalar].filter(([ad, v]) => /\.(js|html)$/.test(ad) && !ikiliMi(v)).map(([, v]) => v).join('\n');
const imzala = (d) => [...d.dosyalar].map(([k, v]) => `${k}:${ikiliMi(v) ? v.length : v}`).join('\u0000');
function yenile() {
  if (!S.proje) return;
  S.derleme = derle(S.proje); S.sorunlar = [...S.derleme.sorunlar.map((s) => ({ ...s, tur: s.tur === 'hata' ? 'hata' : 'uyari', yer: s.id ? { sayfa: s.sayfa, blok: s.id } : { dosya: s.dosya, satir: s.satir } })), ...denetle(S.proje)];
  sorunlariYaz(); blokUyarilari(); aynaTazele(); kodSekmesi.tazele(); kartPaneli.program(programMetni(S.derleme.dosyalar), S.proje.kart?.tur);
  const i = imzala(S.derleme) + JSON.stringify(S.proje.pozlar).length; if (i !== S.imza) { S.imza = i; if (S.otomatik) yenidenCalistir(); }
}
function sorunlariYaz() {
  const kap = $('#p-sorun'), l = S.sorunlar; rozet('sorun', l.filter((s) => s.tur !== 'bilgi').length, l.some((s) => s.tur === 'hata') ? 'hata' : 'uyari');
  kap.replaceChildren(l.length ? el('ol.sorun-liste', {}, l.map((s) => el(`li.sorun-${s.tur}`, {}, el('button', { type: 'button', onclick: () => yereGit(s.yer) }, simge(s.tur === 'bilgi' ? 'bilgi' : 'uyari', 18), el('span', { text: s.mesaj }))))) : el('p.bos', { text: kodMu() ? 'Kod projelerinde yalnızca çalışma hataları denetlenir; onları Konsol gösterir.' : 'Sorun yok. Sayfa yayınlanmaya hazır görünüyor.' }));
}
/** Uyarının ya da hatanın gösterdiği yere götürür: blok, bileşen, dosya satırı ya da öğretilen poz. */
function yereGit(y) {
  if (!y) return;
  if (y.sayfa) { const i = S.proje.sayfalar.findIndex((s) => s.dosya === y.sayfa); if (i >= 0 && i !== S.sayfa) sayfaSec(i); }
  if (y.blok) { sekmeSec('blok'); blok.goster(y.blok); } else if (y.bilesen) { sekmeSec('tasarim'); tasarimci.sec(y.bilesen); tasarimci.oge(y.bilesen)?.scrollIntoView({ block: 'center' }); } else if (y.dosya) { sekmeSec('kod'); kodSekmesi.ac(y.dosya, y.satir); } else if (y.ogret) { sekmeSec('ogret'); ogret.turSec(y.ogret); } else sekmeSec('tasarim');
}

/* ------------------------------------------------------------------ yerleşim: sekmeler, sağ sütun, paneller */
const SAG_ILK = { tasarim: false, blok: true, kod: true, ogret: false };
const dar = matchMedia('(max-width: 900px)'); // dar ekranda sütun çalışma alanının üstünü örter, o yüzden istenince açılır
const sagAcikMi = () => (dar.matches ? innerWidth <= 560 : tercih.oku(`sag-${S.sekme}`, SAG_ILK[S.sekme]));
function sagAc(acik, hatirla = true) { if (hatirla && !dar.matches) tercih.yaz(`sag-${S.sekme}`, acik); $('#studyo').classList.toggle('sagsiz', !acik); sagDugmesi.setAttribute('aria-pressed', acik); requestAnimationFrame(() => { cihazBoyu(); aynaTazele(); if (acik && S.proje && !onizleme.calisiyor && !S.elleDurdu) calistir(); }); }
function sekmeSec(ad) {
  if (kodMu() && ad !== 'kod') ad = 'kod';
  blokBekleyen.hemen(); if (S.sekme === 'ogret' && ad !== 'ogret') ogret.kapat();
  S.sekme = ad; for (const b of $$('#sekmeler [data-sekme]')) { const s = b.dataset.sekme === ad; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; }
  for (const k of ['tasarim', 'blok', 'kod', 'ogret']) $(`#b-${k}`).hidden = k !== ad;
  $('[data-panel="kod"]').hidden = kodMu() || ad === 'kod'; if (ad === 'kod' && S.panel === 'kod') dokSec('konsol');
  sagAc(sagAcikMi(), false);
  if (ad === 'blok') blokHazirla(); else if (ad === 'tasarim') { if (S.tasarimSayfasi !== S.sayfa) { S.tasarimSayfasi = S.sayfa; tasarimci.ac(); } else { tasarimci.boyutla(); tasarimci.panelCiz(); } } else if (ad === 'kod') kodSekmesi.goster(); else ogret.ac();
}
const PANELLER = [['kamera', 'Kamera'], ['kart', 'Kart'], ['konsol', 'Konsol'], ['kod', 'Kod'], ['sorun', 'Sorunlar']];
$('#dok-sekmeler').append(...PANELLER.map(([k, ad]) => el('button', { type: 'button', role: 'tab', 'data-panel': k, onclick: () => dokSec(k) }, ad, el('i.rozet', { hidden: true }))));
function dokSec(ad) { S.panel = ad; tercih.yaz('panel', ad); for (const [k] of PANELLER) { $(`#p-${k}`).hidden = k !== ad; $(`[data-panel="${k}"]`).setAttribute('aria-selected', k === ad); } if (ad === 'kod') { aynaTazele(); } }
/** Panel sekmesindeki işaret: null yok, '' yeşil nokta, sayı: adet */
function rozet(ad, v, tur = 'iyi') { const r = $(`[data-panel="${ad}"] .rozet`); if (!r) return; r.hidden = v === null || v === 0; r.textContent = v || ''; r.className = `rozet rozet-${v === '' ? 'iyi' : tur}`; }

const dokIlk = Math.max(250, Math.min(330, Math.round((innerHeight - 102) * 0.47))); // alçak ekranda önizlemeye yer kalsın
for (const [id, ozellik, ilk, en, cok, yon] of [['ayirac-sag', '--sag-en', 400, 300, 760, 'x'], ['ayirac-dok', '--dok-boy', dokIlk, 120, 620, 'y']]) {
  const a = $(`#${id}`), kok = $('#studyo'); let v = tercih.oku(ozellik, ilk); const uygula = (y, sakla = true) => { v = Math.max(en, Math.min(cok, Math.round(y))); kok.style.setProperty(ozellik, `${v}px`); a.setAttribute('aria-valuenow', v); if (sakla) tercih.yaz(ozellik, v); cihazBoyu(); };
  a.setAttribute('aria-valuemin', en); a.setAttribute('aria-valuemax', cok); queueMicrotask(() => uygula(v, false));
  a.addEventListener('pointerdown', (o) => { const b = yon === 'x' ? o.clientX : o.clientY, v0 = v; a.setPointerCapture(o.pointerId); document.body.classList.add('surukleniyor'); const git = (e) => uygula(v0 - ((yon === 'x' ? e.clientX : e.clientY) - b)), son = () => { a.removeEventListener('pointermove', git); a.removeEventListener('pointerup', son); a.removeEventListener('pointercancel', son); document.body.classList.remove('surukleniyor'); }; a.addEventListener('pointermove', git); a.addEventListener('pointerup', son); a.addEventListener('pointercancel', son); });
  a.addEventListener('dblclick', () => uygula(ilk)); a.addEventListener('keydown', (o) => { const d = { ArrowLeft: 16, ArrowUp: 16, ArrowRight: -16, ArrowDown: -16 }[o.key]; if (d) { o.preventDefault(); uygula(v + d); } });
}

/* önizlemenin ekran genişliği */
const CIHAZ = { telefon: ['Sütuna sığdır', 0], tablet: ['Tablet (820 piksel)', 820], bilgisayar: ['Bilgisayar (1280 piksel)', 1280] };
S.cihaz = tercih.oku('cihaz', 'tablet');
$('#o-cihazlar').append(...Object.entries(CIHAZ).map(([k, [ad]]) => el('button.ikon', { type: 'button', 'data-cihaz': k, title: ad, 'aria-label': ad, onclick: () => { S.cihaz = k; tercih.yaz('cihaz', k); cihazBoyu(); } }, simge(k, 17))));
function cihazBoyu() {
  const kap = $('#o-kap'), k = $('#o-kagit'), w = kap.clientWidth, h = kap.clientHeight; if (!w) return;
  const g = $('#onizleme').classList.contains('buyuk') && S.cihaz === 'telefon' ? 0 : CIHAZ[S.cihaz][1], o = g ? Math.min(1, w / g) : 1;
  Object.assign(k.style, { width: g ? `${g}px` : '100%', height: `${h / o}px`, transform: o === 1 ? '' : `scale(${o})`, marginLeft: g && g * o < w ? `${(w - g * o) / 2}px` : '' });
  for (const b of $$('#o-cihazlar button')) b.setAttribute('aria-pressed', b.dataset.cihaz === S.cihaz);
}
new ResizeObserver(cihazBoyu).observe($('#o-kap'));
function buyut(v = !$('#onizleme').classList.contains('buyuk')) { $('#onizleme').classList.toggle('buyuk', v); const b = $('#o-buyut'); b.replaceChildren(simge(v ? 'kapat' : 'buyut', 17)); b.title = v ? 'Küçült (Esc)' : 'Büyüt'; b.setAttribute('aria-label', b.title); cihazBoyu(); }
$('#o-buyut').onclick = () => buyut();

/* ------------------------------------------------------------------ üst çubuk */
const sagDugmesi = el('button.ikon.ust-ikon', { type: 'button', id: 'sag-dugme', 'aria-label': 'Önizleme sütunu', title: 'Önizleme sütununu göster ya da gizle', onclick: () => sagAc($('#studyo').classList.contains('sagsiz')) }, simge('sutun'));
$('#zip').before(sagDugmesi); $('#zip').prepend(simge('indir', 17)); $('#diger').append(simge('menu')); $('#b-geri').append(simge('geri')); $('#b-ileri').append(simge('geri')); buyut(false);
for (const id of ['proje-adi', 'sayfa-sec']) $(`#${id}`).append(simge('ok', 14));
function calistirDugmesi(calisiyor) { const b = $('#calistir'); b.classList.toggle('calisiyor', calisiyor); b.replaceChildren(simge(calisiyor ? 'durdur' : 'calistir', 17), el('span', { text: calisiyor ? 'Durdur' : 'Çalıştır' }), el('kbd', { text: calisiyor ? 'Shift+F5' : 'F5' })); b.title = calisiyor ? 'Durdur (Shift+F5). F5 baştan başlatır.' : 'Çalıştır (F5)'; }
const calistir = () => { S.elleDurdu = false; if (S.proje.dis) { delete S.proje.dis; kaydet(); } blokBekleyen.hemen(); yenileSonra.hemen(); yenidenCalistir.iptal(); sagAc(true, false); onizleme.calistir(kodMu() ? null : sayfa().dosya); };
const durdur = () => { S.elleDurdu = true; onizleme.durdur(); };
$('#calistir').onclick = () => (onizleme.calisiyor ? durdur() : calistir());
for (const b of $$('#sekmeler [data-sekme]')) b.onclick = () => sekmeSec(b.dataset.sekme);
$('#sekmeler').addEventListener('keydown', (o) => { const l = $$('#sekmeler [data-sekme]:not([hidden])'), i = l.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[o.key]; if (d && i >= 0) { const y = l[(i + d + l.length) % l.length]; y.click(); y.focus(); } });
$('#marka').onclick = () => karsilamayaDon();
$('#b-geri').onclick = () => blok.geri(); $('#b-ileri').onclick = () => blok.ileri();
$('#takim').checked = !tercih.oku('temel', false); $('#takim').onchange = (o) => { tercih.yaz('temel', !o.target.checked); blok.takim(!o.target.checked); };

addEventListener('keydown', (o) => {
  if (!S.proje || $('#studyo').hidden || $('dialog[open]')) return;
  if (o.key === 'F5') { o.preventDefault(); if (o.shiftKey) durdur(); else calistir(); } else if (o.key === 'Escape' && $('#onizleme').classList.contains('buyuk')) buyut(false);
  else if ((o.ctrlKey || o.metaKey) && o.key.toLowerCase() === 's') { o.preventDefault(); blokBekleyen.hemen(); kaydet.hemen(); bildir('Proje kaydedildi. Her değişiklik kendiliğinden kaydedilir.'); }
  else if ((o.ctrlKey || o.metaKey) && o.key.toLowerCase() === 'f' && S.sekme === 'blok') { o.preventDefault(); araHedefAl(); araKutusu.focus(); araKutusu.select(); }
});
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && S.proje) { blokBekleyen.hemen(); kaydet.hemen(); } }); addEventListener('pagehide', () => { if (S.proje) kaldigiYer.yaz(); acikProje.yaz(); goz.kapat(); kart.kes(); });

/* ---- sayfa menüsü */
function sayfaSec(i) { blokBekleyen.hemen(); S.sayfa = Math.max(0, Math.min(i, S.proje.sayfalar.length - 1)); S.blokSayfasi = null; S.tasarimSayfasi = null; ustYaz(); yenile(); sekmeSec(S.sekme); if (onizleme.calisiyor) onizleme.calistir(sayfa().dosya); }
const sayfaAdDenetle = (v, eski = '') => { const d = sayfaDosyasi(v); return !v ? 'Bir ad yaz.' : d !== eski && S.proje.sayfalar.some((s) => s.dosya === d) ? `"${d}" adında bir sayfa var.` : null; };
const sayfaDosyasi = (v) => `${dosyaAdi(v.replace(/\.html$/i, ''), 'sayfa')}.html`;
$('#sayfa-sec').onclick = (o) => menuAc(o.currentTarget, [...S.proje.sayfalar.map((s, i) => ({ ad: s.dosya, sag: s.baslik !== s.dosya ? s.baslik : '', simge: i === S.sayfa ? 'tamam' : 'dosya', is: () => sayfaSec(i) })), '-',
  { ad: 'Yeni sayfa', simge: 'arti', is: async () => { const v = await sor('Yeni sayfa', { etiket: 'Sayfanın adı', ilk: S.proje.sayfalar.some((s) => s.dosya === 'hakkimda.html') ? '' : 'Hakkımda', evet: 'Ekle', denetle: sayfaAdDenetle }); if (v) { S.proje.sayfalar.push(sayfaYap(sayfaDosyasi(v), v.replace(/\.html$/i, ''))); degisti('sayfa'); sayfaSec(S.proje.sayfalar.length - 1); sekmeSec('tasarim'); } } },
  { ad: 'Sayfanın adını değiştir', simge: 'kalem', pasif: S.sayfa === 0, ipucu: S.sayfa === 0 ? 'index.html sitenin giriş sayfasıdır, adı değişmez.' : '', is: async () => { const s = sayfa(), v = await sor('Sayfanın yeni adı', { ilk: s.baslik, denetle: (x) => sayfaAdDenetle(x, s.dosya) }); if (!v) return; const e = s.dosya, y = sayfaDosyasi(v); blokBekleyen.hemen(); s.dosya = y; s.baslik = v; for (const t of S.proje.sayfalar) { for (const [d] of gez(t.tasarim)) if (d.oz?.adres === e) d.oz.adres = y; const g = (b) => { for (let x = b; x; x = x.next?.block) { if (x.type === 'sayfa_git' && x.fields?.S === e) x.fields.S = y; for (const i of Object.values(x.inputs || {})) g(i.block); } }; for (const b of t.bloklar.blocks.blocks) g(b); } degisti('sayfa'); sayfaSec(S.sayfa); } },
  { ad: 'Sayfayı sil', simge: 'sil', pasif: S.sayfa === 0, is: async () => { if (await onayla('Sayfayı sil', `"${sayfa().dosya}" bloklarıyla birlikte silinsin mi? Geri istersen projenin geçmişinden dönebilirsin.`, 'Sil', { tehlikeli: true })) { blokBekleyen.hemen(); await anlikSakla(); S.blokSayfasi = null; S.proje.sayfalar.splice(S.sayfa, 1); degisti('sayfa'); sayfaSec(S.sayfa - 1); } } }]);

/* ---- proje menüsü ve öteki işlemler */
const adDenetle = (v) => (!v ? 'Bir ad yaz.' : v.length > 60 ? 'Ad en çok 60 harf olsun.' : null);
$('#proje-adi').onclick = (o) => menuAc(o.currentTarget, [
  { ad: 'Adını değiştir', simge: 'kalem', is: async () => { const v = await sor('Projenin adı', { ilk: S.proje.ad, denetle: adDenetle }); if (v) { S.proje.ad = v; degisti('ad'); ustYaz(); } } }, { ad: 'Çoğalt', simge: 'kopya', is: () => projeAc(kopyala(S.proje)) }, { ad: 'Geçmiş', simge: 'saat', is: gecmisAc }, '-',
  { ad: 'Yeni proje', simge: 'arti', is: yeniProje }, { ad: 'Zip’ten aç', simge: 'yukle', is: ziptenAc }, { ad: 'Projelerim', simge: 'geri', is: karsilamayaDon }]);
$('#zip').onclick = () => zipIndir(S.proje);
$('#diger').onclick = (o) => menuAc(o.currentTarget, [
  { ad: 'Önizlemeyi kendiliğinden yenile', simge: S.otomatik ? 'tamam' : '', is: () => { S.otomatik = !S.otomatik; tercih.yaz('otomatik', S.otomatik); } }, '-',
  { ad: 'Tek dosyalık site indir', simge: 'dosya', ipucu: 'Resimler ve kod tek bir .html dosyasına girer. Kameralı sitelerde olmaz.', is: async () => { try { const r = await tekHtml(S.proje, kitaplikAl); await indir(r.ad, r.html, 'text/html'); if (r.digerSayfalar) bildir('Tek dosyaya yalnızca ilk sayfa girdi. Bütün sayfalar için zip indir.', 'uyari'); } catch (h) { bildir(h.message, 'hata'); } } }, !kodMu() && { ad: 'Koda geç', simge: 'kalem', is: kodaGec }, { ad: 'Kart yazılımını yükle', simge: 'kart', is: () => kartPaneli.kurulum() }, '-',
  { ad: 'Kısayollar', simge: 'klavye', is: kisayollar }, { ad: 'Kılavuz', simge: 'dosya', is: kilavuz }, { ad: 'Yenilikler', simge: 'bilgi', sag: `Sürüm ${SURUM}`, is: yenilikler }]);
const yenilikler = () => pencere('Yenilikler', () => el('div.yenilikler', { tabindex: 0 }, yenilikListesi(surumleriOku(DEGISIKLIKLER))), { genis: true });
$('#k-surum').textContent = `Sürüm ${SURUM}`; $('#k-surum').onclick = yenilikler; $('#u-surum').textContent = SURUM;
/** Eski bir hâle dönmek geri alınabilir: dönmeden önceki hâl de geçmişe girer. */
function gecmisAc() {
  blokBekleyen.hemen(); const { sekme } = S, dosya = kodMu() ? 'index.html' : sayfa().dosya, ac = (p) => projeAc(p, { sekme, sayfa: Math.max(0, p.sayfalar.findIndex((s) => s.dosya === dosya)) });
  gecmisPenceresi({ proje: S.proje, sayfa: dosya, kok: KOK,
    async don(p, an) { const onceki = structuredClone(S.proje); await anlikSakla(); ac(p); bildir(`Proje ${an.ad ? `“${an.ad}”` : anAdi(an)} hâline döndü.`, 'tamam', { sure: 12000, eylem: { ad: 'Vazgeç', is: () => ac(onceki) } }); },
    kopyaAc: (p, an) => projeAc({ ...kopyala(p), ad: `${p.ad} (${an.ad || anAdi(an)})`.slice(0, 60) }, { sekme }) });
}
/** Kılavuz stüdyonun içinde açılır; öğrenci projesinden ayrılmaz. */
const kilavuz = () => pencere('Kılavuz', () => el('iframe.kilavuz', { src: 'kilavuz.html', title: 'Kılavuz' }), { genis: true, sinif: 'kilavuz-pencere' });
$('#k-kilavuz').onclick = (o) => { if (!o.ctrlKey && !o.metaKey) { o.preventDefault(); kilavuz(); } };
function kisayollar() { const l = [['F5', 'Çalıştır, çalışıyorsa baştan başlat'], ['Shift+F5', 'Durdur'], ['Ctrl+S', 'Hemen kaydet'], ['Ctrl+Z, Ctrl+Y', 'Geri al, yinele'], ['Ctrl+C, Ctrl+V, Ctrl+D', 'Kopyala, yapıştır, çoğalt'], ['Ok tuşları', 'Sahnede taşı; öteki kaplarda sırasını değiştir'], ['Shift+ok, Ctrl+ok', 'Sahnede boyutlandır, büyük adımla taşı'], ['Çift tık', 'Yazıyı yerinde düzelt ya da olay bloğunu aç'], ['Esc', 'Tasarımda bir üst kabı seç'], ['Ctrl+Enter', 'Kod penceresinde Tamam'], ['Ctrl+F', 'Blok ara; Kod sekmesinde kodda ara']]; pencere('Kısayollar', () => el('dl.kisayollar', {}, l.flatMap(([k, a]) => [el('dt', {}, k.split(', ').map((x, i) => [i ? ' ' : '', el('kbd', { text: x })])), el('dd', { text: a })]))); }

async function kitaplikAl(yol) { let y; try { y = await fetch(KOK + yol); if (!y.ok) throw new Error(y.status); } catch { throw new Error(DOSYADAN ? 'Stüdyo çift tıklamayla açıldığı için dosyaları okuyamıyor. BASLAT.bat ile aç.' : `"${yol}" okunamadı. Stüdyo klasörü eksik olabilir.`); } return new Uint8Array(await y.arrayBuffer()); }
async function zipIndir(p) {
  if (p === S.proje) { blokBekleyen.hemen(); kaydet.hemen(); }
  const b = $('#zip'); b.disabled = true; const n = bildir('Zip hazırlanıyor…', 'bilgi', { sure: 60000 });
  try { const z = await zipYap(p, kitaplikAl, { 'BASLAT.bat': BASLAT, 'afi/sunucu.ps1': SUNUCU }); n.remove(); await indir(z.ad, z.veri, 'application/zip'); bildir(`${z.ad} hazır (${(z.veri.length / 1048576).toFixed(1).replace('.', ',')} MB).`, 'tamam'); }
  catch (h) { n.remove(); if (h?.code !== 'declined') bildir(h.message || 'Zip indirilemedi.', 'hata'); } finally { b.disabled = false; }
}
async function ziptenAc() {
  const f = await dosyaIste('.zip,.afiweb,application/zip'); if (!f) return;
  try { projeAc({ ...zipAc(new Uint8Array(await f.arrayBuffer()), f.name), dis: true }); bildir('Proje açıldı. Çalıştırmak için F5.', 'tamam'); } catch (h) { bildir(h.message, 'hata'); }
}
/** Kayıtlı projeyi açılmaya hazır verir: eski sürümlerde eksik kalan alanlar tamamlanır. */
const projeOku = async (k) => { const p = await depo.oku(k); return p ? projeDuzelt(p) : null; };
const kopyala = (p) => ({ ...structuredClone(p), ...(({ kimlik, olusturma }) => ({ kimlik, olusturma }))(projeYap('x')), ad: `${p.ad} (kopya)`.slice(0, 60) });
async function kodaGec() { if (!await onayla('Koda geç', 'Projenin bir kod kopyası açılır. Kopyada HTML, CSS ve JavaScript dosyalarını doğrudan yazarsın; bloklar ve tasarım yüzeyi orada olmaz. Blok projen olduğu gibi kalır.', 'Kod kopyasını aç')) return; blokBekleyen.hemen(); await kaydet.hemen(); projeAc(kodaCevir(S.proje)); }
async function yeniProje() { const ad = await sor('Yeni proje', { ilk: 'İlk projem', etiket: 'Projenin adı', evet: 'Oluştur', denetle: adDenetle }); if (ad) projeAc(projeYap(ad), { sekme: 'tasarim' }); }

function ustYaz() { $('#proje-adi span').textContent = S.proje.ad; const c = $('#sayfa-sec'); c.hidden = kodMu(); if (!kodMu()) c.querySelector('span').textContent = sayfa().dosya; document.title = `${S.proje.ad} – AFİ Web Stüdyo`; }

/* ------------------------------------------------------------------ proje aç, kapat */
/* Aynı proje iki sekmede açıksa son kaydeden ötekinin üstüne yazar; ikinci sekme uyarılır. */
const kanal = 'BroadcastChannel' in window ? new BroadcastChannel('afi-web-studyo') : null;
if (kanal) kanal.onmessage = ({ data: d }) => { if (!S.proje || d.kimlik !== S.proje.kimlik) return; if (d.tur === 'acildi') kanal.postMessage({ tur: 'zaten', kimlik: d.kimlik }); else if (d.tur === 'zaten') bildir('Bu proje başka bir sekmede de açık. Yalnızca birinde düzenle; biri ötekinin üstüne yazar.', 'uyari', { sure: 9000 }); };

/** Projeler listesinden açılan proje, bırakıldığı sekmede ve sayfada açılır. */
const kaldigiYer = {
  yaz() { const { [S.proje.kimlik]: _, ...m } = tercih.oku('son', {}); void _; m[S.proje.kimlik] = [S.sekme, S.sayfa]; tercih.yaz('son', Object.fromEntries(Object.entries(m).slice(-60))); },
  oku(kimlik) { const [sekme, sayfa] = tercih.oku('son', {})[kimlik] || []; return { sekme, sayfa }; },
};
/** @param secenek.durgun kendiliğinden çalışmasın. Dışarıdan gelen projede (p.dis) kod, kullanıcı ilk kez Çalıştır diyene kadar hiç çalışmaz. */
function projeAc(p, { sekme = null, sayfa: hangi = 0, diz = false, durgun = false } = {}) {
  if (S.proje) { kaldigiYer.yaz(); blokBekleyen.hemen(); kaydet.hemen(); onizleme.durdur(); }
  karsilama.gizle(); $('#studyo').hidden = false; buyut(false);
  Object.assign(S, { proje: p, sayfa: p.sayfalar[hangi] ? hangi : 0, elleDurdu: durgun || !!p.dis, blokSayfasi: null, tasarimSayfasi: null, imza: '', derleme: null, diz }); for (const { a } of adresler.values()) URL.revokeObjectURL(a); adresler.clear(); kodSekmesi.sifirla(); kukla.sifirla();
  const k = kodMu(); for (const b of $$('#sekmeler [data-sekme]')) b.hidden = k && b.dataset.sekme !== 'kod'; $('[data-panel="kod"]').hidden = k;
  kartPaneli.turGoster(p.kart?.tur); ustYaz(); S.derleme = derle(p); dokSec(sekme === 'ogret' || S.derleme.gerek.kamera ? 'kamera' : S.derleme.gerek.kart ? 'kart' : k ? 'konsol' : tercih.oku('panel', 'kamera')); yenile();
  kanal?.postMessage({ tur: 'acildi', kimlik: p.kimlik });
  anlikSakla(); S.sekme = ''; sekmeSec(sekme || (k ? 'kod' : 'blok')); degisti('ac'); if (!onizleme.calisiyor) { calistirDugmesi(false); $('#o-bos').hidden = false; }
}
async function karsilamayaDon() { if (S.proje) { kaldigiYer.yaz(); blokBekleyen.hemen(); kaydet.hemen(); onizleme.durdur(); await kart.kes(); ogret.kapat(); await depo.yaz(damgala(S.proje)); await anlikSakla(); } S.proje = null; $('#studyo').hidden = true; document.title = 'AFİ Web Stüdyo'; await karsilama.goster(); }

const karsilama = new Karsilama($('#karsilama'), {
  kok: KOK, adDegistir: async (p) => { const v = await sor('Projenin adı', { ilk: p.ad, denetle: adDenetle }); if (v) { await depo.yaz({ ...p, ad: v }); karsilama.listele(); } },
  yeni: yeniProje, zipAc: ziptenAc, projeler: () => depo.liste(), ac: async (k) => { try { const p = await projeOku(k); if (p) projeAc(p, kaldigiYer.oku(k)); } catch (h) { bildir(h.message, 'hata'); } }, indir: async (k) => zipIndir(await projeOku(k)), kopyala: async (k) => { await depo.yaz(kopyala(await projeOku(k))); karsilama.listele(); },
  sil: async (p) => { if (await onayla('Projeyi sil', `"${p.ad}" bu bilgisayardan silinsin mi? Zip'ini indirmediysen geri getiremezsin.`, 'Sil', { tehlikeli: true })) { await depo.sil(p.kimlik); gecmis.sil(p.kimlik).catch(() => {}); karsilama.listele(); } },
  sablon: (id) => { const s = SABLONLAR.find((x) => x.id === id); projeAc(sablondan(id), { sekme: s ? s.sekme || 'blok' : 'tasarim', diz: true }); },
});

/* ------------------------------------------------------------------ açılış */
/* Sayfa yenilenirse proje kaldığı yerden açılır. Claude sayfasındaki ilk kamera izni de sayfayı yeniler. */
const acikProje = {
  yaz() { try { if (S.proje) sessionStorage.setItem('afi-web:acik', JSON.stringify({ kimlik: S.proje.kimlik, sekme: S.sekme, sayfa: S.sayfa, durgun: !!S.elleDurdu, kamera: kameraPaneli.kaynak === 'kamera' })); else sessionStorage.removeItem('afi-web:acik'); } catch { /* gizli sekme */ } },
  async ac() {
    let a = null; try { a = JSON.parse(sessionStorage.getItem('afi-web:acik')); sessionStorage.removeItem('afi-web:acik'); } catch { /* gizli sekme */ }
    const p = a?.kimlik && await projeOku(a.kimlik).catch(() => null); if (!p || S.proje) return false;
    projeAc(p, { sekme: a.sekme, sayfa: a.sayfa, durgun: a.durgun }); if (a.kamera) kameraPaneli.kaynakSec('kamera', true); return true;
  },
};
if (KURULU) {
  KAMERA_ILETILERI.NotAllowedError[1] = 'Kameraya izin verilmedi. Stüdyoyu kapatıp yeniden aç; sorulunca izin ver.'; // program penceresinde adres çubuğu yok
  $('#k-dip').textContent = 'Projeler bu bilgisayarda, programın içinde durur. Yedeklemek ya da başka bilgisayara taşımak için zip indir.';
  // Bu bağlantı açık kaldıkça program çalışır; pencere kapanınca kopar ve program da kapanır (kurulum/baslatici.c)
  const canli = new EventSource('/_afi/acik'); let bekleyen = 0;
  canli.onopen = () => { clearTimeout(bekleyen); bekleyen = 0; };
  canli.onerror = () => { bekleyen ||= setTimeout(() => bildir('Programın arka plandaki bölümü durdu. Projen kayıtlı; pencereyi kapatıp stüdyoyu yeniden aç.', 'hata', { sure: 300000 }), 12000); };
}
if (DOSYADAN) { const n = $('#k-dip'); n.textContent = 'Stüdyoyu çift tıklamayla açtın: kamera ve zip indirme çalışmaz. Klasördeki BASLAT.bat ile aç.'; n.classList.add('uyari'); }
/* Stüdyo bir Claude sayfası olarak açıldığında dosya indirme izni oradan alınır. */
if (window.claude?.use) {
  const izin = window.claude.use('downloads').catch(() => null);
  indirmeYolu(async (filename, data) => {
    const d = await izin; if (!d) throw new Error('Bu sayfadan dosya indirilemiyor. Dosya indirmek için stüdyoyu zip’ten çalıştır.');
    if (/\.ino$/.test(filename)) { data = new Blob([zipSync({ [`afi_kart/${filename}`]: new Uint8Array(await data.arrayBuffer()) })]); filename = 'afi_kart.zip'; } // oranın izin verdiği türler arasında .ino yok
    try { await d.save({ filename, data }); } catch (h) { throw Object.assign(new Error(h.code === 'rate_limited' ? 'Açık bir indirme penceresi var. Onu bitirip yeniden dene.' : 'Dosya bu sayfadan indirilemedi.'), { code: h.code }); }
  });
}
document.head.append(el('style', { text: Object.keys(YAZITIPLERI).map((k) => yaziTipiKurallari(k, `${KOK}yazitipleri/`)).join('\n') })); // özellikler panelinde yazı tipleri kendi görünümüyle listelenir
tasarimci.boyutla(); acikProje.ac().then((acildi) => { if (!acildi) karsilama.goster(); });
/* Güncellemeden sonraki ilk açılışta bir kez haber verilir; stüdyoyu ilk kez açana verilmez. */
depo.adet().then((n) => { const eski = tercih.oku('surum', n ? '0.1' : SURUM); tercih.yaz('surum', SURUM); if (eski !== SURUM) bildir(`Stüdyo ${SURUM} sürümüne güncellendi.`, 'tamam', { sure: 12000, eylem: { ad: 'Yenilikleri gör', is: yenilikler } }); });
window.AFI_STUDYO = { S, blok: () => blok, tasarimci, onizleme, goz, kart, kukla, kartPaneli, kameraPaneli, ogret, projeAc, sekmeSec, sablondan }; // testler ve meraklılar için
