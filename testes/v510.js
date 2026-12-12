// v5.1: visual "Céu de Granblue" — peças marcadas, menu com feixe, vidro, noite, Blood intacto, cartão de rolagem
const {chromium}=require("playwright");const path=require("path");
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
(async()=>{
 const br=await chromium.launch();const p=await br.newPage({viewport:{width:1600,height:900}});const erros=[];p.on("pageerror",x=>erros.push(x.message));
 await p.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 await p.goto("file://"+path.join(__dirname,"../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);
 await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false,nome:"Ana"}));await p.waitForTimeout(1200);
 const pecas=await p.evaluate(()=>["gb-palco","gb-ceu","gb-topo","gb-placa","gb-navcol","gb-feixe","gb-nav","gb-painel","gb-cab","gb-titulo","gb-corpo","gb-vitrine","gb-retrato","gb-nome","gb-rodape","gb-raios","gb-luz"].filter(c=>!document.querySelector("."+c)));
 chk("todas as peças marcadas ("+pecas.join(",")+")",!pecas.length);
 chk("11 botões no menu, um selecionado",await p.evaluate(()=>document.querySelectorAll(".gb-nav").length>=11&&document.querySelectorAll('.gb-nav[data-on="1"]').length===1));
 await p.evaluate(()=>[...document.querySelectorAll(".gb-nav")].find(b=>/Combate/.test(b.textContent)).click());await p.waitForTimeout(150);
 const t=await p.evaluate(()=>({on:document.querySelector('.gb-nav[data-on="1"]').textContent.trim(),aba:document.querySelector(".gb-palco").dataset.aba,varre:document.querySelector(".gb-cab").classList.contains("gb-troca")}));
 chk("clique no menu troca a aba, marca o botão e passa a luz no título "+JSON.stringify(t),t.on==="Combate"&&t.aba==="combate"&&t.varre);
 const est=await p.evaluate(()=>{const c=s=>getComputedStyle(document.querySelector(s));return {painel:c(".gb-painel").backdropFilter,placa:c(".gb-placa").backgroundImage,nav:c('.gb-nav[data-on="1"]').color,feixe:c(".gb-feixe").backgroundImage,rod:c(".gb-rodape").backgroundImage};});
 chk("vidro no painel, placas escuras, feixe azul e rodapé escuro",/blur/.test(est.painel)&&/rgba\(8, 26, 48/.test(est.placa)&&/rgb\(255, 255, 255\)/.test(est.nav)&&/54, 165, 228/.test(est.feixe)&&/6, 22, 42/.test(est.rod));
 // noite: palco invertido, mas menu/placas/rodapé "desinvertidos"
 await p.evaluate(()=>window.__terramarInst.setState({night:true}));await p.waitForTimeout(400);
 const n=await p.evaluate(()=>({attr:document.querySelector(".gb-palco").dataset.noite,nav:getComputedStyle(document.querySelector(".gb-navcol")).filter,pl:getComputedStyle(document.querySelector(".gb-placa")).filter,rod:getComputedStyle(document.querySelector(".gb-rodape")).filter}));
 chk("à noite as peças escuras continuam escuras "+JSON.stringify(n),n.attr==="1"&&/invert\(1\)/.test(n.nav)&&/invert\(1\)/.test(n.pl)&&/invert\(1\)/.test(n.rod));
 await p.evaluate(()=>window.__terramarInst.setState({night:false,tema:"blood"}));await p.waitForTimeout(500);
 const b=await p.evaluate(()=>({tema:document.querySelector(".gb-palco").dataset.tema,placa:getComputedStyle(document.querySelector(".gb-placa")).backgroundImage}));
 chk("Blood fica com o visual dele (sem a pele nova)",b.tema==="blood"&&!/rgba\(8, 26, 48/.test(b.placa));
 await p.evaluate(()=>window.__terramarInst.setState({tema:"terramar"}));await p.waitForTimeout(300);
 // modo leve: CSS existe e desliga as animações contínuas
 await p.evaluate(()=>document.documentElement.classList.add("gb-leve"));await p.waitForTimeout(100);
 chk("modo leve para PCs fracos",await p.evaluate(()=>getComputedStyle(document.querySelector(".gb-ceu")).animationName==="none"&&getComputedStyle(document.querySelector(".gb-raios")).display==="none"));
 // cartão de rolagem (Foundry): caixa do total ocupa a largura
 await p.evaluate(()=>{const d=document.createElement("div");d.id="tst";d.style.cssText="position:fixed;left:10px;top:10px;width:380px;display:flex;flex-direction:column";d.innerHTML='<div class="tmo-roll" style="--c:#7fe39a"><div class="q"><b>Ana</b></div><div class="l">Teste d20</div><div class="n">17</div><div class="dt">d20 17</div><div class="v">Sucesso</div></div>';document.body.appendChild(d);});
 const rc=await p.evaluate(()=>{const n=document.querySelector("#tst .n").getBoundingClientRect(),c=document.querySelector("#tst .tmo-roll").getBoundingClientRect();return {nw:n.width,cw:c.width,h:c.height};});
 chk("cartão de rolagem com o total em caixa larga "+JSON.stringify(rc),rc.nw>rc.cw*0.8&&rc.h>110);
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V5.1 OK":"V5.1 FALHOU");await br.close();process.exit(ok?0:1);
})();
