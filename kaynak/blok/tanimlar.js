// Bütün bloklar: solda öğrencinin gördüğü cümle, altında ürettiği JavaScript.
//
// Cümledeki {AD:tür:ilk değer} parçaları bloğun yuvalarıdır:
//   sayi, metin, renk, mantik, liste, herhangi   başka blok takılabilen yuva
//   secim, degisken, bilesen, pin, poz, kod ...  bloğun üstünde seçilen ya da yazılan alan
//   govde                                        içine blok dizilen boşluk
import { O, yazi, duzelt, Atla } from './uretici.js';
import { POZLAR, ISARETLER, IFADELER } from '../calisma/poz.js';
import { NESNELER } from '../calisma/noktalar.js';
import { NOTALAR } from '../calisma/kart.js';
import { EFEKTLER } from '../calisma/ses.js';

/* Renkler işin akışını anlatır: algı -> karar -> eylem. */
export const RENKLER = {
  olay: '#B45309', kontrol: '#6D3FC4', deger: '#5B4B9A', degisken: '#8B3A8F',
  sayfa: '#0F766E', medya: '#15803D', algi: '#3048F0', kart: '#0E6C86', veri: '#52606D', kod: '#1B1A3D',
};

const cift = (o) => Object.entries(o).map(([k, v]) => [v, k]);
const NOKTA = [['burun', 'burun'], ['bas', 'başın ortası'], ['sagGoz', 'sağ göz'], ['solGoz', 'sol göz'], ['sagOmuz', 'sağ omuz'], ['solOmuz', 'sol omuz'], ['sagDirsek', 'sağ dirsek'], ['solDirsek', 'sol dirsek'], ['sagBilek', 'sağ bilek'], ['solBilek', 'sol bilek'], ['govde', 'gövdenin ortası'], ['sagKalca', 'sağ kalça'], ['solKalca', 'sol kalça'], ['sagDiz', 'sağ diz'], ['solDiz', 'sol diz'], ['sagAyakBilegi', 'sağ ayak bileği'], ['solAyakBilegi', 'sol ayak bileği']].map(([a, b]) => [b, a]);

export const SECIMLER = {
  olay: [['tıklanınca', 'click'], ['çift tıklanınca', 'dblclick'], ['değiştikçe', 'input'], ['değişince', 'change'], ['basılınca', 'pointerdown'], ['bırakılınca', 'pointerup'], ['üstüne gelinince', 'pointerenter'], ['üstünden çıkılınca', 'pointerleave']],
  tus: [['boşluk', ' '], ['yukarı ok', 'ArrowUp'], ['aşağı ok', 'ArrowDown'], ['sol ok', 'ArrowLeft'], ['sağ ok', 'ArrowRight'], ['Enter', 'Enter'], ...'abcçdefgğhıijklmnoöprsştuüvyz0123456789'.split('').map((h) => [h.toLocaleUpperCase('tr'), h])],
  iken: [['olduğu sürece', 'iken'], ['olana kadar', 'dek']],
  cik: [['döngüden çık', 'break'], ['sonraki tura geç', 'continue']],
  karsi: [['=', '=='], ['≠', '!='], ['<', '<'], ['>', '>'], ['≤', '<='], ['≥', '>=']],
  vevea: [['ve', '&&'], ['veya', '||']],
  dy: [['doğru', 'true'], ['yanlış', 'false']],
  islem: [['+', '+'], ['−', '-'], ['×', '*'], ['÷', '/'], ['üssü', '**'], ['bölümünden kalan', '%']],
  yuvarla: [['en yakın tam sayıya', 'round'], ['aşağı', 'floor'], ['yukarı', 'ceil'], ['bir basamağa', '10'], ['iki basamağa', '100']],
  matematik: [['karekökü', 'sqrt'], ['mutlak değeri', 'abs'], ['sinüsü (derece)', 'sin'], ['kosinüsü (derece)', 'cos']],
  enbuyuk: [['büyüğü', 'max'], ['küçüğü', 'min']],
  harf: [['BÜYÜK', 'Upper'], ['küçük', 'Lower']],
  gorunur: [['göster', 'goster'], ['gizle', 'gizle'], ['göster ya da gizle', 'degistir']],
  stil: [['zemin rengini', 'backgroundColor'], ['yazı rengini', 'color'], ['kenar rengini', 'borderColor']],
  olcu: [['saydamlığını (%)', 'saydam'], ['büyüklüğünü (%)', 'scale'], ['dönüşünü (derece)', 'rotate'], ['yazı boyutunu (px)', 'fontSize'], ['genişliğini (%)', 'width']],
  hareket: [['salla', 'salla'], ['zıplat', 'zipla'], ['büyüt', 'buyut'], ['döndür', 'dondur'], ['belirt', 'belir'], ['parlat', 'parla']],
  acik: [['kullanılabilir', 'false'], ['kapalı', 'true']],
  oynat: [['oynat', 'play'], ['duraklat', 'pause']],
  eksen: [['x', 'x'], ['y', 'y']],
  efekt: cift(EFEKTLER),
  nota: Object.keys(NOTALAR).map((n) => [n, n]),
  ackapat: [['aç', 'ac'], ['kapat', 'kapat']],
  ackapatters: [['aç', 'ac'], ['kapat', 'kapat'], ['tersine çevir', 'ters']],
  gorkay: [['görününce', 'gorununce'], ['kaybolunca', 'kaybolunca']],
  bagkop: [['bağlanınca', 'baglaninca'], ['kopunca', 'kopunca']],
  verbit: [['yapılınca', 'olunca'], ['bitince', 'bitince']],
  nokta: NOKTA,
  simgeYeri: [['başın üstü', 'basUstu'], ['baş', 'bas'], ['gözler', 'gozler'], ['burun', 'burun'], ['ağız', 'agiz'], ['sağ el', 'sagEl'], ['sol el', 'solEl'], ['sağ omuz', 'sagOmuz'], ['sol omuz', 'solOmuz'], ['gövde', 'govde']],
  eklem: [['sağ dirsek', 'sagDirsek'], ['sol dirsek', 'solDirsek'], ['sağ omuz', 'sagOmuz'], ['sol omuz', 'solOmuz'], ['sağ diz', 'sagDiz'], ['sol diz', 'solDiz'], ['sağ kalça', 'sagKalca'], ['sol kalça', 'solKalca']],
  taraf: [['herhangi bir', 'herhangi'], ['sağ', 'sag'], ['sol', 'sol']],
  elNokta: [['işaret parmağı ucu', 'isaretUcu'], ['başparmak ucu', 'basparmakUcu'], ['orta parmak ucu', 'ortaUcu'], ['yüzük parmağı ucu', 'yuzukUcu'], ['serçe parmak ucu', 'serceUcu'], ['bilek', 'bilek'], ['avuç', 'orta1']],
  donus: [['sağa-sola dönüşü', 'yatay'], ['yukarı-aşağı bakışı', 'dikey'], ['yana yatışı', 'yan']],
  yuzNokta: [['burun', 'burun'], ['sağ göz', 'sagGoz'], ['sol göz', 'solGoz'], ['alın', 'alin'], ['çene', 'cene']],
  yol: [['USB kablosuyla', 'usb'], ['Bluetooth ile', 'bluetooth'], ['Wi-Fi ile', 'wifi']],
  dugme: [['basılınca', 'basilinca'], ['bırakılınca', 'birakilinca'], ['değişince', 'degisince']],
  saat: [['saat', 'getHours'], ['dakika', 'getMinutes'], ['saniye', 'getSeconds'], ['gün', 'getDate'], ['ay', 'getMonth'], ['yıl', 'getFullYear']],
  kalan: [['gün', 'gun'], ['saat (0-23)', 'saat'], ['dakika (0-59)', 'dakika'], ['saniye (0-59)', 'saniye'], ['toplam saniye', 'toplam']],
  html: [['yerine yaz', 'yaz'], ['sonuna ekle', 'ekle']],
  nesne: cift(NESNELER).sort((a, b) => a[0].localeCompare(b[0], 'tr')),
};
const NESNE_ONDE = ['cup', 'bottle', 'book', 'cell phone', 'person', 'banana', 'apple', 'scissors', 'sports ball', 'teddy bear'];
SECIMLER.nesne.sort((a, b) => (NESNE_ONDE.indexOf(a[1]) + 1 || 99) - (NESNE_ONDE.indexOf(b[1]) + 1 || 99));

