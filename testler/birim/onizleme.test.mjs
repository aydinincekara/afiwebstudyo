// Önizleme: dosyalar tek sayfada birleşir, hata satırları asıl dosyanın satırına geri çevrilir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sayfayiHazirla, cozumle } from '../../kaynak/studyo/onizleme.js';

const hazirla = (d, sayfa = 'index.html') => sayfayiHazirla(new Map(Object.entries(d)), sayfa, { adres: (y) => (/\.(png|mp3)$/.test(y) && y in d ? `blob:${y}` : null), kok: 'http://k/', betik: 'let kopru = 1;\nkopru++;' });
const satiri = (html, parca) => html.slice(0, html.indexOf(parca)).split('\n').length;

test('yollar', () => {
  assert.equal(cozumle('index.html', 'a/b.png'), 'a/b.png'); assert.equal(cozumle('s/a.html', '../stil.css?v=2'), 'stil.css'); assert.equal(cozumle('s/a.html', './b.js'), 's/b.js'); assert.equal(cozumle('s/a.html', '/r.png'), 'r.png');
});

test('betik ve stil içeri alınır; satırlar dosyadaki yerine çevrilir', () => {
  const js = '// bir\nlet a = 1;\n\nHATALI();\nwhile (a < 3) a++;', r = hazirla({ 'index.html': '<!doctype html>\n<html>\n<head>\n<link rel="stylesheet" href="stil.css">\n</head>\n<body>\n<img src="r/a.png" alt="">\n<script src="afi/afi.js"></script>\n<script src="index.js"></script>\n<script>\nSON();\n</script>\n</body>\n</html>', 'index.js': js, 'stil.css': 'body {\n background: url("r/a.png");\n}', 'r/a.png': 1 });
  assert.deepEqual(r.yerBul(satiri(r.html, 'HATALI')), { dosya: 'index.js', satir: 4 });
  assert.deepEqual(r.yerBul(satiri(r.html, 'SON()')), { dosya: 'index.html', satir: 11 });
  assert.deepEqual(r.yerBul(satiri(r.html, 'background')), { dosya: 'stil.css', satir: 2 });
  assert.ok(r.html.includes('url("blob:r/a.png")') && r.html.includes('src="blob:r/a.png"') && r.html.includes('data-asil="r/a.png"'));
  assert.ok(r.html.includes('<script src="http://k/afi.js"></script>')); assert.ok(r.html.includes('__bekci()'));
  assert.ok(r.html.indexOf('kopru') < r.html.indexOf('<style'));
});

test('kapanış etiketi, yorum ve ertelenen betik sayfayı bozmaz', () => {
  const r = hazirla({ 'index.html': '<html><head><script defer src="a.js"></script></head><body>\n<!-- <script src="a.js"></script> -->\n<p>x</p>\n</body></html>', 'a.js': 'document.title = "</script><!--";' });
  assert.equal(r.html.match(/document\.title/g).length, 1); assert.ok(r.html.includes('"<\\/script><\\!--"'));
  assert.ok(r.html.indexOf('document.title') > r.html.indexOf('<p>x</p>')); assert.ok(r.html.includes('<!-- <script src="a.js"></script> -->'));
});

test('head etiketi olmayan sayfada da köprü en başta çalışır; bulunmayan dosya olduğu gibi kalır', () => {
  const r = hazirla({ 'index.html': '<h1>a</h1>\n<img src="yok.png">\n<script src="https://cdn/x.js"></script>' });
  assert.ok(r.html.startsWith('<script>let kopru')); assert.ok(r.html.includes('src="yok.png"') && r.html.includes('https://cdn/x.js'));
});
