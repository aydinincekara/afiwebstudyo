import test from 'node:test';
import assert from 'node:assert/strict';
import { Kukla, KUKLA_POZLARI, ORAN } from '../../kaynak/studyo/kukla.js';
import { hazirPoz, elOku, aci, Kararli, basDonusu, govdeEgimi, POZLAR, ISARETLER } from '../../kaynak/calisma/poz.js';
import { Ogrenen, vucutOzelligi, elOzelligi } from '../../kaynak/calisma/ogren.js';

const HEPSI = new Set(['vucut', 'el', 'yuz', 'nesne']);
const kur = (poz) => { const k = new Kukla(); k.poz(poz); for (let i = 0; i < 60; i++) k.kare(0, HEPSI); return k; };
let tohum = 7; const rastgele = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647 - 0.5; };
const titret = (n, miktar) => Object.fromEntries(Object.entries(n).map(([ad, p]) => [ad, { ...p, x: p.x + rastgele() * miktar, y: p.y + rastgele() * miktar }]));

test('her hazır poz kuklada tanınır, aynasız görüntüde de', () => {
  for (const ad of Object.keys(POZLAR)) for (const ayna of [true, false]) {
    const s = kur(ad).kare(0, HEPSI, ayna);
    assert.equal(hazirPoz(s.vucutlar[0].noktalar, ORAN), ad, `${ad}, ayna ${ayna}`);
  }
  assert.deepEqual(Object.keys(KUKLA_POZLARI), Object.keys(POZLAR));
});

test('hazır pozlar algı titremesine dayanır', () => {
  for (const ad of Object.keys(POZLAR)) {
    const n = kur(ad).kare(0, HEPSI).vucutlar[0].noktalar;
    let dogru = 0;
    for (let i = 0; i < 200; i++) if (hazirPoz(titret(n, 0.02), ORAN) === ad) dogru++;
    assert.ok(dogru >= 190, `${ad}: 200 denemede ${dogru}`);
  }
});

test('sırada oturan öğrenci: bacaklar görünmezken üst gövde pozları çalışır', () => {
  for (const ad of ['kollarYukarida', 'sagKolYukarida', 'solKolYukarida', 'tPozu', 'duz']) {
    const n = kur(ad).kare(0, HEPSI).vucutlar[0].noktalar;
    for (const p of ['solKalca', 'sagKalca', 'solDiz', 'sagDiz', 'solAyakBilegi', 'sagAyakBilegi']) n[p].g = 0.1;
    assert.equal(hazirPoz(n, ORAN), ad);
  }
});

test('eğim yönü kişinin kendi sağına göredir', () => {
  for (const ayna of [true, false]) {
    assert.ok(govdeEgimi(kur('sagaEgilme').kare(0, HEPSI, ayna).vucutlar[0].noktalar, ORAN) > 15);
    assert.ok(govdeEgimi(kur('solaEgilme').kare(0, HEPSI, ayna).vucutlar[0].noktalar, ORAN) < -15);
  }
});

test('el işaretleri iki elde, kol nereye bakarsa baksın tanınır', () => {
  for (const isaret of Object.keys(ISARETLER)) for (const poz of ['duz', 'kollarYukarida', 'tPozu']) {
    const k = kur(poz);
    k.eller = { sag: isaret, sol: isaret };
    for (const e of k.kare(0, HEPSI).eller) assert.equal(e.isaret, isaret, `${isaret}, ${poz}, ${e.taraf} el`);
  }
});

test('açık parmak sayısı ve çimdik açıklığı', () => {
  const k = kur('kollarYukarida');
  const oku = (i) => { k.eller.sag = i; return k.kare(0, HEPSI).eller.find((e) => e.taraf === 'sag'); };
  assert.equal(oku('acikEl').parmak, 5);
  assert.equal(oku('yumruk').parmak, 0);
  assert.equal(oku('bir').parmak, 1);
  assert.equal(oku('iki').parmak, 2);
  assert.equal(oku('uc').parmak, 3);
  assert.ok(oku('cimdik').cimdik < 8);
  assert.ok(oku('acikEl').cimdik > 60);
});

test('açı hesabı', () => {
  const p = (x, y) => ({ x, y });
  assert.equal(Math.round(aci(p(0, 0), p(1, 0), p(1, 1))), 90);
  assert.equal(Math.round(aci(p(0, 0), p(1, 0), p(2, 0))), 180);
  assert.equal(Math.round(aci(p(0, 0), p(0.5, 0), p(0.5, 2 / 3), 4 / 3)), 90, 'görüntü oranı hesaba katılır');
});

