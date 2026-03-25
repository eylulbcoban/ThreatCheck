const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const server = http.createServer((req, res) => {
  // Basit CORS ayarları
  res.setHeader('Access-Control-Allow-Origin', '*');

  // /api/txt route -> USOM url-list.txt'yi proxy aracılığıyla çeker
  if (req.url === '/api/txt') {
    https.get('https://www.usom.gov.tr/url-list.txt', (usomRes) => {
      res.writeHead(usomRes.statusCode, usomRes.headers);
      usomRes.pipe(res);
    }).on('error', (e) => {
      res.writeHead(500);
      res.end('Error fetching txt');
    });
    return;
  }

  // /api/rss route -> USOM zararli-baglanti.rss'yi proxy aracılığıyla çeker
  if (req.url === '/api/rss') {
    https.get('https://www.usom.gov.tr/rss/zararli-baglanti.rss', (usomRes) => {
      res.writeHead(usomRes.statusCode, usomRes.headers);
      usomRes.pipe(res);
    }).on('error', (e) => {
      res.writeHead(500);
      res.end('Error fetching rss');
    });
    return;
  }

  // /api/urlscan/ route -> URLScan.io servislerini sunucudan proxy ederek CORS/AdBlock sorunlarını bypass eder
  if (req.url.startsWith('/api/urlscan/')) {
    const urlPart = req.url.replace('/api/urlscan/', '/api/v1/');
    const options = {
      hostname: 'urlscan.io',
      path: urlPart,
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        'API-Key': req.headers['api-key'] || ''
      }
    };
    
    // Yönlendirilen isteği oluştur
    const proxyReq = https.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      proxyRes.pipe(res);
    });
    
    proxyReq.on('error', (e) => {
      res.writeHead(500); res.end('URLScan proxy error');
    });
    
    req.pipe(proxyReq);
    return;
  }

  // Statik dosya sunucusu (index.html ve diğerleri için)
  let filePath = path.join(__dirname, req.url === '/' ? 'index.html' : req.url);
  
  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404);
        res.end('Page not found');
      } else {
        res.writeHead(500);
        res.end('Server error: ' + err.code);
      }
    } else {
      let extname = path.extname(filePath);
      let contentType = 'text/html';
      switch (extname) {
        case '.js': contentType = 'text/javascript'; break;
        case '.css': contentType = 'text/css'; break;
        case '.json': contentType = 'application/json'; break;
        case '.png': contentType = 'image/png'; break;
        case '.jpg': contentType = 'image/jpg'; break;
      }
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

server.listen(PORT, () => {
  console.log(`\n==============================================`);
  console.log(`ThreatCheck Lokal Sunucu Aktif!`);
  console.log(`Lütfen tarayıcınızda şu adresi açın:`);
  console.log(`http://localhost:${PORT}/`);
  console.log(`==============================================\n`);
  console.log(`Durdurmak için Ctrl+C tuşlarına basabilirsiniz.`);
});
