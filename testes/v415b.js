// v4.15.1: aba Combate — cada função funciona e nada recarrega a aba inteira
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m415b-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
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
 await M.evaluate(()=>window.__terramarPainel.abrir("combate"));await M.waitForTimeout(800);
 const ini=()=>M.evaluate(()=>window.__terramarCliente.ini);
 const btn=async(txt,esc)=>{await M.evaluate(([t,sc])=>{const b=[...document.querySelectorAll((sc||"#tmo-cb")+" button")].find(x=>x.textContent.trim()===t||x.textContent.trim().startsWith(t));if(!b)throw new Error("sem botão "+t);b.click();},[txt,esc]);await M.waitForTimeout(350);};
 const card=(nome)=>M.evaluateHandle(n=>[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent===n),nome);
 // marca o painel para saber se foi recriado
 const marcaDom=()=>M.evaluate(()=>{document.getElementById("tmo-cb").dataset.t="x";document.querySelector("#tmo-cb .acoes").dataset.t="x";});
 const mesmoDom=()=>M.evaluate(()=>{const c=document.getElementById("tmo-cb");return !!c&&c.dataset.t==="x"&&document.querySelector("#tmo-cb .acoes").dataset.t==="x";});
 await btn("+ Jogadores");
 chk("+ Jogadores põe Ana e Bia",(await ini()).itens.length===2);
 await btn("+ Jogadores");chk("+ Jogadores de novo não duplica",(await ini()).itens.length===2);
 await M.fill('#tmo-cb [aria-label="Nome do NPC"]',"Goblin");await M.fill('#tmo-cb [aria-label="Quantidade"]',"2");await M.fill('#tmo-cb [aria-label="PV máximo"]',"20");await M.fill('#tmo-cb [aria-label="PA máximo"]',"5");
 await btn("Inimigo","#tmo-cb .sec:not(.acoes)");
 await M.press('#tmo-cb [aria-label="Nome do NPC"]',"Enter");await M.waitForTimeout(500);
 let I=await ini();chk("Enter no nome adiciona 2 goblins",I.itens.filter(i=>/^Goblin \d$/.test(i.nome)).length===2);
 await marcaDom();
 // seleção: clique no cartão marca e desmarca, sem recriar a aba
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Goblin 1").querySelector(".vit").click());await M.waitForTimeout(200);
 chk("clicar no cartão marca",await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Goblin 1");return r.classList.contains("sel")&&r.querySelector(".sl").checked&&/Goblin 1/.test(document.querySelector("#tmo-cb .alv").textContent);}));
 chk("marcar não recria a aba",await mesmoDom());
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Goblin 1").querySelector(".vit").click());await M.waitForTimeout(200);
 chk("clicar de novo desmarca",await M.evaluate(()=>!document.querySelector("#tmo-cb .row.card.sel")&&/Nenhum alvo/.test(document.querySelector("#tmo-cb .alv").textContent)));
 // caixinha também
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Ana").querySelector(".sl").click());await M.waitForTimeout(200);
 chk("caixinha marca",await M.evaluate(()=>document.querySelectorAll("#tmo-cb .row.card.sel").length===1));
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Ana").querySelector(".sl").click());await M.waitForTimeout(200);
 chk("caixinha desmarca",await M.evaluate(()=>!document.querySelectorAll("#tmo-cb .row.card.sel").length));
 // atalhos de marcar + desmarcar pelo × do alvo
 await btn("Inimigos","#tmo-cb .acoes");
 chk("Marcar inimigos",await M.evaluate(()=>document.querySelectorAll("#tmo-cb .row.card.sel").length===2&&/2 marcados/.test(document.querySelector("#tmo-cb .apn").textContent)));
 await M.evaluate(()=>document.querySelector('#tmo-cb .alv [aria-label="Desmarcar Goblin 2"]').click());await M.waitForTimeout(200);
 chk("× no alvo desmarca",await M.evaluate(()=>document.querySelectorAll("#tmo-cb .row.card.sel").length===1)&&/Dano · 1/.test(await M.evaluate(()=>document.querySelector("#tmo-cb .acoes .btns").textContent)));
 await btn("Jogadores","#tmo-cb .acoes");chk("Marcar jogadores (troca a seleção)",await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb .row.card.sel .nm b")].map(b=>b.textContent).sort().join()==="Ana,Bia"));
 await btn("Todos","#tmo-cb .acoes");chk("Marcar todos",await M.evaluate(()=>document.querySelectorAll("#tmo-cb .row.card.sel").length===4));
 await btn("Limpar","#tmo-cb .acoes");chk("Limpar desmarca",await M.evaluate(()=>!document.querySelectorAll("#tmo-cb .row.card.sel").length));
 chk("nada disso recriou a aba",await mesmoDom());
 // escolhas do painel trocam no lugar
 await btn("PV","#tmo-cb .acoes");chk("Barra PV marcada",await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb .acoes .chip.on")].some(b=>b.textContent==="PV")));
 await btn("PA → PV","#tmo-cb .acoes");
 await btn("🔥 Fogo","#tmo-cb .acoes");chk("Tipo Fogo mostra aplicações e tabela",await M.evaluate(()=>document.querySelector("#tmo-cb .inf").style.display!=="none"&&/1d80/.test(document.querySelector("#tmo-cb .inf").textContent)));
 await btn("⚔ Físico","#tmo-cb .acoes");chk("voltar para Físico esconde aplicações e trava Só condição",await M.evaluate(()=>document.querySelector("#tmo-cb .inf").style.display==="none"&&[...document.querySelectorAll("#tmo-cb .acoes button")].find(b=>b.textContent==="Só condição").disabled));
 chk("trocar opções não recria a aba",await mesmoDom());
 // dano em lote (PA→PV)
 await btn("Inimigos","#tmo-cb .acoes");await M.fill('#tmo-cb [aria-label="Valor ou dados de dano e cura"]',"8");await btn("Dano ·");
 I=await ini();chk("dano 8: PA 5 absorve, 3 no PV",I.itens.filter(i=>i.nome.startsWith("Goblin")).every(g=>g.pa===0&&g.pv===17));
 chk("seleção continua depois do dano",await M.evaluate(()=>document.querySelectorAll("#tmo-cb .row.card.sel").length===2));
 await btn("Cura ·");I=await ini();chk("cura 8 (até o máximo)",I.itens.filter(i=>i.nome.startsWith("Goblin")).every(g=>g.pv===20));
 // Enter e Shift+Enter no valor
 await M.fill('#tmo-cb [aria-label="Valor ou dados de dano e cura"]',"4");await M.press('#tmo-cb [aria-label="Valor ou dados de dano e cura"]',"Enter");await M.waitForTimeout(300);
 I=await ini();chk("Enter aplica dano",I.itens.filter(i=>i.nome.startsWith("Goblin")).every(g=>g.pv===16));
 await M.press('#tmo-cb [aria-label="Valor ou dados de dano e cura"]',"Shift+Enter");await M.waitForTimeout(300);
 I=await ini();chk("Shift+Enter cura",I.itens.filter(i=>i.nome.startsWith("Goblin")).every(g=>g.pv===20));
 // condição por elemento, só condição, limpar
 await btn("🧪","#tmo-cb .acoes").catch(()=>{});
 await btn("☣ Ácido","#tmo-cb .acoes");await btn("+3","#tmo-cb .acoes");await btn("Só condição");
 I=await ini();chk("Só condição: Corrosão Lv2",I.itens.filter(i=>i.nome.startsWith("Goblin")).every(g=>g.conds.length===1&&g.conds[0].k==="acido"&&g.conds[0].lv===2));
 await btn("Limpar condições");I=await ini();chk("Limpar condições",I.itens.every(i=>!(i.conds||[]).length));
 // condição livre
 await M.selectOption('#tmo-cb [aria-label="Condição livre"]',"Caído");await M.fill('#tmo-cb [aria-label="Turnos da condição livre"]',"0");await btn("+ aplicar");
 I=await ini();chk("condição livre 'até remover'",I.itens.filter(i=>i.nome.startsWith("Goblin")).every(g=>g.conds.some(c=>c.n==="Caído"&&c.r===0)));
 // remover uma condição pelo ×
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Goblin 1");r.querySelector(".cds .cd button").click();});await M.waitForTimeout(300);
 I=await ini();chk("× tira a condição de um só",!I.itens.find(i=>i.nome==="Goblin 1").conds.length&&I.itens.find(i=>i.nome==="Goblin 2").conds.length===1);
 // botões do cartão
 await btn("Limpar","#tmo-cb .acoes");
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Goblin 2");r.querySelector(".qv").value="6";[...r.querySelectorAll("button")].find(b=>b.textContent==="Dano").click();});await M.waitForTimeout(300);
 I=await ini();chk("dano rápido do cartão (PA já zerado: 6 no PV)",I.itens.find(i=>i.nome==="Goblin 2").pv===14&&I.itens.find(i=>i.nome==="Goblin 1").pv===20);
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Goblin 2");r.querySelector(".qv").value="6";[...r.querySelectorAll("button")].find(b=>b.textContent==="Cura").click();});await M.waitForTimeout(300);
 I=await ini();chk("cura rápida do cartão",I.itens.find(i=>i.nome==="Goblin 2").pv===20);
 await btn("🔥 Fogo","#tmo-cb .acoes");await btn("+1","#tmo-cb .acoes");
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Goblin 2");[...r.querySelectorAll("button")].find(b=>b.textContent==="Condição").click();});await M.waitForTimeout(300);
 I=await ini();chk("botão Condição do cartão",I.itens.find(i=>i.nome==="Goblin 2").conds.some(c=>c.k==="fogo"&&c.ap===1));
 // anotação e iniciativa
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Goblin 1");const n=r.querySelector(".nt");n.value="fraco a fogo";n.dispatchEvent(new Event("change"));});await M.waitForTimeout(300);
 I=await ini();chk("anotação grava",I.itens.find(i=>i.nome==="Goblin 1").nota==="fraco a fogo");
 const iniInput=async(n,v)=>{await M.evaluate(([n,v])=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent===n);const i=r.querySelector(".iv input");i.value=v;i.dispatchEvent(new Event("change"));},[n,v]);await M.waitForTimeout(300);};
 await iniInput("Ana","18");await iniInput("Bia","12");await iniInput("Goblin 1","15");await iniInput("Goblin 2","3");
 await btn("Ordenar");I=await ini();chk("Ordenar por iniciativa",I.itens.map(i=>i.nome).join()==="Ana,Goblin 1,Bia,Goblin 2");
 // ▲ ▼ ⧉ ×
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Bia");r.querySelector('[aria-label="Subir Bia"]').click();});await M.waitForTimeout(300);
 I=await ini();chk("▲ sobe",I.itens.map(i=>i.nome).join()==="Ana,Bia,Goblin 1,Goblin 2");
 chk("▲ do primeiro fica desativado",await M.evaluate(()=>document.querySelector('#tmo-cb [aria-label="Subir Ana"]').disabled));
 await M.evaluate(()=>document.querySelector('#tmo-cb [aria-label="Descer Bia"]').click());await M.waitForTimeout(300);
 I=await ini();chk("▼ desce",I.itens.map(i=>i.nome).join()==="Ana,Goblin 1,Bia,Goblin 2");
 await M.evaluate(()=>document.querySelector('#tmo-cb [aria-label="Duplicar Goblin 2"]').click());await M.waitForTimeout(300);
 I=await ini();chk("⧉ duplica (Goblin 3, PV cheio, sem condição)",I.itens.some(i=>i.nome==="Goblin 3"&&i.pv===20&&!i.conds.length));
 await M.evaluate(()=>document.querySelector('#tmo-cb [aria-label="Remover Goblin 3"]').click());await M.waitForTimeout(300);
 I=await ini();chk("× tira da ordem",!I.itens.some(i=>i.nome==="Goblin 3"));
 // rolar ini dos NPCs (jogadores mantêm)
 await btn("Rolar ini dos NPCs");I=await ini();chk("rolar ini mantém a dos jogadores",I.itens.find(i=>i.nome==="Ana").valor===18&&I.itens.find(i=>i.nome==="Bia").valor===12);
 // iniciar, próximo, voltar
 await btn("Iniciar combate");I=await ini();chk("Iniciar combate",I.ativa&&I.rodada===1&&I.turno===0);
 chk("cabeçalho mostra a vez",await M.evaluate(()=>/Vez de/.test(document.querySelector("#tmo-cb .cbh").textContent)));
 await btn("Próximo turno");I=await ini();chk("Próximo turno",I.turno===1);
 await btn("◀");I=await ini();chk("◀ volta a vez",I.turno===0);
 // modelo: salvar, usar, apagar
 await M.fill('#tmo-cb [aria-label="Nome do NPC"]',"Orc");await M.fill('#tmo-cb [aria-label="Quantidade"]',"1");await M.fill('#tmo-cb [aria-label="PV máximo"]',"40");
 await btn("Salvar no bestiário");await M.waitForTimeout(700);chk("modelo aparece",await M.evaluate(()=>/Orc/.test(document.querySelector("#tmo-cb .best").textContent)));
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb .best .chip")].find(b=>/Orc/.test(b.textContent)).click());await M.waitForTimeout(300);
 I=await ini();chk("modelo adiciona Orc (entra na ordem ativa)",I.itens.some(i=>i.nome==="Orc"&&i.pv===40));
 await M.evaluate(()=>{const C=window.__terramarCliente;C.bestOp({k:"del",id:C.bestiario.find(b=>b.nome==="Orc").id});});await M.waitForTimeout(700);
 chk("apagar modelo",await M.evaluate(()=>!/Orc/.test((document.querySelector("#tmo-cb .best")||{}).textContent||"")));
 // aliado
 await M.fill('#tmo-cb [aria-label="Nome do NPC"]',"Guarda");await btn("Aliado","#tmo-cb .sec:not(.acoes)");await btn("Adicionar");
 I=await ini();chk("aliado",I.itens.some(i=>i.nome==="Guarda"&&i.eq==="aliado"));
 chk("chip Aliado fica marcado",await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb .sec:not(.acoes) .chip.on")].some(b=>b.textContent==="Aliado")));
 await btn("Aliados","#tmo-cb .acoes");chk("Marcar aliados",await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb .row.card.sel .nm b")].map(b=>b.textContent).join()==="Guarda"));
 // digitando no cartão: atualização do servidor não rouba o campo
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Goblin 1");r.querySelector(".qv").focus();r.querySelector(".qv").value="12";});
 const idA=await A.evaluate(()=>window.__terramarCliente.id);await M.evaluate(id=>window.__terramarCliente.ajustar(id,"pv",-5),idA);await M.waitForTimeout(1200);
 chk("atualização do jogador não rouba o campo em foco",await M.evaluate(()=>document.activeElement&&document.activeElement.classList.contains("qv")&&document.activeElement.value==="12"));
 await M.evaluate(()=>document.activeElement.blur());await M.waitForTimeout(300);
 chk("ao sair do campo, a barra da Ana atualiza",await M.evaluate(()=>/25 \/ 30/.test([...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Ana").textContent)));
 chk("atualizações do servidor não recriam a aba",await mesmoDom());
 // curar NPCs / remover caídos / zerar
 await M.evaluate(()=>{const C=window.__terramarCliente,i=JSON.parse(JSON.stringify(C.ini));i.itens.find(x=>x.nome==="Goblin 2").pv=0;i.itens.find(x=>x.nome==="Goblin 1").pv=3;C.setIni(i);});await M.waitForTimeout(400);
 chk("caído marcado no cartão",await M.evaluate(()=>/caído/.test([...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Goblin 2").textContent)));
 await btn("Remover caídos");I=await ini();chk("Remover caídos",!I.itens.some(i=>i.nome==="Goblin 2"));
 await btn("Curar NPCs");I=await ini();chk("Curar NPCs",I.itens.find(i=>i.nome==="Goblin 1").pv===20);
 // opções
 await M.evaluate(()=>{const l=[...document.querySelectorAll("#tmo-cb .op")].find(x=>/Anunciar/.test(x.textContent));l.querySelector("input").click();});
 await btn("Limpar","#tmo-cb .acoes");await btn("Jogadores","#tmo-cb .acoes");await btn("⚔ Físico","#tmo-cb .acoes");await M.fill('#tmo-cb [aria-label="Valor ou dados de dano e cura"]',"1");await btn("Dano ·");await M.waitForTimeout(800);
 chk("Anunciar no chat manda a mensagem",await A.evaluate(()=>(window.__terramarCliente.msgs||[]).some(m=>/Ana: 1/.test(m.texto||m.t||JSON.stringify(m)))));
 await btn("Zerar combate");chk("Zerar pede confirmação",(await ini()).itens.some(i=>i.tipo==="npc"));
 await btn("Confirmar");I=await ini();chk("Zerar: só jogadores, parado",I.itens.every(i=>i.tipo==="jogador")&&!I.ativa);
 await M.screenshot({path:"/tmp/v415b.png"});
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"COMBATE2 OK":"COMBATE2 FALHOU");await br.close();mesa.parar();process.exit(ok?0:1);
})();
