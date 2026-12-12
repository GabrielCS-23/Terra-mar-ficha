// v4.13: relógio da mesa — mestre passa turno/dia/semana, fichas recarregam, contagem persiste
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m413-"));let mesa=criarMesa({pasta:dir});let e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 async function pagina(nome,papel,porta){
  const c=await br.newContext({viewport:{width:1440,height:900}});
  await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();p.on("pageerror",x=>erros.push(nome+" "+x.message));
  await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
  await p.evaluate(n=>window.__terramarInst.setState({titulo:false,portal:false,tab:"habilidades",nome:n}),nome);
  await p.evaluate(([u,cod,sen,n])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen||undefined,nome:n}),[url,e.codigo,papel==="mestre"?e.senha:"",nome]);
  await p.waitForFunction(()=>window.__terramarCliente.estado==="online");await p.waitForTimeout(1300);return p;}
 let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
 const M=await pagina("Mestre","mestre"),A=await pagina("Ana","jogador");
 // Ana tem habilidades em recarga: 2 turnos, 1 dia, 1 semana
 await A.evaluate(()=>window.__terramarInst.setState({habs:[{nome:"Golpe",turno:"2 TURNOS",cd:2},{nome:"Cura",turno:"1 DIA",cd:1},{nome:"Fúria",turno:"1 SEMANA",cd:1,cdd:0}]}));await A.waitForTimeout(500);
 const cds=()=>A.evaluate(()=>window.__terramarInst.state.habs.map(h=>h.cd));
 chk("relógio aparece para o mestre com botões",await M.evaluate(()=>{const t=document.getElementById("tmo-tp");return !!t&&t.classList.contains("on")&&!!t.querySelector("button.pt");}));
 chk("jogador vê só a contagem",await A.evaluate(()=>{const t=document.getElementById("tmo-tp");return !!t&&t.classList.contains("on")&&!t.querySelector("button");}));
 const pos=await M.evaluate(()=>{const a=document.getElementById("tmo-b").getBoundingClientRect(),b=document.getElementById("tmo-tp").getBoundingClientRect();return {ok:b.left>a.right&&Math.abs((b.top+b.height/2)-(a.top+a.height/2))<3,r:b.right};});
 chk("fica ao lado do botão Mesa ("+JSON.stringify(pos)+")",pos.ok&&pos.r<1440);
 await M.click("#tmo-tp button.pt");await M.waitForTimeout(900);
 chk("passar turno: Golpe 2→1, diária/semanal intactas ("+await cds()+")",JSON.stringify(await cds())==="[1,1,1]");
 chk("contagem Turno 2 para todos",await A.evaluate(()=>document.querySelector("#tmo-tp .bl.t b").textContent)==="2"&&await M.evaluate(()=>document.querySelector("#tmo-tp .bl.t b").textContent)==="2");
 chk("faixa 'Turno 2' aparece",await A.evaluate(()=>{const b=document.getElementById("tmo-tpb");return !!b&&b.className==="on"&&/Turno 2/.test(b.textContent);}));
 await M.screenshot({path:"/tmp/v413-mestre.png"});
 await A.waitForTimeout(800);
 // clique duplo rápido não passa dois turnos
 await M.click("#tmo-tp button.pt");await M.click("#tmo-tp button.pt",{force:true});await M.waitForTimeout(900);
 chk("clique duplo conta um turno só",await M.evaluate(()=>window.__terramarCliente.tempo.turno)===3);
 // dia pede confirmação
 await M.click("#tmo-tp button.sec >> nth=0");await M.waitForTimeout(400);
 chk("+ Dia pede confirmação",await M.evaluate(()=>window.__terramarCliente.tempo.dia)===1&&/Confirmar/.test(await M.evaluate(()=>document.querySelector("#tmo-tp button.cf").textContent)));
 await M.click("#tmo-tp button.cf");await M.waitForTimeout(900);
 const c1=await M.evaluate(()=>window.__terramarCliente.tempo);
 chk("dia: Turno volta a 1, Dia 2 ("+JSON.stringify(c1)+")",c1.turno===1&&c1.dia===2&&c1.semana===1);
 chk("dia recarrega diária e anda a semanal ("+await cds()+")",JSON.stringify(await cds())==="[0,0,1]"&&await A.evaluate(()=>window.__terramarInst.state.habs[2].cdd)===1);
 await M.waitForTimeout(800);
 await M.click("#tmo-tp button.sec >> nth=1");await M.waitForTimeout(200);await M.click("#tmo-tp button.cf");await M.waitForTimeout(900);
 const c2=await M.evaluate(()=>window.__terramarCliente.tempo);
 chk("semana: Semana 2, Dia 1 ("+JSON.stringify(c2)+")",c2.semana===2&&c2.dia===1&&c2.turno===1);
 chk("semana recarrega a semanal",JSON.stringify(await cds())==="[0,0,0]");
 // jogador não consegue passar
 await A.evaluate(()=>{const C=window.__terramarCliente;C.papel="mestre";C.tempoOp("turno");C.papel="jogador";});await A.waitForTimeout(800);
 chk("jogador não passa o tempo",await M.evaluate(()=>window.__terramarCliente.tempo.turno)===1);
 // mestre olhando ficha da Ana: a ficha dele recebe depois, a da Ana não recebe em dobro
 await M.evaluate(()=>window.__terramarInst.setState({habs:[{nome:"Raio",turno:"1 TURNO",cd:1}]}));await M.waitForTimeout(600);
 await A.evaluate(()=>window.__terramarInst.setState({habs:[{nome:"Golpe",turno:"3 TURNOS",cd:3}]}));await A.waitForTimeout(1200);
 const idA=await A.evaluate(()=>window.__terramarCliente.id);
 await M.evaluate(id=>window.__terramarCliente.abrir(id),idA);await M.waitForTimeout(1800);
 await M.evaluate(()=>window.__terramarCliente.tempoOp("turno"));await M.waitForTimeout(1500);
 chk("Ana anda um passo só (3→2)",await A.evaluate(()=>window.__terramarInst.state.habs[0].cd)===2);
 await M.evaluate(()=>window.__terramarCliente.voltar());await M.waitForTimeout(1800);
 chk("ficha do mestre recebe o turno ao voltar",await M.evaluate(()=>window.__terramarInst.state.habs[0].cd)===0);
 // quem entra depois vê a contagem; persiste ao reiniciar o servidor
 const B=await pagina("Bia","jogador");
 chk("quem entra depois vê a contagem",await B.evaluate(()=>window.__terramarCliente.tempo&&window.__terramarCliente.tempo.turno===2&&window.__terramarCliente.tempo.semana===2));
 const antesB=await B.evaluate(()=>window.__terramarInst.state.habs.length);
 await mesa.parar();mesa=criarMesa({pasta:dir});e=await mesa.iniciar(e.porta);
 await M.waitForFunction(()=>window.__terramarCliente.estado==="online",{timeout:20000});await M.waitForTimeout(1500);
 chk("contagem sobrevive a reiniciar o servidor",await M.evaluate(()=>window.__terramarCliente.tempo&&window.__terramarCliente.tempo.turno===2&&window.__terramarCliente.tempo.semana===2));
 chk("reconectar não aplica o turno de novo",await A.evaluate(()=>window.__terramarInst.state.habs[0].cd)===2);
 // zerar
 await M.click("#tmo-tp button.zr");await M.waitForTimeout(200);await M.click("#tmo-tp button.zr");await M.waitForTimeout(900);
 chk("zerar volta a Turno 1 · Dia 1 · Semana 1 sem mexer nas habilidades",await M.evaluate(()=>{const t=window.__terramarCliente.tempo;return t.turno===1&&t.dia===1&&t.semana===1;})&&await A.evaluate(()=>window.__terramarInst.state.habs[0].cd)===2);
 // desconectado: some
 await A.evaluate(()=>window.__terramarCliente.desligar());await A.waitForTimeout(1000);
 chk("desconectado: relógio some",await A.evaluate(()=>{const t=document.getElementById("tmo-tp");return !t||!t.classList.contains("on");}));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.13 OK":"V4.13 FALHOU");await br.close();mesa.parar();process.exit(ok?0:1);
})();
