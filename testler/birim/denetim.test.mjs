// Denetim: yayınlamadan önceki uyarılar gerçekten sorun varken çıkmalı, düzgün sayfada susmalı.
import test from 'node:test';
import assert from 'node:assert/strict';
import { projeYap } from '../../kaynak/studyo/proje.js';
import { denetle } from '../../kaynak/studyo/denetim.js';
import * as M from '../../kaynak/tasarim/model.js';

function kur(...parcalar) { const p = projeYap('Deneme'), k = p.sayfalar[0].tasarim; for (const [tur, oz = {}, stil = {}] of parcalar) { const d = M.yeni(k, tur); Object.assign(d.oz, oz); Object.assign(d.stil, stil); M.ekle(k, d, 'sayfa'); } return p; }
const blokKoy = (p, ...l) => { for (const [type, fields, kok] of l) p.sayfalar[0].bloklar.blocks.blocks.push(kok ? { ...kok, id: `k${type}`, next: { block: { type, id: type, fields } } } : { type, id: type, fields }); return p; };
const mesajlar = (p) => denetle(p).map((x) => x.mesaj).join('\n');
const TIK = { type: 'olay_bilesen', fields: { B: 'dugme1', O: 'click' } };

test('düzgün sayfada uyarı yok', () => {
  const p = kur(['baslik', { duzey: '1' }], ['yazi'], ['kamera'], ['kartDugmesi'], ['dugme'], ['resim', { alt: 'Uyuyan kedi', kaynak: 'resimler/a.png' }], ['baglanti', { adres: 'index.html' }], ['yaziKutusu']);
  blokKoy(p, ['kart_dijital', { PIN: '13', T: 'ac' }, { type: 'poz_olunca', fields: { P: 'tPozu', T: 'olunca' } }]);
  assert.deepEqual(denetle(p), []);
});
test('içerik uyarıları', () => {
  const m = mesajlar(kur(['resim'], ['baglanti'], ['baglanti', { adres: 'yok.html', metin: 'Git' }], ['yazi', { metin: 'Ara: 0532 123 45 67' }], ['yazi', { metin: 'ayse@ornek.com' }], ['yaziKutusu', { etiket: '' }]));
  for (const b of [/ne olduğu yazılmamış/, /hiçbir yere gitmiyor/, /"yok.html" adresine gidiyor/, /telefon numarası/, /e-posta/, /etiketi boş/, /ana başlık \(h1\) yok/]) assert.match(m, b);
  assert.doesNotMatch(mesajlar(kur(['yazi', { metin: '2026 yılında 12345 kişi' }])), /telefon|kimlik/);
});
test('okunaklılık: tema renkleri ve üstteki kutunun zemini hesaba katılır', () => {
  assert.match(mesajlar(kur(['yazi', {}, { renk: '#CCCCCC' }])), /zor okunuyor/); assert.doesNotMatch(mesajlar(kur(['yazi', {}, { renk: '#FFFFFF', zemin: '#1B1A3D' }])), /zor okunuyor/); assert.doesNotMatch(mesajlar(kur(['dugme'], ['dugme', { bicim: 'vurgulu' }], ['dugme', { bicim: 'cizgili' }], ['baglanti', { adres: 'index.html' }])), /zor okunuyor/);
  const p = kur(['bolum', {}, { zemin: 'var(--ana)', renk: 'var(--ana-yazi)' }]); M.ekle(p.sayfalar[0].tasarim, M.yeni(p.sayfalar[0].tasarim, 'yazi'), 'bolum1'); assert.doesNotMatch(mesajlar(p), /zor okunuyor/);
});
test('kamera ve kart: açan ya da bağlayan yoksa söyler', () => {
  assert.match(mesajlar(blokKoy(kur(), ['poz_olunca', { P: 'tPozu', T: 'olunca' }])), /kamera açılmıyor/); assert.doesNotMatch(mesajlar(blokKoy(kur(['kamera']), ['poz_olunca', { P: 'tPozu', T: 'olunca' }])), /kamera açılmıyor/);
  assert.match(mesajlar(blokKoy(kur(['dugme']), ['kart_dijital', { PIN: '13', T: 'ac' }, TIK])), /karta bağlanma yok/); assert.match(mesajlar(blokKoy(kur(['dugme']), ['kart_baglan', { Y: 'usb' }, { type: 'olay_basla' }])), /yalnızca bir tıklamayla/); assert.doesNotMatch(mesajlar(blokKoy(kur(['dugme']), ['kart_baglan', { Y: 'usb' }, TIK])), /tıklamayla/);
});
test('pin çakışmaları karta göre', () => {
  const p = blokKoy(kur(['kartDugmesi'], ['dugme']), ['kart_servo', { PIN: '9' }, TIK], ['kart_parlaklik', { PIN: '10' }, { ...TIK }], ['kart_nota', { PIN: '8' }, { ...TIK }], ['kart_pwm', { PIN: '3' }, { ...TIK }], ['kart_dugme', { PIN: '8', T: 'basilinca' }]);
  const m = mesajlar(p); assert.match(m, /pin 10 parlaklık/); assert.match(m, /Buzzer çalarken pin 3/); assert.match(m, /Pin 8 iki iş için/); p.kart.tur = 'esp32'; assert.doesNotMatch(mesajlar(p), /parlaklık ayarlayamaz/);
});
