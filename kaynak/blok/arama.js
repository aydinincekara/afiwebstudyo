// Blok arama: "led yak", "gülümseyince", "çarpışma" gibi sözcüklerden uygun blokları bulur.
// Türkçe harf ve büyük-küçük fark etmez. Yazılan söz bir seçeneğe uyuyorsa ("sağ ok", "zıplat") blok o seçenekle gelir.
import { BLOKLAR, SECIMLER, SIRA, POZLAR, ISARETLER, IFADELER } from './tanimlar.js';
import { yuvalar, dolu, EK, KATEGORILER } from './cevir.js';
import { sadelestir } from '../tasarim/ad.js';

/** Cümlede geçmeyen ama öğrencinin yazabileceği sözler. */
const ES = {
  olay_basla: 'başla başlangıç başlayınca açılış yüklenince ilk setup', olay_bilesen: 'düğme buton tıkla tıklama fare dokun click olay', olay_tus: 'klavye ok oyun', olay_saniye: 'zamanlayıcı süre aralık timer tekrar', olay_kare: 'oyun döngü hareket',
  bekle: 'gecikme süre dur delay', tekrarla: 'döngü kere for', surekli: 'döngü sonsuz hep while', iken: 'döngü while sürece', olana_bekle: 'koşul', controls_if: 'eğer ise değilse koşul şart karar if else', say: 'döngü for sayaç', dongu_cik: 'break continue bitir',
  karsilastir: 'eşit eşitse büyük küçük büyüktür küçüktür karşılaştır koşul', ve_veya: 'and or mantık ikisi', degil: 'tersi not', dogru_yanlis: 'true false evet hayır',
  sayi: 'rakam', islem: 'topla çıkar çarp böl artı eksi hesapla hesap dört işlem', rastgele: 'random zar şans kura', donustur: 'map oranla ölçekle çevir', yuvarla: 'virgül ondalık round', sinirla: 'en az en çok sınır limit', enbuyuk: 'en büyük en küçük max min',
  metin: 'yazı söz', birlestir: 'ekle yan yana yazı metin', birlestir3: 'ekle yan yana yazı metin', sayiya: 'dönüştür', icerir: 'içeriyor bul ara', lists_create_with: 'liste oluştur yeni dizi array', liste_rastgele: 'kura seç çek şans', her_oge: 'döngü for each gez',
  deg_ayarla: 'değişken ata eşitle oluştur skor', deg_artir: 'değişken skor say azalt eksilt', deg_al: 'değişken değer skor', procedures_defnoreturn: 'işlev fonksiyon kendi bloğum tanımla', procedures_defreturn: 'işlev fonksiyon kendi bloğum sonuç hesapla',
  sayfa_yaz: 'metin değiştir yazdır göster', sayfa_yazi: 'oku metin al', sayfa_deger: 'oku al kaydırıcı kutu girdi', sayfa_deger_yap: 'gösterge ilerleme kaydırıcı ayarla', sayfa_gorunur: 'görünür gizli sakla ortaya çıkar', sayfa_stil: 'renk boya arka plan değiştir', sayfa_olcu: 'büyüt küçült opaklık saydam çevir boyut',
  sayfa_canlandir: 'animasyon canlandır hareket efekt', sayfa_mesaj: 'mesaj uyarı alert söyle', sayfa_acik: 'kilitle etkin pasif', sayfa_kaydir: 'scroll in', sayfa_git: 'bağlantı link aç geç', sayfa_resim: 'fotoğraf görsel değiştir', sayfa_dosya: 'fotoğraf görsel', sayfa_liste_ekle: 'madde', sayfa_grafik: 'çizgi veri göster', sayfa_cubuk: 'anket oy sütun', sayfa_tablo_ekle: 'satır sütun hücre',
  sahne_git: 'taşı ışınla konum koy oyun', sahne_ilerle: 'hareket yürü düş uç oyun git taşı', sahne_konum: 'nerede yer oyun', sahne_degiyor: 'çarpışma çarptı çarparsa dokunuyor yakala oyun', tus_basili: 'klavye oyun',
  ciz_daire: 'yuvarlak çember top boya', ciz_dikdortgen: 'kare kutu boya', ciz_cizgi: 'çizgi hat', ciz_yazi: 'metin', ciz_simge: 'emoji', ciz_kalem: 'boya fırça havada çizim iz', ciz_temizle: 'sil', renk: 'boya seç', renk_rastgele: 'random', renk_rgb: 'rgb karıştır',
  ses_efekt: 'müzik efekt bip', ses_nota: 'müzik melodi piyano', ses_konus: 'konuş seslendir oku söyle', ses_konus_bekle: 'konuş seslendir oku söyle', ses_dosya: 'müzik şarkı mp3',
  kam_ac: 'başlat durdur webcam', kam_kare: 'takip sürekli', kam_simge: 'filtre maske şapka gözlük emoji takip', kam_foto: 'selfie resim çek kaydet',
  poz_olunca: 'vücut hareket duruş kol', poz_tutulunca: 'vücut duruş bekle süre', poz_mi: 'vücut duruş', poz_guven: 'benziyor yüzde puan', vuc_olay: 'insan kişi gelince', vuc_nokta: 'vücut takip hareket', vuc_aci: 'vücut bükülme diz dirsek spor', vuc_uzaklik: 'mesafe vücut', vuc_egim: 'eğil yat', vuc_kisi: 'insan say',
  el_isaret: 'parmak hareket yumruk', el_olay: 'görünce', el_parmak: 'say kaç', el_cimdik: 'çimdik tut sıkıştır', el_nokta: 'takip parmak fare', yuz_ifade_olunca: 'mimik gül gülünce gülümseyince', yuz_ifade: 'mimik', yuz_donus: 'kafa çevir', yuz_nokta: 'takip',
  nes_olay: 'eşya tanı görünce yapay zekâ', nes_var: 'eşya tanı', nes_sayi: 'eşya say kaç', nes_nokta: 'eşya takip', nes_liste: 'eşya hepsi',
  kart_dijital: 'led ışık lamba yak söndür röle arduino esp', kart_dijital_kosul: 'led ışık lamba yak arduino', kart_parlaklik: 'led ışık lamba kıs arduino', kart_servo: 'motor döndür kol arduino', kart_nota: 'ses melodi hoparlör arduino', kart_motor: 'dc araba tekerlek robot sür arduino', kart_pwm: 'led motor arduino', kart_dur: 'durdur söndür',
  kart_dugme: 'buton bas arduino', kart_basili: 'buton arduino', kart_analog: 'sensör algılayıcı potansiyometre ışık nem toprak sıcaklık ldr oku arduino', kart_analog_olay: 'sensör algılayıcı potansiyometre arduino', kart_mesafe: 'mesafe ultrasonik sensör algılayıcı engel park arduino', kart_baglan: 'arduino esp', kart_olay: 'arduino', kart_bagli: 'arduino', kart_mesaj: 'gönder seri serial arduino', kart_mesaj_olay: 'al seri serial arduino',
  veri_saat: 'tarih zaman kaç bugün', veri_kalan: 'geri sayım gün', veri_sakla: 'kaydet rekor hafıza unutma', veri_yukle: 'rekor hafıza oku', veri_getir: 'internet api hava durumu json', veri_al: 'json',
  kod_js: 'elle yaz script', kod_deger: 'elle yaz hesap', kod_html: 'elle yaz etiket', kod_css: 'elle yaz stil görünüm', kod_olay: 'elle addeventlistener', konsol: 'print log yazdır hata ayıkla',
};
const CUMLE = { controls_if: 'eğer ise değilse', lists_create_with: 'liste', procedures_defnoreturn: 'işlev', procedures_defreturn: 'işlev sonuç' };
const OZEL = { poz: POZLAR, isaret: ISARETLER, ifade: IFADELER, ifadehazir: IFADELER };
const DOLGU = new Set(['ve', 'ile', 'icin', 'bir', 'bu', 'su', 'blok', 'blogu', 'bloklari', 'yapmak', 'olsun', 'istiyorum', 'nasil', 'the']);

