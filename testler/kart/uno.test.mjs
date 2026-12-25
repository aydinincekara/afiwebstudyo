// Kart yazılımının gerçek hex dosyası sanal Uno'da komut komut denenir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SanalUno } from '../yardimci/sanal-uno.mjs';

const hex = readFileSync(new URL('../../kart-yazilimi/hex/afi_kart_uno.hex', import.meta.url), 'utf8');
const ac = () => { const u = new SanalUno(hex); u.calistir(60); return u; };
const yakin = (a, b, pay, ne) => assert.ok(Math.abs(a - b) <= pay, `${ne}: ${a.toFixed(2)}, beklenen ${b} ± ${pay}`);

test('açılınca kendini tanıtır, ? ile yeniden tanıtır', () => {
  const u = ac();
  assert.deepEqual(u.satirlar, ['AFI 1 uno']);
  assert.deepEqual(u.komut('?'), ['AFI 1 uno']);
});

test('D: dijital pin açılır, kapanır', () => {
  const u = ac();
  u.komut('D 13 1'); assert.equal(u.pinDurumu(13), 1);
  u.komut('D 13 0'); assert.equal(u.pinDurumu(13), 0);
  u.komut('D 14 1'); assert.equal(u.pinDurumu(14), 1, 'A0 da dijital çıkış olabilir');
});

test('P: PWM oranı doğru; PWM olmayan pinde uyarır ama ışığı açar', () => {
  const u = ac();
  u.komut('P 9 128');
  let d = u.darbeler(9, 40);
  yakin(d.acik / d.aralik, 128 / 255, 0.01, 'pin 9 oranı');
  u.komut('P 5 51');
  d = u.darbeler(5, 40);
  yakin(d.acik / d.aralik, 0.2, 0.01, 'pin 5 oranı');
  assert.match(u.komut('P 7 200').join(), /! pin 7: bu pinde PWM yok/);
  assert.equal(u.pinDurumu(7), 1);
  assert.deepEqual(u.komut('P 7 255'), []);
});

test('S: servo darbeleri 20 ms arayla, açıya göre 544-2400 mikrosaniye', () => {
  const u = ac();
  for (const [aci, us] of [[0, 544], [90, 1472], [180, 2400], [45, 1008]]) {
    u.komut(`S 9 ${aci}`, 30);
    const d = u.darbeler(9, 200);
    yakin(d.acik, us, 6, `${aci} derece`);
    yakin(d.aralik, 20000, 40, 'tekrar aralığı');
    assert.ok(d.acikEnCok - d.acikEnAz < 12, `titreme ${d.acikEnCok - d.acikEnAz}`);
  }
});

test('S: sekiz servo aynı anda, biri bırakılınca ötekiler etkilenmez', () => {
  const u = ac();
  const pinler = [2, 3, 4, 5, 6, 7, 8, 9];
  pinler.forEach((p, i) => u.komut(`S ${p} ${i * 25}`));
  u.calistir(40);
  pinler.forEach((p, i) => yakin(u.darbeler(p, 100).acik, 544 + (1856 * i * 25) / 180, 8, `servo ${p}`));
  assert.match(u.komut('S 10 90').join(), /en cok 8 servo/);
  u.komut('S 5 -1', 30);
  assert.equal(u.darbeler(5, 100).adet, 0);
  yakin(u.darbeler(6, 100).acik, 544 + (1856 * 100) / 180, 8, 'servo 6');
});

test('servo varken 9 ve 10 numaralı pinlerde PWM istenirse açıklar', () => {
  const u = ac();
  u.komut('S 4 90');
  assert.match(u.komut('P 10 100').join(), /servo varken PWM olmaz/);
  u.komut('P 5 128');
  const d = u.darbeler(5, 40);
  yakin(d.acik / d.aralik, 128 / 255, 0.01, 'pin 5 etkilenmez');
});

test('T: ses frekansı ve süresi', () => {
  const u = ac();
  u.komut('T 8 440 300', 10);
  yakin(1e6 / u.darbeler(8, 200).aralik, 440, 4, 'frekans');
  u.calistir(150);
  assert.equal(u.darbeler(8, 100).adet, 0, 'süre dolunca susar');
  u.komut('T 8 1000 0', 10);
  yakin(1e6 / u.darbeler(8, 100).aralik, 1000, 8, 'sürekli ses');
  u.komut('T 8 0 0');
  assert.equal(u.darbeler(8, 60).adet, 0);
});

test('I: düğme izlenir, sıçrama tek olay sayılır', () => {
  const u = ac();
  u.girisYap(2, 1);
  assert.deepEqual(u.komut('I 2 1'), ['d 2 1']);
  assert.equal(u.pinDurumu(2), 3, 'iç direnç açık');
  let n = u.satirlar.length;
  for (let i = 0; i < 6; i++) { u.girisYap(2, i % 2); u.calistir(1); }
  u.girisYap(2, 0); u.calistir(30);
  assert.deepEqual(u.satirlar.slice(n), ['d 2 0']);
  n = u.satirlar.length;
  u.girisYap(2, 1); u.calistir(30);
  assert.deepEqual(u.satirlar.slice(n), ['d 2 1']);
});

