// v4.3: varredura geral — cada aba × tema × tamanho: erros, rolagem lateral, elementos fora da tela
const {chromium}=require("playwright");let f=[];
(async()=>{const br=await chromium.launch();
for(const vp of [{width:1366,height:768},{width:900,height:620}]){
 const c=await br.newContext({viewport:vp});
 await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 const p=await c.newPage();const erros=[];p.on("pageerror",e=>erros.push(e.message));p.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource/.test(m.text()))erros.push("console: "+m.text().slice(0,160))});
 await p.goto("file://"+__dirname+"/../app/ficha.html");await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);
 await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));await p.getByText("Iniciar aventura").first().click().catch(()=>{});await p.waitForTimeout(500);
 await p.evaluate(()=>{const I=window.__terramarInst;I.setState({habs:[{nome:"Habilidade de nome bem comprido para testar quebra de linha",range:"10m",dano:"2d6+3",turno:"3 TURNOS",lv:5,desc:"Descrição".repeat(40),fav:true,cd:2,cdd:0,passiva:false,racial:false,danoTipo:"PV",img:""}]});});
 for(const tema of ["terramar","blood","oblivion"]){
  await p.evaluate(t=>window.__terramarInst.setState({tema:t}),tema);
  for(const tab of ["identidade","atributos","status","combate","habilidades","inventario","historia","anotacoes","aliados","mesa","sistema"]){
   await p.evaluate(t=>window.__terramarInst.setState({tab:t}),tab);await p.waitForTimeout(220);
   const r=await p.evaluate(()=>{const W=document.documentElement.clientWidth;const o=[];document.querySelectorAll("body *").forEach(e=>{const b=e.getBoundingClientRect();if(b.width>0&&b.height>0&&getComputedStyle(e).position!=="fixed"&&b.right>W+4&&!e.closest("[style*='overflow']")&&!e.closest("#tmo-p,#tmm,.tm-sl")&&o.length<3)o.push((e.tagName+"."+(e.className||"")).toString().slice(0,50)+" r="+Math.round(b.right))});return {sw:document.documentElement.scrollWidth-W,o}});
   if(r.sw>6) f.push(vp.width+" "+tema+" "+tab+": rolagem lateral "+r.sw+"px "+JSON.stringify(r.o));
  }
 }
 if(erros.length) f.push(vp.width+": erros "+[...new Set(erros)].join(" | "));
 await c.close();
}
console.log(f.length?"ACHADOS:\n"+f.join("\n"):"VARREDURA LIMPA");await br.close();})();
