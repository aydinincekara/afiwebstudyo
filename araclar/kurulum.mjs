// Windows kurulum dosyasını üretir: npm run kurulum
// Gerekenler (hepsi ücretsiz): NSIS (makensis) ve MinGW-w64 (i686). Ubuntu'da: apt install nsis gcc-mingw-w64-i686
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const kok = new URL('..', import.meta.url).pathname, y = (...p) => join(kok, ...p);
const { version: surum } = JSON.parse(await readFile(y('package.json'), 'utf8')), sayi = `${surum.replaceAll('.', ',')},0`;
const is = y('cikti/kurulum'), paket = join(is, 'paket'), cikti = y(`cikti/AFI-Web-Studyo-Kurulum-${surum}.exe`);
const calistir = (program, arg) => {
  try { execFileSync(program, arg, { cwd: y('kurulum'), stdio: ['ignore', 'pipe', 'pipe'] }); } catch (h) {
    if (h.code === 'ENOENT') throw new Error(`"${program}" bulunamadı. Kurmak için: apt install nsis gcc-mingw-w64-i686`);
    throw new Error(`${program} durdu:\n${h.stdout}${h.stderr}`);
  }
};

await import('./paketle.mjs');
await rm(is, { recursive: true, force: true }); await mkdir(paket, { recursive: true });

/* ---- programın dosyaları */
for (const f of ['index.html', 'kilavuz.html', 'kilavuz', 'studyo', 'kutuphane', 'kart-yazilimi/afi_kart']) await cp(y(f), join(paket, f), { recursive: true });
calistir('i686-w64-mingw32-windres', ['--codepage=65001', `-DSURUM_SAYI=${sayi}`, `-DSURUM_YAZI=\\"${surum}\\"`, 'baslatici.rc', join(is, 'baslatici.o')]);
calistir('i686-w64-mingw32-gcc', ['-std=c11', '-O2', '-Wall', '-Wextra', '-Werror', '-municode', '-mwindows', '-static', '-s', `-DSURUM="${surum}"`, 'baslatici.c', join(is, 'baslatici.o'), '-o', join(paket, 'AFI Web Studyo.exe'), '-lws2_32', '-lshell32', '-lversion', '-lole32', '-luuid']);

/* ---- kaldırıcı yalnızca bu listedekileri siler */
const dosyalar = [], klasorler = []; let bayt = 0;
const gez = async (d) => { for (const e of (await readdir(d, { withFileTypes: true })).sort((a, b) => (a.name < b.name ? -1 : 1))) { const p = join(d, e.name), r = relative(paket, p); if (e.isDirectory()) { await gez(p); klasorler.push(r); } else { dosyalar.push(r); bayt += (await stat(p)).size; } } };
await gez(paket);
const uygunsuz = dosyalar.filter((d) => d !== 'AFI Web Studyo.exe' && !/^[A-Za-z0-9._/-]+$/.test(d)); // başlatıcının sunucusu yalnızca bu harfleri kabul eder
if (uygunsuz.length) throw new Error(`Adı uygun olmayan dosya: ${uygunsuz.join(', ')}`);
const win = (r) => r.replaceAll('/', '\\').replaceAll('$', '$$');
await writeFile(join(is, 'liste.nsh'), `﻿${dosyalar.map((d) => `Delete "$INSTDIR\\${win(d)}"`).join('\n')}\n${klasorler.map((k) => `RMDir "$INSTDIR\\${win(k)}"`).join('\n')}\n`);

/* ---- sihirbaz */
await rm(cikti, { force: true });
calistir('makensis', ['-V2', '-WX', '-INPUTCHARSET', 'UTF8', `-DSURUM=${surum}`, `-DPAKET=${paket}`, `-DLISTE=${join(is, 'liste.nsh')}`, `-DKB=${Math.ceil(bayt / 1024)}`, `-DCIKTI=${cikti}`, 'kurulum.nsi']);
const govde = await readFile(cikti);
console.log(`${relative(kok, cikti)}: ${(govde.length / 1048576).toFixed(1)} MB, içinde ${dosyalar.length} dosya (${(bayt / 1048576).toFixed(1)} MB)\nSHA-256 ${createHash('sha256').update(govde).digest('hex')}`);