const sozler = (s) => sadelestir(s).toLowerCase().match(/[a-z0-9]+/g) || [];
/** Sorgudaki söz bir sözcüğün başına uyuyor mu? Ekli biçimler ("ışığı", "düğmeye") sondan kısaltılarak denenir. @returns 0 ile 10 arası */
function uyum(soz, liste) {
  let en = 0;
  for (const w of liste) {
    if (w === soz) return 10;
    if (w.startsWith(soz)) { en = Math.max(en, soz.length > 1 ? 8 : 3); continue; }
    const enAz = Math.max(3, Math.ceil(soz.length * 0.6));
    for (let n = soz.length - 1; n >= enAz; n--) if (w.startsWith(soz.slice(0, n))) { en = Math.max(en, 7 - 1.5 * (soz.length - n) - 0.4 * (w.length - n)); break; }
  }
  return Math.max(0, en);
}

let dizin = null;
function dizinle() {
  const bolum = new Map(); for (const k of KATEGORILER) if (k) for (const a of Array.isArray(k[2]) ? k[2] : [{ DEGISKEN: 'degisken', PROCEDURE: 'islev' }[k[2]]]) if (SIRA[a]) for (const t of SIRA[a]) bolum.set(t, k[0]);
  return Object.entries(BLOKLAR).filter(([t, b]) => !b.gizli && !/^procedures_(call|if)/.test(t)).map(([tip, b]) => {
    const y = yuvalar(b.mesaj), secenek = [];
    for (const { ad, tur, ilk } of y) { const l = tur === 'secim' ? SECIMLER[ilk] : OZEL[tur] ? Object.entries(OZEL[tur]).map(([k, v]) => [v, k]) : []; for (const [yazi, deger] of l) secenek.push({ ad, deger, sozler: sozler(yazi) }); }
    return { tip, cumle: sozler(`${(b.mesaj || '').replace(/\{[^}]*\}/g, ' ')} ${CUMLE[tip] || ''}`), es: sozler(ES[tip] || ''), ipucu: sozler(b.ipucu || ''), bolum: sozler(bolum.get(tip) || ''), secenek, bilesen: y.filter((x) => x.tur === 'bilesen'), degisken: y.find((x) => x.tur === 'degisken')?.ad };
  });
}

