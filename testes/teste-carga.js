const WebSocket=require("ws"),fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"car-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);
 const url="ws://127.0.0.1:"+e.porta;const esp=ms=>new Promise(r=>setTimeout(r,ms));
 const cli=(nome,mestre)=>new Promise(r=>{const w=new WebSocket(url);w.msgs=0;w.acks=[];w.env={};
  w.on("message",(d,b)=>{if(b)return;w.msgs++;const m=JSON.parse(String(d));if(m.t==="ok"){w.id=m.id;w.token=m.token}if(m.t==="ack"&&w.env[m.seq]){w.acks.push(Date.now()-w.env[m.seq]);}});
  w.on("open",()=>{w.send(JSON.stringify(Object.assign({t:"entrar",v:2,codigo:e.codigo,nome},mestre?{senha:e.senha}:{})));setTimeout(()=>r(w),300)});w.on("error",()=>{})});
 const ms=[await cli("M1",true),await cli("M2",true)];const js=[];for(let i=0;i<10;i++)js.push(await cli("J"+i));
 let lagMax=0,t0=Date.now();const lag=setInterval(()=>{const a=Date.now();setImmediate(()=>{lagMax=Math.max(lagMax,Date.now()-a)})},50);
 const T=8000,passo=100;let n=0;
 const fim=Date.now()+T;
 while(Date.now()<fim){n++;for(const [k,j] of js.entries()){const seq=n*100+k;j.env[seq]=Date.now();j.send(JSON.stringify({t:"patch",ops:[{p:["pv"],v:n},{p:["notas"],v:"texto "+n+" ".repeat(k)}],seq}));}
  for(const m of ms)m.send(JSON.stringify({t:"mapa",k:"cur",x:Math.random(),y:Math.random(),mapa:"terra-mar"}));
  await esp(passo);}
 await esp(1500);clearInterval(lag);
 const todos=js.flatMap(j=>j.acks).sort((a,b)=>a-b);const p=q=>todos[Math.floor(todos.length*q)];
 console.log("patches:",todos.length,"ack p50/p95/máx ms:",p(.5),p(.95),todos[todos.length-1],"| atraso máx do servidor:",lagMax,"ms | msgs recebidas por mestre:",ms[0].msgs);
 let certos=0;for(const j of js){try{const f=JSON.parse(fs.readFileSync(path.join(dir,"fichas",j.id+".json")));if(f.pv===n)certos++}catch(x){}}
 console.log("fichas com valor final correto:",certos+"/10");
 const ok=certos===10&&p(.95)<400&&lagMax<300;console.log(ok?"CARGA OK":"CARGA FALHA");process.exit(ok?0:1);
})();
