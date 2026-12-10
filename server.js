// PDF page extractor: POST a PDF to /extract?from=1&to=1 and get those pages back.
const http = require('http');
const gs = require('ghostscript-node');

const MAX_BYTES = 5 * 1024 * 1024;

http
  .createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/healthz') return res.end('ok');
    if (req.method !== 'POST' || url.pathname !== '/extract') {
      res.writeHead(404);
      return res.end('not found');
    }
    const from = parseInt(url.searchParams.get('from'), 10) || 1;
    const to = parseInt(url.searchParams.get('to'), 10) || from;
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BYTES) req.destroy();
      else chunks.push(c);
    });
    req.on('end', async () => {
      try {
        const pages = await gs.extractPDFPages(Buffer.concat(chunks), from, to);
        console.log(`served pages ${from}-${to}: ${pages.length} bytes`);
        res.writeHead(200, { 'content-type': 'application/pdf' });
        res.end(pages);
      } catch (e) {
        console.log('error:', e.message.split('\n')[0]);
        res.writeHead(500);
        res.end('could not process PDF');
      }
    });
  })
  .listen(process.env.PORT || 10000, () => console.log('listening on', process.env.PORT || 10000));
