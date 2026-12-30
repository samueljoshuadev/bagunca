// Fachada: as cartas (desenhadas em SVG), a mesa da TV e a mão no celular.
(() => {
'use strict';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const INK = '#0E0D0B', PAPER = '#EFE6D2', GOLD = '#C9A961', BLOOD = '#A3242A', COAT = '#24211b';
const ACC = { agiota: '#1F4A3A', ladra: '#3A2B52', seguranca: '#24405A', detetive: '#6B4A22', falsario: '#1F4D52', delegada: '#7A1E22', chantagista: '#4A2338' };
const O = { agiota: 'o', ladra: 'a', seguranca: 'o', detetive: 'o', falsario: 'o', delegada: 'a', chantagista: 'o' };
const ASK = { ladra: 'Roubar de quem?', detetive: 'Investigar quem?', falsario: 'Trocar carta com quem?', delegada: 'Apreender de quem?', chantagista: 'Chantagear quem?' };

let ROLES = [], ROLE = {}, EX = { goal: 10, fine: 2, clockMax: 12 };
const XROLE = {}; // cartas de outros jogos do mesmo baralho (ver define)
function setup(S) {
  if (ROLES.length) return;
  const d = S.games.find(g => g.key === 'fachada');
  if (!d || !d.extra) return;
  ROLES = d.extra.roles; ROLE = Object.fromEntries(ROLES.map(r => [r.key, r])); EX = d.extra;
}

// ---------- Ícones de traço ----------
const GL = {
  gem: '<path d="M6.5 4h11L22 10 12 21 2 10z"/><path d="M2 10h20M9 4l-2 6 5 11 5-11-2-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  jail: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M9 3v18M15 3v18"/>',
  agiota: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><path d="M12 9.5v5"/>',
  ladra: '<path d="M2 9c4-3 7-2 10 0 3-2 6-3 10 0 0 6-4 8-7 7-1.5-.5-2-2-3-2s-1.5 1.5-3 2c-3 1-7-1-7-7z"/><path d="M6.5 11.5h3M14.5 11.500h3"/>',
  seguranca: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M12 7v10"/>',
  detetive: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  falsario: '<path d="M4 8h15l-3.5-3.5M20 16H5l3.5 3.5"/>',
  delegada: '<path d="M12 2.5l2.8 6 6.5.7-4.9 4.400 1.4 6.4L12 16.700 6.200 20l1.400-6.400L2.700 9.200l6.500-.700z"/>',
  chantagista: '<rect x="2.5" y="5" width="19" height="14" rx="1.5"/><path d="M3 6l9 7 9-7"/>',
};
function glyph(k, cls = '') {
  if (cls === 'f') return `<svg class="fx-g f" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4h11L22 10 12 21 2 10z" fill="currentColor"/><path d="M2 10h20M9 4l-2 6 5 11 5-11-2-6" fill="none" stroke="rgba(14,13,11,.5)" stroke-width="1"/></svg>`;
  return `<svg class="fx-g" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GL[k] || ''}</svg>`;
}

// ---------- Ilustrações das cartas ----------
const RAYS = (() => {
  let d = '';
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2, b = a + Math.PI / 36;
    d += `M60 72L${(60 + 150 * Math.cos(a)).toFixed(1)} ${(72 + 150 * Math.sin(a)).toFixed(1)}L${(60 + 150 * Math.cos(b)).toFixed(1)} ${(72 + 150 * Math.sin(b)).toFixed(1)}Z`;
  }
  return d;
})();
const ln = (w = 1.6, c = INK) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
function star(cx, cy, r, fill) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r;
    d += `${i ? 'L' : 'M'}${(cx + q * Math.cos(a)).toFixed(1)} ${(cy + q * Math.sin(a)).toFixed(1)}`;
  }
  return `<path d="${d}Z" fill="${fill}"/>`;
}
const note = (x, y, rot) => `<g transform="rotate(${rot} ${x + 20} ${y + 12})"><rect x="${x}" y="${y}" width="40" height="23" rx="2" fill="${PAPER}" stroke="${GOLD}" stroke-width="1.2"/><circle cx="${x + 10}" cy="${y + 11.5}" r="4.5" fill="none" stroke="${GOLD}" stroke-width="1.2"/><path d="M${x + 19} ${y + 8}h15M${x + 19} ${y + 12}h11M${x + 19} ${y + 16}h13" ${ln(1.2)}/></g>`;

