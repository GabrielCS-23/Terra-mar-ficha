// varredura antes da 4.20: diário cheio, desempenho, backup e reconexão
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"mv420-"));let mesa=criarMesa({pasta:dir});let e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 async function pagina(nome,papel){
  const c=await br.newContext({viewport:{width:1440,height:900}});
  await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();p.on("pageerror",x=>erros.push(nome+" "+x.message));
  await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
  await p.evaluate(n=>window.__terramarInst.setState({titulo:false,portal:false,nome:n}),nome);await p.waitForTimeout(400);
  await p.evaluate(([u,cod,sen,n])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen||undefined,nome:n}),[url,e.codigo,papel==="mestre"?e.senha:"",nome]);
  await p.waitForFunction(()=>window.__terramarCliente.estado==="online");await p.waitForTimeout(1200);return p;}
 let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
 const M=await pagina("Mestre","mestre"),A=await pagina("Ana","jogador");
 // diário cheio: 5300 linhas escritas direto no arquivo (o servidor limita mensagens por segundo de cada conexão)
 await mesa.parar();
 const ent=[];for(let i=0;i<5300;i++) ent.push({id:i+1,ts:Date.now()-(5300-i)*1000,s:"sCARGA",k:i%3?"nota":"combate",txt:"Nota de carga número "+i+" — "+"x".repeat(80),imp:i%50===0});
 fs.writeFileSync(path.join(dir,"diario.json"),JSON.stringify({prox:5301,num:1,atual:"sCARGA",sessoes:[{id:"sCARGA",num:1,nome:"Carga",ini:Date.now()-6e6,fim:null,resumo:""}],entradas:ent}));
 mesa=criarMesa({pasta:dir});e=await mesa.iniciar(e.porta);
 let t0=Date.now();
 await M.waitForFunction(()=>window.__terramarCliente.estado==="online"&&window.__terramarCliente.diario.entradas.length>=5000,null,{timeout:30000});
 console.log("5300 notas em",Date.now()-t0,"ms");
 const d=await M.evaluate(()=>({n:window.__terramarCliente.diario.entradas.length,pri:window.__terramarCliente.diario.entradas[0].txt.slice(0,30)}));
 chk("diário corta em 5000 ("+d.n+", começa em "+d.pri+")",d.n===5000&&/número 300 /.test(d.pri));
 await M.evaluate(()=>window.__terramarPainel.abrir("diario"));
 t0=Date.now();await M.evaluate(()=>window.__terramarPainel.abrir("diario"));
 const tr=await M.evaluate(()=>{const t=performance.now();window.__terramarPainel.abrir("recompensas");window.__terramarPainel.abrir("diario");return performance.now()-t;});
 console.log("render do diário com 5000:",Math.round(tr),"ms");
 chk("render rápido (<400 ms)",tr<400);
 chk("mostra 300 e o botão 'Mostrar mais'",await M.evaluate(()=>document.querySelectorAll("#tmo-dg .dge").length===300&&/Mostrar mais/.test(document.getElementById("tmo-dg").textContent)));
 // novas linhas chegando com o painel aberto não travam
 t0=Date.now();await M.evaluate(()=>{const C=window.__terramarCliente;for(let i=0;i<40;i++) C.diarioOp({k:"log",txt:"golpe "+i});});await M.waitForTimeout(1500);
 chk("40 linhas de combate chegam",await M.evaluate(()=>window.__terramarCliente.diario.entradas.filter(e=>/^golpe /.test(e.txt)).length===40));
 await M.waitForTimeout(800);
 const tam=fs.statSync(path.join(dir,"diario.json")).size;console.log("diario.json",Math.round(tam/1024),"KB");
 chk("arquivo do diário com tamanho razoável (<3 MB)",tam<3e6);
 // mestre reconecta: recebe o diário inteiro de novo
 await M.evaluate(()=>window.__terramarCliente.desligar());await M.waitForTimeout(600);
 await M.evaluate(([u,cod,sen])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen,nome:"Mestre"}),[url,e.codigo,e.senha]);
 await M.waitForFunction(()=>window.__terramarCliente.estado==="online");await M.waitForTimeout(2000);
 chk("reconexão: diário completo e sem duplicar",await M.evaluate(()=>window.__terramarCliente.diario.entradas.length===5000&&new Set(window.__terramarCliente.diario.entradas.map(e=>e.id)).size===5000));
 // backup e restauração
 await M.evaluate(()=>window.__terramarCliente.backupAgora());await M.waitForTimeout(1500);
 await M.evaluate(()=>window.__terramarCliente.diarioOp({k:"nota",txt:"depois do backup"}));await M.waitForTimeout(500);
 const bks=fs.readdirSync(path.join(dir,"backups"));
 chk("backup leva o diario.json",bks.some(b=>fs.existsSync(path.join(dir,"backups",b,"diario.json"))));
 await M.evaluate(n=>window.__terramarCliente.restaurar(n),bks.find(b=>/^\d{4}-/.test(b)));await M.waitForTimeout(2500);
 chk("restaurar volta o diário do backup",await M.evaluate(()=>!window.__terramarCliente.diario.entradas.some(e=>e.txt==="depois do backup")&&window.__terramarCliente.diario.entradas.length>=4990));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"VARREDURA OK":"VARREDURA FALHOU");await br.close();mesa.parar();process.exit(ok?0:1);
})();
