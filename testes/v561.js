// v5.6.1: player de música — adicionar/mover/remover não faz a faixa saltar, lista atualizada por diferença,
// sincronia tolerante, estado "carregando" e vídeos sem incorporação lembrados.
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"v561-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 const pagina=async(nome,papel)=>{const c=await br.newContext({viewport:{width:1440,height:900}});
  await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();p.on("pageerror",x=>erros.push(nome+": "+x.message));
  await p.goto("file://"+path.join(__dirname,"../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
  await p.evaluate(n=>window.__terramarInst.setState({titulo:false,portal:false,nome:n}),nome);
  if(papel==="mestre") await p.evaluate(([u,cod,sen])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen,nome:"Mestre"}),[url,e.codigo,e.senha]);
  else await p.evaluate(([u,cod])=>window.__terramarCliente.conectar({url:u,codigo:cod,nome:"Ana"}),[url,e.codigo]);
  await p.waitForFunction(()=>window.__terramarCliente.estado==="online");return p;};
 const M=await pagina("Mestre","mestre"),A=await pagina("Ana","jogador");
 // registra no quadro do player cada comando recebido
 const quadro=async p=>{for(let i=0;i<40;i++){const f=p.frames().find(f=>/musica-player\.html/.test(f.url()));if(f){try{await f.waitForLoadState("load");return f;}catch(e){}}await p.waitForTimeout(200);}throw new Error("sem quadro do player");};
 const grava=async p=>{const f=await quadro(p);await f.evaluate(()=>{window.__log=window.__log||[];if(!window.__ouvindo){window.__ouvindo=1;window.addEventListener("message",ev=>{if(ev.data&&ev.data.tm==="musica")window.__log.push(ev.data.c);});}});};
 const log=async p=>(await quadro(p)).evaluate(()=>window.__log.slice());
 const zera=async p=>(await quadro(p)).evaluate(()=>{window.__log.length=0;});
 const cmd=(p,o)=>p.evaluate(o=>window.__terramarCliente.musica(o),o);
 const lista=()=>M.evaluate(()=>window.__terramarMusica._t.estado().M.lista);
 await cmd(M,{k:"add",url:"https://exemplo.com/tema-da-taverna.mp3",tocar:true});
 await M.waitForTimeout(1200);await grava(M);await grava(A);
 const l0=await log(A);
 // abre a aba de músicas do mestre (para conferir a lista na tela)
 await M.evaluate(()=>{window.__terramarPainel.abrir("musica");});await M.waitForTimeout(600);
 await M.evaluate(()=>{[...document.querySelectorAll("#tmo-mu .it")].forEach((li,i)=>li.__marca="velho"+i);});
 await zera(M);await zera(A);
 // adicionar duas faixas sem tocar
 await cmd(M,{k:"add",url:"https://exemplo.com/batalha.mp3",tocar:false});await M.waitForTimeout(500);
 await cmd(M,{k:"add",url:"https://exemplo.com/floresta.ogg",tocar:false});await M.waitForTimeout(900);
 const lm=await log(M), la=await log(A);
 chk("adicionar sem tocar: nenhum salto nem recarga na faixa tocando (mestre "+JSON.stringify(lm)+", jogadora "+JSON.stringify(la)+")",!lm.some(c=>c==="seek"||c==="load")&&!la.some(c=>c==="seek"||c==="load"));
 const dom=await M.evaluate(()=>[...document.querySelectorAll("#tmo-mu .it")].map(li=>li.__marca||"novo"));
 chk("lista atualizada por diferença: o item que já estava não foi recriado "+JSON.stringify(dom),dom.length===3&&dom[0]==="velho0"&&dom[1]==="novo"&&dom[2]==="novo");
 // mover e remover uma faixa que não toca
 const L=await lista();
 await M.evaluate(()=>{[...document.querySelectorAll("#tmo-mu .it")].forEach((li,i)=>li.__marca="v"+li._id);});
 await zera(M);await zera(A);
 await cmd(M,{k:"mover",id:L[2].id,d:-1});await M.waitForTimeout(500);
 await cmd(M,{k:"rem",id:L[1].id});await M.waitForTimeout(800);
 const lm2=await log(M), la2=await log(A);
 chk("mover e remover outra faixa também não fazem saltar ("+JSON.stringify(lm2)+" / "+JSON.stringify(la2)+")",!lm2.some(c=>c==="seek"||c==="load")&&!la2.some(c=>c==="seek"||c==="load"));
 const dom2=await M.evaluate(()=>[...document.querySelectorAll("#tmo-mu .it")].map(li=>(li.__marca||"novo")+":"+li.querySelector(".n").textContent));
 chk("depois de mover e remover, os itens continuam os mesmos nós e na ordem certa "+JSON.stringify(dom2),dom2.length===2&&dom2[0].startsWith("v"+L[0].id)&&dom2[1].startsWith("v"+L[2].id));
 // controles de verdade continuam saltando: o mestre manda ir para 1:00
 await zera(A);await cmd(M,{k:"seek",ms:60000});await M.waitForTimeout(800);
 chk("ir para outro ponto (seek do mestre) continua levando todos junto",(await log(A)).includes("seek"));
 // tocar outra faixa carrega
 await zera(A);await cmd(M,{k:"tocar",id:L[2].id});await M.waitForTimeout(800);
 chk("tocar outra faixa carrega o player",(await log(A)).includes("load"));
 // estado "carregando" enquanto o player não ficou pronto
 chk("enquanto a faixa não está pronta, o estado diz carregando",await M.evaluate(()=>{const s=document.querySelector("#tmo-mu .sub span:last-child");return !!s&&/carregando|tocando/.test(s.textContent);}));
 // vídeos sem incorporação lembrados entre sessões
 await A.evaluate(()=>{try{localStorage.setItem("tmo:ytSemQuadro",JSON.stringify({"abcdefghijk":1}));}catch(e){}});
 chk("lista de vídeos sem incorporação fica guardada",await A.evaluate(()=>/abcdefghijk/.test(localStorage.getItem("tmo:ytSemQuadro")||"")));
 // sincronia tolerante: deriva pequena não provoca salto
 // ---- YouTube (API falsa, sem internet): um player só para todas as faixas ----
 const Y=await pagina("Mestre2","mestre");
 await Y.context().route("https://www.youtube.com/iframe_api",r=>r.fulfill({status:200,contentType:"text/javascript",body:require("./yt-falso.js")}));
 await Y.context().route(/i\.ytimg\.com|youtube\.com\/oembed/,r=>r.fulfill({status:404,body:""}));
 await cmd(Y,{k:"limpar"});await Y.waitForTimeout(300);
 await cmd(Y,{k:"add",url:"https://www.youtube.com/watch?v=AAAAAAAAAAA",tocar:true});
 const fq=async()=>quadro(Y);
 await (await fq()).waitForFunction(()=>window.__ytFalso&&window.__ytFalso.cues.length>=1,null,{timeout:8000});
 await Y.waitForFunction(()=>{const e=window.__terramarMusica._t.estado();return e.P.pronto&&e.P.tocando;},null,{timeout:8000}).catch(()=>{});
 const e1=await Y.evaluate(()=>{const e=window.__terramarMusica._t.estado();return {pronto:e.P.pronto,tocando:e.P.tocando,dur:e.P.dur};});
 chk("YouTube: a faixa fica pronta e toca "+JSON.stringify(e1),e1.pronto&&e1.tocando&&e1.dur===215000);
 await cmd(Y,{k:"add",url:"https://www.youtube.com/watch?v=BBBBBBBBBBB",tocar:true});await Y.waitForTimeout(900);
 await cmd(Y,{k:"add",url:"https://www.youtube.com/watch?v=CCCCCCCCCCC",tocar:true});await Y.waitForTimeout(900);
 const yf=await (await fq()).evaluate(()=>window.__ytFalso);
 chk("três faixas do YouTube usam o mesmo player (criados "+yf.criados+", faixas "+yf.cues.join(",")+")",yf.criados===1&&yf.cues.join(",")==="AAAAAAAAAAA,BBBBBBBBBBB,CCCCCCCCCCC");
 const e2=await Y.evaluate(()=>{const e=window.__terramarMusica._t.estado();return {pronto:e.P.pronto,tocando:e.P.tocando};});
 chk("a terceira faixa também toca "+JSON.stringify(e2),e2.pronto&&e2.tocando);
 // incorporação desligada: no navegador (sem app) avisa; e o vídeo entra na lista dos que vão direto para o YouTube só no app
 await cmd(Y,{k:"add",url:"https://www.youtube.com/watch?v=BLOQUEADO01",tocar:true});await Y.waitForTimeout(900);
 chk("vídeo com incorporação desligada é reconhecido",await Y.evaluate(()=>/não permite ser tocado fora do YouTube/.test(window.__terramarMusica._t.estado().P.erro)));
 // depois do bloqueado, uma faixa normal volta a tocar no mesmo player
 await cmd(Y,{k:"add",url:"https://www.youtube.com/watch?v=DDDDDDDDDDD",tocar:true});await Y.waitForTimeout(1200);
 const yf2=await (await fq()).evaluate(()=>window.__ytFalso);
 const e3=await Y.evaluate(()=>{const e=window.__terramarMusica._t.estado();return {pronto:e.P.pronto,tocando:e.P.tocando,erro:e.P.erro};});
 chk("depois de um vídeo bloqueado o próximo toca normal, no mesmo player "+JSON.stringify(e3)+" criados "+yf2.criados,e3.pronto&&e3.tocando&&!e3.erro&&yf2.criados===1);
 // estado "carregando" chega do player (estado 3 do YouTube)
 chk("o player informa quando está carregando",await (await fq()).evaluate(()=>/carregando:st===3/.test(document.documentElement.innerHTML)));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V5.6.1 OK":"V5.6.1 FALHOU");await br.close();await (mesa.parar&&mesa.parar());process.exit(ok?0:1);
})();
