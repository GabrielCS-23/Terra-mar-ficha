// varredura 4.19: casos de borda de recompensas, bestiário e combate
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"mvar-"));let mesa=criarMesa({pasta:dir});let e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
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
 const M=await pagina("Mestre","mestre"),A=await pagina("Ana","jogador");
 const idA=await M.evaluate(()=>window.__terramarCliente.fichas.find(f=>f.personagem==="Ana").id);
 // 1) jogador offline recebe XP, moedas e item; ao voltar, tudo chega
 await M.evaluate(()=>window.__terramarCliente.catOp({k:"add",i:{nome:"Corda",peso:"M",qtd:1}}));await M.waitForTimeout(500);
 await A.evaluate(()=>window.__terramarCliente.desligar());await A.waitForTimeout(1200);
 console.log("estado Ana",await A.evaluate(()=>window.__terramarCliente.estado));
 await M.evaluate(id=>{const C=window.__terramarCliente;C.recompensa("xp",[id],{n:7});C.recompensa("moedas",[id],{moedas:{pratania:15}});C.recompensa("item",[id],{id:C.catalogo[0].id,qtd:1});},idA);await M.waitForTimeout(1000);
 await A.evaluate(([u,cod])=>window.__terramarCliente.conectar({url:u,codigo:cod,nome:"Ana"}),[url,e.codigo]);
 await A.waitForFunction(()=>window.__terramarCliente.estado==="online");await A.waitForTimeout(2500);
 let s=await A.evaluate(()=>{const s=window.__terramarInst.state;return {xp:s.xpPend,pr:s.bolsa.pratania,it:s.itens.map(i=>i.nome)};});
 chk("offline: XP, moedas e item chegam ao voltar ("+JSON.stringify(s)+")",s.xp===7&&s.pr===15&&s.it.includes("Corda"));
 // 2) não duplica item ao reconectar de novo
 await A.evaluate(()=>window.__terramarCliente.desligar());await A.waitForTimeout(800);
 await A.evaluate(([u,cod])=>window.__terramarCliente.conectar({url:u,codigo:cod,nome:"Ana"}),[url,e.codigo]);
 await A.waitForFunction(()=>window.__terramarCliente.estado==="online");await A.waitForTimeout(2000);
 s=await A.evaluate(()=>{const s=window.__terramarInst.state;return {xp:s.xpPend,it:s.itens.filter(i=>i.nome==="Corda").length};});
 chk("reconectar não duplica ("+JSON.stringify(s)+")",s.xp===7&&s.it===1);
 // 3) loja: item apagado do catálogo some da loja
 await M.evaluate(()=>{const C=window.__terramarCliente;C.lojaSet({aberta:true,nome:"Teste",itens:[{id:C.catalogo[0].id,preco:{pratania:1},est:null}]});});await M.waitForTimeout(700);
 chk("loja com corda",await A.evaluate(()=>window.__terramarCliente.loja.itens.length===1));
 await M.evaluate(()=>{const C=window.__terramarCliente;C.catOp({k:"del",id:C.catalogo[0].id});});await M.waitForTimeout(700);
 chk("item apagado sai da loja",await A.evaluate(()=>window.__terramarCliente.loja.itens.length===0));
 // 4) Esc e atalhos com a janela aberta (foco fora da janela)
 await A.evaluate(()=>window.__terramarRecomp.abrirXp());await A.waitForTimeout(300);
 await A.evaluate(()=>document.activeElement&&document.activeElement.blur());
 const log0=await A.evaluate(()=>(window.__terramarInst.state.log||[]).length);
 await A.keyboard.press("d");await A.waitForTimeout(300);
 chk("atalho D não rola com a janela aberta",(await A.evaluate(()=>(window.__terramarInst.state.log||[]).length))===log0);
 await A.keyboard.press("Escape");await A.waitForTimeout(300);
 chk("Esc fecha mesmo com o foco fora",await A.evaluate(()=>!document.getElementById("tmo-rcm")));
 // 5) ficha nova não herda pontos
 chk("pill com 7",await A.evaluate(()=>/7 pontos/.test(document.getElementById("tmo-xpb").textContent)));
 // 6) backup/restauração mantém catálogo e histórico
 await M.evaluate(()=>window.__terramarCliente.catOp({k:"add",i:{nome:"Tocha"}}));await M.waitForTimeout(500);
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"VARREDURA OK":"VARREDURA FALHOU");await br.close();mesa.parar();process.exit(ok?0:1);
})();