/**
 * @param d { bilesenler(süzgeç) => sayfadaki bileşen adları, degiskenler: [{id, name}] }
 * @returns araç kutusunun diliyle bloklar, en uygunu başta
 */
export function blokAra(sorgu, { bilesenler = () => [], degiskenler = [] } = {}, enCok = 24) {
  let s = sozler(sorgu); if (s.some((x) => !DOLGU.has(x))) s = s.filter((x) => !DOLGU.has(x)); if (!s.length) return [];
  dizin ||= dizinle();
  const hepsi = dizin.map((k) => {
    const adlar = k.bilesen.map((y) => [y.ad, bilesenler(y.ilk || '').map((ad) => ({ ad, sozler: sozler(ad) }))]), alan = {}, enIyi = {};
    let puan = 0, bulunan = 0;
    const sec = (yuva, deger, p) => { if (p > (enIyi[yuva] || 0)) { enIyi[yuva] = p; alan[yuva] = deger; } };
    for (const soz of s) {
      let p = Math.max(uyum(soz, k.cumle), uyum(soz, k.es) * 0.85, uyum(soz, k.bolum) * 0.3, uyum(soz, k.ipucu) * 0.2);
      for (const [yuva, l] of adlar) for (const a of l) { const u = uyum(soz, a.sozler) * 0.9; if (u > 5) { sec(yuva, a.ad, u); p = Math.max(p, u); } }
      for (const v of degiskenler) if (k.degisken) { const u = uyum(soz, sozler(v.name)) * 0.9; if (u > 4.5) { sec(k.degisken, v, u); p = Math.max(p, u + (k.tip.startsWith('deg_') ? 0.5 : 0)); } }
      if (p < 10) p = Math.max(p, ...k.secenek.map((o) => uyum(soz, o.sozler) * 0.75));
      if (p > 0.9) { bulunan++; puan += p; }
    }
    // Yazılan sözlere en çok uyan seçenek blokta seçili gelir
    for (const o of k.secenek) { const u = s.reduce((t, soz) => { const x = uyum(soz, o.sozler); return t + (x >= 4.5 ? x : 0); }, 0); if (u) sec(o.ad, o.deger, u + 1 / (1 + o.sozler.length)); }
    if (k.degisken && !(k.degisken in alan) && degiskenler.length) alan[k.degisken] = degiskenler.at(-1);
    return { k, puan, bulunan, alan };
  });
  const enCokSoz = Math.max(0, ...hepsi.map((x) => x.bulunan)); if (!enCokSoz) return [];
  return hepsi.filter((x) => x.bulunan === enCokSoz).sort((a, b) => b.puan - a.puan).filter((x, _, l) => x.puan > l[0].puan * 0.5).slice(0, enCok)
    .flatMap(({ k, alan }) => (EK[k.tip] || [dolu(k.tip)]).map((t) => (Object.keys(alan).length ? { ...t, fields: { ...t.fields, ...alan } } : t)));
}
