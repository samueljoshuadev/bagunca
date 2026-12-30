'use strict';
// Salve a Ceia: cooperativo. Todo mundo protege a mesa de ondas de bichos famintos.

const { body, drive, collide, DASH_CD } = require('./fisica');

const W = 1600, H = 900, CX = 800, CY = 450;
const HP0 = 12; // quantas mordidas a ceia aguenta
const TABLE_R = 80;
const INTRO = 7, COUNT = 3;
const MOVE = { acc: 2700, drag: 6, dash: 640 }; // firme, sem escorregar
const HIT = { bounce: 0.6, shove: 200 };

const TYPES = {
  ant: { i: 0, sp: 74, hp: 1, r: 20, bite: 1, knock: 520 },
  fly: { i: 1, sp: 150, hp: 1, r: 17, bite: 1, knock: 520 },
  rat: { i: 2, sp: 58, hp: 3, r: 30, bite: 2, knock: 460 },
  boss: { i: 3, sp: 34, hp: 1, r: 66, bite: 5, knock: 150 },
};

// Quantos bichos por onda para 1 jogador; cresce com o tamanho da turma.
const WAVES = [
  { ant: 6 },
  { ant: 10 },
  { ant: 8, fly: 4 },
  { ant: 10, rat: 2 },
  { fly: 10, ant: 6 },
  { ant: 14, rat: 4, fly: 4 },
  { fly: 12, rat: 6 },
  { boss: 1, ant: 14, fly: 6 },
];

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

