// v4.8: transições (aba, tema, tela), cascata e itens novos
const {chromium}=require("playwright");
(async()=>{
 const br=await chromium.launch();const c=await br.newContext({viewport:{width:1440,height:900}});
 await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 const p=await c.newPage();const erros=[];p.on("pageerror",x=>erros.push(x.message));p.on("console",m=>{if(m.type()==="error")erros.push("console "+m.text());});
 await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);
 let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
 await p.waitForTimeout(300);
 chk("fluido carregado",await p.evaluate(()=>!!window.__terramarFluido&&!!document.getElementById("tmf-css")));
 await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));await p.waitForTimeout(1800);
 // troca de aba usa transição e termina aplicando o estado
 const r=await p.evaluate(async()=>{const I=window.__terramarInst;let vt=0;const o=document.startViewTransition.bind(document);document.startViewTransition=function(f){vt++;return o(f);};
  I.setState({tab:"habilidades"});await new Promise(r=>setTimeout(r,60));const meio=I.state.tab;await new Promise(r=>setTimeout(r,1700));
  return {vt,tab:I.state.tab,meio,painel:!!document.querySelector("[style*='tmPanelIn']")};});
 chk("troca de aba usa View Transition e aplica o estado "+JSON.stringify(r),r.vt===1&&r.tab==="habilidades"&&r.painel);
 // tema
 const t=await p.evaluate(async()=>{const I=window.__terramarInst;I.setState({night:true});await new Promise(r=>setTimeout(r,120));const cls=document.documentElement.className;await new Promise(r=>setTimeout(r,1800));return {cls,night:I.state.night,limpo:!/tmf-/.test(document.documentElement.className)};});
 chk("tema alterna com fusão longa "+JSON.stringify(t),t.night===true&&/tmf-tema/.test(t.cls)&&t.limpo);
 // itens novos animam
 const n=await p.evaluate(async()=>{const I=window.__terramarInst;I.setState({tab:"habilidades"});await new Promise(r=>setTimeout(r,900));let anim=0;const o=Element.prototype.animate;Element.prototype.animate=function(){anim++;return o.apply(this,arguments);};
  I.addHab&&0;const antes=document.querySelectorAll("[aria-label='Descrição da habilidade']").length;
  const b=[...document.querySelectorAll("button")].find(x=>/Nova habilidade/i.test(x.textContent));if(b)b.click();await new Promise(r=>setTimeout(r,700));
  return {anim,antes,depois:document.querySelectorAll("[aria-label='Descrição da habilidade']").length};});
 chk("habilidade nova entra animada "+JSON.stringify(n),n.depois===n.antes+1&&n.anim>=1);
 // reduzir movimento desliga tudo
 const ctx2=await br.newContext({viewport:{width:1200,height:800},reducedMotion:"reduce"});await ctx2.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 const q=await ctx2.newPage();await q.goto("file://"+__dirname+"/../app/ficha.html");await q.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);await q.waitForTimeout(300);
 const rm=await q.evaluate(async()=>{const I=window.__terramarInst;I.setState({titulo:false,portal:false});let vt=0;const o=document.startViewTransition.bind(document);document.startViewTransition=function(f){vt++;return o(f);};await new Promise(r=>setTimeout(r,300));I.setState({tab:"status"});await new Promise(r=>setTimeout(r,200));return {vt,tab:I.state.tab};});
 chk("com 'reduzir movimento' não há transição "+JSON.stringify(rm),rm.vt===0&&rm.tab==="status");
 chk("sem erros "+erros.join("|"),erros.length===0);
 await br.close();console.log(ok?"FLUIDO OK":"FLUIDO FALHOU");process.exit(ok?0:1);
})();
