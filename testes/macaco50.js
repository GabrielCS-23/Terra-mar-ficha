// 5.0: teste longo com a mesa cheia — mestre + 5 jogadores no PC + 1 no celular, ações aleatórias de todos ao mesmo tempo
const {chromium,devices}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
let seed=50500;const rnd=()=>(seed=(seed*1664525+1013904223)%4294967296)/4294967296;const pick=a=>a[Math.floor(rnd()*a.length)];
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"mac50-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 async function pagina(nome,papel,cel){
  const c=await br.newContext(cel?{...devices["iPhone 12"]}:{viewport:{width:1280,height:760}});
  if(!cel) await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();p.on("pageerror",x=>erros.push(nome+": "+x.message+" @ "+String(x.stack||"").split("\n").slice(1,4).join(" | ")));p.on("dialog",d=>d.accept().catch(()=>{}));p.on("filechooser",fc=>fc.setFiles([]).catch(()=>{}));
  await p.goto(cel?"http://"+url+"/?codigo="+e.codigo:"file://"+__dirname+"/../app/ficha.html");
  await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente,null,{timeout:30000});
  await p.evaluate(n=>window.__terramarInst.setState({titulo:false,portal:false,nome:n}),nome);await p.waitForTimeout(300);
  await p.evaluate(([u,cod,sen,n])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen||undefined,nome:n}),[url,e.codigo,papel==="mestre"?e.senha:"",nome]);
  await p.waitForFunction(()=>window.__terramarCliente.estado==="online",null,{timeout:20000});p.setDefaultTimeout(800);return p;}
 const M=await pagina("Mestre","mestre");
 const J=[];for(const n of ["Ana","Bruno","Caio","Duda","Eli"]) J.push(await pagina(n,"jogador"));
 J.push(await pagina("Lia","jogador",true));
 console.log("mesa cheia: mestre + "+J.length+" jogadores");
 await M.evaluate(()=>{const C=window.__terramarCliente;C.bestOp({k:"add",b:{nome:"Lobo",pv:40,pa:5,rol:"pub",subs:["anemia"],cat:2,ataques:[{nome:"Mordida",formula:"1d8+2",tipo:"sangue",ap:3}],habs:[{nome:"Uivo",rec:"2 TURNOS"}]}});C.catOp({k:"add",i:{nome:"Poção",qtd:1,preco:{septins:2}}});C.diarioOp({k:"abrir",nome:"Teste de carga"});});
 await M.waitForTimeout(800);
 const secoes=["jogadores","combate","bestiario","recompensas","diario","clima","musica","deuses","classes","mostrar","chat"];
 const PROIBIDO=/Parar a mesa|Remover|Desconectar|Restaurar|Voltar à ficha|Encerrar sessão|Confirmar|Apagar|Fim de combate|Limpar|Zerar|↺|Fechar loja|Exportar|Arquivo/;
 let acoes=0;const t0=Date.now();
 for(let it=0;it<700;it++){
  const tarefas=[];
  // mestre
  tarefas.push((async()=>{
   const k=rnd();
   try{
    if(k<0.35){ await M.evaluate(s=>window.__terramarPainel.abrir(s),pick(secoes)); await M.waitForTimeout(120);
      const n=await M.locator("#tmo-p button:visible").count(); if(n){ const b=M.locator("#tmo-p button:visible").nth(Math.floor(rnd()*n)); const tx=(await b.textContent({timeout:300}))||""; if(!PROIBIDO.test(tx)) await b.click({timeout:400,force:true,noWaitAfter:true}); } }
    else if(k<0.5){ await M.evaluate(()=>{const C=window.__terramarCliente,b=C.bestiario[0];if(!b)return;const i=JSON.parse(JSON.stringify(C.ini));if(i.itens.length<12){i.itens.push({id:"n"+Math.random().toString(36).slice(2,8),nome:"Lobo "+(i.itens.length+1),valor:10,tipo:"npc",eq:"inimigo",pv:40,pvMax:40,pa:5,paMax:5,mod:b.id,cds:{},conds:[]});}i.ativa=true;C.setIni(i);}); }
    else if(k<0.6){ await M.evaluate(()=>window.__terramarCliente.tempoOp("turno")); }
    else if(k<0.7){ await M.evaluate(()=>{const C=window.__terramarCliente,ids=C.fichas.map(f=>f.id);C.recompensa(Math.random()<.5?"xp":"moedas",ids.slice(0,1+Math.floor(Math.random()*ids.length)),{n:3,moedas:{septins:5}});}); }
    else if(k<0.78){ await M.evaluate(()=>window.__terramarCliente.diarioOp({k:"nota",txt:"nota "+Date.now()})); }
    else if(k<0.86){ await M.evaluate(()=>{const C=window.__terramarCliente;C.climaOp(Math.random()<.5?{k:"som",id:["trovao","bau","espada"][Math.floor(Math.random()*3)]}:{k:"amb",amb:Math.random()<.5?{chuva:0.5}:{}});}); }
    else if(k<0.92){ await M.evaluate(()=>{const C=window.__terramarCliente;C.lojaSet({aberta:Math.random()<.7,nome:"Mercado",itens:C.catalogo.map(i=>({id:i.id,preco:{septins:2},est:null}))});}); }
    else { await M.evaluate(()=>{const C=window.__terramarCliente,ids=C.fichas.map(f=>f.id);if(ids.length)C.acao("teste",ids,{attr:"Força",cd:12});}); }
    acoes++;
   }catch(x){}
  })());
  // jogadores
  for(const p of J){ tarefas.push((async()=>{
   const k=rnd();
   try{
    if(k<0.3) await p.evaluate(()=>window.__terramarInst.testeAtributo(["Força","Destreza","Percepção"][Math.floor(Math.random()*3)]));
    else if(k<0.45) await p.evaluate(()=>window.__terramarInst.setState(s=>({pv:Math.max(0,Math.min(s.pvMax,s.pv+(Math.random()<.5?-3:2)))})));
    else if(k<0.55) await p.evaluate(()=>window.__terramarCliente.falar("oi "+Math.floor(Math.random()*100)));
    else if(k<0.62) await p.evaluate(()=>{const C=window.__terramarCliente;if(C.loja&&C.loja.aberta&&C.loja.itens[0])C.comprar(C.loja.itens[0].id,1);});
    else if(k<0.7) await p.evaluate(()=>{const b=document.querySelector("#tmo-ts button");if(b)b.click();});
    else if(k<0.78) await p.evaluate(()=>{const x=document.getElementById("tmo-xpb");if(x&&x.classList.contains("on")){x.click();const m=document.querySelector('#tmo-rcm [aria-label="Pôr um ponto em Força"]');if(m){m.click();const ok=[...document.querySelectorAll("#tmo-rcm button")].find(b=>b.textContent==="Confirmar");ok&&!ok.disabled&&ok.click();}}});
    else if(k<0.86) await p.evaluate(()=>window.__terramarInst.setState({tab:["identidade","atributos","status","combate","habilidades","inventario"][Math.floor(Math.random()*6)]}));
    else { const n=await p.locator("button:visible").count(); if(n){ const b=p.locator("button:visible").nth(Math.floor(rnd()*n)); const tx=(await b.textContent({timeout:300}))||""; if(!/Voltar ao início|Estante|Desconectar|Resetar|Apagar/.test(tx)) await b.click({timeout:400,force:true,noWaitAfter:true}); await p.keyboard.press("Escape"); } }
    acoes++;
   }catch(x){}
  })()); }
  await Promise.all(tarefas);
  if(it%100===0) console.log("rodada",it,"ações",acoes,Math.round((Date.now()-t0)/1000)+"s");
 }
 await M.waitForTimeout(2500);
 const est=await Promise.all([M,...J].map(p=>p.evaluate(()=>({e:window.__terramarCliente.estado,pv:window.__terramarInst.state.pv,pa:window.__terramarInst.state.pa}))));
 const fichas=await M.evaluate(()=>window.__terramarCliente.fichas.map(f=>f.personagem));
 const dia=await M.evaluate(()=>window.__terramarCliente.diario.entradas.length);
 const prob=[];
 if(!est.every(s=>s.e==="online")) prob.push("alguém caiu da mesa: "+JSON.stringify(est.map(s=>s.e)));
 if(!est.every(s=>Number.isFinite(s.pv)&&s.pv>=0&&Number.isFinite(s.pa)&&s.pa>=0)) prob.push("PV/PA inválido: "+JSON.stringify(est));
 if(fichas.length!==6) prob.push("fichas na mesa: "+fichas.join(","));
 if(dia<100) prob.push("diário com poucas linhas: "+dia);
 console.log("ações:",acoes,"· diário:",dia,"linhas · fichas:",fichas.join(", "),"·",Math.round((Date.now()-t0)/1000)+"s");
 const todos=[...new Set(erros)].concat(prob);
 console.log(todos.length?"PROBLEMAS:\n"+todos.slice(0,20).join("\n"):"MESA CHEIA LIMPA");
 await br.close();mesa.parar();process.exit(todos.length?1:0);
})();
