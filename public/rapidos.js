'use strict';
(() => {
  function render(S,{root,id,send,tone}){
    const g=S.game, def=S.games.find(x=>x.key===g.key);
    root.dataset.game=g.key;
    const names=ids=>ids.map(i=>esc(S.players.find(p=>p.id===i)?.name)).join(' · ');
    const score=Object.keys(g.scores).sort((a,b)=>g.scores[b]-g.scores[a])
      .map(i=>`<span>${names([i])} <b>${g.scores[i]}</b></span>`).join('');
    const played=S.me?.answer!==undefined;
    const live=id && g.playing.includes(id) && !played;
    const action=(a,label)=>`<button data-choice="${a}">${label}</button>`;
    let title=def.name, detail=def.how, buttons='';
    if(g.sub==='choose'){
      title='Sol ou Lua?';
      detail=played?'Escolha recebida':g.answered+' votos';
      if(live)buttons=action(0,'☀️ Sol')+action(1,'🌙 Lua');
    }
    if(['wait','go'].includes(g.sub)){
      title=played?'Queimou!':g.sub==='go'?'🟢 JÁ!':'🔴 Espere…';
      detail=played?'Tente na próxima rodada':'Toque só no verde';
      if(live) buttons=action('tap','Tocar');
      if(tone && g.sub==='go')tone(880,.18);
    }
    if(g.sub==='result'){
      title=g.best.length?names(g.best)+' +1':'Ninguém pontuou';
      detail=g.tally?'☀️ '+g.tally[0]+' × '+g.tally[1]+' 🌙':'Resultado da rodada';
    }
    if(g.sub==='final'){
      title=g.winners.length?'🏆 '+names(g.winners):'Empate sem pontos';
      detail='Fim de jogo · Volte ao painel para continuar';
      if(id===S.host && (!S.cup || S.cup.done))buttons=action('again','Revanche');
    }
    if(id===S.host) buttons+=action('back',g.sub==='final'?'Voltar ao painel':'Encerrar partida');
    root.innerHTML=`<section class="quick"><small>${def.icon} ${def.name} · ${g.round}/${g.rounds}</small>
      <h1>${title}</h1><p>${detail}</p><div>${buttons}</div><footer>${score}</footer></section>`;
    for(const button of root.querySelectorAll('button')){
      button.onclick=()=>{
        const a=button.dataset.choice;
        if(a==='back'){if(g.sub==='final'||confirm('Encerrar?'))send({t:'back'});}
        else if(a==='again')send({t:'start',game:g.key});
        else send({t:'g',round:g.round,a:a==='tap'?a:Number(a)});
      };
    }
  }
  for(const key of ['sinal','minoria']){
    window.DOMGAMES[key]={tv:{render,reset(){
      const root=document.querySelector('#fx');
      if(root.dataset.game===key)root.replaceChildren();
    }},pad:{render}};
  }
})();
