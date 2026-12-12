const WebSocket=require("ws"),fs=require("fs"),os=require("os"),path=require("path"),crypto=require("crypto");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"atk-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);
 const url="ws://127.0.0.1:"+e.porta;let ok=true;const chk=(n,c)=>{console.log(c?"ok  ":"FALHA",n);if(!c)ok=false};
 const abre=()=>new Promise(r=>{const w=new WebSocket(url);w.msgs=[];w.on("message",(d,b)=>{if(!b)w.msgs.push(JSON.parse(String(d)))});w.on("open",()=>r(w));w.on("close",()=>{w.fechou=true});w.on("error",()=>{})});
 const esp=ms=>new Promise(r=>setTimeout(r,ms));
 // loopback não é bloqueado (mestre errando a própria senha)
 for(let i=0;i<8;i++){const w=await abre();w.send(JSON.stringify({t:"entrar",v:2,codigo:"X"+i,nome:"x"}));await esp(40);w.close();}
 const wl=await abre();wl.send(JSON.stringify({t:"entrar",v:2,codigo:e.codigo,nome:"local"}));await esp(300);
 chk("loopback segue entrando após erros",wl.msgs.some(m=>m.t==="ok"));
 // jogador legítimo + imagem forjada
 const tok=wl.msgs.find(m=>m.t==="ok").token;
 const forja=Buffer.from("PNGFAKE");const cab=Buffer.from(JSON.stringify({hash:"aaaaaaaabbbbbbbb",mime:"image/png"}));
 const q=Buffer.concat([Buffer.from([1,cab.length>>8,cab.length&255]),cab,forja]);
 wl.send(q);await esp(200);
 wl.send(JSON.stringify({t:"pedir",hashes:["aaaaaaaabbbbbbbb"]}));await esp(200);
 chk("imagem com hash forjado não é guardada",fs.readdirSync(path.join(dir,"imagens")).length===0 || !fs.readdirSync(path.join(dir,"imagens")).some(f=>f.startsWith("aaaaaaaabbbbbbbb")));
 // flood
 let antes=Date.now();for(let i=0;i<5000;i++)wl.send(JSON.stringify({t:"ping",n:i}));await esp(800);
 chk("flood derruba a conexão abusiva",wl.fechou===true);
 const wm=await abre();wm.send(JSON.stringify({t:"entrar",v:2,codigo:e.codigo,nome:"depois"}));await esp(300);
 chk("servidor segue vivo depois do flood",wm.msgs.some(m=>m.t==="ok"));
 {
  const dir2=fs.mkdtempSync(path.join(os.tmpdir(),"atk2-"));const m2=criarMesa({pasta:dir2,bloquearLocal:true});const e2=await m2.iniciar(0);
  const ab=()=>new Promise(r=>{const w=new WebSocket("ws://127.0.0.1:"+e2.porta);w.msgs=[];w.on("message",(d,b)=>{if(!b)w.msgs.push(JSON.parse(String(d)))});w.on("open",()=>r(w));w.on("close",()=>{w.fechou=true});w.on("error",()=>{})});
  let ult="";for(let i=0;i<7;i++){const w=await ab();w.send(JSON.stringify({t:"entrar",v:2,codigo:"ERR"+i,nome:"x"}));await esp(120);const er=w.msgs.find(m=>m.t==="erro");ult=er?JSON.stringify(er):(w.fechou?"fechou":"");w.close();}
  chk("força bruta: bloqueia após 5 erros",/tentativas|fechou/.test(ult));
  const w3=await ab();w3.send(JSON.stringify({t:"entrar",v:2,codigo:e2.codigo,nome:"certo"}));await esp(300);
  chk("código certo também espera durante o bloqueio",!w3.msgs.some(m=>m.t==="ok"));
 }
 console.log(ok?"ATAQUE BLOQUEIO OK":"FALHAS");process.exit(ok?0:1);
})();
