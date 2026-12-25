// "Geçmiş" penceresi: solda saklanan hâller, sağda seçilenin görünüşü.
import { el, koy, pencere, bildir } from './dom.js';
import { kucukSayfa } from './kucuk-resim.js';
import { gecmis, sayilar } from './gecmis.js';

const saat = (t) => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const gun = (t) => { const g = (x) => new Date(x).setHours(0, 0, 0, 0), f = Math.round((g(Date.now()) - g(t)) / 864e5); return f < 1 ? 'Bugün' : f === 1 ? 'Dün' : new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); };
export const anAdi = (a) => `${gun(a.zaman) === 'Bugün' ? '' : `${gun(a.zaman).toLocaleLowerCase('tr')} `}${saat(a.zaman)}`;
const sayiYazi = (s) => ('dosya' in s ? `${s.dosya} dosya` : `${s.sayfa > 1 ? `${s.sayfa} sayfa, ` : ''}${s.bilesen} bileşen, ${s.blok} blok`);

/** @param d { proje, sayfa: şu anki sayfanın dosyası, kok, don(proje, an), kopyaAc(proje, an) } */
export async function gecmisPenceresi(d) {
  let l; try { l = await gecmis.liste(d.proje.kimlik); } catch { bildir('Bu tarayıcı geçmişi tutamıyor. Önemli yerlerde zip indir.', 'uyari', { sure: 8000 }); return; }
  let birak = () => {}, istek = 0;
  await pencere('Geçmiş', (kapat) => {
    const liste = el('div.gecmis-liste'), sahne = el('div.gecmis-resim', { 'aria-hidden': 'true' }), bilgi = el('p.gecmis-bilgi', { role: 'status' }), don = el('button.dugme.ana', { type: 'button', text: 'Bu hâline dön' }), kopya = el('button.dugme', { type: 'button', text: 'Kopya olarak aç' }), ad = el('input', { type: 'text', maxlength: 60, placeholder: 'Örnek: Menü bitti', 'aria-label': 'Şimdiki hâlinin adı' });
    new ResizeObserver(() => sahne.style.setProperty('--olcek', sahne.clientWidth / 1280)).observe(sahne);
    const goster = (p) => { birak(); birak = () => {}; const s = kucukSayfa(p, d.kok, d.sayfa); if (!s) { sahne.replaceChildren(); return; } birak = s.birak; sahne.replaceChildren(el('iframe', { sandbox: 'allow-same-origin', tabindex: -1, title: '', srcdoc: s.html })); };
    /** @param an null: şimdiki hâl */
    const sec = async (an, dugme) => {
      const n = ++istek; for (const b of liste.querySelectorAll('button')) b.setAttribute('aria-pressed', b === dugme); don.disabled = kopya.disabled = !an;
      if (!an) { goster(d.proje); bilgi.textContent = `Şimdiki hâli: ${sayiYazi(sayilar(d.proje))}`; return; }
      try { const p = await gecmis.oku(an); if (n !== istek) return; goster(p); bilgi.textContent = `${an.ad ? `“${an.ad}”, ` : ''}${anAdi(an)}: ${sayiYazi(an.sayi)}`; don.onclick = () => { kapat(); d.don(p, an); }; kopya.onclick = () => { kapat(); d.kopyaAc(p, an); }; }
      catch (h) { bilgi.textContent = h.message; don.disabled = kopya.disabled = true; }
    };
    const satir = (an, yazi, alt = '') => { const b = el('button', { type: 'button', 'aria-pressed': 'false', onclick: () => sec(an, b) }, el('b', { text: yazi }), alt && el('span', { text: alt })); return b; };
    const listeYaz = () => {
      const simdi = satir(null, 'Şimdiki hâli'), gruplar = new Map(); for (const a of l) { const g = gun(a.zaman); gruplar.set(g, [...(gruplar.get(g) || []), a]); }
      koy(liste, simdi, [...gruplar].map(([g, x]) => [el('h3', { text: g }), ...x.map((a) => satir(a, a.ad || saat(a.zaman), a.ad ? saat(a.zaman) : sayiYazi(a.sayi)))])); sec(null, simdi);
    };
    listeYaz();
    return [
      el('form.gecmis-sakla', { onsubmit: async (o) => { o.preventDefault(); const v = ad.value.trim(); if (!v) { ad.focus(); return; } try { await gecmis.sakla(d.proje, { tur: 'el', ad: v }); l = await gecmis.liste(d.proje.kimlik); ad.value = ''; listeYaz(); } catch { bildir('Saklanamadı. Bilgisayarda yer kalmamış olabilir.', 'hata'); } } }, ad, el('button.dugme', { type: 'submit', text: 'Şimdiki hâlini sakla' })),
      el('div.gecmis', {}, liste, el('div.gecmis-sag', {}, sahne, bilgi)),
      el('footer', {}, el('p.kucuk-yazi', { text: 'Proje, sen çalışırken birkaç dakikada bir kendiliğinden saklanır.' }), kopya, don)];
  }, { genis: true, sinif: 'gecmis-pencere' });
  birak();
}
