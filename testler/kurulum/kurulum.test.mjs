// Kurulum dosyası baştan sona: gerçek setup.exe Wine'da kurulur, güncellenir, kaldırılır; başlatıcı stüdyoyu sunar.
// Denenemeyen: görev çubuğu (Wine başka bir programın penceresine simge ve kimlik koymayı desteklemiyor; yazılan değerler kimlik.c ile denenir), gerçek Windows'taki Chrome ve Edge.
// Önce "npm run kurulum" çalışmış olmalı. KLIP: iki parmağını gösteren elin .mjpeg görüntüsü (gerçek model denemesi için)
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { join, relative } from 'node:path';
import { unzipSync } from 'fflate';
import { Windows, bekle, olunca, windowsVar } from '../yardimci/windows.mjs';
import { ac, olana } from '../yardimci/tarayici.mjs';

const kok = new URL('../..', import.meta.url).pathname, { version: surum } = JSON.parse(readFileSync(`${kok}package.json`, 'utf8'));
const KURULUM = `${kok}cikti/AFI-Web-Studyo-Kurulum-${surum}.exe`, PAKET = `${kok}cikti/kurulum/paket`, KLIP = process.env.KLIP || '', EKRAN = process.env.EKRAN;
const UNINST = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\AFIWebStudyo', atla = !windowsVar ? 'Wine, Xvfb ya da MinGW yok' : !existsSync(KURULUM) ? 'önce npm run kurulum' : false;
const dosyalar = (d, k = d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? dosyalar(join(d, e.name), k) : [relative(k, join(d, e.name))])).sort();
const ozet = (v) => createHash('sha256').update(v).digest('hex'), acikMi = (kapi) => new Promise((r) => { const s = connect(kapi, '127.0.0.1', () => { s.destroy(); r(true); }); s.on('error', () => r(false)); });
const kisayollar = () => ['Desktop', 'AppData/Roaming/Microsoft/Windows/Start Menu/Programs'].filter((k) => existsSync(join(w.kullanici, k, 'AFİ Web Stüdyo.lnk'))).length;
const ini = () => readFileSync(join(w.veri, 'ayar.ini'), 'utf8'), gunluk = () => readFileSync(join(w.veri, 'gunluk.txt'), 'utf8');
/** Tarayıcının göndermeyeceği istekleri de deneyebilmek için ham bağlantı */
const ham = (metin, kapi = 28140) => new Promise((r, x) => { const s = connect(kapi, '127.0.0.1', () => s.write(metin)); let y = ''; s.setEncoding('latin1'); s.on('data', (v) => { y += v; }); s.on('close', () => r(y)); s.on('error', x); setTimeout(() => s.destroy(), 4000); });
let w, chrome, PROGRAM;

before(async () => { if (atla) return; w = await Windows.ac(); PROGRAM = join(w.program, 'AFI Web Studyo.exe'); }, { timeout: 120000 });
after(async () => { await w?.kapat(); });
/** Stüdyoyu açar, tarayıcının açılmasını bekler. */
async function studyo() { const n = chrome.komutlar().length, p = w.baslat(PROGRAM); await olunca(() => chrome.komutlar().length > n, 'tarayıcı açıldı'); await olunca(() => acikMi(Number(/kapi=(\d+)/.exec(ini())[1])), 'sunucu'); return p; }
/** Tarayıcı penceresini kapatır; program da kapanır. */
async function kapat(p) { writeFileSync(join(chrome.klasor, 'kapat'), ''); await olunca(() => !p.calisiyor, 'program kapandı', 30000); }

