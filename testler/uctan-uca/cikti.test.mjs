// Dışa aktarma: inen zip başka bir klasörde açılır; gerçek MediaPipe modeli kameradaki eli tanır,
// gerçek kart yazılımını çalıştıran sanal Uno'nun buzzeri çalar. Aynı zip stüdyoda yeniden açılır.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { unzipSync } from 'fflate';
import { ac, olana } from '../yardimci/tarayici.mjs';
import { SanalUno } from '../yardimci/sanal-uno.mjs';
import { SAHTE_SERI, seriBagla, unoKarti } from '../yardimci/seri-kopru.mjs';
import { kartTak, simavrVar } from '../yardimci/onyukleyici.mjs';

const EKRAN = process.env.EKRAN, KLIP = process.env.KLIP || ''; // KLIP: iki parmağını gösteren elin .mjpeg görüntüsü
const hex = readFileSync(new URL('../../kart-yazilimi/hex/afi_kart_uno.hex', import.meta.url), 'utf8');
const klasoreAc = (veri) => { const k = mkdtempSync(join(tmpdir(), 'afi-site-')); for (const [ad, v] of Object.entries(unzipSync(veri))) { mkdirSync(dirname(join(k, ad)), { recursive: true }); writeFileSync(join(k, ad), v); } return k; };
async function zipIndir(s) { const [d] = await Promise.all([s.waitForEvent('download', { timeout: 60000 }), s.click('#zip')]); return { ad: d.suggestedFilename(), yol: await d.path() }; }
/** Pinin son yarım saniyedeki frekansı */
const frekans = (uno, pin) => { const k = (uno.kenarlar.get(pin) || []).filter((e) => e.v && e.us > uno.us - 5e5); return k.length < 5 ? 0 : (k.length - 1) / ((k.at(-1).us - k[0].us) / 1e6); };

test('zip: site kendi klasöründen, gerçek model ve gerçek kart yazılımıyla çalışır', { skip: !existsSync(KLIP) && 'KLIP verilmedi' }, async () => {
  const t = await ac(); let klasor, zip;
  try { await t.sayfa.click('[data-sablon="piyano"]'); await t.bekle(1200); zip = await zipIndir(t.sayfa); assert.equal(zip.ad, 'parmak-piyanosu.zip'); const v = new Uint8Array(readFileSync(zip.yol)); klasor = klasoreAc(v); writeFileSync(join(klasor, '..', 'son.zip'), v); assert.deepEqual(t.hatalar, []); } finally { await t.kapat(); }
  for (const f of ['index.html', 'index.js', 'stil.css', 'BASLAT.bat', 'afi/sunucu.ps1', 'afi/afi.js', 'afi/modeller/hand_landmarker.task', 'afi/mediapipe/wasm/vision_wasm_internal.wasm', 'proje.afiweb', 'BENIOKU.txt']) assert.ok(existsSync(join(klasor, f)), f);
  assert.ok(!existsSync(join(klasor, 'afi/modeller/face_landmarker.task')), 'kullanılmayan model girmemeli'); assert.deepEqual([...readFileSync(join(klasor, 'afi/sunucu.ps1')).subarray(0, 3)], [0xef, 0xbb, 0xbf], 'PowerShell için BOM');

  const uno = new SanalUno(hex), kart = unoKarti(uno), g = await ac({ kok: klasor, kamera: KLIP, once: SAHTE_SERI });
  try {
    await seriBagla(g.sayfa, kart); const s = g.sayfa; await s.locator('afi-kart button').click(); await olana(s, () => afi.kart.bagli && afi.kart.tur === 'uno', null, { ne: 'kart bağlandı' });
    await s.locator('afi-kamera button').click(); await olana(s, () => document.getElementById('notaYazisi').textContent === 'Mi', null, { ms: 60000, ne: 'model iki parmağı tanıdı' });
    let f = 0; for (let i = 0; i < 60 && !(f > 300); i++) { await new Promise((r) => setTimeout(r, 40)); f = Math.max(f, frekans(uno, 8)); } assert.ok(Math.abs(f - 329.6) < 6, `buzzer Mi (330 Hz) çalmalı, ölçülen ${f.toFixed(1)}`);
    if (EKRAN) await s.screenshot({ path: `${EKRAN}/z-site.png` }); assert.deepEqual(g.hatalar.filter((h) => !/INFO|XNNPACK|WARNING|GL Driver/i.test(h)), []); assert.deepEqual(g.disari, [], 'site dışarıya hiçbir istek yollamaz');
  } finally { kart.bitir(); await g.kapat(); }
});

