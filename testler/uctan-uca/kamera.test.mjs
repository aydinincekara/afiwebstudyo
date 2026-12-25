// Stüdyoda gerçek kamera yolu: gerçek MediaPipe modelleri, izin verilmeyince açıklama, kuklaya dönüş.
// KLIP: iki parmağını gösteren elin, YUZ_KLIP: gülümseyen bir yüzün .mjpeg görüntüsü. Verilmezse ilgili test atlanır.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ac, olana } from '../yardimci/tarayici.mjs';

const { EKRAN, KLIP = '', YUZ_KLIP = '' } = process.env, temiz = (l) => l.filter((h) => !/INFO|XNNPACK|WARNING|GL Driver|OpenGL|Graph/i.test(h));
test('el: panelden kamera açılır, model iki parmağı tanır, bloklar çalışır', { skip: !existsSync(KLIP) && 'KLIP verilmedi' }, async () => {
  const t = await ac({ kamera: KLIP }), s = t.sayfa;
  try {
    await s.click('[data-sablon="piyano"]'); await t.bekle(1200); await s.click('[data-kaynak="kamera"]'); await olana(s, () => /iki parmak/.test(document.querySelector('#hat').textContent), null, { ms: 60000, ne: 'algı hattında iki parmak' });
    await olana(s, () => document.querySelector('#o-kagit iframe').contentDocument.getElementById('notaYazisi').textContent === 'Mi'); await t.bekle(300); if (EKRAN) await s.screenshot({ path: `${EKRAN}/c-el.png` });
    // Program değişip yeniden başlasa da kamera kapanmaz, yeniden izin sorulmaz
    await s.evaluate(() => { window.__akis = AFI_STUDYO.goz.akis; }); await s.keyboard.press('F5'); await t.bekle(900); assert.ok(await s.evaluate(() => AFI_STUDYO.goz.durum === 'acik' && AFI_STUDYO.goz.akis === window.__akis)); await olana(s, () => document.querySelector('#o-kagit iframe').contentDocument.getElementById('notaYazisi')?.textContent === 'Mi', null, { ne: 'yeniden başlatınca da tanır' });
    await s.click('[data-kaynak="kukla"]'); await olana(s, () => AFI_STUDYO.goz.kaynak === 'kukla' && AFI_STUDYO.goz.durum === 'acik'); assert.equal(await s.evaluate(() => window.__akis.getTracks()[0].readyState), 'ended', 'kamera gerçekten kapandı');
    assert.deepEqual(temiz(t.hatalar), []); assert.deepEqual(t.disari, []);
  } finally { await t.kapat(); }
});
test('yüz: gülümseyince fotoğraf çekilir', { skip: !existsSync(YUZ_KLIP) && 'YUZ_KLIP verilmedi' }, async () => {
  const t = await ac({ kamera: YUZ_KLIP }), s = t.sayfa;
  try { await s.click('[data-sablon="gulumse"]'); await t.bekle(1000); await s.click('[data-kaynak="kamera"]'); await olana(s, () => document.querySelector('#o-kagit iframe').contentDocument.getElementById('foto').src.startsWith('data:image/jpeg'), null, { ms: 60000, ne: 'gülümseme tanındı' }); await t.bekle(500); if (EKRAN) await s.screenshot({ path: `${EKRAN}/c-yuz.png` }); assert.deepEqual(temiz(t.hatalar), []); assert.deepEqual(t.disari, []); } finally { await t.kapat(); }
});
test('izin verilmezse nedenini söyler, kuklayla sürdürmeyi önerir', async () => {
  const t = await ac({ izinsiz: true }), s = t.sayfa;
  try {
    await s.click('[data-sablon="poz-led"]'); await t.bekle(1000); await s.click('[data-kaynak="kamera"]'); await s.locator('.bildirim-hata').waitFor(); assert.match(await s.locator('.bildirim-hata').textContent(), /Kameraya izin verilmedi/); assert.match(await s.locator('.kamera-not').textContent(), /izin verilmedi/); assert.match(await s.frameLocator('#o-kagit iframe').locator('afi-kamera').textContent().catch(() => '') || await s.evaluate(() => document.querySelector('#o-kagit iframe').contentDocument.querySelector('afi-kamera').shadowRoot.textContent), /izin verilmedi/); if (EKRAN) await s.screenshot({ path: `${EKRAN}/c-izin.png` });
    await s.locator('.bildirim-hata button').click(); await olana(s, () => AFI_STUDYO.goz.kaynak === 'kukla' && AFI_STUDYO.goz.durum === 'acik', null, { ne: 'kuklaya geçti' });
    // İzni tarayıcı değil Windows vermiyorsa nereden açılacağı söylenir
    await s.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Permission denied by system', 'NotAllowedError'); }; }); await s.click('[data-kaynak="kamera"]'); await olana(s, () => /Bilgisayarın ayarlarında kamera kapalı\. Windows'ta Ayarlar/.test(document.querySelector('.bildirim-hata')?.textContent), null, { ne: 'Windows ayarı söylendi' });
  } finally { await t.kapat(); }
});
test('ekran kartı sıfırlanınca (uykudan dönüş) modeller kendiliğinden yeniden kurulur', { skip: !existsSync(KLIP) && 'KLIP verilmedi' }, async () => {
  const t = await ac({ kamera: KLIP, once: () => { const O = window.OffscreenCanvas; window.__yuzeyler = []; window.OffscreenCanvas = class extends O { constructor(...a) { super(...a); window.__yuzeyler.push(this); } }; } }), s = t.sayfa;
  try {
    await s.click('[data-sablon="piyano"]'); await t.bekle(1200); await s.click('[data-kaynak="kamera"]'); await olana(s, () => AFI_STUDYO.goz.sonuc?.eller[0]?.isaret === 'iki', null, { ms: 60000, ne: 'iki parmak' });
    await s.evaluate(() => { window.__ilk = AFI_STUDYO.goz.algilayici.el; for (const y of window.__yuzeyler) (y.getContext('webgl2') || y.getContext('webgl'))?.getExtension('WEBGL_lose_context')?.loseContext(); });
    await olana(s, () => AFI_STUDYO.goz.algilayici.el && AFI_STUDYO.goz.algilayici.el !== window.__ilk && AFI_STUDYO.goz.durum === 'acik', null, { ms: 60000, ne: 'model yeniden kuruldu' });
    await s.evaluate(() => { AFI_STUDYO.goz.sonuc = null; }); await olana(s, () => AFI_STUDYO.goz.sonuc?.eller[0]?.isaret === 'iki', null, { ms: 60000, ne: 'yeniden tanıyor' });
  } finally { await t.kapat(); }
});
test('donanım hızlandırması yoksa kamera açılmadan nedeni söylenir', async () => {
  const t = await ac({ once: () => { const eski = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (tur, ...a) { return /webgl/.test(tur) ? null : eski.call(this, tur, ...a); }; navigator.mediaDevices.getUserMedia = () => { window.__acildi = true; return Promise.reject(new Error('açılmamalıydı')); }; } }), s = t.sayfa;
  try {
    await s.click('[data-sablon="poz-led"]'); await t.bekle(1000); await s.click('[data-kaynak="kamera"]'); await s.locator('.bildirim-hata').waitFor(); assert.match(await s.locator('.bildirim-hata').textContent(), /donanım hızlandırması kapalı/); assert.equal(await s.evaluate(() => window.__acildi), undefined); if (EKRAN) await s.screenshot({ path: `${EKRAN}/c-webgl.png` });
    await s.locator('.bildirim-hata button').click(); await olana(s, () => AFI_STUDYO.goz.kaynak === 'kukla' && AFI_STUDYO.goz.durum === 'acik', null, { ne: 'kuklaya geçti' });
  } finally { await t.kapat(); }
});
