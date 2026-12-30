'use strict';
// Física compartilhada pelos jogos de arena: corpos redondos, direcional e tranco.

const DASH_CD = 1.3; // segundos entre um tranco e outro
const DASH_T = 0.24; // quanto tempo o tranco "vale" como golpe

function body(id, x, y) {
  return { id, x, y, vx: 0, vy: 0, r: 34, fx: 0, fy: -1, dashT: 0, cd: 0, alive: true, hitBy: null, hitAt: -99 };
}

// Aplica o direcional e o tranco. Devolve true se o tranco saiu neste passo.
function drive(b, inp, dt, o) {
  let ix = inp.x || 0, iy = inp.y || 0;
  const m = Math.hypot(ix, iy);
  if (m > 1) { ix /= m; iy /= m; }
  if (m > 0.2) { const len = Math.min(m, 1); b.fx = ix / len; b.fy = iy / len; }
  b.vx += ix * o.acc * dt;
  b.vy += iy * o.acc * dt;
  const k = Math.exp(-o.drag * dt);
  b.vx *= k; b.vy *= k;
  b.cd = Math.max(0, b.cd - dt);
  b.dashT = Math.max(0, b.dashT - dt);
  let dashed = false;
  if (inp.dash && b.cd <= 0) {
    b.vx += b.fx * o.dash; b.vy += b.fy * o.dash;
    b.cd = DASH_CD; b.dashT = DASH_T; dashed = true;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  return dashed;
}

// Colisão entre corpos. Quem bate dando tranco empurra mais forte.
function collide(list, now, o, onBump) {
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      const min = a.r + b.r;
      if (d >= min) continue;
      if (d < 0.001) { dx = 1; dy = 0; d = 1; }
      const nx = dx / d, ny = dy / d, push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny;
      const rel = va - vb;
      if (rel <= 0) continue;
      const imp = rel * (1 + o.bounce) / 2;
      a.vx -= nx * imp; a.vy -= ny * imp;
      b.vx += nx * imp; b.vy += ny * imp;
      if (a.dashT > 0 && va > 0) { b.vx += nx * o.shove; b.vy += ny * o.shove; a.vx -= nx * o.shove * 0.35; a.vy -= ny * o.shove * 0.35; }
      if (b.dashT > 0 && vb < 0) { a.vx -= nx * o.shove; a.vy -= ny * o.shove; b.vx += nx * o.shove * 0.35; b.vy += ny * o.shove * 0.35; }
      if (va > 60) { b.hitBy = a.id; b.hitAt = now; }
      if (-vb > 60) { a.hitBy = b.id; a.hitAt = now; }
      if (rel > 140 && onBump) onBump((a.x + b.x) / 2, (a.y + b.y) / 2, rel);
    }
  }
}

module.exports = { body, drive, collide, DASH_CD };
