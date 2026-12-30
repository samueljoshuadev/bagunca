function renderHud(g, def) {
  $('#hudIcon').textContent = def.icon; $('#hudName').textContent = def.name;
  const box = $('#hudR');
  if (g.key === 'boia') {
    $('#hudRound').textContent = g.round ? `Rodada ${g.round}/${g.rounds}` : '';
    const ids = Object.keys(g.scores).filter(P).sort((a, b) => g.scores[b] - g.scores[a]);
    box.innerHTML = ids.map(id => { const p = P(id); return `<div class="sc pill ${g.out.includes(id) ? 'out' : ''}">${av(p)}<span>${esc(p.name)}</span><b>${g.scores[id]}</b></div>`; }).join('');
  } else {
    $('#hudRound').textContent = g.wave ? `Onda ${g.wave}/${g.waves}` : '';
    box.innerHTML = `<div class="hp pill"><span>🍗</span><div class="hpbar"><i style="transform:scaleX(${g.hp / g.hp0})"></i></div><b>${g.hp}</b></div><div class="sc txt pill"><span>Bichos espantados</span><b id="kills">${Math.max(0, lastKills)}</b></div>`;
  }
}

// ---------- Efeitos ----------
function spark(x, y, n, color) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = 120 + Math.random() * 320; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0, life: .45, max: .45, r: 3 + Math.random() * 4, c: color }); }
}
function splash(x, y) {
  for (let i = 0; i < 28; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.6, s = 200 + Math.random() * 440; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 900, life: .85, max: .85, r: 4 + Math.random() * 6, c: Math.random() < .5 ? '#fff' : '#bfe9ff' }); }
  rings.push({ x, y, t: 0 });
}
function float(x, y, txt, size, color = '#fff') { texts.push({ x, y, txt, size, color, life: 1.8, max: 1.8 }); }

function onEvent(ev) {
  switch (ev.e) {
    case 'go': banner('VAI!', '', 700); sfx.go(); break;
    case 'dash': sfx.dash(); break;
    case 'bump': spark(ev.x, ev.y, 5 + ev.p * 10, '#fff'); if (ev.p > .2) sfx.bump(ev.p); break;
    case 'splash': {
      splash(ev.x, ev.y);
      const p = P(ev.id), k = ev.by && P(ev.by);
      if (p) float(Math.max(220, Math.min(W - 220, ev.x)), Math.max(60, ev.y - 40), k ? `💦 ${k.name} derrubou ${p.name}` : `💦 ${p.name} caiu`, 30);
      sfx.splash();
      break;
    }
    case 'poof': spark(ev.x, ev.y, 9, '#fff7c2'); sfx.pop(); break;
    case 'hit': spark(ev.x, ev.y, 5, '#fff'); sfx.bump(.3); break;
    case 'bite': shake = 16; tableFlash = 1; float(CX, CY - 120, ev.boss ? `O urso abocanhou ${ev.n} pratos!` : `−${ev.n} 🍽️`, 38, '#ffd0d0'); sfx.bite(); break;
    case 'wave': banner(`Onda ${ev.n}`, ev.last ? 'A última. Cuidado com o urso!' : '', 1900); sfx.tick(); break;
  }
}

// ---------- Desenho ----------
function disc(x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fill(); }
function emoji(ch, x, y, size) { ctx.font = `${size}px ${EMO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(ch, x, y); }
function label(txt, x, y, size, color = '#fff') {
  ctx.font = `800 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * .3; ctx.strokeStyle = 'rgba(14,8,36,.75)';
  ctx.strokeText(txt, x, y); ctx.fillStyle = color; ctx.fillText(txt, x, y);
}

// Suaviza a posição entre um quadro e outro do servidor.
function ease(key, x, y, dt) {
  let e = ents.get(key);
  if (!e || Math.hypot(x - e.x, y - e.y) > 260) { e = { x, y, trail: [] }; ents.set(key, e); }
  const k = 1 - Math.exp(-dt * 28);
  e.x += (x - e.x) * k; e.y += (y - e.y) * k; e.seen = true;
  return e;
}
function sweep() { for (const [k, e] of ents) { if (!e.seen) ents.delete(k); else e.seen = false; } }

function drawPlayer(a, dt) {
  const p = P(a[0]); if (!p) return;
  const e = ease(a[0], a[1], a[2], dt), r = 34, dashing = a[4], cd = a[5];
  if (dashing) { e.trail.push([e.x, e.y]); if (e.trail.length > 7) e.trail.shift(); } else if (e.trail.length) e.trail.shift();
  e.trail.forEach((t, i) => { ctx.globalAlpha = .08 + i * .04; ctx.fillStyle = p.color; disc(t[0], t[1], r * (.7 + i * .04)); });
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(e.x + 3, e.y + r * .8, r * .95, r * .38, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = p.color; disc(e.x, e.y, r);
  ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, TAU); ctx.stroke();
  emoji(p.emoji, e.x, e.y + 2, 40);
  if (cd > 0) { ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(e.x, e.y, r + 9, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - cd)); ctx.stroke(); }
  label(p.name, e.x, e.y + r + 22, 21);
}

