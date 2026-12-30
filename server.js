'use strict';
// Bagunça: jogos de festa. A TV é a tela, o celular é o controle.
// Este servidor guarda a sala, roda a simulação dos jogos e fala com a TV e os celulares.

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');

const PORT = Number(process.env.PORT) || 3210;
const TIME = Number(process.env.TIME) || 1; // >1 acelera o jogo (só para teste)
const PUB = path.join(__dirname, 'public');
const MAX_PLAYERS = 12;
const STEP = 1 / 60;

// Para somar um jogo novo ao painel: crie o arquivo em games/ e acrescente aqui.
const GAMES = [require('./games/fachada'), require('./games/infiltrados'), require('./games/boia'), require('./games/ceia')];

const EMOJIS = ['🦊', '🐼', '🦁', '🐸', '🐙', '🦄', '🐧', '🐯', '🐨', '🐵', '🦉', '🐶', '🐱', '🐷', '🦖', '🐝', '🐢', '🦩'];
const COLORS = ['#ff5d5d', '#ffb02e', '#ffe14d', '#6fe36f', '#3fd6c6', '#4da3ff', '#8f7bff', '#ff7ad9', '#ff8a4c', '#b8e04a', '#59c8ff', '#d58cff'];

const players = new Map(); // id -> { id, name, emoji, color, tro, ws }
const inputs = new Map(); // id -> { x, y, dashAt }
const pads = new Set(); // todos os celulares conectados, mesmo sem nome ainda
const tvs = new Set();
const records = {};

let hostId = null;
let hostTimer = null;
let hostVacant = false; // o anfitrião sumiu e não havia para quem passar a coroa
let phase = 'lobby'; // lobby | game
let def = null; // definição do jogo atual
let game = null; // instância do jogo atual
let events = []; // efeitos do quadro (som, respingo...) que vão para a TV
let dirty = false;

function lanIp() {
  const found = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const n of list || []) if (n.family === 'IPv4' && !n.internal) found.push({ name, address: n.address });
  }
  const pick = found.find(f => f.name === 'en0') || found.find(f => /^(192\.168|10\.|172\.)/.test(f.address)) || found[0];
  return pick ? pick.address : 'localhost';
}
const joinUrl = () => `http://${lanIp()}:${PORT}`;

function raw(ws, text) { if (ws && ws.readyState === 1) ws.send(text); }
function send(ws, obj) { raw(ws, JSON.stringify(obj)); }

function state() {
  return {
    t: 's', phase, host: hostId, url: joinUrl(), records,
    games: GAMES.map(g => ({ key: g.key, name: g.name, icon: g.icon, kind: g.kind, tagline: g.tagline, how: g.how, action: g.action, actionHow: g.actionHow, color: g.color, min: g.min, intro: g.intro, dom: !!g.dom, extra: g.extra || null })),
    players: [...players.values()].map(p => ({ id: p.id, name: p.name, emoji: p.emoji, color: p.color, on: !!p.ws, tro: p.tro })),
    game: game ? { key: def.key, ...game.view() } : null,
  };
}

// Cada celular recebe o estado público e, nos jogos de cartas, também o seu segredo (a mão).
function padState(base, ws) {
  const secret = game && game.priv && ws.pid && players.has(ws.pid) ? game.priv(ws.pid) : null;
  return secret ? { ...base, me: secret } : base;
}

function broadcast() {
  const base = state(), text = JSON.stringify(base);
  for (const ws of tvs) raw(ws, text);
  for (const ws of pads) raw(ws, game && game.priv ? JSON.stringify(padState(base, ws)) : text);
}

// O que cada jogo enxerga do servidor.
const api = {
  players: () => [...players.values()].filter(p => p.ws),
  player: id => players.get(id) || null,
  input(id) {
    const i = inputs.get(id), p = players.get(id);
    if (!i || !p || !p.ws) return { x: 0, y: 0, dash: false };
    const dash = Date.now() - i.dashAt < 160;
    if (dash) i.dashAt = 0;
    return { x: i.x, y: i.y, dash };
  },
  emit: ev => { events.push(ev); },
  changed: () => { dirty = true; },
  buzz: id => { const p = players.get(id); if (p) send(p.ws, { t: 'buzz' }); },
  award: id => { const p = players.get(id); if (p) p.tro++; },
  record: (key, val) => { records[key] = val; },
};

function online() { return api.players().length; }

function startGame(key, who) {
  const next = GAMES.find(g => g.key === key);
  if (!next) return;
  if (phase === 'game' && game.view().sub !== 'final') return;
  if (online() < next.min) { send(who, { t: 'toast', msg: `Precisa de ${next.min} jogadores` }); return; }
  def = next; phase = 'game'; events = [];
  game = def.create(api);
  dirty = true;
}

function toLobby() {
  phase = 'lobby'; game = null; def = null; events = []; dirty = true;
}

function freeColor() {
  const used = new Set([...players.values()].map(p => p.color));
  return COLORS.find(c => !used.has(c)) || COLORS[players.size % COLORS.length];
}