const FIG = {
  agiota: () => `
    <rect x="53" y="84" width="14" height="22" fill="${PAPER}"/>
    <path d="M6 150C8 120 28 106 46 101L74 101C92 106 112 120 114 150Z" fill="${INK}"/>
    <path d="M46 101L60 128L74 101Z" fill="${PAPER}"/>
    <path d="M46 101L60 128L50 134L38 105Z" fill="${COAT}"/><path d="M74 101L60 128L70 134L82 105Z" fill="${COAT}"/>
    <path d="M60 107l-9-5v10zM60 107l9-5v10z" fill="${GOLD}"/><circle cx="60" cy="107" r="2.2" fill="${GOLD}"/>
    <ellipse cx="60" cy="69" rx="17.500" ry="20" fill="${PAPER}"/>
    <rect x="34" y="47" width="52" height="5.5" rx="2.7" fill="${INK}"/>
    <path d="M42.500 48L40 17Q60 12 80 17L77.500 48Z" fill="${INK}"/>
    <path d="M41.300 38h37.400l-.6 8H41.900z" fill="${GOLD}"/>
    <path d="M46 62l9-1.500" ${ln(1.6)}/><path d="M47 67q4-3 8 0" ${ln(1.8)}/>
    <path d="M60 66v8h-3" ${ln(1.300)} opacity=".55"/>
    <circle cx="69" cy="66.500" r="6.5" fill="${PAPER}" stroke="${GOLD}" stroke-width="1.8"/><circle cx="69" cy="66.500" r="1.600" fill="${INK}"/>
    <path d="M75.500 68C82 80 81 92 77 102" ${ln(1, GOLD)}/>
    <path d="M60 80c-3-4-10-3-15 2 5 1 11 1 15-1 4 2 10 2 15 1-5-5-12-6-15-2z" fill="${INK}"/>
    ${[0, 1, 2, 3].map(i => `<ellipse cx="21" cy="${144 - i * 5}" rx="12" ry="4.2" fill="${GOLD}" stroke="${INK}" stroke-width="1"/>`).join('')}
    ${[0, 1].map(i => `<ellipse cx="100" cy="${145 - i * 5}" rx="11" ry="4" fill="${GOLD}" stroke="${INK}" stroke-width="1"/>`).join('')}`,

  ladra: () => `
    <rect x="54" y="82" width="12" height="24" fill="${PAPER}"/>
    <path d="M48 104L60 120L72 104L72 100L48 100Z" fill="${PAPER}"/>
    <path d="M16 150C20 124 36 110 49 104L60 119L71 104C84 110 100 124 104 150Z" fill="${INK}"/>
    <ellipse cx="60" cy="66" rx="15" ry="19" fill="${PAPER}"/>
    <path d="M43 60C39 74 42 84 48 88L47 64Z" fill="${INK}"/><path d="M77 60C81 74 78 84 72 88L73 64Z" fill="${INK}"/>
    <path d="M41 62C37 38 50 31 60 31C72 31 83 38 79 62C70 54 50 54 41 62Z" fill="${INK}"/>
    <path d="M40.800 56.500C50 49 70 49 79.200 56.500L79 62C70 54 50 54 41 62Z" fill="${GOLD}"/>
    <path d="M44.500 63C50 59.500 56 61 60 64C64 61 70 59.500 75.500 63C76 71 70 74 64.500 71C62.500 69.500 61 68.500 60 68.500C59 68.500 57.500 69.500 55.500 71C50 74 44 71 44.500 63Z" fill="${INK}"/>
    <ellipse cx="52" cy="66" rx="3.300" ry="1.700" fill="${PAPER}"/><ellipse cx="68" cy="66" rx="3.300" ry="1.700" fill="${PAPER}"/>
    <path d="M56 78.500q4-2.800 8 0q-4 3.600-8 0z" fill="${BLOOD}"/>
    ${Array.from({ length: 9 }, (_, i) => { const t = i / 8; return `<circle cx="${(50 + 20 * t).toFixed(1)}" cy="${(99 + 44 * t * (1 - t)).toFixed(1)}" r="1.700" fill="${PAPER}" stroke="${INK}" stroke-width=".5"/>`; }).join('')}
    <path d="M60 111.500l4.500 5-4.500 7-4.500-7z" fill="${GOLD}" stroke="${INK}" stroke-width=".8"/>
    <path d="M97 36v10M92 41h10M93.500 37.500l7 7M100.500 37.500l-7 7" ${ln(1, GOLD)}/>
    <path d="M22 52v7M18.500 55.500h7" ${ln(1, GOLD)}/>`,

  seguranca: () => `
    <rect x="47" y="80" width="26" height="24" fill="${PAPER}"/>
    <path d="M-2 150C0 116 22 101 44 97L76 97C98 101 120 116 122 150Z" fill="${INK}"/>
    <path d="M46 97L60 117L74 97Z" fill="${PAPER}"/>
    <path d="M44 97L60 117L51 126L32 102Z" fill="${COAT}"/><path d="M76 97L60 117L69 126L88 102Z" fill="${COAT}"/>
    <path d="M57.500 103h5l2 24-4.500 6-4.500-6z" fill="${INK}"/>
    <rect x="38.500" y="61" width="6" height="11" rx="3" fill="${PAPER}"/><rect x="75.500" y="61" width="6" height="11" rx="3" fill="${PAPER}"/>
    <rect x="42" y="42" width="36" height="47" rx="14" fill="${PAPER}"/>
    <path d="M42 58C41 42 50 38 60 38C70 38 79 42 78 58C74 50 46 50 42 58Z" fill="${INK}"/>
    <path d="M42 61H78V64C78 71 73 73.500 69 73.500C64.500 73.500 62.500 69 61.500 65.500H58.500C57.500 69 55.500 73.500 51 73.500C47 73.500 42 71 42 64Z" fill="${INK}"/>
    <path d="M46 64.500h5M65 64.500h5" ${ln(1.200, GOLD)}/>
    <path d="M54 81.500h12" ${ln(1.800)}/>
    <path d="M81 70c3 3-2 6 1 9s-2 6 1 9-2 6 1 9" ${ln(1.300, GOLD)}/>
    <path d="M85 117l8-3 8 3v8c0 6-4 9-8 11-4-2-8-5-8-11z" fill="${GOLD}" stroke="${INK}" stroke-width="1"/>
    <path d="M93 118v13" ${ln(1)}/>`,

  detetive: () => `
    <rect x="53" y="84" width="14" height="22" fill="${PAPER}"/>
    <path d="M8 150C10 120 28 108 44 102L76 102C92 108 110 120 112 150Z" fill="${INK}"/>
    <ellipse cx="60" cy="68" rx="15" ry="19" fill="${PAPER}"/>
    <path d="M34 112L45 75L60 114Z" fill="#B79A68"/><path d="M86 112L75 75L60 114Z" fill="#A08350"/>
    <path d="M60 114v36" ${ln(1, COAT)}/>
    <circle cx="52" cy="132" r="1.800" fill="${GOLD}"/><circle cx="68" cy="132" r="1.800" fill="${GOLD}"/>
    <path d="M45.500 58H74.500V66C68 69.500 52 69.500 45.500 66Z" fill="${INK}" opacity=".85"/>
    <rect x="50" y="62" width="6" height="1.600" rx=".8" fill="${PAPER}"/><rect x="64" y="62" width="6" height="1.600" rx=".8" fill="${PAPER}"/>
    <ellipse cx="60" cy="56" rx="31" ry="6" fill="${INK}"/>
    <path d="M42 55C41 36 47 29 54 31.500C58 33 62 33 66 31.500C73 29 79 36 78 55Z" fill="${INK}"/>
    <path d="M42 47.500C52 50.500 68 50.500 78 47.500V54C68 57 52 57 42 54Z" fill="${GOLD}"/>
    <path d="M56 80.500h8" ${ln(1.500)}/>
    <circle cx="92" cy="121" r="13" fill="${PAPER}" fill-opacity=".2" stroke="${GOLD}" stroke-width="3.500"/>
    <path d="M101.500 131L114 146" ${ln(5.500, GOLD)}/>
    <path d="M85.500 125c0-9 13-9 13 0M88.500 127c0-5.500 7-5.500 7 0M91.200 128.500c0-2.200 1.600-2.200 1.600 0" ${ln(1.200, PAPER)}/>`,

  falsario: () => `
    <rect x="53" y="84" width="14" height="22" fill="${PAPER}"/>
    <path d="M10 150C12 122 30 108 46 102L74 102C90 108 108 122 110 150Z" fill="${INK}"/>
    <path d="M60 108c-6-6-14-5-17 2 5 4 12 3 17-1 5 4 12 5 17 1-3-7-11-8-17-2z" fill="${GOLD}"/>
    <ellipse cx="60" cy="68" rx="15" ry="19" fill="${PAPER}"/>
    <path d="M37 55C38 34 58 27 76 33C89 37.500 88 51 80 53.500C68 47 50 48 40 56.500Z" fill="${INK}"/>
    <path d="M62.500 29l1.500-6" ${ln(2.200)}/>
    <circle cx="52" cy="67" r="6.5" fill="none" stroke="${GOLD}" stroke-width="1.600"/><circle cx="68" cy="67" r="6.5" fill="none" stroke="${GOLD}" stroke-width="1.600"/>
    <path d="M58.500 67h3" ${ln(1.600, GOLD)}/>
    <circle cx="52" cy="67" r="1.500" fill="${INK}"/><circle cx="68" cy="67" r="1.500" fill="${INK}"/>
    <path d="M53 78.500q3.500-3 7 0q3.500-3 7 0" ${ln(1.600)}/>
    <path d="M57.500 83.500h5l-2.500 5z" fill="${INK}"/>
    ${note(6, 114, -14)}${note(14, 124, 5)}
    <path d="M84 108L105 140" ${ln(3.500, PAPER)}/><path d="M103 137l6 9-8-5z" fill="${GOLD}"/>`,

  delegada: () => `
    <rect x="54" y="84" width="12" height="22" fill="${PAPER}"/>
    <path d="M10 150C12 122 30 109 46 103L74 103C90 109 108 122 110 150Z" fill="${INK}"/>
    <path d="M46 103L60 116L51 123L41 106Z" fill="${PAPER}"/><path d="M74 103L60 116L69 123L79 106Z" fill="${PAPER}"/>
    <path d="M57.500 114h5l1.500 21-4 5-4-5z" fill="${GOLD}"/>
    <path d="M17 119L40 107L43 113L21 125Z" fill="${GOLD}"/><path d="M103 119L80 107L77 113L99 125Z" fill="${GOLD}"/>
    <ellipse cx="60" cy="68" rx="14.500" ry="18.500" fill="${PAPER}"/>
    <path d="M44 72C41 52 50 48 60 48C70 48 79 52 76 72C74 60 68 56 60 56C52 56 46 60 44 72Z" fill="${INK}"/>
    <path d="M35 48C37 26 83 26 85 48L80 53H40Z" fill="${INK}"/>
    <rect x="40" y="48" width="40" height="6" fill="${GOLD}"/>
    <path d="M40 54H80C78 61.500 42 61.500 40 54Z" fill="${INK}"/>
    <path d="M47 56.800q13 3 26 0" ${ln(.9, PAPER)} opacity=".4"/>
    ${star(60, 38.500, 6.500, GOLD)}
    <path d="M49 68.500q3-2.400 6 0M65 68.500q3-2.400 6 0" ${ln(1.700)}/>
    <path d="M56.500 79.500q3.500-2.400 7 0q-3.500 3-7 0z" fill="${INK}"/>
    <circle cx="85" cy="130" r="8.500" fill="${GOLD}" stroke="${INK}" stroke-width="1"/>${star(85, 130, 5.500, INK)}`,

  chantagista: () => `
    <rect x="53" y="84" width="14" height="22" fill="${PAPER}"/>
    <path d="M8 150C10 122 28 108 46 102L74 102C92 108 110 122 112 150Z" fill="${INK}"/>
    <path d="M40 103C48 112 72 112 80 103L85 116C72 126 48 126 35 116Z" fill="${GOLD}"/>
    <path d="M52 119l-4 31h12z" fill="${GOLD}" opacity=".85"/>
    <ellipse cx="60" cy="68" rx="15" ry="19" fill="${PAPER}"/>
    <path d="M45 60L62 57L62 66.500C56 68.500 49 68.500 45.500 66Z" fill="${INK}" opacity=".85"/>
    <ellipse cx="60" cy="55" rx="34" ry="6.500" fill="${INK}" transform="rotate(-9 60 55)"/>
    <path d="M43 57C39 38 48 28 58 27.500C70 27 79 34 78.500 51Z" fill="${INK}"/>
    <path d="M42.300 51.500L78.500 45.500L78.500 51L43 57Z" fill="${BLOOD}"/>
    <path d="M64 61.500l8-2" ${ln(1.500)}/><path d="M65 65.500q3-2.500 6.500-.5" ${ln(1.700)}/>
    <path d="M53 79q6 4.500 13-2" ${ln(1.700)}/>
    <path d="M66 78L92 70.500" ${ln(1.800)}/><path d="M90 71.100L96 69.400" ${ln(2.600, PAPER)}/><circle cx="97.200" cy="69" r="1.400" fill="#E0662B"/>
    <path d="M99 65c6-6-6-11 0-17s-5-10 1-16" ${ln(1.600, PAPER)} opacity=".5"/>
    <g transform="rotate(-9 34 128)"><rect x="10" y="114" width="46" height="29" rx="2" fill="${PAPER}" stroke="${INK}" stroke-width="1"/><path d="M10.500 115L33 132L55.500 115" ${ln(1)}/><circle cx="33" cy="133" r="5.500" fill="${BLOOD}"/><path d="M33 130.500v5M30.500 133h5" ${ln(1, PAPER)}/></g>`,
};
const artCache = {};
function art(role) {
  if (!artCache[role]) artCache[role] = `<svg viewBox="0 0 120 150" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><rect width="120" height="150" fill="${ACC[role]}"/><path d="${RAYS}" fill="${GOLD}" opacity=".15"/><ellipse cx="60" cy="152" rx="76" ry="26" fill="${INK}" opacity=".3"/>${FIG[role]()}</svg>`;
  return artCache[role];
}

