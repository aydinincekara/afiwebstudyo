// Tarayıcıdaki Kart sınıfı, gerçek kart yazılımıyla konuşturulur; sanal kart aynı komutlarla karşılaştırılır.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SanalUno } from '../yardimci/sanal-uno.mjs';
import { UnoYolu } from '../yardimci/uno-kapisi.mjs';
import { Kart, WifiYolu, SatirBolucu, analogKanal, dijitalPin } from '../../kaynak/calisma/kart.js';
import { SanalKart, programdakiParcalar } from '../../kaynak/studyo/sanal-kart.js';

const hex = readFileSync(new URL('../../kart-yazilimi/hex/afi_kart_uno.hex', import.meta.url), 'utf8');
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
/** Koşul sağlanana kadar bekler; yavaş bilgisayarda da aynı sonucu verir. */
const olana = async (kosul, ne, enCok = 4000) => { const t = Date.now(); while (!kosul()) { if (Date.now() - t > enCok) throw new Error(`olmadı: ${ne}`); await bekle(10); } };
const kur = async (ayar) => { const uno = new SanalUno(hex), yol = new UnoYolu(uno), kart = new Kart(ayar); await kart.baglan(yol); return { uno, yol, kart }; };

test('bağlanır, kartı tanır, komutlar pinlere ulaşır', async () => {
  const { uno, kart } = await kur();
  assert.equal(kart.tur, 'uno'); assert.equal(kart.yazilim, 1); assert.ok(kart.bagli);
  kart.dijitalYaz(13, true); kart.servoYaz(9, 90); kart.parlaklik(5, 50);
  await olana(() => uno.pinDurumu(13) === 1, 'pin 13 açılır');
  await olana(() => uno.darbeler(9, 25).adet > 0, 'servo darbesi gelir');
  await kart.kes();
  uno.calistir(60);
  assert.ok(uno.darbeler(5, 30).adet === 0, 'bağlantı kesilirken çıkışlar kapanır');
});

test('bağlanmadan verilen komut, bağlanınca uygulanır', async () => {
  const uno = new SanalUno(hex), kart = new Kart();
  kart.dijitalYaz(12, true);
  await kart.baglan(new UnoYolu(uno));
  await olana(() => uno.pinDurumu(12) === 1, 'pin 12 açılır');
  await kart.kes();
});

test('hızlı değişen servo hattı doldurmaz, son değer kaybolmaz', async () => {
  const { yol, uno, kart } = await kur();
  yol.giden.length = 0;
  const servolar = () => yol.giden.join('').split('\n').filter((x) => x.startsWith('S 9')), t0 = Date.now();
  for (let i = 0; i <= 180; i++) { kart.servoYaz(9, i); kart.pwmYaz(6, i); await bekle(2); }
  await olana(() => servolar().at(-1) === 'S 9 180', 'son servo değeri gider');
  // Yavaş bilgisayarda döngü uzar; sınır toplam sayı değil hızdır: 20 ms'de en çok bir komut.
  const enCok = (Date.now() - t0) / 20 + 3;
  assert.ok(servolar().length <= enCok, `${servolar().length} servo komutu, sınır ${enCok.toFixed(0)}`);
  assert.ok(yol.giden.every((p) => p.length <= 48), 'paketler Uno tamponuna sığar');
  assert.ok(!uno.satirlar.some((x) => x.startsWith('!')), uno.satirlar.join());
  const n = yol.giden.length; for (let i = 0; i < 20; i++) kart.servoYaz(9, 180); await bekle(60);
  assert.ok(yol.giden.slice(n).join('').split('S 9').length <= 2, 'değişmeyen değer hattı doldurmaz (nabız bir kez yineleyebilir)');
  await kart.kes();
});

test('düğme, analog giriş ve uzaklık okunur; olaylar doğru yönde tetiklenir', async () => {
  const { uno, kart } = await kur();
  uno.girisYap(2, 1); uno.analogYap(0, 300); uno.mesafeler.push({ tetik: 7, yanki: 6, cm: 42 });
  const olay = [];
  kart.dugme(2, 'basilinca', () => olay.push('bas')); kart.dugme(2, 'birakilinca', () => olay.push('birak'));
  kart.analogDegisince('A0', (v) => olay.push(v > 600 ? 'cok' : 'az'));
  kart.mesafe(7, 6);
  await olana(() => Math.abs(kart.analogOku('A0') - 300) < 4 && Math.abs(kart.mesafe(7, 6) - 42) <= 1, 'ilk okumalar');
  assert.equal(kart.basili(2), false);
  uno.girisYap(2, 0); await olana(() => kart.basili(2), 'düğmeye basıldı');
  uno.girisYap(2, 1); await olana(() => !kart.basili(2), 'düğme bırakıldı');
  uno.analogYap(0, 900); await olana(() => kart.analogOku('A0') > 890, 'analog arttı');
  assert.deepEqual(olay, ['az', 'bas', 'birak', 'cok']);
  await kart.kes();
});

