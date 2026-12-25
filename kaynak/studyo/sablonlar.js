// Kamera ve kart projeleri. Her biri çalışır durumda açılır; öğrenci parçalarını değiştirerek öğrenir. Hazır siteler: siteler.js
import { projeYap } from './proje.js';
import * as M from '../tasarim/model.js';
import { koy, bloklariKoy } from './kisayazim.js';
import { SITELER } from './siteler.js';
import { Kukla } from './kukla.js';
import { vucutOzelligi } from '../calisma/ogren.js';

/** Çoğu şablonun iskeleti: solda kamera, sağda başlık, açıklama ve ek parçalar. */
const kameraSayfasi = (baslik, yazi, ekler, kamera = {}) => [['bolum', 'giris', { dizilim: 'izgara', sutun: 2 }, {}, [['kamera', 'kamera1', kamera], ['kutu', 'panel', { cerceve: false }, {}, [['baslik', 'baslik1', { metin: baslik, duzey: '1' }, { boyut: 38 }], ['yazi', 'durum', { metin: yazi }, { boyut: 19 }], ...ekler]]]]];

/** Kukladan örnek toplar: "Zafer" pozu, küçük farklarla. */
function kukladanOrnek(ayarla, adet = 18) {
  const k = new Kukla(), l = [];
  for (let i = 0; i < adet; i++) { k.sifirla(); ayarla(k.d, Math.sin(i * 1.7), Math.cos(i * 2.3)); const s = k.kare(0, new Set(['vucut'])); const o = vucutOzelligi(s.vucutlar[0].noktalar, s.oran, true); if (o) l.push(o); }
  return l;
}

