// Sayfa tasarımcısının bileşen kataloğu.
// Her özelliğin Türkçe adının yanında gerçek HTML ya da CSS adı durur; panel ikisini birlikte gösterir.

const kacis = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const oznitelik = (s) => kacis(s).replace(/"/g, '&quot;');
export { kacis, oznitelik };
/** Öznitelik listesi: boş ve false değerler yazılmaz. */
const oz = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false && v !== '').map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${oznitelik(v)}"`)).join('');

export const GRUPLAR = ['Temel', 'Girdi', 'Gösterge', 'Düzen', 'Akıllı'];

/* ---- görünüm özellikleri: hepsi CSS'e yazılır */
export const STILLER = {
  renk: { tr: 'Yazı rengi', css: 'color', tur: 'renk' },
  zemin: { tr: 'Zemin rengi', css: 'background-color', tur: 'renk' },
  zeminResim: { tr: 'Zemin resmi', css: 'background-image', tur: 'resim' },
  boyut: { tr: 'Yazı boyutu', css: 'font-size', tur: 'sayi', birim: 'px', en: 8, cok: 160 },
  kalin: { tr: 'Kalınlık', css: 'font-weight', tur: 'secim', secenekler: [['', 'kendiliğinden'], ['400', 'ince'], ['600', 'yarı kalın'], ['800', 'kalın']] },
  satirYuk: { tr: 'Satır aralığı', css: 'line-height', tur: 'sayi', en: 0.7, cok: 3 },
  harfAra: { tr: 'Harf aralığı', css: 'letter-spacing', tur: 'sayi', birim: 'em', en: -0.1, cok: 1 },
  hizala: { tr: 'Hizalama', css: 'text-align', tur: 'secim', secenekler: [['', 'kendiliğinden'], ['left', 'sola'], ['center', 'ortaya'], ['right', 'sağa']] },
  en: { tr: 'Genişlik', css: 'width', tur: 'olcu' },
  boy: { tr: 'Yükseklik', css: 'height', tur: 'olcu' },
  enazBoy: { tr: 'En az yükseklik', css: 'min-height', tur: 'olcu', birimler: ['px', 'vh'] },
  icEn: { tr: 'İçerik genişliği', css: '--genislik', tur: 'sayi', birim: 'px', en: 320, cok: 1920 },
  kapla: { tr: 'Kapladığı sütun', css: 'grid-column', tur: 'sayi', en: 1, cok: 6, izgarada: true },
  ic: { tr: 'İç boşluk', css: 'padding', tur: 'sayi', birim: 'px', en: 0, cok: 200 },
  dis: { tr: 'Dış boşluk', css: 'margin', tur: 'sayi', birim: 'px', en: -100, cok: 200 },
  bosluk: { tr: 'Aralık', css: 'gap', tur: 'sayi', birim: 'px', en: 0, cok: 120 },
  kose: { tr: 'Köşe yuvarlaklığı', css: 'border-radius', tur: 'sayi', birim: 'px', en: 0, cok: 400 },
  kenar: { tr: 'Kenarlık kalınlığı', css: 'border-width', tur: 'sayi', birim: 'px', en: 0, cok: 40 },
  kenarRenk: { tr: 'Kenarlık rengi', css: 'border-color', tur: 'renk' },
  golge: { tr: 'Gölge', css: 'box-shadow', tur: 'secim', secenekler: [['', 'yok'], ['0 2px 6px rgba(0,0,0,.18)', 'hafif'], ['0 10px 30px rgba(0,0,0,.25)', 'belirgin']] },
};
const YAZI = ['renk', 'zemin', 'boyut', 'kalin', 'satirYuk', 'harfAra', 'hizala', 'en', 'kapla', 'ic', 'dis', 'kose'];
const KUTU = ['zemin', 'zeminResim', 'renk', 'en', 'enazBoy', 'kapla', 'ic', 'dis', 'bosluk', 'hizala', 'kose', 'kenar', 'kenarRenk', 'golge'];
const GORSEL = ['en', 'boy', 'kapla', 'dis', 'kose', 'kenar', 'kenarRenk', 'golge'];

