// v4.9: abrir ficha de jogador vai direto para ela + seletor de jogadores + retrato + divindades da mesa
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m49-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 async function pagina(nome,papel){
  const c=await br.newContext({viewport:{width:1440,height:900}});
  await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();p.on("pageerror",x=>erros.push(nome+" PAGEERROR "+x.message));
  await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
  await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));
  await p.evaluate(([u,cod,sen,n])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen||undefined,nome:n}),[url,e.codigo,papel==="mestre"?e.senha:"",nome]);
  await p.waitForFunction(()=>window.__terramarCliente.estado==="online");await p.waitForTimeout(1000);return p;}
 let ok=true;const chk=(n,c)=>{console.log(c?"ok  ":"FALHA",n);if(!c)ok=false;};
 const M=await pagina("Mestre","mestre"),A=await pagina("Ana","jogador"),B=await pagina("Beto","jogador");
 const idA=await A.evaluate(()=>window.__terramarCliente.id),idB=await B.evaluate(()=>window.__terramarCliente.id);
 // retrato da Ana (imagem de verdade, gerada no navegador)
 const foto=await A.evaluate(()=>{const c=document.createElement("canvas");c.width=160;c.height=200;const x=c.getContext("2d");const g=x.createLinearGradient(0,0,160,200);g.addColorStop(0,"#d8b46a");g.addColorStop(1,"#7a1f2b");x.fillStyle=g;x.fillRect(0,0,160,200);x.fillStyle="#fff";x.beginPath();x.arc(80,70,34,0,7);x.fill();x.fillRect(40,120,80,80);return c.toDataURL("image/png");});
 await A.evaluate(f=>window.__terramarInst.setState(st=>({nome:"Ana Luz",portraits:{...st.portraits,"Ana Luz":f},portrait:f,divindade:"O Criador"})),foto);
 await B.evaluate(()=>window.__terramarInst.setState({nome:"Beto Forte"}));
 await A.waitForTimeout(2500);
 // 1) mestre está na tela de título e abre a ficha da Ana
 await M.evaluate(()=>window.__terramarInst.setState({titulo:true}));await M.waitForTimeout(900);
 await M.evaluate(id=>window.__terramarCliente.abrir(id),idA);await M.waitForTimeout(2500);
 let s=await M.evaluate(()=>{const i=window.__terramarInst.state;return {t:i.titulo,p:i.portal,nome:i.nome,port:!!i.portrait,tab:i.tab};});
 chk("abre direto na ficha (sai do título) ("+JSON.stringify(s)+")",s.t===false&&s.p===false&&s.nome==="Ana Luz");
 chk("retrato da Ana aparece no estado",s.port===true);
 await M.waitForTimeout(1500);
 chk("abrir a ficha não apaga o retrato da Ana (jogador e servidor)",await A.evaluate(()=>!!window.__terramarInst.state.portrait&&Object.keys(window.__terramarInst.state.portraits).length===1)&&Object.values(JSON.parse(fs.readFileSync(path.join(dir,"fichas",idA+".json"),"utf8")).portraits||{}).length===1);
 chk("retrato flutuante aparece na tela",await M.evaluate(()=>!!document.querySelector('img[alt="Retrato do herói"]')));
 await M.screenshot({path:"/tmp/v49-ficha.png"});
 // 2) seletor lateral
 const rail=await M.evaluate(()=>{const r=document.getElementById("tmo-r");if(!r||!r.classList.contains("on"))return null;return [...r.querySelectorAll(".j")].map(b=>b.textContent.replace(/\s+/g," ").trim()+(b.classList.contains("v")?"*":""));});
 chk("seletor aparece com os jogadores ("+JSON.stringify(rail)+")",rail&&rail.length===2&&rail.some(x=>/Ana Luz.*\*/.test(x))&&rail.some(x=>/Beto/.test(x)));
 chk("avatar da Ana usa o retrato",await M.evaluate(()=>[...document.querySelectorAll("#tmo-r .j")].some(b=>/Ana/.test(b.textContent)&&/url\(/.test(b.querySelector(".a").style.backgroundImage))));
 // 3) clicar em outro jogador troca automaticamente
 await M.click("#tmo-r .j:not(.v)");await M.waitForTimeout(2500);
 s=await M.evaluate(()=>({alvo:window.__terramarCliente.alvo,nome:window.__terramarInst.state.nome,t:window.__terramarInst.state.titulo}));
 chk("clique troca para a ficha do Beto automaticamente ("+JSON.stringify(s)+")",s.alvo===idB&&s.nome==="Beto Forte"&&!s.t);
 chk("retrato da Ana some e o do Beto (sem foto) não herda",await M.evaluate(()=>!window.__terramarInst.state.portrait));
 await M.click("#tmo-r .j:not(.v)");await M.waitForTimeout(2500);
 chk("volta para a Ana com o retrato",await M.evaluate(()=>window.__terramarCliente.alvo&&window.__terramarInst.state.nome==="Ana Luz"&&!!window.__terramarInst.state.portrait));
 // 4) painel da mesa fecha ao abrir ficha
 await M.click("#tmo-b");await M.waitForTimeout(500);
 chk("painel da mesa abre",await M.evaluate(()=>document.getElementById("tmo-p").className==="on"));
 await M.evaluate(id=>window.__terramarCliente.abrir(id),idB);await M.waitForTimeout(800);
 chk("abrir ficha fecha o painel",await M.evaluate(()=>document.getElementById("tmo-p").className!=="on"));
 // recolher
 await M.click("#tmo-r .t");await M.waitForTimeout(300);
 chk("seletor recolhe",await M.evaluate(()=>document.getElementById("tmo-r").classList.contains("rec")));
 await M.click("#tmo-r .t");await M.waitForTimeout(300);
 // 5) minha ficha
 await M.click("#tmo-r .m");await M.waitForTimeout(1500);
 chk("'Minha ficha' volta e esconde o seletor",await M.evaluate(()=>!window.__terramarCliente.alvo&&!document.getElementById("tmo-r").classList.contains("on")));
 // 6) divindades da mesa
 await M.evaluate(()=>window.__terramarCliente.deusesOp({k:"add",nome:"Solara",desc:"Deusa do sol e da colheita."}));await M.waitForTimeout(1200);
 const dv=p=>p.evaluate(()=>window.__terramarDados.DIVINDADES["Solara"]||null);
 chk("deus aparece para a Ana",(await dv(A))==="Deusa do sol e da colheita.");
 chk("deus aparece para o Beto e para o mestre",(await dv(B))&&(await dv(M)));
 chk("deus entra na lista de seleção da ficha",await A.evaluate(()=>Object.keys(window.__terramarDados.DIVINDADES).includes("Solara")));
 await A.evaluate(()=>window.__terramarInst.setState({divindade:"Solara"}));await A.waitForTimeout(2000);
 chk("jogador escolhe o deus da mesa e a ficha guarda",await A.evaluate(()=>window.__terramarInst.dadosFicha().divindade==="Solara"));
 await M.evaluate(id=>window.__terramarCliente.abrir(id),idA);await M.waitForTimeout(2500);
 chk("mestre vê a divindade escolhida pela Ana",await M.evaluate(()=>window.__terramarInst.state.divindade==="Solara"));
 await M.evaluate(()=>window.__terramarCliente.voltar());await M.waitForTimeout(800);
 // jogador não consegue cadastrar
 await A.evaluate(()=>{const C=window.__terramarCliente;const p=C.papel;C.papel="mestre";C.deusesOp({k:"add",nome:"Intruso",desc:"x"});C.papel=p;});await A.waitForTimeout(900);
 chk("jogador não cadastra divindade (servidor recusa)",!(await M.evaluate(()=>window.__terramarCliente.deuses.some(d=>d.nome==="Intruso"))));
 // quem entra depois também vê
 const Cc=await pagina("Caio","jogador");
 chk("quem entra depois já vê o deus",(await dv(Cc))==="Deusa do sol e da colheita.");
 // persistência no disco
 await M.waitForTimeout(1500);
 const mj=JSON.parse(fs.readFileSync(path.join(dir,"mesa.json"),"utf8"));
 chk("deus gravado no mesa.json",Array.isArray(mj.deuses)&&mj.deuses.some(d=>d.nome==="Solara"));
 // 7) aba Deuses do painel
 await M.evaluate(()=>window.__terramarPainel.abrir("deuses"));await M.waitForTimeout(700);
 chk("aba Deuses lista o deus",await M.evaluate(()=>!!document.querySelector("#tmo-dv textarea")&&/Nova divindade/.test(document.getElementById("tmo-dv").textContent)));
 await M.fill("#tmo-dv input[placeholder^='Nome']","Noctis");await M.fill("#tmo-dv textarea[placeholder^='Descrição']","Senhor das marés e da noite.");
 await M.click("#tmo-dv >> text=Adicionar divindade");await M.waitForTimeout(1200);
 chk("cadastrar pela aba funciona e chega ao jogador",(await A.evaluate(()=>window.__terramarDados.DIVINDADES["Noctis"]))==="Senhor das marés e da noite.");
 await M.screenshot({path:"/tmp/v49-deuses.png"});
 // editar e remover
 const idN=await M.evaluate(()=>window.__terramarCliente.deuses.find(d=>d.nome==="Noctis").id);
 await M.evaluate(id=>window.__terramarCliente.deusesOp({k:"edit",id,nome:"Noctis Mar",desc:"Novo."}),idN);await M.waitForTimeout(1000);
 chk("editar atualiza para todos",(await A.evaluate(()=>window.__terramarDados.DIVINDADES["Noctis Mar"]))==="Novo."&&!(await A.evaluate(()=>"Noctis" in window.__terramarDados.DIVINDADES)));
 await M.evaluate(id=>window.__terramarCliente.deusesOp({k:"del",id}),idN);await M.waitForTimeout(1000);
 chk("remover tira de todos",!(await A.evaluate(()=>"Noctis Mar" in window.__terramarDados.DIVINDADES)));
 chk("duplicado e vazio são ignorados",await (async()=>{await M.evaluate(()=>{const C=window.__terramarCliente;C.deusesOp({k:"add",nome:"solara",desc:"dup"});C.deusesOp({k:"add",nome:"  ",desc:"vazio"});});await M.waitForTimeout(900);return (await M.evaluate(()=>window.__terramarCliente.deuses.length))===1;})());
 // 8) campos da aba Deuses: limite e contador visíveis
 chk("campos têm limite (40 / 1200) e contador",await M.evaluate(()=>{const dv=document.getElementById("tmo-dv");const ins=dv.querySelector("input"),tx=dv.querySelector("textarea");return ins.maxLength===40&&tx.maxLength===1200&&dv.querySelectorAll(".cn").length>=2&&/\/ 1200/.test(dv.textContent);}));
 await M.fill("#tmo-dv textarea[placeholder^='Descrição']","x".repeat(1300));
 chk("texto passa de 1200? não: o campo corta",(await M.inputValue("#tmo-dv textarea[placeholder^='Descrição']")).length===1200);
 chk("campo estilizado (fundo escuro, borda)",await M.evaluate(()=>{const c=getComputedStyle(document.querySelector("#tmo-dv textarea"));return c.backgroundColor!=="rgba(0, 0, 0, 0)"&&c.backgroundColor!=="rgb(255, 255, 255)"&&parseFloat(c.borderTopWidth)>=1;}));
 // 9) desconectado: a aba de conexão não mostra o cadastro de divindades
 const D=await br.newContext({viewport:{width:1440,height:900}});await D.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[],hospedar:async()=>({}),parar:async()=>({})};});
 const X=await D.newPage();await X.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await X.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
 await X.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));await X.waitForTimeout(800);await X.click("#tmo-b");await X.waitForTimeout(600);
 chk("desconectado: conexão não expõe divindades",await X.evaluate(()=>{const p=document.getElementById("tmo-p");return !!p&&!/Divindades/i.test(p.textContent)&&!p.querySelector(".tmo-pre,.tmo-dv");}));
 chk("desconectado: não existe aba Deuses",await X.evaluate(()=>![...document.querySelectorAll(".tmo-tab")].some(b=>/Deuses/.test(b.textContent))));
 chk("jogador conectado também não tem aba Deuses",await A.evaluate(()=>{document.getElementById("tmo-b").click();return ![...document.querySelectorAll(".tmo-tab")].some(b=>/Deuses/.test(b.textContent));}));
 chk("sem erros de página: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.9 OK":"V4.9 FALHOU");await br.close();mesa.parar&&mesa.parar();process.exit(ok?0:1);
})();