// Uma carta. o: { cls, w, back, attr, style, extra }
function card(role, o = {}) {
  const R = ROLE[role] || XROLE[role] || { name: role, power: '', text: '' };
  const front = FIG[role] ? `<div class="fx-face fx-front" style="--acc:${ACC[role]}"><div class="fx-frame"></div>
      <div class="fx-idx"><b>${R.name[0]}</b>${glyph(role)}</div><div class="fx-win">${art(role)}</div>
      <div class="fx-nm">${R.name}</div><div class="fx-pw"><i></i><span>${R.power}</span><i></i></div><div class="fx-tx">${R.text}</div></div>` : '';
  return `<div class="fx-card ${o.back ? 'is-back' : ''} ${o.cls || ''}" style="${o.w ? `--w:${o.w};` : ''}${o.style || ''}" ${o.attr || ''}><div class="fx-spin">${front}<div class="fx-face fx-back"><div class="fx-lat"></div><div class="fx-seal">${glyph('ladra')}</div></div></div>${o.extra || ''}</div>`;
}

// Outro jogo acrescenta cartas ao baralho: nome, poder, texto, cor de fundo, desenho e ícone.
function define(key, o) { XROLE[key] = { key, name: o.name, power: o.power, text: o.text }; ACC[key] = o.acc; FIG[key] = o.fig; if (o.glyph) GL[key] = o.glyph; delete artCache[key]; }

