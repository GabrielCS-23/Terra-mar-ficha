// v4.15: combate com o relógio + condições do documento "Danos Elementais e Sub-efeitos"
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m415-"));let mesa=criarMesa({pasta:dir});let e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 async function pagina(nome,papel,ctx){
  const c=ctx||await br.newContext({viewport:{width:1440,height:900}});
  if(!ctx) await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>localStorage.getItem("__on")||"{}",gravarOnline:async t=>{localStorage.setItem("__on",t);return true;},gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();p.on("pageerror",x=>erros.push(nome+" "+x.message));
  await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
  await p.evaluate(n=>window.__terramarInst.setState({titulo:false,portal:false,nome:n}),nome);await p.waitForTimeout(400);
  await p.evaluate(([u,cod,sen,n])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen||undefined,nome:n}),[url,e.codigo,papel==="mestre"?e.senha:"",nome]);
  await p.waitForFunction(()=>window.__terramarCliente.estado==="online");await p.waitForTimeout(1200);return p;}
 let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
 const M=await pagina("Mestre","mestre");
 const ctxA=await br.newContext({viewport:{width:1440,height:900}});
 await ctxA.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>localStorage.getItem("__on")||"{}",gravarOnline:async t=>{localStorage.setItem("__on",t);return true;},gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 let A=await pagina("Ana","jogador",ctxA);
 const ini=()=>M.evaluate(()=>window.__terramarCliente.ini);
 const setIni=f=>M.evaluate(f);
 const st=p=>p.evaluate(()=>{const s=window.__terramarInst.state;return {pv:s.pv,pa:s.pa,pvMax:s.pvMax,frio:s.st.frio,parry:s.parryUsed,habs:(s.habs||[]).map(h=>h.cd)};});
 // regras: limiares 1/3/6 e duração = nível
 const regra=await M.evaluate(()=>{const T=window.__terramarCombate;return [1,2,3,5,6,9].map(T.nivelDe).join(",");});
 chk("aplicações 1,2,3,5,6,9 → níveis ("+regra+")",regra==="1,1,2,2,3,3");
 // monta a ordem: Ana + um goblin
 await M.evaluate(()=>window.__terramarPainel.abrir("combate"));await M.waitForTimeout(800);
 const clk=async(txt,esc)=>{await M.evaluate(([t,sc])=>{const b=[...document.querySelectorAll((sc||"#tmo-cb")+" button")].find(x=>x.textContent.trim()===t||x.textContent.trim().startsWith(t));if(!b)throw new Error("sem botão "+t);b.click();},[txt,esc]);await M.waitForTimeout(450);};
 await clk("+ Jogadores");
 await M.fill('#tmo-cb [aria-label="Nome do NPC"]',"Lobo");await M.fill('#tmo-cb [aria-label="PV máximo"]',"500");await M.fill('#tmo-cb [aria-label="PA máximo"]',"50");await M.fill('#tmo-cb [aria-label="Iniciativa"]',"5");
 await clk("Adicionar");
 let I=await ini();chk("Ana e Lobo na ordem",I.itens.length===2);
 // Ana: ácido Lv1 (−30 PA por turno) e frio Lv1 (−5 Frio por turno) — aplica pelo cartão
 const frio0=(await st(A)).frio;
 await M.evaluate(()=>{const C=window.__terramarCliente,i=JSON.parse(JSON.stringify(C.ini));const a=i.itens.find(x=>x.nome==="Ana");a.conds=[{n:"Corrosão",k:"acido",ap:1,lv:1,r:1,d:0,dado:"1d10"},{n:"Congelamento",k:"frio",ap:1,lv:1,r:1,d:0,dado:"1d10"}];const l=i.itens.find(x=>x.nome==="Lobo");l.pa=0;l.conds=[{n:"Paralisia",k:"eletrico",ap:3,lv:2,r:2,d:0,dado:"1d50"},{n:"Envenenamento",k:"veneno",ap:1,lv:1,r:1,d:0,dado:"1d20"}];C.setIni(i);});
 await M.waitForTimeout(900);
 chk("jogador vê as próprias condições na tela",await A.evaluate(()=>{const e=document.getElementById("tmo-cs");return e.className==="on"&&/Corrosão Lv\.1/.test(e.textContent)&&/Congelamento/.test(e.textContent);}));
 await M.screenshot({path:"/tmp/v415-combate.png"});
 await A.screenshot({path:"/tmp/v415-jogador.png"});
 // relógio fora do combate: Passar turno faz as condições andarem
 const a0=await st(A);
 await M.evaluate(()=>window.__terramarCliente.tempoOp("turno"));await M.waitForTimeout(1800);
 const a1=await st(A);I=await ini();
 const lobo=I.itens.find(x=>x.nome==="Lobo"),ana=I.itens.find(x=>x.nome==="Ana");
 chk("ácido tirou ≥30 de PA da Ana ("+a0.pa+"→"+a1.pa+")",a0.pa-a1.pa>=Math.min(a0.pa,30));
 chk("frio baixou o status Frio em 5 ("+frio0+"→"+a1.frio+")",a1.frio===Math.max(0,frio0-5));
 chk("condições de 1 turno acabaram na Ana",!(ana.conds||[]).length);
 chk("Lobo sem armadura ficou atordoado e veneno ×2 tirou PV ("+lobo.pv+")",lobo.pv<500&&(lobo.conds||[]).some(c=>c.k==="eletrico"&&c.r===1&&c.ef==="Atordoado"));
 // Frio zerado: perde 30% do PV e rola 1d2
 await A.evaluate(()=>window.__terramarInst.setState(s=>({st:{...s.st,frio:3},pa:0,pv:100,pvMax:100})));await A.waitForTimeout(1600);
 await M.evaluate(()=>{const C=window.__terramarCliente,i=JSON.parse(JSON.stringify(C.ini));i.itens.find(x=>x.nome==="Ana").conds=[{n:"Congelamento",k:"frio",ap:1,lv:1,r:1,d:0,dado:"1d10"}];C.setIni(i);});await M.waitForTimeout(800);
 await M.evaluate(()=>window.__terramarCliente.tempoOp("turno"));await M.waitForTimeout(1800);
 const a2=await st(A);
 chk("Frio zerou: perde 30% do PV além do dano ("+JSON.stringify(a2)+")",a2.frio===0&&a2.pv<=70&&a2.pv>=60);
 // combate ativo: rodada fecha → relógio passa o turno (habilidades recarregam), sem tique duplo
 await A.evaluate(()=>window.__terramarInst.setState({habs:[{nome:"Golpe",turno:"3 TURNOS",cd:3}],pa:20,pv:100}));await A.waitForTimeout(1500);
 const t0=await M.evaluate(()=>window.__terramarCliente.tempo.turno);
 await clk("Iniciar combate");
 for(let k=0;k<2;k++) await clk("Próximo turno");
 await M.waitForTimeout(1200);
 I=await ini();const t1=await M.evaluate(()=>window.__terramarCliente.tempo.turno);
 chk("rodada 2 começou e o relógio passou um turno ("+t0+"→"+t1+", rodada "+I.rodada+")",I.rodada===2&&t1===t0+1);
 chk("habilidade da Ana andou um passo (3→2)",(await st(A)).habs[0]===2);
 // opção desligada: não passa
 await M.evaluate(()=>{const b=[...document.querySelectorAll("#tmo-cb .op")].find(l=>/Rodada fechada/.test(l.textContent));b.querySelector("input").click();});await M.waitForTimeout(600);
 for(let k=0;k<2;k++) await clk("Próximo turno");
 await M.waitForTimeout(900);
 chk("com a opção desligada o relógio não passa",await M.evaluate(()=>window.__terramarCliente.tempo.turno)===t1&&(await ini()).rodada===3);
 // fim de combate: PA e parry voltam, turno 1, condições somem
 await A.evaluate(()=>window.__terramarInst.setState({pa:2,parryUsed:1}));await A.waitForTimeout(1500);
 await M.evaluate(()=>{const C=window.__terramarCliente,i=JSON.parse(JSON.stringify(C.ini));i.itens.find(x=>x.nome==="Lobo").conds=[{n:"Queimadura",k:"fogo",ap:1,lv:1,r:1,d:0,dado:"1d10"},{n:"Caído",r:0,d:0}];C.setIni(i);});await M.waitForTimeout(800);
 await clk("Fim de combate");await clk("Confirmar fim");await M.waitForTimeout(1500);
 const a3=await st(A);I=await ini();
 chk("fim de combate restaura PA e parry da Ana ("+JSON.stringify(a3)+")",a3.pa===a3.pvMax*0+20&&a3.parry===0);
 chk("fim de combate: turno 1 e combate parado",await M.evaluate(()=>window.__terramarCliente.tempo.turno)===1&&!I.ativa);
 chk("tira condições de combate e mantém as 'até remover'",JSON.stringify(I.itens.find(x=>x.nome==="Lobo").conds.map(c=>c.n))==='["Caído"]');
 // jogador não passa tempo local com a mesa online
 await A.evaluate(()=>window.__terramarInst.setState({habs:[{nome:"Golpe",turno:"3 TURNOS",cd:3}]}));await A.waitForTimeout(400);
 await A.evaluate(()=>window.__terramarInst.passarTempo("turno"));await A.waitForTimeout(400);
 chk("online: botão Tempo da ficha não conta (quem passa é o mestre)",(await st(A)).habs[0]===3);
 // tempo perdido: Ana sai, mestre passa 2 turnos e 1 dia, Ana volta
 await A.waitForTimeout(1200);
 // sai como quem clica em Sair: sem reconexão automática ao reabrir (senão o app volta sozinho e recupera
 // os turnos antes de o teste preparar a ficha, e o setState abaixo apagaria a recuperação)
 await A.evaluate(()=>{const C=window.__terramarCliente;C.desligar();C.cfg.auto=false;window.terramarDesktop.gravarOnline(JSON.stringify(C.cfg));});await A.waitForTimeout(800);await A.close();
 await M.evaluate(()=>window.__terramarCliente.tempoOp("turno"));await M.waitForTimeout(400);
 await M.evaluate(()=>window.__terramarCliente.tempoOp("turno"));await M.waitForTimeout(400);
 A=await (async()=>{const p=await ctxA.newPage();p.on("pageerror",x=>erros.push("Ana2 "+x.message));await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false,habs:[{nome:"Golpe",turno:"3 TURNOS",cd:3}]}));await p.waitForTimeout(500);
   await p.evaluate(([u,cod])=>window.__terramarCliente.conectar({url:u,codigo:cod,nome:"Ana"}),[url,e.codigo]);await p.waitForFunction(()=>window.__terramarCliente.estado==="online");await p.waitForTimeout(1800);return p;})();
 chk("ao voltar, recebe os 2 turnos perdidos (3→1)",(await st(A)).habs[0]===1);
 chk("e um aviso do que perdeu",await A.evaluate(()=>/Enquanto você estava fora/.test(document.body.innerText+JSON.stringify(window.__terramarInst.state.log||""))));
 // reconectar de novo não repete
 await A.evaluate(()=>window.__terramarCliente.desligar());await A.waitForTimeout(600);
 await A.evaluate(([u,cod])=>window.__terramarCliente.conectar({url:u,codigo:cod,nome:"Ana"}),[url,e.codigo]);await A.waitForFunction(()=>window.__terramarCliente.estado==="online");await A.waitForTimeout(1500);
 chk("reconectar sem novidade não aplica de novo",(await st(A)).habs[0]===1);
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.15 OK":"V4.15 FALHOU");await br.close();mesa.parar();process.exit(ok?0:1);
})();