test('A: analog değer aralıkla okunur, değişmezse saniyede bir yollanır', () => {
  const u = ac();
  u.analogYap(0, 512);
  u.komut('A 0 50', 40);
  const ilk = u.satirlar.filter((s) => s.startsWith('a 0'));
  assert.equal(ilk.length, 1);
  yakin(Number(ilk[0].split(' ')[2]), 512, 2, 'değer');
  let n = u.satirlar.length;
  u.calistir(900);
  assert.equal(u.satirlar.length, n, 'değişmeyen değer hattı doldurmaz');
  u.analogYap(0, 800); u.calistir(60);
  yakin(Number(u.satirlar.at(-1).split(' ')[2]), 800, 2, 'yeni değer');
  n = u.satirlar.length;
  u.komut('A 0 0'); u.analogYap(0, 100); u.calistir(300);
  assert.equal(u.satirlar.length, n, 'izleme bırakıldı');
  assert.match(u.komut('A 9 50').join(), /boyle analog giris yok/);
});

test('U: HC-SR04 uzaklığı, yankı yoksa -1', () => {
  const u = ac();
  u.mesafeler.push({ tetik: 7, yanki: 6, cm: 23 });
  u.komut('U 7 6 100', 140);
  let s = u.satirlar.filter((x) => x.startsWith('u 7'));
  yakin(Number(s.at(-1).split(' ')[2]), 23, 1, 'cm');
  u.mesafeler[0].cm = 150; u.calistir(250);
  s = u.satirlar.filter((x) => x.startsWith('u 7'));
  yakin(Number(s.at(-1).split(' ')[2]), 150, 2, 'cm');
  u.mesafeler[0].cm = 0; u.calistir(250);
  assert.equal(u.satirlar.at(-1), 'u 7 -1');
});

test('H: bağlantı susarsa kart çıkışlarını kendisi kapatır', () => {
  const u = ac();
  u.komut('H 500'); u.komut('D 13 1'); u.komut('P 5 200'); u.komut('S 9 90');
  for (let i = 0; i < 5; i++) u.komut('.', 200);
  assert.equal(u.pinDurumu(13), 1, 'kalp atışı sürdükçe açık');
  u.calistir(700);
  assert.equal(u.satirlar.at(-1), 'h');
  assert.equal(u.pinDurumu(13), 0);
  assert.equal(u.darbeler(5, 30).adet, 0);
  assert.equal(u.darbeler(9, 60).adet, 0);
  u.komut('D 13 1'); assert.equal(u.pinDurumu(13), 1, 'yeniden bağlanınca çalışır');
});

test('X: her şey kapanır, izlemeler bırakılır', () => {
  const u = ac();
  u.komut('D 12 1'); u.komut('T 8 440 0'); u.komut('A 1 50'); u.komut('I 2 1');
  u.komut('X', 20);
  const n = u.satirlar.length;
  assert.equal(u.pinDurumu(12), 0);
  assert.equal(u.darbeler(8, 60).adet, 0);
  u.analogYap(1, 900); u.girisYap(2, 0); u.calistir(200);
  assert.equal(u.satirlar.length, n);
});

test('bozuk ve uzun satırlar kartı şaşırtmaz', () => {
  const u = ac();
  assert.match(u.komut('merhaba').join(), /bilinmeyen komut/);
  u.komut('D'); u.komut('D 13'); u.komut('D 500 1'); u.komut('D -3 1'); u.komut('');
  u.komut(`D 13 1${' '.repeat(80)}`, 20);
  assert.equal(u.pinDurumu(13), 2, 'taşan satır işlenmez');
  assert.match(u.komut('D 0 1').join(), /! pin 0: bu pin kullanilamaz/, 'USB pini korunur');
  u.komut('D 13 1'); assert.equal(u.pinDurumu(13), 1);
});

test('yoğun komut akışında satır kaybolmaz', () => {
  const u = ac();
  u.mesafeler.push({ tetik: 7, yanki: 6, cm: 120 });
  u.komut('S 9 90'); u.komut('U 7 6 60'); u.komut('A 0 20'); u.komut('A 1 20');
  // stüdyonun en hızlı gönderimi: 20 ms'de en çok 48 bayt
  for (let i = 0; i < 100; i++) { u.yaz(`P 5 ${i}\nP 6 ${i * 2}\nS 9 ${i}\nD 13 ${i % 2}\n`); u.calistir(20); }
  assert.ok(!u.satirlar.some((s) => s.startsWith('!')), u.satirlar.filter((s) => s.startsWith('!')).join());
  const d = u.darbeler(5, 40);
  yakin(d.acik / d.aralik, 99 / 255, 0.01, 'son PWM değeri');
  yakin(u.darbeler(9, 100).acik, 544 + (1856 * 99) / 180, 8, 'son servo açısı');
});
