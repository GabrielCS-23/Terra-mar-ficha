// v4.10.1: classes e deuses sobrevivem a fechar e reabrir o servidor
const fs=require("fs"),os=require("os"),path=require("path");const {criarMesa}=require("../app/mesa.js");const WebSocket=require("ws");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m4101-"));let ok=true;const chk=(n,c)=>{console.log(c?"ok  ":"FALHA",n);if(!c)ok=false;};
 let mesa=criarMesa({pasta:dir});let e=await mesa.iniciar(0);const cod=e.codigo,sen=e.senha;
 function cli(porta,papel,nome){return new Promise(res=>{const ws=new WebSocket("ws://127.0.0.1:"+porta);const o={ws,classes:null,deuses:null,msgs:[]};ws.on("message",d=>{const m=JSON.parse(d);o.msgs.push(m);if(m.t==="classes")o.classes=m.lista;if(m.t==="deuses")o.deuses=m.lista;if(m.t==="erro")o.erro=m;});ws.on("open",()=>{ws.send(JSON.stringify({t:"entrar",v:99,codigo:cod,senha:papel==="mestre"?sen:undefined,nome,papel}));setTimeout(()=>res(o),800);});});}
 let m=await cli(e.porta,"mestre","Mestre");
 console.log("tipos recebidos:",[...new Set(m.msgs.map(x=>x.t))].join(","));
 m.ws.send(JSON.stringify({t:"classes",k:"add",nome:"Samurai",desc:"d",ranks:[{nome:"Ronin",desc:""},{nome:"Bushi",desc:"x"}]}));
 m.ws.send(JSON.stringify({t:"deuses",k:"add",nome:"Solara",desc:"sol"}));
 await new Promise(r=>setTimeout(r,800));
 chk("linha criada",m.classes&&m.classes.length===1);
 // fecha o servidor SEM esperar (como fechar o app)
 m.ws.close();await mesa.parar();
 const mj=JSON.parse(fs.readFileSync(path.join(dir,"mesa.json"),"utf8"));
 chk("mesa.json tem a classe logo após fechar",Array.isArray(mj.classes)&&mj.classes.length===1&&mj.classes[0].ranks.length===2);
 mesa=criarMesa({pasta:dir});e=await mesa.iniciar(0);
 m=await cli(e.porta,"mestre","Mestre");
 chk("após reabrir, classes voltam",m.classes&&m.classes.length===1&&m.classes[0].nome==="Samurai");
 chk("após reabrir, deuses voltam",m.deuses&&m.deuses.length===1);
 await mesa.parar();console.log(ok?"V4.10.1 OK":"V4.10.1 FALHOU");process.exit(ok?0:1);
})();