test('sekme donarsa kart çıkışlarını kendisi kapatır; nabız sürdükçe kapatmaz', async () => {
  const { uno, yol, kart } = await kur({ guvenlik: 1500 });
  kart.dijitalYaz(13, true);
  await bekle(2300); assert.equal(uno.pinDurumu(13), 1, 'hiç komut gitmese de nabız kartı uyanık tutar');
  yol.yaz = async () => {}; // sekme dondu
  await olana(() => uno.pinDurumu(13) === 0, 'güvenlik kapatır', 6000);
  await yol.kapat();
});

test('kart çıkarılınca haber verir, yeniden takılınca durumunu geri kurar', async () => {
  const { uno, yol, kart } = await kur();
  let koptu = 0; kart.kopunca(() => koptu++);
  kart.dijitalYaz(13, true); kart.analogOku('A1'); await olana(() => uno.pinDurumu(13) === 1, 'pin 13');
  yol.cek(); await bekle(20);
  assert.equal(koptu, 1); assert.equal(kart.durum, 'kapali');
  uno.analogYap(1, 700); await kart.baglan(new UnoYolu(uno));
  await olana(() => uno.pinDurumu(13) === 1 && Math.abs(kart.analogOku('A1') - 700) < 4, 'durum geri kuruldu');
  await kart.kes();
});

test('yolda kaybolan komut kendiliğinden yinelenir; kartın geri çevirdiği komut yinelenmez', async () => {
  const uno = new SanalUno(hex), yol = new UnoYolu(uno), kart = new Kart(), asil = yol.yaz.bind(yol), trafik = [];
  let kaybet = /^(D 13 1|A 0 50|U 7 6 100)$/; const kaybolan = [];
  yol.yaz = async (m) => asil(m.split('\n').filter((l) => { if (!kaybet.test(l) || kaybolan.includes(l)) return true; kaybolan.push(l); return false; }).join('\n'));
  uno.analogYap(0, 640); uno.mesafeler.push({ tetik: 7, yanki: 6, cm: 30 }); await kart.baglan(yol); kart.dinle('trafik', (y, s) => { if (y === 'giden') trafik.push(s); });
  kart.dijitalYaz(13, true); kart.servoYaz(9, 60); kart.analogOku('A0'); kart.mesafe(7, 6); kart.dijitalYaz(1, true); // 1 numaralı pin kullanılamaz
  await olana(() => kaybolan.length === 3, 'üç komut yolda kayboldu'); await olana(() => Math.abs(kart.analogOku('A0') - 640) < 4 && Math.abs(kart.mesafe(7, 6) - 30) <= 1, 'okumalar yinelendi', 6000); await olana(() => uno.pinDurumu(13) === 1, 'ışık yinelendi', 6000);
  await bekle(2500); assert.equal(uno.satirlar.filter((s) => s.startsWith('! pin 1:')).length, 1, 'hatalı komut bir kez yollanır'); assert.equal(trafik.filter((s) => s === 'D 13 1').length, 1, 'yinelemeler kartla konuşmada görünmez');
  await kart.kes();
});

test('kartta başka bir program varsa bağlanır ve mesajlaşır', async () => {
  const kart = new Kart(), giden = [], gelen = [];
  const yol = { ad: 'usb', aralik: 5, sinir: 48, acilis: 300, ac: async () => {}, kapat: async () => {}, yaz: async (m) => { giden.push(m); if (m.includes('merhaba')) yol.satirGelince('selam 42'); } };
  kart.mesajGelince((m) => gelen.push(m));
  await kart.baglan(yol);
  assert.equal(kart.yazilim, null); assert.ok(kart.bagli);
  kart.mesaj('merhaba'); kart.mesaj('dünya'); await bekle(60);
  assert.deepEqual(gelen, ['selam 42']);
  assert.ok(giden.join('').includes('merhaba\ndünya\n'), 'mesajlar sırayla, hiçbiri atlanmadan gider');
  await kart.kes();
});

test('sanal kart, gerçek kart yazılımıyla aynı yanıtları verir', async () => {
  const komutlar = ['?', 'D 13 1', 'D 1 1', 'P 9 100', 'S 99 90', 'T 8 440 100', 'I 2 1', 'I 0 1', 'Q', 'D', 'S 9', 'X', '?'];
  const uno = new SanalUno(hex); uno.calistir(60); uno.girisYap(2, 1);
  const gercek = komutlar.map((k) => uno.komut(k, 8));
  const sanal = new SanalKart(), cikan = [];
  sanal.satirGelince = (s) => cikan.push(s); await sanal.ac(); await bekle(5);
  const taklit = [];
  for (const k of komutlar) { cikan.length = 0; await sanal.yaz(`${k}\n`); taklit.push([...cikan]); }
  await sanal.kapat();
  assert.deepEqual(taklit.map((l) => l.map((s) => s.replace('sanal', 'uno'))), gercek);
});

