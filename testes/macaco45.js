// v4.5: teste do macaco — clica em tudo (botões, campos, selects) em cada aba/tema e procura erros de JS
const {chromium}=require("playwright");
let seed=12345;const rnd=()=>(seed=(seed*1664525+1013904223)%4294967296)/4294967296;
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:1366,height:800},acceptDownloads:true});
 await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};window.confirm=()=>true;window.alert=()=>{};window.prompt=()=>"x";});
 const p=await c.newPage();const erros=[];p.on("pageerror",e=>erros.push(e.message+" @"+(e.stack||"").split("\n")[1]));p.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource|ERR_FILE|net::/.test(m.text()))erros.push("console: "+m.text())});
 p.on("filechooser",fc=>fc.setFiles([]).catch(()=>{}));p.on("dialog",d=>d.accept().catch(()=>{}));
 await p.goto("file://"+__dirname+"/../app/ficha.html");await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);
 await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));await p.getByText("Iniciar aventura").first().click().catch(()=>{});
 p.setDefaultTimeout(600);let cliques=0;
 for(const tema of ["terramar","blood","oblivion"]){
  await p.evaluate(t=>window.__terramarInst.setState({tema:t}),tema);
  for(const tab of ["identidade","atributos","status","combate","habilidades","inventario","historia","anotacoes","aliados","mesa","sistema"]){
   console.log("tema",tema,"aba",tab);
   for(let rodada=0;rodada<1;rodada++){
    await p.evaluate(t=>window.__terramarInst.setState({tab:t}),tab);await p.waitForTimeout(150);
    const n=await p.locator("button:visible, [role=button]:visible, input:visible, select:visible").count();
    const idx=[...Array(Math.min(n,200)).keys()].sort(()=>rnd()-.5).slice(0,22);
    for(const i of idx){
     const el=p.locator("button:visible, [role=button]:visible, input:visible, select:visible").nth(i);
     try{const tag=await el.evaluate(e=>e.tagName+(e.type||""));
      if(/INPUTfile/.test(tag))continue;
      if(/INPUT(text|number|search|)$/.test(tag)){await el.fill(["","9999","-5","<b>x</b>","a".repeat(60),"2d6+3"][Math.floor(rnd()*6)],{timeout:200});}
      else if(/SELECT/.test(tag)){const o=await el.locator("option").count();if(o)await el.selectOption({index:Math.floor(rnd()*o)},{timeout:200});}
      else await el.click({timeout:200,force:true,noWaitAfter:true});
      cliques++;await p.keyboard.press("Escape");
     }catch(e){}
     // tira o foco de modais
    }
    const st=await p.evaluate(()=>{const s=window.__terramarInst.state;return {pv:s.pv,pa:s.pa,nv:window.__terramarInst.nivelDe(window.__terramarInst.poderParts().total).nivel}});
    if(!Number.isFinite(st.pv)||!Number.isFinite(st.pa)||st.pv<0||st.pa<0) erros.push("estado inválido "+JSON.stringify(st));
   }
  }
 }
 const ser=await p.evaluate(()=>{try{const d=window.__terramarInst.exportarFicha?window.__terramarInst.exportarFicha():null;return d?"ok":"sem export"}catch(e){return "ERRO "+e.message}});
 console.log("cliques/campos:",cliques,"export:",ser);
 console.log(erros.length?"ERROS:\n"+[...new Set(erros)].slice(0,15).join("\n"):"MACACO LIMPO");await br.close();process.exit(erros.length?1:0)})();
