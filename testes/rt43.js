// v4.3: exportar → importar mantém habilidades novas; sanitizador limita
const {chromium}=require("playwright");
(async()=>{const br=await chromium.launch();const c=await br.newContext();await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
const p=await c.newPage();const er=[];p.on("pageerror",e=>er.push(e.message));await p.goto("file://"+__dirname+"/../app/ficha.html");await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);
const r=await p.evaluate(()=>{const I=window.__terramarInst,o=[];const e=(c,m)=>{if(!c)o.push(m)};
 const d=I.dadosFicha();d.habs=[{nome:"A",lv:9,turno:"15 turnos",danoTipo:"PV",dano:"2d6+3",alvo:"3"},{nome:"B",lv:0,turno:"lixo",alvo:"todos",danoTipo:"Curativo"},{nome:"C",turno:"9 dias",lv:3}];
 const ok=I.aplicarFicha(d);
 const h=I.state.habs;e(h.length===3,"3 habs ("+h.length+")");
 e(h[0].lv===5,"lv 9→5");e(h[0].turno==="12 TURNOS","turno 15→12 turnos ("+h[0].turno+")");e(h[0].danoTipo==="PV"&&h[0].dano==="2d6+3"&&h[0].alvo==="3","tipo PV e alvo 3 preservados");e(!("cura" in h[0])&&!("efTipo" in h[0]),"sem campos antigos");
 e(h[1].lv===1,"lv 0→1");e(h[1].alvo==="si"&&h[1].danoTipo==="—","alvo e tipo inválidos viram padrão");e(h[1].turno==="SEMPRE"||/TURNO/.test(h[1].turno),"turno lixo normalizado ("+h[1].turno+")");
 e(h[2].turno==="7 DIAS","9 dias→7 dias ("+h[2].turno+")");
 return {o,ok,fn:Object.getOwnPropertyNames(Object.getPrototypeOf(I)).filter(n=>/import|aplicarDados|carregar/i.test(n))};});
console.log(JSON.stringify(r));console.log(er.length?"ERROS "+er:"fim");await br.close()})();
