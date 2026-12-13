// v5.4: telas de entrada — menu do título (mouse e teclado), estante, janelas e abertura
const {chromium}=require("playwright");const path=require("path");
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
(async()=>{
 const br=await chromium.launch();const erros=[];
 const nova=async()=>{const p=await br.newPage({viewport:{width:1600,height:900}});p.on("pageerror",x=>erros.push(x.message));
  await p.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  await p.goto("file://"+path.join(__dirname,"../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);await p.waitForTimeout(1800);return p;};
 let p=await nova();
 const itens=await p.evaluate(()=>[...document.querySelectorAll(".gb-tmenu .gb-titem")].map(b=>b.textContent.trim()));
 chk("menu do título com Iniciar, Mesa online e Mapa ("+itens.join(" | ")+")",itens[0]==="Iniciar Aventura"&&itens.includes("Mesa online")&&itens.includes("Mapa de Terra-Mar"));
 chk("o botão antigo continua com o mesmo nome acessível",await p.evaluate(()=>!!document.querySelector('[aria-label="Iniciar aventura"]')));
 await p.keyboard.press("ArrowDown");await p.waitForTimeout(150);
 chk("seta para baixo foca o primeiro item",await p.evaluate(()=>document.activeElement.textContent.trim()==="Iniciar Aventura"));
 await p.keyboard.press("ArrowUp");await p.waitForTimeout(150);
 chk("seta para cima dá a volta até o último",await p.evaluate(()=>document.activeElement.textContent.trim()==="Mapa de Terra-Mar"));
 const foco=await p.evaluate(()=>getComputedStyle(document.activeElement).backgroundImage.slice(0,60));
 chk("item focado ganha o feixe",/linear-gradient\(90deg, rgba\(255, 255, 255/.test(foco));
 await p.keyboard.press("ArrowDown");await p.keyboard.press("ArrowDown");await p.waitForTimeout(100);
 await p.keyboard.press("Enter");await p.waitForTimeout(700);
 chk("Enter em Mesa online abre o painel da mesa",await p.evaluate(()=>document.getElementById("tmo-p").className==="on"&&window.__terramarInst.state.titulo===true));
 await p.close();
 p=await nova();
 await p.keyboard.press("ArrowDown");await p.keyboard.press("Enter");await p.waitForTimeout(1700);
 chk("Enter em Iniciar aventura leva à estante",await p.evaluate(()=>window.__terramarInst.state.titulo===false&&window.__terramarInst.state.portal===true));
 // estante com heróis
 await p.evaluate(()=>document.querySelector(".gb-novo").click());await p.waitForTimeout(1200);
 await p.evaluate(()=>document.querySelector(".gb-rodape button").click());await p.waitForTimeout(1200);
 const carta=await p.evaluate(()=>{const c=document.querySelector(".gb-heroi");if(!c)return null;const r=c.lastElementChild;return {fundo:getComputedStyle(r).backgroundImage.slice(0,40),cor:getComputedStyle(r.querySelector("b")).color};});
 chk("carta do herói com a placa escura de Nível e Poder "+JSON.stringify(carta),carta&&/rgba\(8, 26, 48/.test(carta.fundo)&&carta.cor==="rgb(255, 255, 255)");
 chk("barra de botões da estante no estilo novo",await p.evaluate(()=>/linear-gradient/.test(getComputedStyle(document.querySelector(".gb-ebtns button")).backgroundImage)));
 await p.evaluate(()=>document.querySelector(".gb-nacao").click());await p.waitForTimeout(800);
 chk("janela da nação em vidro com o fio de luz",await p.evaluate(()=>{const j=document.querySelector(".gb-janela");return !!j&&/linear-gradient/.test(getComputedStyle(j,"::before").backgroundImage);}));
 await p.close();
 // abertura do app
 p=await br.newPage({viewport:{width:980,height:580}});p.on("pageerror",x=>erros.push("abertura "+x.message));
 await p.goto("file://"+path.join(__dirname,"../app/carregando.html"));await p.waitForTimeout(500);await p.evaluate(()=>window.__prog(.5));await p.waitForTimeout(100);
 chk("abertura mostra a porcentagem na barra",await p.evaluate(()=>document.getElementById("pct").textContent==="50%"));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V5.4 OK":"V5.4 FALHOU");await br.close();process.exit(ok?0:1);
})();
