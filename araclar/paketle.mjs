// Stüdyoyu derler: node araclar/paketle.mjs            studyo/ ve kutuphane/ klasörlerini tazeler
//                  node araclar/paketle.mjs --zip      dağıtım zip'ini de cikti/ klasörüne yazar
import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile, readdir, rm, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { zipSync } from 'fflate';

const kok = new URL('..', import.meta.url).pathname, y = (...p) => join(kok, ...p);
const { version: surum } = JSON.parse(await readFile(y('package.json'), 'utf8'));
const ortak = { define: { __AFI_SURUM__: JSON.stringify(surum) }, bundle: true, minify: true, charset: 'utf8', target: 'chrome105', legalComments: 'none', logLevel: 'warning' };

await build({ ...ortak, entryPoints: [y('kaynak/calisma/afi.js')], format: 'iife', outfile: y('kutuphane/afi.js'), banner: { js: '/* AFİ çalışma kitaplığı. Kaynağı: kaynak/calisma/afi.js */' } });
await build({ ...ortak, entryPoints: [y('kaynak/studyo/uygulama.js')], format: 'iife', outfile: y('studyo/studyo.js'), loader: { '.hex': 'text', '.ino': 'text', '.bat': 'text', '.ps1': 'text', '.md': 'text' }, banner: { js: '/* AFİ Web Stüdyo. Kaynağı: kaynak/studyo/uygulama.js. Kitaplıkların lisansları: kutuphane/lisanslar/ */' } });
await build({ ...ortak, entryPoints: [y('kaynak/studyo/stil.css')], outfile: y('studyo/studyo.css') });
await writeFile(y('studyo/simge.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -2 48 48"><path d="M2 0H8L10 4H18L20 0H38A2 2 0 0 1 40 2V16A2 2 0 0 1 38 18H20L18 22H10L8 18H2A2 2 0 0 1 0 16V2A2 2 0 0 1 2 0Z" fill="#3048F0"/><path d="M2 21H8L10 25H18L20 21H30A2 2 0 0 1 32 23V37A2 2 0 0 1 30 39H20L18 43H10L8 39H2A2 2 0 0 1 0 37V23A2 2 0 0 1 2 21Z" fill="#FFC53D"/></svg>\n');

/* belgelerdeki sürüm numarası */
for (const f of ['kilavuz.html', 'README.md', 'BENIOKU.txt']) {
  const m = await readFile(y(f), 'utf8'), t = m.replace(/((?:Kurulum|studyo)-)\d+\.\d+\.\d+(?=\.(?:exe|zip))/g, `$1${surum}`).replace(/(Sürüm |^\uFEFF?AFİ Web Stüdyo )\d+\.\d+\.\d+/, `$1${surum}`);
  if (t !== m) await writeFile(y(f), t);
}

await mkdir(y('kutuphane/blockly'), { recursive: true });
for (const f of await readdir(y('node_modules/blockly/media'))) if (!f.endsWith('.mp3')) await cp(y('node_modules/blockly/media', f), y('kutuphane/blockly', f));

const boy = async (f) => `${((await stat(y(f))).size / 1024).toFixed(0)} KB`;
console.log(`kutuphane/afi.js ${await boy('kutuphane/afi.js')}, studyo/studyo.js ${await boy('studyo/studyo.js')}, studyo/studyo.css ${await boy('studyo/studyo.css')}`);

if (process.argv.includes('--zip')) {
  const DISARDA = /^(node_modules|\.git|cikti|yayin)(\/|$)|(^|\/)\.DS_Store$/, SIKISMAZ = /\.(png|woff2|task|gif|zip)$/, z = {};
  const gez = async (d) => { for (const e of await readdir(d, { withFileTypes: true })) { const p = join(d, e.name), r = relative(kok, p); if (DISARDA.test(r)) continue; if (e.isDirectory()) await gez(p); else z[`afi-web-studyo/${r}`] = [new Uint8Array(await readFile(p)), { level: SIKISMAZ.test(r) ? 0 : 9 }]; } };
  await gez(kok);
  const ad = `afi-web-studyo-${surum}.zip`; await mkdir(y('cikti'), { recursive: true }); await rm(y('cikti', ad), { force: true }); await writeFile(y('cikti', ad), zipSync(z));
  console.log(`cikti/${ad}: ${Object.keys(z).length} dosya, ${((await stat(y('cikti', ad))).size / 1048576).toFixed(1)} MB`);
}
