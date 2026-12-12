// v4.8: atributos em 0, interruptores de crítico, dreno nas habilidades
const {chromium}=require("playwright");
(async()=>{
 const br=await chromium.launch();const c=await br.newContext({viewport:{width:1440,height:1000}});
 await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 const p=await c.newPage();const erros=[];p.on("pageerror",x=>erros.push(x.message));
 await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);
 let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
 await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));
 // 1) atributos
 const r=await p.evaluate(()=>{const I=window.__terramarInst;I.aplicarRaca("Humano");const a=Object.values(I.state.attrs);I.aplicarRaca("Orc");const o=I.state.attrs;return {humano:a,orc:o};});
 chk("raça Humano começa com atributos 0 "+JSON.stringify(r.humano),r.humano.every(v=>v===0));
 chk("Orc soma só o bônus racial (Força 5) "+JSON.stringify(r.orc),r.orc["Força"]===5&&r.orc["Destreza"]===0);
 // 2) crítico / falha crítica no d20
 const d20=await p.evaluate(()=>{const I=window.__terramarInst;const res={};
  const forca=(n)=>{I.rnd=()=>n;I.rollNamed("t",20,0);return I.state.roll.veredito;};
  res.f1=forca(1);res.c20=forca(20);
  I.setState({semFalhaCrit:true});res.f1off=forca(1);res.c20on=forca(20);
  I.setState({semCrit:true});res.c20off=forca(20);
  I.setState({semFalhaCrit:false,semCrit:false});return res;});
 chk("d20: 1 = Falha extrema "+d20.f1,d20.f1==="Falha extrema");chk("d20: 20 = Sucesso extremo "+d20.c20,d20.c20==="Sucesso extremo");
 chk("falha crítica desligada: 1 vira Falha ("+d20.f1off+") e 20 segue extremo",d20.f1off==="Falha"&&d20.c20on==="Sucesso extremo");
 chk("crítico desligado: 20 vira Sucesso ("+d20.c20off+")",d20.c20off==="Sucesso");
 // dano: todos no máximo
 const dano=await p.evaluate(()=>{const I=window.__terramarInst;I.setState(st=>({dano:{...st.dano,cortante:{...st.dano.cortante,base:0,dado:"2d6"}}}));
  const res={};const f=n=>{I.rnd=()=>n;I.atacarTipo("cortante");return I.state.roll.total;};
  res.crit=f(6);res.fal=f(1);I.setState({semCrit:true,semFalhaCrit:true});res.critOff=f(6);res.falOff=f(1);I.setState({semCrit:false,semFalhaCrit:false});return res;});
 chk("ataque: 2d6 máximo dobra ("+dano.crit+") e todos 1 cortam; desligados voltam ao normal ("+dano.critOff+"/"+dano.falOff+")",dano.crit>dano.critOff&&dano.fal<dano.falOff);
 // 3) dreno
 const dr=await p.evaluate(()=>{const I=window.__terramarInst;
  I.setState({pv:10,pvMax:100,pa:5,paMax:50,habs:[{nome:"Sifão",range:"MÉDIO",dano:"2d6+4",turno:"LIVRE",lv:1,alvo:"si",desc:"",passiva:false,danoTipo:"—",dreno:"PV+PA",drenoPct:50,img:null,imgZoom:100,cd:0,cdd:0}]});
  I.rnd=()=>3;I.conjurarHab(I.state.habs[0],0);const o={total:I.state.roll.total,det:I.state.roll.detail,pv:I.state.pv,pa:I.state.pa};
  return o;});
 chk("dreno: uma rolagem causa "+dr.total+" e devolve metade em PV e PA ("+dr.pv+"/"+dr.pa+")",dr.total===10&&dr.pv===15&&dr.pa===10);
 chk("detalhe cita a recuperação",/Recupera PV/.test(dr.det));
 // UI: aparece o seletor Recupera
 await p.evaluate(()=>window.__terramarInst.setState({tab:"habilidades"}));await p.waitForTimeout(500);
 const ui=await p.evaluate(()=>/Recupera · PV e PA · 50%/.test(document.body.innerText)||document.body.innerText.includes("RECUPERA"));
 chk("seletor 'Recupera' aparece na habilidade",ui);
 // sanitização preserva
 const san=await p.evaluate(()=>{const I=window.__terramarInst;const j=I.exportar?I.exportar():null;return j&&JSON.stringify(j).includes('"dreno":"PV+PA"');});
 chk("dreno é salvo na ficha",san!==false);
 chk("sem erros de página "+erros.join("|"),erros.length===0);
 await br.close();console.log(ok?"V4.8 OK":"V4.8 FALHOU");process.exit(ok?0:1);
})();