export const BLOKLAR = {};
export const SIRA = {}; // kategori -> araç kutusundaki sıra: tip adı ya da "# Başlık"

let kategori = '';
const kategoriAc = (ad) => { kategori = ad; SIRA[ad] ||= []; };
const baslik = (metin) => SIRA[kategori].push(`# ${metin}`);
/** @param renk RENKLER anahtarı @param ayar {kok, deger, tip, js, gerek, bekler, ipucu, ileri, gizli} */
function blok(tip, renk, mesaj, ayar) {
  BLOKLAR[tip] = { ...ayar, renk, mesaj, deger: ayar.tip !== undefined || !!ayar.deger };
  if (!ayar.gizli) SIRA[kategori].push(tip);
}

/* yardımcılar */
const sayiMi = (s) => /^-?\d+(\.\d+)?$/.test(s);
const carp = (kod, k) => (sayiMi(kod) ? String(Math.round(Number(kod) * k * 1000) / 1000) : null);
const pin = (b, ad = 'PIN') => { const p = String(b.alan(ad)); return /^\d+$/.test(p) ? p : yazi(p); };
const olay = (b, g, cagri, parametre) => `${cagri(g.islevGovdesi(() => b.alt, b.id, parametre))};`;
const poz3 = (s) => (s === 'herhangi' ? '' : `, ${yazi(s)}`);

/* ================================================================== OLAYLAR */
kategoriAc('olay');
blok('olay_basla', 'olay', 'sayfa açılınca', { kok: 'basla', ipucu: 'Altındaki bloklar sayfa açılır açılmaz bir kez çalışır.',
  js: (b, g) => {
    const f = g.islevGovdesi(() => b.alt), iz = g.ortam.iz ? `afi.iz(${yazi(b.id)}); ` : '';
    const govde = f.replace(/^(async )?\(\) => \{\n?/, '').replace(/\n?\}$/, '').replace(/^ {2}/gm, '');
    if (!govde.trim()) return '';
    return g.sonBaglam.bekler ? `${iz}// Sayfa açılınca\n(${f})();` : `${iz}// Sayfa açılınca\n${govde}`;
  } });
blok('olay_bilesen', 'olay', '{B:bilesen:olay} {O:secim:olay}', { kok: 'olay', ipucu: 'Sayfadaki bileşenle bir şey yapılınca çalışır.',
  js: (b, g) => { const e = g.bilesen(b); return olay(b, g, (f) => `${e}.addEventListener(${yazi(b.alan('O'))}, ${f})`); } });
blok('olay_tus', 'olay', '{T:secim:tus} tuşuna basılınca', { kok: 'olay', js: (b, g) => olay(b, g, (f) => `afi.tusBasilinca(${yazi(b.alan('T'))}, ${f})`) });
blok('olay_saniye', 'olay', 'her {SN:sayi:1} saniyede bir', { kok: 'olay',
  js: (b, g) => { const s = b.deger('SN', '1', O.CARP); return olay(b, g, (f) => `setInterval(${f}, ${carp(s, 1000) ?? `${s} * 1000`})`); } });
blok('olay_kare', 'olay', 'her ekran karesinde', { kok: 'olay', ileri: true, ipucu: 'Saniyede yaklaşık 60 kez çalışır. Oyunlarda hareket için.', js: (b, g) => olay(b, g, (f) => `afi.herKare(${f})`) });

/* ================================================================== KONTROL */
kategoriAc('kontrol');
blok('bekle', 'kontrol', '{SN:sayi:1} saniye bekle', { bekler: true, js: (b, g) => `${g.bekle()}afi.bekle(${b.deger('SN', '1')});` });
blok('tekrarla', 'kontrol', '{N:sayi:10} kez tekrarla\n{DO:govde}', {
  js: (b, g) => { const n = b.deger('N', '10', O.KARSI - 1); return g.dongu(() => { const i = g.sayac(); return `for (let ${i} = 0; ${i} < ${n}; ${i}++) {\n${ic(b.govde('DO'))}}`; }); } });
blok('surekli', 'kontrol', 'sürekli tekrarla\n{DO:govde}', { bekler: true, ipucu: 'Sayfa kapanana kadar sürer. Sayfa donmasın diye her turda kısa bir ara verir.',
  js: (b, g) => g.dongu(() => { const d = b.govde('DO'); return `while (true) {\n${ic(d)}  ${g.bekle()}afi.kare();\n}`; }) });
blok('iken', 'kontrol', '{K:mantik} {T:secim:iken} tekrarla\n{DO:govde}', {
  bekler: (b) => beklemeli(b.deger('K', 'false')),
  js: (b, g) => g.dongu(() => {
    const dek = b.alan('T') === 'dek', k = b.deger('K', 'false', dek ? O.TEKLI : O.HEPSI), d = b.govde('DO');
    const ara = beklemeli(k) ? `  ${g.bekle()}afi.kare();\n` : '';
    return `while (${dek ? '!' : ''}${k}) {\n${ic(d)}${ara}}`;
  }) });
blok('olana_bekle', 'kontrol', '{K:mantik} olana kadar bekle', { bekler: true, js: (b, g) => `while (!${b.deger('K', 'true', O.TEKLI)}) ${g.bekle()}afi.kare();` });
blok('controls_if', 'kontrol', null, { hazir: true,
  js: (b, g) => {
    let s = '';
    for (let i = 0; i <= (b.ek.elseIfCount || 0); i++) s += `${i ? ' else ' : ''}if (${b.deger(`IF${i}`, 'false')}) {\n${ic(b.govde(`DO${i}`))}}`;
    if (b.ek.hasElse) s += ` else {\n${ic(b.govde('ELSE'))}}`;
    return s;
  } });
blok('say', 'kontrol', '{V:degisken:sayac} değerini {A:sayi:1} ile {Z:sayi:10} arasında {S:sayi:1} artırarak tekrarla\n{DO:govde}', { ileri: true,
  js: (b, g) => g.dongu(() => {
    const v = g.degisken(b.alan('V')), a = b.deger('A', '1'), z = b.deger('Z', '10', O.KARSI - 1), s = b.deger('S', '1', O.TOPLA - 1);
    const geri = sayiMi(a) && sayiMi(z) && Number(a) > Number(z), adim = s.replace(/^-/, '');
    return `for (${v} = ${a}; ${v} ${geri ? '>=' : '<='} ${z}; ${v}${adim === '1' ? (geri ? '--' : '++') : ` ${geri ? '-=' : '+='} ${adim}`}) {\n${ic(b.govde('DO'))}}`;
  }) });
blok('dongu_cik', 'kontrol', '{C:secim:cik}', { ileri: true, son: true, js: (b, g) => { if (!g.dongude) { g.sorun(b.id, 'Bu blok yalnızca bir tekrar bloğunun içinde çalışır.'); throw new Atla('Döngü dışında kaldığı için atlandı.', ''); } return `${b.alan('C')};`; } });

function ic(govde) { return govde ? `${govde.split('\n').map((x) => (x ? `  ${x}` : x)).join('\n')}\n` : ''; }
/** Koşul kameraya, karta, saate ya da sayfaya bakıyorsa döngü nefes almalıdır; yoksa değer hiç değişmez ve sayfa donar. */
function beklemeli(kod) { return /\bafi\.|\.(value|checked|hidden|textContent)\b|new Date/.test(kod); }

/* ================================================================== MANTIK */
kategoriAc('mantik');
blok('karsilastir', 'deger', '{A:herhangi:0} {OP:secim:karsi} {B:herhangi:0}', { tip: 'Boolean',
  js: (b) => {
    const op = b.alan('OP'), esit = op === '==' || op === '!=', o = esit ? O.ESIT : O.KARSI;
    const ayni = b.tipi('A') && b.tipi('A') === b.tipi('B');
    return [`${b.deger('A', '0', o - 1)} ${esit && ayni ? `${op}=` : op} ${b.deger('B', '0', o - 1)}`, o];
  } });
