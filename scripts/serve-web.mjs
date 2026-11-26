// Minimal static server for the web export (Playwright tests): node scripts/serve-web.mjs <dir> <port>
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';

const [root = 'dist-web', port = '8790'] = process.argv.slice(2);
const TYPES = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
};

createServer((request, response) => {
  let path = normalize(decodeURIComponent((request.url ?? '/').split('?')[0] ?? '/'));
  while (path.startsWith('/') || path.startsWith(sep)) path = path.slice(1);
  let file = join(root, path);
  // Unknown paths and anything outside the export get the app itself.
  if (!file.startsWith(normalize(root)) || !existsSync(file) || statSync(file).isDirectory()) {
    file = join(root, 'index.html');
  }
  response.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
}).listen(Number(port), '127.0.0.1', () => console.log(`serving ${root} on http://127.0.0.1:${port}`));