test('sanal kart: parçalar pinlere göre belirir, düğme ve sürgü geri konuşur', async () => {
  const s = new SanalKart(), kart = new Kart(); await kart.baglan(s);
  kart.dijitalYaz(13, 1); kart.servoYaz(9, 45); kart.nota(8, 'La', 0.05); kart.dijitalOku(2); kart.analogOku('A0'); kart.mesafe(7, 6);
  await bekle(120);
  assert.deepEqual([...s.aygitlar.values()].map((a) => a.tur).sort(), ['analog', 'buzzer', 'dugme', 'led', 'mesafe', 'servo']);
  let bas = 0; kart.dugme(2, 'basilinca', () => bas++); s.dugmeBas(2, true); s.dugmeBas(2, false); assert.equal(bas, 1);
  s.analogYap(0, 800); s.mesafeYap(7, 12); await bekle(160);
  assert.equal(kart.analogOku('A0'), 800); assert.equal(kart.mesafe(7, 6), 12);
  assert.equal(s.aygitlar.get('p8').frekans, 0, 'nota bitince susar');
  await kart.kes();
});

test('sanal kart: programda geçen pinlerin parçaları komut gelmeden önce de görünür', async () => {
  const kod = `afi.kart.dijitalYaz(13, true); afi.kart.dijitalYaz(13, false); afi.kart.servoYaz(9, aci); afi.kart.nota(8, "Do", 0.4);
    afi.kart.motor(5, 6, 60); afi.kart.dugme(2, "basilinca", () => {}); if (afi.kart.analogOku("A1") > 500) afi.kart.mesafe(7, 4); afi.kart.dijitalYaz("A0", 1);
    // afi.kart.dijitalYaz(3, true);
    /* afi.kart.servoYaz(10, 5); */ afi.kart.dijitalYaz(pin, true); afi.kart.dijitalYaz(1, true); afi.kart.baglan("usb"); const a = "https://a.b"; afi.kart.tersCevir(12);`;
  const ozet = (l) => l.map((a) => `${a.anahtar} ${a.tur}`);
  assert.deepEqual(ozet(programdakiParcalar(kod)), ['p13 led', 'p9 servo', 'p8 buzzer', 'p5 led', 'p6 led', 'p2 dugme', 'a1 analog', 'u7 mesafe', 'p14 led', 'p12 led']);
  assert.equal(programdakiParcalar(kod).find((a) => a.anahtar === 'u7').yanki, 4); assert.deepEqual(ozet(programdakiParcalar('afi.kart.analogOku("A0")', 'esp32')), ['a36 analog']); assert.deepEqual(programdakiParcalar('merhaba'), []);
  const s = new SanalKart(), l = () => ozet([...s.aygitlar.values()]).sort();
  s.hazirla(programdakiParcalar('afi.kart.dijitalYaz(13, 1); afi.kart.servoYaz(9, 5)')); assert.deepEqual(l(), ['p13 led', 'p9 servo']); assert.ok(s.aygitlar.get('p13').hazir);
  const kart = new Kart(); await kart.baglan(s); kart.dijitalYaz(13, 1); await bekle(60); assert.equal(s.aygitlar.get('p13').hazir, false); assert.equal(s.aygitlar.get('p13').parlaklik, 1);
  s.hazirla(programdakiParcalar('afi.kart.dijitalYaz(4, 1)')); assert.deepEqual(l(), ['p13 led', 'p4 led'], 'çalışan parça kalır, bloğu silinen ve hiç çalışmamış parça gider'); assert.equal(s.aygitlar.get('p13').parlaklik, 1);
  s.hazirla(programdakiParcalar('afi.kart.dijitalYaz(4, 1)'), true); assert.deepEqual(l(), ['p4 led']); await kart.kes();
});

test('küçük yardımcılar', () => {
  assert.equal(WifiYolu.duzelt('192.168.1.40'), 'ws://192.168.1.40:81/');
  assert.equal(WifiYolu.duzelt('http://192.168.4.1:90/'), 'ws://192.168.4.1:90/');
  assert.throws(() => WifiYolu.duzelt(' '), /adresini yaz/);
  assert.equal(analogKanal('A3'), 3); assert.equal(analogKanal('A0', 'esp32'), 36); assert.equal(analogKanal(34, 'esp32'), 34);
  assert.equal(dijitalPin('A0'), 14); assert.equal(dijitalPin('A0', 'mega'), 54); assert.equal(dijitalPin('13'), 13);
  const s = []; const b = new SatirBolucu((x) => s.push(x)); b.ekle('AFI 1 u'); b.ekle('no\r\nd 2 '); b.ekle('1\n'); assert.deepEqual(s, ['AFI 1 uno', 'd 2 1']);
});