const DIZILIM = { ad: 'dizilim', tr: 'Dizilim', gercek: 'display', tur: 'secim', secenekler: [['altalta', 'alt alta'], ['yanyana', 'yan yana'], ['izgara', 'ızgara']], v: 'altalta' };
const SUTUN = { ad: 'sutun', tr: 'Sütun sayısı', gercek: 'grid-template-columns', tur: 'sayi', en: 1, cok: 6, v: 3, kosul: (o) => o.dizilim === 'izgara' };
const DAR = { ad: 'dar', tr: 'Telefonda sütun', gercek: '@media (max-width: 720px)', tur: 'secim', secenekler: [['', 'bir'], ['2', 'iki']], v: '', kosul: (o) => o.dizilim === 'izgara' && Number(o.sutun) > 1 };
const YATAY = { ad: 'yatay', tr: 'İçindekiler', gercek: 'align-items / justify-content', tur: 'secim', secenekler: [['', 'başta'], ['orta', 'ortada'], ['son', 'sonda'], ['yay', 'iki yana yaslı']], v: '' };
const DIKEY = { ad: 'dikey', tr: 'Dikeyde', gercek: 'align-items / justify-content', tur: 'secim', secenekler: [['', 'kendiliğinden'], ['ust', 'üstte'], ['orta', 'ortada'], ['alt', 'altta'], ['yay', 'yayılsın']], v: '' };

const DUGME_OLAY = [['click', 'tıklanınca'], ['dblclick', 'çift tıklanınca'], ['pointerdown', 'basılınca'], ['pointerup', 'bırakılınca'], ['pointerenter', 'üstüne gelinince'], ['pointerleave', 'üstünden çıkılınca']];
const GIRDI_OLAY = [['input', 'değiştikçe'], ['change', 'değişince'], ['focus', 'içine girilince'], ['blur', 'dışına çıkılınca']];

const ic = (n) => n.cocukHtml;
const T = (tur, tanim) => ({ tur, ozellikler: [], stiller: YAZI, olaylar: DUGME_OLAY, ...tanim });

