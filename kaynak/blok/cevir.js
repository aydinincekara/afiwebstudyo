// Cümle biçimindeki blok tanımlarını (tanimlar.js) Blockly'nin JSON biçimine ve araç kutusuna çevirir.
import { BLOKLAR, SECIMLER, SIRA } from './tanimlar.js';

const YUVA = /\{(\w+):(\w+)(?::([^{}]*))?\}/g;
const TAKILAN = { sayi: ['Number', 'sayi', 'NUM'], metin: [null, 'metin', 'TEXT'], herhangi: [null, 'serbest', 'TEXT'], renk: [['Renk', 'String'], 'renk', 'C'], mantik: ['Boolean'], liste: ['Array'] };

/** "{A:sayi:1} saniye" -> [{ad:'A', tur:'sayi', ilk:'1'}] */
export const yuvalar = (mesaj) => [...(mesaj || '').matchAll(YUVA)].map(([, ad, tur, ilk]) => ({ ad, tur, ilk }));

function alanTanimi({ ad, tur, ilk }, b) {
  const s = b.ilk?.[ad] ?? ilk;
  switch (tur) {
    case 'secim': return { type: 'field_dropdown', name: ad, options: SECIMLER[ilk] };
    case 'degisken': return { type: 'field_variable', name: ad, variable: ilk };
    case 'yazi': return { type: 'field_input', name: ad, text: s ?? '', spellcheck: false };
    case 'sayialani': return { type: 'field_number', name: ad, value: Number(s) || 0 };
    case 'renkalani': return { type: 'field_renk', name: ad, renk: s };
    case 'bilesen': return { type: 'field_bilesen', name: ad, suz: ilk || '' };
    case 'pin': { const [t, v] = (ilk || 'dijital:13').split(':'); return { type: 'field_pin', name: ad, tur: t, pin: v }; }
    case 'poz': case 'isaret': case 'ifade': case 'ifadehazir': case 'sayfa': case 'dosya': case 'ses': return { type: 'field_afi', name: ad, tur };
    case 'kod': { const [dil, ...v] = (ilk || 'js').split(':'); return { type: 'field_kod', name: ad, dil, kod: b.ilk?.[ad] ?? v.join(':') }; }
    case 'govde': return { type: 'input_statement', name: ad };
    default: {
      if (!TAKILAN[tur]) throw new Error(`Bilinmeyen yuva türü: ${tur}`);
      return { type: 'input_value', name: ad, ...(TAKILAN[tur][0] ? { check: TAKILAN[tur][0] } : {}) };
    }
  }
}

export function blocklyTanimi(tip) {
  const b = BLOKLAR[tip];
  if (!b || b.hazir) return null;
  const j = { type: tip, style: `${b.renk}${b.kok && b.kok !== 'css' ? '_sapka' : ''}`, inputsInline: true, tooltip: b.ipucu || '' };
  b.mesaj.split('\n').forEach((satir, i) => {
    const args = [];
    j[`message${i}`] = satir.replace(/%(?!\d)/g, '%%').replace(YUVA, (_, ad, tur, ilk) => { args.push(alanTanimi({ ad, tur, ilk }, b)); return `%${args.length}`; });
    if (args.length) j[`args${i}`] = args;
  });
  if (b.deger) j.output = 'cikti' in b ? b.cikti : typeof b.tip === 'string' ? b.tip : null;
  else if (b.kok) { if (b.kok !== 'css') j.nextStatement = null; }
  else { j.previousStatement = null; if (!b.son) j.nextStatement = null; }
  return j;
}
export const butunTanimlar = () => Object.keys(BLOKLAR).map(blocklyTanimi).filter(Boolean);

/** Yuvalarında ilk değerleri hazır duran blok (araç kutusu ve şablonlar için). */
export function dolu(tip) {
  const b = BLOKLAR[tip], inputs = {};
  for (const y of yuvalar(b.mesaj)) {
    const t = TAKILAN[y.tur];
    if (!t || t.length < 3 || y.ilk === undefined) continue;
    inputs[y.ad] = { shadow: { type: t[1], fields: { [t[2]]: t[1] === 'sayi' ? Number(y.ilk) || 0 : y.ilk } } };
  }
  return { kind: 'block', type: tip, ...(b.alanlar ? { fields: b.alanlar } : {}), ...(Object.keys(inputs).length ? { inputs } : {}) };
}

/** Araç kutusu: [ad, renk, simge, kategori anahtarları] */
export const KATEGORILER = [
  ['Olaylar', 'olay', ['olay']],
  ['Kontrol', 'kontrol', ['kontrol']],
  ['Mantık ve matematik', 'deger', ['mantik', '#Matematik', 'matematik']],
  ['Metin', 'deger', ['metin']],
  ['Değişkenler', 'degisken', 'DEGISKEN'],
  ['Listeler', 'deger', ['liste']],
  ['İşlevler', 'degisken', 'PROCEDURE'],
  null,
  ['Sayfa', 'sayfa', ['sayfa']],
  ['Çizim', 'medya', ['cizim']],
  ['Ses', 'medya', ['ses']],
  null,
  ['Kamera', 'algi', ['kamera']],
  ['Vücut ve pozlar', 'algi', ['vucut']],
  ['El', 'algi', ['el']],
  ['Yüz', 'algi', ['yuz']],
  ['Nesne', 'algi', ['nesne']],
  null,
  ['Kart (Arduino, ESP)', 'kart', ['kart']],
  null,
  ['Veri ve saat', 'veri', ['veri']],
  ['Kod: HTML, CSS, JS', 'kod', ['kod']],
];

/** Birden çok biçimi olan ya da içi dolu gelen bloklar */
export const EK = { controls_if: [{ kind: 'block', type: 'controls_if' }, { kind: 'block', type: 'controls_if', extraState: { hasElse: true } }], lists_create_with: [{ kind: 'block', type: 'lists_create_with', inline: true, extraState: { itemCount: 3 }, inputs: Object.fromEntries(['elma', 'armut', 'muz'].map((s, i) => [`ADD${i}`, { shadow: { type: 'serbest', fields: { TEXT: s } } }])) }] };

/** @param temel yalnızca temel bloklar mı? */
export function aracKutusu(temel = false) {
  const icerik = (anahtarlar) => anahtarlar.flatMap((k) => (k[0] === '#' ? [{ kind: 'label', text: k.slice(1) }] : SIRA[k].flatMap((t) => (t.startsWith('# ') ? [{ kind: 'label', text: t.slice(2) }] : temel && BLOKLAR[t].ileri ? [] : EK[t] || [dolu(t)]))));
  return { kind: 'categoryToolbox', contents: [{ kind: 'category', toolboxitemid: 'arama', name: 'Arama', cssConfig: { container: 'arama-bolumu', row: 'arama-satiri' }, contents: [] }, ...KATEGORILER.map((k) => (k ? { kind: 'category', name: k[0], categorystyle: k[1], ...(typeof k[2] === 'string' ? { custom: k[2] } : { contents: icerik(k[2]) }) } : { kind: 'sep' }))] }; // ilk bölüm gizlidir, arama sonuçlarını gösterir
}
export const kategorisi = (tip) => { for (const [k, l] of Object.entries(SIRA)) if (l.includes(tip)) return k; return null; };
