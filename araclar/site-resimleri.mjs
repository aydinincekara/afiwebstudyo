// Başlangıç sayfasındaki hazır site resimlerini sitelerin kendisinden çeker: node araclar/site-resimleri.mjs [ad ...]
// Bir hazır siteyi (kaynak/studyo/siteler.js) değiştirdikten sonra çalıştır.
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { SITELER, sablondan } from '../kaynak/studyo/sablonlar.js';
import { derle } from '../kaynak/studyo/proje.js';
import { sunucuAc } from '../testler/yardimci/sunucu.mjs';
import { ac } from '../testler/yardimci/tarayici.mjs';

const kok = new URL('..', import.meta.url).pathname, hedef = join(kok, 'studyo/siteler'), istenen = process.argv.slice(2);
const EN = 1280, RESIM_EN = 768, EN_KISA = 960, EN_UZUN = 3600; // sayfa bu genişlikte açılır, resim bu genişlikte kaydedilir
await mkdir(hedef, { recursive: true });
const t = await ac({ en: EN, boy: EN_KISA }), s = await t.baglam.newPage(), cdp = await t.baglam.newCDPSession(s), hatalar = [];
s.on('pageerror', (h) => hatalar.push(h.message));
for (const { id } of SITELER) {
  if (istenen.length && !istenen.includes(id)) continue;
  const gecici = await mkdtemp(join(tmpdir(), 'afi-site-')), p = sablondan(id);
  for (const [ad, v] of derle(p).dosyalar) { await mkdir(dirname(join(gecici, ad)), { recursive: true }); await writeFile(join(gecici, ad), v); }
  await mkdir(join(gecici, 'afi'), { recursive: true }); await cp(join(kok, 'kutuphane/afi.js'), join(gecici, 'afi/afi.js')); await cp(join(kok, 'kutuphane/yazitipleri'), join(gecici, 'afi/yazitipleri'), { recursive: true });
  const sunucu = await sunucuAc(gecici); await s.goto(`${sunucu.adres}/index.html`); await s.evaluate(() => document.fonts.ready); await s.waitForTimeout(900);
  const boy = Math.min(EN_UZUN, Math.max(EN_KISA, await s.evaluate(() => document.documentElement.scrollHeight)));
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'webp', quality: 78, captureBeyondViewport: true, clip: { x: 0, y: 0, width: EN, height: boy, scale: RESIM_EN / EN } });
  const v = Buffer.from(data, 'base64'); await writeFile(join(hedef, `${id}.webp`), v); console.log(`${id}.webp ${RESIM_EN}×${Math.round(boy * RESIM_EN / EN)}, ${(v.length / 1024).toFixed(0)} KB`);
  await s.goto('about:blank'); sunucu.kapat(); await rm(gecici, { recursive: true, force: true });
}
await t.kapat(); if (hatalar.length) { console.error(hatalar); process.exitCode = 1; }
