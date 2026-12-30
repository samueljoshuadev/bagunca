'use strict';
// Rei da Boia: todos contra todos em cima de uma boia que murcha. Quem cair na água sai da rodada.

const { body, drive, collide, DASH_CD } = require('./fisica');

const CX = 800, CY = 450;
const R0 = 390; // raio inicial da boia

const INTRO = 7, COUNT = 3, END = 4;
const MOVE = { acc: 1150, drag: 2.5, dash: 620 }; // escorregadio de propósito
const HIT = { bounce: 0.9, shove: 430 };

module.exports = {
  key: 'boia',
  name: 'Rei da Boia',
  icon: '🛟',
  kind: 'Competitivo',
  tagline: 'Todos contra todos',
  how: 'Empurre todo mundo pra água. Quem ficar por último em cima da boia vence a rodada.',
  action: 'TRANCO',
  actionHow: 'dá um tranco',
  color: ['#27b0ff', '#0a5fb0'],
  min: 2,
  intro: INTRO,

  create(api) {
    const ROUNDS = api.settings.short ? 3 : 5;
    const g = { sub: 'intro', t: 0, clock: 0, round: 0, R: R0, bodies: new Map(), scores: {}, out: [], n0: 0, winner: null, ranking: null };
    for (const p of api.players()) g.scores[p.id] = 0;

    function startRound() {
      const ps = api.players();
      if (!ps.length) return finish();
      g.round++; g.R = R0; g.t = 0; g.sub = 'countdown'; g.out = []; g.winner = null; g.n0 = ps.length;
      g.bodies.clear();
      const a0 = Math.random() * Math.PI * 2, rad = ps.length > 1 ? R0 * 0.6 : 0;
      ps.forEach((p, i) => {
        const a = a0 + (i / ps.length) * Math.PI * 2;
        const b = body(p.id, CX + Math.cos(a) * rad, CY + Math.sin(a) * rad);
        b.fx = -Math.cos(a); b.fy = -Math.sin(a); // começa olhando para o centro
        g.bodies.set(p.id, b);
        if (g.scores[p.id] == null) g.scores[p.id] = 0;
      });
      api.changed();
    }

    function endRound() {
      const alive = [...g.bodies.values()].filter(b => b.alive).map(b => b.id);
      const rank = [...alive, ...g.out.slice().reverse()];
      g.winner = rank[0] || null;
      const pts = g.n0 >= 4 ? [3, 2, 1] : g.n0 === 3 ? [3, 1] : [3];
      rank.forEach((id, i) => { if (pts[i]) g.scores[id] = (g.scores[id] || 0) + pts[i]; });
      g.sub = 'roundEnd'; g.t = 0;
      api.changed();
    }

    function finish() {
      g.sub = 'final'; g.t = 0;
      g.ranking = Object.keys(g.scores).sort((a, b) => g.scores[b] - g.scores[a]);
      g.winners = g.ranking.filter(id=>g.scores[id]===g.scores[g.ranking[0]]);
      if (g.ranking.length >= 2) for(const id of g.winners) api.award(id);
      api.changed();
    }

    function step(dt) {
      g.t += dt; g.clock += dt;
      if (g.sub === 'intro') { if (g.t >= INTRO) startRound(); return; }
      if (g.sub === 'countdown') {
        if (g.t >= COUNT) { g.sub = 'play'; g.t = 0; api.emit({ e: 'go' }); api.changed(); }
        return;
      }
      if (g.sub === 'final') return;

      const playing = g.sub === 'play';
      // A boia começa a murchar depois de 6 s e não para mais.
      if (playing && g.t > 6) g.R = Math.max(0, g.R - (g.R > 150 ? 10 : 5) * dt * (api.settings.hard ? 1.5 : 1));

      const alive = [...g.bodies.values()].filter(b => b.alive);
      for (const b of alive) if (drive(b, api.input(b.id), dt, MOVE)) api.emit({ e: 'dash', id: b.id });
      collide(alive, g.clock, HIT, (x, y, p) => api.emit({ e: 'bump', x: Math.round(x), y: Math.round(y), p: Math.min(1, p / 900) }));

      for (const b of alive) {
        const d = Math.hypot(b.x - CX, b.y - CY);
        if (d <= g.R) continue;
        if (!playing) { // rodada já decidida: o vencedor passeia, mas não cai
          const k = g.R / d;
          b.x = CX + (b.x - CX) * k; b.y = CY + (b.y - CY) * k; b.vx *= 0.5; b.vy *= 0.5;
          continue;
        }
        b.alive = false;
        g.out.push(b.id);
        let by = null;
        if (b.hitBy && g.clock - b.hitAt < 3.5 && g.bodies.has(b.hitBy)) { by = b.hitBy; g.scores[by] = (g.scores[by] || 0) + 1; }
        api.emit({ e: 'splash', x: Math.round(b.x), y: Math.round(b.y), id: b.id, by });
        api.buzz(b.id);
        api.changed();
      }

      if (playing) {
        const left = alive.filter(b => b.alive).length;
        if ((g.n0 >= 2 && left <= 1) || left === 0 || (g.n0 === 1 && g.t > 20)) endRound();
      } else if (g.t >= END) {
        if (g.round >= ROUNDS) finish(); else startRound();
      }
    }

    return {
      step,
      view: () => ({ sub: g.sub, round: g.round, rounds: ROUNDS, scores: g.scores, winner: g.winner, out: g.out, ranking: g.ranking, winners:g.winners, playing: [...g.bodies.keys()] }),
      frame: () => ({
        sub: g.sub, tm: +g.t.toFixed(2), R: Math.round(g.R),
        p: [...g.bodies.values()].map(b => [b.id, Math.round(b.x), Math.round(b.y), b.alive ? 1 : 0, b.dashT > 0 ? 1 : 0, +(b.cd / DASH_CD).toFixed(2)]),
      }),
    };
  },
};
