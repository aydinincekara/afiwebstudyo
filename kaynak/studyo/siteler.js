// Hazır siteler: her biri kendi görünümü, çizimleri ve blokları olan bitmiş bir sitedir. Öğrenci yazıları ve resimleri değiştirerek kendi sitesini yapar.
import { sayfaYap } from './proje.js';
import { koy, bloklariKoy } from './kisayazim.js';
import { HAZIR_BOLUMLER } from '../tasarim/bolumler.js';
import * as M from '../tasarim/model.js';
import * as siyanotip from './cizim/siyanotip.js';
import * as portfolyo from './cizim/portfolyo.js';
import * as robot from './cizim/robot.js';
import * as gazete from './cizim/gazete.js';
import * as deney from './cizim/deney.js';
import * as saksi from './cizim/saksi.js';
import * as gokyuzu from './cizim/gokyuzu.js';
import * as fener from './cizim/fener.js';

const bolumKoy = (kok, ...adlar) => { for (const ad of adlar) M.ekle(kok, M.cogalt(kok, HAZIR_BOLUMLER.find((h) => h.ad === ad).parca), 'sayfa'); };
const R = (ad) => `resimler/${ad}.svg`;
const resimKoy = (p, l) => { for (const [ad, v] of Object.entries(l)) p.dosyalar[R(ad)] = v; };
const yeniSayfa = (p, dosya, baslik, icerik) => { const s = sayfaYap(dosya, baslik); p.sayfalar.push(s); koy(s.tasarim, icerik); return s; };
const temaKoy = (p, tema) => { p.tema = { ...p.tema, ...tema }; };
const duz = { cerceve: false }, AL = (V) => ['deg_al', { V }], YAZ = (B, X) => ['sayfa_yaz', { B, X }], BIRLES = (A, B, C) => (C === undefined ? ['birlestir', { A, B }] : ['birlestir3', { A, B, C }]);
const LISTE = (l) => ['lists_create_with', { ek: { itemCount: l.length }, ...Object.fromEntries(l.map((v, i) => [`ADD${i}`, v])) }];
const TIKLA = (B, ...is) => ['olay_bilesen', { B, O: 'click' }, is];
const EGER = (kosul, dogruysa, degilse = null) => ['controls_if', { ...(degilse ? { ek: { hasElse: true } } : {}), IF0: kosul, DO0: dogruysa, ...(degilse ? { ELSE: degilse } : {}) }];
const ESIT = (A, OP, B) => ['karsilastir', { A, OP, B }];
const BASLIK_YAZISI = 'font-family: var(--baslik-yazitipi);\nfont-weight: var(--baslik-kalinlik);';
/** Bugünden en az `gun` gün sonraki ilk `hafta` günü (0 pazar). */
const ileri = (gun, hafta, saat) => { const t = new Date(); t.setDate(t.getDate() + gun); while (t.getDay() !== hafta) t.setDate(t.getDate() + 1); const s = (n) => String(n).padStart(2, '0'); return { kisa: `${s(t.getDate())}.${s(t.getMonth() + 1)}.${t.getFullYear()} ${saat.replace('.', ':')}`, uzun: `${t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}, ${saat}` }; };