// O relógio da meia-noite, igual em todos os jogos de cartas.
function clockHtml() {
  let ticks = '';
  for (let i = 0; i < 12; i++) ticks += `<line x1="50" y1="${i ? 6.5 : 5}" x2="50" y2="9.5" stroke="${GOLD}" stroke-width="${i ? .8 : 1.5}" transform="rotate(${i * 30} 50 50)"/>`;
  return `<div class="fx-clock"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#091a15" stroke="${GOLD}" stroke-width="1.2"/><circle cx="50" cy="50" r="39" fill="none" stroke="${GOLD}" stroke-width=".4" opacity=".6"/>${ticks}
        <circle class="fx-arc" cx="50" cy="50" r="33.5" fill="none" stroke="${BLOOD}" stroke-width="5.5" stroke-dasharray="0 211" transform="rotate(-90 50 50)"/>
        <text x="50" y="28" text-anchor="middle" font-family="Bodoni 72,Didot,Georgia,serif" font-size="8" fill="${GOLD}">XII</text>
        <line class="fx-hand" x1="50" y1="50" x2="50" y2="20" stroke="${PAPER}" stroke-width="2.2" stroke-linecap="round"/><circle cx="50" cy="50" r="3" fill="${GOLD}"/></svg>
        <b>Meia-noite</b><span data-r="left"></span></div>`;
}
function clockSet(root, clock, max) {
  const left = Math.max(0, max - clock);
  root.querySelector('[data-r="left"]').textContent = left === 0 ? 'A polícia chegou' : left === 1 ? 'Falta 1 hora' : `Faltam ${left} horas`;
  root.querySelector('.fx-hand').style.transform = `rotate(${clock * 30}deg)`;
  root.querySelector('.fx-arc').setAttribute('stroke-dasharray', `${(Math.min(1, clock / max) * 210.5).toFixed(1)} 211`);
  root.querySelector('.fx-clock').classList.toggle('late', left <= 3);
}

// O estado traz quanto tempo sobrava quando saiu do servidor; desconta o que já passou desde que chegou.
const clockOf = S => { if (!S._at) S._at = performance.now(); const t = S.game.timer; return t ? { total: t.total, left: t.left - (performance.now() - S._at) / 1000 } : null; };
const timer = t => (t && t.total > 0 && t.left > 0 ? `<div class="fx-timer"><i style="animation-duration:${t.total}s;animation-delay:${(t.left - t.total).toFixed(2)}s"></i></div>` : '');
function claim(a, nm, you) {
  if (a.target && a.target === you) return { ladra: 'quer roubar 2 diamantes <b>seus</b>', detetive: 'quer investigar a <b>sua mão</b>', falsario: 'quer trocar uma carta <b>com você</b>', delegada: 'quer apreender 3 diamantes <b>seus</b>', chantagista: 'quer chantagear <b>você</b>' }[a.role];
  const B = a.target ? esc(nm(a.target)) : '';
  return {
    agiota: 'quer cobrar juros: +3 diamantes do banco', ladra: `quer roubar 2 diamantes de <b>${B}</b>`,
    seguranca: 'quer se blindar e ganhar 1 diamante', detetive: `quer investigar a mão de <b>${B}</b>`,
    falsario: `quer trocar uma carta com <b>${B}</b>`, delegada: `quer apreender 3 diamantes de <b>${B}</b>`,
    chantagista: `quer chantagear <b>${B}</b>`,
  }[a.role];
}
const verdictRest = t => String(t || '').replace(/^Era (verdade|mentira)\.\s*/, '');
const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]);

// Leque de três cartas para o cartão do jogo no painel.
function tile(S) {
  setup(S);
  return `<span class="fx-tile fx-root">${['ladra', 'agiota', 'detetive'].map(r => card(r, { cls: 'fx-tiny' })).join('')}</span>`;
}

