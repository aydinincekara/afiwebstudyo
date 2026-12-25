// Denetim: yayınlamadan önce gözden kaçabilecek şeyler. Her uyarı nereye bakılacağını bilir.
import { gez, ustBul } from '../tasarim/model.js';
import { turBul, varsayilanlar } from '../tasarim/katalog.js';
import { paletAl, karsitlik } from '../tasarim/tema.js';
import { BLOKLAR } from '../blok/tanimlar.js';

export function* bloklar(json) { const g = function* (b, kok) { for (let x = b; x; x = x.next?.block) { if (x.enabled !== false && !(x.disabledReasons || []).length) yield [x, kok]; for (const i of Object.values(x.inputs || {})) yield* g(i.block || i.shadow, kok); } }; for (const k of json.blocks?.blocks || []) yield* g(k, k); }

function renkCoz(r, p) { const m = /^var\(--([\w-]+)\)$/.exec(r || ''); return m ? p[{ 'ana-yazi': 'anaYazi', 'vurgu-yazi': 'vurguYazi' }[m[1]] || m[1]] : /^#[0-9a-f]{6}$/i.test(r || '') ? r : null; }

/** @returns [{ tur: 'uyari'|'bilgi', mesaj, yer: { sayfa, bilesen?, blok? } }] */
export function denetle(proje) {
  const l = []; if (proje.mod === 'kod') return l;
  const p = paletAl(proje.tema), sayfalar = new Set([...proje.sayfalar.map((s) => s.dosya), ...Object.keys(proje.dosyalar)]);
  const kartVar = proje.kart?.tur === 'uno' || proje.kart?.tur === 'mega', pinler = new Map(); let servo = null, nota = null; const pwm = [];

  for (const s of proje.sayfalar) {
    const ekle = (tur, mesaj, yer = {}) => l.push({ tur, mesaj, yer: { sayfa: s.dosya, ...yer } });
    const dugumler = [...gez(s.tasarim)].map(([d]) => d).filter((d) => d.tur !== 'sayfa');
    if (!s.baslik?.trim()) ekle('uyari', 'Sayfanın adı boş. Tarayıcı sekmesinde ne yazacağını Sayfa özelliklerinden ver.');

    /* ---- içerik ve erişilebilirlik */
    const basliklar = dugumler.filter((d) => d.tur === 'baslik'), duzey = (d) => Number(d.oz.duzey ?? 2);
    if (dugumler.length > 2 && !basliklar.some((d) => duzey(d) === 1)) ekle('bilgi', 'Sayfada ana başlık (h1) yok. En önemli başlığın düzeyini "ana başlık" yap.', basliklar[0] ? { bilesen: basliklar[0].ad } : {});
    if (basliklar.filter((d) => duzey(d) === 1).length > 1) ekle('bilgi', 'Birden çok ana başlık var. Ekran okuyucular için sayfada bir tane olsun.', { bilesen: basliklar.filter((d) => duzey(d) === 1)[1].ad });
    for (const d of dugumler) {
      const t = turBul(d.tur), o = { ...varsayilanlar(d.tur), ...d.oz };
      if (d.tur === 'resim' && !o.alt.trim()) ekle('uyari', `"${d.ad}" resminde ne olduğu yazılmamış. Göremeyen ziyaretçi hiçbir şey anlamaz.`, { bilesen: d.ad });
      if (d.tur === 'resim' && !o.kaynak) ekle('bilgi', `"${d.ad}" için resim seçilmemiş.`, { bilesen: d.ad });
      if (t.girdi && !o.etiket?.trim()) ekle('uyari', `"${d.ad}" kutusunun etiketi boş; ne yazılacağı belli değil.`, { bilesen: d.ad });
      if (d.tur === 'baglanti') { const h = (o.adres || '').trim(); if (!h || h === '#') ekle('uyari', `"${o.metin}" bağlantısı hiçbir yere gitmiyor.`, { bilesen: d.ad }); else if (/^#./.test(h) ? !dugumler.some((x) => `#${x.ad}` === h) && h !== '#sayfa' : !/^(https?:|mailto:|tel:)/i.test(h) && !sayfalar.has(h.split(/[?#]/)[0])) ekle('uyari', `"${o.metin}" bağlantısı "${h}" adresine gidiyor ama böyle bir sayfa yok.`, { bilesen: d.ad }); }
      const yazilar = [o.metin, o.kod, o.deger, ...(o.ogeler || [])].filter((x) => typeof x === 'string').join(' ');
      if (/(?<!\d)(?:\+?90[\s.-]?|0)?5\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}(?!\d)/.test(yazilar)) ekle('uyari', `"${d.ad}" içinde telefon numarası var. Yayınlanan sayfayı herkes görür.`, { bilesen: d.ad });
      else if (/(?<!\d)[1-9]\d{10}(?!\d)/.test(yazilar)) ekle('uyari', `"${d.ad}" içinde kimlik numarasına benzeyen bir sayı var. Yayınlanan sayfayı herkes görür.`, { bilesen: d.ad });
      if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(yazilar)) ekle('bilgi', `"${d.ad}" içinde e-posta adresi var. Herkesin görmesini istiyor musun?`, { bilesen: d.ad });
      if (t.metin && d.tur !== 'simge') {
        let zemin = null; for (let u = d; u && !zemin; u = ustBul(s.tasarim, u.ad)) zemin = renkCoz(u.stil?.zemin, p) || (u !== d && u.tur === 'kutu' && (u.oz.cerceve ?? true) ? p.yuzey : u.tur === 'sahne' ? p.yuzey : null);
        let yazi = null; for (let u = d; u && !yazi; u = ustBul(s.tasarim, u.ad)) yazi = renkCoz(u.stil?.renk, p);
        if (d.tur === 'dugme') { const cizgili = o.bicim === 'cizgili'; zemin = renkCoz(d.stil?.zemin, p) || (o.bicim === 'vurgulu' ? p.vurgu : cizgili ? zemin : p.ana); yazi = renkCoz(d.stil?.renk, p) || (o.bicim === 'vurgulu' ? p.vurguYazi : cizgili ? p.ana : p.anaYazi); } else if (d.tur === 'baglanti') yazi = renkCoz(d.stil?.renk, p) || p.ana;
        const k = karsitlik(yazi || p.yazi, zemin || p.zemin), buyuk = d.tur === 'baslik' || Number(d.stil?.boyut) >= 24;
        if (k !== null && k < (buyuk ? 3 : 4.5)) ekle('uyari', `"${d.ad}" zor okunuyor: yazı ve zemin rengi birbirine yakın (karşıtlık ${k.toFixed(1).replace('.', ',')}; en az ${buyuk ? '3' : '4,5'} olmalı).`, { bilesen: d.ad });
      }
    }

    /* ---- kamera ve kart */
    const b = [...bloklar(s.bloklar)], algi = b.find(([x]) => BLOKLAR[x.type]?.gerek), kamera = dugumler.some((d) => d.tur === 'kamera'), acan = b.some(([x]) => x.type === 'kam_ac' && x.fields?.T === 'ac') || /afi\.kamera\.baslat/.test(proje.dosyalar['ek.js'] || '') || b.some(([x]) => /afi\.kamera\.baslat/.test(x.fields?.K || ''));
    if (algi && !kamera && !acan) ekle('uyari', 'Kamera blokların var ama sayfada kamera açılmıyor. Sayfaya "Kamera" bileşenini ekle ya da bir düğmeye "kamerayı aç" bloğunu bağla.', { blok: algi[0].id });
    const kartli = b.find(([x]) => x.type.startsWith('kart_') && !/^kart_(baglan|olay|bagli)$/.test(x.type)), baglayan = dugumler.some((d) => d.tur === 'kartDugmesi') || b.some(([x]) => x.type === 'kart_baglan') || /afi\.kart\.baglan/.test(proje.dosyalar['ek.js'] || '');
    if (kartli && !baglayan) ekle('uyari', 'Kart blokların var ama sayfada karta bağlanma yok. Sayfaya "Kart düğmesi" ekle.', { blok: kartli[0].id });
    for (const [x, kok] of b) if (x.type === 'kart_baglan' && !(kok.type === 'olay_bilesen' && /^(click|dblclick|pointerdown|pointerup)$/.test(kok.fields?.O)) && !kok.type.startsWith('procedures')) ekle('uyari', 'Tarayıcı karta bağlanma iznini yalnızca bir tıklamayla ister. "Karta bağlan" bloğunu "düğme tıklanınca" olayına koy.', { blok: x.id });
    for (const [x] of b) {
      const f = x.fields || {}, isle = (pin, is) => { if (pin === undefined) return; const k = String(pin); if (!pinler.has(k)) pinler.set(k, new Map()); if (!pinler.get(k).has(is)) pinler.get(k).set(is, { sayfa: s.dosya, blok: x.id }); };
      if (x.type === 'kart_servo') { isle(f.PIN, 'servo'); servo ||= x.id; } else if (x.type === 'kart_nota') { isle(f.PIN, 'buzzer'); nota ||= x.id; } else if (/^kart_(dugme|basili)$/.test(x.type)) isle(f.PIN, 'düğme');
      else if (/^kart_(parlaklik|pwm)$/.test(x.type)) { isle(f.PIN, 'ışık'); pwm.push([Number(f.PIN), x.id, s.dosya]); } else if (/^kart_dijital/.test(x.type)) isle(f.PIN, 'ışık'); else if (x.type === 'kart_motor') { isle(f.I, 'motor'); isle(f.G, 'motor'); pwm.push([Number(f.I), x.id, s.dosya], [Number(f.G), x.id, s.dosya]); } else if (x.type === 'kart_mesafe') { isle(f.T, 'uzaklık algılayıcısı'); isle(f.Y, 'uzaklık algılayıcısı'); }
    }
  }
  for (const [pin, is] of pinler) if (is.size > 1) l.push({ tur: 'uyari', mesaj: `Pin ${pin} iki iş için kullanılıyor: ${[...is.keys()].join(' ve ')}. Birini başka bir pine taşı.`, yer: [...is.values()][1] });
  if (kartVar) for (const [pin, blok, sayfa] of pwm) {
    if (proje.kart.tur === 'uno' && servo && (pin === 9 || pin === 10)) l.push({ tur: 'uyari', mesaj: `Uno'da servo kullanılırken pin ${pin} parlaklık ayarlayamaz. 3, 5, 6 ya da 11 numaralı pini seç.`, yer: { sayfa, blok } });
    if (nota && (proje.kart.tur === 'uno' ? pin === 3 || pin === 11 : pin === 9 || pin === 10)) l.push({ tur: 'uyari', mesaj: `Buzzer çalarken pin ${pin} parlaklık ayarlayamaz. Başka bir pin seç.`, yer: { sayfa, blok } });
  }
  for (const [t, ad] of [['vucut', 'poz'], ['el', 'işaret'], ['yuz', 'ifade']]) for (const s of proje.pozlar?.[t] || []) if (s.ornekler.length < 3) l.push({ tur: 'bilgi', mesaj: `"${s.ad}" için yeterli örnek yok; bu ${ad} tanınmaz.`, yer: { ogret: t } });
  return l.sort((a, b) => (a.tur === 'uyari' ? 0 : 1) - (b.tur === 'uyari' ? 0 : 1));
}
