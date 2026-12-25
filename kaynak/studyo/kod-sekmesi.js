// Kod sekmesi: projenin bütün dosyaları. Blok projesinde üretilen dosyalar okunur, ek.js ve ek.css yazılır.
import { el, koy, simge, bildir, menuAc, onayla, sor } from './dom.js';
import { KodDuzenleyici } from './kod-duzenleyici.js';
import { ikiliMi, METIN_UZANTI, mimeBul } from './proje.js';

const uzanti = (ad) => ad.split('.').pop().toLowerCase();
const dilBul = (ad) => ({ html: 'html', htm: 'html', css: 'css', js: 'js', mjs: 'js', json: 'json' })[uzanti(ad)] || 'metin';
const ACIKLAMA = { 'ek.js': 'Bütün sayfalarda çalışan kendi JavaScript kodun. Bileşenleri ve afi işlevlerini adlarıyla kullan.', 'ek.css': 'Bütün sayfalara uygulanan kendi CSS kuralların.' };

export class KodSekmesi {
  /** @param d { proje(), uretilen() => Map, sayfa(), degisti(ad), adlar(), dosyaEkle(), kodaGec(), adres(yol), sorunlar() } */
  constructor(kap, d) {
    this.d = d; this.dosya = null;
    this.agac = el('nav.dosya-agaci', { 'aria-label': 'Dosyalar' }); this.ust = el('div.kod-ust'); this.govde = el('div.kod-govde'); this.duz = el('div.kod-duz'); this.gorsel = el('div.kod-gorsel', { hidden: true });
    this.govde.append(this.duz, this.gorsel); kap.append(this.agac, el('div.kod-orta', {}, this.ust, this.govde));
  }
  get #blokProjesi() { return this.d.proje().mod !== 'kod'; }
  #dosyalar() { const p = this.d.proje(), u = this.#blokProjesi ? [...this.d.uretilen().keys()].filter((a) => !(a in p.dosyalar)) : [], k = Object.keys(p.dosyalar); return { uretilen: u, kendi: k }; }
  #icerik(ad) { const p = this.d.proje(); return ad in p.dosyalar ? p.dosyalar[ad] : this.d.uretilen().get(ad); }
  #uretilenMi(ad) { return this.#blokProjesi && !(ad in this.d.proje().dosyalar); }

