// Infiltrados: as cartas, a mesa da TV e o celular. Usa o baralho, a mesa e o relógio do Fachada.
(() => {
'use strict';

const { esc, glyph, define, FIG, clockHtml, clockSet, clockOf, timer, list, ln, INK, PAPER, GOLD, BLOOD } = Fachada.kit;
const card = Fachada.card;
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII'];
const CK = { work: 'in-work', watch: 'in-watch', sab: 'in-sab' }, IDK = { gang: 'in-gang', mole: 'in-mole' };
const gems = n => `${n} ${n === 1 ? 'diamante' : 'diamantes'}`;
const ico = d => `<svg class="fx-g" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  gem: '<path d="M6.5 4h11L22 10 12 21 2 10z"/><path d="M2 10h20M9 4l-2 6 5 11 5-11-2-6"/>',
  eye: '<path d="M2 12c3-5 6.5-7 10-7s7 2 10 7c-3 5-6.5 7-10 7s-7-2-10-7z"/><circle cx="12" cy="12" r="3"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
  mask: '<path d="M2 9c4-3 7-2 10 0 3-2 6-3 10 0 0 6-4 8-7 7-1.5-.5-2-2-3-2s-1.5 1.5-3 2c-3 1-7-1-7-7z"/><path d="M6.5 11.5h3M14.5 11.5h3"/>',
  star: '<path d="M12 2.5l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.7 6.2 20l1.4-6.4L2.7 9.2l6.5-.7z"/>',
};

// ---------- Desenhos das cartas de ação ----------
const figSafe = () => {
  let ticks = '';
  for (let i = 0; i < 12; i++) ticks += `<line x1="56" y1="${i % 3 ? 67 : 65.5}" x2="56" y2="70" stroke="${INK}" stroke-width="${i % 3 ? .9 : 1.5}" transform="rotate(${i * 30} 56 86)"/>`;
  return `
    <path d="M60 6l9.500 9.500L60 30l-9.500-14.500z" fill="${GOLD}" stroke="${INK}" stroke-width="1"/>
    <path d="M50.500 15.500h19M56 15.500l4 14.500 4-14.500" ${ln(.8)}/>
    <path d="M38 22h-8M82 22h8M42 10l-5-5M78 10l5-5" ${ln(1.3, GOLD)}/>
    <rect x="28" y="130" width="15" height="8" fill="${INK}"/><rect x="77" y="130" width="15" height="8" fill="${INK}"/>
    <rect x="20" y="42" width="80" height="90" rx="5" fill="${INK}"/>
    <rect x="26" y="48" width="68" height="78" rx="3" fill="none" stroke="${GOLD}" stroke-width="1.2"/>
    <rect x="14.500" y="56" width="7.500" height="15" rx="1.500" fill="${GOLD}" stroke="${INK}" stroke-width="1"/>
    <rect x="14.500" y="103" width="7.500" height="15" rx="1.500" fill="${GOLD}" stroke="${INK}" stroke-width="1"/>
    <circle cx="56" cy="86" r="22" fill="${PAPER}" stroke="${GOLD}" stroke-width="1.6"/>${ticks}
    <circle cx="56" cy="86" r="7.500" fill="${GOLD}" stroke="${INK}" stroke-width="1.2"/>
    <path d="M56 86L66.500 74" ${ln(2.4)}/>
    <path d="M85 72v28" ${ln(3.4, GOLD)}/><circle cx="85" cy="72" r="3.200" fill="${PAPER}" stroke="${INK}" stroke-width=".8"/><circle cx="85" cy="100" r="3.200" fill="${PAPER}" stroke="${INK}" stroke-width=".8"/>`;
};
const figEye = () => `
    <path d="M60 12v-8M31 24l-6-6M89 24l6-6M19 52h-9M101 52h9" ${ln(1.4, GOLD)}/>
    <path d="M43 76.700L34 132H86L77 76.700A30 30 0 1 0 43 76.700Z" fill="${INK}" stroke="${GOLD}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M37 52Q60 31 83 52Q60 73 37 52Z" fill="${PAPER}"/>
    <path d="M37 52Q60 31 83 52" ${ln(1.6, GOLD)}/>
    <circle cx="60" cy="52" r="10" fill="${GOLD}" stroke="${INK}" stroke-width="1.2"/><circle cx="60" cy="52" r="4.500" fill="${INK}"/><circle cx="63" cy="49" r="1.600" fill="${PAPER}"/>
    <path d="M52 100h16M49 112h22" ${ln(1.2, GOLD)} opacity=".55"/>`;
const figBell = () => `
    <path d="M17 50Q8 74 17 98M7 43Q-5 74 7 105M103 50Q112 74 103 98M113 43Q125 74 113 105" ${ln(1.6, GOLD)}/>
    <rect x="50" y="102" width="20" height="28" fill="${INK}"/><rect x="38" y="127" width="44" height="9" rx="2" fill="${INK}"/>
    <circle cx="60" cy="74" r="35" fill="${INK}" stroke="${GOLD}" stroke-width="1.2"/>
    <circle cx="60" cy="74" r="26" fill="${PAPER}" stroke="${GOLD}" stroke-width="1.6"/>
    <path d="M42 66a20 20 0 0 1 20-11" ${ln(2.2, '#ffffff')} opacity=".75"/>
    <circle cx="60" cy="74" r="8" fill="${BLOOD}" stroke="${INK}" stroke-width="1.2"/>
    <path d="M96 30L80 50" ${ln(3.4)}/><circle cx="98" cy="28" r="6.500" fill="${GOLD}" stroke="${INK}" stroke-width="1.2"/>
    <path d="M60 14v8M50 16.500l2 7M70 16.500l-2 7" ${ln(1.4, GOLD)}/>`;

let EX = { cards: [], clockMax: 12, jobHours: 1, alarmHours: 2 }, CARD = {}, ready = false;
function setup(S) {
  if (ready) return;
  const d = S.games.find(g => g.key === 'infiltrados');
  if (!d || !d.extra) return;
  EX = d.extra; CARD = Object.fromEntries(EX.cards.map(c => [c.key, c])); ready = true;
  define('in-work', { ...CARD.work, acc: '#1F4A3A', fig: figSafe, glyph: I.gem });
  define('in-watch', { ...CARD.watch, acc: '#24405A', fig: figEye, glyph: I.eye });
  define('in-sab', { ...CARD.sab, acc: '#7A1E22', fig: figBell, glyph: I.bell });
  define('in-gang', { name: 'Quadrilha', power: 'Leal', text: 'Encha o cofre antes da meia-noite e descubra quem está sabotando.', acc: '#3A2B52', fig: FIG.ladra, glyph: I.mask });
  define('in-mole', { name: 'Infiltrado', power: 'Polícia', text: 'Atrapalhe os golpes sem ser descoberto e segure a quadrilha até a meia-noite.', acc: '#7A1E22', fig: FIG.delegada, glyph: I.star });
}

function tile(S) {
  setup(S);
  return `<span class="fx-tile fx-root">${['in-watch', 'in-mole', 'in-sab'].map(r => card(r, { cls: 'fx-tiny' })).join('')}</span>`;
}

// O que aconteceu no golpe, em palavras (TV e celular usam o mesmo texto).
function verdict(g, nm) {
  const r = g.result, c = r.caught || [];
  const flag = c.map(x => `<b>${esc(nm(x.by))}</b> pegou <b>${esc(nm(x.who))}</b> sabotando`).join(' e ');
  if (r.alarm) return { cls: 'f', h: 'Alarme!', p: `Alguém da equipe sabotou. O saque se perdeu e o relógio correu ${EX.alarmHours} horas a mais.${c.length ? ` ${flag}, mas outro sabotador passou.` : ''}` };
  if (c.length) return { cls: 't', h: 'Flagrante!', p: `${flag}. ${c.length > 1 ? 'São infiltrados e estão' : 'É infiltrado e está'} fora dos golpes. ${r.haul ? `O golpe seguiu: +${gems(r.haul)} no cofre.` : 'O golpe não rendeu nada.'}` };
  if (!r.haul) return { cls: '', h: 'Ninguém trabalhou', p: 'Todo mundo ficou de vigia. Nada entrou no cofre.' };
  return { cls: 't', h: 'Golpe limpo', p: `+${gems(r.haul)} no cofre.${r.watch ? ` ${r.watch === 1 ? 'Um ficou' : r.watch + ' ficaram'} de vigia.` : ''}` };
}
const WHY = { goal: 'O cofre encheu antes da meia-noite.', caught: 'Todos os infiltrados foram pegos no flagra.', clock: 'Deu meia-noite e a polícia invadiu o esconderijo.', short: 'Não dá mais tempo de encher o cofre: a polícia fechou o cerco.' };

// =====================================================================
// TV
// =====================================================================
const tv = (() => {
  let root = null, order = '', seats = new Map(), skel = '', part = {}, overSig = '', clockPrev = null, vaultPrev = null, C = null, timers = [], flips = [];
  const U = n => `calc(var(--u)*${n})`;
  const q = k => root.querySelector(`[data-r="${k}"]`);
  const snd = {
    card: () => { C.noise(.09, .15, 2600); C.tone(180, .08, 'sine', .07); },
    pick: () => C.tone(659, .12, 'triangle', .06, 0, 784),
    turn: () => C.tone(523, .12, 'sine', .05),
    good: () => [659, 880, 1319].forEach((f, i) => C.tone(f, .24, 'triangle', .11, i * .09)),
    alarm: () => { for (let i = 0; i < 5; i++) { C.tone(880, .16, 'square', .07, i * .32); C.tone(660, .16, 'square', .07, i * .32 + .16); } },
    caught: () => { C.tone(196, .5, 'sawtooth', .1, 0, 98); [784, 988, 1175].forEach((f, i) => C.tone(f, .2, 'triangle', .1, .35 + i * .08)); },
    coin: () => C.tone(1568, .1, 'triangle', .07, 0, 2093),
    bell: () => { C.tone(392, 1.3, 'sine', .13); C.tone(784, 1, 'sine', .05); C.tone(1176, .7, 'sine', .025); },
    win: () => [392, 523, 659, 784, 1047].forEach((f, i) => C.tone(f, .3, 'triangle', .12, i * .13)),
    lose: () => { C.tone(196, .9, 'sawtooth', .1, 0, 110); C.tone(147, 1.1, 'sawtooth', .08, .25, 82); },
  };

  function mount(el) {
    root = el; el.dataset.game = 'infiltrados';
    order = ''; seats.clear(); skel = ''; part = {}; overSig = ''; clockPrev = null; vaultPrev = null;
    el.innerHTML = `<div class="fx-box in-box">
      <div class="fx-table"></div>
      <div class="fx-head"><div class="fx-logo">Infiltrados</div><div class="fx-sub" data-r="round"></div></div>
      <div class="in-vault"><b>Cofre</b><div class="in-gems" data-r="vault"></div><span data-r="vaultn"></span></div>
      ${clockHtml()}
      <div data-r="seats"></div>
      <div class="fx-stage" data-r="stage"></div>
      <div class="in-hist" data-r="hist"></div>
      <div class="fx-goal" data-r="goal"></div>
      <div class="fx-over" data-r="over"></div></div>`;
  }
  // troca o conteúdo de um pedaço da tela só quando ele muda
  function put(key, sig, html) {
    if (part[key] === sig) return false;
    part[key] = sig;
    const el = q(key);
    if (el && html !== undefined) el.innerHTML = html;
    return true;
  }

  function render(S, c) {
    C = c; setup(S);
    if (root !== c.root || c.root.dataset.game !== 'infiltrados' || !c.root.firstChild) mount(c.root);
    const g = S.game, P = id => S.players.find(p => p.id === id) || { name: 'Alguém', emoji: '', color: '#888' }, nm = id => P(id).name;
    const live = ['draft', 'job', 'reveal', 'result'].includes(g.sub);

    q('round').textContent = g.round ? `Golpe ${ROMAN[g.round]} · equipe de ${g.K} · ${g.moleCount} infiltrados` : `${g.moleCount} infiltrados na sala`;
    clockSet(root, g.clock, EX.clockMax);
    if (clockPrev !== null && g.clock > clockPrev && g.sub !== 'final') snd.bell();
    clockPrev = g.clock;

    // o cofre
    if (put('vault', g.vault + '/' + g.goal, Array.from({ length: g.goal }, (_, i) => `<i class="${i < g.vault ? 'on' : ''} ${vaultPrev !== null && i >= vaultPrev && i < g.vault ? 'new' : ''}" style="--i:${Math.max(0, i - (vaultPrev || 0))}">${glyph('gem', 'f')}</i>`).join(''))) {
      q('vaultn').textContent = `${g.vault} de ${g.goal}`;
      if (vaultPrev !== null && g.vault > vaultPrev) for (let i = 0; i < g.vault - vaultPrev; i++) timers.push(setTimeout(snd.coin, 250 + i * 140));
      vaultPrev = g.vault;
    }
    put('goal', 'g' + g.goal, `${glyph('gem', 'f')}<span>Meta: ${g.goal} diamantes antes da meia-noite</span>`);

    // lugares à mesa
    const key = g.order.join();
    if (key !== order) {
      order = key; seats.clear();
      const n = g.order.length;
      q('seats').innerHTML = g.order.map((id, i) => {
        const p = P(id), ang = -Math.PI / 2 + i * 2 * Math.PI / n;
        return `<div class="fx-seat in-seat" data-id="${esc(id)}" style="left:${U((50 + 40 * Math.cos(ang)).toFixed(2))};top:${U((30 + 20 * Math.sin(ang)).toFixed(2))}">
          <div class="fx-tag"></div><span class="fx-med" style="--c:${p.color}">${p.emoji}</span>
          <div class="fx-who"><b>${esc(p.name)}</b><span class="in-dots"></span></div></div>`;
      }).join('');
      for (const el of q('seats').children) seats.set(el.dataset.id, el);
    }
    for (const id of g.order) {
      const el = seats.get(id), p = P(id);
      if (!el) continue;
      const inCrew = live && g.crew.includes(id), out = g.out.includes(id);
      el.classList.toggle('off', !p.on);
      el.classList.toggle('turn', g.sub === 'draft' && g.picker === id);
      el.classList.toggle('is-crew', inCrew);
      el.classList.toggle('is-cold', g.benched === id && g.sub !== 'vote');
      el.classList.toggle('is-out', out);
      const tags = [];
      if (out) tags.push('<span class="b">Flagrante</span>');
      if (live && g.chefe === id) tags.push('<span>Chefe</span>');
      else if (inCrew) tags.push('<span>Equipe</span>');
      if (g.sub === 'job' && g.played.includes(id)) tags.push('<span class="d">Jogou</span>');
      if (g.benched === id && g.sub !== 'vote') tags.push('<span class="d">De fora</span>');
      if (g.sub === 'vote' && g.voted.includes(id)) tags.push('<span class="d">Votou</span>');
      if (g.sub === 'mark' && g.tally && g.tally[id]) tags.push(`<span class="b">${g.tally[id]} ${g.tally[id] === 1 ? 'voto' : 'votos'}</span>`);
      const th = tags.join(''), tg = el.querySelector('.fx-tag');
      if (tg.dataset.h !== th) { tg.dataset.h = th; tg.innerHTML = th; }
      const dh = g.history.map(h => `<i class="${!h.crew.includes(id) ? 'n' : h.caught.includes(id) ? 'x' : h.alarm ? 'a' : 'c'}"></i>`).join(''), ds = el.querySelector('.in-dots');
      if (ds.dataset.h !== dh) { ds.dataset.h = dh; ds.innerHTML = dh; }
    }

    put('hist', JSON.stringify(g.history.map(h => [h.haul, h.alarm, h.caught.length])), g.history.map(h =>
      `<div class="in-chip ${h.alarm ? 'a' : ''}"><b>${ROMAN[h.round]}</b>${h.caught.length ? ico(I.eye) : ''}${h.alarm ? ico(I.bell) : glyph('gem', 'f') + `<em>${h.haul}</em>`}</div>`).join(''));

    stage(S, g, P, nm);
    overlay(S, g, P, nm, clockOf(S));
  }

  function stage(S, g, P, nm) {
    const el = q('stage'), tm = () => timer(clockOf(S)), G = `Golpe ${ROMAN[g.round]}`;
    const table = g.sub === 'job' || g.sub === 'reveal' || g.sub === 'result';
    const sk = (table ? 'table' : g.sub) + g.round;
    if (sk !== skel) {
      skel = sk; flips.forEach(clearTimeout); flips = [];
      for (const k of ['slots', 'who', 'tm', 'cards', 'col', 'voted']) delete part[k];
      el.className = 'fx-stage' + (table ? ' wide' : ' c');
      if (g.sub === 'draft') el.innerHTML = `<div class="fx-col in-mid"><div class="fx-k">${G} · montando a equipe</div><div class="in-slots" data-r="slots"></div><div class="fx-p" data-r="who"></div><div data-r="tm"></div></div>`;
      else if (table) el.innerHTML = `<div class="in-cards" data-r="cards" style="--cw:${g.crew.length <= 3 ? 8.6 : g.crew.length === 4 ? 7.2 : 6}"></div><div class="fx-col" data-r="col"></div>`;
      else if (g.sub === 'vote') {
        el.innerHTML = `<div class="fx-col in-mid"><div class="fx-k">Acerto de contas</div><div class="fx-h sm">Quem fica de fora do próximo golpe?</div>
          <div class="fx-p">Conversem e votem no celular. Com <b>${g.need} votos</b> no mesmo nome, a pessoa não entra na próxima equipe.</div>${tm()}<div class="fx-pass" data-r="voted"></div></div>`;
        snd.turn();
      } else if (g.sub === 'mark') {
        el.innerHTML = `<div class="fx-col in-mid"><div class="fx-k">A sala decidiu</div><div class="fx-h sm">${g.benched ? `${esc(nm(g.benched))} fica de fora do próximo golpe` : 'Ninguém fica de fora'}</div>
          ${g.benched ? '' : '<div class="fx-p">Faltaram votos no mesmo nome.</div>'}</div>`;
        snd.card();
      } else el.innerHTML = '';
    }
    if (g.sub === 'draft') {
      const fresh = part.slots !== undefined;
      if (put('slots', g.crew.join(), Array.from({ length: g.K }, (_, i) => {
        const id = g.crew[i];
        if (!id) return `<div class="in-slot"><span class="in-q">?</span><b>&nbsp;</b></div>`;
        const p = P(id);
        return `<div class="in-slot ${fresh && i === g.crew.length - 1 ? 'new' : ''}">${id === g.chefe ? '<em>Chefe</em>' : ''}<span class="fx-med" style="--c:${p.color}">${p.emoji}</span><b>${esc(p.name)}</b></div>`;
      }).join(''))) fresh ? snd.pick() : snd.turn();
      if (put('who', g.picker, `<b>${esc(nm(g.picker))}</b> chama o próximo no celular.`)) put('tm', g.picker + g.crew.length, tm());
    } else if (table) {
      const names = `<b>${list(g.crew.map(nm).map(esc))}</b>`;
      if (g.sub === 'job') {
        if (put('cards', 'job' + g.crew.length, g.crew.map(() => card('in-work', { back: true, cls: 'ghost' })).join(''))) snd.turn();
        [...q('cards').children].forEach((cd, i) => { const on = i < g.played.length; if (cd.classList.contains('ghost') === on) { cd.classList.toggle('ghost', !on); if (on) snd.card(); } });
        put('col', 'job', `<div class="fx-k">${G} · hora H</div><div class="fx-h sm">A equipe está lá dentro</div><div class="fx-p">${names} jogam uma carta em segredo.</div>${tm()}`);
      } else {
        const res = g.sub === 'result', r = g.result, caught = res && r.caught ? r.caught.length : 0;
        if (put('cards', 'show' + g.cards.join(), g.cards.map(k => card(CK[k], { back: true, cls: 'fx-mini' })).join(''))) {
          const cds = [...q('cards').children];
          if (res) cds.forEach(cd => cd.classList.remove('is-back'));
          else cds.forEach((cd, i) => flips.push(setTimeout(() => { cd.classList.remove('is-back'); snd.card(); }, 900 + i * 850)));
        }
        if (res && put('col', 'res', (() => { const v = verdict(g, nm); return `<div class="fx-k">${G} · resultado</div><div class="fx-h ${v.cls}">${v.h}</div><div class="fx-p">${v.p}</div>`; })())) {
          flips.forEach(clearTimeout); flips = [];
          const cds = [...q('cards').children]; let left = caught;
          cds.forEach((cd, i) => {
            cd.classList.remove('is-back');
            if (g.cards[i] === 'sab' && left > 0) { left--; cd.classList.add('fx-lie'); cd.insertAdjacentHTML('beforeend', '<div class="fx-stamp t in">Flagrante</div>'); }
          });
          r.alarm ? snd.alarm() : caught ? snd.caught() : r.haul ? snd.good() : snd.turn();
        } else if (!res) put('col', 'rev', `<div class="fx-k">${G} · cartas na mesa</div><div class="fx-h sm">O que a equipe jogou</div><div class="fx-p">Cartas de ${names}. Ninguém sabe de quem é cada uma.</div>`);
      }
    } else if (g.sub === 'vote') put('voted', g.voted.length, `Já votaram: ${g.voted.length} de ${g.order.length}`);
  }

  function overlay(S, g, P, nm, tm) {
    const el = q('over');
    const sig = g.sub === 'intro' ? 'intro' : g.sub === 'final' ? 'final' + JSON.stringify([g.winners, S.host]) : '';
    if (sig === overSig) return;
    overSig = sig;
    timers.forEach(clearTimeout); timers = [];
    if (!sig) { el.classList.remove('on'); el.innerHTML = ''; return; }
    el.classList.add('on');
    if (g.sub === 'intro') {
      el.innerHTML = `<div class="fx-k">Traição · quadrilha contra a polícia</div><div class="fx-title">Infiltrados</div>
        <div class="fx-rules">
          <div class="fx-rule"><i>I</i><p>Vocês são uma quadrilha, mas <b>${g.moleCount} de vocês são policiais infiltrados</b>. Cada um vê no celular, em segredo, de que lado está.</p></div>
          <div class="fx-rule"><i>II</i><p>A cada golpe, o <b>Chefe</b> vai e chama um parceiro, que chama o próximo. Na hora H, cada um joga <b>uma carta em segredo</b>.</p></div>
          <div class="fx-rule"><i>III</i><p>A quadrilha vence com <b>${g.goal} diamantes</b> no cofre. Se der <b>meia-noite</b> antes, vence a polícia. Depois de cada golpe, a sala vota quem fica de fora.</p></div>
        </div>
        <div class="fx-gal">${['in-gang', 'in-work', 'in-watch', 'in-sab', 'in-mole'].map((r, i) => card(r, { back: true, cls: 'fx-enter', style: `animation-delay:${i * 70}ms` })).join('')}</div>${timer(tm)}`;
      [...el.querySelectorAll('.fx-gal .fx-card')].forEach((cd, i) => timers.push(setTimeout(() => { cd.classList.remove('is-back'); snd.card(); }, 1100 + i * 220)));
      return;
    }
    const W = g.winners || [], ids = g.order.slice().sort((x, y) => W.includes(y) - W.includes(x)), h = S.players.find(p => p.id === S.host), two = ids.length > 6;
    el.innerHTML = `<div class="fx-k">Infiltrados · fim de jogo</div><div class="fx-title sm">${g.team === 'gang' ? 'A quadrilha venceu' : 'A polícia venceu'}</div>
      <div class="fx-why">${WHY[g.reason] || ''} Cofre: ${g.vault} de ${g.goal}.</div>
      <div class="fx-rank" style="--cols:${two ? 2 : 1};--rw:${two ? 84 : 44}">${ids.map((id, i) => {
        const p = P(id), role = (g.roles && g.roles[id]) || 'gang';
        return `<div class="fx-row ${W.includes(id) ? 'win' : ''}" style="--i:${i}"><span class="fx-hand3">${card(IDK[role], { cls: 'fx-tiny', back: true })}</span><span class="fx-med" style="--c:${p.color}">${p.emoji}</span><b>${esc(p.name)}</b>
          ${g.out.includes(id) ? '<span class="in-side d">Flagrante</span>' : ''}<span class="in-side ${role}">${role === 'mole' ? 'Infiltrado' : 'Quadrilha'}</span></div>`;
      }).join('')}</div>
      <div class="fx-foot">${h ? esc(h.name) : 'O anfitrião'} decide no celular · neste teclado: Enter joga de novo, Esc volta ao painel</div>`;
    [...el.querySelectorAll('.fx-hand3 .fx-card')].forEach((cd, i) => timers.push(setTimeout(() => cd.classList.remove('is-back'), 900 + i * 90)));
    g.team === 'gang' ? snd.win() : snd.lose();
  }

  function reset() {
    timers.forEach(clearTimeout); flips.forEach(clearTimeout); timers = []; flips = [];
    if (root && root.dataset.game === 'infiltrados') root.innerHTML = '';
    order = ''; skel = ''; part = {}; overSig = '';
  }
  return { render, reset };
})();

// =====================================================================
// Celular
// =====================================================================
const pad = (() => {
  let el = null, sig = '', ui = { card: null }, peek = false, evKey = '', C = null, S0 = null, quitAt = 0;
  const k = t => `<div class="fp-k">${t}</div>`, h = (t, c = '') => `<div class="fp-h ${c}">${t}</div>`, p = t => `<div class="fp-p">${t}</div>`;

  function render(S, c) {
    C = c; S0 = S; setup(S);
    if (el !== c.root) { el = c.root; sig = ''; if (!el._in) { el._in = true; el.addEventListener('click', onClick); } }
    if (el.dataset.game !== 'infiltrados') { el.dataset.game = 'infiltrados'; sig = ''; peek = false; }
    const g = S.game, id = c.id, me = S.players.find(x => x.id === id), my = S.me || null, host = S.host === id;
    if (!me) return;
    const inGame = g.order.includes(id) && !!my;
    const P = pid => S.players.find(y => y.id === pid) || { name: 'Alguém', emoji: '', color: '#888' }, nm = pid => P(pid).name;
    const inCrew = g.crew.includes(id), out = g.out.includes(id);
    const myPick = inGame && g.sub === 'draft' && g.picker === id;
    const myPlay = inGame && g.sub === 'job' && inCrew && !my.play;
    const myVote = inGame && g.sub === 'vote' && my.vote === null;
    if (!myPlay) ui = { card: null };

    const ek = [g.sub, g.round, g.picker].join();
    if (ek !== evKey) {
      evKey = ek;
      if (g.sub === 'intro' || g.sub === 'draft') peek = false; // a identidade volta a ficar escondida a cada golpe
      if (myPick || myPlay) c.buzz([60, 50, 60]);
      else if (myVote) c.buzz(30);
      else if (g.sub === 'result' && g.result && (g.result.alarm || (g.result.caught || []).length)) c.buzz(180);
    }

    const s2 = JSON.stringify([g.sub, g.round, g.clock, g.vault, g.crew, g.picker, g.benched, g.out, g.result, my, ui, host, S.host, g.winners, me.name, me.emoji, Date.now() < quitAt]); // nada que mude enquanto os outros jogam: redesenhar no meio de um toque faz o toque se perder
    if (s2 === sig) return;
    sig = s2;

    const T = timer(clockOf(S)), G = `Golpe ${ROMAN[g.round]}`;
    const person = (x, attr, extra = '') => { const pl = P(x); return `<button class="fp-tg" ${attr}="${esc(x)}"><span class="fx-med" style="--c:${pl.color}">${pl.emoji}</span><b>${esc(pl.name)}</b>${extra}</button>`; };
    const secret = !inGame ? '' : my.role === 'mole'
      ? `<b>Você é infiltrado.</b> ${my.mates.length ? `${my.mates.length > 1 ? 'Seus parceiros' : 'Seu parceiro'}: <b>${esc(list(my.mates.map(nm)))}</b>.` : 'Está sozinho nessa.'} Sabote sem ser pego.`
      : `<b>Você é da quadrilha.</b> Há ${g.moleCount} infiltrados na sala. Encha o cofre e descubra quem são.`;

    function main() {
      if (!inGame) return k('Partida em andamento') + h('Você entra na próxima', 'sm') + p('Acompanhe pela TV. Quando esta partida acabar, a próxima já começa com você.');
      if (g.sub === 'final') {
        const won = (g.winners || []).includes(id), hp = S.players.find(x => x.id === S.host), moles = g.order.filter(x => g.roles && g.roles[x] === 'mole');
        return k('Fim de jogo') + h(won ? 'Seu lado venceu' : 'Seu lado perdeu') + p(`${WHY[g.reason] || ''} Os infiltrados eram <b>${esc(list(moles.map(nm)))}</b>.`) +
          (host ? `<button class="fp-btn" data-a="again">Jogar de novo</button><button class="fp-btn ghost" data-a="back">Voltar ao painel</button>` : p(`${hp ? esc(hp.name) : 'O anfitrião'} decide o que vem agora.`));
      }
      if (g.sub === 'intro') return k('Sua identidade') + h('Quem é você?') + p('Toque na carta para ver de que lado está. Não mostre para ninguém.') +
        `<button class="in-idbig" data-peek>${card(IDK[my.role], { back: !peek })}</button><div class="fp-p in-secret">${secret}</div>` + T;

      let out2 = '';
      if (out) out2 += `<div class="fp-jail">${glyph('jail')}<span>Você foi pego no flagra e está fora dos golpes. Ainda vota e ainda pode confundir a conversa.</span></div>`;
      else if (g.benched === id && g.sub !== 'vote' && g.sub !== 'mark') out2 += `<div class="fp-jail">${glyph('jail')}<span>A sala te deixou de fora deste golpe.</span></div>`;

      if (myPick) {
        const el2 = g.order.filter(x => !g.crew.includes(x) && x !== g.benched && !g.out.includes(x));
        out2 += k(g.chefe === id ? 'Você é o Chefe' : 'Você entrou na equipe') + h('Quem você chama para o golpe?', 'sm') + `<div class="fp-list">${el2.map(x => person(x, 'data-pick')).join('')}</div>` + T;
      } else if (g.sub === 'draft') {
        out2 += k(`${G} · montando a equipe`) + h(`${esc(nm(g.picker))} está chamando`, 'sm') + p(`Equipe até agora: ${esc(list(g.crew.map(nm)))}.${inCrew ? ' <b>Você está dentro.</b>' : ''}`);
      } else if (myPlay) {
        const mates = g.crew.filter(x => x !== id), sel = ui.card;
        out2 += k(`${G} · hora H`) + h('Qual carta você joga?', 'sm') +
          `<div class="fp-pick in-pick ${sel ? 'has' : ''}">${['work', 'watch', 'sab'].map(c2 => `<button data-ck="${c2}" class="${sel === c2 ? 'sel' : ''}">${card(CK[c2], { cls: 'fx-mini' })}</button>`).join('')}</div>`;
        if (!sel) out2 += p('Toque numa carta. Ninguém vê qual você escolheu.');
        else if (sel === 'work') out2 += p(CARD.work.text) + `<button class="fp-btn" data-go>Jogar Trabalhar</button>`;
        else if (sel === 'watch') out2 += p('Não rende diamante. Se a pessoa sabotou, é flagrante. Quem você vigia?') + `<div class="fp-list">${mates.map(x => person(x, 'data-wt', '<small>vigiar</small>')).join('')}</div>`;
        else if (my.role === 'mole') out2 += p('O saque se perde e o relógio corre. Se alguém estiver te vigiando, você é pego.') + `<button class="fp-btn blood" data-go>Sabotar</button>`;
        else out2 += p('Você é da quadrilha: <b>não pode sabotar</b>. Só os infiltrados jogam esta carta.');
        out2 += T;
      } else if (g.sub === 'job') {
        if (inCrew) out2 += k('Carta jogada') + h('Ninguém vê qual foi', 'sm') + p('Esperando o resto da equipe.') + T;
        else out2 += k(`${G} · hora H`) + h('A equipe está lá dentro', 'sm') + p(`${esc(list(g.crew.map(nm)))} jogam uma carta em segredo.`) + T;
      } else if (g.sub === 'reveal') out2 += k(G) + h('Olhe a TV') + p('As cartas estão sendo viradas.');
      else if (g.sub === 'result' && g.result) { const v = verdict(g, nm); out2 += k(G) + h(v.h, v.cls) + p(v.p); }
      else if (myVote) {
        out2 += k('Acerto de contas') + h('Quem fica de fora do próximo golpe?', 'sm') +
          `<div class="fp-list">${g.order.filter(x => x !== id && !g.out.includes(x)).map(x => person(x, 'data-vote')).join('')}</div><button class="fp-btn ghost" data-none>Ninguém</button>` + T;
      } else if (g.sub === 'vote') out2 += k('Voto registrado') + h(my.vote === 'none' ? 'Você não tirou ninguém' : `Você votou em ${esc(nm(my.vote))}`, 'sm') + p('Esperando o resto da sala.') + T;
      else if (g.sub === 'mark') out2 += k('A sala decidiu') + h(g.benched ? (g.benched === id ? 'Você fica de fora do próximo golpe' : `${esc(nm(g.benched))} fica de fora do próximo golpe`) : 'Ninguém fica de fora', 'sm');

      for (const nt of my.notes.slice(-3).reverse()) out2 += `<div class="fp-note">Golpe ${ROMAN[nt.round]}: você vigiou ${esc(nm(nt.target))} e viu <b>${CARD[nt.card].name}</b>.</div>`;
      return out2;
    }

    const foot = inGame && g.sub !== 'intro' && g.sub !== 'final' ? `<footer class="fp-hand in-id"><button class="in-idbtn" data-peek>${card(IDK[my.role], { cls: 'fx-tiny', back: !peek })}</button>
      <div class="in-idtx"><span>Sua identidade · só você vê</span><div class="in-cover">Toque na carta para espiar.</div><div class="in-secret">${secret}</div></div></footer>` : '';
    el.innerHTML = `<div class="fp ${peek ? 'peek' : ''}">
      <header class="fp-top"><span class="fx-med" style="--c:${me.color}">${me.emoji}</span><b>${esc(me.name)}</b>
        <span class="fp-stat">${glyph('gem', 'f')}${g.vault}/${g.goal}</span><span class="fp-stat clock">${glyph('clock')}${g.clock}/${EX.clockMax}</span>
        ${host && g.sub !== 'final' ? `<button class="fp-x" data-quit>${Date.now() < quitAt ? 'encerrar?' : 'sair'}</button>` : ''}</header>
      <main class="fp-main">${main()}</main>${foot}</div>`;
  }

  function onClick(e) {
    const t = e.target.closest('[data-peek],[data-pick],[data-ck],[data-wt],[data-go],[data-vote],[data-none],[data-a],[data-quit]');
    if (!t || t.disabled || !S0 || !S0.game || el.dataset.game !== 'infiltrados') return;
    const d = t.dataset, go = m => C.send({ t: 'g', ...m });
    if ('peek' in d) {
      // vira a carta no lugar, para a virada aparecer
      peek = !peek;
      el.querySelector('.fp').classList.toggle('peek', peek);
      el.querySelectorAll('[data-peek] .fx-card').forEach(cd => cd.classList.toggle('is-back', !peek));
      return;
    }
    if ('pick' in d) go({ a: 'pick', target: d.pick });
    else if ('ck' in d) ui = { card: ui.card === d.ck ? null : d.ck };
    else if ('wt' in d) go({ a: 'play', card: 'watch', target: d.wt });
    else if ('go' in d) go({ a: 'play', card: ui.card });
    else if ('vote' in d) go({ a: 'vote', target: d.vote });
    else if ('none' in d) go({ a: 'vote', target: null });
    else if ('a' in d) C.send(d.a === 'again' ? { t: 'start', game: 'infiltrados' } : { t: 'back' });
    else if ('quit' in d) {
      if (Date.now() < quitAt) { quitAt = 0; C.send({ t: 'back' }); }
      else { quitAt = Date.now() + 2500; setTimeout(() => { if (S0 && S0.game && S0.game.key === 'infiltrados') { sig = ''; render(S0, C); } }, 2600); }
    }
    sig = ''; render(S0, C);
  }

  return { render };
})();

window.Infiltrados = { tile, setup, tv, pad };
window.DOMGAMES = Object.assign(window.DOMGAMES || {}, { infiltrados: window.Infiltrados });
})();