test('sessiz kurulum: dosyalar, kısayollar ve Windows kaydı', { skip: atla }, async () => {
  for (const f of ['kutuphane/afi.js', 'studyo/studyo.js']) assert.ok(readFileSync(join(PAKET, f), 'utf8').includes(`"${surum}"`), `${f} bu sürümden`); assert.ok(readFileSync(join(PAKET, 'kilavuz.html'), 'utf8').includes(`AFI-Web-Studyo-Kurulum-${surum}.exe`));
  assert.equal(await w.calistir(KURULUM, '/S'), 0);
  const beklenen = dosyalar(PAKET); assert.deepEqual(dosyalar(w.program), [...beklenen, 'Kaldir.exe'].sort());
  for (const f of beklenen) assert.equal(ozet(readFileSync(join(w.program, f))), ozet(readFileSync(join(PAKET, f))), f);
  assert.equal(kisayollar(), 2, 'masaüstü ve Başlat menüsü'); assert.equal(w.kayit(UNINST, 'DisplayVersion'), surum); assert.match(w.kayit(UNINST, 'InstallLocation'), /AppData\\Local\\Programs\\AFI Web Studyo$/); assert.match(w.kayit(UNINST, 'QuietUninstallString'), /Kaldir\.exe" \/S$/);
  assert.ok(!existsSync(w.veri), 'kurulum kullanıcı verisi yazmaz');
});

test('tarayıcı yoksa ya da çok eskiyse nedeni söylenir', { skip: atla }, async () => {
  for (const [hazirla, resim] of [[() => {}, 'yok'], [() => w.tarayiciKoy('chrome', 90), 'eski']]) {
    const t = hazirla(), p = w.baslat(PROGRAM); await olunca(() => w.pencereler().some((x) => x.ad === 'AFİ Web Stüdyo'), 'ileti'); await bekle(400); if (EKRAN) w.resim(`${EKRAN}/w-ileti-${resim}.png`);
    w.fare('key', 'Return'); assert.equal(await p.bitti, 1); assert.match(gunluk(), resim === 'yok' ? /Chrome ya da Edge bulunamadı/ : /Chrome çok eski \(sürüm 90\)/); t?.sil();
  }
  assert.ok(!(await acikMi(28140)));
});

test('açılış: kendi penceresi ve profiliyle açar, dosyaları doğru sunar', { skip: atla }, async () => {
  chrome = w.tarayiciKoy('chrome', 131); const p = await studyo();
  const k = chrome.komutlar().at(-1); assert.match(k, /--app=http:\/\/localhost:28140\/\?kurulu /); assert.match(k, /--user-data-dir="C:\\users\\[^"]+\\AppData\\Local\\AFI Web Studyo\\profil-chrome"/); assert.match(ini(), /tarayici=chrome/);
  const al = (y, s) => fetch(`http://localhost:28140${y}`, s);
  for (const [y, tur] of [['/', 'text/html; charset=utf-8'], ['/studyo/studyo.js', 'text/javascript; charset=utf-8'], ['/studyo/studyo.css', 'text/css; charset=utf-8'], ['/studyo/simge.svg', 'image/svg+xml'], ['/kutuphane/mediapipe/vision_bundle.mjs', 'text/javascript; charset=utf-8'], ['/kutuphane/mediapipe/wasm/vision_wasm_internal.wasm', 'application/wasm'], ['/kutuphane/modeller/hand_landmarker.task', 'application/octet-stream'], ['/kilavuz/zincir.jpg', 'image/jpeg']]) {
    const c = await al(y), v = Buffer.from(await c.arrayBuffer()); assert.equal(c.status, 200, y); assert.equal(c.headers.get('content-type'), tur, y); assert.equal(ozet(v), ozet(readFileSync(join(PAKET, y === '/' ? 'index.html' : y))), y);
  }
  const c = await al('/studyo/studyo.js', { method: 'HEAD' }); assert.equal(Number(c.headers.get('content-length')), readFileSync(join(PAKET, 'studyo/studyo.js')).length);
  const ayni = await al('/studyo/studyo.js', { headers: { 'If-None-Match': c.headers.get('etag') } }); assert.equal(ayni.status, 304); assert.equal((await al('/yok.js')).status, 404); assert.equal((await al('/', { method: 'POST', body: 'x' })).status, 405);
  const cok = await Promise.all(Array.from({ length: 48 }, (_, i) => al(i % 2 ? '/kutuphane/afi.js' : '/kutuphane/modeller/face_landmarker.task').then((r) => r.arrayBuffer()).then((b) => b.byteLength))); assert.deepEqual([...new Set(cok)].sort(), [readFileSync(join(PAKET, 'kutuphane/afi.js')).length, readFileSync(join(PAKET, 'kutuphane/modeller/face_landmarker.task')).length].sort(), 'aynı anda çok istek');
  await kapat(p); assert.ok(!(await acikMi(28140)), 'program kapanınca adres de kapanır'); assert.ok(!/surec=/.test(ini()));
});

test('sunucu yalnızca stüdyo klasörünü ve yalnızca localhost adını tanır', { skip: atla }, async () => {
  const p = await studyo(), g = (yol, ek = 'Host: localhost:28140\r\n') => ham(`GET ${yol} HTTP/1.1\r\n${ek}Connection: close\r\n\r\n`);
  assert.match(await g('/index.html'), /^HTTP\/1\.1 200 /);
  for (const yol of ['/../../../AFI Web Studyo/ayar.ini', '/../ayar.ini', '/..%2f..%2fayar.ini', '/%2e%2e/%2e%2e/ayar.ini', '/kutuphane/../index.html', '/..\\..\\ayar.ini', '/C:/windows/win.ini', '//windows/win.ini', '/C:', '/index.html::$DATA', '/index.html.', '/index.html/', '/kutuphane', '/kutuphane/', '/NUL', '/CON', '/studyo/NUL', '/.gizli', '/Kaldir.exe%00.html', 'index.html', '*']) assert.match(await g(yol), /^HTTP\/1\.1 404 /, yol);
  for (const h of ['', 'Host: kotu.site\r\n', 'Host: kotu.site:28140\r\n', 'Host: localhost:80\r\n', 'Host: localhost\r\n', 'X-Host: localhost:28140\r\n']) assert.match(await g('/index.html', h), /^HTTP\/1\.1 403 /, h || 'adsız');
  assert.match(await g('/index.html', 'Host: 127.0.0.1:28140\r\n'), /^HTTP\/1\.1 200 /); assert.match(await ham(`GET / HTTP/1.1\r\nHost: localhost:28140\r\nX: ${'a'.repeat(20000)}\r\n\r\n`), /^HTTP\/1\.1 431 /); assert.match(await ham('\r\n\r\n'), /^HTTP\/1\.1 405 /);
  const iki = await ham('GET /kutuphane/afi.js HTTP/1.1\r\nHost: localhost:28140\r\n\r\nGET /_afi/kimlik HTTP/1.1\r\nHost: localhost:28140\r\n\r\n'); assert.equal(iki.match(/HTTP\/1\.1 200 /g).length, 2, 'aynı bağlantıda arka arkaya iki istek'); assert.ok(iki.endsWith(`AFI Web Studyo ${surum}`));
  await kapat(p);
});

test('ikinci kez tıklanınca yeni pencere açılmaz, açık olan öne gelir', { skip: atla }, async () => {
  const p = await studyo(), n = chrome.komutlar().length;
  await olunca(() => w.pencereler().some((x) => x.ad === 'AFİ Web Stüdyo'), 'pencere'); w.fare('search', '--name', 'AFİ Web Stüdyo', 'windowminimize'); await bekle(700); const once = chrome.durum().length;
  assert.equal(await w.calistir(PROGRAM), 0); await bekle(500); assert.equal(chrome.komutlar().length, n); assert.ok(chrome.durum().slice(once).some((x) => x === 'geri buyudu' || x === 'one geldi'), chrome.durum().slice(once).join()); assert.ok(p.calisiyor);
  await kapat(p);
});

test('görev çubuğuna sabitlenen pencere tarayıcıyı değil stüdyoyu açar', { skip: atla }, async () => {
  const exe = join(w.surucu, 'kimlik.exe'); execFileSync('i686-w64-mingw32-gcc', ['-std=c11', '-Wall', '-Wextra', '-Werror', '-static', `-DSURUM="${surum}"`, 'kimlik.c', '-o', exe, '-lws2_32', '-lshell32', '-lversion', '-lole32', '-luuid', '-lpropsys'], { cwd: `${kok}testler/kurulum` });
  assert.deepEqual(execFileSync('wine', [exe], { env: w.cevre, encoding: 'utf8' }).trim().split(/\r?\n/), ['kimlik=AFI.WebStudyo', 'komut="C:\\kimlik.exe"', 'ad=AFİ Web Stüdyo', 'simge=C:\\kimlik.exe,0', 'ikinci=dokunulmadi']);
});

test('izin yanlışlıkla reddedildiyse sonraki açılışta yeniden sorulur; öteki ayarlara dokunulmaz', { skip: atla }, async () => {
  const dosya = join(w.veri, 'profil-chrome/Default/Preferences'), O = 'http://localhost:28140,*', ayar = { browser: { ad: 'a "tırnaklı", {süslü}', yol: 'C:\\x\\' }, profile: { content_settings: { exceptions: { bluetooth_guard: {}, media_stream_camera: { [O]: { last_modified: '134', setting: 2 }, 'https://baska.site:443,*': { last_modified: '1', setting: 2 } }, media_stream_mic: { 'https://baska.site:443,*': { setting: 1 }, [O]: { last_modified: '135', setting: 2 } }, notifications: { [O]: { setting: 1 } }, permission_autoblocking_data: { [O]: { last_modified: '9', setting: { VideoCapture: { dismiss_count: 3, dismissal_embargo_days: 134 } } } }, site_engagement: { [O]: { setting: { rawScore: 4.5 } } } } } }, son: [1, 2, { a: null }] };
  mkdirSync(join(dosya, '..'), { recursive: true }); writeFileSync(dosya, JSON.stringify(ayar)); await kapat(await studyo());
  const e = ayar.profile.content_settings.exceptions; delete e.media_stream_camera[O]; delete e.media_stream_mic[O]; delete e.permission_autoblocking_data[O]; assert.deepEqual(JSON.parse(readFileSync(dosya, 'utf8')), ayar);
  const ayniKalir = readFileSync(dosya, 'utf8'); await kapat(await studyo()); assert.equal(readFileSync(dosya, 'utf8'), ayniKalir);
});

test('gerçek Chrome: stüdyo kurulu programdan çalışır, pencere kapanınca program da kapanır', { skip: atla }, async () => {
  const p = await studyo(), t = await ac({ adres: 'http://localhost:28140', kamera: existsSync(KLIP) ? KLIP : null }), s = t.sayfa;
  try {
    assert.match(await s.locator('#k-dip').textContent(), /programın içinde durur/); await s.click('[data-sablon="piyano"]'); await t.bekle(1200);
    writeFileSync(join(chrome.klasor, 'kapat'), ''); await bekle(5000); assert.ok(p.calisiyor, 'stüdyo penceresi açıkken program kapanmaz');
    if (existsSync(KLIP)) { await s.click('[data-kaynak="kamera"]'); await olana(s, () => AFI_STUDYO.goz.sonuc?.eller[0]?.isaret === 'iki', null, { ms: 60000, ne: 'gerçek model iki parmağı tanıdı' }); }
    const [d] = await Promise.all([s.waitForEvent('download', { timeout: 60000 }), s.click('#zip')]), z = unzipSync(new Uint8Array(readFileSync(await d.path()))); assert.ok(z['afi/modeller/hand_landmarker.task'] && z['BASLAT.bat']);
    if (EKRAN) await s.screenshot({ path: `${EKRAN}/w-studyo.png` }); assert.deepEqual(t.hatalar.filter((h) => !/INFO|XNNPACK|WARNING|GL Driver/i.test(h)), []); assert.deepEqual(t.disari, []);
  } finally { await t.kapat(); }
  await olunca(() => !p.calisiyor, 'sayfa kapanınca program kapandı', 12000);
});

test('adres doluysa: ilk açılışta başka kapı seçilir ve hatırlanır, sonra dolarsa kullanıcıya söylenir', { skip: atla }, async () => {
  const tut = (k) => new Promise((r) => { const s = createServer((c) => { c.on('error', () => {}); c.end('HTTP/1.1 200 OK\r\n\r\nbaska program'); }); s.listen(k, '127.0.0.1', () => r(s)); }), eski = ini();
  writeFileSync(join(w.veri, 'ayar.ini'), eski.replace(/kapi=.*\r?\n/, '')); let s = await tut(28140), p = await studyo(); assert.match(ini(), /kapi=28141/); assert.match(chrome.komutlar().at(-1), /localhost:28141\//); await kapat(p); s.close();
  p = await studyo(); assert.match(chrome.komutlar().at(-1), /localhost:28141\//, 'projeler adrese bağlı: boşalsa da 28140 yerine aynı adres'); await kapat(p);
  s = await tut(28141); const n = chrome.komutlar().length; p = w.baslat(PROGRAM); await olunca(() => w.pencereler().some((x) => x.ad === 'AFİ Web Stüdyo'), 'uyarı', 20000); await bekle(300); if (EKRAN) w.resim(`${EKRAN}/w-dolu.png`);
  s.close(); await bekle(200); w.fare('key', 'Return'); await olunca(() => chrome.komutlar().length > n, 'Yeniden Dene işe yaradı'); await kapat(p); writeFileSync(join(w.veri, 'ayar.ini'), eski);
});

test('güncelleme: açıkken yapılmaz; kapalıyken eski dosyalar gider, projeler ve kullanıcının dosyası kalır', { skip: atla }, async () => {
  // "Eski sürüm": artık pakette olmayan bir dosyası daha var
  const eskiKlasor = join(w.kok, 'eski'), eskiPaket = join(eskiKlasor, 'paket'); mkdirSync(eskiKlasor); cpSync(PAKET, eskiPaket, { recursive: true }); mkdirSync(join(eskiPaket, 'studyo/eski')); writeFileSync(join(eskiPaket, 'studyo/eski/artik-yok.js'), '1');
  const l = dosyalar(eskiPaket), win = (x) => x.replaceAll('/', '\\'), kl = [...new Set(l.flatMap((f) => f.split('/').slice(0, -1).map((_, i, d) => d.slice(0, i + 1).join('/'))))].sort((a, b) => b.length - a.length); writeFileSync(join(eskiKlasor, 'liste.nsh'), `﻿${l.map((f) => `Delete "$INSTDIR\\${win(f)}"`).join('\n')}\n${kl.map((k) => `RMDir "$INSTDIR\\${win(k)}"`).join('\n')}\n`);
  execFileSync('makensis', ['-V1', '-INPUTCHARSET', 'UTF8', '-DSURUM=0.0.9', `-DPAKET=${eskiPaket}`, `-DLISTE=${eskiKlasor}/liste.nsh`, '-DKB=1', `-DCIKTI=${eskiKlasor}/eski.exe`, 'kurulum.nsi'], { cwd: `${kok}kurulum` });
  assert.equal(await w.calistir(join(eskiKlasor, 'eski.exe'), '/S'), 0); assert.equal(w.kayit(UNINST, 'DisplayVersion'), '0.0.9'); assert.ok(existsSync(join(w.program, 'studyo/eski/artik-yok.js'))); writeFileSync(join(w.program, 'notlarim.txt'), 'benim');
  if (EKRAN) { const q = w.baslat(KURULUM); await olunca(() => w.pencereler().some((x) => /Kurulumu/.test(x.ad)), 'sihirbaz'); await bekle(900); w.resim(`${EKRAN}/w-yukseltme.png`); w.fare('key', 'Escape'); await bekle(500); w.fare('key', 'Return'); await q.bitti; assert.equal(w.kayit(UNINST, 'DisplayVersion'), '0.0.9', 'vazgeçince eski sürüm durur'); }
  const p = await studyo(); assert.equal(await w.calistir(KURULUM, '/S'), 3, 'stüdyo açıkken sessiz kurulum 3 ile döner'); assert.equal(w.kayit(UNINST, 'DisplayVersion'), '0.0.9'); assert.ok(p.calisiyor && existsSync(join(w.program, 'studyo/eski/artik-yok.js'))); await kapat(p);
  const veri = dosyalar(w.veri); assert.equal(await w.calistir(KURULUM, '/S'), 0); assert.equal(w.kayit(UNINST, 'DisplayVersion'), surum); assert.deepEqual(dosyalar(w.program), [...dosyalar(PAKET), 'Kaldir.exe', 'notlarim.txt'].sort()); assert.deepEqual(dosyalar(w.veri), veri); assert.equal(kisayollar(), 2);
});

test('kaldırma: program gider; projeler ve kullanıcının dosyası kalır', { skip: atla }, async () => {
  assert.equal(await w.calistir(join(w.program, 'Kaldir.exe'), '/S'), 0); await olunca(() => !existsSync(join(w.program, 'Kaldir.exe')) && kisayollar() === 0, 'kaldırıldı', 20000); await olunca(() => w.kayit(UNINST, 'DisplayName') === null, 'kayıt silindi');
  assert.deepEqual(dosyalar(w.program), ['notlarim.txt']); assert.ok(existsSync(join(w.veri, 'ayar.ini')) && existsSync(join(w.veri, 'profil-chrome/Default/Preferences')));
});

test('sihirbazla: başka klasöre kurar, bitince stüdyoyu açar; kaldırırken istenirse projeleri de siler', { skip: atla }, async () => {
  chrome ||= w.tarayiciKoy('chrome', 131);
  const p = w.baslat(KURULUM), g = async (ad) => { await bekle(900); if (EKRAN) w.resim(`${EKRAN}/w-${ad}.png`); }, n = chrome.komutlar().length, D = join(w.surucu, 'öğrenci programları/AFI Web Studyo');
  await olunca(() => w.pencereler().some((x) => /Kurulumu/.test(x.ad)), 'sihirbaz'); await g('1'); w.fare('key', 'Return'); await g('2'); w.fare('key', 'ctrl+a'); w.fare('type', '--delay', '30', 'C:\\öğrenci programları\\AFI Web Studyo'); await g('3'); w.fare('key', 'Return');
  await olunca(() => existsSync(join(D, 'Kaldir.exe')), 'seçilen klasöre kuruldu', 60000); await bekle(2000); await g('4'); w.fare('key', 'Return'); assert.equal(await p.bitti, 0); await olunca(() => chrome.komutlar().length > n, 'stüdyo açıldı'); assert.equal((await fetch('http://localhost:28140/kutuphane/afi.js')).status, 200); await bekle(1500); await g('5');
  writeFileSync(join(chrome.klasor, 'kapat'), ''); await olunca(async () => !(await acikMi(28140)), 'kapandı', 30000);
  w.baslat(join(D, 'Kaldir.exe')); await olunca(() => w.pencereler().some((x) => /Kaldırma/.test(x.ad)), 'kaldırıcı', 20000); await g('6'); w.fare('key', 'Tab', 'Tab', 'space'); await g('7'); w.fare('key', 'Return'); await olunca(() => !existsSync(D), 'klasör silindi', 30000); await g('8'); w.fare('key', 'Return');
  await olunca(() => !existsSync(w.veri), 'projeler de silindi'); assert.equal(kisayollar(), 0);
});
