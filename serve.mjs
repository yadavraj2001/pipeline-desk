import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const files = new Map([['/', ['index.html','text/html']], ['/index.html',['index.html','text/html']], ['/app.mjs',['app.mjs','text/javascript']], ['/pipeline.mjs',['pipeline.mjs','text/javascript']], ['/styles.css',['styles.css','text/css']]]);
const port = Number(process.env.PORT ?? 4173);
createServer(async (req,res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = files.get(url.pathname);
  if (!file || (req.method !== 'GET' && req.method !== 'HEAD')) {res.writeHead(404).end(); return;}
  try {
    const body = await readFile(new URL(file[0], import.meta.url));
    res.writeHead(200, {'Content-Type': file[1] + '; charset=utf-8', 'X-Content-Type-Options':'nosniff'});
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {res.writeHead(500).end('Unable to load app');}
}).listen(port, '127.0.0.1', () => console.log('Pipeline Desk: http://127.0.0.1:' + port));
