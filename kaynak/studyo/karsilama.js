// Karşılama: üstte çalışan bir örnek (kuklanın kolu lambayı yakar), altında projeler, hazır siteler, kamera ve kart projeleri.
import { el, $, simge, menuAc } from './dom.js';
import { Goz } from '../calisma/goz.js';
import { Kukla } from './kukla.js';
import { Hat } from './hat.js';
import { SABLONLAR, SITELER } from './sablonlar.js';
import { KucukResimler } from './kucuk-resim.js';
import { kuklaTut, tuvalBoyu } from './kamera-paneli.js';
import { RENKLER } from '../blok/tanimlar.js';

const HALKA_RENGI = { vücut: RENKLER.algi, el: RENKLER.algi, yüz: RENKLER.algi, nesne: RENKLER.algi, öğretme: RENKLER.kontrol, kart: RENKLER.kart, sayfa: RENKLER.sayfa, ses: RENKLER.medya, çizim: RENKLER.medya, oyun: RENKLER.sayfa };
const once = (t) => { const d = (Date.now() - t) / 60000; return d < 2 ? 'az önce' : d < 60 ? `${Math.round(d)} dakika önce` : d < 1440 ? `${Math.round(d / 60)} saat önce` : d < 2880 ? 'dün' : new Date(t).toLocaleDateString('tr', { day: 'numeric', month: 'long', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); };
const ILK = 8; // Projelerim'de ilk bakışta görünenler

export class Karsilama {
  /** @param d { kok, yeni(), sablon(id), zipAc(), ac(kimlik), kopyala(kimlik), sil(proje), indir(kimlik), adDegistir(proje), projeler() } */
  constructor(kap, d) {
    this.kap = kap; this.d = d; this.resimler = new KucukResimler(d.kok, kap);
    $('#k-yeni').onclick = () => d.yeni(); $('#k-zip').onclick = () => d.zipAc();
    $('#siteler').append(...SITELER.map((s) => el('li', {}, el('button.site', { type: 'button', 'data-sablon': s.id, onclick: () => d.sablon(s.id) }, el('span.site-resim', {}, this.#siteResmi(s)), el('b', { text: s.ad }), el('span.sablon-yazi', { text: s.aciklama })))));
    $('#sablonlar').append(...SABLONLAR.map((s) => el('li', {}, el('button.sablon', { type: 'button', 'data-sablon': s.id, onclick: () => d.sablon(s.id) }, el('span.zincir', { 'aria-hidden': 'true' }, s.halkalar.map((h) => el('i', { text: h, style: { background: HALKA_RENGI[h] } }))), el('b', { text: s.ad }), el('span.sablon-yazi', { text: s.aciklama })))));
    this.#gosteri();
  }

  /** Sayfanın bütünü tek uzun resimdir; üstüne gelince sonuna kadar kayar. Süre sayfanın uzunluğuna göredir. */
  #siteResmi(s) { const r = el('img', { src: `studyo/siteler/${s.id}.webp`, alt: '', loading: 'lazy', decoding: 'async' }); r.addEventListener('load', () => r.style.setProperty('--sure', `${Math.max(1, (r.naturalHeight / r.naturalWidth - 0.75) * 2.6).toFixed(1)}s`), { once: true }); return r; }

  /** Sahnedeki kukla gerçek algı hattıyla çalışır; canlandırma değildir. */
  #gosteri() {
    const kukla = this.kukla = new Kukla(), goz = this.goz = new Goz(), tuval = $('#gosteri'), lamba = { sag: $('#lamba-sag'), sol: $('#lamba-sol') };
    goz.kukla = kukla; goz.iste('vucut'); kukla.yuz.gulumseme = 75;
    const aygit = new Map([['p13', { tur: 'led', pin: 13, parlaklik: 0 }], ['p12', { tur: 'led', pin: 12, parlaklik: 0 }]]);
    const hat = new Hat($('#gosteri-hat'), { goz, kart: { bagli: true, durum: 'bagli' }, aygitlar: () => aygit, kartAdi: () => 'Kart', blokMetni: (i) => i, git: () => {} });
    let onceki = '', dokunuldu = false;
    kuklaTut(tuval, kukla, { ilkDokunus: () => { dokunuldu = true; } });
    goz.dinle((s) => {
      const p = s.poz.hazir, sag = p === 'sagKolYukarida' || p === 'kollarYukarida', sol = p === 'solKolYukarida' || p === 'kollarYukarida', d = `${sag}${sol}`;
      if (d !== onceki) { onceki = d; aygit.get('p13').parlaklik = sag ? 1 : 0; aygit.get('p12').parlaklik = sol ? 1 : 0; lamba.sag.classList.toggle('yandi', sag); lamba.sol.classList.toggle('yandi', sol); if (sag || sol) hat.iz(sag && sol ? 'iki kol kalkınca' : sag ? 'sağ kol kalkınca' : 'sol kol kalkınca'); }
      if (tuvalBoyu(tuval)) { const c = tuval.getContext('2d'); c.clearRect(0, 0, tuval.width, tuval.height); kukla.ciz(c, tuval.width, tuval.height, true, { saydam: true }); }
      if (s.zaman - (this.sonHat || 0) > 150) { this.sonHat = s.zaman; hat.guncelle(); }
    });
    // Bir kez el sallar: oynatılabildiği anlaşılsın.
    const salla = () => { if (dokunuldu || !this.acik) return; kukla.poz('sagKolYukarida'); setTimeout(() => { if (!dokunuldu) kukla.poz('duz'); }, 1500); };
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(salla, 1100);
  }

  async goster() { this.acik = true; this.kap.hidden = false; this.goz.ac({ kaynak: 'kukla' }).catch(() => {}); await this.listele(); }
  gizle() { this.acik = false; this.kap.hidden = true; this.goz.kapat(); this.resimler.bosalt(); $('#proje-listesi').replaceChildren(); }

  async listele() {
    const l = await this.d.projeler(); this.resimler.bosalt(); if (!this.acik) return;
    const gorunen = this.hepsi ? l : l.slice(0, ILK), dugme = $('#proje-hepsi'); $('#projelerim').hidden = !l.length;
    dugme.hidden = l.length <= ILK; dugme.textContent = this.hepsi ? 'Son projeleri göster' : `Bütün projeleri göster (${l.length})`; dugme.onclick = () => { this.hepsi = !this.hepsi; this.listele(); };
    $('#proje-listesi').replaceChildren(...gorunen.map((p) => el('li.proje', {}, this.resimler.kutu(p),
      el('button.proje-ac', { type: 'button', onclick: () => this.d.ac(p.kimlik) }, el('b', { text: p.ad }), el('span', { text: `${once(p.degisim)}, ${p.mod === 'kod' ? 'kod projesi' : p.sayfalar.length > 1 ? `${p.sayfalar.length} sayfa` : 'tek sayfa'}` })),
      el('button.ikon', { type: 'button', 'aria-label': `${p.ad}: işlemler`, 'aria-haspopup': 'menu', onclick: (o) => menuAc(o.currentTarget, [{ ad: 'Adını değiştir', simge: 'kalem', is: () => this.d.adDegistir(p) }, { ad: 'Zip indir', simge: 'indir', is: () => this.d.indir(p.kimlik) }, { ad: 'Çoğalt', simge: 'kopya', is: () => this.d.kopyala(p.kimlik) }, '-', { ad: 'Sil', simge: 'sil', is: () => this.d.sil(p) }]) }, simge('menu')))));
  }
}
