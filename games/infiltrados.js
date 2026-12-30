'use strict';
// Infiltrados: time secreto. A quadrilha precisa encher o cofre antes da meia-noite;
// os policiais infiltrados fingem que ajudam e seguram os golpes.
// Cada golpe: o Chefe vai e chama um parceiro, que chama o próximo, até fechar a equipe.
// Na hora H cada um joga uma carta em segredo. Quem vigia um sabotador pega ele no flagra:
// a sabotagem não vale e ele está fora dos golpes até o fim. Depois a sala vota quem fica de fora do próximo.

const CLOCK_MAX = 12; // meia-noite: a polícia chega
const RULES = {
  jobHours: 1, // horas que cada golpe gasta
  alarmHours: 2, // horas a mais quando o alarme toca
  // por tamanho da sala: [infiltrados, tamanho da equipe, diamantes para a quadrilha vencer]
  // (valores escolhidos simulando milhares de partidas, para os dois lados terem chance)
  table: { 5: [2, 3, 10], 6: [2, 3, 11], 7: [3, 3, 9], 8: [3, 4, 12], 9: [3, 4, 13], 10: [4, 4, 11], 11: [4, 5, 14], 12: [4, 5, 14] },
  sizes(n) { const t = this.table[Math.max(5, Math.min(12, n))]; return { moles: t[0], crew: t[1] }; },
  goal(K, n) { return this.table[Math.max(5, Math.min(12, n))][2]; },
};
const T = { intro: 30, pick: 25, job: 30, flip: 0.85, result: 7, vote: 50, mark: 5, auto: 2, quick: 0.9 };

const CARDS = [
  { key: 'work', name: 'Trabalhar', power: 'Mão na massa', text: 'Põe 1 diamante no saque deste golpe.', short: '+1 diamante no saque' },
  { key: 'watch', name: 'Vigiar', power: 'Olho vivo', text: 'Não rende nada, mas você vê a carta de um parceiro. Sabotador vigiado é pego no flagra.', short: 'Vê uma carta. Pega sabotador no flagra' },
  { key: 'sab', name: 'Sabotar', power: 'Alarme', text: 'Só infiltrados. O saque do golpe se perde e o relógio corre 2 horas a mais.', short: 'Só infiltrado: estoura o golpe' },
];

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const gems = n => `${n} ${n === 1 ? 'diamante' : 'diamantes'}`;

