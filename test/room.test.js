'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
const create=require('../lib/room');
function fixture(n, saved={records:{},board:{},history:[]}) {
  const r=create('ABCD1234','http://localhost',saved,()=>{});
  function client(tv=false,token,local=false) {
    const ws=Object.assign(new EventEmitter(),{
      readyState:1,
      send(raw){
        const m=JSON.parse(raw);
        if(m.t==='s')this.state=m;
        if(m.t==='session') Object.assign(this,{id:m.id,token:m.token});
      },
      close(){this.readyState=3;this.emit('close');}
    });
    r.attach(ws,tv,local,token);
    if(!tv) ws.command({t:'join',name:'P'+pads.length});
    r.tick(.02);
    return ws;
  }
  const pads=[];
  const tv=client(true);
  for(let i=0;i<n;i++)pads.push(client());
  function run(until){
    for(let i=0;i<70000;i++) {
      if(until(tv.state.game))return;
      r.tick(.1);
    }
    assert.fail('Sem progresso em '+tv.state.game?.sub);
  }
  return {r,pads,tv,client,saved,run};
}
test('lotação, remoção, reconexão e separação das mãos',()=>{
  const {r,pads,tv,client}=fixture(12);
  const [host,p]=pads;
  assert.equal(tv.state.players.length,12);
  assert.equal(tv.command,undefined);
  p.command({t:'start',game:'fachada'});r.tick(.1);
  assert.equal(tv.state.phase,'lobby');
  host.command({t:'start',game:'fachada'});r.tick(.1);
  assert.equal(tv.state.me,undefined);
  assert.equal(tv.state.game.hands,null);
  const hand=p.state.me.hand;
  p.close();
  const back=client(false,p.token);
  assert.deepEqual(back.state.me.hand,hand);
  assert.equal(back.id,p.id);
  assert.equal(client(false,p.id).state.me,undefined);
  host.command({t:'back'});
  host.command({t:'kick',id:back.id});r.tick(.1);
  assert.equal(tv.state.players.length,11);
  pads[3].close();r.sweep(Date.now()+61000);r.tick(.1);
  assert.equal(tv.state.players.length,10);
  r.close();
});
for(const n of [5,12])test('partidas completas com '+n+' jogadores',()=>{
  const {r,tv,pads,run,saved}=fixture(n);
  for(const g of tv.state.games){
    pads[0].command({t:'start',game:g.key});
    r.tick(.02);
    assert.equal(tv.state.game.key,g.key);
    run(game=>game.sub==='final');
    assert.equal(saved.history[0].game,g.name);
    pads[0].command({t:'back'});r.tick(.1);
    assert.equal(tv.state.phase,'lobby');
  }
  assert.equal(saved.history.length,tv.state.games.length);
  const next=fixture(0,saved);
  const back=next.client(false,pads[0].token);
  assert.equal(back.state.players[0].tro,tv.state.players[0].tro);
  assert.equal(back.state.history.length,tv.state.games.length);
  r.close();next.r.close();
});
test('Copa de três jogos, modo curto e empate na minoria',()=>{
  const {r,pads,tv,run}=fixture(4);
  const host=pads[0];
  host.command({t:'settings',short:true,hard:true});
  host.command({t:'cup'});
  for(const game of ['minoria','sinal','ceia']){
    host.command({t:'start',game});r.tick(.1);
    if(game==='minoria'){
      run(g=>g.sub==='choose');
      pads.forEach((p,i)=>p.command({t:'g',round:1,a:i%2}));
      r.tick(.1);
      assert.deepEqual(tv.state.game.best,[]);
      run(g=>g.round===2);
      pads.forEach((p,i)=>p.command({t:'g',round:2,a:i?1:0}));
      r.tick(.1);
      assert.deepEqual(tv.state.game.best,[host.id]);
    }
    if(game==='sinal'){
      assert.equal(tv.state.game.rounds,3);
      run(g=>g.sub==='wait');
      host.command({t:'g',round:1,a:'tap'});
      run(g=>g.sub==='go');
      for(const p of pads)p.command({t:'g',round:1,a:'tap'});
      r.tick(.1);
      assert.deepEqual(tv.state.game.best,[pads[1].id]);
    }
    if(game==='ceia')assert.equal(tv.state.game.waves,4);
    run(g=>g.sub==='final');
    host.command({t:'back'});r.tick(.1);
    if(game==='minoria'){
      host.command({t:'start',game});r.tick(.1);
      assert.equal(tv.state.phase,'lobby');
    }
  }
  assert.equal(tv.state.cup.done,true);
  assert.equal(tv.state.cup.table[host.id].points,1);
  r.close();
});
test('abandono do anfitrião transfere a coroa',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {pads,tv,r}=fixture(3);
  pads[0].close();
  t.mock.timers.tick(30001);r.tick(.1);
  assert.equal(tv.state.host,pads[1].id);
  r.close();
});
test('Fachada permite a jogada do turno e ignora a dos demais',()=>{
  const {r,pads,run,tv}=fixture(3);
  pads[0].command({t:'start',game:'fachada'});
  run(g=>g?.sub==='turn');
  const id=tv.state.game.turn;
  const move={t:'g',a:'act',kind:'bico'};
  pads.find(p=>p.id!==id).command(move);r.tick(.1);
  assert.equal(tv.state.game.sub,'turn');
  const before=tv.state.game.seats[id].gems;
  pads.find(p=>p.id===id).command(move);r.tick(.1);
  assert.equal(tv.state.game.seats[id].gems,before+1);
  r.close();
});
test('Infiltrados permite escolher equipe e jogar cartas sem revelar papéis',()=>{
  const {r,pads,run,tv}=fixture(5);
  pads[0].command({t:'start',game:'infiltrados'});
  run(g=>g?.sub==='draft');
  const find=id=>pads.find(p=>p.id===id);
  for(let i=0;i<5 && tv.state.game.sub==='draft';i++){
    const g=tv.state.game;
    find(g.picker).command({t:'g',a:'pick',target:pads.find(p=>!g.crew.includes(p.id)).id});
    r.tick(.1);
  }
  assert.equal(tv.state.game.sub,'job');
  assert.equal(tv.state.game.roles,null);
  for(const id of tv.state.game.crew)find(id).command({t:'g',a:'play',card:'work'});
  r.tick(.1);
  assert.equal(tv.state.game.played.length,tv.state.game.crew.length);
  run(g=>g.sub==='result');
  assert.ok(tv.state.game.vault>0);
  r.close();
});
