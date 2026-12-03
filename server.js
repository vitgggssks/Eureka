'use strict';
const http = require('http');
const { handleApi, serveStatic } = require('./api/_lib/platform');

const PORT = Number(process.env.PORT || 4173);

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  const pathname = decodeURIComponent(u.pathname);
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'content-type,x-api-key',
      'access-control-allow-methods': 'GET,POST,OPTIONS'
    });
    return res.end();
  }
  if (pathname.startsWith('/api/')) return handleApi(req, res, pathname, u.searchParams);
  serveStatic(req, res, pathname);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('EUREKA — Cloud Control Center (Global Discovery AI)');
  console.log('listening on http://0.0.0.0:' + PORT);
});
