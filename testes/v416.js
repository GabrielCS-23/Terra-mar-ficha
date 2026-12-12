// v4.16: Grupo no Painel do Mestre — cartões, ações em grupo e pedir teste
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m416-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 async function pagina(nome,papel){
  const c=await br.newContext({viewport:{width:1440,height:900}});
  await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();p.on("pageerror",x=>erros.push(nome+" "+x.message));
  await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
  await p.evaluate(n=>window.__terramarInst.setState({titulo:false,portal:false,nome:n}),nome);await p.waitForTimeout(400);
  await p.evaluate(([u,cod,sen,n])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen||undefined,nome:n}),[url,e.codigo,papel==="mestre"?e.senha:"",nome]);
  await p.waitForFunction(()=>window.__terramarCliente.estado==="online");await p.waitForTimeout(1200);return p;}
 let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
 const M=await pagina("Mestre","mestre"),A=await pagina("Ana","jogador"),B=await pagina("Bia","jogador");
 await A.evaluate(()=>window.__terramarInst.setState(s=>({habs:[{nome:"Golpe",turno:"2 TURNOS",cd:2},{nome:"Grito",turno:"1 DIA",cd:0}],attrs:{...s.attrs,[Object.keys(s.attrs)[0]]:50}})));
 await M.waitForTimeout(1800);
 await M.evaluate(()=>window.__terramarPainel.abrir("jogadores"));await M.waitForTimeout(900);
 const st=p=>p.evaluate(()=>{const s=window.__terramarInst.state;return {pv:s.pv,pa:s.pa,parry:s.parryUsed};});
 chk("Grupo mostra cartões dos dois jogadores em grade",await M.evaluate(()=>document.querySelectorAll("#tmo-gp .tmo-card").length===2&&getComputedStyle(document.querySelector("#tmo-gp .gpl")).display==="grid"));
 chk("cartão mostra habilidades prontas e em recarga",await M.evaluate(()=>{const c=[...document.querySelectorAll("#tmo-gp .tmo-card")].find(c=>/Ana/.test(c.textContent));return /1 pronta · 1 em recarga/.test(c.textContent)&&/Golpe/.test(c.textContent);}));
 chk("cabeçalho conta jogadores online",await M.evaluate(()=>/2 jogadores · 2 online/.test(document.querySelector("#tmo-gp .gph").textContent)));
 // marcar clicando no cartão
 const clicaCard=n=>M.evaluate(n=>[...document.querySelectorAll("#tmo-gp .tmo-card")].find(c=>c.querySelector(".tmo-ci b").textContent===n).querySelector(".tmo-ci").click(),n);
 await clicaCard("Ana");await M.waitForTimeout(200);
 chk("clicar no cartão marca",await M.evaluate(()=>document.querySelectorAll("#tmo-gp .tmo-card.sel").length===1&&/1 marcado/.test(document.querySelector("#tmo-gp .apn").textContent)));
 await clicaCard("Ana");await M.waitForTimeout(200);
 chk("clicar de novo desmarca",await M.evaluate(()=>!document.querySelectorAll("#tmo-gp .tmo-card.sel").length));
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-gp .gph .chip")].find(b=>b.textContent==="Todos").click());await M.waitForTimeout(200);
 chk("Todos marca os dois",await M.evaluate(()=>document.querySelectorAll("#tmo-gp .tmo-card.sel").length===2));
 // dano em grupo (PA→PV) com aviso na ficha
 await M.fill('#tmo-gp [aria-label="Valor de dano ou cura do grupo"]',"25");
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-gp .acoes button")].find(b=>/^Dano/.test(b.textContent)).click());await M.waitForTimeout(1500);
 let a=await st(A),b=await st(B);
 chk("dano 25 nos dois: PA 20→0 e PV 30→25 ("+JSON.stringify([a,b])+")",a.pa===0&&a.pv===25&&b.pa===0&&b.pv===25);
 chk("jogador recebe aviso do dano",await A.evaluate(()=>/Mestre: −25/.test(JSON.stringify(window.__terramarInst.state.log||"")+document.body.innerText)));
 // cura
 await M.fill('#tmo-gp [aria-label="Valor de dano ou cura do grupo"]',"3");
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-gp .acoes button")].find(b=>/^Cura/.test(b.textContent)).click());await M.waitForTimeout(1500);
 a=await st(A);chk("cura 3 no PV",a.pv===28);
 // restaurar PA e parry
 await A.evaluate(()=>window.__terramarInst.setState({parryUsed:1}));await A.waitForTimeout(1200);
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-gp .acoes button")].find(b=>/Restaurar PA/.test(b.textContent)).click());await M.waitForTimeout(1500);
 a=await st(A);chk("restaurar PA e parry ("+JSON.stringify(a)+")",a.pa===20&&a.parry===0);
 // condição elemental em grupo (entra na ordem de combate)
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-gp .acoes button")].find(b=>b.textContent.includes("Fogo")).click());
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-gp .acoes button")].find(b=>b.textContent==="+3").click());
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-gp .acoes button")].find(b=>b.textContent==="Só condição").click());await M.waitForTimeout(1200);
 const I=await M.evaluate(()=>window.__terramarCliente.ini);
 chk("Só condição põe Queimadura Lv2 nos dois (na ordem)",I.itens.filter(i=>i.tipo==="jogador").length===2&&I.itens.every(i=>i.conds.some(c=>c.k==="fogo"&&c.lv===2)));
 chk("cartão do grupo mostra a condição",await M.evaluate(()=>/Queimadura Lv\.2/.test(document.querySelector("#tmo-gp .gpl").textContent)));
 chk("jogador vê a condição",await A.evaluate(()=>/Queimadura Lv\.2/.test(document.getElementById("tmo-cs").textContent)));
 // aviso
 await M.fill('#tmo-gp [aria-label="Aviso para os marcados"]',"Vocês ouvem passos");
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-gp .acoes button")].find(b=>b.textContent==="Avisar").click());await M.waitForTimeout(1000);
 chk("aviso chega aos marcados",await B.evaluate(()=>/Vocês ouvem passos/.test(JSON.stringify(window.__terramarInst.state.log||"")+document.body.innerText)));
 // pedir teste só à Ana
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-gp .gph .chip")].find(b=>b.textContent==="Limpar").click());await clicaCard("Ana");await clicaCard("Bia");await clicaCard("Bia");await M.waitForTimeout(200);
 await M.fill('#tmo-gp [aria-label="Dificuldade do teste"]',"5");
 const attr=await M.evaluate(()=>document.querySelector('#tmo-gp [aria-label="Atributo do teste"]').value);
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-gp .teste button")].find(b=>/Pedir teste/.test(b.textContent)).click());await M.waitForTimeout(1000);
 chk("Ana recebe o cartão do teste (sem a CD)",await A.evaluate(a=>{const c=document.getElementById("tmo-ts");return !!c&&c.textContent.includes("Teste de "+a)&&!/CD|5\b/.test(c.querySelector("p").textContent);},attr));
 chk("Bia não recebe",await B.evaluate(()=>!document.getElementById("tmo-ts")));
 chk("mestre vê 'esperando'",await M.evaluate(()=>/esperando/.test(document.querySelector("#tmo-gp .tres").textContent)));
 await A.evaluate(()=>document.querySelector("#tmo-ts button").click());await M.waitForTimeout(1200);
 const res=await M.evaluate(()=>window.__terramarCliente.teste);const ra=res&&Object.values(res.res)[0];
 chk("resultado volta com o modificador (atributo 50 = +10)",!!ra&&ra.total===ra.nat+10);
 chk("mestre vê passou/falhou",await M.evaluate(()=>/passou|falhou/.test(document.querySelector("#tmo-gp .tres").textContent)&&/1 de 1 rolaram/.test(document.querySelector("#tmo-gp .tres").textContent)));
 chk("jogador vê o resultado no cartão",await A.evaluate(()=>{const c=document.getElementById("tmo-ts");return !!c&&/Resultado enviado/.test(c.textContent);}));
 await M.screenshot({path:"/tmp/v416-grupo.png"});
 await A.screenshot({path:"/tmp/v416-teste.png"});
 // jogador não pode pedir teste nem mandar ação
 await B.evaluate(()=>{const C=window.__terramarCliente;C.papel="mestre";C.acao("aviso",[C.id],{txt:"hack"});C.papel="jogador";});await B.waitForTimeout(600);
 chk("jogador não manda ações de mestre",await B.evaluate(()=>!/hack/.test(JSON.stringify(window.__terramarInst.state.log||"")+document.body.innerText)));
 // encerrar teste
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-gp .teste button")].find(b=>/Encerrar teste/.test(b.textContent)).click());await M.waitForTimeout(800);
 chk("encerrar teste limpa",await M.evaluate(()=>window.__terramarCliente.teste===null&&/Os jogadores recebem/.test(document.querySelector("#tmo-gp .tres").textContent)));
 // botões antigos do cartão ainda funcionam (+ no PV, travar)
 await M.evaluate(()=>{const c=[...document.querySelectorAll("#tmo-gp .tmo-card")].find(c=>/Bia/.test(c.textContent));[...c.querySelectorAll(".tmo-q")].find(b=>b.textContent==="−").click();});await M.waitForTimeout(1200);
 chk("− no cartão tira 1 PV (28→27)",(await st(B)).pv===27);
 chk("clicar em botão do cartão não marca o cartão",await M.evaluate(()=>{const c=[...document.querySelectorAll("#tmo-gp .tmo-card")].find(c=>/Bia/.test(c.textContent));return !c.classList.contains("sel");}));
 // painel pequeno continua com a lista simples
 await M.evaluate(()=>window.__terramarPainel.fechar());await M.click("#tmo-b");await M.waitForTimeout(600);
 await M.evaluate(()=>[...document.querySelectorAll(".tmo-tab")].find(b=>b.textContent==="Jogadores").click());await M.waitForTimeout(500);
 chk("painel pequeno: Jogadores simples (sem grade e sem ações)",await M.evaluate(()=>!document.getElementById("tmo-gp")&&document.querySelectorAll("#tmo-lista .tmo-card").length===2&&getComputedStyle(document.querySelector("#tmo-lista .tmo-ext")).display==="none"));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.16 OK":"V4.16 FALHOU");await br.close();mesa.parar();process.exit(ok?0:1);
})();
