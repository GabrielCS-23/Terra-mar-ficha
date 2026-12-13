// v5.3: redesign do conteúdo das abas, janelas e Mapa — peças por variável, estados preservados, nas aparências
const {chromium}=require("playwright");const path=require("path");
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
(async()=>{
 const br=await chromium.launch();const p=await br.newPage({viewport:{width:1600,height:900}});const erros=[];p.on("pageerror",x=>erros.push(x.message));
 await p.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 await p.goto("file://"+path.join(__dirname,"../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);
 await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false,nome:"Ana"}));await p.waitForTimeout(1000);
 const aba=async t=>{await p.evaluate(t=>window.__terramarInst.setState({tab:t}),t);await p.waitForTimeout(700);};
 const est=(sel,prop,pseudo)=>p.evaluate(([s,pr,ps])=>{const e=document.querySelector(s);return e?getComputedStyle(e,ps||null)[pr]:null;},[sel,prop,pseudo]);
 for(const tema of ["terramar","blood"]){
  await p.evaluate(t=>window.__terramarInst.setState({tema:t,night:false}),tema);await aba("identidade");
  const placa=await est('.gb-corpo div[style*="var(--c95),var(--c96)"]',"backgroundImage");
  chk(tema+": placas de número escuras (Nível, PV, PA, Rank)",/rgba\((8, 26, 48|6, 2, 3)/.test(placa||""));
  const pvCor=await p.evaluate(()=>{const b=document.querySelector('.gb-corpo div[title="Pontos de vida"] b');return b&&getComputedStyle(b).color;});
  chk(tema+": PV na placa com a cor da barra ("+pvCor+")",pvCor==="rgb(143, 240, 168)"||pvCor==="rgb(255, 143, 158)");
  const cart=await est('.gb-corpo div[style*="var(--c111),var(--c112)"]',"backgroundImage");
  chk(tema+": cartões de vidro",/rgba\((255, 255, 255, 0.82|40, 14, 19)/.test(cart||""));
  const sub=await est('.gb-corpo div[style*="width: 9px; height: 9px; transform: rotate(45deg)"]',"width");
  chk(tema+": subtítulos com o losango de cristal maior ("+sub+")",sub==="12px");
  await aba("atributos");
  const campo=await est(".gb-corpo input[type=text],.gb-corpo input[type=number]","backgroundImage");
  chk(tema+": campos no vidro da aparência",/rgba\((255, 255, 255, 0.95|10, 4, 5)/.test(campo||""));
  await aba("mesa");
  // alternância: o escolhido ganha o feixe, os outros ficam apagados (o estado da ficha continua valendo)
  const tg=await p.evaluate(()=>{const bs=[...document.querySelectorAll(".gb-corpo button")];const nor=bs.find(b=>b.textContent.trim()==="Normal"),van=bs.find(b=>b.textContent.trim()==="Vantagem");return {nor:getComputedStyle(nor).backgroundImage.slice(0,60),van:getComputedStyle(van).opacity};});
  chk(tema+": alternância com feixe no escolhido "+JSON.stringify(tg),/rgba\(255, 255, 255, 0.9\)/.test(tg.nor)&&tg.van==="0.86");
  await p.evaluate(()=>[...document.querySelectorAll(".gb-corpo button")].find(b=>b.textContent.trim()==="Vantagem").click());await p.waitForTimeout(300);
  const tg2=await p.evaluate(()=>{const bs=[...document.querySelectorAll(".gb-corpo button")];const van=bs.find(b=>b.textContent.trim()==="Vantagem");return {modo:window.__terramarInst.state.rollMode||window.__terramarInst.state.modoRolagem,bg:getComputedStyle(van).backgroundImage.slice(0,80)};});
  chk(tema+": clicar troca o escolhido e o feixe acompanha "+JSON.stringify(tg2),/rgba\(255, 255, 255, 0.9\)/.test(tg2.bg));
  await p.evaluate(()=>[...document.querySelectorAll(".gb-corpo button")].find(b=>b.textContent.trim()==="Normal").click());await p.waitForTimeout(200);
 }
 // janela da ficha: vidro e o fio de luz
 await p.evaluate(()=>window.__terramarInst.setState({tema:"terramar",notaAberta:true}));await p.waitForTimeout(700);
 const fio=await est('.gb-palco [style*="tmModalIn"]',"backgroundImage","::before");
 chk("janelas com o fio de luz no topo",/linear-gradient/.test(fio||""));
 await p.keyboard.press("Escape");await p.waitForTimeout(300);
 // mapa: aba escolhida com feixe
 await p.evaluate(()=>{const b=document.getElementById("tmm-nav");b&&b.click();});await p.waitForTimeout(1500);
 const mp=await est("#tmm .tmm-tab.on","backgroundImage");
 chk("Mapa: aba escolhida com o feixe",/linear-gradient/.test(mp||""));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V5.3 OK":"V5.3 FALHOU");await br.close();process.exit(ok?0:1);
})();
