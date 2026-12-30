'use strict';
// Fachada: blefe de papéis, cada um por si.
// Cada jogador tem 3 cartas secretas. Na sua vez, diz ser qualquer personagem e usa o poder dele.
// Qualquer um pode duvidar. Mentira descoberta custa 2 diamantes e adianta o relógio da meia-noite.
// A vitória é conferida quando a volta fecha, para todo mundo jogar o mesmo número de vezes.

const GOAL = 10; // diamantes para vencer (conferido no fim da volta)
const CLOCK_MAX = 12; // meia-noite: a polícia chega
const FINE = 2; // quanto custa perder um "duvido"
const HAND = 3;
const START = 2;
const T = { intro: 24, turn: 40, doubt: 12, reveal: 5, respond: 14, effect: 3.8, quick: 2.2, show: 8, auto: 2 };

const ROLES = [
  { key: 'agiota', name: 'Agiota', power: 'Juros', text: 'Pegue 3 diamantes do banco.', short: '+3 do banco' },
  { key: 'ladra', name: 'Ladra', power: 'Furto', text: 'Roube 2 diamantes de um jogador.', short: 'Rouba 2 de alguém', target: true },
  { key: 'seguranca', name: 'Segurança', power: 'Blindagem', text: 'Ganhe 1 diamante. Até a sua próxima vez, ninguém pode te escolher como alvo.', short: '+1 e fica blindado' },
  { key: 'detetive', name: 'Detetive', power: 'Investigação', text: 'Veja em segredo a mão de um jogador e ganhe 1 diamante.', short: 'Vê uma mão, +1', target: true },
  { key: 'falsario', name: 'Falsário', power: 'Troca', text: 'Troque uma carta sua por uma carta às cegas de outro jogador e ganhe 1 diamante.', short: 'Troca uma carta, +1', target: true, card: true },
  { key: 'delegada', name: 'Delegada', power: 'Apreensão', text: 'Tire 3 diamantes de um jogador. Eles voltam para o banco.', short: 'Tira 3 de alguém', target: true },
  { key: 'chantagista', name: 'Chantagista', power: 'Chantagem', text: 'Escolha um jogador: ele te paga 2 diamantes ou mostra a mão para a sala.', short: 'Paga 2 ou abre a mão', target: true },
];
const ROLE = Object.fromEntries(ROLES.map(r => [r.key, r]));

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const gems = n => `${n} ${n === 1 ? 'diamante' : 'diamantes'}`;

