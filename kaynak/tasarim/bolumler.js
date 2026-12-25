// Hazır bölümler: sürükleyip bırakınca sayfaya dolu bir bölüm ekler. Adlar eklenirken kendiliğinden verilir.
// Bazıları bloklarıyla gelir: bloklar(ad, v) blokları kısaca yazar; ad('sayac') bileşenin bu sayfadaki adını, v('puan') boş bir değişken adını verir.
const b = (tur, oz = {}, ek = {}) => ({ tur, oz, ...ek });
const kap = (tur, oz, cocuklar, stil = {}, ek = {}) => ({ tur, oz, stil, cocuklar, ...ek });
const h2 = (metin) => b('baslik', { metin });
const h3 = (metin) => b('baslik', { metin, duzey: '3' });
const p = (metin, stil = {}) => b('yazi', { metin }, { stil });
const BASLIK_YAZISI = 'font-family: var(--baslik-yazitipi);\nfont-weight: var(--baslik-kalinlik);';

export const BOLUM_GRUPLARI = ['Başlangıç', 'İçerik', 'Görsel', 'Etkileşimli', 'Bitiş'];

/* Küçük resim: "tür x y en boy" parçaları. z zemin, b başlık, a yazı, g görsel, d düğme, k kutu, o daire, n sayı */
export function minik(tanim) {
  const R = { z: '#C9D0FB', b: '#1B1A3D', a: '#9C9BB8', g: '#8FA0F7', d: '#FFC53D', k: '#FFFFFF', o: '#8FA0F7', n: '#3048F0' };
  return `<svg viewBox="0 0 72 44" width="72" height="44"><rect width="72" height="44" rx="4" fill="#E9ECF8"/>${tanim.split('|').map((t) => { const [k, x, y, w, h] = t.split(' '); return k === 'o' ? `<circle cx="${x}" cy="${y}" r="${w}" fill="${R.o}"/>` : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${k === 'z' ? 0 : 1.2}" fill="${R[k]}"${k === 'k' ? ' stroke="#C3C8E2" stroke-width=".8"' : ''}/>`; }).join('')}</svg>`;
}

export const HAZIR_BOLUMLER = [
  /* ---------------------------------------------------------------- başlangıç */
  { grup: 'Başlangıç', ad: 'Menü', aciklama: 'Site adı ve sayfa bağlantıları; üstte sabit kalır', minik: 'k 0 14 72 14|b 6 19 16 4|a 40 20 11 2.500|a 55 20 11 2.500', parca: kap('bolum', { dizilim: 'yanyana', yatay: 'yay', sabit: true }, [
    b('yazi', { metin: 'Sitemin adı' }, { stil: { kalin: '800', boyut: 20 } }),
    kap('satir', {}, [b('baglanti', { metin: 'Ana sayfa', adres: 'index.html' }), b('baglanti', { metin: 'Hakkımda', adres: 'hakkimda.html' })], { bosluk: 22 }),
  ], { ic: 18, zemin: 'var(--yuzey)' }) },
  { grup: 'Başlangıç', ad: 'Karşılama', aciklama: 'Renkli zeminde büyük başlık, kısa yazı ve düğme', minik: 'z 0 0 72 44|b 8 10 40 6|a 8 20 30 2.500|d 8 28 16 7', parca: kap('bolum', {}, [
    b('baslik', { metin: 'Merhaba, burası benim sayfam', duzey: '1' }),
    b('yazi', { metin: 'Ne yaptığını ve neden yaptığını iki cümleyle anlat.' }, { stil: { boyut: 20 } }),
    b('dugme', { metin: 'Projelerime bak', bicim: 'vurgulu' }),
  ], { zemin: 'var(--ana)', renk: 'var(--ana-yazi)' }) },
  { grup: 'Başlangıç', ad: 'Resimli karşılama', aciklama: 'Solda yazı, sağda büyük resim', minik: 'b 6 11 26 5|a 6 20 22 2.500|a 6 24 18 2.500|d 6 31 13 6|g 39 6 27 32', parca: kap('bolum', { dizilim: 'izgara', sutun: 2, dikey: 'orta' }, [
    kap('kutu', { cerceve: false }, [b('baslik', { metin: 'Bir cümlede ne yaptığın', duzey: '1' }), p('Ziyaretçi ilk burayı okur. Kim için, ne işe yaradığını söyle.', { boyut: 19 }), b('dugme', { metin: 'Nasıl çalışıyor?' })], { bosluk: 20 }),
    b('resim', { alt: 'Projenin fotoğrafı', sigdir: 'cover' }, { stil: { en: '100%', boy: '380px' } }),
  ], { bosluk: 40 }) },
  { grup: 'Başlangıç', ad: 'Afiş başlığı', aciklama: 'Ekranı dolduran dev başlık, altta tarih ve yer', minik: 'z 0 0 72 44|b 6 8 52 9|b 6 19 38 9|a 6 36 20 2.500|a 46 36 20 2.500', parca: kap('bolum', { dikey: 'yay' }, [
    b('baslik', { metin: 'Büyük bir gün', duzey: '1' }, { stil: { boyut: 150, satirYuk: 0.95, harfAra: -0.02 } }),
    kap('satir', { yatay: 'yay' }, [p('12 Mart Cumartesi, 14.00', { boyut: 22, kalin: '600' }), p('Okulun bahçesi', { boyut: 22, kalin: '600' })]),
  ], { zemin: 'var(--ana)', renk: 'var(--ana-yazi)', enazBoy: '80vh' }) },
  { grup: 'Başlangıç', ad: 'Duyuru şeridi', aciklama: 'İnce, dikkat çeken tek satır', minik: 'd 0 16 72 12|b 10 20.500 34 3|b 50 20.500 12 3', parca: kap('bolum', { dizilim: 'yanyana', yatay: 'orta' }, [
    p('Kayıtlar cuma günü bitiyor.', { kalin: '600' }), b('baglanti', { metin: 'Kaydol', adres: '#sayfa' }, { stil: { renk: 'var(--vurgu-yazi)' } }),
  ], { ic: 14, zemin: 'var(--vurgu)', renk: 'var(--vurgu-yazi)' }) },

  /* ---------------------------------------------------------------- içerik */
  { grup: 'İçerik', ad: 'Resim ve yazı', aciklama: 'Bir resmin yanında açıklaması', minik: 'g 5 7 28 30|b 39 10 22 4|a 39 18 27 2.500|a 39 23 27 2.500|a 39 28 18 2.500', parca: kap('bolum', { dizilim: 'izgara', sutun: 2, dikey: 'orta' }, [
    b('resim', { alt: 'Konuyu gösteren resim', sigdir: 'cover' }, { stil: { en: '100%', boy: '320px' } }),
    kap('kutu', { cerceve: false }, [h2('Bir konu, bir resim'), p('Resimde ne olduğunu ve neden önemli olduğunu anlat. Kısa cümleler daha kolay okunur.')]),
  ], { bosluk: 40 }) },
  { grup: 'İçerik', ad: 'Üç kutu', aciklama: 'Yan yana üç bilgi kutusu', minik: 'b 26 5 20 4|k 5 14 19 24|k 27 14 19 24|k 49 14 18 24|o 11 20 2.500|o 33 20 2.500|o 55 20 2.500', parca: kap('bolum', {}, [
    h2('Neler var?'),
    kap('izgara', {}, [['🎨', 'Çizim', 'Kısa bir açıklama.'], ['🤖', 'Robotik', 'Kısa bir açıklama.'], ['📷', 'Fotoğraf', 'Kısa bir açıklama.']].map(([s, h, y]) => kap('kutu', { cerceve: true }, [b('simge', { metin: s }), h3(h), p(y)]))),
  ]) },
  { grup: 'İçerik', ad: 'Adımlar', aciklama: 'Sırayla yapılacak işler, numaralı', minik: 'b 5 5 24 4|n 5 15 5 8|a 5 27 17 2.500|a 5 31 13 2.500|n 27 15 5 8|a 27 27 17 2.500|a 27 31 13 2.500|n 49 15 5 8|a 49 27 17 2.500|a 49 31 13 2.500', parca: kap('bolum', {}, [
    h2('Nasıl yapılır?'),
    kap('izgara', {}, [['1', 'Hazırla', 'Malzemeleri masaya diz ve listeyi kontrol et.'], ['2', 'Kur', 'Parçaları resimdeki sırayla birleştir.'], ['3', 'Dene', 'Çalıştır, sonucu yaz, bir şeyi değiştirip yeniden dene.']].map(([n, h, y]) => kap('kutu', { cerceve: false }, [b('yazi', { metin: n }, { stil: { boyut: 64, renk: 'var(--ana)', satirYuk: 1, css: BASLIK_YAZISI } }), h3(h), p(y)], { bosluk: 8 })), { bosluk: 32 }),
  ]) },
  { grup: 'İçerik', ad: 'Zaman çizelgesi', aciklama: 'Tarih sırasıyla olaylar', minik: 'n 10 5 1.500 34|o 10.700 9 3|b 18 7 10 3|a 32 7 32 2.500|o 10.700 22 3|b 18 20 10 3|a 32 20 28 2.500|o 10.700 35 3|b 18 33 10 3|a 32 33 30 2.500', parca: kap('bolum', {}, [
    h2('Buraya nasıl geldik?'),
    kap('kutu', { cerceve: false }, [['2024', 'Fikir doğdu', 'Üç arkadaş, boş bir sınıf ve bir kutu malzeme.'], ['2025', 'İlk deneme', 'Çalışmadı. Neyi değiştireceğimizi öğrendik.'], ['2026', 'Bugün', 'Artık herkes kullanabiliyor.']].map(([t, h, y]) => kap('kutu', { cerceve: false }, [b('yazi', { metin: t }, { stil: { kalin: '800', renk: 'var(--ana)' } }), h3(h), p(y)], { bosluk: 4, css: 'padding-left: 28px;\nborder-left: 3px solid var(--ana);' })), { bosluk: 28 }),
  ]) },
  { grup: 'İçerik', ad: 'Program', aciklama: 'Gün ve saat tablosu', minik: 'b 5 5 22 4|b 5 14 14 2.500|b 25 14 14 2.500|b 46 14 18 2.500|n 5 18.500 62 .800|a 5 22 12 2.500|a 25 22 10 2.500|a 46 22 20 2.500|a 5 29 12 2.500|a 25 29 10 2.500|a 46 29 16 2.500|a 5 36 12 2.500|a 25 36 10 2.500|a 46 36 19 2.500', parca: kap('bolum', {}, [
    h2('Haftalık program'), b('tablo', { satirlar: [['Gün', 'Saat', 'Ne yapıyoruz?'], ['Salı', '15.30', 'Tasarım ve eskiz'], ['Çarşamba', '15.30', 'Yapım ve deneme'], ['Cuma', '14.00', 'Sunum ve gösteri']] }),
  ]) },
  { grup: 'İçerik', ad: 'Karşılaştırma', aciklama: 'Çubuk grafik ve kısa yorum', minik: 'b 5 5 24 4|a 5 14 14 2.500|n 5 18 58 4|a 5 25 14 2.500|n 5 29 36 4|a 5 36 14 2.500|n 5 39.500 20 3', parca: kap('bolum', { dizilim: 'izgara', sutun: 2 }, [
    kap('kutu', { cerceve: false }, [h2('En çok okunan kitap türü'), p('Sınıfımızdaki 23 kişiye sorduk. Macera, ikinci sıradaki bilim kurgunun yaklaşık iki katı.')]),
    b('cubuk', { veriler: ['Macera: 12', 'Bilim kurgu: 7', 'Tarih: 4'], birim: ' kişi', vurgu: 'Macera' }),
  ], { bosluk: 40 }) },
  { grup: 'İçerik', ad: 'Alıntı', aciklama: 'Büyük yazıyla bir söz', minik: 'z 0 0 72 44|b 9 10 54 5|b 9 19 44 5|a 9 32 20 2.500', parca: kap('bolum', {}, [
    b('yazi', { metin: '“İlk denememiz yandı. İkincisi çalıştı. Aradaki fark bir direnç.”' }, { stil: { boyut: 38, satirYuk: 1.25, css: `${BASLIK_YAZISI}\nmax-width: 24ch;` } }),
    p('Elif, 7. sınıf'),
  ], { zemin: 'var(--yuzey)', ic: 72 }) },
  { grup: 'İçerik', ad: 'Uzun yazı', aciklama: 'İki sütuna akan metin', minik: 'b 5 5 34 4|a 5 14 28 2.500|a 5 19 28 2.500|a 5 24 28 2.500|a 5 29 28 2.500|a 5 34 20 2.500|a 39 14 28 2.500|a 39 19 28 2.500|a 39 24 28 2.500|a 39 29 24 2.500', parca: kap('bolum', {}, [
    h2('Hikâyenin tamamı'),
    b('yazi', { metin: 'Uzun yazılar geniş ekranda iki sütuna bölünür, telefonda tek sütun olur. Buraya kendi metnini yapıştır.\n\nHer paragrafta tek bir şey anlat. İlk cümle paragrafın ne hakkında olduğunu söylesin; gerisi onu açsın.\n\nYazını bitirince yüksek sesle oku. Takıldığın yer, okurun da takılacağı yerdir.' }, { stil: { css: 'max-width: none;\ncolumns: 2 300px;\ncolumn-gap: 44px;' } }),
  ]) },
  { grup: 'İçerik', ad: 'Sorular', aciklama: 'Tıklanınca açılan soru ve cevaplar', minik: 'b 5 5 26 4|b 5 15 40 3|n 5 21 62 .800|b 5 25 34 3|n 5 31 62 .800|b 5 35 44 3|n 5 41 62 .800', parca: kap('bolum', {}, [
    h2('Merak edilenler'),
    kap('kutu', { cerceve: false }, [b('soru', { soru: 'Bu site nasıl yapıldı?', cevap: 'AFİ Web Stüdyo ile, bloklarla.', acik: true }), b('soru', { soru: 'Kimler katılabilir?', cevap: 'Beşinci sınıftan başlayarak herkes.' }), b('soru', { soru: 'Yanımda ne getirmeliyim?', cevap: 'Merakını. Malzemeler bizden.' })], { bosluk: 0 }),
  ]) },
  { grup: 'İçerik', ad: 'Kaynaklar', aciklama: 'Yararlandığın kitap ve siteler', minik: 'b 5 6 18 4|n 5 16 3 3|a 11 16 50 2.500|n 5 24 3 3|a 11 24 44 2.500|n 5 32 3 3|a 11 32 52 2.500', parca: kap('bolum', {}, [
    h2('Kaynaklar'), b('liste', { sirali: true, ogeler: ['Yazarın adı, kitabın adı, yayınevi, yıl.', 'Kurumun adı, sayfanın başlığı, adresi, baktığın tarih.', 'Görüştüğün kişinin görevi, görüşme tarihi.'] }),
  ]) },

  /* ---------------------------------------------------------------- görsel */
  { grup: 'Görsel', ad: 'Galeri', aciklama: 'Altı resimlik ızgara', minik: 'b 5 4 16 4|g 5 12 19 13|g 27 12 19 13|g 49 12 18 13|g 5 28 19 13|g 27 28 19 13|g 49 28 18 13', parca: kap('bolum', {}, [
    h2('Galeri'),
    kap('izgara', { dar: '2' }, Array.from({ length: 6 }, (_, i) => b('resim', { alt: `Resim ${i + 1}`, sigdir: 'cover' }, { stil: { en: '100%', boy: '220px' } }))),
  ]) },
  { grup: 'Görsel', ad: 'Vitrin', aciklama: 'Bir büyük, iki küçük resim', minik: 'g 5 5 40 34|g 48 5 19 15.500|g 48 23.500 19 15.500', parca: kap('bolum', { dizilim: 'izgara', sutun: 3, dikey: 'yay' }, [
    b('resim', { alt: 'Öne çıkan çalışma', sigdir: 'cover' }, { stil: { kapla: 2, en: '100%', boy: '460px' } }),
    kap('kutu', { cerceve: false }, [b('resim', { alt: 'İkinci çalışma', sigdir: 'cover' }, { stil: { en: '100%', boy: '221px' } }), b('resim', { alt: 'Üçüncü çalışma', sigdir: 'cover' }, { stil: { en: '100%', boy: '221px' } })], { bosluk: 18 }),
  ]) },
  { grup: 'Görsel', ad: 'Ekip', aciklama: 'Kişiler: yuvarlak resim, ad ve görev', minik: 'b 5 4 20 4|o 13 20 6|a 7 30 12 2.500|a 9 35 8 2|o 36 20 6|a 30 30 12 2.500|a 32 35 8 2|o 59 20 6|a 53 30 12 2.500|a 55 35 8 2', parca: kap('bolum', {}, [
    h2('Ekip'),
    kap('izgara', { sutun: 4, dar: '2' }, [['Ada', 'Tasarım'], ['Kerem', 'Kod'], ['Zeynep', 'Elektronik'], ['Mert', 'Sunum']].map(([a, g]) => kap('kutu', { cerceve: false, yatay: 'orta' }, [b('resim', { alt: a, sigdir: 'cover' }, { stil: { en: '130px', boy: '130px', kose: 65 } }), h3(a), p(g, { renk: 'var(--soluk)' })], { bosluk: 6 }))),
  ]) },
  { grup: 'Görsel', ad: 'Video', aciklama: 'Video ve altında açıklaması', minik: 'b 5 4 24 4|g 5 12 62 25|d 32 20 8 9', parca: kap('bolum', {}, [h2('Çalışırken izle'), b('video', {}, { stil: { en: '100%' } }), p('Videoda ne olduğunu bir cümleyle anlat. Sesi açamayanlar için altyazı ekle.', { renk: 'var(--soluk)' })]) },

  /* ---------------------------------------------------------------- etkileşimli: bloklarıyla gelir */
  { grup: 'Etkileşimli', ad: 'İletişim formu', aciklama: 'Ad ve mesaj; gönderince teşekkür eder', minik: 'b 5 4 20 4|k 5 12 36 7|k 5 22 36 11|d 5 36 14 6', parca: kap('bolum', {}, [
    h2('Bana yaz'),
    kap('kutu', { cerceve: true }, [b('yaziKutusu', { etiket: 'Adın' }, { ad: 'adKutusu' }), b('uzunYazi', { etiket: 'Mesajın' }, { ad: 'mesajKutusu' }), b('dugme', { metin: 'Gönder' }, { ad: 'gonder' })], { en: '520px' }),
  ]), bloklar: (a) => [['olay_bilesen', { B: a('gonder'), O: 'click' }, [['controls_if', { ek: { hasElse: true }, IF0: ['karsilastir', { A: ['sayfa_deger', { B: a('mesajKutusu') }], OP: '==', B: '' }], DO0: [['sayfa_mesaj', { X: 'Önce mesajını yaz.' }]], ELSE: [['sayfa_mesaj', { X: ['birlestir3', { A: 'Teşekkürler ', B: ['sayfa_deger', { B: a('adKutusu') }], C: ', mesajını aldım!' }] }], ['sayfa_deger_yap', { B: a('mesajKutusu'), X: '' }]] }]]]] },
  { grup: 'Etkileşimli', ad: 'Geri sayım', aciklama: 'Bir tarihe kalan gün, saat, dakika ve saniye', minik: 'b 18 5 36 4|k 6 15 13 16|k 22 15 13 16|k 38 15 13 16|k 54 15 13 16|n 9 19 7 6|n 25 19 7 6|n 41 19 7 6|n 57 19 7 6', parca: kap('bolum', { yatay: 'orta' }, [
    h2('Büyük güne kalan süre'),
    kap('izgara', { sutun: 4, dar: '2' }, [['kalanGun', 'gün'], ['kalanSaat', 'saat'], ['kalanDakika', 'dakika'], ['kalanSaniye', 'saniye']].map(([ad, y]) => kap('kutu', { cerceve: true, yatay: 'orta' }, [b('yazi', { metin: '0' }, { ad, stil: { boyut: 56, satirYuk: 1, css: `${BASLIK_YAZISI}\nfont-variant-numeric: tabular-nums;` } }), p(y, { renk: 'var(--soluk)' })], { bosluk: 6 })), { en: '100%' }),
  ]), bloklar: (a) => [['olay_saniye', { SN: 1 }, [['kalanGun', 'gun'], ['kalanSaat', 'saat'], ['kalanDakika', 'dakika'], ['kalanSaniye', 'saniye']].map(([ad, k]) => ['sayfa_yaz', { B: a(ad), X: ['veri_kalan', { T: `01.09.${new Date().getFullYear() + (new Date().getMonth() > 7 ? 1 : 0)} 09:00`, B: k }] }])]] },
  { grup: 'Etkileşimli', ad: 'Bilgi sorusu', aciklama: 'Üç seçenekli soru; doğruysa kutlar', minik: 'b 8 6 56 5|k 8 17 17 9|k 28 17 17 9|k 48 17 16 9|a 22 33 28 3', parca: kap('bolum', { yatay: 'orta' }, [
    h2('Güneş sistemindeki en büyük gezegen hangisi?'),
    kap('satir', { yatay: 'orta' }, [b('dugme', { metin: 'Mars', bicim: 'cizgili' }, { ad: 'secenekA' }), b('dugme', { metin: 'Jüpiter', bicim: 'cizgili' }, { ad: 'secenekB' }), b('dugme', { metin: 'Satürn', bicim: 'cizgili' }, { ad: 'secenekC' })]),
    b('yazi', { metin: 'Birini seç.' }, { ad: 'sonucYazisi', stil: { boyut: 22 } }),
  ], { zemin: 'var(--yuzey)' }), bloklar: (a) => [
    ['olay_bilesen', { B: a('secenekB'), O: 'click' }, [['sayfa_yaz', { B: a('sonucYazisi'), X: 'Doğru! Jüpiter, Dünya\'nın yaklaşık 11 katı genişlikte.' }], ['sayfa_canlandir', { B: a('sonucYazisi'), H: 'zipla' }], ['ses_efekt', { E: 'dogru' }]]],
    ...['secenekA', 'secenekC'].map((s) => ['olay_bilesen', { B: a(s), O: 'click' }, [['sayfa_yaz', { B: a('sonucYazisi'), X: 'Bu değil, bir daha dene.' }], ['sayfa_canlandir', { B: a(s), H: 'salla' }], ['ses_efekt', { E: 'yanlis' }]]]),
  ] },
  { grup: 'Etkileşimli', ad: 'Sekmeler', aciklama: 'Düğmeyle değişen üç içerik', minik: 'n 6 7 16 7|k 24 7 16 7|k 42 7 16 7|k 6 18 60 20|a 11 23 40 2.500|a 11 28 34 2.500', parca: kap('bolum', {}, [
    kap('satir', {}, [b('dugme', { metin: 'Bir' }, { ad: 'sekme1' }), b('dugme', { metin: 'İki', bicim: 'cizgili' }, { ad: 'sekme2' }), b('dugme', { metin: 'Üç', bicim: 'cizgili' }, { ad: 'sekme3' })]),
    ...[['icerik1', 'Birinci içerik', false], ['icerik2', 'İkinci içerik', true], ['icerik3', 'Üçüncü içerik', true]].map(([ad, h, gizli]) => kap('kutu', { cerceve: true, gizli }, [h3(h), p('Yalnızca kendi düğmesine basılınca görünür.')], {}, { ad })),
  ]), bloklar: (a) => [1, 2, 3].map((i) => ['olay_bilesen', { B: a(`sekme${i}`), O: 'click' }, [1, 2, 3].map((j) => ['sayfa_gorunur', { B: a(`icerik${j}`), T: j === i ? 'goster' : 'gizle' }])]) },
  { grup: 'Etkileşimli', ad: 'Beğeni sayacı', aciklama: 'Tıklandıkça artar, bu tarayıcıda hatırlanır', minik: 'b 16 8 40 4|d 24 18 24 9|n 32 32 8 5', parca: kap('bolum', { yatay: 'orta' }, [
    h2('Bu sayfayı sevdin mi?'), b('dugme', { metin: '👏 Alkışla', bicim: 'vurgulu' }, { ad: 'alkisla' }), b('yazi', { metin: '0 alkış' }, { ad: 'alkisSayisi', stil: { boyut: 22 } }),
  ]), bloklar: (a, v) => { const n = v('alkis'), yaz = ['sayfa_yaz', { B: a('alkisSayisi'), X: ['birlestir', { A: ['deg_al', { V: n }], B: ' alkış' }] }]; return [
    ['olay_basla', {}, [['veri_yukle', { V: n, X: 0 }], yaz]],
    ['olay_bilesen', { B: a('alkisla'), O: 'click' }, [['deg_artir', { V: n, X: 1 }], ['veri_sakla', { V: n }], yaz, ['sayfa_canlandir', { B: a('alkisla'), H: 'buyut' }]]],
  ]; } },
  { grup: 'Etkileşimli', ad: 'Poz ile ışık', aciklama: 'Kamera, durum yazısı ve kart; kollar kalkınca ışık yanar', minik: 'g 5 6 32 32|k 41 6 26 32|b 45 11 14 3|a 45 18 18 2.500|d 45 27 14 6', parca: kap('bolum', { dizilim: 'izgara', sutun: 2 }, [
    b('kamera'), kap('kutu', { cerceve: true }, [h3('Işık'), b('yazi', { metin: 'Kamerayı aç ve iki kolunu kaldır.' }, { ad: 'isikDurumu' }), b('kartDugmesi')]),
  ]), bloklar: (a) => [
    ['poz_olunca', { P: 'kollarYukarida', T: 'olunca' }, [['kart_dijital', { PIN: '13', T: 'ac' }], ['sayfa_yaz', { B: a('isikDurumu'), X: 'Işık açık' }]]],
    ['poz_olunca', { P: 'kollarYukarida', T: 'bitince' }, [['kart_dijital', { PIN: '13', T: 'kapat' }], ['sayfa_yaz', { B: a('isikDurumu'), X: 'Işık kapalı' }]]],
  ] },
  { grup: 'Etkileşimli', ad: 'Sensör paneli', aciklama: 'Karttaki sensörü gösterge ve grafikte izler', minik: 'b 5 4 22 4|o 18 28 9|k 34 14 33 24|n 38 30 6 2|n 45 26 6 2|n 52 20 6 2|n 58 24 6 2', parca: kap('bolum', {}, [
    kap('satir', { yatay: 'yay' }, [h2('Canlı ölçüm'), b('kartDugmesi')]),
    kap('izgara', { sutun: 2, dikey: 'orta' }, [b('gosterge', { deger: 0, encok: 1023 }, { ad: 'anlikDeger' }), b('grafik', { enaz: 0, encok: 1023 }, { ad: 'gecmisi', stil: { boy: '200px' } })]),
  ]), bloklar: (a, v) => { const n = v('olcum'); return [['olay_saniye', { SN: 0.2 }, [['deg_ayarla', { V: n, X: ['kart_analog', { PIN: 'A0' }] }], ['sayfa_deger_yap', { B: a('anlikDeger'), X: ['deg_al', { V: n }] }], ['sayfa_grafik', { B: a('gecmisi'), X: ['deg_al', { V: n }] }]]]]; } },

  /* ---------------------------------------------------------------- bitiş */
  { grup: 'Bitiş', ad: 'Çağrı', aciklama: 'Ziyaretçiden isteğin: katıl, gel, dene', minik: 'z 0 6 72 32|b 6 14 34 5|a 6 24 26 2.500|d 48 17 18 9', parca: kap('bolum', { dizilim: 'yanyana', yatay: 'yay' }, [
    kap('kutu', { cerceve: false }, [h2('Sen de aramıza katıl'), p('Her salı 15.30\'da laboratuvardayız.')], { bosluk: 6 }), b('dugme', { metin: 'Katılıyorum', bicim: 'vurgulu' }),
  ], { zemin: 'var(--ana)', renk: 'var(--ana-yazi)' }) },
  { grup: 'Bitiş', ad: 'Alt bilgi', aciklama: 'Sayfanın en altı, tek satır', minik: 'k 0 26 72 18|a 6 34 22 2.500|a 52 34 14 2.500', parca: kap('bolum', { dizilim: 'yanyana', yatay: 'yay' }, [
    b('yazi', { metin: '2026, Adın Soyadın' }), b('baglanti', { metin: 'Başa dön', adres: '#sayfa' }),
  ], { ic: 24, zemin: 'var(--yuzey)' }) },
  { grup: 'Bitiş', ad: 'Geniş alt bilgi', aciklama: 'Üç sütun: tanıtım, sayfalar, adres', minik: 'k 0 12 72 32|b 6 18 14 3|a 6 24 18 2|a 6 28 15 2|b 30 18 10 3|a 30 24 12 2|a 30 28 12 2|b 52 18 10 3|a 52 24 14 2|a 52 28 12 2', parca: kap('bolum', { dizilim: 'izgara', sutun: 3 }, [
    kap('kutu', { cerceve: false }, [h3('Sitemin adı'), p('Bir cümlede bu site ne anlatıyor?', { renk: 'var(--soluk)' })], { bosluk: 8 }),
    kap('kutu', { cerceve: false }, [h3('Sayfalar'), b('baglanti', { metin: 'Ana sayfa', adres: 'index.html' }), b('baglanti', { metin: 'Başa dön', adres: '#sayfa' })], { bosluk: 8 }),
    kap('kutu', { cerceve: false }, [h3('Nerede?'), p('Okulun ikinci katı, tasarım atölyesi', { renk: 'var(--soluk)' })], { bosluk: 8 }),
  ], { ic: 40, zemin: 'var(--yuzey)' }) },
];
