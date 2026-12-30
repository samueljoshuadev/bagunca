'use strict';
const { randomUUID, createHash } = require('node:crypto');
const digest = value => createHash('sha256').update(value).digest('hex');
const MAX_PLAYERS = 12;
const STEP = 1 / 60;

// Para somar um jogo novo ao painel: crie o arquivo em games/ e acrescente aqui.
const GAMES = [require('../games/fachada'), require('../games/infiltrados'), require('../games/boia'), require('../games/ceia'), require('../games/rapidos')('sinal'), require('../games/rapidos')('minoria')];

const EMOJIS = ['🦊', '🐼', '🦁', '🐸', '🐙', '🦄', '🐧', '🐯', '🐨', '🐵', '🦉', '🐶', '🐱', '🐷', '🦖', '🐝', '🐢', '🦩'];
const COLORS = ['#ff5d5d', '#ffb02e', '#ffe14d', '#6fe36f', '#3fd6c6', '#4da3ff', '#8f7bff', '#ff7ad9', '#ff8a4c', '#b8e04a', '#59c8ff', '#d58cff'];


module.exports = function room(code, url, saved, save, speed = 1) {
  const players = new Map(); // id -> { id, name, emoji, color, tro, ws }
  const inputs = new Map(); // id -> { x, y, dashAt }
  const pads = new Set(); // todos os celulares conectados, mesmo sem nome ainda
  const tvs = new Set();
  const { records, board, history } = saved;
  const sessions = new Map();
  const settings = {short:false, hard:false};
  let cup = null;
  function scoreCup(winners) {
    if(!cup || cup.done) return;
    for(const p of players.values()) {
      if(!cup.table[p.id]) cup.table[p.id]={name:p.name,points:0};
      if(winners.includes(p.id)) cup.table[p.id].points++;
    }
    cup.games.push(def.key);
    cup.done=cup.games.length===3;
  }
  let emptySince = Date.now();
  function remember(p) {
    board[p.hash] = { name:p.name, emoji:p.emoji, tro:p.tro, at:Date.now() };
    const sorted = Object.keys(board).sort((a,b) => board[b].at - board[a].at);
    for (const key of sorted.slice(60)) delete board[key];
  }
  function remove(id) {
    const p = players.get(id);
    if (!p) return;
    players.delete(id);
    inputs.delete(id);
    sessions.delete(p.hash);
    if (p.ws) p.ws.close(4003, 'removed');
    if (id === hostId) { hostId = null; passHost(); }
    dirty = true;
  }
  function sweep(now) {
    if (phase === 'lobby') {
      for (const p of players.values()) if (!p.ws && now - p.left >= 60000) remove(p.id);
    }
    return !pads.size && !tvs.size && now - emptySince > 600000;
  }


  let hostId = null;
  let hostTimer = null;
  let hostVacant = false; // o anfitrião sumiu e não havia para quem passar a coroa
  let phase = 'lobby'; // lobby | game
  let def = null; // definição do jogo atual
  let logged = false;
  let game = null; // instância do jogo atual
  let events = []; // efeitos do quadro (som, respingo...) que vão para a TV
  let dirty = false;

  function raw(ws, text) {
    if (!ws || ws.readyState !== 1) return;
    if (ws.bufferedAmount > 1024*1024) return ws.terminate();
    ws.send(text);
  }
  function send(ws, obj) { raw(ws, JSON.stringify(obj)); }

  function state() {
    return {
      t: 's', phase, host: hostId, url, code, settings, cup, records, history, ranking:Object.values(board).sort((a,b)=>b.tro-a.tro),
      games: GAMES.map(g => ({ key: g.key, name: g.name, icon: g.icon, kind: g.kind, tagline: g.tagline, how: g.how, action: g.action, actionHow: g.actionHow, color: g.color, min: g.min, intro: g.intro, dom: !!g.dom, extra: g.extra || null })),
      players: [...players.values()].map(p => ({ id: p.id, name: p.name, emoji: p.emoji, color: p.color, on: !!p.ws, tro: p.tro })),
      game: game ? { key: def.key, ...game.view() } : null,
    };
  }

  // Cada celular recebe o estado público e, nos jogos de cartas, também o seu segredo (a mão).
  function padState(base, ws) {
    const secret = game && game.priv && ws.pid && players.get(ws.pid)?.ws === ws ? game.priv(ws.pid) : null;
    return secret ? { ...base, me: secret } : base;
  }

  function broadcast() {
    const base = state(), text = JSON.stringify(base);
    for (const ws of tvs) raw(ws, text);
    for (const ws of pads) raw(ws, game && game.priv ? JSON.stringify(padState(base, ws)) : text);
  }

  // O que cada jogo enxerga do servidor.
  const api = {
    settings,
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
    award: id => { const p = players.get(id); if (p) { p.tro++; remember(p); } },
    record: (key, val) => { records[key] = val; },
  };

  function online() { return api.players().length; }

  function startGame(key, who) {
    const next = GAMES.find(g => g.key === key);
    if (!next) return;
    if(cup && !cup.done && cup.games.includes(key)) return send(who,{t:'toast',msg:'Escolha outro jogo para a Copa'});

    if (phase === 'game' && game.view().sub !== 'final') return;
    if (online() < next.min) { send(who, { t: 'toast', msg: `Precisa de ${next.min} jogadores` }); return; }
    logged = false; def = next; phase = 'game'; events = [];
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
    if (p ? p.ws !== ws : m.t !== 'join') return;
    if (Object.values(m).some(v => !['string','number','boolean'].includes(typeof v) && v !== null)) return;
    switch (m.t) {
      case 'join': {
        const name = String(m.name || '').replace(/\s+/g, ' ').trim().slice(0, 12);
        if (!name) return;
        const emoji = (EMOJIS.includes(m.emoji) ? m.emoji : EMOJIS[0]) +
          (['⭐','🔥','🎀','⚡'].includes(m.accessory) ? m.accessory : '');
        if (p) { p.name = name; p.emoji = emoji; p.ws = ws; claimHost(id); }
        else {
          if (players.size >= MAX_PLAYERS && phase === 'lobby') {
            const off = [...players.values()].filter(p=>!p.ws).sort((a,b)=>a.left-b.left)[0];
            if (off) remove(off.id);
          }
          if (players.size >= MAX_PLAYERS) { send(ws, { t: 'toast', msg: 'A sala está cheia (12 jogadores)' }); return; }
          if (sessions.has(ws.hash)) return ws.close(4001);
          players.set(id, { id, name, emoji, hash: ws.hash, color: freeColor(), tro: board[ws.hash]?.tro || 0, ws });
          sessions.set(ws.hash,id);
          inputs.set(id, { x: 0, y: 0, dashAt: 0 });
          if (!hostId || !players.get(hostId)) hostId = id;
          claimHost(id);
        }
        dirty = true;
        return;
      }
      case 'settings':
        if(id===hostId && phase==='lobby') {
          for(const k of ['short','hard']) if(typeof m[k]==='boolean') settings[k]=m[k];
          dirty=true;
        }
        return;
      case 'cup':
        if(id===hostId && phase==='lobby'){
          cup=cup?null:{games:[],table:{},done:false};
          dirty=true;
        }
        return;
      case 'kick':
        if (phase === 'lobby' && hostId === id && m.id !== id) remove(m.id);
        return;
      case 'i': {
        const i = inputs.get(id);
        if (i) { i.x = Math.max(-1, Math.min(1, +m.x || 0)); i.y = Math.max(-1, Math.min(1, +m.y || 0)); }
        return;
      }
      case 'd': { const i = inputs.get(id); if (i) i.dashAt = Date.now(); return; }
      case 'g': if (game && game.cmd && (!m.target || players.has(m.target))) game.cmd(id, m); return; // jogada de um jogo de cartas
      case 'start': if (id === hostId) startGame(m.game, ws); return;
      case 'back': if (id === hostId) toLobby(); return;
    }
  }

  function onTv(ws, m) {
    if (m.t === 'start') startGame(m.game, ws);
    if (m.t === 'back') toLobby();
  }


  function attach(ws, tv, local, resume) {
    emptySince = 0;
    ws.once('close', () => {
      pads.delete(ws); tvs.delete(ws);
      if (!pads.size && !tvs.size) emptySince = Date.now();
    });
    if (tv) {
      tvs.add(ws);
      if (local) ws.command = m => onTv(ws,m);
      send(ws,{t:"tv",local});
      send(ws,state());
      return;
    }
    const token = typeof resume === 'string' && /^[a-f0-9-]{36}$/.test(resume) ? resume : randomUUID();
    ws.hash = digest(token);
    const id = sessions.get(ws.hash) || randomUUID();
    send(ws,{t:'session',id,token});
    pads.add(ws); ws.pid = id;
    const known = players.get(id);
    if (known) {
      if (known.ws && known.ws !== ws) known.ws.close(4001);
      known.ws = ws; dirty = true;
      if (id === hostId) { clearTimeout(hostTimer); hostTimer = null; }
      claimHost(id);
    }
    ws.command = m => onPad(ws,id,m);
    ws.on('close', () => {
      pads.delete(ws);
      const p = players.get(id);
      if (!p || p.ws !== ws) return;
      p.ws = null; p.left = Date.now();
      const i = inputs.get(id); if (i) { i.x = 0; i.y = 0; }
      // Se o anfitrião sumir por 30 s, a coroa passa para o próximo.
      if (id === hostId) { clearTimeout(hostTimer); hostTimer = setTimeout(() => { if (!players.get(hostId)?.ws) passHost(); }, 30000); }
      dirty = true;
    });
    send(ws, padState(state(), ws));
  }
  let acc = 0;
  function tick(dt) {
    if (game) {
      acc += dt * speed;
      let n = 0;
      while (acc >= STEP && n < 8 * speed) { game.step(STEP); acc -= STEP; n++; }
      if (acc > STEP * 4) acc = 0;
      if (dirty && !logged && game.view().sub === 'final') {
        logged = true;
        const end = game.view();
        for (const p of players.values()) remember(p);
        const winners = end.winners || end.ranking?.slice(0,1) || [];
        scoreCup(end.result?.win ? Object.keys(end.result.kills) : winners);
        history.unshift({at:Date.now(),game:def.name, result:end.result ? (end.result.win ? 'Ceia salva' : 'Onda '+end.wave) : winners.map(id=>players.get(id)?.name).join(', ') || 'Empate'});
        history.splice(50);
        save();
      }
      const fr = game.frame();
      if (fr) { const text = JSON.stringify({ t: 'f', ...fr, ev: events }); for (const ws of tvs) raw(ws, text); }
      events = [];
    } else acc = 0;
    if (dirty) { dirty = false; broadcast(); }
  }
  return {attach, tick, sweep, close:()=>clearTimeout(hostTimer)};
};