module.exports = {
  key: 'fachada',
  name: 'Fachada',
  icon: '🎭',
  kind: 'Blefe',
  tagline: 'Cada um por si',
  how: 'Três cartas secretas, sete personagens do crime. Diga ser quem quiser, mas cuidado: qualquer um pode duvidar.',
  color: ['#1c2a26', '#0b0f12'],
  min: 2,
  intro: T.intro,
  dom: true, // desenhado em HTML (cartas), não na arena
  extra: { roles: ROLES, goal: GOAL, fine: FINE, clockMax: CLOCK_MAX },

  create(api) {
    const order = shuffle(api.players().map(p => p.id));
    const copies = Math.max(3, Math.ceil((order.length * HAND + 6) / ROLES.length));
    const deck = [];
    for (const r of ROLES) for (let i = 0; i < copies; i++) deck.push(r.key);
    shuffle(deck);

    const g = { sub: 'intro', wait: T.intro, total: T.intro, next: null, order, ti: -1, round: 1, clock: 0, deck, P: {}, act: null, log: [], winners: null, reason: null };
    for (const id of order) g.P[id] = { hand: deck.splice(0, HAND), gems: START, jailed: false, shield: false, peek: null, note: null };

    const nm = id => { const p = api.player(id); return p ? p.name : 'Alguém'; };
    const on = id => { const p = api.player(id); return !!(p && p.ws); };
    const say = text => { g.log.push(text); if (g.log.length > 30) g.log.shift(); };
    function after(sec, fn) { g.wait = sec; g.total = sec; g.next = fn; api.changed(); }

    // Transfere diamantes; quem não consegue pagar tudo vai preso.
    function pay(from, to, n) {
      const f = g.P[from], x = Math.min(n, f.gems);
      f.gems -= x; if (to) g.P[to].gems += x;
      if (x < n) f.jailed = true;
      return x;
    }

    // Frase da multa: quem não tem os 2 diamantes entrega o que tiver e vai preso.
    function fine(from, to, x) {
      if (x >= FINE) return `${nm(from)} paga ${gems(x)} a ${nm(to)}`;
      return x > 0 ? `${nm(from)} só tinha ${gems(x)}, entrega a ${nm(to)} e vai para a cadeia` : `${nm(from)} não tem como pagar e vai para a cadeia`;
    }

    function finish(reason) {
      const max = Math.max(...order.map(id => g.P[id].gems));
      g.winners = order.filter(id => g.P[id].gems === max);
      g.reason = reason; g.sub = 'final'; g.act = null; g.next = null; g.wait = 0;
      if (g.winners.length === 1) api.award(g.winners[0]);
      api.changed();
    }

    function nextTurn() {
      if (g.clock >= CLOCK_MAX) return finish('clock');
      g.act = null;
      for (let k = 0; k < order.length * 2; k++) {
        g.ti++;
        if (g.ti >= order.length) {
          if (order.some(x => g.P[x].gems >= GOAL)) return finish('goal'); // a volta fechou com alguém na meta
          g.ti = 0; g.round++; g.clock++;
          if (g.clock >= CLOCK_MAX) return finish('clock');
        }
        const id = order[g.ti], s = g.P[id];
        s.shield = false;
        if (s.jailed) { s.jailed = false; say(`${nm(id)} estava na cadeia e perdeu a vez.`); continue; }
        g.sub = 'turn';
        return after(on(id) ? T.turn : T.auto, () => declare(id, { kind: 'bico' }));
      }
      finish('clock');
    }

    function quick(by, text) {
      g.act = { by, kind: 'quick', stage: 'effect', text };
      say(text); g.sub = 'effect';
      after(T.quick, nextTurn);
    }

    function declare(id, m) {
      const s = g.P[id];
      s.note = null; s.peek = null;
      if (m.kind === 'bico') { s.gems += 1; return quick(id, `${nm(id)} fez um bico: +1 diamante.`); }
      if (m.kind === 'troca') {
        g.deck.push(...s.hand); shuffle(g.deck); s.hand = g.deck.splice(0, HAND);
        return quick(id, `${nm(id)} trocou a mão inteira.`);
      }
      const R = Object.hasOwn(ROLE,m.role) && ROLE[m.role];
      if (m.kind !== 'role' || !R) return;
      let target = null, card = null;
      if (R.target) {
        target = String(m.target || '');
        const ts = Object.hasOwn(g.P,target) && g.P[target];
        if (!ts || target === id || ts.shield) return;
      }
      if (R.card) { card = m.card | 0; if (card < 0 || card >= s.hand.length) return; }
      g.act = { by: id, kind: 'role', role: R.key, target, card, doubter: null, passed: [], truth: null, stage: 'doubt', text: null, reveal: null };
      g.sub = 'doubt';
      after(T.doubt, effect);
    }

    function doubt(id) {
      const a = g.act, s = g.P[a.by];
      a.doubter = id;
      const idx = s.hand.indexOf(a.role);
      a.truth = idx >= 0;
      if (a.truth) {
        const x = pay(id, a.by, FINE);
        a.text = `Era verdade. ${fine(id, a.by, x)}.`;
        // A carta mostrada volta ao baralho e o jogador compra outra.
        g.deck.push(s.hand[idx]); shuffle(g.deck); s.hand[idx] = g.deck.pop();
      } else {
        const x = pay(a.by, id, FINE);
        g.clock++;
        a.text = `Era mentira. ${fine(a.by, id, x)}. O relógio anda.`;
      }
      say(`${nm(id)} duvidou de ${nm(a.by)} (${ROLE[a.role].name}). ${a.text}`);
      a.stage = 'reveal'; g.sub = 'reveal';
      after(T.reveal, () => (a.truth ? effect() : nextTurn()));
    }

    function effect() {
      const a = g.act, s = g.P[a.by], t = a.target ? g.P[a.target] : null, A = nm(a.by), B = a.target ? nm(a.target) : '';
      switch (a.role) {
        case 'agiota': s.gems += 3; a.text = `${A} cobrou juros: +3 diamantes.`; break;
        case 'ladra': { const x = Math.min(2, t.gems); t.gems -= x; s.gems += x; a.text = `${A} roubou ${gems(x)} de ${B}.`; break; }
        case 'seguranca': s.gems += 1; s.shield = true; a.text = `${A} se blindou: +1 diamante e fica fora da mira.`; break;
        case 'detetive':
          s.gems += 1; s.peek = { of: a.target, hand: t.hand.slice() };
          t.note = `${A} investigou a sua mão.`;
          a.text = `${A} investigou ${B} e ganhou 1 diamante.`; break;
        case 'falsario': {
          const j = Math.floor(Math.random() * t.hand.length), mine = s.hand[a.card], theirs = t.hand[j];
          s.hand[a.card] = theirs; t.hand[j] = mine; s.gems += 1;
          s.note = `Você entregou ${ROLE[mine].name} e recebeu ${ROLE[theirs].name} de ${B}.`;
          t.note = `${A} levou a sua carta ${ROLE[theirs].name} e deixou ${ROLE[mine].name}.`;
          a.text = `${A} trocou uma carta com ${B} e ganhou 1 diamante.`; break;
        }
        case 'delegada': { const x = Math.min(3, t.gems); t.gems -= x; a.text = `${A} apreendeu ${gems(x)} de ${B}.`; break; }
        case 'chantagista':
          a.stage = 'respond'; g.sub = 'respond';
          return after(on(a.target) ? T.respond : T.auto, () => respond('pay'));
      }
      say(a.text); a.stage = 'effect'; g.sub = 'effect';
      after(T.effect, nextTurn);
    }

    function respond(choice) {
      const a = g.act, s = g.P[a.by], t = g.P[a.target], A = nm(a.by), B = nm(a.target);
      // Sem 2 diamantes não dá para pagar: é obrigado a mostrar a mão.
      if (choice === 'pay' && t.gems >= 2) { t.gems -= 2; s.gems += 2; a.text = `${B} cedeu à chantagem e pagou 2 diamantes a ${A}.`; }
      else { a.reveal = t.hand.slice(); a.text = `${B} não pagou e mostrou a mão para a sala.`; }
      say(a.text); a.stage = 'effect'; g.sub = 'effect';
      after(a.reveal ? T.show : T.effect, nextTurn);
    }

    function cmd(id, m) {
      if (!g.P[id]) return;
      const a = g.act;
      if (m.a === 'act' && g.sub === 'turn' && order[g.ti] === id) return declare(id, m);
      if (g.sub === 'doubt' && a && id !== a.by && !a.doubter) {
        if (m.a === 'doubt') return doubt(id);
        if (m.a === 'pass' && !a.passed.includes(id)) {
          a.passed.push(id);
          const waiting = order.filter(x => x !== a.by && on(x) && !a.passed.includes(x));
          if (!waiting.length) return effect(); // todo mundo deixou passar
          api.changed();
        }
        return;
      }
      if (m.a === 'respond' && g.sub === 'respond' && a && id === a.target) return respond(m.pay ? 'pay' : 'show');
    }

    function step(dt) {
      if (!g.next) return;
      g.wait -= dt;
      if (g.wait <= 0) { const f = g.next; g.next = null; f(); }
    }
    g.next = nextTurn;

    return {
      step, cmd,
      frame: () => null,
      view: () => {
        const a = g.act, live = g.sub !== 'intro' && g.sub !== 'final';
        return {
          sub: g.sub, round: g.round, clock: g.clock, order, playing: order,
          turn: live ? order[g.ti] : null,
          seats: Object.fromEntries(order.map(id => [id, { gems: g.P[id].gems, cards: g.P[id].hand.length, jailed: g.P[id].jailed, shield: g.P[id].shield }])),
          act: a && { by: a.by, kind: a.kind, role: a.role || null, target: a.target || null, doubter: a.doubter || null, passed: a.passed || [], truth: a.truth, stage: a.stage, text: a.text, reveal: a.reveal || null },
          timer: { left: Math.max(0, +g.wait.toFixed(2)), total: g.total },
          log: g.log.slice(-4), winners: g.winners, reason: g.reason,
          hands: g.sub === 'final' ? Object.fromEntries(order.map(id => [id, g.P[id].hand])) : null,
        };
      },
      priv: id => { const s = g.P[id]; return s ? { hand: s.hand, peek: s.peek, note: s.note } : null; },
    };
  },
};
