// v5.6.3: achados da investigação (fuzz de dados, varredura do celular)
// - renomear na estante um herói que não está aberto mantém a arte dele
// - abrir um herói não zera, nem por um instante, as artes da estante
// - "Ctrl+Z desfaz" funciona mesmo apagando um herói logo depois de criá-lo
// - celular: a ficha não escorrega para o lado, estante/atributos/mochila/cabeçalhos cabem na tela
const {chromium}=require("playwright");const path=require("path"),fs=require("fs"),os=require("os");
const {criarMesa}=require("../app/mesa.js");
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
const png=n=>"data:image/png;base64,"+Buffer.from("arte-"+n).toString("base64");
(async()=>{
 const br=await chromium.launch();const erros=[];
 // ---------- PC: estante ----------
 const ctx=await br.newContext({viewport:{width:1500,height:900}});
 await ctx.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 const p=await ctx.newPage();p.on("pageerror",x=>erros.push(x.message));
 await p.goto("file://"+path.join(__dirname,"../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);await p.waitForTimeout(500);
 const ev=(f,a)=>p.evaluate(f,a);
 await ev(()=>window.__terramarInst.setState({titulo:false}));await p.waitForTimeout(200);
 // três heróis, cada um com a sua arte
 for(let k=1;k<=3;k++){await ev(()=>window.__terramarInst.renderVals().novaFicha());await p.waitForTimeout(250);
   await ev(([n,u])=>window.__terramarInst.setState(st=>({nome:n,portrait:u,portraits:{...st.portraits,[n]:u}})),["Herói "+k,png(k)]);await p.waitForTimeout(250);}
 await ev(()=>window.__terramarInst.renderVals().abrirPortal());await p.waitForTimeout(700);
 // 1) renomear o Herói 1 (fechado) pela estante
 await ev(()=>{const I=window.__terramarInst;const i=I.state.heroes.findIndex(h=>h.nome==="Herói 1");I.renderVals().heroCards[i].setNome({target:{value:"Aelin"}});});await p.waitForTimeout(200);
 const r1=await ev(()=>Object.keys(window.__terramarInst.state.portraits).sort());
 chk("renomear na estante um herói fechado leva a arte junto "+JSON.stringify(r1),r1.join()==="Aelin,Herói 2,Herói 3");
 // 2) abrir um herói: as artes da estante continuam lá o tempo todo (amostra logo depois do clique, antes da transição)
 const r2=await ev(()=>{const I=window.__terramarInst;const i=I.state.heroes.findIndex(h=>h.nome==="Herói 2");I.renderVals().heroCards[i].entrar();
   return Object.keys(I.state.portraits||{}).length;});
 await p.waitForFunction(()=>!window.__terramarInst.state.portal&&window.__terramarInst.state.nome==="Herói 2",null,{timeout:4000}).catch(()=>{});
 const r2b=await ev(()=>{const s=window.__terramarInst.state;return {n:Object.keys(s.portraits).length,foto:s.portrait};});
 chk("abrir um herói não zera as artes nem por um instante (logo após o clique: "+r2+", depois: "+r2b.n+")",r2===3&&r2b.n===3);
 chk("e a foto exibida é a do herói aberto",r2b.foto===png(2));
 // 3) criar e apagar na hora; Ctrl+Z traz de volta, com a ficha
 await ev(()=>window.__terramarInst.renderVals().novaFicha());await p.waitForTimeout(120);
 await ev(()=>window.__terramarInst.setState({historia:"Nasceu numa tempestade."}));await p.waitForTimeout(80);
 await ev(()=>window.__terramarInst.renderVals().abrirPortal());await p.waitForTimeout(150);
 const antes=await ev(()=>window.__terramarInst.state.heroes.length);
 await ev(()=>{const I=window.__terramarInst;const i=I.state.heroes.findIndex(h=>h.nome==="Herói 3");I.renderVals().heroCards[i].remover();});
 await ev(()=>{const I=window.__terramarInst;const i=I.state.heroes.findIndex(h=>h.nome==="Herói 3");I.renderVals().heroCards[i].remover();});await p.waitForTimeout(120);
 const meio=await ev(()=>window.__terramarInst.state.heroes.length);
 await p.keyboard.press("Control+z");await p.waitForTimeout(700);
 const depois=await ev(()=>{const s=window.__terramarInst.state;const h=s.heroes.find(h=>h.nome==="Herói 3");return {n:s.heroes.length,temFicha:!!(h&&h.ficha),arte:!!s.portraits["Herói 3"]};});
 chk("apagar logo depois de mexer e dar Ctrl+Z devolve o herói ("+antes+" → "+meio+" → "+depois.n+")",meio===antes-1&&depois.n===antes&&depois.temFicha);
 chk("com a arte dele",depois.arte);
 await ctx.close();
 // ---------- celular ----------
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"v563-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);
 const cc=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:"Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36"});
 const c=await cc.newPage();c.on("pageerror",x=>erros.push("celular: "+x.message));
 await c.goto("http://127.0.0.1:"+e.porta+"/?codigo="+e.codigo);await c.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&document.body.classList.contains("tmo-cel"),null,{timeout:20000});await c.waitForTimeout(600);
 const ce=(f,a)=>c.evaluate(f,a);
 await ce(()=>window.__terramarInst.setState({titulo:false}));await c.waitForTimeout(1200);
 const est=await ce(()=>{const h=document.querySelector(".gb-etit");const r=h.getBoundingClientRect();return {l:r.left,r:r.right,fs:parseFloat(getComputedStyle(h).fontSize)};});
 chk("celular: título da estante cabe na tela "+JSON.stringify(est),est.l>=0&&est.r<=390&&est.fs<=32);
 await ce(()=>window.__terramarInst.setState({portal:false,tab:"identidade"}));await c.waitForTimeout(900);
 for(const t of ["atributos","status","sistema","mesa","aliados"]){await ce(t=>window.__terramarInst.setState({tab:t}),t);await c.waitForTimeout(700);}
 const pal=await ce(()=>{const p=document.querySelector(".gb-palco");return {sl:p.scrollLeft,ov:getComputedStyle(p).overflowX};});
 chk("celular: trocar de aba não empurra a ficha para o lado "+JSON.stringify(pal),pal.sl===0&&pal.ov==="clip");
 await ce(()=>window.__terramarInst.setState({tab:"atributos"}));await c.waitForTimeout(1300);
 const mais=await ce(()=>{const b=document.querySelector('[aria-label="Aumentar Força"]');const r=b.getBoundingClientRect();const x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return b.contains(x);});
 chk("celular: o botão + dos atributos não fica embaixo do MOD",mais);
 const dentro=async(tab,sel)=>{await ce(t=>window.__terramarInst.setState({tab:t}),tab);await c.waitForTimeout(1300);
   return ce(sel=>{const corpo=document.querySelector(".gb-corpo").getBoundingClientRect();return [...document.querySelectorAll(".gb-corpo button,.gb-corpo input")].filter(b=>new RegExp(sel).test(b.textContent+" "+(b.getAttribute("aria-label")||""))).map(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.left>=corpo.left-1&&r.right<=corpo.right+1;});},sel);};
 const ds=await dentro("status","Descanso");chk("celular: botão Descanso visível",ds.length>0&&ds.every(Boolean));
 const ex=await dentro("anotacoes","Exportar");chk("celular: botão Exportar das anotações visível",ex.length>0&&ex.every(Boolean));
 await ce(()=>window.__terramarInst.setState({tab:"inventario"}));await c.waitForTimeout(1200);
 await ce(()=>{const b=[...document.querySelectorAll(".gb-palco button")].find(b=>/Novo item/i.test(b.textContent));b&&b.click();});await c.waitForTimeout(400);
 const it=await dentro("inventario","Duplicar item|Remover item|Quantidade do item|Nome do item");chk("celular: linha da mochila cabe na tela ("+it.length+" controles)",it.length>=4&&it.every(Boolean));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V5.6.3 OK":"V5.6.3 FALHOU");await br.close();mesa.parar();process.exit(ok?0:1);
})();