blok('ve_veya', 'deger', '{A:mantik} {OP:secim:vevea} {B:mantik}', { tip: 'Boolean',
  js: (b) => { const op = b.alan('OP'), o = op === '&&' ? O.VE : O.VEYA; return [`${b.deger('A', 'false', o)} ${op} ${b.deger('B', 'false', o)}`, o]; } });
blok('degil', 'deger', '{A:mantik} değil', { tip: 'Boolean', js: (b) => [`!${b.deger('A', 'false', O.TEKLI)}`, O.TEKLI] });
blok('dogru_yanlis', 'deger', '{V:secim:dy}', { tip: 'Boolean', js: (b) => b.alan('V') });

/* ================================================================== MATEMATİK */
kategoriAc('matematik');
blok('sayi', 'deger', '{NUM:sayialani:0}', { tip: 'Number', js: (b) => { const n = Number(b.alan('NUM')) || 0; return [String(n), n < 0 ? O.TEKLI : O.ATOM]; } });
blok('islem', 'deger', '{A:sayi:1} {OP:secim:islem} {B:sayi:1}', { tip: 'Number',
  js: (b) => {
    const op = b.alan('OP');
    if (op === '**') return [`${b.deger('A', '0', O.CAGRI)} ** ${b.deger('B', '0', O.US)}`, O.US];
    const o = op === '+' || op === '-' ? O.TOPLA : O.CARP;
    // "3" + "4" yan yana yazılıp 34 olmasın: türü bilinmeyen değer önce sayıya çevrilir.
    const al = (ad, s) => (op === '+' && b.tipi(ad) !== 'Number' && b.dolu(ad) ? `afi.sayi(${b.deger(ad, '0')})` : b.deger(ad, '0', s));
    return [`${al('A', o)} ${op} ${al('B', o - 1)}`, o];
  } });
blok('rastgele', 'deger', '{A:sayi:1} ile {B:sayi:10} arasında rastgele sayı', { tip: 'Number', js: (b) => [`afi.rastgele(${b.deger('A', '1')}, ${b.deger('B', '10')})`, O.CAGRI] });
blok('donustur', 'deger', '{V:sayi:50} değerini {A:sayi:0} – {B:sayi:100} aralığından {C:sayi:0} – {D:sayi:180} aralığına taşı', { tip: 'Number',
  ipucu: 'Örnek: 0-100 arasındaki el konumunu 0-180 derecelik servo açısına çevirir.',
  js: (b) => [`afi.donustur(${['V', 'A', 'B', 'C', 'D'].map((x) => b.deger(x, '0')).join(', ')})`, O.CAGRI] });
blok('yuvarla', 'deger', '{X:sayi:3.14} sayısını {T:secim:yuvarla} yuvarla', { tip: 'Number',
  js: (b) => { const t = b.alan('T'), k = Number(t); return k ? [`Math.round(${b.deger('X', '0', O.CARP)} * ${k}) / ${k}`, O.CARP] : [`Math.${t}(${b.deger('X', '0')})`, O.CAGRI]; } });
blok('sinirla', 'deger', '{X:sayi:50} sayısını {A:sayi:0} ile {B:sayi:100} arasında tut', { tip: 'Number', js: (b) => [`Math.min(Math.max(${b.deger('X', '0')}, ${b.deger('A', '0')}), ${b.deger('B', '100')})`, O.CAGRI] });
blok('enbuyuk', 'deger', '{A:sayi:1} ve {B:sayi:2} sayılarının {T:secim:enbuyuk}', { tip: 'Number', ileri: true, js: (b) => [`Math.${b.alan('T')}(${b.deger('A', '0')}, ${b.deger('B', '0')})`, O.CAGRI] });
blok('matematik', 'deger', '{X:sayi:9} sayısının {F:secim:matematik}', { tip: 'Number', ileri: true,
  js: (b) => { const f = b.alan('F'); return [f === 'sin' || f === 'cos' ? `Math.${f}(${b.deger('X', '0', O.CARP)} * Math.PI / 180)` : `Math.${f}(${b.deger('X', '0')})`, O.CAGRI]; } });

/* ================================================================== METİN */
kategoriAc('metin');
blok('metin', 'deger', '“{TEXT:yazi:}”', { tip: 'String', js: (b) => yazi(b.alan('TEXT')) });
/* Yuvalarda hazır duran serbest değer: sayı yazılırsa sayı, yazı yazılırsa yazı olur. */
const SAYI = /^\s*-?\d+([.,]\d+)?\s*$/;
blok('serbest', 'deger', '{TEXT:yazi:0}', { gizli: true, cikti: null, tip: (b) => (SAYI.test(b.alan('TEXT') || '') ? 'Number' : 'String'),
  js: (b) => { const s = b.alan('TEXT') ?? ''; if (!SAYI.test(s)) return yazi(s); const n = Number(s.trim().replace(',', '.')); return [String(n), n < 0 ? O.TEKLI : O.ATOM]; } });
const birlestir = (b, adlar) => {
  const metinVar = adlar.slice(0, 2).some((a) => b.tipi(a) === 'String') || !b.dolu(adlar[0]);
  return [adlar.map((a, i) => (i ? b.deger(a, '""', O.CARP) : metinVar ? b.deger(a, '""', O.TOPLA) : `String(${b.deger(a, '""')})`)).join(' + '), O.TOPLA];
};
blok('birlestir', 'deger', '{A:metin:Merhaba } ile {B:metin:dünya} birleştir', { tip: 'String', js: (b) => birlestir(b, ['A', 'B']) });
blok('birlestir3', 'deger', '{A:metin:Puan: } ile {B:metin:10} ile {C:metin: oldu} birleştir', { tip: 'String', js: (b) => birlestir(b, ['A', 'B', 'C']) });
blok('sayiya', 'deger', '{X:metin:12} yazısını sayıya çevir', { tip: 'Number', ipucu: 'Boş ya da sayı olmayan yazı 0 olur, program çökmez.', js: (b) => [`afi.sayi(${b.deger('X', '""')})`, O.CAGRI] });
const metinAl = (b, ad = 'X') => (b.tipi(ad) === 'String' ? b.deger(ad, '""', O.CAGRI) : `String(${b.deger(ad, '""')})`);
blok('uzunluk', 'deger', '{X:metin:elma} yazısının harf sayısı', { tip: 'Number', js: (b) => [`${metinAl(b)}.length`, O.CAGRI] });
blok('icerir', 'deger', '{X:metin:elma} yazısında {Y:metin:el} geçiyor mu?', { tip: 'Boolean', js: (b) => [`${metinAl(b)}.includes(${b.deger('Y', '""')})`, O.CAGRI] });
blok('harfal', 'deger', '{X:metin:elma} yazısının {N:sayi:1} numaralı harfi', { tip: 'String', ileri: true, js: (b) => { const n = b.deger('N', '1', O.TOPLA); return [`${metinAl(b)}.charAt(${sayiMi(n) ? Number(n) - 1 : `${n} - 1`})`, O.CAGRI]; } });
blok('harfboy', 'deger', '{X:metin:elma} yazısını {T:secim:harf} harfe çevir', { tip: 'String', ileri: true, js: (b) => [`${metinAl(b)}.toLocale${b.alan('T')}Case("tr")`, O.CAGRI] });

