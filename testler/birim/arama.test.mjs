// Blok arama: öğrencinin yazacağı sözler doğru bloğu başa getirir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { blokAra } from '../../kaynak/blok/arama.js';
import { BLOKLAR } from '../../kaynak/blok/tanimlar.js';

const ortam = { bilesenler: () => ['dugme1', 'kedi', 'puanYazisi'], degiskenler: [{ id: 'a', name: 'puan' }, { id: 'b', name: 'hız' }] };
const ilk = (s, o = ortam) => blokAra(s, o)[0];

test('günlük sözler doğru bloğu bulur', () => {
  for (const [soz, tip] of [['led', 'kart_dijital'], ['ışığı yak', 'kart_dijital'], ['ISIK', 'kart_dijital'], ['servo', 'kart_servo'], ['tıkla', 'olay_bilesen'], ['düğmeye tıklanınca', 'olay_bilesen'], ['eğer', 'controls_if'], ['if', 'controls_if'], ['döngü', 'olay_kare'], ['10 kez tekrarla', 'tekrarla'], ['çarpışma', 'sahne_degiyor'], ['geri sayım', 'veri_kalan'], ['rastgele', 'rastgele'], ['konuş', 'ses_konus'], ['renk değiştir', 'sayfa_stil'], ['hava durumu', 'veri_getir'], ['gülümseyince', 'yuz_ifade_olunca'], ['sensör', 'kart_analog'], ['bekle', 'bekle'], ['fotoğraf çek', 'kam_foto'], ['javascript', 'kod_js'], ['css', 'kod_css'], ['tablo', 'sayfa_tablo_ekle'], ['anket', 'sayfa_cubuk'], ['sayfaya git', 'sayfa_git'], ['liste', 'lists_create_with'], ['fonksiyon', 'procedures_defnoreturn']]) assert.equal(ilk(soz)?.type, tip, soz);
});

test('yazılan söz bir seçeneğe uyuyorsa blok o seçenekle gelir', () => {
  for (const [soz, tip, alan] of [['sağ ok', 'olay_tus', { T: 'ArrowRight' }], ['zıplat', 'sayfa_canlandir', { H: 'zipla' }], ['yumruk', 'el_isaret', { P: 'yumruk' }], ['bardak', 'nes_olay', { N: 'cup' }], ['kollar yukarıda', 'poz_olunca', { P: 'kollarYukarida' }], ['gizle', 'sayfa_gorunur', { T: 'gizle' }], ['çift tıklanınca', 'olay_bilesen', { O: 'dblclick' }]]) { const b = ilk(soz); assert.equal(b?.type, tip, soz); for (const [k, v] of Object.entries(alan)) assert.equal(b.fields[k], v, soz); }
});

test('sayfadaki bileşenler ve değişkenler adlarıyla bulunur', () => {
  assert.deepEqual([ilk('kedi gizle').type, ilk('kedi gizle').fields], ['sayfa_gorunur', { B: 'kedi', T: 'gizle' }]); assert.equal(ilk('kedi').fields.B, 'kedi');
  const p = ilk('puanı artır'); assert.equal(p.type, 'deg_artir'); assert.equal(p.fields.V.name, 'puan'); assert.equal(ilk('hız').fields.V.name, 'hız'); assert.equal(ilk('değişken').fields.V.name, 'hız', 'ad yazılmazsa son değişken'); assert.equal(ilk('değişken', {}).fields, undefined);
});

test('uygun blok yoksa liste boştur; boş söz ve dolgu sözler hata vermez', () => {
  for (const s of ['xyzq', '', '   ', '!?*', '((']) assert.deepEqual(blokAra(s, ortam), [], s); assert.ok(blokAra('ve', ortam).length && blokAra('a', ortam).length); assert.ok(blokAra('kedi', ortam).length <= 26);
});

test('her blok kendi cümlesiyle bulunur', () => {
  for (const [tip, b] of Object.entries(BLOKLAR)) {
    if (b.gizli || b.hazir) continue;
    const soz = b.mesaj.replace(/\{[^}]*\}/g, ' ').replace(/[^\p{L}\d]+/gu, ' ').trim(); if (soz.length < 4) continue; // yalnızca yuvalardan oluşan cümle
    assert.ok(blokAra(soz, ortam).some((x) => x.type === tip), `${tip}: ${soz}`);
  }
});