function passHost() {
  const next = api.players().find(p => p.id !== hostId);
  if (next) { hostId = next.id; hostVacant = false; dirty = true; }
  else hostVacant = true;
}
// Quem chegar numa sala sem anfitrião presente fica com a coroa.
function claimHost(id) {
  if (hostVacant && id !== hostId && !players.get(hostId)?.ws) { hostId = id; dirty = true; }
  hostVacant = false;
}

function onPad(ws, id, m) {
  const p = players.get(id);
  switch (m.t) {
    case 'join': {
      const name = String(m.name || '').replace(/\s+/g, ' ').trim().slice(0, 12);
      if (!name) return;
      const emoji = EMOJIS.includes(m.emoji) ? m.emoji : EMOJIS[0];
      if (p) { p.name = name; p.emoji = emoji; p.ws = ws; claimHost(id); }
      else {
        if (players.size >= MAX_PLAYERS) { send(ws, { t: 'toast', msg: 'A sala está cheia (12 jogadores)' }); return; }
        players.set(id, { id, name, emoji, color: freeColor(), tro: 0, ws });
        inputs.set(id, { x: 0, y: 0, dashAt: 0 });
        if (!hostId || !players.get(hostId)) hostId = id;
        claimHost(id);
      }
      dirty = true;
      return;
    }
    case 'i': {
      const i = inputs.get(id);
      if (i) { i.x = Math.max(-1, Math.min(1, +m.x || 0)); i.y = Math.max(-1, Math.min(1, +m.y || 0)); }
      return;
    }
    case 'd': { const i = inputs.get(id); if (i) i.dashAt = Date.now(); return; }
    case 'g': if (game && game.cmd) game.cmd(id, m); return; // jogada de um jogo de cartas
    case 'start': if (id === hostId) startGame(m.game, ws); return;
    case 'back': if (id === hostId) toLobby(); return;
  }
}

function onTv(ws, m) {
  if (m.t === 'start') startGame(m.game, ws);
  if (m.t === 'back') toLobby();
}

// ---------- HTTP ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const file = url.pathname === '/' ? 'pad.html' : url.pathname === '/tv' ? 'tv.html' : null;
  if (file) {
    fs.readFile(path.join(PUB, file), (err, buf) => {
      if (err) { res.writeHead(500); res.end('erro'); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(buf);
    });
    return;
  }
  if (url.pathname === '/qr.svg') {
    const svg = await QRCode.toString(joinUrl(), { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1b1035', light: '#ffffff' } });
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

// ---------- WebSocket ----------
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (ws, req) => {
  const q = new URL(req.url, 'http://x').searchParams;
  const role = q.get('role'), id = String(q.get('id') || '').slice(0, 48);
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });

  if (role === 'tv') {
    tvs.add(ws);
    ws.on('message', buf => { try { onTv(ws, JSON.parse(buf)); } catch {} });
    ws.on('close', () => tvs.delete(ws));
    send(ws, state());
    return;
  }
  if (!id) { ws.close(); return; }

  pads.add(ws); ws.pid = id;
  const known = players.get(id);
  if (known) {
    if (known.ws && known.ws !== ws) known.ws.close();
    known.ws = ws; dirty = true;
    if (id === hostId) { clearTimeout(hostTimer); hostTimer = null; }
    claimHost(id);
  }
  ws.on('message', buf => { try { onPad(ws, id, JSON.parse(buf)); } catch {} });
  ws.on('close', () => {
    pads.delete(ws);
    const p = players.get(id);
    if (!p || p.ws !== ws) return;
    p.ws = null;
    const i = inputs.get(id); if (i) { i.x = 0; i.y = 0; }
    // Se o anfitrião sumir por 30 s, a coroa passa para o próximo.
    if (id === hostId) { clearTimeout(hostTimer); hostTimer = setTimeout(() => { if (!players.get(hostId)?.ws) passHost(); }, 30000); }
    dirty = true;
  });
  send(ws, padState(state(), ws));
});

// Derruba conexões mortas (celular que apagou a tela, saiu do Wi-Fi...).
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 8000);

// ---------- Laço do jogo ----------
let last = performance.now(), acc = 0;
setInterval(() => {
  const now = performance.now();
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (game) {
    acc += dt * TIME;
    let n = 0;
    while (acc >= STEP && n < 8 * TIME) { game.step(STEP); acc -= STEP; n++; }
    if (acc > STEP * 4) acc = 0;
    const fr = game.frame();
    if (fr) { const text = JSON.stringify({ t: 'f', ...fr, ev: events }); for (const ws of tvs) raw(ws, text); }
    events = [];
  } else acc = 0;
  if (dirty) { dirty = false; broadcast(); }
}, 1000 / 60);

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  BAGUNÇA no ar');
  console.log(`  Na TV (este computador):  http://localhost:${PORT}/tv`);
  console.log(`  No celular (mesmo Wi-Fi): ${joinUrl()}\n`);
});