/* ================================================================== LİSTELER */
kategoriAc('liste');
blok('lists_create_with', 'deger', null, { hazir: true, tip: 'Array', js: (b) => [`[${Array.from({ length: b.ek.itemCount ?? 3 }, (_, i) => b.deger(`ADD${i}`, '0')).join(', ')}]`, O.ATOM] });
blok('liste_ekle', 'deger', '{L:liste} listesine {X:metin:yeni} ekle', { js: (b) => `${b.deger('L', '[]', O.CAGRI)}.push(${b.deger('X', '""')});` });
const sira = (b) => { const n = b.deger('N', '1', O.TOPLA); return sayiMi(n) ? String(Number(n) - 1) : `${n} - 1`; };
blok('liste_al', 'deger', '{L:liste} listesinin {N:sayi:1} numaralı öğesi', { tip: null, js: (b) => [`${b.deger('L', '[]', O.CAGRI)}[${sira(b)}]`, O.CAGRI] });
blok('liste_degistir', 'deger', '{L:liste} listesinin {N:sayi:1} numaralı öğesini {X:metin:yeni} yap', { ileri: true, js: (b) => `${b.deger('L', '[]', O.CAGRI)}[${sira(b)}] = ${b.deger('X', '""')};` });
blok('liste_sil', 'deger', '{L:liste} listesinin {N:sayi:1} numaralı öğesini sil', { ileri: true, js: (b) => `${b.deger('L', '[]', O.CAGRI)}.splice(${sira(b)}, 1);` });
blok('liste_uzunluk', 'deger', '{L:liste} listesinin öğe sayısı', { tip: 'Number', js: (b) => [`${b.deger('L', '[]', O.CAGRI)}.length`, O.CAGRI] });
blok('liste_icerir', 'deger', '{L:liste} listesinde {X:metin:elma} var mı?', { tip: 'Boolean', js: (b) => [`${b.deger('L', '[]', O.CAGRI)}.includes(${b.deger('X', '""')})`, O.CAGRI] });
blok('liste_rastgele', 'deger', '{L:liste} listesinden rastgele bir öğe', { tip: null, js: (b) => { const l = b.deger('L', '[]', O.CAGRI); return [`${l}[afi.rastgele(0, ${l}.length - 1)]`, O.CAGRI]; } });
blok('her_oge', 'kontrol', '{L:liste} listesindeki her {V:degisken:oge} için\n{DO:govde}', { js: (b, g) => g.dongu(() => `for (${g.degisken(b.alan('V'))} of ${b.deger('L', '[]')}) {\n${ic(b.govde('DO'))}}`) });

/* ================================================================== DEĞİŞKENLER (araç kutusu çalışırken dolar) */
kategoriAc('degisken');
blok('deg_ayarla', 'degisken', '{V:degisken:puan} = {X:herhangi:0}', { ipucu: 'Yuvaya bir değer, bir hesap ya da "JavaScript değeri" bloğuyla kendi kodunu takabilirsin.', js: (b, g) => `${g.degisken(b.alan('V'))} = ${b.deger('X', '0')};` });
blok('deg_artir', 'degisken', '{V:degisken:puan} değerini {X:sayi:1} artır', { js: (b, g) => {
  const v = g.degisken(b.alan('V')), x = b.deger('X', '1'), sayisal = g.degiskenTipi.get(b.alan('V')) === 'Number' && b.tipi('X') === 'Number';
  if (!sayisal) return `${v} = afi.sayi(${v}) + ${b.tipi('X') === 'Number' ? b.deger('X', '1', O.CARP) : `afi.sayi(${x})`};`;
  return x === '1' ? `${v}++;` : x === '-1' ? `${v}--;` : /^-\d/.test(x) ? `${v} -= ${x.slice(1)};` : `${v} += ${x};`;
} });
blok('deg_al', 'degisken', '{V:degisken:puan}', { tip: (b, g) => g.degiskenTipi?.get(b.alan('V')) ?? null, cikti: null, deger: true, js: (b, g) => g.degisken(b.alan('V')) });

/* ================================================================== İŞLEVLER (Blockly'nin hazır blokları) */
kategoriAc('islev');
const parametreler = (b, g) => (b.ek.params || []).map((p) => g.degisken(p.id));
const islevYaz = (b, g, donus) => {
  const ad = g.islev(b.alan('NAME')), f = g.islevGovdesi(() => { const d = b.govde('STACK'); return donus ? [d, `return ${b.deger('RETURN', '0')};`].filter(Boolean).join('\n') : d; });
  return `${g.sonBaglam.bekler ? 'async ' : ''}function ${ad}(${parametreler(b, g).join(', ')}) ${f.slice(f.indexOf('=> ') + 3)}`;
};
const cagri = (b, g) => {
  const ad = g.islev(b.ek.name);
  if (!ad) { g.sorun(b.id, `"${b.ek.name}" işlevi silinmiş.`); throw new Atla(`"${b.ek.name}" işlevi yok, atlandı.`, '0'); }
  return `${g.bekleyen.has(b.ek.name) ? g.bekle() : ''}${ad}(${(b.ek.params || []).map((_, i) => b.deger(`ARG${i}`, '0')).join(', ')})`;
};
blok('procedures_defnoreturn', 'degisken', null, { hazir: true, kok: 'islev', js: (b, g) => islevYaz(b, g, false) });
blok('procedures_defreturn', 'degisken', null, { hazir: true, kok: 'islev', js: (b, g) => islevYaz(b, g, true) });
blok('procedures_callnoreturn', 'degisken', null, { hazir: true, js: (b, g) => `${cagri(b, g)};` });
blok('procedures_callreturn', 'degisken', null, { hazir: true, tip: null, js: (b, g) => { const c = cagri(b, g); return [c, c.startsWith('await') ? O.TEKLI : O.CAGRI]; } });
blok('procedures_ifreturn', 'degisken', null, { hazir: true, js: (b) => `if (${b.deger('CONDITION', 'false')}) return${b.dolu('VALUE') ? ` ${b.deger('VALUE', '0')}` : ''};` });

/* ================================================================== SAYFA */
kategoriAc('sayfa');
const metinliMi = (g, ad) => g.bilesenTuru(ad)?.metin;
blok('sayfa_yaz', 'sayfa', '{B:bilesen:yazili} yazısını {X:metin:Merhaba} yap', { js: (b, g) => { const e = g.bilesen(b); return `${e}.${metinliMi(g, e) ? 'textContent' : 'value'} = ${b.deger('X', '""')};`; } });
blok('sayfa_yazi', 'sayfa', '{B:bilesen:yazili} yazısı', { tip: 'String', js: (b, g) => { const e = g.bilesen(b); return [`${e}.${metinliMi(g, e) ? 'textContent' : 'value'}`, O.CAGRI]; } });
const degerTipi = (g, ad) => ({ sayi: 'Number', mantik: 'Boolean', yazi: 'String', renk: 'Renk' })[g.bilesenTuru(ad)?.deger] ?? null;
blok('sayfa_deger', 'sayfa', '{B:bilesen:degerli} değeri', { tip: (b, g) => degerTipi(g, b.alan('B')), cikti: null, deger: true, ipucu: 'Kaydırıcının sayısı, yazı kutusunun yazısı, onay kutusunun doğru ya da yanlışı.',
  js: (b, g) => { const e = g.bilesen(b, 'B', '0'), t = g.bilesenTuru(e); return [t.deger === 'mantik' ? `${e}.checked` : t.deger === 'sayi' && t.girdi ? `Number(${e}.value)` : `${e}.value`, O.CAGRI]; } });
