// 5.6.3: sessão longa — mestre + 3 jogadores no PC + 1 no celular jogando por N minutos (padrão 20).
// Mede memória, nós da página, ouvintes de evento e tempo de resposta ao longo da sessão e acusa vazamentos.
// uso: node sessao-longa.js [minutos]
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
 const J=[];for(const n of ["Ana","Bruno","Caio"]) J.push(await pagina(n,"jogador"));
 J.push(await pagina("Lia","jogador",true));
 const NOMES=["Mestre","Ana","Bruno","Caio","Lia (celular)"];
 const cdp=await Promise.all([M,...J].map(p=>p.context().newCDPSession(p)));
 await Promise.all(cdp.map(s=>s.send("Performance.enable")));
 await M.evaluate(()=>{const C=window.__terramarCliente;C.bestOp({k:"add",b:{nome:"Lobo",pv:40,pa:5,rol:"pub",subs:["anemia"],cat:2,ataques:[{nome:"Mordida",formula:"1d8+2",tipo:"sangue",ap:3}],habs:[{nome:"Uivo",rec:"2 TURNOS"}]}});});
 await M.waitForTimeout(800);
 const MIN=+process.argv[2]||20;
 // mede sempre na mesma situação: painel do mestre fechado, janelas fechadas e todos na aba Identidade
 const medir=async()=>{await M.evaluate(()=>window.__terramarPainel&&window.__terramarPainel.fechar()).catch(()=>{});
   for(const p of [M,...J]){await p.keyboard.press("Escape").catch(()=>{});await p.evaluate(()=>window.__terramarInst.setState({tab:"identidade",aberto:null,roll:null})).catch(()=>{});}
   await M.waitForTimeout(1500);return medir1();};
 const medir1=async()=>Promise.all([M,...J].map(async(p,k)=>{
   const s=cdp[k];await s.send("HeapProfiler.collectGarbage").catch(()=>{});await p.waitForTimeout(150);
   const h=await s.send("Runtime.getHeapUsage");const d=await s.send("Memory.getDOMCounters");
   const resp=await p.evaluate(()=>new Promise(ok=>{const I=window.__terramarInst,t0=performance.now(),abas=["atributos","status","identidade"];let i=0;
     const vai=()=>{if(i>=abas.length){ok((performance.now()-t0)/abas.length);return;}I.setState({tab:abas[i++]},()=>requestAnimationFrame(()=>setTimeout(vai,0)));};vai();}));
   const t=await p.evaluate(()=>({intervalos:(window.__tmIntervalos||0)}));
   return {heap:h.usedSize/1048576,nos:d.nodes,ouvintes:d.jsEventListeners,resp};}));
 const amostras=[];const marca=async(min)=>{const m=await medir();amostras.push({min,m,srv:process.memoryUsage().heapUsed/1048576});
   console.log("min "+min.toFixed(1).padStart(5)+" | servidor "+(process.memoryUsage().heapUsed/1048576).toFixed(1)+" MB | "+m.map((x,k)=>NOMES[k]+": "+x.heap.toFixed(1)+"MB "+x.nos+"nós "+x.ouvintes+"ouv "+x.resp.toFixed(0)+"ms").join(" · "));};
 const secoes=["jogadores","combate","bestiario","recompensas","diario","clima","musica","deuses","classes","mostrar","chat"];
 const PROIBIDO=/Parar a mesa|Remover|Desconectar|Restaurar|Voltar à ficha|Encerrar sessão|Confirmar|Apagar|Fim de combate|Limpar|Zerar|↺|Fechar loja|Exportar|Arquivo/;
 let acoes=0;const t0=Date.now();let proxima=0;
 for(let it=0;;it++){
  const min=(Date.now()-t0)/60000; if(min>=proxima){ await marca(min); proxima+=MIN/8; } if(min>=MIN) break;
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
 }

 // análise: compara o começo (depois do aquecimento) com o fim
 // o menor valor das 3 primeiras amostras depois do aquecimento contra o menor das 3 últimas:
 // uma janela cheia aberta (diário com 300 linhas) sobe muito um instante só; um vazamento sobe também o piso
 const med=(lista,f)=>Math.min.apply(null,lista.map(f));
 const ini=amostras.slice(1,4), fim=amostras.slice(-3);
 const resumo=l=>({srv:med(l,s=>s.srv),m:l[0].m.map((_,k)=>({heap:med(l,s=>s.m[k].heap),nos:med(l,s=>s.m[k].nos),ouvintes:med(l,s=>s.m[k].ouvintes),resp:med(l,s=>s.m[k].resp)}))});
 const a=resumo(ini), z=resumo(fim), prob=[];
 const est=await Promise.all([M,...J].map(p=>p.evaluate(()=>window.__terramarCliente.estado)));
 if(!est.every(s=>s==="online")) prob.push("alguém caiu da mesa: "+JSON.stringify(est));
 z.m.forEach((x,k)=>{const y=a.m[k];
   if(x.heap>y.heap*1.5+8) prob.push(NOMES[k]+": memória cresceu "+y.heap.toFixed(1)+" → "+x.heap.toFixed(1)+" MB");
   if(x.nos>y.nos*1.5+3000) prob.push(NOMES[k]+": nós da página cresceram "+y.nos+" → "+x.nos);
   if(x.ouvintes>y.ouvintes*1.3+200) prob.push(NOMES[k]+": ouvintes de evento cresceram "+y.ouvintes+" → "+x.ouvintes);
   if(x.resp>Math.max(y.resp*2.5,250)) prob.push(NOMES[k]+": troca de aba ficou lenta "+y.resp.toFixed(0)+" → "+x.resp.toFixed(0)+" ms");});
 if(z.srv>a.srv*1.6+20) prob.push("servidor da mesa: memória cresceu "+a.srv.toFixed(1)+" → "+z.srv.toFixed(1)+" MB");
 console.log("ações:",acoes,"em",MIN,"min");
 const todos=[...new Set(erros)].slice(0,15).concat(prob);
 console.log(todos.length?"PROBLEMAS:\n"+todos.join("\n"):"SESSÃO LONGA LIMPA");
 fs.writeFileSync(path.join(os.tmpdir(),"sessao-longa.json"),JSON.stringify(amostras));
 await br.close();mesa.parar();process.exit(todos.length?1:0);
})();