module.exports = {
  key: 'ceia',
  name: 'Salve a Ceia',
  icon: '🍗',
  kind: 'Cooperativo',
  tagline: 'Todo mundo junto',
  how: 'Os bichos querem a ceia. Encoste neles para espantar antes que cheguem na mesa.',
  action: 'CORRE',
  actionHow: 'dá uma arrancada (bate mais forte)',
  color: ['#4fd07a', '#1d7f43'],
  min: 1,
  intro: INTRO,

  create(api) {
    const waves = api.settings.short ? [WAVES[0],WAVES[2],WAVES[4],WAVES[7]] : WAVES;
    const speed = api.settings.hard ? 1.2 : 1;
    const g = { sub: 'intro', t: 0, clock: 0, hp: HP0, wave: 0, bodies: new Map(), enemies: [], queue: [], gap: 1, spawnT: 0, rest: 0, kills: {}, total: 0, eid: 1, result: null };

    function syncPlayers() {
      for (const p of api.players()) {
        if (g.bodies.has(p.id)) continue;
        const a = Math.random() * Math.PI * 2;
        g.bodies.set(p.id, body(p.id, CX + Math.cos(a) * 170, CY + Math.sin(a) * 170));
        if (g.kills[p.id] == null) g.kills[p.id] = 0;
        api.changed();
      }
    }

    function nextWave() {
      g.wave++;
      const n = Math.max(1, api.players().length);
      const scale = 0.5 + 0.5 * n;
      const q = [];
      for (const [type, count] of Object.entries(waves[g.wave - 1])) {
        const k = type === 'boss' ? 1 : Math.round(count * scale);
        for (let i = 0; i < k; i++) q.push(type);
      }
      shuffle(q);
      const bi = q.indexOf('boss');
      if (bi > 0) { q.splice(bi, 1); q.unshift('boss'); } // o chefão entra primeiro
      g.queue = q;
      g.gap = (8 + g.wave * 0.9) / q.length;
      g.spawnT = 0; g.rest = 2.5;
      api.emit({ e: 'wave', n: g.wave, last: g.wave === waves.length });
      api.changed();
    }

    function spawn(type) {
      const T = TYPES[type];
      let x, y;
      if (type === 'boss') { x = CX; y = -50; }
      else {
        const side = Math.floor(Math.random() * 4), k = Math.random();
        if (side === 0) { x = k * W; y = -30; }
        else if (side === 1) { x = k * W; y = H + 30; }
        else if (side === 2) { x = -30; y = k * H; }
        else { x = W + 30; y = k * H; }
      }
      // Só um golpe a cada 0,3 s conta, então a vida do urso cresce devagar com a turma.
      const hp = type === 'boss' ? 10 + 2 * Math.max(1, api.players().length) : T.hp;
      g.enemies.push({ id: g.eid++, type, x, y, hp, hp0: hp, kx: 0, ky: 0, inv: 0, ph: Math.random() * 6.28, dir: 1, dead: false });
    }

    function finish(win) {
      g.sub = 'final'; g.t = 0;
      g.result = { win, wave: g.wave, hp: g.hp, stars: win ? (g.hp >= 9 ? 3 : g.hp >= 5 ? 2 : 1) : 0, kills: g.kills, total: g.total };
      api.record('ceia', { win, wave: g.wave, stars: g.result.stars });
      api.changed();
    }

    function step(dt) {
      g.t += dt; g.clock += dt;
      if (g.sub === 'intro') { if (g.t >= INTRO) { g.sub = 'countdown'; g.t = 0; syncPlayers(); api.changed(); } return; }
      if (g.sub === 'countdown') { if (g.t >= COUNT) { g.sub = 'play'; g.t = 0; api.emit({ e: 'go' }); nextWave(); } return; }
      if (g.sub === 'final') return;

      // Jogadores (quem entra no meio já cai jogando)
      syncPlayers();
      const bs = [...g.bodies.values()];
      for (const b of bs) if (drive(b, api.input(b.id), dt, MOVE)) api.emit({ e: 'dash', id: b.id });
      collide(bs, g.clock, HIT, null);
      for (const b of bs) {
        if (b.x < b.r) { b.x = b.r; b.vx = 0; } else if (b.x > W - b.r) { b.x = W - b.r; b.vx = 0; }
        if (b.y < b.r) { b.y = b.r; b.vy = 0; } else if (b.y > H - b.r) { b.y = H - b.r; b.vy = 0; }
        const dx = b.x - CX, dy = b.y - CY, d = Math.hypot(dx, dy) || 1, min = TABLE_R + b.r;
        if (d < min) { b.x = CX + (dx / d) * min; b.y = CY + (dy / d) * min; } // ninguém sobe na mesa
      }

      // Entrada dos bichos
      if (g.rest > 0) g.rest -= dt;
      else if (g.queue.length) {
        g.spawnT -= dt;
        while (g.spawnT <= 0 && g.queue.length) { spawn(g.queue.shift()); g.spawnT += g.gap; }
      }

      // Bichos
      for (const e of g.enemies) {
        const T = TYPES[e.type];
        const dx = CX - e.x, dy = CY - e.y, d = Math.hypot(dx, dy) || 1;
        let ux = dx / d, uy = dy / d;
        if (e.type === 'fly') { // mosca voa em zigue-zague
          const w = Math.sin(g.clock * 5 + e.ph) * 0.9, m = Math.hypot(ux - uy * w, uy + ux * w);
          const nx = (ux - uy * w) / m, ny = (uy + ux * w) / m;
          ux = nx; uy = ny;
        }
        const k = Math.exp(-5 * dt);
        e.kx *= k; e.ky *= k; e.inv -= dt;
        e.x += (ux * T.sp * speed + e.kx) * dt; e.y += (uy * T.sp * speed + e.ky) * dt;
        if (Math.abs(ux) > 0.15) e.dir = ux > 0 ? 1 : -1;

        if (d < TABLE_R + T.r * 0.6) { // chegou na mesa
          g.hp = Math.max(0, g.hp - T.bite);
          api.emit({ e: 'bite', n: T.bite, boss: e.type === 'boss' });
          api.changed();
          if (e.type === 'boss') { // o urso abocanha e recua: a turma ganha uma segunda chance
            e.kx = -ux * 900; e.ky = -uy * 900; e.inv = 0.6;
          } else e.dead = true;
          continue;
        }
        if (e.inv > 0) continue;
        for (const b of bs) {
          const ex = e.x - b.x, ey = e.y - b.y, dd = Math.hypot(ex, ey) || 1;
          if (dd >= b.r + T.r) continue;
          e.hp -= b.dashT > 0 ? 2 : 1;
          e.inv = 0.3;
          e.kx = (ex / dd) * T.knock; e.ky = (ey / dd) * T.knock;
          if (e.hp <= 0) {
            e.dead = true;
            g.kills[b.id] = (g.kills[b.id] || 0) + 1; g.total++;
            api.emit({ e: 'poof', x: Math.round(e.x), y: Math.round(e.y), k: T.i });
          } else api.emit({ e: 'hit', x: Math.round(e.x), y: Math.round(e.y) });
          break;
        }
      }
      g.enemies = g.enemies.filter(e => !e.dead);

      if (g.hp <= 0) return finish(false);
      if (!g.queue.length && !g.enemies.length && g.rest <= 0) {
        if (g.wave >= waves.length) return finish(true);
        nextWave();
      }
    }

    return {
      step,
      view: () => ({ sub: g.sub, wave: g.wave, waves: waves.length, hp: g.hp, hp0: HP0, result: g.result, playing: [...g.bodies.keys()] }),
      frame: () => ({
        sub: g.sub, tm: +g.t.toFixed(2), hp: g.hp, n: g.total,
        p: [...g.bodies.values()].map(b => [b.id, Math.round(b.x), Math.round(b.y), 1, b.dashT > 0 ? 1 : 0, +(b.cd / DASH_CD).toFixed(2)]),
        e: g.enemies.map(e => [e.id, TYPES[e.type].i, Math.round(e.x), Math.round(e.y), +(e.hp / e.hp0).toFixed(2), e.dir]),
      }),
    };
  },
};
