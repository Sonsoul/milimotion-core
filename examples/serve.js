import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const types = { js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', html: 'text/html' };
const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  const file = path === '/' ? 'index.html' : path.slice(1);
  if (file !== 'index.html' && !/^(?:examples|src)\/[a-zA-Z]+\.(?:js|css|svg)$/.test(file)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL(file, root));
    res.writeHead(200, {
      'content-type': types[file.split('.').pop()] + '; charset=utf-8',
      'cache-control': 'no-store',
    });
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(Number(process.env.PORT || 4178), '127.0.0.1', () => {
  console.log('Milimotion Core running at http://127.0.0.1:' + server.address().port);
});
