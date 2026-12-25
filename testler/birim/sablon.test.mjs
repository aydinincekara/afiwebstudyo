// Hazır projeler: hepsi sorunsuz derlenir, denetimden uyarısız geçer, Blockly'nin yükleyebileceği biçimdedir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { SABLONLAR, SITELER, sablondan } from '../../kaynak/studyo/sablonlar.js';
import { gez } from '../../kaynak/tasarim/model.js';
import { derle } from '../../kaynak/studyo/proje.js';
import { denetle } from '../../kaynak/studyo/denetim.js';
import { Ogrenen } from '../../kaynak/calisma/ogren.js';

for (const s of SABLONLAR) test(`şablon: ${s.ad}`, () => {
  const p = sablondan(s.id), r = derle(p);
  assert.deepEqual(r.sorunlar, []); for (const x of r.sayfalar) if (x.kod) new (Object.getPrototypeOf(async () => {}).constructor)(x.kod);
  assert.deepEqual(denetle(p).filter((x) => x.tur === 'uyari'), []); JSON.parse(JSON.stringify(p));
});
test('öğretme şablonunun örnekleri birbirinden ayrılıyor', () => { const o = new Ogrenen('vucut', sablondan('ogret').pozlar.vucut); for (const s of o.siniflar) { assert.ok(s.ornekler.length >= 15); assert.equal(o.tani(s.ornekler[3]).ad, s.ad); } });

for (const s of SITELER) test(`hazır site: ${s.ad}`, () => {
  const p = sablondan(s.id), r = derle(p), sayfalar = p.sayfalar.map((x) => x.dosya), kullanilan = new Set();
  assert.deepEqual(r.sorunlar, []); for (const x of r.sayfalar) if (x.kod) new (Object.getPrototypeOf(async () => {}).constructor)(x.kod);
  assert.deepEqual(denetle(p).filter((x) => x.tur === 'uyari'), []);
  for (const x of p.sayfalar) {
    const adlar = new Set([...gez(x.tasarim)].map(([d]) => d.ad)); assert.equal([...gez(x.tasarim)].filter(([d]) => d.tur === 'baslik' && d.oz.duzey === '1').length, 1, `${x.dosya}: bir ana başlık`);
    for (const [d] of gez(x.tasarim)) {
      for (const y of [d.oz?.kaynak, d.stil?.zeminResim]) if (y) { assert.ok(y in p.dosyalar, `${x.dosya}: ${y} yok`); kullanilan.add(y); }
      if (d.tur === 'resim' && d.oz.kaynak) assert.ok(d.oz.alt, `${d.ad}: resmin açıklaması yok`);
      if (d.oz?.adres) assert.ok(d.oz.adres.startsWith('#') ? adlar.has(d.oz.adres.slice(1)) : sayfalar.includes(d.oz.adres), `${x.dosya}: ${d.oz.adres} yok`);
    }
  }
  const metin = [...r.dosyalar].filter(([, v]) => typeof v === 'string').map(([, v]) => v).join('\n');
  for (const y of Object.keys(p.dosyalar).filter((y) => y.startsWith('resimler/'))) assert.ok(kullanilan.has(y) || metin.includes(y), `${y} kullanılmıyor`);
  assert.deepEqual(metin.match(/https?:\/\/(?!www\.w3\.org\/)[^\s"')]+/g), null, 'dışarıdan bir şey yüklenmez'); assert.ok(p.tema.simge && s.aciklama);
  assert.ok(existsSync(new URL(`../../studyo/siteler/${s.id}.webp`, import.meta.url)), 'başlangıç sayfasındaki resmi: node araclar/site-resimleri.mjs');
});
