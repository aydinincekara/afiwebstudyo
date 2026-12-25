// Testler için küçük durağan dosya sunucusu.
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };

export function sunucuAc(kok, kapi = 0) {
  return new Promise((r) => {
    const s = createServer((istek, yanit) => {
      const yol = decodeURIComponent(new URL(istek.url, 'http://x').pathname);
      const dosya = join(kok, normalize(yol === '/' ? '/index.html' : yol).replace(/^(\.\.[/\\])+/, ''));
      try {
        const b = statSync(dosya);
        if (!b.isFile()) throw new Error('klasör');
        yanit.writeHead(200, { 'Content-Type': TUR[extname(dosya)] || 'application/octet-stream', 'Content-Length': b.size, 'Cache-Control': 'no-store' });
        createReadStream(dosya).pipe(yanit);
      } catch { yanit.writeHead(404).end('yok'); }
    });
    s.listen(kapi, '127.0.0.1', () => r({ adres: `http://localhost:${s.address().port}`, kapat: () => s.close() }));
  });
}