export const BILESENLER = [
  T('baslik', { tr: 'Başlık', grup: 'Temel', deger: 'yazi', metin: true,
    ozellikler: [{ ad: 'metin', tr: 'Yazı', gercek: 'textContent', tur: 'yazi', v: 'Başlık' }, { ad: 'duzey', tr: 'Düzey', gercek: 'h1, h2, h3', tur: 'secim', secenekler: [['1', 'ana başlık'], ['2', 'bölüm başlığı'], ['3', 'alt başlık']], v: '2' }],
    html: (n) => `<h${n.oz.duzey}${oz(n.a)}>${kacis(n.oz.metin)}</h${n.oz.duzey}>` }),
  T('yazi', { tr: 'Yazı', grup: 'Temel', deger: 'yazi', metin: true,
    ozellikler: [{ ad: 'metin', tr: 'Yazı', gercek: 'textContent', tur: 'uzunyazi', v: 'Buraya yazını yaz.' }],
    html: (n) => `<p${oz(n.a)}>${kacis(n.oz.metin).replace(/\n/g, '<br>')}</p>` }),
  T('dugme', { tr: 'Düğme', grup: 'Temel', deger: 'yazi', metin: true, sinif: 'dugme', stiller: [...YAZI, 'kenar', 'kenarRenk', 'golge'],
    ozellikler: [{ ad: 'metin', tr: 'Yazı', gercek: 'textContent', tur: 'yazi', v: 'Tıkla' }, { ad: 'bicim', tr: 'Biçim', gercek: 'class', tur: 'secim', secenekler: [['', 'dolu'], ['cizgili', 'çizgili'], ['vurgulu', 'vurgulu']], v: '' }, { ad: 'pasif', tr: 'Başta kapalı', gercek: 'disabled', tur: 'anahtar', v: false }],
    html: (n) => `<button${oz({ ...n.a, class: n.sinif(n.oz.bicim), type: 'button', disabled: n.oz.pasif })}>${kacis(n.oz.metin)}</button>` }),
  T('baglanti', { tr: 'Bağlantı', grup: 'Temel', deger: 'yazi', metin: true, sinif: 'baglanti',
    ozellikler: [{ ad: 'metin', tr: 'Yazı', gercek: 'textContent', tur: 'yazi', v: 'Devamını oku' }, { ad: 'adres', tr: 'Adres', gercek: 'href', tur: 'adres', v: '#' }],
    html: (n) => `<a${oz({ ...n.a, href: n.oz.adres || '#', target: /^https?:/.test(n.oz.adres) && '_blank', rel: /^https?:/.test(n.oz.adres) && 'noopener' })}>${kacis(n.oz.metin)}</a>` }),
  T('resim', { tr: 'Resim', grup: 'Temel', deger: 'resim', sinif: 'resim', stiller: GORSEL,
    ozellikler: [{ ad: 'kaynak', tr: 'Resim', gercek: 'src', tur: 'resim', v: '' }, { ad: 'alt', tr: 'Resimde ne var?', gercek: 'alt', tur: 'yazi', v: '', ipucu: 'Göremeyenler için okunur.' }, { ad: 'sigdir', tr: 'Sığdırma', gercek: 'object-fit', tur: 'secim', secenekler: [['', 'olduğu gibi'], ['cover', 'alanı doldur'], ['contain', 'tamamı görünsün']], v: '', css: 'object-fit' }],
    html: (n) => `<img${oz(n.a)} src="${oznitelik(n.oz.kaynak || BOS_RESIM)}" alt="${oznitelik(n.oz.alt)}">` }),
  T('simge', { tr: 'Simge', grup: 'Temel', deger: 'yazi', metin: true, sinif: 'simge', stiller: ['boyut', 'renk', 'zemin', 'ic', 'dis', 'kose', 'hizala'],
    ozellikler: [{ ad: 'metin', tr: 'Simge', gercek: 'textContent', tur: 'simge', v: '⭐' }, { ad: 'anlam', tr: 'Anlamı', gercek: 'aria-label', tur: 'yazi', v: '' }],
    html: (n) => `<span${oz({ ...n.a, role: 'img', 'aria-label': n.oz.anlam || n.oz.metin })}>${kacis(n.oz.metin)}</span>` }),
  T('cizgi', { tr: 'Çizgi', grup: 'Temel', deger: null, sinif: 'cizgi', stiller: ['zemin', 'boy', 'en', 'dis'], html: (n) => `<hr${oz(n.a)}>` }),

  T('yaziKutusu', { tr: 'Yazı kutusu', grup: 'Girdi', deger: 'yazi', girdi: true, sinif: 'girdi', olaylar: [...GIRDI_OLAY],
    ozellikler: [{ ad: 'etiket', tr: 'Etiket', gercek: 'label', tur: 'yazi', v: 'Adın' }, { ad: 'ipucu', tr: 'Silik yazı', gercek: 'placeholder', tur: 'yazi', v: '' }, { ad: 'deger', tr: 'İlk değer', gercek: 'value', tur: 'yazi', v: '' }],
    html: (n) => etiketli(n, `<input${oz({ ...n.a, type: 'text', placeholder: n.oz.ipucu, value: n.oz.deger })}>`) }),
  T('sayiKutusu', { tr: 'Sayı kutusu', grup: 'Girdi', deger: 'sayi', girdi: true, sinif: 'girdi', olaylar: GIRDI_OLAY,
    ozellikler: [{ ad: 'etiket', tr: 'Etiket', gercek: 'label', tur: 'yazi', v: 'Sayı' }, { ad: 'enaz', tr: 'En az', gercek: 'min', tur: 'sayi', v: 0 }, { ad: 'encok', tr: 'En çok', gercek: 'max', tur: 'sayi', v: 100 }, { ad: 'deger', tr: 'İlk değer', gercek: 'value', tur: 'sayi', v: 10 }],
    html: (n) => etiketli(n, `<input${oz({ ...n.a, type: 'number', min: n.oz.enaz, max: n.oz.encok, value: n.oz.deger })}>`) }),
  T('uzunYazi', { tr: 'Uzun yazı kutusu', grup: 'Girdi', deger: 'yazi', girdi: true, sinif: 'girdi', olaylar: GIRDI_OLAY, stiller: [...YAZI, 'boy'],
    ozellikler: [{ ad: 'etiket', tr: 'Etiket', gercek: 'label', tur: 'yazi', v: 'Mesajın' }, { ad: 'ipucu', tr: 'Silik yazı', gercek: 'placeholder', tur: 'yazi', v: '' }, { ad: 'satir', tr: 'Satır sayısı', gercek: 'rows', tur: 'sayi', en: 2, cok: 30, v: 4 }],
    html: (n) => etiketli(n, `<textarea${oz({ ...n.a, rows: n.oz.satir, placeholder: n.oz.ipucu })}></textarea>`) }),
  T('kaydirici', { tr: 'Kaydırıcı', grup: 'Girdi', deger: 'sayi', girdi: true, sinif: 'kaydirici', olaylar: GIRDI_OLAY, stiller: ['en', 'dis'],
    ozellikler: [{ ad: 'etiket', tr: 'Etiket', gercek: 'label', tur: 'yazi', v: 'Açı' }, { ad: 'enaz', tr: 'En az', gercek: 'min', tur: 'sayi', v: 0 }, { ad: 'encok', tr: 'En çok', gercek: 'max', tur: 'sayi', v: 180 }, { ad: 'deger', tr: 'İlk değer', gercek: 'value', tur: 'sayi', v: 90 }, { ad: 'adim', tr: 'Adım', gercek: 'step', tur: 'sayi', v: 1 }],
    html: (n) => etiketli(n, `<input${oz({ ...n.a, type: 'range', min: n.oz.enaz, max: n.oz.encok, step: n.oz.adim, value: n.oz.deger })}>`) }),
  T('onayKutusu', { tr: 'Onay kutusu', grup: 'Girdi', deger: 'mantik', girdi: true, olaylar: [['change', 'değişince']], stiller: ['dis'],
    ozellikler: [{ ad: 'etiket', tr: 'Yazı', gercek: 'label', tur: 'yazi', v: 'Kabul ediyorum' }, { ad: 'secili', tr: 'Başta seçili', gercek: 'checked', tur: 'anahtar', v: false }],
    html: (n) => `<label class="onay"${oz({ 'data-ad': n.isaret && n.ad })}><input${oz({ ...n.a, 'data-ad': null, type: 'checkbox', checked: n.oz.secili })}> <span>${kacis(n.oz.etiket)}</span></label>` }),
  T('acilirListe', { tr: 'Açılır liste', grup: 'Girdi', deger: 'yazi', girdi: true, sinif: 'girdi', olaylar: [['change', 'değişince']],
    ozellikler: [{ ad: 'etiket', tr: 'Etiket', gercek: 'label', tur: 'yazi', v: 'Seçimin' }, { ad: 'secenekler', tr: 'Seçenekler', gercek: 'option', tur: 'liste', v: ['Bir', 'İki', 'Üç'] }],
    html: (n) => etiketli(n, `<select${oz(n.a)}>${(n.oz.secenekler || []).map((s) => `<option>${kacis(s)}</option>`).join('')}</select>`) }),
  T('renkSecici', { tr: 'Renk seçici', grup: 'Girdi', deger: 'renk', girdi: true, sinif: 'renk', olaylar: GIRDI_OLAY, stiller: ['en', 'dis'],
    ozellikler: [{ ad: 'etiket', tr: 'Etiket', gercek: 'label', tur: 'yazi', v: 'Renk' }, { ad: 'deger', tr: 'İlk renk', gercek: 'value', tur: 'renk', v: '#3048F0' }],
    html: (n) => etiketli(n, `<input${oz({ ...n.a, type: 'color', value: (n.oz.deger || '#3048F0').toLowerCase() })}>`) }),

  T('gosterge', { tr: 'Gösterge', grup: 'Gösterge', deger: 'sayi', stiller: ['en', 'dis', 'renk'], olaylar: [], afi: true, dar: '260px',
    ozellikler: [{ ad: 'deger', tr: 'İlk değer', gercek: 'deger', tur: 'sayi', v: 40 }, { ad: 'enaz', tr: 'En az', gercek: 'enaz', tur: 'sayi', v: 0 }, { ad: 'encok', tr: 'En çok', gercek: 'encok', tur: 'sayi', v: 100 }, { ad: 'birim', tr: 'Birim', gercek: 'birim', tur: 'yazi', v: '' }],
    html: (n) => `<afi-gosterge${oz({ ...n.a, deger: n.oz.deger, enaz: n.oz.enaz, encok: n.oz.encok, birim: n.oz.birim })}></afi-gosterge>` }),
  T('ilerleme', { tr: 'İlerleme çubuğu', grup: 'Gösterge', deger: 'sayi', sinif: 'ilerleme', stiller: ['en', 'dis'], olaylar: [],
    ozellikler: [{ ad: 'deger', tr: 'İlk değer', gercek: 'value', tur: 'sayi', v: 40 }, { ad: 'encok', tr: 'En çok', gercek: 'max', tur: 'sayi', v: 100 }],
    html: (n) => `<progress${oz({ ...n.a, value: n.oz.deger, max: n.oz.encok })}></progress>` }),
  T('grafik', { tr: 'Grafik', grup: 'Gösterge', deger: 'sayi', stiller: ['en', 'boy', 'dis', 'renk', 'zemin', 'kose'], olaylar: [], afi: true, vs: { boy: '180px' },
    ozellikler: [{ ad: 'enaz', tr: 'En az', gercek: 'enaz', tur: 'sayi', bos: true, v: '' }, { ad: 'encok', tr: 'En çok', gercek: 'encok', tur: 'sayi', bos: true, v: '' }, { ad: 'adet', tr: 'Nokta sayısı', gercek: 'adet', tur: 'sayi', en: 5, cok: 1000, v: 100 }],
    html: (n) => `<afi-grafik${oz({ ...n.a, enaz: n.oz.enaz, encok: n.oz.encok, adet: n.oz.adet })}></afi-grafik>` }),
  T('liste', { tr: 'Liste', grup: 'Gösterge', deger: null, liste: true, sinif: 'liste', olaylar: [],
    ozellikler: [{ ad: 'ogeler', tr: 'Maddeler', gercek: 'li', tur: 'liste', v: ['Birinci madde', 'İkinci madde'] }, { ad: 'sirali', tr: 'Numaralı', gercek: 'ol', tur: 'anahtar', v: false }],
    html: (n) => { const e = n.oz.sirali ? 'ol' : 'ul'; return `<${e}${oz(n.a)}>${(n.oz.ogeler || []).map((s) => `<li>${kacis(s)}</li>`).join('')}</${e}>`; } }),
  T('tablo', { tr: 'Tablo', grup: 'Gösterge', deger: null, tablo: true, sinif: 'tablo', sarmal: 'tablo-kap', stiller: ['en', 'boyut', 'renk', 'kapla', 'dis'], olaylar: [],
    aciklama: 'Satır ve sütunlar. Excel\'den kopyalayıp yapıştırabilirsin.',
    ozellikler: [{ ad: 'satirlar', tr: 'Hücreler', gercek: 'tr, td', tur: 'tablo', v: [['Gün', 'Saat', 'Etkinlik'], ['Salı', '15.30', 'Toplantı'], ['Cuma', '14.00', 'Atölye']] }, { ad: 'ustBaslik', tr: 'İlk satır başlık', gercek: 'thead, th', tur: 'anahtar', v: true }, { ad: 'solBaslik', tr: 'İlk sütun başlık', gercek: 'th', tur: 'anahtar', v: false }, { ad: 'ad', tr: 'Tablonun adı', gercek: 'caption', tur: 'yazi', v: '' }],
    html: (n) => tabloHtml(n) }),
  T('cubuk', { tr: 'Çubuk grafik', grup: 'Gösterge', deger: null, cubuk: true, sinif: 'cubuklar', stiller: ['en', 'boyut', 'renk', 'kapla', 'dis'], olaylar: [],
    aciklama: 'Sayıları karşılaştırır. Her satıra ad ve değer yaz.',
    ozellikler: [{ ad: 'veriler', tr: 'Veriler (ad: sayı)', gercek: 'li', tur: 'liste', v: ['Kitap: 12', 'Film: 7', 'Oyun: 4'] }, { ad: 'birim', tr: 'Birim', gercek: 'data-birim', tur: 'yazi', v: '' }, { ad: 'encok', tr: 'En çok', gercek: 'data-encok', tur: 'sayi', bos: true, v: '' }, { ad: 'vurgu', tr: 'Öne çıkan', gercek: 'class', tur: 'yazi', v: '', ipucu: 'Buraya yazdığın adın çubuğu koyu kalır, ötekiler açılır.' }],
    html: (n) => cubukHtml(n) }),
  T('soru', { tr: 'Açılır soru', grup: 'Gösterge', deger: null, sinif: 'soru', stiller: ['en', 'boyut', 'renk', 'zemin', 'kapla', 'dis'], olaylar: [['toggle', 'açılıp kapanınca']],
    aciklama: 'Tıklanınca açılan soru ve cevap.',
    ozellikler: [{ ad: 'soru', tr: 'Soru', gercek: 'summary', tur: 'yazi', v: 'Bu site nasıl yapıldı?' }, { ad: 'cevap', tr: 'Cevap', gercek: 'p', tur: 'uzunyazi', v: 'Bloklarla ve kendi yazdığım kodlarla.' }, { ad: 'acik', tr: 'Başta açık', gercek: 'open', tur: 'anahtar', v: false }],
    html: (n) => `<details${oz({ ...n.a, open: n.oz.acik })}>\n  <summary>${kacis(n.oz.soru)}</summary>\n  <p>${kacis(n.oz.cevap).replace(/\n/g, '<br>')}</p>\n</details>` }),
  T('sesCalar', { tr: 'Ses çalar', grup: 'Gösterge', deger: null, sinif: 'ses-calar', stiller: ['en', 'kapla', 'dis'], olaylar: [['play', 'çalmaya başlayınca'], ['ended', 'bitince']],
    ozellikler: [{ ad: 'kaynak', tr: 'Ses dosyası', gercek: 'src', tur: 'dosya', cins: 'ses', v: '' }, { ad: 'dongu', tr: 'Baştan çal', gercek: 'loop', tur: 'anahtar', v: false }],
    html: (n) => `<audio${oz({ ...n.a, src: n.oz.kaynak, controls: true, loop: n.oz.dongu })}></audio>` }),
  T('video', { tr: 'Video', grup: 'Gösterge', deger: null, sinif: 'resim', stiller: GORSEL, olaylar: [['play', 'oynamaya başlayınca'], ['ended', 'bitince']],
    ozellikler: [{ ad: 'kaynak', tr: 'Video dosyası', gercek: 'src', tur: 'dosya', v: '' }, { ad: 'dongu', tr: 'Baştan oynat', gercek: 'loop', tur: 'anahtar', v: false }],
    html: (n) => `<video${oz({ ...n.a, src: n.oz.kaynak, controls: true, loop: n.oz.dongu, playsinline: true })}></video>` }),

  T('bolum', { tr: 'Bölüm', grup: 'Düzen', deger: null, kap: true, sinif: 'bolum', stiller: ['zemin', 'zeminResim', 'renk', 'enazBoy', 'icEn', 'ic', 'bosluk', 'hizala'], yalnizKok: true,
    ozellikler: [DIZILIM, SUTUN, DAR, YATAY, DIKEY, { ad: 'sabit', tr: 'Üstte sabit kalsın', gercek: 'position: sticky', tur: 'anahtar', v: false }], html: (n) => `<section${oz({ ...n.a, class: n.sinif(dizilimSinifi(n.oz), n.oz.sabit && 'sabit') })}>${ic(n)}</section>` }),
  T('kutu', { tr: 'Kutu', grup: 'Düzen', deger: null, kap: true, sinif: 'kutu', stiller: KUTU,
    ozellikler: [DIZILIM, SUTUN, DAR, YATAY, DIKEY, { ad: 'cerceve', tr: 'Çerçeveli', gercek: 'class', tur: 'anahtar', v: true }],
    html: (n) => `<div${oz({ ...n.a, class: n.sinif(dizilimSinifi(n.oz), n.oz.cerceve && 'cerceveli') })}>${ic(n)}</div>` }),
  T('satir', { tr: 'Satır', grup: 'Düzen', deger: null, kap: true, sinif: 'kutu', stiller: KUTU,
    ozellikler: [{ ...DIZILIM, v: 'yanyana' }, SUTUN, DAR, YATAY, DIKEY], html: (n) => `<div${oz({ ...n.a, class: n.sinif(dizilimSinifi(n.oz)) })}>${ic(n)}</div>` }),
  T('izgara', { tr: 'Izgara', grup: 'Düzen', deger: null, kap: true, sinif: 'kutu', stiller: KUTU,
    ozellikler: [{ ...DIZILIM, v: 'izgara' }, SUTUN, DAR, YATAY, DIKEY], html: (n) => `<div${oz({ ...n.a, class: n.sinif(dizilimSinifi(n.oz)) })}>${ic(n)}</div>` }),
  T('sahne', { tr: 'Sahne', grup: 'Düzen', deger: null, kap: true, serbest: true, sinif: 'sahne', stiller: ['zemin', 'en', 'dis', 'kose', 'kenar', 'kenarRenk'],
    aciklama: 'İçindekiler istediğin yerde durur; oyunlar ve kumanda ekranları için.',
    ozellikler: [{ ad: 'oran', tr: 'Biçim', gercek: 'aspect-ratio', tur: 'secim', secenekler: [['16/9', 'geniş (16:9)'], ['4/3', 'dörde üç'], ['1/1', 'kare'], ['3/4', 'dikey']], v: '16/9', css: 'aspect-ratio' }],
    html: (n) => `<div${oz(n.a)}>${ic(n)}</div>` }),

  T('kamera', { tr: 'Kamera', grup: 'Akıllı', deger: null, cizim: true, stiller: ['en', 'dis', 'kose'], olaylar: [], afi: true, kamera: true, vs: { kose: 16 },
    ozellikler: [{ ad: 'goruntu', tr: 'Ne görünsün?', gercek: 'goruntu', tur: 'secim', secenekler: [['video', 'kamera görüntüsü'], ['karanlik', 'karartılmış görüntü'], ['noktalar', 'yalnızca iskelet']], v: 'video' }, { ad: 'iskelet', tr: 'İskeleti çiz', gercek: 'iskelet', tur: 'anahtar', v: true }, { ad: 'hemen', tr: 'Sayfa açılınca başlat', gercek: 'baslat', tur: 'anahtar', v: false }],
    html: (n) => `<afi-kamera${oz({ ...n.a, goruntu: n.oz.goruntu !== 'video' && n.oz.goruntu, iskelet: !n.oz.iskelet && 'kapali', baslat: n.oz.hemen && 'hemen' })}></afi-kamera>` }),
  T('kartDugmesi', { tr: 'Kart düğmesi', grup: 'Akıllı', deger: null, stiller: ['dis'], olaylar: [], afi: true,
    aciklama: 'Arduino ya da ESP kartına bağlanma düğmesi.',
    ozellikler: [{ ad: 'yazi', tr: 'Yazı', gercek: 'yazi', tur: 'yazi', v: 'Kartı bağla' }, { ad: 'yol', tr: 'Bağlantı', gercek: 'yol', tur: 'secim', secenekler: [['usb', 'USB kablosu'], ['bluetooth', 'Bluetooth (ESP32)'], ['wifi', 'Wi-Fi (ESP)']], v: 'usb' }, { ad: 'adres', tr: 'Kartın adresi', gercek: 'adres', tur: 'yazi', v: '', kosul: (o) => o.yol === 'wifi' }],
    html: (n) => `<afi-kart${oz({ ...n.a, yazi: n.oz.yazi, yol: n.oz.yol, adres: n.oz.yol === 'wifi' && n.oz.adres })}></afi-kart>` }),
  T('tuval', { tr: 'Çizim tuvali', grup: 'Akıllı', deger: null, cizim: true, sinif: 'tuval', stiller: ['zemin', 'en', 'dis', 'kose', 'kenar', 'kenarRenk'], olaylar: DUGME_OLAY, afi: true,
    ozellikler: [{ ad: 'oran', tr: 'Biçim', gercek: 'width × height', tur: 'secim', secenekler: [['960x540', 'geniş (16:9)'], ['800x600', 'dörde üç'], ['800x800', 'kare']], v: '800x600' }],
    html: (n) => { const [w, h] = n.oz.oran.split('x'); return `<canvas${oz({ ...n.a, width: w, height: h })}></canvas>`; } }),
  T('htmlParcasi', { tr: 'HTML parçası', grup: 'Akıllı', deger: null, sinif: 'html', stiller: ['en', 'dis', 'ic', 'zemin'], olaylar: DUGME_OLAY, kod: true,
    aciklama: 'Kendi HTML kodunu yaz.',
    ozellikler: [{ ad: 'kod', tr: 'HTML kodu', gercek: 'innerHTML', tur: 'kod', dil: 'html', v: '<p>Kendi <strong>HTML</strong> kodum</p>' }],
    html: (n) => `<div${oz(n.a)}>\n${n.oz.kod}\n</div>` }),
];