test('zip stüdyoda yeniden açılır; proje aynıdır', async () => {
  const t = await ac(), s = t.sayfa;
  try {
    await s.click('[data-sablon="kisisel"]'); await t.bekle(600); await s.click('[data-sekme="blok"]'); await t.bekle(900); const once = await s.evaluate(() => { const { kimlik, degisim, olusturma, ...p } = AFI_STUDYO.S.proje; return JSON.stringify(p); }), zip = await zipIndir(s);
    await s.click('#marka'); await s.locator('#k-zip').waitFor(); const [secici] = await Promise.all([s.waitForEvent('filechooser'), s.click('#k-zip')]); await secici.setFiles({ name: zip.ad, mimeType: 'application/zip', buffer: readFileSync(zip.yol) });
    await olana(s, () => AFI_STUDYO.S.proje?.ad === 'Kişisel site' && AFI_STUDYO.blok()?.ws.getAllBlocks().length > 3); await t.bekle(500); assert.equal(await s.evaluate(() => { const { kimlik, degisim, olusturma, dis, ...p } = AFI_STUDYO.S.proje; return JSON.stringify(p); }), once);
    // Bozuk dosya: açıklama verilir, stüdyo durumu bozulmaz
    await s.click('#proje-adi'); const [ikinci] = await Promise.all([s.waitForEvent('filechooser'), s.locator('.acilir button', { hasText: 'Zip’ten aç' }).click()]); await ikinci.setFiles({ name: 'a.zip', mimeType: 'application/zip', buffer: Buffer.from('zip değil') }); assert.match(await s.locator('.bildirim-hata').textContent(), /açılamadı/); assert.deepEqual(t.hatalar, []);
  } finally { await t.kapat(); }
});

test('başkasından gelen projenin kodu, Çalıştır denmeden ve tasarım yüzeyinde çalışmaz', async () => {
  const t = await ac(), s = t.sayfa;
  try {
    await s.click('[data-sablon="poz-led"]'); await t.bekle(900); await s.evaluate(() => { const p = AFI_STUDYO.S.proje; p.sayfalar[0].tasarim.cocuklar.push({ ad: 'parca', tur: 'htmlParcasi', oz: { kod: '<img src="yok.png" onerror="(window.parent.__kotu = (window.parent.__kotu || 0) + 1)"><scr' + 'ipt>window.parent.__kotu = 100</scr' + 'ipt><p id="iyi">metin</p>' }, stil: {} }); }); const zip = await zipIndir(s);
    await s.click('#marka'); await s.locator('#k-zip').waitFor(); const [sec] = await Promise.all([s.waitForEvent('filechooser'), s.click('#k-zip')]); await sec.setFiles({ name: zip.ad, mimeType: 'application/zip', buffer: readFileSync(zip.yol) }); await olana(s, () => AFI_STUDYO.S.proje); await t.bekle(1200);
    assert.equal(await s.evaluate(() => window.__kotu), undefined, 'açılınca'); await s.click('#marka'); await s.locator('.proje').first().click(); await olana(s, () => AFI_STUDYO.S.proje); await t.bekle(900); assert.equal(await s.evaluate(() => window.__kotu), undefined, 'listeden yeniden açılınca'); await s.click('[data-sekme="tasarim"]'); await olana(s, () => AFI_STUDYO.tasarimci.belge?.getElementById('iyi')); await t.bekle(400); assert.equal(await s.evaluate(() => window.__kotu), undefined, 'tasarım yüzeyinde'); await s.click('#calistir'); await olana(s, () => window.__kotu > 0, null, { ne: 'çalıştırınca çalışır' });
  } finally { await t.kapat(); }
});

test('kart yazılımı stüdyodan gerçek önyükleyiciye yazılır, sonra bloklar kartı yönetir', { skip: !simavrVar && 'simavr kurulu değil' }, async () => {
  const k = await kartTak('atmega328p', 'optiboot/optiboot_atmega328.hex', 115200); let acik = 0;
  const t = await ac({ once: SAHTE_SERI }), s = t.sayfa;
  try {
    await seriBagla(s, { dinle: (fn) => k.ham.dinle((b) => { if (acik === k.ham.hiz) fn(b); }), ac: (h) => { acik = h; k.ham.sifirla(); }, yaz: (l) => { if (acik === k.ham.hiz) k.ham.yaz(Buffer.from(l)); }, sifirla: () => k.ham.sifirla(), kapat: () => { acik = 0; } });
    await s.click('[data-sablon="poz-led"]'); await t.bekle(1200); await s.click('[data-panel="kart"]'); await s.locator('#p-kart details', { hasText: 'Kart ayarları' }).locator('summary').click(); await s.locator('#p-kart button', { hasText: 'Kart yazılımını yükle' }).click(); await t.bekle(200); if (EKRAN) await s.screenshot({ path: `${EKRAN}/y-1.png` });
    await s.locator('.pencere button', { hasText: 'Kartı seç ve yükle' }).click(); await s.locator('.pencere progress').waitFor(); await t.bekle(1800); if (EKRAN) await s.screenshot({ path: `${EKRAN}/y-2.png` });
    await olana(s, () => AFI_STUDYO.kart.bagli && AFI_STUDYO.kart.tur === 'uno', null, { ms: 45000, ne: 'yazılım yüklendi ve kart kendini tanıttı' }); assert.match(await s.locator('.kart-durum').textContent(), /Arduino Uno bağlı/);
    const giden = await s.evaluate(async () => { const l = []; AFI_STUDYO.kart.dinle('trafik', (y, x) => l.push(`${y} ${x}`)); AFI_STUDYO.goz.durum === 'kapali' && await AFI_STUDYO.goz.ac({ kaynak: 'kukla' }); AFI_STUDYO.kukla.poz('kollarYukarida'); await new Promise((r) => setTimeout(r, 1500)); return l; });
    assert.ok(giden.includes('giden D 13 1'), giden.join()); await t.bekle(200); if (EKRAN) await s.screenshot({ path: `${EKRAN}/y-3.png` }); assert.match(await s.locator('.parca-led .parca-deger').textContent(), /açık/); assert.deepEqual(t.hatalar, []);
  } finally { k.ham.kapat(); await t.kapat(); }
});