export { SITELER };
export const SABLONLAR = [
  { id: 'poz-led', ad: 'Poz ile ışık', aciklama: 'İki kolunu kaldırınca ışık yanar, indirince söner.', halkalar: ['vücut', 'kart'], kur(p) {
    const s = p.sayfalar[0];
    koy(s.tasarim, kameraSayfasi('Kolunu kaldır, ışık yansın', 'Kamerayı aç ve iki kolunu yukarı kaldır.', [['simge', 'ampul', { metin: '💡', anlam: 'ışık' }, { boyut: 90, css: 'opacity: 0.25;' }], ['kartDugmesi', 'kartDugmesi1']]));
    bloklariKoy(s, [
      ['poz_olunca', { P: 'kollarYukarida', T: 'olunca' }, [['kart_dijital', { PIN: '13', T: 'ac' }], ['sayfa_olcu', { B: 'ampul', S: 'saydam', X: 100 }], ['sayfa_yaz', { B: 'durum', X: 'Işık açık' }], ['ses_efekt', { E: 'bip' }]]],
      ['poz_olunca', { P: 'kollarYukarida', T: 'bitince' }, [['kart_dijital', { PIN: '13', T: 'kapat' }], ['sayfa_olcu', { B: 'ampul', S: 'saydam', X: 25 }], ['sayfa_yaz', { B: 'durum', X: 'Işık kapalı' }]]],
    ]);
  } },
  { id: 'el-servo', ad: 'Elinle servo', aciklama: 'Parmaklarının açıklığı servo motorun açısı olur.', halkalar: ['el', 'kart'], kur(p) {
    const s = p.sayfalar[0];
    koy(s.tasarim, kameraSayfasi('Parmağın açısı, motorun açısı', 'Başparmağınla işaret parmağını aç, kapat.', [['gosterge', 'aciGostergesi', { deger: 0, encok: 180, birim: 'derece' }], ['kartDugmesi', 'kartDugmesi1']]));
    bloklariKoy(s, [['kam_kare', {}, [
      ['deg_ayarla', { V: 'aci', X: ['yuvarla', { X: ['donustur', { V: ['el_cimdik', { T: 'herhangi' }], A: 0, B: 100, C: 0, D: 180 }], T: 'round' }] }],
      ['kart_servo', { PIN: '9', X: ['deg_al', { V: 'aci' }] }], ['sayfa_deger_yap', { B: 'aciGostergesi', X: ['deg_al', { V: 'aci' }] }]]]]);
  } },
  { id: 'piyano', ad: 'Parmak piyanosu', aciklama: 'Her el işareti bir nota; kartta buzzer, bilgisayarda hoparlör çalar.', halkalar: ['el', 'ses', 'kart'], kur(p) {
    const s = p.sayfalar[0];
    koy(s.tasarim, kameraSayfasi('Elinle çal', 'Yumruk, bir, iki, üç, açık el: beş işaret, beş nota.', [['baslik', 'notaYazisi', { metin: '♪', duzey: '2' }, { boyut: 96, renk: 'var(--ana)' }], ['kartDugmesi', 'kartDugmesi1']]));
    bloklariKoy(s, [['yumruk', 'Do'], ['bir', 'Re'], ['iki', 'Mi'], ['uc', 'Fa'], ['acikEl', 'Sol']].map(([i, n]) => ['el_isaret', { T: 'herhangi', P: i, O: 'olunca' }, [['ses_nota', { N: n, S: 0.4 }], ['kart_nota', { PIN: '8', N: n, S: 0.4 }], ['sayfa_yaz', { B: 'notaYazisi', X: n }], ['sayfa_canlandir', { B: 'notaYazisi', H: 'zipla' }]]]));
  } },
  { id: 'gulumse', ad: 'Gülümse, çeksin', aciklama: 'Başına şapka takar; gülümseyince fotoğrafını çeker.', halkalar: ['yüz', 'sayfa'], kur(p) {
    const s = p.sayfalar[0];
    koy(s.tasarim, kameraSayfasi('Gülümse', 'Gülümseyince fotoğraf çekilir. Fotoğraf yalnızca bu sayfada durur.', [['ilerleme', 'gulumsemeCubugu', { deger: 0 }], ['resim', 'foto', { alt: 'Çekilen fotoğraf' }, { en: '100%' }]], { iskelet: false }));
    bloklariKoy(s, [
      ['kam_kare', {}, [['kam_simge', { M: '🎩', N: 'basUstu', S: 130 }], ['sayfa_deger_yap', { B: 'gulumsemeCubugu', X: ['yuz_ifade', { I: 'gulumseme' }] }]]],
      ['yuz_ifade_olunca', { I: 'gulumseme', S: 60 }, [['ses_efekt', { E: 'zil' }], ['kam_foto', { B: 'foto' }], ['sayfa_canlandir', { B: 'foto', H: 'parla' }]]],
    ]);
  } },
  { id: 'nesne', ad: 'Gördüğünü söyle', aciklama: 'Kameraya gösterdiğin eşyanın adını yazar ve okur.', halkalar: ['nesne', 'ses'], kur(p) {
    const s = p.sayfalar[0];
    koy(s.tasarim, kameraSayfasi('Bana bir şey göster', 'Bardak, kitap ya da telefon tut.', [['liste', 'gorulenler', { ogeler: [] }, { boyut: 20 }], ['dugme', 'temizle', { metin: 'Listeyi temizle', bicim: 'cizgili' }]]));
    bloklariKoy(s, [
      ...[['cup', 'Bardak'], ['book', 'Kitap'], ['cell phone', 'Telefon']].map(([n, ad]) => ['nes_olay', { N: n, T: 'gorununce' }, [['sayfa_yaz', { B: 'durum', X: `${ad} görüyorum` }], ['sayfa_liste_ekle', { B: 'gorulenler', X: ad }], ['ses_konus', { X: `${ad} görüyorum` }]]]),
      ['olay_bilesen', { B: 'temizle', O: 'click' }, [['sayfa_liste_temizle', { B: 'gorulenler' }]]],
    ]);
  } },
  { id: 'cizim', ad: 'Havada çizim', aciklama: 'İşaret parmağın kalem olur, yumruk kâğıdı temizler.', halkalar: ['el', 'çizim'], kur(p) {
    const s = p.sayfalar[0];
    koy(s.tasarim, [['bolum', 'giris', { dizilim: 'izgara', sutun: 2 }, {}, [['kutu', 'panel', { cerceve: false }, {}, [['baslik', 'baslik1', { metin: 'Havaya çiz', duzey: '1' }, { boyut: 38 }], ['yazi', 'durum', { metin: 'Yalnızca işaret parmağını kaldır ve çiz. İki parmak rengi değiştirir, yumruk siler.' }], ['kamera', 'kamera1', { goruntu: 'karanlik' }]]], ['tuval', 'kagit', { oran: '800x600' }]]]]);
    bloklariKoy(s, [
      ['olay_basla', {}, [['deg_ayarla', { V: 'kalemRengi', X: ['renk', { C: '#3048F0' }] }]]],
      ['kam_kare', {}, [['controls_if', { ek: { hasElse: true }, IF0: ['el_isaret_mi', { T: 'herhangi', P: 'bir' }], DO0: [['ciz_kalem', { B: 'kagit', X: ['el_nokta', { T: 'herhangi', N: 'isaretUcu', E: 'x' }], Y: ['el_nokta', { T: 'herhangi', N: 'isaretUcu', E: 'y' }], C: ['deg_al', { V: 'kalemRengi' }], S: 1.5 }]], ELSE: [['ciz_kaldir', { B: 'kagit' }]] }]]],
      ['el_isaret', { T: 'herhangi', P: 'iki', O: 'olunca' }, [['deg_ayarla', { V: 'kalemRengi', X: ['renk_rastgele'] }], ['sayfa_stil', { B: 'baslik1', S: 'color', X: ['deg_al', { V: 'kalemRengi' }] }]]],
      ['el_isaret', { T: 'herhangi', P: 'yumruk', O: 'olunca' }, [['ciz_temizle', { B: 'kagit' }]]],
    ]);
  } },
  { id: 'yildiz', ad: 'Yıldız yakala', aciklama: 'Sağa sola yürüyerek oynanan oyun. Hız, elle yazılan bir kodla artar.', halkalar: ['vücut', 'oyun'], kur(p) {
    const s = p.sayfalar[0]; p.tema = { ...p.tema, palet: 'gece' };
    koy(s.tasarim, [['bolum', 'giris', { dizilim: 'izgara', sutun: 3 }, { ic: 24, icEn: 1800 }, [
      ['kutu', 'panel', { cerceve: false }, {}, [['baslik', 'baslik1', { metin: 'Yıldız yakala', duzey: '1' }, { boyut: 38 }], ['yazi', 'durum', { metin: 'Kamerayı aç, sepeti burnunla yönlendir.' }], ['baslik', 'puanYazisi', { metin: 'Puan: 0' }], ['kamera', 'kamera1', { goruntu: 'karanlik' }]]],
      ['sahne', 'sahne1', { oran: '4/3' }, { css: 'grid-column: span 2;' }, [['simge', 'yildiz', { metin: '⭐', yer: { x: 45, y: 0, w: 10, h: 14 } }], ['simge', 'sepet', { metin: '🧺', yer: { x: 43, y: 82, w: 14, h: 18 } }, { boyut: 100 }]]]]]]);
    bloklariKoy(s, [
      ['kam_kare', {}, [['sahne_git', { B: 'sepet', X: ['vuc_nokta', { N: 'burun', E: 'x' }], Y: 90 }]]],
      ['olay_kare', {}, [
        ['deg_ayarla', { V: 'hiz', X: ['kod_deger', { K: 'Math.min(0.5 + puan * 0.05, 2)' }] }], ['sahne_ilerle', { B: 'yildiz', E: 'y', X: ['deg_al', { V: 'hiz' }] }],
        ['controls_if', { IF0: ['sahne_degiyor', { A: 'yildiz', B: 'sepet' }], DO0: [['deg_artir', { V: 'puan', X: 1 }], ['ses_efekt', { E: 'dogru' }], ['sayfa_yaz', { B: 'puanYazisi', X: ['birlestir', { A: 'Puan: ', B: ['deg_al', { V: 'puan' }] }] }], ['sahne_git', { B: 'yildiz', X: ['rastgele', { A: 10, B: 90 }], Y: 7 }]] }],
        ['controls_if', { IF0: ['karsilastir', { A: ['sahne_konum', { B: 'yildiz', E: 'y' }], OP: '>', B: 100 }], DO0: [['sahne_git', { B: 'yildiz', X: ['rastgele', { A: 10, B: 90 }], Y: 7 }]] }]]],
    ]);
  } },
  { id: 'panel', ad: 'Kartın kumandası', aciklama: 'Kaydırıcı ışığı ayarlar; karttaki düğme ve sensör sayfada görünür.', halkalar: ['sayfa', 'kart'], kur(p) {
    const s = p.sayfalar[0];
    koy(s.tasarim, [['bolum', 'giris', {}, {}, [['baslik', 'baslik1', { metin: 'Kartın kumandası', duzey: '1' }], ['kartDugmesi', 'kartDugmesi1'], ['izgara', 'kutular', { sutun: 2 }, {}, [
      ['kutu', 'isikKutusu', { cerceve: true }, {}, [['baslik', 'baslik2', { metin: 'Işık', duzey: '3' }], ['kaydirici', 'parlaklik', { etiket: 'Parlaklık (%)', encok: 100, deger: 0 }], ['yazi', 'dugmeDurumu', { metin: 'Karttaki düğme: bırakıldı' }]]],
      ['kutu', 'sensorKutusu', { cerceve: true }, {}, [['baslik', 'baslik3', { metin: 'Sensör', duzey: '3' }], ['gosterge', 'sensor', { deger: 0, encok: 1023 }], ['grafik', 'gecmis', { enaz: 0, encok: 1023 }]]]]]]]]);
    bloklariKoy(s, [
      ['olay_bilesen', { B: 'parlaklik', O: 'input' }, [['kart_parlaklik', { PIN: '9', X: ['sayfa_deger', { B: 'parlaklik' }] }]]],
      ['kart_dugme', { PIN: '2', T: 'basilinca' }, [['sayfa_yaz', { B: 'dugmeDurumu', X: 'Karttaki düğme: basılı' }], ['kart_dijital', { PIN: '13', T: 'ac' }]]], ['kart_dugme', { PIN: '2', T: 'birakilinca' }, [['sayfa_yaz', { B: 'dugmeDurumu', X: 'Karttaki düğme: bırakıldı' }], ['kart_dijital', { PIN: '13', T: 'kapat' }]]],
      ['olay_saniye', { SN: 0.2 }, [['deg_ayarla', { V: 'olcum', X: ['kart_analog', { PIN: 'A0' }] }], ['sayfa_deger_yap', { B: 'sensor', X: ['deg_al', { V: 'olcum' }] }], ['sayfa_grafik', { B: 'gecmis', X: ['deg_al', { V: 'olcum' }] }]]],
    ]);
  } },
  { id: 'ogret', ad: 'Kendi pozunu öğret', aciklama: 'Bilgisayara yeni bir poz tanıt; tanıyınca alkış alırsın.', halkalar: ['vücut', 'öğretme'], sekme: 'ogret', kur(p) {
    const s = p.sayfalar[0];
    p.pozlar.vucut = [{ ad: 'Zafer', ornekler: kukladanOrnek((d, a, b) => { d.sag = [140 + a * 8, 6 + b * 6]; d.sol = [140 + b * 8, 6 + a * 6]; d.egim = a * 3; }) }, { ad: 'Boş duruş', ornekler: kukladanOrnek((d, a, b) => { d.sag = [14 + a * 9, 6 + b * 6]; d.sol = [14 + b * 9, 6 + a * 6]; d.egim = b * 3; }) }];
    koy(s.tasarim, kameraSayfasi('Pozunu yap', 'Kollarını V harfi gibi aç.', [['simge', 'madalya', { metin: '🏆', gizli: true }, { boyut: 110 }], ['baslik', 'benzerlik', { metin: 'Benzerlik: %0', duzey: '3' }]]));
    bloklariKoy(s, [
      ['poz_olunca', { P: 'Zafer', T: 'olunca' }, [['sayfa_yaz', { B: 'durum', X: 'Zafer!' }], ['sayfa_gorunur', { B: 'madalya', T: 'goster' }], ['sayfa_canlandir', { B: 'madalya', H: 'zipla' }], ['ses_efekt', { E: 'dogru' }], ['kart_dijital', { PIN: '13', T: 'ac' }]]],
      ['poz_olunca', { P: 'Zafer', T: 'bitince' }, [['sayfa_yaz', { B: 'durum', X: 'Kollarını V harfi gibi aç.' }], ['sayfa_gorunur', { B: 'madalya', T: 'gizle' }], ['kart_dijital', { PIN: '13', T: 'kapat' }]]],
      ['kam_kare', {}, [['sayfa_yaz', { B: 'benzerlik', X: ['birlestir', { A: 'Benzerlik: %', B: ['poz_guven'] }] }]]],
    ]);
    M.ekle(s.tasarim, M.yeni(s.tasarim, 'kartDugmesi'), 'panel');
  } },
];
export const bosProje = (ad) => projeYap(ad);
export function sablondan(id, ad = null) { const s = [...SITELER, ...SABLONLAR].find((x) => x.id === id), p = projeYap(ad || s.ad); s.kur(p); p.sayfalar[0].baslik = p.ad; return p; }
