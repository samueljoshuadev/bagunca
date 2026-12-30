// ---------- Controle ----------
function renderPad() {
  const g = S.game, def = S.games.find(x => x.key === g.key), host = S.host === id;
  const nameOf = pid => { const p = S.players.find(x => x.id === pid); return p ? p.name : 'Alguém'; };
  $('#padAv').textContent = me.emoji; $('#padName').textContent = me.name;
  $('#actLbl').textContent = def.action;
  $('#quit').hidden = !host;
  const inRound = g.playing.includes(id);
  let msg = '', info = '';
  if (g.key === 'boia') {
    info = `${g.scores[id] || 0} pts${g.round ? ` · ${g.round}/${g.rounds}` : ''}`;
    if (g.sub === 'intro') msg = 'Olha pra TV 👀';
    else if (!inRound) msg = 'Você entra na próxima rodada';
    else if (g.sub === 'countdown') msg = 'Prepara…';
    else if (g.sub === 'roundEnd') msg = g.winner === id ? 'Você venceu a rodada! 🏆' : `${nameOf(g.winner)} venceu a rodada`;
    else if (g.out.includes(id)) msg = 'Caiu na água 💦 Volta na próxima';
  } else {
    info = g.wave ? `Onda ${g.wave}/${g.waves} · 🍗 ${g.hp}` : '';
    if (g.sub === 'intro') msg = 'Olha pra TV 👀';
    else if (g.sub === 'countdown') msg = 'Prepara…';
  }
  $('#padMsg').textContent = g.sub === 'final' ? '' : msg; $('#padInfo').textContent = info;

  const fin = $('#fin');
  if (g.sub !== 'final') { fin.classList.remove('on'); finSig = ''; return; }
  const sig = g.key + host + S.host;
  if (sig === finSig) return; finSig = sig;
  let title, sub;
  if (g.key === 'boia') {
    const pos = (g.ranking || []).indexOf(id);
    title = g.winners?.length>1 && g.winners.includes(id) ? '🏆 Vitória compartilhada!' : pos === 0 ? '🏆 Você é o Rei da Boia!' : pos > 0 ? `${pos + 1}º lugar` : 'Fim de jogo';
    sub = `${g.scores[id] || 0} pontos`;
  } else {
    const r = g.result || { kills: {} };
    title = r.win ? '🎉 Ceia salva!' : '🦴 Comeram a ceia';
    sub = `Você espantou ${r.kills[id] || 0} bichos`;
  }
  fin.innerHTML = `<h1>${title}</h1><p>${sub}</p>` + (host
    ? `<button class="btn" data-a="again">Jogar de novo</button><button class="btn ghost" data-a="back">Voltar ao painel</button>`
    : `<p>${esc(nameOf(S.host))} decide o que vem agora.</p>`);
  fin.classList.add('on');
  release();
}
$('#fin').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || !S || !S.game) return;
  if (b.dataset.a === 'again') send({ t: 'start', game: S.game.key }); else send({ t: 'back' });
});
$('#quit').addEventListener('click', () => {
  const b = $('#quit');
  if (Date.now() < quitArmed) { quitArmed = 0; b.textContent = 'sair'; send({ t: 'back' }); return; }
  quitArmed = Date.now() + 2500; b.textContent = 'encerrar?';
  setTimeout(() => { if (Date.now() >= quitArmed) b.textContent = 'sair'; }, 2600);
});

// Direcional flutuante: nasce onde o dedo encosta e acompanha se o dedo passar do limite.
const stick = $('#stick'), base = $('#base'), knob = $('#knob'), MAXR = 56;
let sid = null, ox = 0, oy = 0, sx = 0, sy = 0, lx = 0, ly = 0;
function place() { base.style.transform = `translate(${ox}px,${oy}px)`; }
function idle() { const r = stick.getBoundingClientRect(); ox = r.width / 2; oy = r.height / 2; place(); knob.style.transform = ''; }
function release() { sid = null; sx = sy = 0; base.classList.remove('on'); knob.style.transform = ''; idle(); flush(); }
function move(e) {
  if (e.pointerId !== sid) return;
  const r = stick.getBoundingClientRect();
  let dx = e.clientX - r.left - ox, dy = e.clientY - r.top - oy;
  const d = Math.hypot(dx, dy);
  if (d > MAXR) { const k = (d - MAXR) / d; ox += dx * k; oy += dy * k; place(); dx *= MAXR / d; dy *= MAXR / d; }
  knob.style.transform = `translate(${dx}px,${dy}px)`;
  sx = dx / MAXR; sy = dy / MAXR;
}
stick.addEventListener('pointerdown', e => {
  if (sid !== null) return;
  sid = e.pointerId;
  try { stick.setPointerCapture(sid); } catch {}
  const r = stick.getBoundingClientRect();
  ox = e.clientX - r.left; oy = e.clientY - r.top; place();
  base.classList.add('on');
  move(e);
});
stick.addEventListener('pointermove', move);
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(ev, e => { if (e.pointerId === sid) release(); });

function flush() {
  const dead = Math.hypot(sx, sy) < .12, x = dead ? 0 : +sx.toFixed(2), y = dead ? 0 : +sy.toFixed(2);
  if (x === lx && y === ly) return;
  lx = x; ly = y;
  send({ t: 'i', x, y });
}
setInterval(flush, 33);

// Botão de ação: o lado direito inteiro é o botão.
const act = $('#act');
let coolTimer = 0;
act.addEventListener('pointerdown', e => {
  e.preventDefault();
  act.classList.add('down');
  send({ t: 'd' });
  if (!act.classList.contains('cool')) {
    buzz(12);
    act.classList.add('cool');
    clearTimeout(coolTimer); coolTimer = setTimeout(() => act.classList.remove('cool'), DASH_CD);
  }
});
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) act.addEventListener(ev, () => act.classList.remove('down'));

addEventListener('resize', () => { if (view === 'pad' && sid === null) idle(); });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('gesturestart', e => e.preventDefault());
addEventListener('dblclick', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