function etiketli(n, girdi) {
  if (!n.oz.etiket) return girdi;
  return `<label class="alan"${oz({ 'data-ad': n.isaret && n.ad })}>${kacis(n.oz.etiket)}\n${girdi.replace(n.isaret ? ` data-ad="${n.ad}"` : '\u0000', '')}</label>`;
}
/** Tablonun hücreleri satır satır yazılır; dar ekranda tablo kendi içinde yana kayar. */
function tabloHtml(n) {
  const l = (n.oz.satirlar || []).map((r) => (Array.isArray(r) ? r : [r])), en = Math.max(1, ...l.map((r) => r.length));
  const satir = (r, bas) => `<tr>${Array.from({ length: en }, (_, i) => { const h = kacis(r[i] ?? ''); return bas ? `<th scope="col">${h}</th>` : n.oz.solBaslik && !i ? `<th scope="row">${h}</th>` : `<td>${h}</td>`; }).join('')}</tr>`;
  const ust = n.oz.ustBaslik ? l.slice(0, 1) : [], alt = l.slice(ust.length), ad = n.oz.ad ? [`    <caption>${kacis(n.oz.ad)}</caption>`] : [];
  return ['<div class="tablo-kap">', `  <table${oz(n.a)}>`, ...ad, ...(ust.length ? ['    <thead>', `      ${satir(ust[0], true)}`, '    </thead>'] : []), '    <tbody>', ...alt.map((r) => `      ${satir(r)}`), '    </tbody>', '  </table>', '</div>'].join('\n');
}
/** "Kil: 62" -> { ad: "Kil", deger: 62 } */
export function cubukOku(s) { const m = /^(.*?)\s*[:=]\s*(-?\d+(?:[.,]\d+)?)\s*$/.exec(String(s)); return m ? { ad: m[1].trim(), deger: Number(m[2].replace(',', '.')) } : { ad: String(s).trim(), deger: 0 }; }
function cubukHtml(n) {
  const l = (n.oz.veriler || []).filter((x) => String(x).trim()).map(cubukOku), cok = Number(n.oz.encok) || Math.max(...l.map((x) => x.deger), 0) || 1, vurgu = (n.oz.vurgu || '').trim();
  return `<ul${oz({ ...n.a, class: n.sinif(vurgu && 'secmeli'), 'data-birim': n.oz.birim, 'data-encok': n.oz.encok })}>\n${l.map((x) => `  <li${x.ad === vurgu ? ' class="one"' : ''} style="--d: ${Math.max(0, Math.min(100, Math.round((x.deger / cok) * 1000) / 10))}%"><span>${kacis(x.ad)}</span><b>${String(x.deger).replace('.', ',')}${kacis(n.oz.birim)}</b></li>`).join('\n')}\n</ul>`;
}
function dizilimSinifi(o) { return o.dizilim === 'altalta' ? '' : o.dizilim === 'izgara' ? (o.dar ? 'izgara dar-iki' : 'izgara') : 'yanyana'; }

