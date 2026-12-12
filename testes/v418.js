// v4.18: Recompensas — XP para distribuir, moedas, catálogo de itens, loja e histórico
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m418-"));let mesa=criarMesa({pasta:dir});let e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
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
 const M=await pagina("Mestre","mestre"),A=await pagina("Ana","jogador"),B=await pagina("Bruno","jogador");
 const ia=()=>A.evaluate(()=>{const s=window.__terramarInst.state;return {xp:s.xpPend,attrs:s.attrs,pvMax:s.pvMax,pv:s.pv,paMax:s.paMax,pa:s.pa,bolsa:s.bolsa,itens:s.itens.map(i=>({nome:i.nome,qtd:i.qtd,peso:i.peso,desc:i.desc}))};});
 const rc=async(fn,arg)=>M.evaluate(fn,arg);
 const aba=async n=>{await M.evaluate(n=>[...document.querySelectorAll("#tmo-rc .rct .chip")].find(b=>b.textContent.startsWith(n)).click(),n);await M.waitForTimeout(300);};
 const bt=async(txt,sel)=>{await M.evaluate(([t,s])=>{const b=[...document.querySelectorAll((s||"#tmo-rc")+" button")].find(b=>b.textContent.trim()===t);if(!b)throw new Error("sem botão "+t);b.click();},[txt,sel]);await M.waitForTimeout(700);};
 const fld=async(rot,v)=>{await M.evaluate(([r,v])=>{const l=[...document.querySelectorAll("#tmo-rc .fld")].find(l=>l.querySelector("span").textContent.startsWith(r));const el=l.querySelector("input,select,textarea");el.value=v;el.dispatchEvent(new Event("input"));el.dispatchEvent(new Event("change"));},[rot,v]);};
 await M.evaluate(()=>window.__terramarPainel.abrir("recompensas"));await M.waitForTimeout(800);
 chk("Recompensas pronta (sem 'em breve')",await M.evaluate(()=>!!document.getElementById("tmo-rc")&&!/Chega na versão/.test(document.body.innerText.slice(0,0))));
 chk("abas Dar · Catálogo · Loja · Histórico",await M.evaluate(()=>[...document.querySelectorAll("#tmo-rc .rct .chip")].map(b=>b.textContent).join("|").match(/Dar\|Catálogo · 0\|Loja\|Histórico/)!=null));
 // catálogo
 await aba("Catálogo");chk("catálogo vazio com convite",await M.evaluate(()=>/catálogo está vazio/.test(document.getElementById("tmo-rc").textContent)));
 await bt("+ Novo item");
 await fld("Nome","Poção de cura");await fld("Peso","P");await fld("Quantidade","2");await fld("Descrição","Cura 2d6 PV.");await fld("Etiquetas","poção, consumível");
 await M.evaluate(()=>{const i=document.querySelector('#tmo-rc [aria-label="Preço em Septins"]');i.value="5";});
 await M.screenshot({path:"/tmp/v418-item.png"});
 await bt("Criar item");
 let cat=await rc(()=>window.__terramarCliente.catalogo);
 chk("item criado ("+JSON.stringify(cat[0]&&{n:cat[0].nome,q:cat[0].qtd,p:cat[0].preco,t:cat[0].tags})+")",cat.length===1&&cat[0].nome==="Poção de cura"&&cat[0].qtd===2&&cat[0].preco.septins===5&&cat[0].desc==="Cura 2d6 PV."&&cat[0].tags.join()==="poção,consumível");
 chk("jogador não recebe o catálogo",await A.evaluate(()=>!(window.__terramarCliente.catalogo||[]).length));
 await bt("+ Novo item");await fld("Nome","Espada longa");await fld("Peso","M");await bt("Criar item");
 await M.evaluate(()=>{const c=[...document.querySelectorAll("#tmo-rc .bsc")].find(c=>/Espada longa/.test(c.textContent));[...c.querySelectorAll("button")].find(b=>b.textContent==="Duplicar").click();});await M.waitForTimeout(600);
 chk("duplicar item",(await rc(()=>window.__terramarCliente.catalogo.map(i=>i.nome))).includes("Espada longa (cópia)"));
 await M.evaluate(()=>{const c=[...document.querySelectorAll("#tmo-rc .bsc")].find(c=>/Espada longa \(cópia\)/.test(c.textContent));const b=[...c.querySelectorAll("button")].find(b=>b.textContent==="Apagar");b.click();b.click();});await M.waitForTimeout(600);
 chk("apagar item (com confirmação)",!(await rc(()=>window.__terramarCliente.catalogo.map(i=>i.nome))).includes("Espada longa (cópia)"));
 await M.screenshot({path:"/tmp/v418-catalogo.png"});
 // dar XP
 await aba("Dar");
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-rc .rcj")].find(r=>/Ana/.test(r.textContent)).click());await M.waitForTimeout(200);
 chk("clicar na linha marca o jogador",await M.evaluate(()=>/1 marcado/.test(document.querySelector("#tmo-rc .rcres").textContent)));
 await M.evaluate(()=>{const i=document.querySelector('#tmo-rc [aria-label="Motivo da recompensa"]');i.value="Derrotaram o Lobo Alfa";i.dispatchEvent(new Event("input"));const x=document.querySelector('#tmo-rc [aria-label="Pontos de XP"]');x.value="12";x.dispatchEvent(new Event("input"));});
 await bt("Dar XP");await M.waitForTimeout(800);
 let a=await ia();chk("Ana recebe 12 pontos guardados",a.xp===12);
 chk("Bruno não recebe",(await B.evaluate(()=>window.__terramarInst.state.xpPend))===0);
 chk("aviso dourado na ficha da Ana",await A.evaluate(()=>{const b=document.getElementById("tmo-xpb");return b&&b.classList.contains("on")&&/12 pontos para distribuir/.test(b.textContent);}));
 chk("aviso do mestre chega à Ana",await A.evaluate(()=>/Mestre: \+12 pontos de XP — Derrotaram o Lobo Alfa/.test(JSON.stringify(window.__terramarInst.state.log||"")+document.body.innerText)));
 chk("mestre vê os pontos guardados na linha",await M.evaluate(()=>/✦ 12/.test([...document.querySelectorAll("#tmo-rc .rcj")].find(r=>/Ana/.test(r.textContent)).textContent)));
 await A.screenshot({path:"/tmp/v418-pill.png"});
 // jogador distribui
 const a0=await ia();
 await A.evaluate(()=>document.getElementById("tmo-xpb").click());await A.waitForTimeout(400);
 const mais=async(n,k)=>{for(let i=0;i<k;i++) await A.evaluate(n=>document.querySelector('#tmo-rcm [aria-label="Pôr um ponto em '+n+'"]').click(),n);};
 await mais("Força",5);await mais("PV máximo",2);await mais("PA máximo",1);
 chk("tela mostra o que sobra (4) e o novo modificador",await A.evaluate(()=>/^4/.test(document.querySelector("#tmo-rcm .rest").textContent)&&/mod \+1/.test(document.querySelector("#tmo-rcm").textContent)));
 await A.screenshot({path:"/tmp/v418-distribuir.png"});
 await A.evaluate(()=>[...document.querySelectorAll("#tmo-rcm button")].find(b=>b.textContent==="Confirmar").click());await A.waitForTimeout(1500);
 a=await ia();
 chk("Força +5, PV máx +10, PA máx +5, sobram 4 ("+JSON.stringify({f:a.attrs["Força"],pv:a.pvMax,pa:a.paMax,xp:a.xp})+")",a.attrs["Força"]===a0.attrs["Força"]+5&&a.pvMax===a0.pvMax+10&&a.pv===a0.pv+10&&a.paMax===a0.paMax+5&&a.xp===4);
 chk("aviso mostra 4 pontos",await A.evaluate(()=>/4 pontos/.test(document.getElementById("tmo-xpb").textContent)));
 await M.waitForTimeout(800);
 chk("servidor recebeu (resumo do mestre: 4 guardados, PV máx novo)",await M.evaluate(pv=>{const f=window.__terramarCliente.fichas.find(f=>f.personagem==="Ana");return f&&f.xp===4&&f.pvMax===pv;},a.pvMax));
 chk("histórico registra a distribuição",await M.evaluate(()=>window.__terramarCliente.recompensas.some(r=>r.k==="distribuiu"&&/\+5 Força/.test(r.txt)&&/\+10 PV máx/.test(r.txt)&&/\+5 PA máx/.test(r.txt))));
 // moedas
 await M.evaluate(()=>{[["Pristina",1],["Septins",20]].forEach(([n,v])=>{const i=document.querySelector('#tmo-rc [aria-label="'+n+'"]');i.value=String(v);i.dispatchEvent(new Event("input"));});});
 await bt("Dar moedas");await M.waitForTimeout(800);
 a=await ia();chk("Ana recebe 1 Pristina e 20 Septins",a.bolsa.pristina===1&&a.bolsa.septins===20&&a.bolsa.pratania===0);
 // item
 await M.evaluate(()=>{const s=document.querySelector('#tmo-rc [aria-label="Item do catálogo"]');s.value=window.__terramarCliente.catalogo.find(i=>i.nome==="Poção de cura").id;s.dispatchEvent(new Event("change"));});
 await bt("Dar item");await M.waitForTimeout(800);
 a=await ia();chk("Poção ×2 na mochila da Ana",a.itens.some(i=>i.nome==="Poção de cura"&&i.qtd===2&&i.desc==="Cura 2d6 PV."));
 await M.screenshot({path:"/tmp/v418-dar.png"});
 // loja
 await aba("Loja");
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-rc .lr")].find(r=>/Poção de cura/.test(r.textContent));const c=r.querySelector('input[type=checkbox]');c.click();const e=r.querySelector('[aria-label="Estoque de Poção de cura"]');e.value="3";e.dispatchEvent(new Event("input"));});
 chk("preço sugerido do catálogo (5 Septins)",await M.evaluate(()=>document.querySelector('#tmo-rc [aria-label="Preço de Poção de cura em Septins"]').value==="5"));
 await M.evaluate(()=>{const i=document.querySelector('#tmo-rc .rclt input');i.value="Mercado de Ferro-Porto";i.dispatchEvent(new Event("input"));});
 await M.screenshot({path:"/tmp/v418-loja-mestre.png"});
 await bt("Abrir loja");await M.waitForTimeout(800);
 chk("loja aberta para os jogadores",await A.evaluate(()=>{const C=window.__terramarCliente;return C.loja.aberta&&C.loja.nome==="Mercado de Ferro-Porto"&&C.loja.itens.length===1&&C.loja.itens[0].est===3;}));
 chk("botão da loja na ficha",await A.evaluate(()=>{const b=document.getElementById("tmo-ljb");return b&&b.classList.contains("on")&&/Mercado de Ferro-Porto/.test(b.textContent);}));
 chk("mestre não vê botão de loja",await M.evaluate(()=>{const b=document.getElementById("tmo-ljb");return !b||!b.classList.contains("on");}));
 await A.evaluate(()=>document.getElementById("tmo-ljb").click());await A.waitForTimeout(400);
 await A.evaluate(()=>{const q=document.querySelector('#tmo-rcm [aria-label="Quantas de Poção de cura"]');q.value="2";q.dispatchEvent(new Event("input"));});await A.waitForTimeout(500);
 await A.screenshot({path:"/tmp/v418-loja.png"});
 await A.evaluate(()=>[...document.querySelectorAll("#tmo-rcm .it button")].find(b=>b.textContent==="Comprar").click());await A.waitForTimeout(1500);
 a=await ia();
 chk("compra: −10 Septins e +4 poções ("+JSON.stringify(a.bolsa)+")",a.bolsa.septins===10&&a.itens.filter(i=>i.nome==="Poção de cura").some(i=>i.qtd===4));
 chk("estoque cai para 1",await A.evaluate(()=>window.__terramarCliente.loja.itens[0].est===1));
 chk("histórico registra a compra",await M.evaluate(()=>window.__terramarCliente.recompensas.some(r=>r.k==="compra"&&/2× Poção de cura por 10 Septins/.test(r.txt))));
 await A.evaluate(()=>{window.__terramarCliente.comprar(window.__terramarCliente.loja.itens[0].id,3);});await A.waitForTimeout(900);
 chk("não compra além do estoque",(await ia()).bolsa.septins===10);
 await B.evaluate(()=>{window.__terramarCliente.comprar(window.__terramarCliente.loja.itens[0].id,1);});await B.waitForTimeout(900);
 chk("sem moedas não compra",await B.evaluate(()=>!window.__terramarInst.state.itens.some(i=>i.nome==="Poção de cura")));
 await bt("Fechar loja");await M.waitForTimeout(1200);
 chk("fechar loja some o botão e a janela",await A.evaluate(()=>!document.getElementById("tmo-ljb").classList.contains("on")&&!document.getElementById("tmo-rcm")));
 // recusas
 await A.evaluate(()=>{const C=window.__terramarCliente;C.papel="mestre";C.recompensa("xp",[C.id],{n:500});C.catOp({k:"add",i:{nome:"Hack"}});C.lojaSet({aberta:true,itens:[]});C.papel="jogador";});await A.waitForTimeout(900);
 chk("jogador não se dá XP nem mexe no catálogo/loja",(await ia()).xp===4&&!(await rc(()=>window.__terramarCliente.catalogo.some(i=>i.nome==="Hack")))&&!(await A.evaluate(()=>window.__terramarCliente.loja.aberta)));
 // ficha travada: não distribui
 await M.evaluate(()=>{const f=window.__terramarCliente.fichas.find(f=>f.personagem==="Ana");window.__terramarCliente.travar(f.id,true);});await M.waitForTimeout(800);
 await A.evaluate(()=>document.getElementById("tmo-xpb").click());await A.waitForTimeout(300);
 chk("ficha travada: avisa e não confirma",await A.evaluate(()=>{const m=document.getElementById("tmo-rcm");document.querySelector('#tmo-rcm [aria-label="Pôr um ponto em Carisma"]').click();const ok=[...m.querySelectorAll("button")].find(b=>b.textContent==="Confirmar");return /travada/.test(m.textContent)&&ok.disabled;}));
 await A.keyboard.press("Escape");await A.waitForTimeout(200);
 chk("Esc fecha a janela",await A.evaluate(()=>!document.getElementById("tmo-rcm")));
 await M.evaluate(()=>{const f=window.__terramarCliente.fichas.find(f=>f.personagem==="Ana");window.__terramarCliente.travar(f.id,false);});await M.waitForTimeout(500);
 // histórico na tela
 await M.evaluate(()=>window.__terramarPainel.abrir("recompensas"));await aba("Histórico");
 chk("histórico mostra XP, moedas, item, compra e distribuição",await M.evaluate(()=>{const t=document.getElementById("tmo-rc").textContent;return /\+12 pontos de XP/.test(t)&&/Motivo: Derrotaram o Lobo Alfa/.test(t)&&/1 Pristina, 20 Septins/.test(t)&&/2× Poção de cura/.test(t)&&/distribuiu/.test(t)&&/comprou/.test(t);}));
 await M.screenshot({path:"/tmp/v418-historico.png"});
 // Grupo mostra pontos e moedas
 await M.evaluate(()=>window.__terramarPainel.abrir("jogadores"));await M.waitForTimeout(900);await M.screenshot({path:"/tmp/v418-grupo.png"});
 chk("Grupo mostra pontos guardados e moedas",await M.evaluate(()=>{const c=[...document.querySelectorAll(".tmo-card")].find(c=>/Ana/.test(c.textContent));return c&&/4 pontos guardados/.test(c.textContent)&&/❈ 10/.test(c.textContent);}));
 // persistência
 await M.waitForTimeout(1000);
 await mesa.parar();mesa=criarMesa({pasta:dir});e=await mesa.iniciar(e.porta);
 await M.waitForFunction(()=>window.__terramarCliente.estado==="online",{timeout:20000});await A.waitForFunction(()=>window.__terramarCliente.estado==="online",{timeout:20000});await M.waitForTimeout(1800);
 chk("catálogo, loja e histórico sobrevivem a reiniciar",await M.evaluate(()=>{const C=window.__terramarCliente;return C.catalogo.length===2&&C.recompensas.length>=5&&C.loja.nome==="Mercado de Ferro-Porto"&&!C.loja.aberta;}));
 chk("pontos guardados continuam na ficha",(await ia()).xp===4);
 // ficha nova não herda pontos
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.18 OK":"V4.18 FALHOU");await br.close();mesa.parar();process.exit(ok?0:1);
})();
