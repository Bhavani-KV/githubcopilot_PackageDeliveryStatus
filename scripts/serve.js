'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const rootArg = process.argv[2];
const port = Number(process.argv[3] || 8080);

if (!rootArg || !Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Usage: node scripts/serve.js <folder> [port]');
  process.exit(2);
}

const root = path.resolve(rootArg);
const rootWithSep = root.endsWith(path.sep) ? root : root + path.sep;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8'
};

function send404(res) {
  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end('404 Not Found');
}

function resolveRequestPath(reqUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(reqUrl, 'http://localhost').pathname);
  } catch (e) {
    return null;
  }
  if (pathname.includes('\0')) return null;
  if (pathname.endsWith('/')) pathname += 'index.html';

  const abs = path.resolve(root, pathname.replace(/^[/\\]+/, ''));
  return abs.startsWith(rootWithSep) ? abs : null;
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send404(res);

  const filePath = resolveRequestPath(req.url);
  if (!filePath) return send404(res);

  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) return send404(res);

    res.statusCode = 200;
    res.setHeader('Content-Type', MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream');
    res.setHeader('Content-Length', st.size);
    if (req.method === 'HEAD') return res.end();

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  });
});

server.on('error', (err) => {
  console.error(`Server error: ${err.message}`);
  process.exit(1);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Serving ${root}`);
  console.log(`http://localhost:${port}`);
});

process.on('SIGINT', () => server.close(() => process.exit(0)));