blok('sayfa_deger_yap', 'sayfa', '{B:bilesen:degerli} değerini {X:herhangi:50} yap', { js: (b, g) => { const e = g.bilesen(b); return `${e}.${g.bilesenTuru(e).deger === 'mantik' ? 'checked' : 'value'} = ${b.deger('X', '0')};`; } });
blok('sayfa_gorunur', 'sayfa', '{B:bilesen:} {T:secim:gorunur}', { js: (b, g) => { const e = g.bilesen(b), t = b.alan('T'); return `${e}.hidden = ${t === 'goster' ? 'false' : t === 'gizle' ? 'true' : `!${e}.hidden`};`; } });
blok('sayfa_stil', 'sayfa', '{B:bilesen:} {S:secim:stil} {X:renk:#FFC53D} yap', { js: (b, g) => `${g.bilesen(b)}.style.${b.alan('S')} = ${b.deger('X', '"#FFC53D"')};` });
blok('sayfa_olcu', 'sayfa', '{B:bilesen:} {S:secim:olcu} {X:sayi:50} yap', { js: (b, g) => {
  const e = g.bilesen(b), s = b.alan('S'), birim = { rotate: 'deg', fontSize: 'px', width: '%' }[s];
  if (birim) { const x = b.deger('X', '0', O.CARP); return `${e}.style.${s} = ${sayiMi(x) ? yazi(x + birim) : `${x} + ${yazi(birim)}`};`; }
  const x = b.deger('X', '0', O.CARP); return `${e}.style.${s === 'saydam' ? 'opacity' : s} = ${carp(x, 0.01) ?? `${x} / 100`};`;
} });
blok('sayfa_canlandir', 'sayfa', '{B:bilesen:} {H:secim:hareket}', { js: (b, g) => `afi.canlandir(${g.bilesen(b)}, ${yazi(b.alan('H'))});` });
blok('sayfa_mesaj', 'sayfa', '{X:metin:Merhaba!} bildirimini göster', { js: (b) => `afi.mesaj(${b.deger('X', '""')});` });
blok('sayfa_acik', 'sayfa', '{B:bilesen:girdili} {T:secim:acik} olsun', { ileri: true, js: (b, g) => `${g.bilesen(b)}.disabled = ${b.alan('T')};` });
blok('sayfa_kaydir', 'sayfa', 'sayfayı {B:bilesen:} bileşenine kaydır', { js: (b, g) => `${g.bilesen(b)}.scrollIntoView({ behavior: "smooth" });` });
blok('sayfa_git', 'sayfa', '{S:sayfa} sayfasına git', { js: (b) => `location.href = ${yazi(b.alan('S') || 'index.html')};` });
baslik('Resim, liste, tablo, grafik');
blok('sayfa_resim', 'sayfa', '{B:bilesen:resim} resmini {X:metin:} yap', { js: (b, g) => `${g.bilesen(b)}.src = ${b.deger('X', '""')};` });
blok('sayfa_dosya', 'sayfa', 'resim dosyası {D:dosya}', { tip: 'String', js: (b) => yazi(b.alan('D') || '') });
blok('sayfa_liste_ekle', 'sayfa', '{B:bilesen:liste} listesine {X:metin:yeni madde} yaz', { js: (b, g) => `afi.listeyeEkle(${g.bilesen(b)}, ${b.deger('X', '""')});` });
blok('sayfa_liste_temizle', 'sayfa', '{B:bilesen:liste} listesini boşalt', { js: (b, g) => `${g.bilesen(b)}.replaceChildren();` });
blok('sayfa_grafik', 'sayfa', '{B:bilesen:grafik} grafiğine {X:sayi:10} noktasını ekle', { js: (b, g) => `${g.bilesen(b)}.ekle(${b.deger('X', '0')});` });
blok('sayfa_grafik_bosalt', 'sayfa', '{B:bilesen:grafik} grafiğini boşalt', { js: (b, g) => `${g.bilesen(b)}.temizle();` });
blok('sayfa_cubuk', 'sayfa', '{B:bilesen:cubuk} grafiğinde {A:metin:Kitap} çubuğunu {X:sayi:10} yap', { ipucu: 'O adda çubuk yoksa yenisi eklenir.', js: (b, g) => `afi.cubuk(${g.bilesen(b)}, ${b.deger('A', '""')}, ${b.deger('X', '0')});` });
blok('sayfa_tablo_ekle', 'sayfa', '{B:bilesen:tablo} tablosuna {L:liste} satırını ekle', { ileri: true, ipucu: 'Listenin her öğesi bir hücre olur. "Liste oluştur" bloğunu tak.', js: (b, g) => `afi.tabloyaEkle(${g.bilesen(b)}, ${b.deger('L', '[]')});` });
blok('sayfa_tablo_temizle', 'sayfa', '{B:bilesen:tablo} tablosunun satırlarını sil', { ileri: true, js: (b, g) => `${g.bilesen(b)}.tBodies[0].replaceChildren();` });
blok('sayfa_video', 'sayfa', '{B:bilesen:video} kaydını {T:secim:oynat}', { ileri: true, js: (b, g) => `${g.bilesen(b)}.${b.alan('T')}();` });
baslik('Sahne ve oyun');
blok('sahne_git', 'sayfa', '{B:bilesen:sahnede} x: {X:sayi:50} y: {Y:sayi:50} yerine git', { ipucu: 'x 0 sol, 100 sağ; y 0 üst, 100 alt. Kameradaki noktalarla aynı ölçü.', js: (b, g) => `afi.tasi(${g.bilesen(b)}, ${b.deger('X', '50')}, ${b.deger('Y', '50')});` });
blok('sahne_ilerle', 'sayfa', '{B:bilesen:sahnede} {E:secim:eksen} yönünde {X:sayi:5} ilerle', { js: (b, g) => { const e = g.bilesen(b), y = b.alan('E') === 'y', x = b.deger('X', '0', O.CARP), v = `afi.konum(${e}, ${yazi(b.alan('E'))}) ${x.startsWith('-') ? `- ${x.slice(1)}` : `+ ${x}`}`; return `afi.tasi(${e}, ${y ? 'null' : v}${y ? `, ${v}` : ''});`; } });
blok('sahne_konum', 'sayfa', '{B:bilesen:sahnede} {E:secim:eksen} konumu', { tip: 'Number', js: (b, g) => [`afi.konum(${g.bilesen(b, 'B', '0')}, ${yazi(b.alan('E'))})`, O.CAGRI] });
blok('sahne_degiyor', 'sayfa', '{A:bilesen:sahnede} ile {B:bilesen:sahnede} birbirine değiyor mu?', { tip: 'Boolean', js: (b, g) => [`afi.degiyor(${g.bilesen(b, 'A', 'null')}, ${g.bilesen(b, 'B', 'null')})`, O.CAGRI] });
blok('tus_basili', 'sayfa', '{T:secim:tus} tuşu basılı mı?', { tip: 'Boolean', js: (b) => [`afi.tus(${yazi(b.alan('T'))})`, O.CAGRI] });

/* ================================================================== ÇİZİM */
kategoriAc('cizim');
const ciz = (b, g, is, ...girdiler) => `afi.ciz(${g.bilesen(b)}).${is}(${girdiler.join(', ')});`;
blok('ciz_daire', 'medya', '{B:bilesen:cizim} üstüne x: {X:sayi:50} y: {Y:sayi:50} yarıçap {R:sayi:5} {C:renk:#3048F0} daire çiz', { js: (b, g) => ciz(b, g, 'daire', b.deger('X'), b.deger('Y'), b.deger('R'), b.deger('C', '"#3048F0"')) });
blok('ciz_dikdortgen', 'medya', '{B:bilesen:cizim} üstüne x: {X:sayi:20} y: {Y:sayi:20} en {W:sayi:30} boy {H:sayi:20} {C:renk:#FFC53D} dikdörtgen çiz', { js: (b, g) => ciz(b, g, 'dikdortgen', ...['X', 'Y', 'W', 'H'].map((a) => b.deger(a)), b.deger('C', '"#FFC53D"')) });
blok('ciz_cizgi', 'medya', '{B:bilesen:cizim} üstüne x: {X:sayi:10} y: {Y:sayi:10} noktasından x: {X2:sayi:90} y: {Y2:sayi:90} noktasına {C:renk:#1B1A3D} çizgi çek', { js: (b, g) => ciz(b, g, 'cizgi', ...['X', 'Y', 'X2', 'Y2'].map((a) => b.deger(a)), b.deger('C', '"#1B1A3D"')) });
blok('ciz_yazi', 'medya', '{B:bilesen:cizim} üstüne x: {X:sayi:50} y: {Y:sayi:50} {M:metin:Merhaba} yaz, boyut {S:sayi:10} {C:renk:#1B1A3D}', { js: (b, g) => ciz(b, g, 'yazi', b.deger('M', '""'), b.deger('X'), b.deger('Y'), b.deger('S'), b.deger('C', '"#1B1A3D"')) });
blok('ciz_simge', 'medya', '{B:bilesen:cizim} üstüne x: {X:sayi:50} y: {Y:sayi:50} {M:metin:⭐} simgesini koy, boyut {S:sayi:20}', { js: (b, g) => ciz(b, g, 'simge', b.deger('M', '""'), b.deger('X'), b.deger('Y'), b.deger('S')) });
blok('ciz_kalem', 'medya', '{B:bilesen:cizim} üstünde kalemi x: {X:sayi:50} y: {Y:sayi:50} noktasına götür {C:renk:#3048F0} kalınlık {S:sayi:1.5}', { ipucu: 'Kalem bir önceki noktadan buraya iz bırakır. Havada çizim için parmak ucunu takip ettir.', js: (b, g) => ciz(b, g, 'kalem', b.deger('X'), b.deger('Y'), b.deger('C', '"#3048F0"'), b.deger('S')) });
blok('ciz_kaldir', 'medya', '{B:bilesen:cizim} üstünde kalemi kaldır', { js: (b, g) => ciz(b, g, 'kalemKaldir') });
blok('ciz_temizle', 'medya', '{B:bilesen:cizim} çizimini temizle', { js: (b, g) => ciz(b, g, 'temizle') });
baslik('Renkler');
blok('renk', 'medya', '{C:renkalani:#3048F0}', { tip: 'Renk', js: (b) => yazi(String(b.alan('C')).toUpperCase()) });
blok('renk_rastgele', 'medya', 'rastgele renk', { tip: 'Renk', js: () => '`hsl(${afi.rastgele(0, 360)} 85% 55%)`' });
blok('renk_rgb', 'medya', 'kırmızı {R:sayi:100} yeşil {G:sayi:50} mavi {B:sayi:0} karışımı', { tip: 'Renk', ipucu: 'Her biri 0 ile 100 arasında.', js: (b) => `\`rgb(\${${b.deger('R')}}% \${${b.deger('G')}}% \${${b.deger('B')}}%)\`` });