export const BOS_RESIM = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><path fill="#D8DCEB" d="M0 0h320v200H0z"/><path fill="#9C9BB8" d="m60 160 62-74 40 46 26-30 72 58z"/><circle cx="222" cy="62" r="18" fill="#9C9BB8"/></svg>')}`;

const HARITA = new Map(BILESENLER.map((b) => [b.tur, b]));
export const turBul = (tur) => HARITA.get(tur) || HARITA.get('kutu');
export const varsayilanlar = (tur) => Object.fromEntries(turBul(tur).ozellikler.map((o) => [o.ad, structuredClone(o.v)]));

/** Blokların bileşen listesi: hangi bloğa hangi bileşenler uyar? */
export const SUZGEC = {
  '': () => true, olay: (t) => t.olaylar.length > 0, yazili: (t) => !!t.metin || (!!t.girdi && ['yazi', 'sayi'].includes(t.deger)), degerli: (t) => !!t.girdi || t.tur === 'gosterge' || t.tur === 'ilerleme', girdili: (t) => !!t.girdi || t.tur === 'dugme',
  resim: (t) => t.tur === 'resim', liste: (t) => !!t.liste, grafik: (t) => t.tur === 'grafik', tablo: (t) => !!t.tablo, cubuk: (t) => !!t.cubuk, video: (t) => t.tur === 'video' || t.tur === 'sesCalar', cizim: (t) => !!t.cizim, sahnede: (t, sahnede) => sahnede, icerikli: (t) => !!(t.kap || t.metin || t.kod) && t.tur !== 'sahne',
};