// =====================================================================
// TV
// =====================================================================
const tv = (() => {
  let root = null, order = '', seats = new Map(), gemsPrev = {}, stageSig = '', overSig = '', actKey = '', clockPrev = null, C = null, timers = [];
  const U = n => `calc(var(--u)*${n})`;
  const q = k => root.querySelector(`[data-r="${k}"]`);
  const snd = {
    card: () => { C.noise(.09, .15, 2600); C.tone(180, .08, 'sine', .07); },
    turn: () => C.tone(523, .12, 'sine', .05),
    truth: () => [659, 880, 1319].forEach((f, i) => C.tone(f, .24, 'triangle', .11, .3 + i * .09)),
    lie: () => { C.tone(140, .55, 'sawtooth', .12, .3, 70); C.tone(104, .6, 'sawtooth', .08, .34, 60); },
    coin: up => C.tone(up ? 1568 : 494, .1, 'triangle', .07, 0, up ? 2093 : 370),
    bell: () => { C.tone(392, 1.3, 'sine', .13); C.tone(784, 1, 'sine', .05); C.tone(1176, .7, 'sine', .025); },
    win: () => [392, 523, 659, 784, 1047].forEach((f, i) => C.tone(f, .3, 'triangle', .12, i * .13)),
  };

  function mount(el) {
    root = el; order = ''; seats.clear(); gemsPrev = {}; stageSig = overSig = actKey = ''; clockPrev = null;
    el.dataset.game = 'fachada';
    el.innerHTML = `<div class="fx-box">
      <div class="fx-table"></div>
      <div class="fx-head"><div class="fx-logo">Fachada</div><div class="fx-sub" data-r="round"></div></div>
      ${clockHtml()}
      <div data-r="seats"></div>
      <div class="fx-stage" data-r="stage"></div>
      <div class="fx-log" data-r="log"></div>
      <div class="fx-goal">${glyph('gem', 'f')}<span>Meta: ${EX.goal} diamantes no fim da volta</span></div>
      <div class="fx-over" data-r="over"></div></div>`;
  }

  function render(S, c) {
    C = c; setup(S);
    if (root !== c.root || c.root.dataset.game !== 'fachada' || !c.root.firstChild) mount(c.root);
    const g = S.game, P = id => S.players.find(p => p.id === id), nm = id => { const p = P(id); return p ? p.name : 'Alguém'; };
    const a = g.act;

    // cabeçalho e relógio da meia-noite
    q('round').textContent = `Volta ${g.round} · cada um por si`;
    clockSet(root, g.clock, EX.clockMax);
    if (clockPrev !== null && g.clock > clockPrev) snd.bell();
    clockPrev = g.clock;

    // lugares à mesa
    const key = g.order.join();
    if (key !== order) {
      order = key; seats.clear(); gemsPrev = {};
      const n = g.order.length;
      q('seats').innerHTML = g.order.map((id, i) => {
        const p = P(id) || { name: '?', emoji: '', color: '#888' }, ang = -Math.PI / 2 + i * 2 * Math.PI / n;
        return `<div class="fx-seat" data-id="${esc(id)}" style="left:${U((50 + 40 * Math.cos(ang)).toFixed(2))};top:${U((30 + 20 * Math.sin(ang)).toFixed(2))}">
          <div class="fx-fan"><i></i><i></i><i></i></div><div class="fx-tag"></div>
          <span class="fx-med" style="--c:${p.color}">${p.emoji}</span>
          <div class="fx-who"><b>${esc(p.name)}</b><span class="fx-gems">${glyph('gem', 'f')}<em></em></span></div></div>`;
      }).join('');
      for (const el of q('seats').children) seats.set(el.dataset.id, el);
    }
    for (const id of g.order) {
      const el = seats.get(id), s = g.seats[id], p = P(id);
      if (!el || !s) continue;
      el.classList.toggle('off', !(p && p.on));
      el.classList.toggle('turn', g.turn === id);
      el.classList.toggle('target', !!a && a.target === id);
      el.querySelector('em').textContent = s.gems;
      const tags = [];
      if (s.jailed) tags.push('<span class="b">Preso</span>');
      if (a && a.doubter === id) tags.push('<span class="b">Duvidou</span>');
      else if (a && a.target === id) tags.push('<span class="b">Alvo</span>');
      if (s.shield) tags.push('<span>Blindado</span>');
      if (s.gems >= EX.goal && g.sub !== 'final') tags.push('<span>Na meta</span>');
      if (g.sub === 'doubt' && a && a.passed.includes(id)) tags.push('<span class="d">Passou</span>');
      const th = tags.join(''), tg = el.querySelector('.fx-tag');
      if (tg.dataset.h !== th) { tg.dataset.h = th; tg.innerHTML = th; }
      const prev = gemsPrev[id];
      if (prev !== undefined && prev !== s.gems) {
        const d = s.gems - prev, f = document.createElement('span');
        f.className = 'fx-float ' + (d > 0 ? 'up' : 'down');
        f.textContent = (d > 0 ? '+' : '−') + Math.abs(d);
        el.appendChild(f);
        f.animate([{ opacity: 0, transform: 'translateY(0)' }, { opacity: 1, transform: 'translateY(-70%)', offset: .18 }, { opacity: 1, transform: 'translateY(-120%)', offset: .75 }, { opacity: 0, transform: 'translateY(-150%)' }], { duration: 1900, easing: 'cubic-bezier(.23,1,.32,1)' }).onfinish = () => f.remove();
        snd.coin(d > 0);
      }
      gemsPrev[id] = s.gems;
    }

    const sig = JSON.stringify([g.sub, g.turn, a && [a.by, a.kind, a.role, a.target, a.stage, a.doubter, a.text, a.reveal]]);
    if (sig !== stageSig) { stageSig = sig; stage(g, nm, clockOf(S)); }
    const ps = root.querySelector('.fx-pass');
    if (ps) { const names = ((a && a.passed) || []).map(nm); ps.textContent = names.length ? `Deixaram passar: ${names.join(', ')}` : ''; }
    q('log').innerHTML = g.log.slice(-1).map(l => `<p>${esc(l)}</p>`).join('');
    overlay(S, g, nm, P, clockOf(S));
  }

  function stage(g, nm, tm) {
    const el = q('stage'), a = g.act;
    el.className = 'fx-stage';
    if (g.sub === 'intro' || g.sub === 'final') { el.innerHTML = ''; return; }
    if (g.sub === 'turn') {
      el.classList.add('c'); actKey = '';
      el.innerHTML = `<div class="fx-col"><div class="fx-k">Vez de</div><div class="fx-h">${esc(nm(g.turn))}</div><div class="fx-p">Escolhendo no celular quem vai dizer que é…</div>${timer(tm)}</div>`;
      snd.turn();
      return;
    }
    if (!a) { el.innerHTML = ''; return; }
    if (a.kind === 'quick') {
      el.classList.add('c');
      el.innerHTML = `<div class="fx-col"><div class="fx-k">Sem blefe</div><div class="fx-h sm">${esc(a.text)}</div></div>`;
      return;
    }
    const R = ROLE[a.role], k = a.by + a.role, fresh = k !== actKey, A = esc(nm(a.by)), B = a.target ? esc(nm(a.target)) : '';
    actKey = k;
    const stamp = a.truth == null ? '' : `<div class="fx-stamp ${a.truth ? 't' : 'f'} ${a.stage === 'reveal' ? 'in' : ''}">${a.truth ? 'Verdade' : 'Mentira'}</div>`;
    let left = card(a.role, { w: U(12.6), cls: (fresh ? 'fx-enter ' : '') + (a.truth === false ? 'fx-lie' : ''), extra: stamp }), col;
    if (a.stage === 'doubt') {
      col = `<div class="fx-k">${A} diz ser</div><div class="fx-h">${O[a.role]} ${R.name}</div><div class="fx-p">e ${claim(a, nm)}.</div><div class="fx-ask">Alguém duvida?</div>${timer(tm)}<div class="fx-pass"></div>`;
      if (fresh) snd.card();
    } else if (a.stage === 'reveal') {
      col = `<div class="fx-k">${esc(nm(a.doubter))} duvidou</div><div class="fx-h ${a.truth ? 't' : 'f'}">Era ${a.truth ? 'verdade' : 'mentira'}</div><div class="fx-p">${esc(verdictRest(a.text))}</div>`;
      a.truth ? snd.truth() : snd.lie();
    } else if (a.stage === 'respond') {
      col = `<div class="fx-k">Chantagem</div><div class="fx-h sm">${B}, paga ou mostra?</div><div class="fx-p">2 diamantes para ${A}, ou a mão aberta para a sala inteira.</div>${timer(tm)}`;
    } else {
      col = `<div class="fx-k">${R.power}</div><div class="fx-h sm">${esc(a.text)}</div>`;
      if (a.reveal) {
        el.classList.add('wide');
        left = `<div class="fx-shown"><div class="fx-k">Mão de ${B}</div><div class="fx-row3">${a.reveal.map((r, i) => card(r, { w: U(8.6), cls: 'fx-mini fx-enter', style: `animation-delay:${i * 90}ms` })).join('')}</div></div>`;
        snd.card();
      }
    }
    el.innerHTML = left + `<div class="fx-col">${col}</div>`;
  }

  function overlay(S, g, nm, P, tm) {
    const el = q('over');
    const sig = g.sub === 'intro' ? 'intro' : g.sub === 'final' ? 'final' + JSON.stringify([g.winners, S.host]) : '';
    if (sig === overSig) return;
    overSig = sig;
    timers.forEach(clearTimeout); timers = [];
    if (!sig) { el.classList.remove('on'); el.innerHTML = ''; return; }
    el.classList.add('on');
    if (g.sub === 'intro') {
      el.innerHTML = `<div class="fx-k">Blefe · cada um por si</div><div class="fx-title">Fachada</div>
        <div class="fx-rules">
          <div class="fx-rule"><i>I</i><p>Você tem <b>3 cartas secretas</b>. Na sua vez, diga ser qualquer personagem e use o poder dele. <b>Pode mentir.</b></p></div>
          <div class="fx-rule"><i>II</i><p>Qualquer um pode <b>duvidar</b>. Quem estiver errado paga ${EX.fine} diamantes. Sem diamante, cadeia: perde a vez.</p></div>
          <div class="fx-rule"><i>III</i><p>Se a volta fechar com alguém em <b>${EX.goal} diamantes</b>, o mais rico vence. O relógio batendo <b>meia-noite</b> também encerra.</p></div>
        </div>
        <div class="fx-gal">${ROLES.map((r, i) => card(r.key, { back: true, cls: 'fx-enter', style: `animation-delay:${i * 70}ms` })).join('')}</div>${timer(tm)}`;
      [...el.querySelectorAll('.fx-gal .fx-card')].forEach((cd, i) => timers.push(setTimeout(() => { cd.classList.remove('is-back'); snd.card(); }, 1100 + i * 180)));
      return;
    }
    const ids = g.order.slice().sort((x, y) => g.seats[y].gems - g.seats[x].gems), W = g.winners || [], h = P(S.host);
    const title = W.length === 1 ? `${esc(nm(W[0]))} venceu` : `Empate: ${esc(list(W.map(nm)))}`;
    const why = g.reason === 'goal' ? `A volta fechou com ${esc(list(W.map(nm)))} em ${g.seats[ids[0]].gems} diamantes.` : 'Deu meia-noite e a polícia chegou. Valeu quem tinha mais diamantes.';
    const two = ids.length > 6;
    el.innerHTML = `<div class="fx-k">Fachada · fim de jogo</div><div class="fx-title sm">${title}</div><div class="fx-why">${why}</div>
      <div class="fx-rank" style="--cols:${two ? 2 : 1};--rw:${two ? 90 : 48}">${ids.map((id, i) => {
        const p = P(id) || { name: '?', emoji: '', color: '#888' }, win = W.includes(id);
        return `<div class="fx-row ${win ? 'win' : ''}" style="--i:${i}"><span class="fx-pos">${win ? '1º' : (i + 1) + 'º'}</span><span class="fx-med" style="--c:${p.color}">${p.emoji}</span><b>${esc(p.name)}</b>
          <span class="fx-gems">${glyph('gem', 'f')}<em>${g.seats[id].gems}</em></span><span class="fx-hand3">${((g.hands && g.hands[id]) || []).map(r => card(r, { cls: 'fx-tiny', back: true })).join('')}</span></div>`;
      }).join('')}</div>
      <div class="fx-foot">${h ? esc(h.name) : 'O anfitrião'} decide no celular · neste teclado: Enter joga de novo, Esc volta ao painel</div>`;
    [...el.querySelectorAll('.fx-hand3 .fx-card')].forEach((cd, i) => timers.push(setTimeout(() => cd.classList.remove('is-back'), 900 + i * 60)));
    snd.win();
  }

  function reset() { timers.forEach(clearTimeout); timers = []; if (root && root.dataset.game === 'fachada') root.innerHTML = ''; order = ''; stageSig = overSig = ''; }
  return { render, reset };
})();