/* ================================================================== SES */
kategoriAc('ses');
blok('ses_efekt', 'medya', '{E:secim:efekt} sesini çal', { js: (b) => `afi.ses.efekt(${yazi(b.alan('E'))});` });
blok('ses_nota', 'medya', '{N:secim:nota} notasını {S:sayi:0.3} saniye çal', { js: (b) => `afi.ses.nota(${yazi(b.alan('N'))}, ${b.deger('S', '0.3')});` });
blok('ses_konus', 'medya', '{X:metin:Merhaba} de', { ipucu: 'Bilgisayarın Türkçe sesiyle okur, beklemeden devam eder.', js: (b) => `afi.konus(${b.deger('X', '""')});` });
blok('ses_konus_bekle', 'medya', '{X:metin:Merhaba} de ve bitmesini bekle', { bekler: true, js: (b, g) => `${g.bekle()}afi.konus(${b.deger('X', '""')});` });
blok('ses_dosya', 'medya', '{D:ses} dosyasını çal', { ileri: true, js: (b) => `afi.ses.cal(${yazi(b.alan('D') || '')});` });

/* ================================================================== KAMERA */
kategoriAc('kamera');
blok('kam_ac', 'algi', 'kamerayı {T:secim:ackapat}', { js: (b) => (b.alan('T') === 'ac' ? 'afi.kamera.baslat().catch(() => {});' : 'afi.kamera.durdur();') });
blok('kam_kare', 'algi', 'kamera her yeni kare görünce', { kok: 'olay', ipucu: 'Saniyede 15-30 kez çalışır. El ya da baş takibi için buraya koy.', js: (b, g) => olay(b, g, (f) => `afi.kamera.herKarede(${f})`) });
blok('kam_acik', 'algi', 'kamera açık mı?', { tip: 'Boolean', js: () => ['afi.kamera.acik', O.CAGRI] });
blok('kam_simge', 'algi', '{M:metin:🎩} simgesini {N:secim:simgeYeri} üstüne koy, boyut {S:sayi:120}', { ipucu: '"Kamera her yeni kare görünce" olayının içine koy; simge kişiyi takip eder.',
  gerek: (b) => (/^(sag|sol)El$/.test(b.alan('N')) ? 'el' : ['basUstu', 'bas', 'gozler', 'burun', 'agiz'].includes(b.alan('N')) ? 'yuz' : 'vucut'),
  js: (b) => `afi.kamera.simge(${b.deger('M', '""')}, ${yazi(b.alan('N'))}, ${b.deger('S', '100')});` });
blok('kam_foto', 'algi', 'fotoğraf çekip {B:bilesen:resim} resmine koy', { ipucu: 'Fotoğraf yalnızca sayfada görünür, hiçbir yere gönderilmez.', js: (b, g) => `${g.bilesen(b)}.src = afi.kamera.fotograf();` });

kategoriAc('vucut');
baslik('Pozlar');
blok('poz_olunca', 'algi', '{P:poz} pozu {T:secim:verbit}', { kok: 'olay', gerek: 'vucut', ipucu: 'Hazır pozlardan birini ya da "Poz Öğret" bölümünde öğrettiğin bir pozu seç.', js: (b, g) => olay(b, g, (f) => `afi.poz.${b.alan('T')}(${yazi(b.alan('P'))}, ${f})`) });
blok('poz_tutulunca', 'algi', '{P:poz} pozu {S:sayi:2} saniye tutulunca', { kok: 'olay', gerek: 'vucut', js: (b, g) => { const s = b.deger('S', '2'); return olay(b, g, (f) => `afi.poz.olunca(${yazi(b.alan('P'))}, ${f}, ${s})`); } });
blok('poz_mi', 'algi', 'şu an {P:poz} pozu var mı?', { tip: 'Boolean', gerek: 'vucut', js: (b) => [`afi.poz.mi(${yazi(b.alan('P'))})`, O.CAGRI] });
blok('poz_ad', 'algi', 'şu anki pozun adı', { tip: 'String', gerek: 'vucut', js: () => ['afi.poz.ad', O.CAGRI] });
blok('poz_guven', 'algi', 'öğrettiğim poza benzerlik (0-100)', { tip: 'Number', gerek: 'vucut', ileri: true, js: () => ['afi.poz.guven', O.CAGRI] });
baslik('Vücut noktaları');
blok('vuc_olay', 'algi', 'biri {T:secim:gorkay}', { kok: 'olay', gerek: 'vucut', js: (b, g) => olay(b, g, (f) => `afi.vucut.${b.alan('T')}(${f})`) });
blok('vuc_nokta', 'algi', '{N:secim:nokta} {E:secim:eksen} konumu (0-100)', { tip: 'Number', gerek: 'vucut', ipucu: 'x 0 sol, 100 sağ; y 0 üst, 100 alt.', js: (b) => [`afi.vucut.nokta(${yazi(b.alan('N'))}, ${yazi(b.alan('E'))})`, O.CAGRI] });
blok('vuc_aci', 'algi', '{N:secim:eklem} açısı (0-180)', { tip: 'Number', gerek: 'vucut', ipucu: 'Kol düzken dirsek 180, tam bükülüyken 30 dolayındadır.', js: (b) => [`afi.vucut.aci(${yazi(b.alan('N'))})`, O.CAGRI] });
blok('vuc_uzaklik', 'algi', '{A:secim:nokta} ile {B:secim:nokta} arasındaki uzaklık', { tip: 'Number', alanlar: { A: 'sagBilek', B: 'solBilek' }, gerek: 'vucut', js: (b) => [`afi.vucut.uzaklik(${yazi(b.alan('A'))}, ${yazi(b.alan('B'))})`, O.CAGRI] });
blok('vuc_egim', 'algi', 'gövdenin eğimi (sağa artı, sola eksi)', { tip: 'Number', gerek: 'vucut', js: () => ['afi.vucut.egim', O.CAGRI] });
blok('vuc_gorunur', 'algi', '{N:secim:nokta} görünüyor mu?', { tip: 'Boolean', gerek: 'vucut', ileri: true, js: (b) => [`afi.vucut.gorunuyor(${yazi(b.alan('N'))})`, O.CAGRI] });
blok('vuc_kisi', 'algi', 'görünen kişi sayısı', { tip: 'Number', gerek: ['vucut', 'kalabalik'], ileri: true, js: () => ['afi.vucut.kisiSayisi', O.CAGRI] });