function drawBoia(dt, time) {
  const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1898e2'); gr.addColorStop(1, '#0a5fb0');
  ctx.fillStyle = gr; ctx.fillRect(-800, -500, W + 1600, H + 1000);
  ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    ctx.beginPath();
    for (let x = -800; x <= W + 800; x += 60) { const y = -40 + i * 95 + Math.sin(x * .012 + time * 1.1 + i * 1.7) * 12; x === -800 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
  }
  rings = rings.filter(r => (r.t += dt) < .9);
  for (const r of rings) { ctx.strokeStyle = `rgba(255,255,255,${.5 * (1 - r.t / .9)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(r.x, r.y, 30 + r.t * 150, (30 + r.t * 150) * .55, 0, 0, TAU); ctx.stroke(); }

  dispR += (F.R - dispR) * (1 - Math.exp(-dt * 12));
  const R = dispR;
  if (R > 3) {
    ctx.fillStyle = 'rgba(3,40,90,.32)'; disc(CX + 8, CY + 22, R + 10);
    const seg = 18, rot = time * .05;
    for (let i = 0; i < seg; i++) {
      ctx.beginPath(); ctx.moveTo(CX, CY); ctx.arc(CX, CY, R, rot + (i / seg) * TAU, rot + ((i + 1) / seg) * TAU + .01); ctx.closePath();
      ctx.fillStyle = i % 2 ? '#ff5d5d' : '#fff4e0'; ctx.fill();
    }
    const inner = Math.max(0, R - Math.min(46, R * .3));
    ctx.fillStyle = '#ffe08a'; disc(CX, CY, inner);
    if (inner > 24) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(CX, CY, inner - 9, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(140,30,30,.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(CX, CY, R - 2, 0, TAU); ctx.stroke();
  }
  for (const a of F.p.filter(a => a[3]).sort((a, b) => a[2] - b[2])) drawPlayer(a, dt);
}

function drawCeia(dt, time) {
  ctx.fillStyle = '#2f9450'; ctx.fillRect(-800, -500, W + 1600, H + 1000);
  ctx.fillStyle = 'rgba(255,255,255,.045)';
  for (let i = -8; i < 24; i += 2) ctx.fillRect(i * 100, -500, 100, H + 1000);
  ctx.strokeStyle = 'rgba(255,240,200,.45)'; ctx.lineWidth = 8; ctx.setLineDash([26, 18]);
  ctx.beginPath(); ctx.roundRect(14, 14, W - 28, H - 28, 40); ctx.stroke(); ctx.setLineDash([]);

  // mesa
  tableFlash = Math.max(0, tableFlash - dt * 2.5);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; disc(CX + 6, CY + 14, 88);
  ctx.fillStyle = '#c0392b'; disc(CX, CY, 86);
  ctx.fillStyle = tableFlash > 0 ? `rgb(255,${Math.round(250 - tableFlash * 90)},${Math.round(240 - tableFlash * 110)})` : '#fffaf0'; disc(CX, CY, 76);
  for (let i = 0; i < F.hp; i++) { const a = (i / 12) * TAU - Math.PI / 2; emoji(FOODS[i % FOODS.length], CX + Math.cos(a) * 54, CY + Math.sin(a) * 54, 26); }
  emoji(F.hp > 0 ? '🍗' : '🦴', CX, CY + 2, 46);

  const list = [];
  for (const a of F.e) list.push({ y: a[3], e: a });
  for (const a of F.p) list.push({ y: a[2], p: a });
  list.sort((a, b) => a.y - b.y);
  for (const it of list) {
    if (it.p) { drawPlayer(it.p, dt); continue; }
    const a = it.e, [ch, r] = BUGS[a[1]], e = ease('e' + a[0], a[2], a[3], dt);
    const bob = Math.sin(time * 14 + a[0]) * (a[1] === 3 ? 3 : 2);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + r * .8, r * .8, r * .3, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(e.x, e.y + bob); if (a[5] > 0) ctx.scale(-1, 1); emoji(ch, 0, 0, r * 2); ctx.restore();
    if (a[4] < 1) {
      const w = r * 1.8;
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.roundRect(e.x - w / 2, e.y - r - 16, w, 9, 5); ctx.fill();
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.roundRect(e.x - w / 2, e.y - r - 16, w * Math.max(0, a[4]), 9, 5); ctx.fill();
    }
  }
}

function drawFx(dt) {
  parts = parts.filter(p => (p.life -= dt) > 0);
  for (const p of parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.c; disc(p.x, p.y, p.r); }
  ctx.globalAlpha = 1;
  texts = texts.filter(t => (t.life -= dt) > 0);
  for (const t of texts) { t.y -= 34 * dt; ctx.globalAlpha = Math.min(1, t.life / .4); label(t.txt, t.x, t.y, t.size, t.color); }
  ctx.globalAlpha = 1;
}

function draw(dt, time) {
  const dpr = Math.min(2, devicePixelRatio || 1), cw = Math.round(innerWidth * dpr), ch = Math.round(innerHeight * dpr);
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  const s = Math.min(cw / W, ch / H), ox = (cw - W * s) / 2, oy = (ch - H * s) / 2;
  shake *= Math.exp(-dt * 9);
  ctx.setTransform(s, 0, 0, s, ox + (Math.random() - .5) * shake * s, oy + (Math.random() - .5) * shake * s);
  if (S.game.key === 'boia') drawBoia(dt, time); else drawCeia(dt, time);
  sweep();
  drawFx(dt);
}

function tick() {
  const g = S.game;
  if (g.sub === 'countdown' && F.sub === 'countdown') {
    const n = Math.max(1, 3 - Math.floor(F.tm));
    if (n !== cdShown) { cdShown = n; banner(String(n), g.key === 'boia' ? `Rodada ${g.round} de ${g.rounds}` : 'Protejam a mesa!', 0); sfx.tick(); }
  } else cdShown = 0;
  if (g.key === 'ceia' && F.n !== lastKills) { lastKills = F.n; const el = $('#kills'); if (el) el.textContent = F.n; }
}

let lastT = performance.now();
function loop(t) {
  const dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
  if (S && S.phase === 'game' && F) { tick(); draw(dt, t / 1000); }
  requestAnimationFrame(loop);
}

