// Testlerde kullanılan tarayıcı: stüdyoyu açar, konsol hatalarını ve dışarı giden istekleri toplar.
import { sunucuAc } from './sunucu.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright').catch(() => import('/opt/npm-tools/node_modules/playwright/index.mjs'));

export async function ac({ kok = new URL('../..', import.meta.url).pathname, en = 1366, boy = 768, kamera = null, izinsiz = false, ek = [], once = null, adres = null } = {}) {
  const sunucu = adres ? { adres, kapat() {} } : await sunucuAc(kok); // adres: stüdyoyu başka bir program sunuyorsa
  const tarayici = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(izinsiz ? [] : ['--use-fake-ui-for-media-stream']), '--use-fake-device-for-media-stream', ...(kamera ? [`--use-file-for-fake-video-capture=${kamera}`] : []), '--autoplay-policy=no-user-gesture-required', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1', '--disable-features=OptimizationHints,MediaRouter', ...ek] });
  const baglam = await tarayici.newContext({ viewport: { width: en, height: boy }, acceptDownloads: true, locale: 'tr-TR' });
  if (once) await baglam.addInitScript(once);
  const sayfa = await baglam.newPage(), hatalar = [], disari = [];
  sayfa.on('pageerror', (h) => hatalar.push(`sayfa: ${h.message}\n${(h.stack || '').split('\n').slice(1, 4).join('\n')}`));
  sayfa.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text() + m.location().url)) hatalar.push(`konsol: ${m.text()} ${m.location().url}`); });
  baglam.on('request', (r) => { const u = r.url(); if (/^(https?|wss?):/.test(u) && !u.startsWith(sunucu.adres)) disari.push(u); });
  await sayfa.goto(adres ? `${adres}/?kurulu` : `${sunucu.adres}/index.html`);
  return { sayfa, baglam, tarayici, adres: sunucu.adres, hatalar, disari, bekle: (ms) => sayfa.waitForTimeout(ms), async kapat() { await tarayici.close(); sunucu.kapat(); } };
}
/** Koşul sağlanana kadar bekler; sağlanmazsa açıklamayla düşer. */
export async function olana(sayfa, fn, arg = undefined, { ms = 15000, ne = '' } = {}) { try { await sayfa.waitForFunction(fn, arg, { timeout: ms, polling: 50 }); } catch { throw new Error(`Beklenen olmadı: ${ne || fn}`); } }
/** Bir öğeden ötekine fareyle sürükler. */
export async function surukle(sayfa, a, b, adim = 14) { await sayfa.mouse.move(a.x, a.y); await sayfa.mouse.down(); await sayfa.mouse.move(b.x, b.y, { steps: adim }); await sayfa.waitForTimeout(40); await sayfa.mouse.up(); }