kategoriAc('el');
blok('el_isaret', 'algi', '{T:secim:taraf} el {P:isaret} {O:secim:verbit}', { kok: 'olay', gerek: 'el', js: (b, g) => { const t = b.alan('T'); return olay(b, g, (f) => `afi.el.isaret${b.alan('O') === 'olunca' ? 'Olunca' : 'Bitince'}(${yazi(b.alan('P'))}, ${f}${poz3(t)})`); } });
blok('el_olay', 'algi', 'bir el {T:secim:gorkay}', { kok: 'olay', gerek: 'el', js: (b, g) => olay(b, g, (f) => `afi.el.${b.alan('T')}(${f})`) });
blok('el_isaret_mi', 'algi', '{T:secim:taraf} el şu an {P:isaret} yapıyor mu?', { tip: 'Boolean', gerek: 'el', js: (b) => [`afi.el.isaretMi(${yazi(b.alan('P'))}${poz3(b.alan('T'))})`, O.CAGRI] });
blok('el_isaret_ad', 'algi', '{T:secim:taraf} elin işaretinin adı', { tip: 'String', gerek: 'el', js: (b) => [`afi.el.isaret(${b.alan('T') === 'herhangi' ? '' : yazi(b.alan('T'))})`, O.CAGRI] });
blok('el_parmak', 'algi', '{T:secim:taraf} eldeki açık parmak sayısı', { tip: 'Number', gerek: 'el', ipucu: '"Herhangi bir" iki eli toplar: en çok 10.', js: (b) => [`afi.el.parmak(${b.alan('T') === 'herhangi' ? '' : yazi(b.alan('T'))})`, O.CAGRI] });
blok('el_cimdik', 'algi', '{T:secim:taraf} elde başparmak ile işaret parmağının açıklığı (0-100)', { tip: 'Number', gerek: 'el', ipucu: 'Servo açısı ya da ışık parlaklığı için birebir.', js: (b) => [`afi.el.cimdik(${b.alan('T') === 'herhangi' ? '' : yazi(b.alan('T'))})`, O.CAGRI] });
blok('el_nokta', 'algi', '{T:secim:taraf} el {N:secim:elNokta} {E:secim:eksen} konumu (0-100)', { tip: 'Number', gerek: 'el', js: (b) => [`afi.el.nokta(${yazi(b.alan('N'))}, ${yazi(b.alan('E'))}${poz3(b.alan('T'))})`, O.CAGRI] });

kategoriAc('yuz');
blok('yuz_ifade_olunca', 'algi', '{I:ifade} {S:sayi:50} üstüne çıkınca', { kok: 'olay', gerek: 'yuz', js: (b, g) => { const s = b.deger('S', '50'); return olay(b, g, (f) => `afi.yuz.ifadeOlunca(${yazi(b.alan('I'))}, ${f}, ${s})`); } });
blok('yuz_olay', 'algi', 'bir yüz {T:secim:gorkay}', { kok: 'olay', gerek: 'yuz', js: (b, g) => olay(b, g, (f) => `afi.yuz.${b.alan('T')}(${f})`) });
blok('yuz_ifade', 'algi', '{I:ifadehazir} (0-100)', { tip: 'Number', gerek: 'yuz', js: (b) => [`afi.yuz.ifade(${yazi(b.alan('I'))})`, O.CAGRI] });
blok('yuz_donus', 'algi', 'başın {D:secim:donus} (derece)', { tip: 'Number', gerek: 'yuz', js: (b) => [`afi.yuz.donus(${yazi(b.alan('D'))})`, O.CAGRI] });
blok('yuz_nokta', 'algi', 'yüzdeki {N:secim:yuzNokta} {E:secim:eksen} konumu (0-100)', { tip: 'Number', gerek: 'yuz', js: (b) => [`afi.yuz.nokta(${yazi(b.alan('N'))}, ${yazi(b.alan('E'))})`, O.CAGRI] });

kategoriAc('nesne');
blok('nes_olay', 'algi', '{N:secim:nesne} {T:secim:gorkay}', { kok: 'olay', gerek: 'nesne', ipucu: 'Model yalnızca listedeki 80 şeyi tanır.', js: (b, g) => olay(b, g, (f) => `afi.nesne.${b.alan('T')}(${yazi(b.alan('N'))}, ${f})`) });
blok('nes_var', 'algi', '{N:secim:nesne} görünüyor mu?', { tip: 'Boolean', gerek: 'nesne', js: (b) => [`afi.nesne.varMi(${yazi(b.alan('N'))})`, O.CAGRI] });
blok('nes_sayi', 'algi', 'görünen {N:secim:nesne} sayısı', { tip: 'Number', gerek: 'nesne', js: (b) => [`afi.nesne.sayi(${yazi(b.alan('N'))})`, O.CAGRI] });
blok('nes_nokta', 'algi', '{N:secim:nesne} {E:secim:eksen} konumu (0-100)', { tip: 'Number', gerek: 'nesne', js: (b) => [`afi.nesne.nokta(${yazi(b.alan('N'))}, ${yazi(b.alan('E'))})`, O.CAGRI] });
blok('nes_liste', 'algi', 'görünen nesnelerin listesi', { tip: 'Array', gerek: 'nesne', js: () => ['afi.nesne.liste', O.CAGRI] });

/* ================================================================== KART */
kategoriAc('kart');
baslik('Çıkışlar');
blok('kart_dijital', 'kart', 'pin {PIN:pin:dijital:13} {T:secim:ackapatters}', { ipucu: 'LED, röle ya da buzzer. Uno\'nun üstündeki ışık 13 numaralı pindedir.', js: (b) => (b.alan('T') === 'ters' ? `afi.kart.tersCevir(${pin(b)});` : `afi.kart.dijitalYaz(${pin(b)}, ${b.alan('T') === 'ac'});`) });
blok('kart_dijital_kosul', 'kart', 'pin {PIN:pin:dijital:13} yalnızca {K:mantik} iken açık olsun', { js: (b) => `afi.kart.dijitalYaz(${pin(b)}, ${b.deger('K', 'false')});` });
blok('kart_parlaklik', 'kart', 'pin {PIN:pin:pwm:9} parlaklığını %{X:sayi:50} yap', { ipucu: 'Uno\'da yalnızca 3, 5, 6, 9, 10 ve 11 numaralı pinlerde çalışır.', js: (b) => `afi.kart.parlaklik(${pin(b)}, ${b.deger('X')});` });
blok('kart_servo', 'kart', 'servo pin {PIN:pin:servo:9} açısını {X:sayi:90} derece yap', { ipucu: 'Açı 0 ile 180 arasındadır.', js: (b) => `afi.kart.servoYaz(${pin(b)}, ${b.deger('X', '90')});` });
blok('kart_nota', 'kart', 'buzzer pin {PIN:pin:dijital:8} {N:secim:nota} notasını {S:sayi:0.3} saniye çal', { js: (b) => `afi.kart.nota(${pin(b)}, ${yazi(b.alan('N'))}, ${b.deger('S', '0.3')});` });
blok('kart_motor', 'kart', 'motor ileri pin {I:pin:pwm:5} geri pin {G:pin:pwm:6} hızını %{X:sayi:60} yap', { ipucu: 'Hız -100 ile 100 arası: eksi geri döner, 0 durur. Motoru doğrudan pine değil, sürücü kartına (L298N, L9110) bağla.', js: (b) => `afi.kart.motor(${pin(b, 'I')}, ${pin(b, 'G')}, ${b.deger('X')});` });
blok('kart_pwm', 'kart', 'pin {PIN:pin:pwm:9} PWM değerini {X:sayi:128} yap', { ileri: true, ipucu: '0 ile 255 arası.', js: (b) => `afi.kart.pwmYaz(${pin(b)}, ${b.deger('X')});` });
blok('kart_servo_birak', 'kart', 'servo pin {PIN:pin:servo:9} motorunu serbest bırak', { ileri: true, js: (b) => `afi.kart.servoBirak(${pin(b)});` });
blok('kart_dur', 'kart', 'karttaki her şeyi kapat', { js: () => 'afi.kart.dur();' });
baslik('Algılayıcılar');
blok('kart_dugme', 'kart', 'pin {PIN:pin:dijital:2} düğmesine {T:secim:dugme}', { kok: 'olay', ipucu: 'Düğmeyi pin ile GND arasına bağla; ayrıca direnç gerekmez.', js: (b, g) => olay(b, g, (f) => `afi.kart.dugme(${pin(b)}, ${yazi(b.alan('T'))}, ${f})`) });
blok('kart_basili', 'kart', 'pin {PIN:pin:dijital:2} düğmesi basılı mı?', { tip: 'Boolean', js: (b) => [`afi.kart.basili(${pin(b)})`, O.CAGRI] });
blok('kart_analog', 'kart', 'analog {PIN:pin:analog:A0} değeri (0-1023)', { tip: 'Number', ipucu: 'Potansiyometre, ışık ya da nem algılayıcısı.', js: (b) => [`afi.kart.analogOku(${pin(b)})`, O.CAGRI] });
blok('kart_analog_olay', 'kart', 'analog {PIN:pin:analog:A0} değişince', { kok: 'olay', js: (b, g) => olay(b, g, (f) => `afi.kart.analogDegisince(${pin(b)}, ${f})`) });
blok('kart_mesafe', 'kart', 'uzaklık (cm), tetik pin {T:pin:dijital:7} yankı pin {Y:pin:dijital:6}', { tip: 'Number', ipucu: 'HC-SR04 algılayıcısı. Önünde bir şey yoksa -1 verir.', js: (b) => [`afi.kart.mesafe(${pin(b, 'T')}, ${pin(b, 'Y')})`, O.CAGRI] });
baslik('Bağlantı');
blok('kart_baglan', 'kart', 'karta {Y:secim:yol} bağlan', { bekler: true, ipucu: 'Bir düğmeye tıklanınca çalıştır: tarayıcı kart seçme penceresini yalnızca tıklamayla açar.', js: (b, g) => `${g.bekle()}afi.kart.baglan(${yazi(b.alan('Y'))});` });
blok('kart_olay', 'kart', 'kart {T:secim:bagkop}', { kok: 'olay', js: (b, g) => olay(b, g, (f) => `afi.kart.${b.alan('T')}(${f})`) });
blok('kart_bagli', 'kart', 'kart bağlı mı?', { tip: 'Boolean', js: () => ['afi.kart.bagli', O.CAGRI] });
baslik('Kendi Arduino programınla');
blok('kart_mesaj', 'kart', 'karta {X:metin:merhaba} mesajını yolla', { ileri: true, ipucu: 'Kartta kendi yazdığın program varsa Serial.readStringUntil(\'\\n\') ile okursun.', js: (b) => `afi.kart.mesaj(${b.deger('X', '""')});` });
blok('kart_mesaj_olay', 'kart', 'karttan mesaj gelince {V:degisken:mesaj} değişkenine koy', { ileri: true, kok: 'olay', js: (b, g) => `afi.kart.mesajGelince(${g.islevGovdesi(() => [`${g.degisken(b.alan('V'))} = gelen;`, b.alt].filter(Boolean).join('\n'), b.id, 'gelen')});` });

