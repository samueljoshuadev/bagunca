'use strict';

// O servidor mede a ordem de chegada. Nenhuma escolha é publicada antes da apuração.
module.exports = function rapido(key) {
  const reflex = key === 'sinal';
  return {
    key, dom:true, min:reflex?2:3, intro:6, kind:reflex?'Reflexo':'Estratégia',
    name:reflex?'Sinal Verde':'Na Minoria', icon:reflex?'🚦':'🌗',
    tagline:reflex?'Dedos rápidos':'Pense diferente',
    color:reflex?['#00806e','#003b58']:['#9d46d8','#452493'],
    how:reflex?'Toque quando o sinal abrir. O primeiro ganha 1 ponto. Queimou a largada? Perde a vez.':
      'Escolha Sol ou Lua em segredo. O grupo menor ganha 1 ponto. Empate ou unanimidade não pontua.',
    create(api){
      const playing=api.players().map(p=>p.id);
      const scores=Object.fromEntries(playing.map(id=>[id,0]));
      const rounds=api.settings.short?3:5;
      let sub='intro', left=6, round=0, answers={}, best=[], winners=[], tally=null;
      function phase(next,seconds) {
        sub=next;left=seconds;api.changed();
      }
      function resolve(){
        if(!reflex){
          const groups=[0,1].map(n=>playing.filter(id=>answers[id]===n));
          const [a,b]=tally=groups.map(g=>g.length);
          if(a && b && a!==b) best=groups[a<b?0:1];
        }
        for(const id of best) scores[id]++;
        phase('result',3);
      }
      function step(dt){
        if(sub==='final' || (left-=dt)>0)return;
        if(sub==='result' && round===rounds){
          const top=Math.max(...Object.values(scores));
          winners=playing.filter(id=>top>0 && scores[id]===top);
          for(const id of winners) api.award(id);
          return phase('final',0);
        }
        if(sub==='intro'||sub==='result'){
          round++;answers={};best=[];tally=null;
          return reflex?phase('wait',1.3+Math.random()*4):phase('choose',api.settings.hard?4:8);
        }
        if(sub==='wait')return phase('go',api.settings.hard?1:3);
        resolve();
      }
      function cmd(id,m){
        if(m.round!==round || !playing.includes(id) || id in answers)return;
        if(reflex && m.a==='tap' && ['wait','go'].includes(sub)){
          answers[id]=sub;
          if(sub==='go'){best=[id];resolve();}
          else api.changed();
        }
        if(sub==='choose' && (m.a===0||m.a===1)){
          answers[id]=m.a;
          if(playing.every(p=>p in answers))resolve();
          else api.changed();
        }
      }
      return {step,cmd,frame:()=>null,priv:id=>({answer:answers[id]}),
        view:()=>({sub,round,rounds,playing,scores,best,winners,tally,answered:Object.keys(answers).length})};
    }
  };
};
