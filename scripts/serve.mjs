import http from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), '../site'));
const port = Number(process.env.PORT || process.argv[2] || 4173);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Use a port between 1024 and 65535.');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8','.ico':'image/x-icon'};
const server = http.createServer(async (req,res) => {
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405, {'Allow':'GET, HEAD'}); res.end(); return; }
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    let path = resolve(root, '.' + pathname);
    if (path !== root && !path.startsWith(root + sep)) throw new Error('Outside public directory');
    if ((await stat(path)).isDirectory()) path = resolve(path,'index.html');
    path = await realpath(path);
    if (!path.startsWith(root + sep)) throw new Error('Outside public directory');
    const content = await readFile(path);
    res.writeHead(200, {'Content-Type':types[extname(path)] || 'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Length':content.length});
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch { res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'}); res.end('404 — Page not found'); }
});
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
server.listen(port,'127.0.0.1',()=>console.log(`Local preview: http://127.0.0.1:${port}\nServing only site/. Press Ctrl+C to stop.`));
