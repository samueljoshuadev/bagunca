'use strict';
// Bagunça: jogos de festa. A TV é a tela, o celular é o controle.
// Este servidor guarda a sala, roda a simulação dos jogos e fala com a TV e os celulares.

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');

let PORT = Number(process.env.PORT ?? 3210);
const TIME = Number(process.env.TIME) || 1; // >1 acelera o jogo (só para teste)
const PUB = path.join(__dirname, 'public');
function lanIp() {
  const found = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const n of list || []) if (n.family === 'IPv4' && !n.internal) found.push({ name, address: n.address });
  }
  const pick = found.find(f => f.name === 'en0') || found.find(f => /^(192\.168|10\.|172\.)/.test(f.address)) || found[0];
  return pick ? pick.address : 'localhost';
}

const room = require('./lib/room');
const { randomBytes } = require('node:crypto');
const data = process.env.DATA_DIR || path.join(__dirname,'.data');
const file = path.join(data,'rooms.json');
const origin = process.env.PUBLIC_URL ? new URL(process.env.PUBLIC_URL).origin : '';
const rooms = new Map();
if (origin && !origin.startsWith('https://')) throw Error('PUBLIC_URL exige HTTPS');
const db = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : {};
function save() {
  try {
    fs.mkdirSync(data,{recursive:true,mode:0o700});
    fs.writeFileSync(file+'.tmp',JSON.stringify(db),{mode:0o600});
    fs.renameSync(file+'.tmp',file);
  } catch (err) { console.error('Falha ao salvar resultados',err.code); }
}
function openRoom(code) {
  if (!/^[A-F0-9]{8}$/.test(code) || !db[code]) return;
  if (!rooms.has(code)) {
    if (rooms.size >= 64) return;
    rooms.set(code,room(code,(origin || 'http://'+lanIp()+':'+PORT)+'/?s='+code,db[code],save,TIME));
  }
  return rooms.get(code);
}
function valid(req) {
  return req.headers.origin === (origin || 'http://'+req.headers.host);
}
// ---------- HTTP ----------
const server = http.createServer(async (req, res) => {
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; connect-src 'self' ws: wss:");
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  if (!req.url.startsWith('/')) { res.writeHead(400); return res.end(); }
  const url = new URL('http://x'+req.url);
  const code = url.searchParams.get('s')?.toUpperCase();
  if (url.pathname === '/rooms' && req.method === 'POST' && valid(req)) {
    if (rooms.size >= 64) { res.writeHead(503); return res.end(); }
    let key;
    do { key = randomBytes(4).toString('hex').toUpperCase(); } while (db[key]);
    db[key] = {records:{},history:[],board:{}};
    openRoom(key);
    return res.end(key);
  }
  if (url.pathname === '/' && !code) {
    res.setHeader('Content-Type','text/html; charset=utf-8');
    return res.end(fs.readFileSync(path.join(PUB,'entry.html')));
  }
  if (code && (!/^[A-F0-9]{8}$/.test(code) || !db[code])) { res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'}); return res.end('Sala indisponível. <a href="/">Tentar outro código</a>'); }

  const file = url.pathname === '/' ? 'pad.html' : url.pathname === '/tv' ? 'tv.html' : null;
  if (file) {
    fs.readFile(path.join(PUB, file), (err, buf) => {
      if (err) { res.writeHead(500); res.end('erro'); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(buf);
    });
    return;
  }
  if (url.pathname === '/qr.svg' && code) {
    const svg = await QRCode.toString((origin || 'http://'+lanIp()+':'+PORT)+'/?s='+code, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1b1035', light: '#ffffff' } });
    res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' });
    res.end(svg);
    return;
  }
  // Arquivos de apoio das telas (scripts e estilos dos jogos de cartas)
  const TYPES = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
  const name = path.basename(url.pathname), type = TYPES[path.extname(name)];
  if (type && url.pathname === '/' + name) {
    fs.readFile(path.join(PUB, name), (err, buf) => {
      if (err) { res.writeHead(404); res.end('não encontrado'); return; }
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      res.end(buf);
    });
    return;
  }
  res.writeHead(404); res.end('não encontrado');
});


const wss = new WebSocketServer({ server, path:'/ws', maxPayload:4096, verifyClient:({req})=>valid(req) });
wss.on('connection',(ws,req)=>{
  ws.on('error',()=>ws.terminate());
  const q = new URL(req.url,'http://x').searchParams;
  const target = openRoom(q.get('s')?.toUpperCase());
  if (!target || wss.clients.size > 512) return ws.close(4004);
  const local = !origin && ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
    && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host);
  ws.alive=true;
  ws.on('pong',()=>ws.alive=true);
  let ready=false, count=0, since=Date.now();
  ws.on('message',buf=>{
    if(Date.now()-since>=1000) { count=0; since=Date.now(); }
    if(++count>180) return ws.close(1008);
    let m;
    try { m=JSON.parse(buf); } catch { return; }
    if(!m || typeof m.t!=='string') return;
    if(!ready) {
      if(m.t!=='hello') return ws.close(1008);
      ready=true;
      return target.attach(ws,q.get('role')==='tv',local,m.resume);
    }
    ws.command?.(m);
  });
  const deadline=setTimeout(()=>{if(!ready) ws.terminate();},5000);
  ws.once('close',()=>clearTimeout(deadline));
});
setInterval(()=>{
  for(const [code,r] of rooms) if(r.sweep(Date.now())) {
    r.close(); rooms.delete(code);
    if (!db[code].history.length) delete db[code];
  }
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 8000);


let last=performance.now();
setInterval(()=>{
  const now=performance.now(), dt=Math.min(.1,(now-last)/1000);
  last=now;
  for(const r of rooms.values()) r.tick(dt);
},1000/60);
server.listen(PORT,process.env.HOST || '0.0.0.0',()=>{
  PORT=server.address().port;
  console.log('BAGUNÇA no ar',origin || 'http://localhost:'+PORT+'/tv');
});