// =====================================================================
// Celular
// =====================================================================
const pad = (() => {
  let el = null, sig = '', ui = { step: 0, role: null, target: null }, hidden = false, zoom = null, evKey = '', C = null, S0 = null, quitAt = 0;
  const k = t => `<div class="fp-k">${t}</div>`, h = (t, c = '') => `<div class="fp-h ${c}">${t}</div>`, p = t => `<div class="fp-p">${t}</div>`;

  function render(S, c) {
    C = c; S0 = S; setup(S);
    if (el !== c.root) { el = c.root; sig = ''; if (!el._fx) { el._fx = true; el.addEventListener('click', onClick); } }
    if (el.dataset.game !== 'fachada') { el.dataset.game = 'fachada'; sig = ''; }
    const g = S.game, id = c.id, me = S.players.find(x => x.id === id), my = S.me || null, seat = g.seats[id], a = g.act, host = S.host === id;
    if (!me) return;
    const nm = pid => { const x = S.players.find(y => y.id === pid); return x ? x.name : 'Alguém'; };
    const myTurn = !!seat && g.sub === 'turn' && g.turn === id;
    if (!myTurn) ui = { step: 0, role: null, target: null };

    // vibra quando o jogo pede a atenção deste jogador
    const ek = [g.sub, g.turn, a && a.by, a && a.role, a && a.stage].join();
    if (ek !== evKey) {
      evKey = ek; zoom = null;
      if (myTurn) c.buzz([60, 50, 60]);
      else if (seat && a && g.sub === 'doubt' && a.by !== id) c.buzz(30);
      else if (a && g.sub === 'respond' && a.target === id) c.buzz([90, 60, 90]);
      else if (a && g.sub === 'reveal' && (a.by === id || a.doubter === id)) c.buzz(180);
    }

    const s2 = JSON.stringify([g.sub, g.turn, g.round, g.clock, a && [a.by, a.kind, a.role, a.target, a.doubter, a.stage, a.text, a.reveal, a.truth, a.passed.includes(id)], my, g.order.map(x => [g.seats[x].gems, g.seats[x].shield, g.seats[x].jailed]), ui, zoom, host, S.host, g.winners, me.name, me.emoji, Date.now() < quitAt]);
    if (s2 === sig) return;
    sig = s2;

    const T = timer(clockOf(S));
    function chooser() {
      const others = g.order.filter(x => x !== id), free = others.filter(x => !g.seats[x].shield);
      if (ui.step === 0) {
        return k('Sua vez') + h('Quem você diz que é?', 'sm') +
          `<div class="fp-grid">${ROLES.map(r => {
            const have = my && my.hand.includes(r.key), dis = r.target && !free.length;
            return `<button class="fp-role" data-role="${r.key}" style="--acc:${ACC[r.key]}" ${dis ? 'disabled' : ''}><span class="fp-ri">${glyph(r.key)}</span><span class="fp-rn">${r.name}</span><span class="fp-rs">${r.short}</span>${have ? '<span class="fp-have">na mão</span>' : ''}</button>`;
          }).join('')}<button class="fp-role" data-plain="bico"><span class="fp-ri">${glyph('gem')}</span><span class="fp-rn">Bico</span><span class="fp-rs">+1, sem blefe</span></button></div>
          <button class="fp-link" data-plain="troca">Trocar a mão inteira (gasta a vez)</button>` + T;
      }
      const R = ROLE[ui.role];
      if (ui.step === 1) {
        return k(`${R.name} · ${R.power}`) + h(ASK[R.key] || 'Quem?', 'sm') +
          `<div class="fp-list">${others.map(x => {
            const pl = S.players.find(y => y.id === x) || { name: '?', emoji: '', color: '#888' }, st = g.seats[x];
            return `<button class="fp-tg" data-target="${esc(x)}" ${st.shield ? 'disabled' : ''}><span class="fx-med" style="--c:${pl.color}">${pl.emoji}</span><b>${esc(pl.name)}</b>${st.shield ? '<small>blindado</small>' : ''}<span class="fp-stat">${glyph('gem', 'f')}${st.gems}</span></button>`;
          }).join('')}</div><button class="fp-link" data-back>voltar</button>` + T;
      }
      return k('Falsário · Troca') + h('Qual carta você entrega?', 'sm') + p(`Ela vai para ${esc(nm(ui.target))}. Em troca, você recebe uma carta às cegas.`) +
        `<div class="fp-pick">${((my && my.hand) || []).map((r, i) => `<button data-card="${i}">${card(r, { cls: 'fx-mini' })}</button>`).join('')}</div><button class="fp-link" data-back>voltar</button>` + T;
    }

    function main() {
      if (!seat) return k('Partida em andamento') + h('Você entra na próxima', 'sm') + p('Acompanhe pela TV. Quando esta partida acabar, a próxima já começa com você.');
      if (g.sub === 'final') {
        const W = g.winners || [], won = W.includes(id), pos = g.order.slice().sort((x, y) => g.seats[y].gems - g.seats[x].gems).indexOf(id) + 1, hp = S.players.find(x => x.id === S.host);
        return k('Fim de jogo') + h(won ? (W.length > 1 ? 'Empate no topo' : 'Você venceu') : `${pos}º lugar`) +
          p(`Você terminou com ${seat.gems} ${seat.gems === 1 ? 'diamante' : 'diamantes'}.${won ? '' : ` ${esc(list(W.map(nm)))} levou a melhor.`}`) +
          (host ? `<button class="fp-btn" data-a="again">Jogar de novo</button><button class="fp-btn ghost" data-a="back">Voltar ao painel</button>` : p(`${hp ? esc(hp.name) : 'O anfitrião'} decide o que vem agora.`));
      }
      let out = '';
      if (seat.jailed) out += `<div class="fp-jail">${glyph('jail')}<span>Você está preso e perde a próxima vez.</span></div>`;
      if (g.sub === 'intro') out += k('Fachada') + h('Olhe a TV') + p('As regras estão passando lá. Aqui embaixo ficam as suas 3 cartas secretas: toque numa para ler o poder.') + T;
      else if (myTurn) out += chooser();
      else if (g.sub === 'turn') out += k('Vez de') + h(esc(nm(g.turn))) + p('Preste atenção no que vai ser dito. Você pode duvidar.');
      else if (a && a.kind === 'quick') out += k('Sem blefe') + h(esc(a.text), 'sm');
      else if (a && a.stage === 'doubt') {
        const R = ROLE[a.role];
        if (a.by === id) {
          const truth = my && my.hand.includes(a.role);
          out += k('Você disse ser') + h(`${O[a.role]} ${R.name}`) + p(truth ? `É verdade. Se alguém duvidar, te paga ${EX.fine} diamantes.` : 'É blefe. Segura a pose até o tempo acabar.') + T;
        } else {
          out += k(`${esc(nm(a.by))} diz ser`) + `<div class="fp-claim">${card(a.role, { cls: 'fx-mini' })}<div>${h(`${O[a.role]} ${R.name}`)}${p(`e ${claim(a, nm, id)}.`)}</div></div>`;
          if (a.passed.includes(id)) out += p('Você deixou passar. Esperando os outros…') + T;
          else out += `<button class="fp-btn blood" data-doubt>Duvido</button><button class="fp-btn ghost" data-pass>Deixa passar</button>
            <div class="fp-fine">Se for verdade, você paga ${EX.fine} diamantes${seat.gems < EX.fine ? ' (e vai para a cadeia, porque não tem)' : ''}. Se for mentira, você recebe ${EX.fine}.</div>` + T;
        }
      } else if (a && a.stage === 'reveal') out += k(`${esc(nm(a.doubter))} duvidou`) + h(`Era ${a.truth ? 'verdade' : 'mentira'}`, a.truth ? 't' : 'f') + p(esc(verdictRest(a.text)));
      else if (a && a.stage === 'respond') {
        if (a.target === id) {
          const can = seat.gems >= 2;
          out += k('Chantagem') + h(`${esc(nm(a.by))} te pegou`, 'sm') + p('Pague 2 diamantes ou abra a sua mão para a sala inteira.') +
            `<button class="fp-btn" data-pay ${can ? '' : 'disabled'}>${can ? 'Pagar 2 diamantes' : 'Sem diamantes para pagar'}</button><button class="fp-btn ghost" data-show>Mostrar a minha mão</button>` + T;
        } else out += k('Chantagem') + h(`${esc(nm(a.target))} decide`, 'sm') + p('Paga 2 diamantes ou mostra a mão para todo mundo.') + T;
      } else if (a && a.stage === 'effect') {
        out += k(ROLE[a.role].power) + h(esc(a.text), 'sm');
        if (a.reveal) out += `<div class="fp-mini3">${a.reveal.map(r => card(r, { cls: 'fx-mini' })).join('')}</div>`;
      }
      if (my && my.note) out += `<div class="fp-note">${esc(my.note)}</div>`;
      if (my && my.peek) out += `<div class="fp-dos">${k(`Dossiê · mão de ${esc(nm(my.peek.of))} quando você investigou`)}<div class="fp-mini3">${my.peek.hand.map(r => card(r, { cls: 'fx-mini' })).join('')}</div></div>`;
      return out;
    }

    const hand = seat && my && my.hand ? `<footer class="fp-hand"><div class="fp-hl"><span>Sua mão · só você vê</span><button data-hide>${hidden ? 'mostrar' : 'esconder'}</button></div>
      <div class="fp-cards">${my.hand.map((r, i) => card(r, { cls: 'fx-mini', back: hidden, attr: `data-zoom="${r}"`, style: `--r:${(i - (my.hand.length - 1) / 2) * 4}deg;--y:${Math.abs(i - (my.hand.length - 1) / 2) * 5}px` })).join('')}</div></footer>` : '';
    el.innerHTML = `<div class="fp ${myTurn ? 'choose' : ''}">
      <header class="fp-top"><span class="fx-med" style="--c:${me.color}">${me.emoji}</span><b>${esc(me.name)}</b>
        ${seat ? `<span class="fp-stat">${glyph('gem', 'f')}${seat.gems}</span>` : ''}<span class="fp-stat clock">${glyph('clock')}${g.clock}/${EX.clockMax}</span>
        ${host && g.sub !== 'final' ? `<button class="fp-x" data-quit>${Date.now() < quitAt ? 'encerrar?' : 'sair'}</button>` : ''}</header>
      <main class="fp-main">${main()}</main>${hand}
      ${zoom ? `<div class="fp-zoom" data-close>${card(zoom)}<span>toque para fechar</span></div>` : ''}</div>`;
  }

  function onClick(e) {
    const t = e.target.closest('[data-close],[data-role],[data-plain],[data-target],[data-card],[data-back],[data-doubt],[data-pass],[data-pay],[data-show],[data-zoom],[data-hide],[data-a],[data-quit]');
    if (!t || t.disabled || !S0 || !S0.game || el.dataset.game !== 'fachada') return;
    const d = t.dataset, go = m => C.send({ t: 'g', ...m });
    if ('close' in d) zoom = null;
    else if ('role' in d) { const R = ROLE[d.role]; if (R.target) ui = { step: 1, role: R.key, target: null }; else go({ a: 'act', kind: 'role', role: R.key }); }
    else if ('plain' in d) go({ a: 'act', kind: d.plain });
    else if ('target' in d) { const R = ROLE[ui.role]; if (R && R.card) ui = { step: 2, role: ui.role, target: d.target }; else go({ a: 'act', kind: 'role', role: ui.role, target: d.target }); }
    else if ('card' in d) go({ a: 'act', kind: 'role', role: ui.role, target: ui.target, card: +d.card });
    else if ('back' in d) ui = ui.step === 2 ? { step: 1, role: ui.role, target: null } : { step: 0, role: null, target: null };
    else if ('doubt' in d) go({ a: 'doubt' });
    else if ('pass' in d) go({ a: 'pass' });
    else if ('pay' in d) go({ a: 'respond', pay: true });
    else if ('show' in d) go({ a: 'respond', pay: false });
    else if ('hide' in d || ('zoom' in d && hidden)) {
      // vira as cartas no lugar, para a virada aparecer
      hidden = !hidden;
      el.querySelectorAll('.fp-cards .fx-card').forEach(cd => cd.classList.toggle('is-back', hidden));
      const b = el.querySelector('[data-hide]'); if (b) b.textContent = hidden ? 'mostrar' : 'esconder';
      return;
    } else if ('zoom' in d) zoom = d.zoom;
    else if ('a' in d) C.send(d.a === 'again' ? { t: 'start', game: 'fachada' } : { t: 'back' });
    else if ('quit' in d) {
      if (Date.now() < quitAt) { quitAt = 0; C.send({ t: 'back' }); }
      else { quitAt = Date.now() + 2500; setTimeout(() => { if (S0 && S0.game && S0.game.key === 'fachada') { sig = ''; render(S0, C); } }, 2600); }
    }
    sig = ''; render(S0, C);
  }

  return { render };
})();

window.Fachada = { tile, card, setup, tv, pad, kit: { esc, glyph, define, FIG, clockHtml, clockSet, clockOf, timer, list, ln, RAYS, INK, PAPER, GOLD, BLOOD } };
window.DOMGAMES = Object.assign(window.DOMGAMES || {}, { fachada: window.Fachada });
})();
