'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const WS=require('ws');
test('HTTP, QR, salas independentes e restauração após reinício',{timeout:15000},async t=>{
  const data=fs.mkdtempSync(path.join(os.tmpdir(),'bagunca-test-'));
  let server,origin;
  const sockets=[];
  async function boot(){
    server=spawn(process.execPath,['server.js'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0',TIME:'200',DATA_DIR:data,PUBLIC_URL:''}});
    server.stderr.pipe(process.stderr);
    const [chunk]=await once(server.stdout,'data');
    origin=String(chunk).trim().replace('BAGUNÇA no ar ','').replace('localhost','127.0.0.1').replace('/tv','');
  }
  async function stop(){
    for(const ws of sockets)ws.terminate();
    if(server.exitCode===null && !server.signalCode){server.kill();await once(server,'exit');}
  }
  t.after(async()=>{await stop();fs.rmSync(data,{recursive:true,force:true});});
  await boot();
  const newRoom=()=>fetch(origin+'/rooms',{method:'POST',headers:{origin}}).then(res=>res.text());
  const a=await newRoom(),b=await newRoom();
  assert.notEqual(a,b);
  for(const route of ['/','/tv','/qr.svg?s='+a,'/?s='+b]){
    assert.equal((await fetch(origin+route)).status,200);
  }
  assert.equal((await fetch(origin+'/rooms',{method:'POST'})).status,404);
  async function client(code,role='pad',resume){
    const ws=new WS(origin.replace('http:','ws:')+'/ws?s='+code+'&role='+role,{origin});
    sockets.push(ws);
    ws.msg=m=>ws.send(JSON.stringify(m));
    ws.on('message',buf=>{
      const m=JSON.parse(buf);
      if(m.t==='s')ws.state=m;
      if(m.t==='session')ws.token=m.token;
    });
    ws.until=async fn=>{while(!ws.state || !fn(ws.state))await once(ws,'message');};
    await once(ws,'open');
    ws.msg({t:'hello',resume});
    await ws.until(()=>true);
    return ws;
  }
  const p=await client(a);
  p.msg({t:'join',name:'Teste'});
  await p.until(s=>s.players.length);
  const other=await client(b,'tv');
  assert.equal(other.state.players.length,0);
  p.msg({t:'start',game:'ceia'});
  await p.until(s=>s.game?.sub==='final');
  await stop();
  await boot();
  const back=await client(a,'pad',p.token);
  assert.equal(back.state.history[0].game,'Salve a Ceia');
  assert.equal(back.state.phase,'lobby');
  assert.ok(!fs.readFileSync(path.join(data,'rooms.json'),'utf8').includes(p.token));
});
