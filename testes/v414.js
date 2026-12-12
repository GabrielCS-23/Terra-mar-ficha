// v4.14: Painel do Mestre (o painel da mesa em tela cheia)
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m414-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 async function pagina(nome,papel,vw){
  const c=await br.newContext({viewport:{width:vw||1440,height:900}});
  await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();p.on("pageerror",x=>erros.push(nome+" "+x.message));
  await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
  await p.evaluate(n=>window.__terramarInst.setState({titulo:false,portal:false,nome:n}),nome);await p.waitForTimeout(500);
  await p.evaluate(([u,cod,sen,n])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen||undefined,nome:n}),[url,e.codigo,papel==="mestre"?e.senha:"",nome]);
  await p.waitForFunction(()=>window.__terramarCliente.estado==="online");await p.waitForTimeout(1200);return p;}
 let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
 const M=await pagina("Mestre","mestre"),A=await pagina("Ana","jogador");
 const abas=p=>p.evaluate(()=>[...document.querySelectorAll("#tmo-tabs .tmo-tab")].map(b=>b.textContent.replace(/v\d+\.\d+|\d+/g,"").trim()));
 // painel pequeno do mestre: enxuto + botão do painel grande
 await M.click("#tmo-b");await M.waitForTimeout(600);
 chk("painel pequeno do mestre: Chat, Meu combate, Jogadores, Músicas, Conexão ("+await abas(M)+")",JSON.stringify(await abas(M))==='["Chat","Meu combate","Jogadores","Músicas","Conexão"]');
 chk("botão 'Abrir Painel do Mestre' no painel pequeno",await M.evaluate(()=>!!document.getElementById("tmo-pmb")));
 await M.click("#tmo-pmb");await M.waitForTimeout(900);
 const g=await M.evaluate(()=>{const p=document.getElementById("tmo-p"),r=p.getBoundingClientRect();return {cls:p.className,w:r.width,h:r.height,tit:p.querySelector(".tmo-ti b").textContent,body:document.body.classList.contains("tmo-pm-on")};});
 chk("abre em tela cheia ("+JSON.stringify(g)+")",/grande/.test(g.cls)&&g.w>=1400&&g.h>=880&&g.tit==="Painel do Mestre"&&g.body);
 const nav=await abas(M);
 chk("menu lateral com todas as seções ("+nav+")",["Grupo","Combate","Mostrar","Bestiário","Recompensas","Diário","Deuses","Classes","Músicas","Chat","Conexão"].every(x=>nav.includes(x)));
 chk("menu é vertical (à esquerda)",await M.evaluate(()=>{const b=[...document.querySelectorAll("#tmo-tabs .tmo-tab")];return b.length>3&&b[0].getBoundingClientRect().left===b[1].getBoundingClientRect().left&&b[1].getBoundingClientRect().top>b[0].getBoundingClientRect().top&&b[0].getBoundingClientRect().left<300;}));
 chk("começa no Grupo (lista de jogadores)",await M.evaluate(()=>!!document.getElementById("tmo-lista")));
 await M.screenshot({path:"/tmp/v414-grupo.png"});
 const ir=async t=>{await M.evaluate(t=>[...document.querySelectorAll("#tmo-tabs .tmo-tab")].find(b=>b.textContent.startsWith(t)).click(),t);await M.waitForTimeout(600);};
 await ir("Classes");chk("Classes no painel grande",await M.evaluate(()=>!!document.getElementById("tmo-cl")));
 await M.screenshot({path:"/tmp/v414-classes.png"});
 await ir("Deuses");chk("Deuses no painel grande",await M.evaluate(()=>!!document.getElementById("tmo-dv")));
 await ir("Combate");chk("Combate no painel grande",await M.evaluate(()=>!!document.getElementById("tmo-cb")));
 await ir("Músicas");chk("Músicas no painel grande",await M.evaluate(()=>!!document.getElementById("tmo-mu")));
 await ir("Bestiário");chk("Bestiário já está pronto (4.17)",await M.evaluate(()=>!!document.getElementById("tmo-bs")));
 await ir("Diário");chk("Diário pronto (4.19) — nenhuma seção 'em breve'",await M.evaluate(()=>!!document.getElementById("tmo-dg")&&!document.querySelector("#tmo-tabs .eb")));
 await M.screenshot({path:"/tmp/v414-embreve.png"});
 await ir("Recompensas");chk("Recompensas pronta (4.18) e fala de +5 PV",await M.evaluate(()=>/\+5 PV/.test(document.getElementById("tmo-rc").textContent)));
 chk("relógio vai para o cabeçalho",await M.evaluate(()=>{const t=document.getElementById("tmo-tp").getBoundingClientRect();return t.top<20&&document.getElementById("tmo-tp").classList.contains("on");}));
 // criar classe pelo painel grande ainda funciona
 await ir("Classes");
 await M.fill("#tmo-cl .ds:last-of-type input >> nth=0","Samurai");
 await M.locator("#tmo-cl .ds:last-of-type .rw input").nth(0).fill("Ronin");
 await M.click("#tmo-cl .ds:last-of-type >> text=Criar linha");await M.waitForTimeout(1000);
 chk("cria classe no painel grande e chega ao jogador",await A.evaluate(()=>!!window.__terramarDados.CLASSE_LINHAS.Samurai));
 // Esc volta à ficha; P abre de novo
 await M.evaluate(()=>document.activeElement&&document.activeElement.blur());
 await M.keyboard.press("Escape");await M.waitForTimeout(600);
 chk("Esc volta à ficha",await M.evaluate(()=>!document.getElementById("tmo-p").classList.contains("grande")&&!document.body.classList.contains("tmo-pm-on")));
 chk("botão Mesa volta a aparecer",await M.evaluate(()=>getComputedStyle(document.getElementById("tmo-b")).visibility==="visible"));
 await M.keyboard.press("p");await M.waitForTimeout(700);
 chk("tecla P abre o painel",await M.evaluate(()=>document.getElementById("tmo-p").classList.contains("grande")));
 chk("abre na última seção usada (Classes)",await M.evaluate(()=>!!document.getElementById("tmo-cl")));
 const antes=await M.evaluate(()=>[window.__terramarInst.state.tab,(window.__terramarInst.state.log||[]).length]);
 await M.keyboard.press("d");await M.keyboard.press("3");await M.waitForTimeout(500);
 const depois=await M.evaluate(()=>[window.__terramarInst.state.tab,(window.__terramarInst.state.log||[]).length]);
 chk("com o painel aberto, atalhos da ficha não disparam ("+antes+" / "+depois+")",JSON.stringify(antes)===JSON.stringify(depois));
 await M.click("#tmo-p .tmo-fx");await M.waitForTimeout(600);
 chk("'Voltar à ficha' fecha",await M.evaluate(()=>!document.getElementById("tmo-p").classList.contains("grande")));
 // botão Painel no relógio
 await M.click("#tmo-tp button.pn");await M.waitForTimeout(600);
 chk("botão Painel no relógio abre",await M.evaluate(()=>document.getElementById("tmo-p").classList.contains("grande")));
 // abrir ficha de jogador pelo Grupo fecha o painel e vai para a ficha
 await ir("Grupo");
 const idA=await A.evaluate(()=>window.__terramarCliente.id);
 await M.evaluate(id=>window.__terramarCliente.abrir(id),idA);await M.waitForTimeout(1500);
 chk("abrir ficha de jogador fecha o painel",await M.evaluate(()=>!document.getElementById("tmo-p").classList.contains("grande")&&window.__terramarInst.state.nome==="Ana"));
 await M.evaluate(()=>window.__terramarCliente.voltar());await M.waitForTimeout(1200);
 // jogador: sem painel grande, P não faz nada
 await A.keyboard.press("p");await A.waitForTimeout(500);
 chk("jogador não abre o painel do mestre",await A.evaluate(()=>!document.getElementById("tmo-p").classList.contains("grande")&&!window.__terramarPainel.abrir()));
 await A.click("#tmo-b");await A.waitForTimeout(500);
 chk("jogador não vê o botão do painel",await A.evaluate(()=>!document.getElementById("tmo-pmb")));
 // tela menor (1100px) continua usável
 const S=await pagina("Mestre2","mestre",1100);
 await S.evaluate(()=>window.__terramarPainel.abrir("classes"));await S.waitForTimeout(800);
 chk("1100px: sem rolagem horizontal",await S.evaluate(()=>document.getElementById("tmo-body").scrollWidth<=document.getElementById("tmo-body").clientWidth+2));
 await S.screenshot({path:"/tmp/v414-1100.png"});
 // desconectar fecha o painel
 await M.evaluate(()=>window.__terramarPainel.abrir());await M.waitForTimeout(500);
 await M.evaluate(()=>window.__terramarCliente.desligar());await M.waitForTimeout(1200);
 chk("desconectar fecha o painel grande",await M.evaluate(()=>!document.getElementById("tmo-p").classList.contains("grande")&&!document.body.classList.contains("tmo-pm-on")));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.14 OK":"V4.14 FALHOU");await br.close();mesa.parar();process.exit(ok?0:1);
})();