test('kararlılık: kısa süren yanlış algı olay tetiklemez', () => {
  const k = new Kararli(200);
  k.yeni('a', 0); assert.equal(k.deger, null);
  k.yeni('a', 210); assert.equal(k.deger, 'a');
  k.yeni('b', 250); k.yeni('a', 300); k.yeni('b', 350); k.yeni('a', 400);
  assert.equal(k.deger, 'a');
  k.yeni('b', 500); k.yeni('b', 710); assert.equal(k.deger, 'b');
});

test('baş dönüşü matristen doğru okunur', () => {
  const R = (y) => { const c = Math.cos(y), s = Math.sin(y); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  assert.equal(basDonusu(R(Math.PI / 6)).yatay, 30);
  assert.deepEqual(basDonusu(null), { yatay: 0, dikey: 0, yan: 0 });
  // Gerçek bir fotoğraftan alınan matris: alın kameraya çeneden yakın, yani baş aşağı bakıyor.
  assert.equal(basDonusu([1, 0, 0, 0, 0, 0.966, 0.257, 0, -0.0048, -0.2574, 0.9662, 0, 0, 0, 0, 1]).dikey, -15);
});

test('Poz Öğret: kendi pozlarını az örnekle ayırır, yabancı duruşa "tanımadım" der', () => {
  const ornek = (ad, adet, m = 0.02) => { const n = kur(ad).kare(0, HEPSI).vucutlar[0].noktalar; return Array.from({ length: adet }, () => vucutOzelligi(titret(n, m), ORAN)); };
  const o = new Ogrenen('vucut', [{ ad: 'Bayrak', ornekler: ornek('sagKolYukarida', 12) }, { ad: 'Uçak', ornekler: ornek('tPozu', 12) }, { ad: 'Kral', ornekler: ornek('ellerBelde', 12) }]);
  for (const [poz, ad] of [['sagKolYukarida', 'Bayrak'], ['tPozu', 'Uçak'], ['ellerBelde', 'Kral']]) {
    const t = ornek(poz, 40, 0.025).map((v) => o.tani(v));
    assert.ok(t.filter((x) => x.ad === ad).length >= 38, `${ad}: ${t.filter((x) => x.ad === ad).length}/40`);
  }
  for (const yabanci of ['solKolYukarida', 'kollarYukarida', 'solaEgilme']) assert.equal(o.tani(ornek(yabanci, 1, 0)[0]).ad, null, yabanci);
  assert.equal(o.tani(null).ad, null);
});

test('Poz Öğret: kişinin yeri ve boyu sonucu değiştirmez, ayna fark etmez', () => {
  const n = kur('sagKolYukarida').kare(0, HEPSI).vucutlar[0].noktalar;
  const uzak = Object.fromEntries(Object.entries(n).map(([a, p]) => [a, { ...p, x: 0.1 + p.x * 0.45, y: 0.3 + p.y * 0.45 }]));
  const o = new Ogrenen('vucut', [{ ad: 'Bayrak', ornekler: [1, 2, 3].map(() => vucutOzelligi(n, ORAN)) }]);
  assert.equal(o.tani(vucutOzelligi(uzak, ORAN)).ad, 'Bayrak');
  assert.equal(o.tani(vucutOzelligi(kur('sagKolYukarida').kare(0, HEPSI, false).vucutlar[0].noktalar, ORAN, false)).ad, 'Bayrak');
});

test('Poz Öğret: sağ elle öğretilen işaret sol elle de tanınır', () => {
  const k = kur('kollarYukarida');
  const el = (taraf, isaret) => { k.eller[taraf] = isaret; const s = k.kare(0, HEPSI); const e = s.eller.find((x) => x.taraf === taraf); return elOzelligi(e.noktalar, taraf, ORAN); };
  const o = new Ogrenen('el', [{ ad: 'Dur', ornekler: [1, 2, 3].map(() => el('sag', 'acikEl')) }, { ad: 'Tamam', ornekler: [1, 2, 3].map(() => el('sag', 'basparmakYukari')) }]);
  assert.equal(o.tani(el('sol', 'acikEl')).ad, 'Dur');
  assert.equal(o.tani(el('sol', 'basparmakYukari')).ad, 'Tamam');
  assert.equal(o.tani(el('sol', 'yumruk')).ad, null);
});

test('kukla fareyle tutulup oynatılır', () => {
  const k = kur('duz');
  const t = k.tutamaklar().sagEl;
  assert.equal(k.tut(t.x / ORAN, t.y), 'sagEl');
  k.surukle(0.62, 0.12); k.birak();
  assert.equal(hazirPoz(k.kare(0, HEPSI).vucutlar[0].noktalar, ORAN), 'sagKolYukarida');
  assert.equal(k.tut(0.02, 0.02), null);
});