module.exports = {
  key: 'infiltrados',
  name: 'Infiltrados',
  icon: '🕵️',
  kind: 'Traição',
  tagline: 'Quadrilha contra a polícia',
  how: 'Uma quadrilha, um cofre e policiais disfarçados no meio. Monte a equipe de cada golpe e descubra quem está sabotando.',
  color: ['#1c2a26', '#0b0f12'],
  min: 5,
  intro: T.intro,
  dom: true,
  extra: { cards: CARDS, clockMax: CLOCK_MAX, jobHours: RULES.jobHours, alarmHours: RULES.alarmHours },
  RULES,

  create(api) {
    const order = shuffle(api.players().map(p => p.id)), n = order.length;
    const cfg = RULES.sizes(n), K = cfg.crew, goal = RULES.goal(K, n), JOB_H = RULES.jobHours, ALARM_H = RULES.alarmHours;
    const moles = shuffle(order.slice()).slice(0, cfg.moles);
    const need = Math.max(2, Math.ceil(n / 3)); // votos para deixar alguém de fora

    const g = {
      sub: 'intro', wait: T.intro, total: T.intro, next: null, round: 0, clock: 0, vault: 0, ci: -1,
      chefe: null, crew: [], picker: null, benched: null, out: [], plays: {}, cards: null, result: null,
      votes: {}, tally: null, history: [], notes: {}, log: [], winners: null, team: null, reason: null,
    };
    for (const id of order) g.notes[id] = [];

    const nm = id => { const p = api.player(id); return p ? p.name : 'Alguém'; };
    const on = id => { const p = api.player(id); return !!(p && p.ws); };
    const isMole = id => moles.includes(id);
    const say = text => { g.log.push(text); if (g.log.length > 30) g.log.shift(); };
    function after(sec, fn) { g.wait = sec; g.total = sec; g.next = fn; api.changed(); }

    function finish(team, reason) {
      g.team = team; g.reason = reason;
      g.winners = order.filter(id => isMole(id) === (team === 'mole'));
      g.sub = 'final'; g.next = null; g.wait = 0; g.picker = null;
      for (const id of g.winners) api.award(id);
      api.changed();
    }

    // ----- montar a equipe -----
    const free = id => id !== g.benched && !g.out.includes(id);
    const eligible = () => order.filter(id => !g.crew.includes(id) && free(id));
    function startRound() {
      g.round++; g.plays = {}; g.cards = null; g.result = null; g.votes = {}; g.tally = null;
      for (let k = 0; k < n; k++) { g.ci = (g.ci + 1) % n; if (free(order[g.ci])) break; }
      g.chefe = order[g.ci]; g.crew = [g.chefe]; g.picker = g.chefe; g.sub = 'draft';
      if (!eligible().length) return startJob();
      waitPick();
    }
    function waitPick() { after(on(g.picker) ? T.pick : T.auto, autoPick); }
    function autoPick() { const e = eligible(); pick(g.picker, e[Math.floor(Math.random() * e.length)]); }
    function pick(id, target) {
      if (g.sub !== 'draft' || id !== g.picker || !eligible().includes(target)) return;
      g.crew.push(target);
      if (g.crew.length < K && eligible().length) { g.picker = target; return waitPick(); }
      startJob();
    }
    function startJob() {
      g.picker = null; g.sub = 'job';
      after(g.crew.some(on) ? T.job : T.auto, resolveJob);
    }

    // ----- a hora H -----
    function play(id, m) {
      if (g.sub !== 'job' || !g.crew.includes(id) || g.plays[id]) return;
      if (m.card === 'watch') {
        if (!g.crew.includes(m.target) || m.target === id) return;
        g.plays[id] = { card: 'watch', target: m.target };
      } else if (m.card === 'work' || (m.card === 'sab' && isMole(id))) g.plays[id] = { card: m.card };
      else return;
      api.changed();
      if (g.crew.every(x => g.plays[x] || !on(x))) after(T.quick, resolveJob);
    }
    function resolveJob() {
      for (const id of g.crew) if (!g.plays[id]) g.plays[id] = { card: 'work' };
      // as cartas vão para a mesa sem dono: primeiro o trabalho, por último a sabotagem
      const rank = { work: 0, watch: 1, sab: 2 };
      g.cards = shuffle(g.crew.map(id => g.plays[id].card)).sort((a, b) => rank[a] - rank[b]);
      g.sub = 'reveal';
      after(1.8 + g.crew.length * T.flip, showResult);
    }
    function showResult() {
      const count = k => g.cards.filter(c => c === k).length;
      // flagrante: quem sabotou sendo vigiado é desmascarado e a sabotagem dele não vale
      const caught = [];
      for (const id of g.crew) {
        const p = g.plays[id];
        if (p.card !== 'watch') continue;
        const seen = g.plays[p.target].card;
        g.notes[id].push({ round: g.round, target: p.target, card: seen });
        if (seen === 'sab' && !caught.some(c => c.who === p.target)) caught.push({ who: p.target, by: id });
      }
      for (const c of caught) g.out.push(c.who);
      const work = count('work'), watch = count('watch'), sab = count('sab'), alarm = sab > caught.length, haul = alarm ? 0 : work;
      g.vault += haul; g.clock = Math.min(CLOCK_MAX, g.clock + JOB_H + (alarm ? ALARM_H : 0));
      g.result = { work, watch, sab, haul, alarm, caught };
      g.history.push({ round: g.round, chefe: g.chefe, crew: g.crew.slice(), work, watch, sab, haul, alarm, caught: caught.map(c => c.who) });
      for (const c of caught) say(`${nm(c.by)} pegou ${nm(c.who)} no flagra.`);
      say(alarm ? `Golpe ${g.round}: alarme. Alguém da equipe sabotou.` : `Golpe ${g.round}: ${gems(haul)} no cofre.`);
      g.sub = 'result';
      after(T.result, afterResult);
    }
    function afterResult() {
      if (g.vault >= goal) return finish('gang', 'goal');
      if (moles.every(id => g.out.includes(id))) return finish('gang', 'caught');
      if (g.clock >= CLOCK_MAX) return finish('mole', 'clock');
      // se nem com todos os golpes que ainda cabem dá para fechar a meta, acabou
      if (g.vault + Math.ceil((CLOCK_MAX - g.clock) / JOB_H) * K < goal) return finish('mole', 'short');
      g.benched = null; g.votes = {}; g.tally = null; g.sub = 'vote';
      after(order.some(on) ? T.vote : T.auto, closeVote);
    }

    // ----- quem fica de fora -----
    function vote(id, target) {
      if (g.sub !== 'vote' || !order.includes(id) || id in g.votes) return;
      if (target != null && (!order.includes(target) || target === id || g.out.includes(target))) return;
      g.votes[id] = target == null ? null : target;
      api.changed();
      if (order.every(x => x in g.votes || !on(x))) after(T.quick, closeVote);
    }
    function closeVote() {
      const tally = {};
      for (const t of Object.values(g.votes)) if (t) tally[t] = (tally[t] || 0) + 1;
      const top = Math.max(0, ...Object.values(tally)), lead = Object.keys(tally).filter(id => tally[id] === top);
      g.tally = tally;
      g.benched = top >= need && lead.length === 1 ? lead[0] : null;
      say(g.benched ? `${nm(g.benched)} fica de fora do próximo golpe.` : 'Ninguém ficou de fora.');
      g.sub = 'mark';
      after(T.mark, startRound);
    }

    function cmd(id, m) {
      if (m.a === 'pick') return pick(id, m.target);
      if (m.a === 'play') return play(id, m);
      if (m.a === 'vote') return vote(id, m.target);
    }
    function step(dt) {
      if (!g.next) return;
      g.wait -= dt;
      if (g.wait <= 0) { const f = g.next; g.next = null; f(); }
    }
    g.next = startRound;

    return {
      step, cmd,
      frame: () => null,
      view: () => ({
        sub: g.sub, round: g.round, clock: g.clock, vault: g.vault, goal, K, need, moleCount: moles.length,
        order, playing: order, chefe: g.chefe, crew: g.crew, picker: g.picker, benched: g.benched, out: g.out,
        played: g.sub === 'job' ? g.crew.filter(id => g.plays[id]) : [],
        cards: g.sub === 'reveal' || g.sub === 'result' ? g.cards : null,
        result: g.result,
        voted: g.sub === 'vote' ? order.filter(id => id in g.votes) : [],
        tally: g.sub === 'mark' ? g.tally : null,
        history: g.history,
        timer: { left: Math.max(0, +g.wait.toFixed(2)), total: g.total },
        log: g.log.slice(-4), winners: g.winners, team: g.team, reason: g.reason,
        roles: g.sub === 'final' ? Object.fromEntries(order.map(id => [id, isMole(id) ? 'mole' : 'gang'])) : null,
      }),
      priv: id => (order.includes(id) ? {
        role: isMole(id) ? 'mole' : 'gang',
        mates: isMole(id) ? moles.filter(x => x !== id) : [],
        play: g.sub === 'job' || g.sub === 'reveal' || g.sub === 'result' ? g.plays[id] || null : null,
        vote: id in g.votes ? g.votes[id] || 'none' : null,
        notes: g.sub === 'reveal' ? g.notes[id].filter(x => x.round < g.round) : g.notes[id],
      } : null),
    };
  },
};