  goster() { if (!this.dosya || this.#icerik(this.dosya) === undefined) this.dosya = this.#blokProjesi ? this.d.sayfa().replace(/\.html$/, '.js') : 'index.html'; if (this.#icerik(this.dosya) === undefined) this.dosya = this.#dosyalar().uretilen[0] || this.#dosyalar().kendi[0]; this.listele(); if (this.dosya) this.ac(this.dosya); }
  listele() {
    const { uretilen, kendi } = this.#dosyalar(), sorunlu = new Set(this.d.sorunlar().map((s) => s.dosya).filter(Boolean));
    const satir = (ad) => el('button.dosya', { type: 'button', class: [ad === this.dosya ? 'secili' : '', sorunlu.has(ad) ? 'sorunlu' : ''].join(' '), 'aria-current': ad === this.dosya ? 'true' : null, onclick: () => this.ac(ad), oncontextmenu: (o) => { if (!this.#uretilenMi(ad)) { o.preventDefault(); this.#menu(o.currentTarget, ad); } } }, simge(/\.(png|jpe?g|gif|webp|svg)$/i.test(ad) ? 'resim' : 'dosya', 16), el('span', { text: ad }), this.#uretilenMi(ad) && simge('kilit', 13));
    const sirala = (l) => l.sort((a, b) => (a.includes('/') - b.includes('/')) || a.localeCompare(b, 'tr'));
    koy(this.agac, uretilen.length > 0 && [el('h3', { text: 'Stüdyonun yazdıkları' }), ...uretilen.map(satir)], el('h3', {}, this.#blokProjesi ? 'Senin dosyaların' : 'Dosyalar', el('button.ikon', { type: 'button', 'aria-label': 'Dosya ekle', title: 'Dosya ekle', onclick: (o) => this.#ekleMenu(o.currentTarget) }, simge('arti', 16))), ...sirala(kendi).map(satir),
      this.#blokProjesi && el('div.koda-gec', {}, el('p', { text: 'Üretilen dosyaları da elle düzenlemek istersen projenin kod kopyasını aç.' }), el('button.dugme.kucuk', { type: 'button', text: 'Koda geç', onclick: () => this.d.kodaGec() })));
  }
  #ekleMenu(dugme) { menuAc(dugme, [{ ad: 'Yeni dosya', simge: 'dosya', is: () => this.#yeni() }, { ad: 'Bilgisayardan yükle', simge: 'yukle', is: async () => { const y = await this.d.dosyaEkle(); if (y) { this.listele(); this.ac(y); } } }]); }
  #menu(dugme, ad) {
    const sabit = this.#blokProjesi && /^ek\.(js|css)$/.test(ad);
    menuAc(dugme, [{ ad: 'Adını değiştir', simge: 'kalem', pasif: sabit, is: async () => { const y = await sor('Dosyanın yeni adı', { ilk: ad, denetle: (v) => this.#adDenetle(v, ad) }); if (!y || y === ad) return; const p = this.d.proje(); p.dosyalar = Object.fromEntries(Object.entries(p.dosyalar).map(([k, v]) => [k === ad ? y : k, v])); if (this.dosya === ad) this.dosya = y; this.d.degisti(y); this.listele(); this.ac(this.dosya); } }, { ad: 'Sil', simge: 'sil', pasif: sabit, is: async () => { if (!await onayla('Dosyayı sil', `"${ad}" silinsin mi? Bu geri alınamaz.`, 'Sil', { tehlikeli: true })) return; delete this.d.proje().dosyalar[ad]; this.d.degisti(ad); if (this.dosya === ad) this.dosya = null; this.goster(); } }]);
  }
  #adDenetle(v, eski = '') { if (!v) return 'Bir ad yaz.'; if (!/^[\w.-]+(\/[\w.-]+)*$/.test(v) || v.includes('..')) return 'Dosya adında Türkçe harf ve boşluk kullanma. Örnek: resimler/kedi.png'; if (!/\.\w+$/.test(v)) return 'Uzantısını da yaz: .html, .css, .js'; if (/^afi\//.test(v)) return '"afi" klasörü stüdyonundur, başka bir ad seç.'; return v !== eski && this.#icerik(v) !== undefined ? 'Bu adda bir dosya var.' : null; }
  async #yeni() {
    const ad = await sor('Yeni dosya', { ilk: this.#blokProjesi ? 'veri.json' : 'sayfa2.html', etiket: 'Dosyanın adı', evet: 'Oluştur', denetle: (v) => this.#adDenetle(v) }); if (!ad) return;
    this.d.proje().dosyalar[ad] = uzanti(ad) === 'html' ? '<!doctype html>\n<html lang="tr">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Yeni sayfa</title>\n  <link rel="stylesheet" href="stil.css">\n</head>\n<body>\n  <h1>Yeni sayfa</h1>\n</body>\n</html>\n' : uzanti(ad) === 'json' ? '{\n}\n' : '';
    this.d.degisti(ad); this.listele(); this.ac(ad);
  }

  ac(ad, satir = null) {
    const v = this.#icerik(ad); if (v === undefined) return; const degisti = this.dosya !== ad || !this.acilan; this.dosya = ad;
    for (const b of this.agac.querySelectorAll('.dosya')) { const s = b.querySelector('span:not(.sm)').textContent === ad; b.classList.toggle('secili', s); }
    const uret = this.#uretilenMi(ad), metin = !ikiliMi(v) || METIN_UZANTI.test(ad);
    koy(this.ust, el('b', { text: ad }), el('span', { text: uret ? 'Bu dosyayı bloklar ve tasarım yazar; buradan okunur.' : this.#blokProjesi ? ACIKLAMA[ad] || '' : '' }), !uret && !(this.#blokProjesi && /^ek\./.test(ad)) && el('button.ikon', { type: 'button', 'aria-label': 'Dosya işlemleri', onclick: (o) => this.#menu(o.currentTarget, ad) }, simge('menu')));
    this.duz.hidden = !metin; this.gorsel.hidden = metin;
    if (!metin) { const a = this.d.adres(ad), t = mimeBul(ad); this.gorsel.replaceChildren(t.startsWith('image') ? el('img', { src: a, alt: ad }) : t.startsWith('audio') ? el('audio', { src: a, controls: true }) : t.startsWith('video') ? el('video', { src: a, controls: true }) : el('p', { text: 'Bu dosya burada gösterilemiyor.' }), el('p', { text: `${(v.length / 1024).toFixed(0)} KB` })); this.acilan = ad; return; }
    if (!this.kod) this.kod = new KodDuzenleyici(this.duz, { metin: '', degisti: (m) => { if (!this.#uretilenMi(this.dosya)) { this.d.proje().dosyalar[this.dosya] = m; this.d.degisti(this.dosya); } }, adlar: () => this.d.adlar(), imlec: null });
    if (degisti || this.acilan !== ad) this.kod.ac(v, dilBul(ad), uret); else this.kod.guncelle(v);
    this.acilan = ad; if (satir) this.kod.satiraGit(satir);
  }
  /** Bloklar değişti: açık duran üretilmiş dosya tazelensin. */
  tazele() { if (!this.agac.offsetParent) return; if (this.dosya && this.#uretilenMi(this.dosya)) { const v = this.#icerik(this.dosya); if (v === undefined) { this.goster(); return; } this.kod?.guncelle(v); } this.listele(); }
  sifirla() { this.dosya = null; this.acilan = null; }
}
export { bildir };