export const SITELER = [
  /* ================================================================== SERGİ */
  { id: 'sergi', ad: 'Sergi', aciklama: 'Güneş baskısı sergisi: kapak, eserler, açılışa kalan gün.', kur(p) {
    temaKoy(p, { simge: '🌿', palet: 'siyanotip', yazi: 'muze', kose: 0, genislik: 1180 });
    const acilis = ileri(18, 5, '15.30'), kapanis = ileri(38, 5, '17.00'), s = p.sayfalar[0]; s.aciklama = 'Yedinci sınıfların siyanotip sergisi: tarih, eserler ve ziyaret saatleri.';
    const E = [['egrelti', 'Bahçenin gölgesi', 'Ela'], ['dantel', 'Anneannemin masası', 'Umut'], ['makas', 'Görsel sanatlar dolabı', 'Nisa'], ['ginkgo', 'Yere düşenler', 'Arda'], ['tuy', 'Kayıp anahtar', 'Defne'], ['papatya', 'Otuz santim yaz', 'Can']];
    resimKoy(p, { kapak: siyanotip.kapak(), ...Object.fromEntries(E.map(([a]) => [a, siyanotip.baski(a)])) });
    koy(s.tasarim, [
      ['bolum', 'kapak', { dikey: 'yay' }, { zemin: '#123F7C', zeminResim: R('kapak'), renk: 'var(--ana-yazi)', enazBoy: '88vh', ic: 28, css: 'background-position: 12% bottom;' }, [
        ['satir', 'menu', { yatay: 'yay' }, {}, [['yazi', 'atolye', { metin: 'Görsel sanatlar atölyesi' }, { kalin: '600' }], ['satir', 'baglantilar', {}, { bosluk: 24 }, [['baglanti', 'eserlereGit', { metin: 'Eserler', adres: '#eserler' }, { renk: 'var(--ana-yazi)' }], ['baglanti', 'ziyareteGit', { metin: 'Ziyaret', adres: '#ziyaret' }, { renk: 'var(--ana-yazi)' }]]]]],
        ['kutu', 'kapakYazisi', duz, { bosluk: 22 }, [['baslik', 'baslik1', { metin: 'Güneşle basılan', duzey: '1' }, { boyut: 156, satirYuk: 0.92, harfAra: -0.02, css: 'max-width: 5em;' }], ['yazi', 'altBaslik', { metin: 'Yedinci sınıfların fotoğraf makinesiz fotoğrafları' }, { boyut: 24 }]]]]],
      ['bolum', 'bilgiler', { dizilim: 'izgara', sutun: 3 }, { bosluk: 32 }, [['Açılış', 'acilisGunu', acilis.uzun], ['Son gün', 'sonGun', kapanis.uzun], ['Kalan', 'kalanYazisi', '18 gün']].map(([b, ad, m], i) => ['kutu', `bilgi${i + 1}`, duz, { bosluk: 6, css: 'padding-top: 14px;\nborder-top: 2px solid var(--yazi);' }, [['yazi', null, { metin: b }, { renk: 'var(--soluk)' }], ['yazi', ad, { metin: m }, { boyut: 26, satirYuk: 1.25, css: BASLIK_YAZISI }]]])],
      ['bolum', 'nedir', { dizilim: 'izgara', sutun: 2 }, { bosluk: 48 }, [
        ['baslik', 'nedirBasligi', { metin: 'Fotoğraf makinesi yok, güneş var' }, { boyut: 46 }],
        ['kutu', 'nedirYazisi', duz, {}, [['yazi', null, { metin: 'Siyanotip, 1842\'de John Herschel\'in bulduğu bir baskı yöntemi. Kâğıda ışığa duyarlı bir karışım sürülür, üstüne bir eşya konur, güneşte beklenir. Işık gören yer maviye döner, eşyanın altı beyaz kalır.' }, { boyut: 19 }], ['yazi', null, { metin: 'Bir yıl sonra Anna Atkins bu yöntemle yosunların izini topladı ve fotoğraflarla resimlenen ilk kitabı hazırlamaya başladı. Biz de aynısını okulun bahçesinde denedik.' }, { boyut: 19 }]]]]],
      ['bolum', 'yapilis', {}, { zemin: 'var(--ana)', renk: 'var(--ana-yazi)', bosluk: 30 }, [['baslik', 'yapilisBasligi', { metin: 'Bir baskı nasıl olur?' }], ['izgara', 'adimlar', { sutun: 4 }, { bosluk: 32 }, [['1', 'Karıştır', 'İki sıvıyı loş odada, eldivenle, öğretmenimizle karıştırdık.'], ['2', 'Sür', 'Karışımı kalın kâğıda fırçayla sürüp karanlıkta kuruttuk.'], ['3', 'Bekle', 'Eşyayı kâğıda bastırıp güneşte on dakika bıraktık.'], ['4', 'Yıka', 'Suyla yıkayınca mavi koyulaştı, beyaz izler ortaya çıktı.']].map(([n, b, y]) => ['kutu', `adim${n}`, duz, { bosluk: 8 }, [['yazi', null, { metin: n }, { boyut: 72, satirYuk: 1, renk: 'var(--vurgu)', css: BASLIK_YAZISI }], ['baslik', null, { metin: b, duzey: '3' }], ['yazi', null, { metin: y }]]])]]],
      ['bolum', 'eserler', {}, { bosluk: 30 }, [['satir', 'eserUst', { yatay: 'yay' }, {}, [['baslik', 'eserBasligi', { metin: 'Eserler' }, { boyut: 46 }], ['dugme', 'negatifDugmesi', { metin: 'Negatifini göster', bicim: 'cizgili' }]]],
        ['izgara', 'eserIzgarasi', {}, { bosluk: 36 }, E.map(([a, ad, kim], i) => ['kutu', `eser${i + 1}`, duz, { bosluk: 10 }, [['resim', `${a}Resmi`, { kaynak: R(a), alt: `Mavi kâğıtta beyaz izler: ${ad}` }, { en: '100%' }], ['baslik', null, { metin: ad, duzey: '3' }], ['yazi', null, { metin: kim }, { renk: 'var(--soluk)' }]]])]]],
      ['bolum', 'ziyaret', { dizilim: 'izgara', sutun: 2 }, { zemin: 'var(--yuzey)', bosluk: 48 }, [['kutu', 'adres', duz, {}, [['baslik', 'ziyaretBasligi', { metin: 'Gelip yakından bak' }, { boyut: 46 }], ['yazi', null, { metin: 'Okulun giriş katı, kütüphanenin karşısı. Giriş ücretsiz. Baskılara dokunma, ama burnunu yaklaştırabilirsin.' }, { boyut: 19 }]]], ['tablo', 'saatler', { satirlar: [['Gün', 'Saat'], ['Pazartesi, çarşamba', '12.10 ile 13.00 arası'], ['Cuma', '15.30 ile 17.00 arası'], ['Cumartesi', '11.00 ile 14.00 arası, aileler için']] }]]],
      ['bolum', 'altBilgi', { dizilim: 'yanyana', yatay: 'yay' }, { ic: 26 }, [['yazi', null, { metin: 'Baskılar 7-A ve 7-C sınıflarının.' }], ['baglanti', 'basaDon', { metin: 'Başa dön', adres: '#sayfa' }]]],
    ]);
    bloklariKoy(s, [
      ['olay_basla', {}, [['deg_ayarla', { V: 'kalan', X: ['veri_kalan', { T: acilis.kisa, B: 'gun' }] }], EGER(ESIT(AL('kalan'), '>', 0), [YAZ('kalanYazisi', BIRLES(AL('kalan'), ' gün'))], [YAZ('kalanYazisi', 'Kapılar açık')])]],
      TIKLA('negatifDugmesi', ['kod_js', { K: 'eserIzgarasi.classList.toggle("negatif");' }], YAZ('negatifDugmesi', ['kod_deger', { K: 'eserIzgarasi.matches(".negatif") ? "Aslını göster" : "Negatifini göster"' }])),
      ['kod_css', { K: '#eserIzgarasi img {\n  transition: filter 0.6s;\n}\n#eserIzgarasi.negatif img {\n  filter: invert(1) hue-rotate(180deg);\n}' }],
    ]);
  } },

  /* ================================================================== PORTFOLYO */
  { id: 'portfolyo', ad: 'Portfolyo', aciklama: 'Çizim ve afişlerin vitrini; türe göre süzülür, bir işin ayrıntı sayfası var.', kur(p) {
    temaKoy(p, { simge: '🐝', palet: 'kagit', yazi: 'atolye', kose: 0, genislik: 1240 }); const s = p.sayfalar[0]; s.aciklama = 'Deniz Arı: afiş, desen ve harf çizimleri.';
    resimKoy(p, { 'su-gunu': portfolyo.suGunu(), kutuphane: portfolyo.kutuphaneHaftasi(), 'sessiz-mod': portfolyo.sessiz(), kediler: portfolyo.kediler(), mahalle: portfolyo.mahalleDeseni(), eskiz: portfolyo.eskiz(), renkler: portfolyo.renkler(), duvar: portfolyo.duvar() });
    const is = (ad, resim, alt, baslik, tur, kapla = 1, ek = []) => ['kutu', ad, duz, { bosluk: 10, ...(kapla > 1 ? { kapla } : {}) }, [['resim', `${ad}Resmi`, { kaynak: R(resim), alt, sigdir: 'cover' }, { en: '100%', boy: '520px' }], ['satir', null, { yatay: 'yay' }, {}, [['baslik', null, { metin: baslik, duzey: '3' }], ['yazi', null, { metin: tur }, { renk: 'var(--soluk)' }]]], ...ek]];
    koy(s.tasarim, [
      ['bolum', 'giris', {}, { ic: 40, bosluk: 28 }, [['baslik', 'baslik1', { metin: 'Deniz Arı', duzey: '1' }, { boyut: 210, satirYuk: 0.9, harfAra: -0.05, css: 'margin-left: -0.05em;' }], ['satir', 'tanitim', { yatay: 'yay', dikey: 'alt' }, {}, [['yazi', 'tanitimYazisi', { metin: 'Afiş, desen ve harf çizerim. Sekizinci sınıftayım. Kediler, su kuleleri ve eski tabelalar beni durdurur.' }, { boyut: 26, satirYuk: 1.35, css: 'max-width: 24em;' }], ['satir', 'suzgec', {}, { bosluk: 8 }, [['dugme', 'hepsi', { metin: 'Hepsi' }], ['dugme', 'yalnizAfis', { metin: 'Afiş', bicim: 'cizgili' }], ['dugme', 'yalnizDesen', { metin: 'Desen ve harf', bicim: 'cizgili' }]]]]]]],
      ['bolum', 'isler', { dizilim: 'izgara' }, { ic: 12, bosluk: 28 }, [
        is('suGunu', 'su-gunu', 'S harfinden damlayan su, U harfini dolduruyor', 'Dünya Su Günü', 'Afiş', 1, [['baglanti', 'suGunuYolculugu', { metin: 'Eskizden duvara', adres: 'su-gunu.html' }]]),
        is('mahalle', 'mahalle', 'Renkli evlerin tekrarlandığı desen', 'Bizim mahalle', 'Desen', 2),
        is('kutuphane', 'kutuphane', 'Kitap sırtlarından yapılmış gece şehri', 'Kütüphane haftası', 'Afiş'),
        is('kediler', 'kediler', 'Kulaklı ve kuyruklu harfler', 'Kedi alfabesi', 'Harf'),
        is('sessizMod', 'sessiz-mod', 'Yatakta uyuyan telefon', 'Sessiz mod', 'Afiş')]],
      ['bolum', 'nasil', { dizilim: 'izgara', sutun: 2 }, { zemin: 'var(--ana)', renk: 'var(--ana-yazi)', bosluk: 56, ic: 72 }, [['baslik', null, { metin: 'Önce kalem, sonra ekran' }, { boyut: 56, satirYuk: 1 }], ['kutu', null, duz, {}, [['yazi', null, { metin: 'Her iş en az üç küçük eskizle başlar. En kötüsünü önce çizerim ki aradan çıksın.' }, { boyut: 20 }], ['yazi', null, { metin: 'Rengi en sona bırakırım. Siyah beyazken çalışmayan afiş, renkliyken de çalışmaz.' }, { boyut: 20 }]]]]],
      ['bolum', 'altBilgi', { dizilim: 'yanyana', yatay: 'yay' }, { ic: 30 }, [['yazi', null, { metin: 'Beni çarşamba günleri çizim kulübünde bulabilirsin.' }], ['baglanti', 'basaDon', { metin: 'Başa dön', adres: '#sayfa' }]]],
    ]);
    const goster = (l) => ['suGunu', 'mahalle', 'kutuphane', 'kediler', 'sessizMod'].map((a) => ['sayfa_gorunur', { B: a, T: l.includes(a) ? 'goster' : 'gizle' }]);
    bloklariKoy(s, [TIKLA('hepsi', ...goster(['suGunu', 'mahalle', 'kutuphane', 'kediler', 'sessizMod'])), TIKLA('yalnizAfis', ...goster(['suGunu', 'kutuphane', 'sessizMod'])), TIKLA('yalnizDesen', ...goster(['mahalle', 'kediler']))]);
    yeniSayfa(p, 'su-gunu.html', 'Dünya Su Günü afişi', [
      ['bolum', 'ust', {}, { ic: 26 }, [['baglanti', 'geri', { metin: 'Bütün işler', adres: 'index.html' }]]],
      ['bolum', 'tanitim', { dizilim: 'izgara', sutun: 2, dikey: 'alt' }, { ic: 12, bosluk: 56 }, [['resim', 'afis', { kaynak: R('su-gunu'), alt: 'Dünya Su Günü afişi: S damlıyor, U doluyor' }, { en: '100%' }], ['kutu', 'kunye', duz, { bosluk: 24 }, [['baslik', 'baslik1', { metin: 'S\u00A0damlıyor, U\u00A0doluyor', duzey: '1' }, { satirYuk: 0.98, harfAra: -0.03, css: 'font-size: min(68px, 10vw);' }], ['yazi', null, { metin: '“Su” iki harfli bir sözcük. Birini musluk, ötekini bardak yapınca anlatacak başka bir şey kalmadı.' }, { boyut: 22 }], ['tablo', 'kunyeTablosu', { ustBaslik: false, solBaslik: true, satirlar: [['Ne için', 'Okulun Su Günü haftası'], ['Boyut', '50 × 70 santimetre'], ['Renk', 'Petrol, kırık beyaz, iki mavi'], ['Süre', 'İki hafta']] }]]]]],
      ['bolum', 'eskizler', {}, { bosluk: 22 }, [['baslik', null, { metin: 'Üç eskiz, bir karar' }, { boyut: 48 }], ['resim', 'eskizResmi', { kaynak: R('eskiz'), alt: 'Kareli kâğıtta üç afiş eskizi; ilki kırmızıyla işaretli' }, { en: '100%' }], ['yazi', null, { metin: 'Ortadaki damla güzeldi ama her su afişinde var. Sağdaki bardağı kimse anlamadı. Soldaki, ikisini tek sözcükte birleştirdi.' }, { boyut: 20 }]]],
      ['bolum', 'renkDenemesi', {}, { bosluk: 22 }, [['baslik', null, { metin: 'Neden koyu zemin?' }, { boyut: 48 }], ['resim', 'renkResmi', { kaynak: R('renkler'), alt: 'Aynı afişin açık, sarı ve koyu zeminli üç denemesi' }, { en: '100%' }], ['yazi', null, { metin: 'Koridorun duvarı açık gri. Açık zeminli afiş duvarda kayboldu, sarı olan suyu çöl gibi gösterdi.' }, { boyut: 20 }]]],
      ['bolum', 'duvarda', {}, { bosluk: 22 }, [['baslik', null, { metin: 'Musluğun yanına astık' }, { boyut: 48 }], ['resim', 'duvarResmi', { kaynak: R('duvar'), alt: 'Okul koridorunda, musluğun yanındaki duvarda asılı afiş' }, { en: '100%' }], ['yazi', null, { metin: 'Bir afişin yeri de tasarımın parçası. Musluğun yanında okununca açıklamaya gerek kalmıyor.' }, { boyut: 20 }], ['baglanti', 'islereDon', { metin: 'Öteki işlere bak', adres: 'index.html' }, { boyut: 20 }]]],
    ]);
  } },

  /* ================================================================== ROBOTİK KULÜBÜ */
  { id: 'kulup', ad: 'Kulüp', aciklama: 'Robotik kulübü: bir sonraki toplantı, program, ekip ve katılma formu.', kur(p) {
    temaKoy(p, { simge: '⚡', palet: 'safran', yazi: 'teknik', kose: 0, genislik: 1200 }); const s = p.sayfalar[0]; s.aciklama = 'Kıvılcım robotik kulübünün programı, ekibi ve kayıt formu.';
    resimKoy(p, { kol: robot.robotKol(), ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [`robot-${i}`, robot.robotKafa(i - 1)])) });
    koy(s.tasarim, [
      ['bolum', 'menu', { dizilim: 'yanyana', yatay: 'yay', sabit: true }, { ic: 14, zemin: 'var(--ana)', renk: 'var(--ana-yazi)' }, [['yazi', 'kulupAdi', { metin: 'Kıvılcım' }, { boyut: 30, satirYuk: 1, css: BASLIK_YAZISI }], ['satir', 'baglantilar', {}, { bosluk: 26 }, [['Program', '#program'], ['Ekip', '#ekip'], ['Katıl', '#katil']].map(([m, a]) => ['baglanti', null, { metin: m, adres: a }, { renk: 'var(--ana-yazi)', boyut: 18 }])]]],
      ['bolum', 'kapak', { dizilim: 'izgara', sutun: 2, dikey: 'orta' }, { ic: 40, bosluk: 24, css: 'border-bottom: 34px solid;\nborder-image: repeating-linear-gradient(-45deg, #17130A 0 26px, #FFC928 26px 52px) 34;' }, [
        ['kutu', 'kapakYazisi', duz, { bosluk: 24 }, [['baslik', 'baslik1', { metin: 'Çalışmazsa sök, yeniden kur', duzey: '1' }, { boyut: 128, satirYuk: 0.88, harfAra: -0.01 }], ['yazi', null, { metin: 'Okulun robotik kulübüyüz. Her salı bir robot yapar, bozar, neden bozulduğunu bulur ve yeniden yaparız.' }, { boyut: 22 }], ['yazi', 'toplantiYazisi', { metin: 'Bir sonraki toplantı salı, 15.30' }, { boyut: 22, kalin: '600', zemin: 'var(--ana)', renk: 'var(--ana-yazi)', ic: 14, css: 'width: fit-content;' }]]],
        ['resim', 'kolResmi', { kaynak: R('kol'), alt: 'Kıvılcımı tutan robot kolu' }, { en: '100%' }]]],
      ['bolum', 'program', { dizilim: 'izgara', sutun: 2 }, { zemin: 'var(--vurgu)', bosluk: 56 }, [['kutu', null, duz, {}, [['baslik', 'programBasligi', { metin: 'Bir salı nasıl geçer?' }, { boyut: 60, satirYuk: 1 }], ['yazi', null, { metin: 'Bilmen gereken bir şey yok. Tornavida tutmayı da kod yazmayı da burada öğreniyoruz.' }, { boyut: 20 }]]], ['tablo', 'programTablosu', { ustBaslik: false, solBaslik: true, satirlar: [['15.30', 'Geçen haftanın robotu masaya'], ['15.45', 'Kim neyi düzeltecek?'], ['16.00', 'Kur, dene, sök'], ['16.45', 'Yarış ya da gösteri'], ['17.00', 'Kutuları topla']] }, { boyut: 20 }]]],
      ['bolum', 'donem', {}, { bosluk: 28 }, [['baslik', 'donemBasligi', { metin: 'Bu dönem yaptıklarımız' }, { boyut: 60, satirYuk: 1 }], ['izgara', 'robotlar', { sutun: 4 }, { bosluk: 24 }, [['Ekim', 'Çizgi izleyen', 'Siyah bandı buldu, köşeyi kaçırdı.'], ['Kasım', 'Sumo', 'Rakibini değil masayı itti. İkinci turda düzeldi.'], ['Aralık', 'Işıktan kaçan böcek', 'El fenerini görünce dolabın altına girdi.'], ['Ocak', 'Robot kol', 'Bardağı tutuyor. Bırakmayı öğreniyor.']].map(([a, b, y]) => ['kutu', null, duz, { bosluk: 8, css: 'padding-top: 14px;\nborder-top: 6px solid var(--ana);' }, [['yazi', null, { metin: a }, { kalin: '600' }], ['baslik', null, { metin: b, duzey: '3' }, { boyut: 32 }], ['yazi', null, { metin: y }]]])]]],
      ['bolum', 'ekip', {}, { zemin: 'var(--vurgu)', bosluk: 30 }, [['baslik', 'ekipBasligi', { metin: 'Ekip' }, { boyut: 60, satirYuk: 1 }], ['izgara', 'uyeler', { sutun: 6, dar: '2' }, { bosluk: 20 }, [['Ela', 'motorlar'], ['Kaan', 'algılayıcılar'], ['Zehra', 'kod'], ['Umut', 'lehim'], ['Nil', 'gövde'], ['Arda', 'kayıt defteri']].map(([a, g], i) => ['kutu', null, { cerceve: false, yatay: 'orta' }, { bosluk: 4 }, [['resim', `robot${i + 1}`, { kaynak: R(`robot-${i + 1}`), alt: `${a}'in robot kafası` }, { en: '100%' }], ['baslik', null, { metin: a, duzey: '3' }, { boyut: 26 }], ['yazi', null, { metin: g }]]])]]],
      ['bolum', 'katil', { dizilim: 'izgara', sutun: 2 }, { bosluk: 56 }, [['kutu', null, duz, {}, [['baslik', 'katilBasligi', { metin: 'Bir sandalye boş' }, { boyut: 84, satirYuk: 0.95 }], ['yazi', null, { metin: 'Adını yaz, salı günü laboratuvara gel. İlk gün eldiven ve gözlük bizden.' }, { boyut: 20 }]]], ['kutu', 'form', { cerceve: true }, { zemin: 'var(--vurgu)', kenar: 3 }, [['yaziKutusu', 'adKutusu', { etiket: 'Adın' }], ['acilirListe', 'ilgi', { etiket: 'En çok neyi merak ediyorsun?', secenekler: ['Motorlar', 'Algılayıcılar', 'Kod', 'Hepsi'] }], ['dugme', 'gelecegim', { metin: 'Salı geliyorum' }]]]]],
    ]);
    bloklariKoy(s, [
      ['olay_basla', {}, [['deg_ayarla', { V: 'gun', X: ['kod_deger', { K: '(9 - new Date().getDay()) % 7' }] }], EGER(ESIT(AL('gun'), '==', 0), [YAZ('toplantiYazisi', 'Toplantı bugün, 15.30\'da!')], [YAZ('toplantiYazisi', BIRLES('Bir sonraki toplantıya ', AL('gun'), ' gün var'))])]],
      TIKLA('gelecegim', EGER(ESIT(['sayfa_deger', { B: 'adKutusu' }], '==', ''), [['sayfa_mesaj', { X: 'Önce adını yaz.' }], ['sayfa_canlandir', { B: 'form', H: 'salla' }]], [['sayfa_mesaj', { X: BIRLES('Salı görüşürüz ', ['sayfa_deger', { B: 'adKutusu' }], '!') }], ['ses_efekt', { E: 'dogru' }], ['sayfa_canlandir', { B: 'gelecegim', H: 'zipla' }]])),
    ]);
  } },

  /* ================================================================== OKUL GAZETESİ */
  { id: 'gazete', ad: 'Okul gazetesi', aciklama: 'Manşet, köşeler, anket, karikatür ve ayrı bir haber sayfası.', kur(p) {
    temaKoy(p, { simge: '🔔', palet: 'gazete', yazi: 'gazete', kose: 0, genislik: 1160 }); const s = p.sayfalar[0]; s.aciklama = 'Öğrencilerin hazırladığı aylık okul gazetesi.';
    resimKoy(p, { manset: gazete.manset(), satranc: gazete.satranc(), karikatur: gazete.karikatur() });
    const cizgi = 'padding-top: 16px;\nborder-top: 1px solid var(--yazi);';
    koy(s.tasarim, [
      ['bolum', 'logo', { yatay: 'orta' }, { ic: 20, bosluk: 6 }, [['baslik', 'baslik1', { metin: 'Teneffüs', duzey: '1' }, { boyut: 176, satirYuk: 1 }], ['satir', 'kunye', { yatay: 'yay' }, { en: '100%', css: 'padding: 8px 0;\nborder-top: 4px solid var(--yazi);\nborder-bottom: 1px solid var(--yazi);' }, [['yazi', 'tarih', { metin: 'Bugün' }], ['yazi', null, { metin: 'Öğrencilerin gazetesi' }], ['yazi', null, { metin: 'Sayı 12, bedava' }]]]]],
      ['bolum', 'manset', { dizilim: 'izgara' }, { ic: 14, bosluk: 32 }, [
        ['kutu', 'bas', duz, { kapla: 2, bosluk: 16 }, [['resim', 'mansetResmi', { kaynak: R('manset'), alt: 'Yağmurda okul binası; oluktan inen su varilde birikip çiçekleri suluyor' }, { en: '100%' }], ['baslik', 'mansetBasligi', { metin: 'Çatıya yağan yağmur artık bahçeyi suluyor' }, { boyut: 48, satirYuk: 1.05 }], ['yazi', null, { metin: 'Sekizinci sınıflar oluğun ucuna eski bir varil bağladı. İlk yağmurda varil doldu, bahçedeki ayçiçekleri iki hafta musluk suyu görmedi.' }, { boyut: 20 }], ['baglanti', 'haberinDevami', { metin: 'Haberin devamı', adres: 'haber.html' }, { boyut: 20 }]]],
        ['kutu', 'kisalar', duz, { bosluk: 22 }, [['Kayıp eldivenler bulundu', 'Kayıp eşya dolabında on dört tek eldiven var. Hepsi sol el.'], ['Kütüphaneye uyku köşesi', 'İki minder geldi. Kural tek: horlayan kitap okur.'], ['Zil sesi değişiyor', 'Üç öneri arasından kuş sesi önde gidiyor. Oylama cuma günü.'], ['Kantinde yeni kural', 'Kendi bardağını getirene ayran indirimli.']].map(([b, y]) => ['kutu', null, duz, { bosluk: 6, css: cizgi }, [['baslik', null, { metin: b, duzey: '3' }], ['yazi', null, { metin: y }]]])]]],
      ['bolum', 'orta', { dizilim: 'izgara' }, { bosluk: 32 }, [
        ['kutu', 'spor', duz, { bosluk: 12, css: cizgi }, [['resim', 'satrancResmi', { kaynak: R('satranc'), alt: 'İki piyonun arasında duran at' }, { en: '100%' }], ['baslik', null, { metin: 'At, iki piyona bir ders verdi', duzey: '3' }], ['yazi', null, { metin: 'Satranç turnuvasında beşinci sınıftan Mert, finale kalan en küçük oyuncu oldu.' }]]],
        ['kutu', 'anket', duz, { bosluk: 16, css: cizgi }, [['baslik', null, { metin: 'Yemekhanede en çok ne seviliyor?', duzey: '3' }], ['yazi', null, { metin: '96 öğrenciye sorduk.' }], ['cubuk', 'anketGrafigi', { veriler: ['Köfte: 38', 'Makarna: 31', 'Mercimek çorbası: 19', 'Pırasa: 8'], birim: ' kişi', vurgu: 'Köfte' }]]],
        ['kutu', 'bilmece', duz, { bosluk: 12, css: cizgi }, [['baslik', null, { metin: 'Bilmece köşesi', duzey: '3' }], ['soru', null, { soru: 'Kendi susar, okuyanı konuşturur.', cevap: 'Kitap.' }], ['soru', null, { soru: 'Girerken boş, çıkarken dolu; sırtta gezer.', cevap: 'Okul çantası.' }], ['soru', null, { soru: 'Her gün yüzlerce kişi basar, hiç şikâyet etmez.', cevap: 'Merdiven.' }]]]]],
      ['bolum', 'cizgiBant', {}, { ic: 8 }, [['kutu', null, duz, { bosluk: 16, css: cizgi }, [['baslik', null, { metin: 'Kalem ile Silgi', duzey: '3' }], ['resim', 'karikaturResmi', { kaynak: R('karikatur'), alt: 'Kalem düz çizgi çizer, Silgi hapşırınca çizgi silinir, yeniden çizerler' }, { en: '100%' }]]]]],
      ['bolum', 'altBilgi', { dizilim: 'yanyana', yatay: 'yay' }, { ic: 30 }, [['yazi', null, { metin: 'Haberin varsa üçüncü kattaki kutuya bırak.' }], ['baglanti', 'basaDon', { metin: 'Başa dön', adres: '#sayfa' }]]],
    ]);
    bloklariKoy(s, [['olay_basla', {}, [YAZ('tarih', ['kod_deger', { K: 'new Date().toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })' }])]]]);
    const h = yeniSayfa(p, 'haber.html', 'Yağmur suyu haberi', [
      ['bolum', 'ust', { dizilim: 'yanyana', yatay: 'yay' }, { ic: 18, css: 'border-bottom: 1px solid var(--yazi);' }, [['baglanti', 'geri', { metin: 'Teneffüs', adres: 'index.html' }, { boyut: 28, css: `${BASLIK_YAZISI}\ntext-decoration: none;` }], ['satir', 'boyutlar', {}, { bosluk: 8 }, [['dugme', 'kucult', { metin: 'Yazıyı küçült', bicim: 'cizgili' }], ['dugme', 'buyut', { metin: 'Yazıyı büyüt', bicim: 'cizgili' }]]]]],
      ['bolum', 'haber', {}, { icEn: 760, bosluk: 22 }, [['baslik', 'baslik1', { metin: 'Çatıya yağan yağmur artık bahçeyi suluyor', duzey: '1' }, { boyut: 64, satirYuk: 1.02 }], ['yazi', 'yazan', { metin: 'Haber: Nil ve Umut, 6-B' }, { renk: 'var(--soluk)' }], ['resim', 'haberResmi', { kaynak: R('manset'), alt: 'Oluktan inen su varilde birikiyor' }, { en: '100%' }],
        ['yazi', 'haberMetni', { metin: 'Her şey bir su faturasıyla başladı. Okulun bahçesi yazın günde üç yüz litre su içiyordu. Sekizinci sınıflar bunu fen dersinde öğrenince çatıya baktı: aynı su yukarıdan bedava geliyordu.\n\nPlan basitti. Oluğun ucuna eski bir varil, varilin altına bir musluk, musluğa bir hortum. Uygulama o kadar basit olmadı. İlk varil devrildi, ikincisine yaprak doldu. Üçüncüsünün ağzına eski bir perdeden süzgeç dikildi.\n\nİlk sağanakta varil kırk dakikada doldu. Bahçedeki ayçiçekleri iki hafta boyunca musluk suyu görmedi ve hiçbiri şikâyet etmedi.\n\nSıradaki iş, varile bir seviye göstergesi yapmak. Robotik kulübü yardım sözü verdi.' }, { boyut: 21, satirYuk: 1.65 }],
        ['satir', 'begeni', {}, {}, [['dugme', 'sevdim', { metin: 'Bu haberi sevdim' }], ['yazi', 'sevenler', { metin: '' }]]]]],
    ]);
    const boyutla = (n) => [['deg_artir', { V: 'boyut', X: n }], ['deg_ayarla', { V: 'boyut', X: ['sinirla', { X: AL('boyut'), A: 16, B: 34 }] }], ['sayfa_olcu', { B: 'haberMetni', S: 'fontSize', X: AL('boyut') }], ['veri_sakla', { V: 'boyut' }]], say = YAZ('sevenler', BIRLES(AL('begeni'), ' kez sevdin'));
    bloklariKoy(h, [
      ['olay_basla', {}, [['veri_yukle', { V: 'boyut', X: 21 }], ['sayfa_olcu', { B: 'haberMetni', S: 'fontSize', X: AL('boyut') }], ['veri_yukle', { V: 'begeni', X: 0 }], EGER(ESIT(AL('begeni'), '>', 0), [say])]],
      TIKLA('buyut', ...boyutla(2)), TIKLA('kucult', ...boyutla(-2)),
      TIKLA('sevdim', ['deg_artir', { V: 'begeni', X: 1 }], ['veri_sakla', { V: 'begeni' }], say, ['sayfa_canlandir', { B: 'sevdim', H: 'buyut' }]),
      ['kod_css', { K: '#haberMetni::first-letter {\n  float: left;\n  padding: 9px 12px 0 0;\n  font: 400 108px/0.76 var(--baslik-yazitipi);\n  color: var(--ana);\n}' }],
    ]);
  } },

  /* ================================================================== DENEY DEFTERİ */
  { id: 'deney', ad: 'Deney defteri', aciklama: 'Soru, tahmin, malzeme, tablo ve grafikle bir fen deneyi.', kur(p) {
    temaKoy(p, { simge: '🧪', palet: 'ozel', renkler: { zemin: '#FCFDFF', yazi: '#2B2B33', ana: '#B3261E', vurgu: '#FFE16B' }, yazi: 'elyazisi', kose: 4, genislik: 1100 }); const s = p.sayfalar[0]; s.aciklama = 'Üç toprağın su tutma deneyi: tahmin, ölçüm ve sonuç.';
    resimKoy(p, { huniler: deney.huniler() });
    p.dosyalar['ek.css'] = '/* Defter sayfası: kareler ve kırmızı kenar çizgisi */\nbody {\n  font-size: 21px;\n  background-image: linear-gradient(#DCE7F3 1px, transparent 1px), linear-gradient(90deg, #DCE7F3 1px, transparent 1px);\n  background-size: 28px 28px;\n}\n.sayfa {\n  border-left: 2px solid #F2A9A3;\n  margin-left: clamp(14px, 5vw, 72px);\n}\n/* Fosforlu kalem */\n.fosfor {\n  background: linear-gradient(transparent 12%, var(--vurgu) 12% 88%, transparent 88%);\n}\n';
    koy(s.tasarim, [
      ['bolum', 'giris', {}, { bosluk: 14 }, [['yazi', 'sinif', { metin: '7-B, fen bilimleri. Deneyi yapanlar: Ela, Umut, Nisa' }], ['baslik', 'baslik1', { metin: 'Hangi toprak daha çok su tutar?', duzey: '1' }, { boyut: 104, satirYuk: 0.98 }], ['htmlParcasi', 'cevap', { kod: '<p><span class="fosfor">Kil. Döktüğümüz 200 mililitre suyun 160 mililitresini bırakmadı.</span></p>' }, { css: 'font-size: 32px;\nline-height: 1.3;' }]]],
      ['bolum', 'duzenek', {}, { ic: 10 }, [['resim', 'hunilerResmi', { kaynak: R('huniler'), alt: 'Üç hunide kum, bahçe toprağı ve kil; altlarındaki bardaklarda azalan miktarda su' }, { en: '100%' }]]],
      ['bolum', 'plan', { dizilim: 'izgara' }, { bosluk: 40 }, [
        ['kutu', null, duz, {}, [['baslik', null, { metin: 'Tahminimiz' }], ['yazi', null, { metin: 'Kum en az tutar, çünkü taneleri iri ve araları boş. Kil ile bahçe toprağı arasında anlaşamadık: iki oy kile, bir oy bahçeye.' }]]],
        ['kutu', null, duz, {}, [['baslik', null, { metin: 'Malzemeler' }], ['liste', 'malzemeler', { ogeler: ['3 huni, 3 ölçülü bardak', '3 kahve filtresi', 'Aynı ağırlıkta kum, kil, bahçe toprağı', '600 mililitre su', 'Kronometre'] }]]],
        ['kutu', null, duz, {}, [['baslik', null, { metin: 'Ne yaptık?' }], ['liste', 'yapilanlar', { sirali: true, ogeler: ['Filtreleri hunilere yerleştirdik.', 'Her huniye 250 gram toprak koyduk.', 'Üçüne de aynı anda 200 mililitre su döktük.', 'Her dakika bardaktaki suyu yazdık.'] }]]]]],
      ['bolum', 'sonuclar', { dizilim: 'izgara', sutun: 2 }, { bosluk: 48 }, [
        ['kutu', null, duz, { bosluk: 18 }, [['baslik', null, { metin: 'Ne ölçtük?' }], ['tablo', 'olcumler', { ad: 'On dakika sonra, mililitre', satirlar: [['Toprak', 'Bardağa geçen', 'Toprakta kalan'], ['Kum', '164', '36'], ['Bahçe toprağı', '104', '96'], ['Kil', '40', '160']], solBaslik: true }]]],
        ['kutu', null, duz, { bosluk: 18 }, [['baslik', null, { metin: 'Toprakta kalan su' }], ['cubuk', 'kalanSu', { veriler: ['Kil: 160', 'Bahçe toprağı: 96', 'Kum: 36'], birim: ' ml', encok: 200, vurgu: 'Kil' }]]]]],
      ['bolum', 'zaman', {}, { bosluk: 18 }, [['baslik', null, { metin: 'Su ne kadar hızlı geçti?' }], ['yazi', 'grafikYazisi', { metin: 'Bir toprak seç: grafik, bardağa geçen suyu dakika dakika çizer.' }], ['satir', 'secenekler', {}, {}, [['dugme', 'kumDugmesi', { metin: 'Kum', bicim: 'cizgili' }], ['dugme', 'bahceDugmesi', { metin: 'Bahçe toprağı', bicim: 'cizgili' }], ['dugme', 'kilDugmesi', { metin: 'Kil', bicim: 'cizgili' }]]], ['grafik', 'suzulme', { enaz: 0, encok: 200, adet: 11 }, { boy: '260px' }]]],
      ['bolum', 'son', { dizilim: 'izgara', sutun: 2 }, { bosluk: 48 }, [
        ['kutu', null, duz, {}, [['baslik', null, { metin: 'Ne öğrendik?' }], ['yazi', null, { metin: 'Taneler küçüldükçe aralarındaki boşluk daralıyor ve su yavaş geçiyor. Kil suyu tutuyor ama bitki için her zaman iyi değil: kökler havasız kalabilir. Bahçe toprağının karışık olmasının bir nedeni varmış.' }]]],
        ['kutu', null, duz, {}, [['baslik', null, { metin: 'Bir dahaki sefere' }], ['yazi', null, { metin: 'Toprakları önceden kurutacağız. Kil biraz nemliydi, belki sonucu değiştirdi. Bir de aynı deneyi ılık suyla deneyeceğiz.' }]]]]],
    ]);
    const ciz = (V, L) => ['her_oge', { L: LISTE(L), V, DO: [['sayfa_grafik', { B: 'suzulme', X: AL(V) }]] }];
    const VERI = { kum: ['Kum', [0, 70, 118, 142, 154, 160, 163, 164, 164, 164, 164]], bahce: ['Bahçe toprağı', [0, 22, 41, 58, 71, 82, 90, 96, 100, 103, 104]], kil: ['Kil', [0, 3, 7, 12, 17, 22, 27, 31, 35, 38, 40]] };
    bloklariKoy(s, [['olay_basla', {}, [ciz('olcum', VERI.kum[1])]], ...Object.entries(VERI).map(([k, [ad, l]]) => TIKLA(`${k}Dugmesi`, ['sayfa_grafik_bosalt', { B: 'suzulme' }], ciz('olcum', l), YAZ('grafikYazisi', `${ad}: on dakikada ${l.at(-1)} mililitre su bardağa geçti.`)))]);
  } },

  /* ================================================================== BULUŞ */
  { id: 'icat', ad: 'Buluş tanıtımı', aciklama: 'Susayınca söyleyen saksı: kaydırıcıyla ya da gerçek nem algılayıcısıyla çalışır.', kur(p) {
    temaKoy(p, { simge: '🪴', palet: 'ozel', renkler: { zemin: '#DDF3E8', yazi: '#12352B', ana: '#0B664B', vurgu: '#FF8A66' }, yazi: 'yuvarlak', kose: 22, genislik: 1160 }); const s = p.sayfalar[0]; s.aciklama = 'Toprağı kuruyunca haber veren saksının tanıtımı ve yapılışı.';
    resimKoy(p, { 'saksi-susuz': saksi.saksi('susuz'), 'saksi-mutlu': saksi.saksi('mutlu'), 'saksi-fazla': saksi.saksi('fazla'), devre: saksi.devre() });
    koy(s.tasarim, [
      ['bolum', 'kapak', { dizilim: 'izgara', sutun: 2, dikey: 'orta' }, { bosluk: 48 }, [
        ['kutu', 'kapakYazisi', duz, { bosluk: 22 }, [['baslik', 'baslik1', { metin: 'Susayınca söyleyen saksı', duzey: '1' }, { boyut: 96, satirYuk: 0.95, harfAra: -0.02 }], ['yazi', null, { metin: 'Yaz tatilinde sınıftaki beş çiçekten üçü kurudu. Kimse unutkan değildi, yalnızca kimse saksının ne istediğini bilmiyordu.' }, { boyut: 21 }], ['dugme', 'yapilisaGit', { metin: 'Nasıl yapılır?' }]]],
        ['kutu', 'canli', { cerceve: true, yatay: 'orta' }, { zemin: 'var(--yuzey)', kenar: 0, bosluk: 14 }, [['yazi', 'saksiSozu', { metin: 'Keyfim yerinde.' }, { boyut: 30, css: BASLIK_YAZISI }], ['resim', 'saksiResmi', { kaynak: R('saksi-mutlu'), alt: 'Duygusu toprağın nemine göre değişen saksı' }, { en: '62%' }], ['kaydirici', 'nemKaydirici', { etiket: 'Toprağın nemi (%)', enaz: 0, encok: 100, deger: 55 }, { en: '100%' }], ['kartDugmesi', 'kartDugmesi1', { yazi: 'Gerçek saksıya bağlan' }]]]]],
      ['bolum', 'yapilis', {}, { zemin: 'var(--yuzey)', bosluk: 30 }, [['baslik', 'yapilisBasligi', { metin: 'Üç parça, beş kablo' }, { boyut: 52 }], ['resim', 'devreResmi', { kaynak: R('devre'), alt: 'Saksıdaki nem algılayıcı kartın A0, 5V ve GND girişlerine; ışık 13 numaralı pine ve GND girişine bağlı' }, { en: '100%' }],
        ['izgara', 'nasil', {}, { bosluk: 32 }, [['Algılayıcı dinler', 'İki metal ucun arasından geçen akım, toprak ıslandıkça artar.'], ['Kart karar verir', 'Sayı otuzun altına düşerse toprak kurumuş demektir.'], ['Işık ve yüz söyler', 'Kırmızı ışık yanar, sayfadaki saksının dili dışarı çıkar.']].map(([b, y]) => ['kutu', null, duz, { bosluk: 8 }, [['baslik', null, { metin: b, duzey: '3' }], ['yazi', null, { metin: y }]]])]]],
      ['bolum', 'malzeme', { dizilim: 'izgara', sutun: 2 }, { bosluk: 48 }, [['kutu', null, duz, {}, [['baslik', 'malzemeBasligi', { metin: 'Neler gerekiyor?' }, { boyut: 52 }], ['yazi', null, { metin: 'Kabloları bağlarken kartın USB kablosu çekili olsun. Direnci atlama; ışığı o korur.' }, { boyut: 19 }]]], ['tablo', 'malzemeTablosu', { satirlar: [['Parça', 'Nereye?'], ['Nem algılayıcı', 'A0, 5V ve GND'], ['Kırmızı ışık (LED)', '13 ile GND arasına'], ['220 ohm direnç', 'Işık ile 13 arasına'], ['Arduino Uno', 'USB ile bilgisayara']] }]]],
      ['bolum', 'sorular', {}, { zemin: 'var(--yuzey)' }, [['baslik', 'soruBasligi', { metin: 'Sorulanlar' }, { boyut: 52 }], ['kutu', null, duz, { bosluk: 0 }, [['soru', null, { soru: 'Kartım yok, deneyebilir miyim?', cevap: 'Evet. Yukarıdaki kaydırıcıyı oynat; saksı aynı şekilde tepki verir.', acik: true }], ['soru', null, { soru: 'Kuru toprakta sayı büyüyor, neden?', cevap: 'Bazı algılayıcılar ters çalışır. Bloklarda, sayıyı 0 ile 100 arasına taşıyan blokta 0 ile 100\'ün yerini değiştir.' }], ['soru', null, { soru: 'Algılayıcı paslanır mı?', cevap: 'Sürekli elektrik verilirse evet. Biz ölçümü seyrek yapıp ucunu ayda bir siliyoruz.' }], ['soru', null, { soru: 'Kaktüste de çalışır mı?', cevap: 'Çalışır ama kaktüs hep susamış görünür. Onun sınırını onda bıraktık.' }]]]]],
      ['bolum', 'altBilgi', { dizilim: 'yanyana', yatay: 'yay' }, { ic: 28 }, [['yazi', null, { metin: 'Bilim şenliği, 8-A' }], ['baglanti', 'basaDon', { metin: 'Başa dön', adres: '#sayfa' }]]],
    ]);
    const hal = (soz, dosya, led) => [YAZ('saksiSozu', soz), ['sayfa_resim', { B: 'saksiResmi', X: ['sayfa_dosya', { D: R(dosya) }] }], ['kart_dijital', { PIN: '13', T: led ? 'ac' : 'kapat' }]];
    bloklariKoy(s, [
      ['olay_saniye', { SN: 0.5 }, [
        EGER(['kart_bagli'], [['deg_ayarla', { V: 'nem', X: ['yuvarla', { X: ['donustur', { V: ['kart_analog', { PIN: 'A0' }], A: 0, B: 1023, C: 0, D: 100 }], T: 'round' }] }], ['sayfa_deger_yap', { B: 'nemKaydirici', X: AL('nem') }]], [['deg_ayarla', { V: 'nem', X: ['sayfa_deger', { B: 'nemKaydirici' }] }]]),
        ['controls_if', { ek: { elseIfCount: 1, hasElse: true }, IF0: ESIT(AL('nem'), '<', 30), DO0: hal('Çok susadım!', 'saksi-susuz', true), IF1: ESIT(AL('nem'), '>', 80), DO1: hal('Dur, boğuluyorum!', 'saksi-fazla', false), ELSE: hal('Keyfim yerinde.', 'saksi-mutlu', false) }]]],
      TIKLA('yapilisaGit', ['sayfa_kaydir', { B: 'yapilis' }]),
    ]);
  } },

  /* ================================================================== BİLGİ YARIŞMASI */
  { id: 'yarisma', ad: 'Bilgi yarışması', aciklama: 'Altı soruluk oyun: sorular listede, puan değişkende durur.', kur(p) {
    temaKoy(p, { simge: '🪐', palet: 'gece', yazi: 'piksel', kose: 0, genislik: 980 }); const s = p.sayfalar[0]; s.aciklama = 'Gökyüzü üstüne altı soruluk yarışma.';
    resimKoy(p, { gezegenler: gokyuzu.gezegenler(), kupa: gokyuzu.kupa(), roket: gokyuzu.roket() });
    koy(s.tasarim, [
      ['bolum', 'acilis', { yatay: 'orta', dikey: 'orta' }, { enazBoy: '100vh', bosluk: 20 }, [['resim', 'gezegenResmi', { kaynak: R('gezegenler'), alt: 'Halkalı bir gezegen, Dünya, Mars ve Ay' }, { en: '100%' }], ['baslik', 'baslik1', { metin: 'Gökyüzü yarışması', duzey: '1' }, { boyut: 92 }], ['yazi', null, { metin: 'Altı soru. Acele yok, gökyüzü bekler.' }, { boyut: 22 }], ['dugme', 'baslaDugmesi', { metin: 'Başla' }, { boyut: 26, css: `${BASLIK_YAZISI}\npadding: 14px 40px;` }]]],
      ['bolum', 'oyun', { gizli: true, dikey: 'orta' }, { enazBoy: '100vh', bosluk: 24, icEn: 760 }, [['satir', 'durumSatiri', { yatay: 'yay' }, {}, [['yazi', 'soruNo', { metin: 'Soru 1' }, { boyut: 24, css: BASLIK_YAZISI }], ['yazi', 'puanYazisi', { metin: '0 doğru' }, { boyut: 24, renk: 'var(--ana)', css: BASLIK_YAZISI }]]], ['ilerleme', 'ilerlemeCubugu', { deger: 0, encok: 6 }], ['baslik', 'soruYazisi', { metin: 'Soru burada görünecek' }, { boyut: 46, css: 'min-height: 2.3em;' }], ['kutu', 'secenekler', duz, { bosluk: 12 }, [['sikA', 'A'], ['sikB', 'B'], ['sikC', 'C']].map(([ad, m]) => ['dugme', ad, { metin: m, bicim: 'cizgili' }, { en: '100%', boyut: 22, ic: 16 }])], ['yazi', 'aciklama', { metin: '' }, { boyut: 20, css: 'min-height: 3.2em;' }]]],
      ['bolum', 'bitis', { gizli: true, yatay: 'orta', dikey: 'orta' }, { enazBoy: '100vh', bosluk: 20 }, [['resim', 'kupaResmi', { kaynak: R('kupa'), alt: 'Kupa' }, { en: '240px' }], ['baslik', 'sonucYazisi', { metin: '6 sorudan 6 doğru' }, { boyut: 64 }], ['yazi', 'sonucAciklama', { metin: '' }, { boyut: 22 }], ['dugme', 'yenidenDugmesi', { metin: 'Bir daha oyna' }]]],
    ]);
    const S = [
      ['Güneş\'e en yakın gezegen hangisi?', 'Venüs', 'Merkür', 'Mars', 'B', 'Merkür, Güneş\'in çevresini 88 günde dolanır.'],
      ['Ay\'ın kendi ışığı var mı?', 'Var', 'Yok, Güneş\'ten yansıtır', 'Yalnızca dolunayda var', 'B', 'Gördüğümüz, Ay\'a çarpıp bize dönen güneş ışığı.'],
      ['Güneş ışığı Dünya\'ya yaklaşık kaç dakikada gelir?', '1 dakika', '8 dakika', '60 dakika', 'B', 'Güneş şimdi sönse, bunu 8 dakika sonra anlardık.'],
      ['Hangi gezegen neredeyse yan yatmış döner?', 'Uranüs', 'Satürn', 'Neptün', 'A', 'Uranüs\'ün ekseni 98 derece eğiktir; yuvarlanır gibi döner.'],
      ['Kutup Yıldızı hangi yönü gösterir?', 'Güney', 'Doğu', 'Kuzey', 'C', 'Yüzünü Kutup Yıldızı\'na dönersen kuzeye bakarsın.'],
      ['Yıldız kayması aslında nedir?', 'Düşen bir yıldız', 'Havada yanan küçük bir taş', 'Bozulan bir uydu', 'B', 'Çoğu bir kum tanesi kadardır; havaya hızla girince parlar.'],
    ], L = (V, i) => ['deg_ayarla', { V, X: LISTE(S.map((x) => x[i])) }], OGE = (V) => ['liste_al', { L: AL(V), N: AL('sira') }], CAGIR = (ad) => ['procedures_callnoreturn', { ek: { name: ad } }];
    bloklariKoy(s, [
      ['olay_basla', {}, [L('sorular', 0), L('aSikki', 1), L('bSikki', 2), L('cSikki', 3), L('dogrular', 4), L('aciklamalar', 5)]],
      TIKLA('baslaDugmesi', CAGIR('bastan başla')), TIKLA('yenidenDugmesi', CAGIR('bastan başla')),
      ['procedures_defnoreturn', { alan: { NAME: 'bastan başla' }, STACK: [['deg_ayarla', { V: 'sira', X: 0 }], ['deg_ayarla', { V: 'puan', X: 0 }], YAZ('puanYazisi', '0 doğru'), ['sayfa_gorunur', { B: 'acilis', T: 'gizle' }], ['sayfa_gorunur', { B: 'bitis', T: 'gizle' }], ['sayfa_gorunur', { B: 'oyun', T: 'goster' }], CAGIR('sıradaki soru')] }],
      ['procedures_defnoreturn', { alan: { NAME: 'sıradaki soru' }, STACK: [['deg_artir', { V: 'sira', X: 1 }], EGER(ESIT(AL('sira'), '>', ['liste_uzunluk', { L: AL('sorular') }]), [CAGIR('bitir')], [YAZ('soruNo', BIRLES('Soru ', AL('sira'))), YAZ('soruYazisi', OGE('sorular')), YAZ('sikA', OGE('aSikki')), YAZ('sikB', OGE('bSikki')), YAZ('sikC', OGE('cSikki')), YAZ('aciklama', ''), ['sayfa_canlandir', { B: 'soruYazisi', H: 'belir' }], ['deg_ayarla', { V: 'bekliyor', X: 1 }]])] }],
      ...['A', 'B', 'C'].map((h) => TIKLA(`sik${h}`, EGER(ESIT(AL('bekliyor'), '==', 1), [['deg_ayarla', { V: 'bekliyor', X: 0 }], EGER(ESIT(OGE('dogrular'), '==', h), [['deg_artir', { V: 'puan', X: 1 }], YAZ('puanYazisi', BIRLES(AL('puan'), ' doğru')), ['ses_efekt', { E: 'dogru' }], ['sayfa_canlandir', { B: `sik${h}`, H: 'zipla' }], YAZ('aciklama', BIRLES('Doğru! ', OGE('aciklamalar')))], [['ses_efekt', { E: 'yanlis' }], ['sayfa_canlandir', { B: `sik${h}`, H: 'salla' }], YAZ('aciklama', BIRLES('Olmadı. ', OGE('aciklamalar')))]), ['sayfa_deger_yap', { B: 'ilerlemeCubugu', X: AL('sira') }], ['bekle', { SN: 3 }], CAGIR('sıradaki soru')]))),
      ['procedures_defnoreturn', { alan: { NAME: 'bitir' }, STACK: [['sayfa_gorunur', { B: 'oyun', T: 'gizle' }], ['sayfa_gorunur', { B: 'bitis', T: 'goster' }], ['sayfa_deger_yap', { B: 'ilerlemeCubugu', X: 0 }], YAZ('sonucYazisi', BIRLES('6 sorudan ', AL('puan'), ' doğru')), EGER(ESIT(AL('puan'), '>', 4), [['sayfa_resim', { B: 'kupaResmi', X: ['sayfa_dosya', { D: R('kupa') }] }], YAZ('sonucAciklama', 'Gökyüzü senden sorulur.'), ['ses_efekt', { E: 'zil' }]], [['sayfa_resim', { B: 'kupaResmi', X: ['sayfa_dosya', { D: R('roket') }] }], YAZ('sonucAciklama', 'Bir tur daha at, yıldızlar yerinde duruyor.')])] }],
    ]);
  } },

  /* ================================================================== DALLANAN HİKÂYE */
  { id: 'hikaye', ad: 'Dallanan hikâye', aciklama: 'Altı sayfa, iki son. Okurun seçimleri ve bulduğu anahtar hikâyeyi değiştirir.', kur(p) {
    temaKoy(p, { simge: '🔦', palet: 'fener', yazi: 'kitap', kose: 6, genislik: 720 }); const s = p.sayfalar[0]; s.aciklama = 'Okurun seçimleriyle ilerleyen kısa bir hikâye.';
    resimKoy(p, { gece: fener.gece(), merdiven: fener.merdiven(), kayalik: fener.kayalik(), magara: fener.magara(), isik: fener.isik(), sabah: fener.sabah() });
    const sahne = (resim, icerik, boy = '60vh', ek = []) => [['bolum', 'sahne', { dikey: 'alt' }, { zemin: 'var(--yuzey)', zeminResim: R(resim), enazBoy: boy, icEn: 1180, ic: 36, ...(['gece', 'isik', 'sabah'].includes(resim) ? { css: 'background-position: 88% top;' } : {}) }, ek], ['bolum', 'metin', {}, { bosluk: 22 }, icerik]];
    const Y = (metin, ad = null) => ['yazi', ad, { metin }, { boyut: 21, satirYuk: 1.7 }], SEC = (...l) => ['satir', 'secimler', {}, { bosluk: 12 }, l.map(([ad, metin, oz = {}]) => ['dugme', ad, { metin, ...oz }])], GIT = (ad, S) => TIKLA(ad, ['sayfa_git', { S }]);
    koy(s.tasarim, sahne('gece', [Y('Fenerci Halit Usta altmış yıl boyunca bir gece bile şaşmadı. Güneş batar, ışık yanar, gemiler geçer. Bu akşam güneş battı. Işık yanmadı.'), Y('Evin penceresinden denize bakıyorsun. Uzakta küçük bir kayık feneri sallanıyor. Yanlış yöne, kayalıklara doğru.'), SEC(['kuleyeKos', 'Fenere koş'], ['kiyiyaIn', 'Kıyıya in', { bicim: 'cizgili' }])], '78vh', [['baslik', 'baslik1', { metin: 'Fenerdeki ışık', duzey: '1' }, { boyut: 128, satirYuk: 0.95, harfAra: -0.03, css: 'max-width: 5em;' }]]));
    bloklariKoy(s, [['olay_basla', {}, [['deg_ayarla', { V: 'anahtar', X: 0 }], ['veri_sakla', { V: 'anahtar' }]]], GIT('kuleyeKos', 'merdiven.html'), GIT('kiyiyaIn', 'kayalik.html')]);
    const m = yeniSayfa(p, 'merdiven.html', 'Merdiven', sahne('merdiven', [['baslik', 'baslik1', { metin: 'Yüz kırk iki basamak', duzey: '1' }, { boyut: 48 }], Y('Say ki yorulmayasın, derdi Halit Usta. Yüz kırk ikinci basamakta demir bir kapı var.'), Y('Kapı kilitli. Üstünde bir not: “Anahtarı suyun ışıdığı yere sakladım.”', 'kapiYazisi'), SEC(['kapiyiAc', 'Anahtarla kapıyı aç', { gizli: true }], ['geriDon', 'Kıyıya in', { bicim: 'cizgili' }])]));
    bloklariKoy(m, [['olay_basla', {}, [['veri_yukle', { V: 'anahtar', X: 0 }], EGER(ESIT(AL('anahtar'), '==', 1), [YAZ('kapiYazisi', 'Kapı kilitli ama avucundaki anahtar ılık. Deliğe tam oturuyor.'), ['sayfa_gorunur', { B: 'kapiyiAc', T: 'goster' }], ['sayfa_gorunur', { B: 'geriDon', T: 'gizle' }]])]], TIKLA('kapiyiAc', ['ses_efekt', { E: 'zil' }], ['bekle', { SN: 0.6 }], ['sayfa_git', { S: 'isik.html' }]), GIT('geriDon', 'kayalik.html')]);
    const k = yeniSayfa(p, 'kayalik.html', 'Kayalık', sahne('kayalik', [['baslik', 'baslik1', { metin: 'Kayaların dibinde', duzey: '1' }, { boyut: 48 }], Y('Rüzgâr sesini alıp götürüyor. Kayık yaklaşıyor; içindeki, elindeki lambayı sallayıp bir şeyler bağırıyor.'), Y('Solunda bir mağara ağzı var. İçinden belli belirsiz, yeşil bir ışık geliyor.'), SEC(['magarayaGir', 'Mağaraya gir'], ['seslen', 'Kayığa seslen', { bicim: 'cizgili' }])]));
    bloklariKoy(k, [GIT('magarayaGir', 'magara.html'), GIT('seslen', 'sabah.html')]);
    const g = yeniSayfa(p, 'magara.html', 'Mağara', sahne('magara', [['baslik', 'baslik1', { metin: 'Suyun ışıdığı yer', duzey: '1' }, { boyut: 48 }], Y('Adım attıkça su parlıyor. Binlerce küçük canlı, her dokunuşta yeşil bir kıvılcım çakıyor.'), Y('Ortadaki taşın üstünde pirinç bir anahtar duruyor.', 'anahtarYazisi'), SEC(['anahtariAl', 'Anahtarı al'], ['kuleyeDon', 'Fenere koş', { gizli: true }])]));
    bloklariKoy(g, [TIKLA('anahtariAl', ['deg_ayarla', { V: 'anahtar', X: 1 }], ['veri_sakla', { V: 'anahtar' }], ['ses_efekt', { E: 'zil' }], YAZ('anahtarYazisi', 'Anahtar avucunda. Ilık, sanki biri az önce bırakmış.'), ['sayfa_gorunur', { B: 'anahtariAl', T: 'gizle' }], ['sayfa_gorunur', { B: 'kuleyeDon', T: 'goster' }]), GIT('kuleyeDon', 'merdiven.html')]);
    const i = yeniSayfa(p, 'isik.html', 'Işık', sahne('isik', [['baslik', 'baslik1', { metin: 'Işık yandı', duzey: '1' }, { boyut: 48 }], Y('Kibriti çakıyorsun. Fitil önce nazlanıyor, sonra tutuşuyor. Dev mercek dönmeye başlıyor ve ışık denizin üstünde uzun bir yol açıyor.'), Y('Kayık döndü. Sabah kapıyı çalan, elinde bir torba portakalla Halit Usta\'ydı: “Fırtınada kolumu incittim. Baktım ışık yanıyor. Demek yeni fenerci bulunmuş.”'), Y('Bu, iki sondan biri. Ötekini bulmak için kıyıda kalmayı dene.'), SEC(['bastan', 'Baştan oku'])]));
    const b = yeniSayfa(p, 'sabah.html', 'Sabah', sahne('sabah', [['baslik', 'baslik1', { metin: 'Sesin ışık oldu', duzey: '1' }, { boyut: 48 }], Y('Bütün gece bağırdın: “Sola! Biraz daha sola!” Sesin kısıldı, kayık kayalara değmeden koya girdi.'), Y('Güneş doğarken kayıktan inen kız elini uzattı. “Işık yoktu,” dedi, “ama seni duydum.” Fener ertesi gece yandı. Yanında iki fenerci vardı.'), Y('Bu, iki sondan biri. Ötekini bulmak için mağaraya gir.'), SEC(['bastan', 'Baştan oku'])]));
    for (const x of [i, b]) bloklariKoy(x, [GIT('bastan', 'index.html')]);
  } },

  /* ================================================================== KİŞİSEL SİTE */
  { id: 'kisisel', ad: 'Kişisel site', aciklama: 'İki sayfalık ilk site: menü, tanıtım, kutular, form.', kur(p) {
    const s = p.sayfalar[0]; temaKoy(p, { simge: '👋', palet: 'cini', yazi: 'yuvarlak' });
    bolumKoy(s.tasarim, 'Menü', 'Karşılama', 'Üç kutu', 'İletişim formu', 'Alt bilgi');
    const h = sayfaYap('hakkimda.html', 'Hakkımda'); p.sayfalar.push(h); bolumKoy(h.tasarim, 'Menü', 'Sorular', 'Alt bilgi');
    M.bul(h.tasarim, 'baslik1').oz.duzey = '1';
    const l = [...M.gez(s.tasarim)].map(([d]) => d); l.find((d) => d.tur === 'dugme').ad = 'projelerDugmesi'; l.find((d) => d.oz.metin === 'Neler var?').ad = 'projeler';
    bloklariKoy(s, [
      TIKLA('gonder', ['sayfa_mesaj', { X: BIRLES('Merhaba ', ['sayfa_deger', { B: 'adKutusu' }], ', yazdığın için teşekkürler!') }]),
      TIKLA('projelerDugmesi', ['kod_js', { K: 'projeler.scrollIntoView({ behavior: "smooth" });' }]),
    ]);
  } },
];
