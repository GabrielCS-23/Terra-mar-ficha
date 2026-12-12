// v4.19: Diário da sessão — registro automático, sessões, notas, resumo e exportação
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m419-"));let mesa=criarMesa({pasta:dir});let e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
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
 const D=()=>M.evaluate(()=>window.__terramarCliente.diario);
 const tem=async(k,re)=>(await D()).entradas.some(e=>e.k===k&&new RegExp(re).test(e.txt));
 await M.evaluate(()=>window.__terramarPainel.abrir("diario"));await M.waitForTimeout(800);
 chk("Diário pronto (sem 'em breve')",await M.evaluate(()=>!!document.getElementById("tmo-dg")));
 chk("diário vazio com explicação",await M.evaluate(()=>/O diário começa vazio/.test(document.getElementById("tmo-dg").textContent)));
 chk("jogador não recebe o diário",await A.evaluate(()=>!window.__terramarCliente.diario.entradas.length&&!window.__terramarCliente.diario.sessoes.length));
 // abrir sessão
 await M.evaluate(()=>{const i=document.querySelector('#tmo-dg [aria-label="Nome da sessão"]');i.value="A torre de Valfrost";i.dispatchEvent(new Event("input"));[...document.querySelectorAll("#tmo-dg button")].find(b=>/^Abrir Sessão 1$/.test(b.textContent)).click();});await M.waitForTimeout(800);
 let d=await D();chk("sessão 1 aberta",d.sessoes.length===1&&d.sessoes[0].nome==="A torre de Valfrost"&&d.atual===d.sessoes[0].id);
 chk("cabeçalho mostra a sessão",await M.evaluate(()=>/Sessão 1 — A torre de Valfrost · aberta/.test(document.querySelector("#tmo-dg .gph").textContent)));
 chk("chat anuncia a sessão",await A.evaluate(()=>/Começa a Sessão 1 — A torre de Valfrost/.test(document.body.innerText+JSON.stringify(window.__terramarCliente.msgs||[]))));
 // registro automático
 await A.evaluate(()=>window.__terramarInst.testeAtributo("Força"));await A.waitForTimeout(400);
 await M.evaluate(()=>window.__terramarCliente.falar("Vocês chegam à torre."));
 await M.evaluate(()=>window.__terramarCliente.tempoOp("dia"));
 await M.evaluate(()=>{const C=window.__terramarCliente;C.setIni({ativa:true,rodada:1,turno:0,itens:[{id:"n1",nome:"Lobo 1",valor:15,tipo:"npc",pv:10,pvMax:10},{id:"p"+C.fichas[0].id,nome:"Ana",valor:12,tipo:"jogador",ref:C.fichas[0].id}]});});await M.waitForTimeout(500);
 await M.evaluate(()=>{const C=window.__terramarCliente,i=JSON.parse(JSON.stringify(C.ini));i.itens[0].pv=0;C.setIni(i);});
 await M.evaluate(id=>{const C=window.__terramarCliente;C.recompensa("xp",[id],{n:10,motivo:"Venceram o lobo"});C.acao("teste",[id],{attr:"Percepção",cd:12});},idA);await M.waitForTimeout(900);
 await A.evaluate(()=>{const b=[...document.querySelectorAll("#tmo-ts button")].find(b=>b.textContent==="Rolar");b&&b.click();});await M.waitForTimeout(900);
 await M.evaluate(()=>window.__terramarCliente.musica({k:"add",url:"https://example.com/som/tema-batalha.mp3",tocar:true}));await M.waitForTimeout(700);
 // dano pelo painel de combate (vem do mestre)
 await M.evaluate(()=>window.__terramarPainel.abrir("combate"));await M.waitForTimeout(700);
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Ana");r.querySelector(".qv").value="4";[...r.querySelectorAll("button")].find(b=>/^Dano/.test(b.textContent)).click();});await M.waitForTimeout(1000);
 chk("rolagem do jogador",await tem("rolagem","Ana — Teste de Força: \\d+"));
 chk("mensagem do mestre",await tem("mestre","Vocês chegam à torre"));
 chk("tempo (dia)",await tem("tempo","Passou o dia → Dia 2"));
 chk("combate começou com a ordem",await tem("combate","Combate começou — ordem: Lobo 1 \\(15\\), Ana \\(12\\)"));
 chk("criatura caiu",await tem("combate","💀 Lobo 1 caiu"));
 chk("recompensa",await tem("recompensa","Ana recebeu \\+10 pontos de XP — Venceram o lobo"));
 chk("teste pedido com CD",await tem("teste","Teste de Percepção \\(CD 12\\) pedido a Ana"));
 chk("resultado do teste",await tem("teste","Ana — teste de Percepção: -?\\d+"));
 chk("música tocada",await tem("musica","♪ tema batalha"));
 chk("dano do painel de combate",await tem("combate","Ana: 4"));
 d=await D();chk("tudo marcado na sessão aberta",d.entradas.filter(e=>e.k!=="sessao").every(e=>e.s===d.atual));
 // notas
 await M.evaluate(()=>window.__terramarPainel.abrir("diario"));await M.waitForTimeout(600);
 const nota=async(t,imp,seg)=>{await M.evaluate(([t,imp,seg])=>{const ta=document.querySelector('#tmo-dg [aria-label="Nota do mestre"]');ta.value=t;ta.dispatchEvent(new Event("input"));const cks=[...document.querySelectorAll("#tmo-dg .dgck input")];if(imp)cks[0].click();if(seg)cks[1].click();[...document.querySelectorAll("#tmo-dg button")].find(b=>b.textContent==="Anotar").click();},[t,imp,seg]);await M.waitForTimeout(600);};
 await nota("O lich observa de longe.",false,true);
 await nota("O grupo pegou a chave da cripta.",true,false);
 await nota("Pararam na porta da cripta.",false,false);
 d=await D();
 chk("notas com segredo e importante",d.entradas.some(e=>e.k==="nota"&&e.seg&&/lich/.test(e.txt))&&d.entradas.some(e=>e.k==="nota"&&e.imp&&/chave/.test(e.txt)));
 // filtros e busca
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-dg .dgf .chip")].find(b=>b.textContent==="Combate").click());await M.waitForTimeout(200);
 chk("filtro Combate",await M.evaluate(()=>{const l=[...document.querySelectorAll("#tmo-dg .dge")];return l.length>0&&l.every(e=>e.classList.contains("k-combate"));}));
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-dg .dgf .chip")].find(b=>b.textContent==="Tudo").click());
 await M.fill('#tmo-dg [aria-label="Buscar no diário"]',"cripta");await M.waitForTimeout(200);
 chk("busca",await M.evaluate(()=>document.querySelectorAll("#tmo-dg .dge").length===2));
 await M.fill('#tmo-dg [aria-label="Buscar no diário"]',"");await M.waitForTimeout(200);
 await M.screenshot({path:"/tmp/v419-diario.png"});
 // marcar importante numa linha automática e editar nota
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-dg .dge")].find(r=>/Lobo 1 caiu/.test(r.textContent));r.querySelector('[aria-label="Marcar como importante"]').click();});await M.waitForTimeout(600);
 chk("★ em linha automática",(await D()).entradas.some(e=>/Lobo 1 caiu/.test(e.txt)&&e.imp));
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-dg .dge")].find(r=>/Pararam na porta/.test(r.textContent));r.querySelector('[aria-label="Editar nota"]').click();});await M.waitForTimeout(400);
 await M.evaluate(()=>{const ta=document.querySelector('#tmo-dg [aria-label="Editar nota"]');ta.value="Pararam diante da porta selada da cripta.";[...document.querySelectorAll("#tmo-dg .dge button")].find(b=>b.textContent==="Salvar").click();});await M.waitForTimeout(700);
 chk("editar nota",(await D()).entradas.some(e=>e.txt==="Pararam diante da porta selada da cripta."));
 // apagar
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-dg .dge")].find(r=>/Vocês chegam/.test(r.textContent));const b=r.querySelector('[aria-label="Apagar do diário"]');b.click();b.click();});await M.waitForTimeout(600);
 chk("apagar linha (com confirmação)",!(await tem("mestre","Vocês chegam")));
 // exportar
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-dg button")].find(b=>b.textContent==="Exportar para o Discord").click());await M.waitForTimeout(300);
 const ex=await M.evaluate(()=>[...document.querySelectorAll("#tmo-dgx textarea")].map(t=>t.value).join("\n"));
 chk("exportação: cabeçalho, horários, sem segredo",/\*\*📖 Sessão 1 — A torre de Valfrost\*\*/.test(ex)&&/`\d\d:\d\d` ⚔/.test(ex)&&!/lich/.test(ex)&&/\*\*O grupo pegou a chave da cripta\.\*\*/.test(ex));
 await M.screenshot({path:"/tmp/v419-export.png"});
 await M.keyboard.press("Escape");await M.waitForTimeout(300);
 chk("Esc fecha só a exportação (o painel continua aberto)",await M.evaluate(()=>!document.getElementById("tmo-dgx")&&document.body.classList.contains("tmo-pm-on")));
 // encerrar sessão → resumo
 await M.evaluate(()=>{const b=[...document.querySelectorAll("#tmo-dg button")].find(b=>b.textContent==="Encerrar sessão");b.click();[...document.querySelectorAll("#tmo-dg button")].find(b=>b.textContent==="Confirmar").click();});await M.waitForTimeout(900);
 d=await D();chk("sessão encerrada",!d.atual&&d.sessoes[0].fim>0);
 const res=await M.evaluate(()=>document.querySelector('#tmo-dg [aria-label="Resumo da última sessão"]').value);
 chk("resumo gerado (combate, caídos, recompensa, importante, onde paramos; sem segredo)",/Da última vez… — Sessão 1 — A torre de Valfrost/.test(res)&&/1 combate — caíram: Lobo 1/.test(res)&&/Ana recebeu \+10 pontos de XP/.test(res)&&/chave da cripta/.test(res)&&/Onde paramos: Pararam diante da porta selada/.test(res)&&!/lich/.test(res)&&/Passaram 1 dia/.test(res));
 await M.screenshot({path:"/tmp/v419-resumo.png"});
 await M.evaluate(()=>{const ta=document.querySelector('#tmo-dg [aria-label="Resumo da última sessão"]');ta.value=ta.value+"\n\nBoa sorte, heróis!";ta.dispatchEvent(new Event("input"));[...document.querySelectorAll("#tmo-dg button")].find(b=>b.textContent==="Mostrar a todos").click();});await M.waitForTimeout(1000);
 chk("jogadores veem o resumo",await A.evaluate(()=>/Da última vez/.test(document.body.innerText)&&/Boa sorte, heróis!/.test(document.body.innerText)));
 chk("resumo salvo na sessão",(await D()).sessoes[0].resumo.includes("Boa sorte, heróis!"));
 await A.screenshot({path:"/tmp/v419-jogador.png"});
 // fora de sessão continua registrando
 await M.evaluate(()=>window.__terramarCliente.tempoOp("turno"));await M.waitForTimeout(600);
 d=await D();chk("fora de sessão: registra sem sessão",d.entradas.some(e=>e.k==="tempo"&&/Turno 2/.test(e.txt)&&!e.s));
 // segunda sessão
 await M.evaluate(()=>{[...document.querySelectorAll("#tmo-dg button")].find(b=>/^Abrir Sessão 2$/.test(b.textContent)).click();});await M.waitForTimeout(800);
 d=await D();chk("sessão 2 com número seguido",d.sessoes.length===2&&d.sessoes[1].num===2&&d.atual===d.sessoes[1].id);
 // recusas
 await A.evaluate(()=>{const C=window.__terramarCliente;C.papel="mestre";C.diarioOp({k:"nota",txt:"hack"});C.diarioOp({k:"fechar"});C.papel="jogador";});await A.waitForTimeout(700);
 d=await D();chk("jogador não escreve no diário",!d.entradas.some(e=>e.txt==="hack")&&!!d.atual);
 // segredo: rolagem secreta do mestre fica marcada
 await M.evaluate(()=>{const C=window.__terramarCliente;C.secretoProx=true;C.enviarRolagem({label:"Emboscada",total:18,detail:"d20+3"});C.secretoProx=false;});await M.waitForTimeout(600);
 chk("rolagem secreta do mestre marcada como segredo",(await D()).entradas.some(e=>e.k==="rolagem"&&/Emboscada/.test(e.txt)&&e.seg));
 // persistência
 await M.waitForTimeout(800);
 await mesa.parar();mesa=criarMesa({pasta:dir});e=await mesa.iniciar(e.porta);
 await M.waitForFunction(()=>window.__terramarCliente.estado==="online",{timeout:20000});await M.waitForTimeout(1800);
 d=await D();chk("diário sobrevive a reiniciar ("+d.entradas.length+" linhas, "+d.sessoes.length+" sessões)",d.sessoes.length===2&&d.entradas.length>=15&&d.atual===d.sessoes[1].id&&fs.existsSync(path.join(dir,"diario.json")));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.19 OK":"V4.19 FALHOU");await br.close();mesa.parar();process.exit(ok?0:1);
})();
