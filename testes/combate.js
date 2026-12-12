// v4.3: combate da Mesa — inimigos em lote, dano por tipo, efeitos Lv 1-3, seleção, ordem
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"mp-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 async function pagina(nome,papel){
  const c=await br.newContext({viewport:{width:1440,height:1000}});
  await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();p.on("pageerror",x=>erros.push(nome+" PAGEERROR "+x.message));
  await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
  await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));
  await p.evaluate(([u,cod,sen,n])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen||undefined,nome:n}),[url,e.codigo,papel==="mestre"?e.senha:"",nome]);
  await p.waitForFunction(()=>window.__terramarCliente.estado==="online");await p.waitForTimeout(1000);return p;}
 let ok=true;const chk=(n,c)=>{console.log(c?"ok  ":"FALHA",n);if(!c)ok=false;};
 const M=await pagina("Mestre","mestre"),J=await pagina("Ana","jogador");
 await J.evaluate(()=>window.__terramarInst.setState({pv:30,pvMax:30,pa:20,paMax:20}));await J.waitForTimeout(1200);
 await M.evaluate(()=>window.__terramarPainel.abrir("combate"));await M.waitForTimeout(700);
 await M.waitForSelector("#tmo-cb");
 const ini=()=>M.evaluate(()=>window.__terramarCliente.ini);
 const clk=async(txt,esc)=>{await M.evaluate(([t,sc])=>{const b=[...document.querySelectorAll((sc||"#tmo-cb")+" button")].find(x=>x.textContent.trim()===t||x.textContent.trim().startsWith(t));if(!b)throw new Error("sem botão "+t);b.click();},[txt,esc]);await M.waitForTimeout(450);};
 const fill=async(ph,v)=>{await M.fill('#tmo-cb [aria-label="'+ph+'"]',v);};
 await clk("+ Jogadores");
 // 3 goblins com PV 12 e PA 4
 await fill("Nome do NPC","Goblin");await fill("Quantidade","3");await fill("PV máximo","12");await fill("PA máximo","4");await fill("Bônus de iniciativa","2");
 await clk("Adicionar");
 let I=await ini();const gs=I.itens.filter(i=>/^Goblin \d$/.test(i.nome));
 chk("3 goblins numerados com PV/PA",gs.length===3&&gs.every(g=>g.pv===12&&g.pa===4&&g.eq==="inimigo"&&g.valor>=3&&g.valor<=22));
 // salva modelo e usa bestiário
 await clk("Salvar no bestiário");await M.waitForTimeout(700);
 chk("modelo no bestiário da mesa",await M.evaluate(()=>(window.__terramarCliente.bestiario||[]).some(m=>m.nome==="Goblin"&&m.pv===12)));
 // marca inimigos, fogo 2 aplicações, valor 5 (PA absorve 4, 1 em PV)
 await clk("Inimigos","#tmo-cb .sec");
 await fill("Valor ou dados de dano e cura","5");
 await clk("🔥 Fogo");await clk("+3");
 await clk("Dano ·");
 I=await ini();const g1=I.itens.find(i=>i.nome==="Goblin 1");
 chk("PA absorve e resto vai ao PV (pa "+g1.pa+" pv "+g1.pv+")",g1.pa===0&&g1.pv===11);
 chk("3 aplicações = Queimadura Lv2 com 1d80 e 2 turnos",g1.conds.length===1&&g1.conds[0].k==="fogo"&&g1.conds[0].lv===2&&g1.conds[0].ap===3&&g1.conds[0].dado==="1d80"&&g1.conds[0].r===2);
 // mais 3 aplicações (6) sobe para Lv3 e reinicia duração
 await clk("+3");await clk("Só condição");
 I=await ini();const q=I.itens.find(i=>i.nome==="Goblin 1").conds[0];
 chk("6 aplicações = Lv3 (máx.)",q.lv===3&&q.ap===6&&q.dado==="1d150"&&q.r===3);
 await clk("+3");await clk("Só condição");I=await ini();chk("nível não passa de 3",I.itens.find(i=>i.nome==="Goblin 1").conds[0].lv===3);
 // veneno: pvMax diminui no tique e volta ao remover
 await clk("Limpar condições");
 I=await ini();chk("limpar efeitos",I.itens.every(i=>!(i.conds||[]).length));
 // cura limitada ao máximo
 await clk("Inimigos","#tmo-cb .sec");await fill("Valor ou dados de dano e cura","2d6+3");await clk("Cura ·");
 I=await ini();chk("cura não passa do máximo",I.itens.filter(i=>i.nome.startsWith("Goblin")).every(i=>i.pv<=12&&i.pv>=11));
 // jogador Ana: dano 7 automático (PA primeiro)
 await clk("Limpar","#tmo-cb .sec");
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row")].find(r=>r.querySelector("b").textContent==="Ana");r.querySelector(".sl").click();});await M.waitForTimeout(300);
 await clk("⚔ Físico");await fill("Valor ou dados de dano e cura","7");await clk("Dano ·");await J.waitForTimeout(1300);
 let a=await J.evaluate(()=>({pv:window.__terramarInst.state.pv,pa:window.__terramarInst.state.pa}));
 chk("jogador: PA 20→13",a.pa===13&&a.pv===30);
 // efeito veneno em Ana: tique reduz pvMax, remover devolve
 await clk("☠ Veneno");await clk("+3");await clk("Só condição");
 await clk("Iniciar combate");
 // ordem: sobe Ana ao topo com ▲ e inicia
 I=await ini();chk("combate ativo",I.ativa===true);
 const nomes=I.itens.map(i=>i.nome);
 const iAna=nomes.indexOf("Ana");
 if(iAna>0){await M.evaluate(n=>{const r=[...document.querySelectorAll("#tmo-cb .row")].find(r=>r.querySelector("b").textContent===n);[...r.querySelectorAll(".mini")].find(b=>b.textContent==="▲").click();},"Ana");await M.waitForTimeout(500);I=await ini();chk("▲ sobe uma posição",I.itens.findIndex(i=>i.nome==="Ana")===iAna-1);}
 // avança até a vez de Ana e confere tique do veneno
 for(let k=0;k<12;k++){I=await ini();if(I.itens[I.turno].nome==="Ana"&&k>0)break;await clk("Próximo turno");}
 await J.waitForTimeout(1200);
 a=await J.evaluate(()=>({pv:window.__terramarInst.state.pv,pa:window.__terramarInst.state.pa,pvMax:window.__terramarInst.state.pvMax}));
 chk("veneno tirou PA/PV (dano ×2) e não mexe no PV máx. ("+JSON.stringify(a)+")",a.pv+a.pa<43&&a.pvMax===30);
 // remover a condição tira o chip
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row")].find(r=>r.querySelector("b").textContent==="Ana");r.querySelector(".cds .cd button").click();});await J.waitForTimeout(1300);
 I=await ini();chk("remover condição de Ana",!(I.itens.find(i=>i.nome==="Ana").conds||[]).length);
 // jogador vê efeitos no banner
 const banner=await J.evaluate(()=>document.getElementById("tmo-i").textContent);chk("banner do jogador mostra rodada",/Rodada/.test(banner));
 // caídos: goblin com PV 0 é pulado e removível
 await M.evaluate(()=>{const c=window.__terramarCliente;const i=JSON.parse(JSON.stringify(c.ini));i.itens.forEach(x=>{if(x.nome==="Goblin 2")x.pv=0;});c.setIni(i);});await M.waitForTimeout(600);
 await clk("Remover caídos");I=await ini();chk("remover caídos",!I.itens.some(i=>i.nome==="Goblin 2")&&I.itens.some(i=>i.nome==="Goblin 3"));
 await clk("Zerar combate");await clk("Confirmar");I=await ini();chk("zerar mantém só jogadores",I.itens.every(i=>i.tipo==="jogador")&&I.rodada===1);
 await M.screenshot({path:"/tmp/combate43.png"});
 chk("sem erros de página",erros.length===0);if(erros.length)console.log(erros.join("\n"));
 console.log(ok?"COMBATE OK":"COMBATE COM FALHAS");await br.close();await mesa.parar&&mesa.parar();process.exit(ok?0:1);
})();