/* ================================================================== VERİ */
kategoriAc('veri');
blok('veri_saat', 'veri', 'şu anki {T:secim:saat}', { tip: 'Number', js: (b) => { const t = b.alan('T'); return [`new Date().${t}()${t === 'getMonth' ? ' + 1' : ''}`, t === 'getMonth' ? O.TOPLA : O.CAGRI]; } });
blok('veri_kalan', 'veri', '{T:metin:01.09.2027 09:00} tarihine kalan {B:secim:kalan}', { tip: 'Number', ipucu: 'Tarihi gün.ay.yıl biçiminde yaz; istersen saati de ekle. Tarih geçince 0 olur.', js: (b) => [`afi.kalan(${b.deger('T', '""')}, ${yazi(b.alan('B'))})`, O.CAGRI] });
blok('veri_sakla', 'veri', '{V:degisken:puan} değerini bu tarayıcıda sakla', { ipucu: 'Sayfa kapanıp açılsa da kalır; yalnızca bu bilgisayarda.', js: (b, g) => { const v = g.degisken(b.alan('V')); return `afi.depo.sakla(${yazi(v)}, ${v});`; } });
blok('veri_yukle', 'veri', '{V:degisken:puan} değerini geri yükle, yoksa {X:herhangi:0} yap', { js: (b, g) => { const v = g.degisken(b.alan('V')); return `${v} = afi.depo.oku(${yazi(v)}, ${b.deger('X', '0')});`; } });
blok('veri_getir', 'veri', '{A:metin:https://api.open-meteo.com/v1/forecast?latitude=41&longitude=29&current=temperature_2m} adresinden veri al, {V:degisken:veri} değişkenine koy', { bekler: true, ileri: true, js: (b, g) => `${g.degisken(b.alan('V'))} = ${g.bekle()}afi.getir(${b.deger('A', '""')});` });
blok('veri_al', 'veri', '{X:herhangi} içindeki {Y:yazi:current.temperature_2m}', { tip: null, ileri: true, js: (b) => [`afi.al(${b.deger('X', '{}')}, ${yazi(b.alan('Y'))})`, O.CAGRI] });

/* ================================================================== KOD */
kategoriAc('kod');
baslik('Bloklar yetmediğinde kendi kodunu yaz');
blok('kod_js', 'kod', 'JavaScript\n{K:kod:js:// kodunu buraya yaz}', { bekler: (b) => /\bawait\b/.test(b.alan('K') || ''), ipucu: 'Tıkla ve yaz. Bileşenlerin ve değişkenlerin adlarını olduğu gibi kullanabilirsin.',
  js: (b, g) => { const k = duzelt(b.alan('K')); if (!k) return ''; g.elle(b, k, 'deyim'); elleKullanilan(k, g); if (/\bawait\b/.test(k)) g.bekle(); return k; } });
blok('kod_deger', 'kod', 'JavaScript değeri {K:kod:deger:0}', { tip: null, bekler: (b) => /\bawait\b/.test(b.alan('K') || ''), ipucu: 'Değişkenlerin yuvasına ya da başka herhangi bir yuvaya takılır. Örnek: Math.max(puan, 100)',
  js: (b, g) => { const k = duzelt(b.alan('K')).replace(/;\s*$/, ''); if (!k) return '0'; g.elle(b, k, 'deger'); elleKullanilan(k, g); if (/\bawait\b/.test(k)) g.bekle(); return [k, /^([\w$.]+|"[^"\\]*"|\d+(\.\d+)?)$/.test(k) ? O.ATOM : O.HEPSI]; } });
blok('kod_html', 'kod', '{B:bilesen:icerikli} içinde {T:secim:html}\n{K:kod:html:<b>Merhaba</b>}', { ipucu: 'Kodun içinde ${puan} yazarsan değişkenin değeri konur.',
  js: (b, g) => { const e = g.bilesen(b), k = `\`${duzelt(b.alan('K')).replace(/\\/g, '\\\\').replace(/`/g, '\\`')}\``; g.elle(b, k, 'deger'); elleKullanilan((k.match(/\$\{[^}]*\}/g) || []).join(' '), g); return b.alan('T') === 'yaz' ? `${e}.innerHTML = ${k};` : `${e}.insertAdjacentHTML("beforeend", ${k});`; } });
blok('kod_css', 'kod', 'CSS kuralları\n{K:kod:css}', { kok: 'css', ilk: { K: '#dugme1 {\n  letter-spacing: 1px;\n}' }, ipucu: 'Çalışma alanında tek başına durur; stil.css dosyasına eklenir.', js: (b, g) => { const k = duzelt(b.alan('K')); if (k) g.css.push(k); return ''; } });
blok('kod_olay', 'kod', '{B:bilesen:} üzerinde {O:yazi:scroll} olayı olunca', { kok: 'olay', ileri: true, ipucu: 'Listede olmayan bir tarayıcı olayının adını yaz: scroll, keydown, animationend…', js: (b, g) => { const e = g.bilesen(b); return olay(b, g, (f) => `${e}.addEventListener(${yazi(b.alan('O'))}, ${f})`, 'olay'); } });
blok('konsol', 'kod', 'konsola {X:metin:Merhaba} yaz', { ipucu: 'Programının ne yaptığını izlemek için.', js: (b) => `console.log(${b.deger('X', '""')});` });

/** Elle yazılan kodda adı geçen bileşenler de dosyanın başında tanımlanır. */
function elleKullanilan(kod, g) { for (const ad of g.ortam.bilesenler.keys()) if (new RegExp(`(?<![\\w$."'])${ad.replace(/\$/g, '\\$')}(?![\\w$])`).test(kod)) g.kullanilan.add(ad); }

export { POZLAR, ISARETLER, IFADELER };
