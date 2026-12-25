// "Yenilikler" penceresi: DEGISIKLIKLER.md dosyasındaki sürümleri gösterir.
import { el } from './dom.js';

/** "## 0.2.0 (25 Aralık 2026)" başlıklarını ve "- **Ad.** açıklama" satırlarını okur. */
export function surumleriOku(metin) {
  const l = [];
  for (const s of metin.split(/\r?\n/)) {
    const b = /^## (\S+)(?: \((.+)\))?/.exec(s), m = /^- (?:\*\*(.+?)\*\*\s*)?(.*)/.exec(s);
    if (b) l.push({ surum: b[1], tarih: b[2] || '', maddeler: [] }); else if (m && l.length) l.at(-1).maddeler.push({ ad: (m[1] || '').replace(/\.$/, ''), yazi: m[2] });
  }
  return l;
}
export const yenilikListesi = (surumler) => surumler.map((s, i) => el('section.surum', { class: i ? '' : 'son' }, el('h3', {}, `Sürüm ${s.surum}`, s.tarih && el('small', { text: s.tarih })), el('dl', {}, s.maddeler.map((m) => [m.ad && el('dt', { text: m.ad }), el('dd', { text: m.yazi })]))));
