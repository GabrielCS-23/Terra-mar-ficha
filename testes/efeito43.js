// v4.3: habilidade com alvo (cura, PA e efeito em aliados)
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"mp-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 async function pagina(nome,papel){
  const c=await br.newContext({viewport:{width:1440,height:1000}});
  await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();p.on("pageerror",x=>erros.push(nome+" PAGEERROR "+x.message));
  await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
  await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));
  await p.evaluate(([u,cod,sen,n])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen||undefined,nome:n}),[url,e.codigo,papel==="mestre"?e.senha:"",nome]);
  await p.waitForFunction(()=>window.__terramarCliente.estado==="online");await p.waitForTimeout(1000);return p;}
 let ok=true;const chk=(n,c)=>{console.log(c?"ok  ":"FALHA",n);if(!c)ok=false;};

 const M=await pagina("Mestre","mestre"),A=await pagina("Ana","jogador"),B=await pagina("Beto","jogador");
 await A.evaluate(()=>window.__terramarInst.setState({pv:20,pvMax:30,pa:10,paMax:20,habs:[
  {nome:"Luz Curativa",range:"",dano:"5",turno:"SEMPRE",lv:1,alvo:"5",danoTipo:"PV",desc:"x",fav:false,cd:0,cdd:0,passiva:false,racial:false,img:""},
  {nome:"Escudo Vital",range:"",dano:"3",turno:"SEMPRE",lv:1,alvo:"1",danoTipo:"PA",desc:"x",fav:false,cd:0,cdd:0,passiva:false,racial:false,img:""},
  {nome:"Fogo",range:"",dano:"4",turno:"SEMPRE",lv:1,alvo:"si",danoTipo:"Cortante",desc:"x",fav:false,cd:0,cdd:0,passiva:false,racial:false,img:""}]}));
 await B.evaluate(()=>window.__terramarInst.setState({pv:10,pvMax:30,pa:10,paMax:20}));
 await A.waitForTimeout(1300);
 await A.waitForTimeout(1300);
 // PV para 2 aliados (Ana e Beto) escolhidos na janela de seleção múltipla
 await A.evaluate(()=>{const I=window.__terramarInst;I.conjurarHab(I.state.habs[0],0);});
 await A.waitForSelector(".tmo-alvo");
 chk("janela oferece confirmar até 5",await A.evaluate(()=>/até 5/.test(document.querySelector(".tmo-alvo h5").textContent)));
 await A.evaluate(()=>{[...document.querySelectorAll(".tmo-alvo button")].filter(b=>/Ana|Beto/.test(b.textContent)).forEach(b=>b.click());});
 await A.evaluate(()=>{[...document.querySelectorAll(".tmo-alvo button")].find(b=>/^Aplicar/.test(b.textContent)).click();});
 await B.waitForTimeout(1500);
 let b=await B.evaluate(()=>({pv:window.__terramarInst.state.pv,pa:window.__terramarInst.state.pa}));
 let a=await A.evaluate(()=>({pv:window.__terramarInst.state.pv,pa:window.__terramarInst.state.pa}));
 chk("Beto +5 PV ("+JSON.stringify(b)+")",b.pv===15);
 chk("Ana (também escolhida) +5 PV ("+JSON.stringify(a)+")",a.pv===25);
 const chat=await M.evaluate(()=>window.__terramarCliente.msgs.map(m=>m.texto||"").join("|"));chk("anúncio no chat",/Luz Curativa/.test(chat));
 // PA para 1 aliado: clique escolhe direto
 await A.evaluate(()=>{const I=window.__terramarInst;I.conjurarHab(I.state.habs[1],1);});
 await A.waitForSelector(".tmo-alvo");
 await A.evaluate(()=>{[...document.querySelectorAll(".tmo-alvo button")].find(b=>/Beto/.test(b.textContent)).click();});
 await B.waitForTimeout(1500);
 b=await B.evaluate(()=>window.__terramarInst.state.pa);chk("Beto +3 PA (pa "+b+")",b===13);
 a=await A.evaluate(()=>window.__terramarInst.state.pa);chk("quem conjurou não recebeu PA",a===10);
 // Esc cancela
 await A.evaluate(()=>{const I=window.__terramarInst;I.conjurarHab(I.state.habs[1],1);});
 await A.waitForSelector(".tmo-alvo");await A.keyboard.press("Escape");await A.waitForTimeout(300);
 chk("Esc cancela sem enviar",(await A.locator(".tmo-alvo").count())===0&&(await B.evaluate(()=>window.__terramarInst.state.pa))===13);
 // tipo comum não abre janela
 await A.evaluate(()=>{const I=window.__terramarInst;I.conjurarHab(I.state.habs[2],2);});await A.waitForTimeout(300);
 chk("dano comum não pede aliados",(await A.locator(".tmo-alvo").count())===0);
 chk("sem erros de página",erros.length===0);if(erros.length)console.log(erros.join("\n"));
 console.log(ok?"EFEITO OK":"EFEITO COM FALHAS");await br.close();process.exit(ok?0:1);
})();
