// v4.11: estante com a mesa online (mestre vendo ficha de jogador não mistura fichas)
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m411-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 async function pagina(nome,papel){
  const c=await br.newContext({viewport:{width:1440,height:900}});
  await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();p.on("pageerror",x=>erros.push(nome+" "+x.message));
  await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
  await p.evaluate(()=>window.__terramarInst.setState({titulo:false}));await p.waitForTimeout(600);
  await p.evaluate(()=>window.__terramarInst.criarFichaNova());await p.waitForTimeout(900);
  await p.evaluate(n=>window.__terramarInst.setState(st=>({nome:n,attrs:{...st.attrs,"Força":n.length}})),nome);await p.waitForTimeout(600);
  await p.evaluate(([u,cod,sen,n])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen||undefined,nome:n}),[url,e.codigo,papel==="mestre"?e.senha:"",nome]);
  await p.waitForFunction(()=>window.__terramarCliente.estado==="online");await p.waitForTimeout(1200);return p;}
 let ok=true;const chk=(n,c)=>{console.log(c?"ok  ":"FALHA",n);if(!c)ok=false;};
 const M=await pagina("Mestre Gabi","mestre"),A=await pagina("Ana","jogador");
 // mestre tem dois heróis
 await M.evaluate(()=>window.__terramarInst.criarFichaNova());await M.waitForTimeout(900);
 await M.evaluate(()=>window.__terramarInst.setState(st=>({nome:"Segundo",attrs:{...st.attrs,"Força":77}})));await M.waitForTimeout(700);
 const idA=await A.evaluate(()=>window.__terramarCliente.id);
 await M.evaluate(id=>window.__terramarCliente.abrir(id),idA);await M.waitForTimeout(2000);
 chk("mestre vê a ficha da Ana",await M.evaluate(()=>window.__terramarInst.state.nome==="Ana"));
 // com a ficha da Ana aberta, mestre clica no primeiro herói dele na estante
 const h=await M.evaluate(()=>window.__terramarInst.state.heroes.find(x=>x.nome==="Mestre Gabi"));
 await M.evaluate(h=>window.__terramarInst.abrirHeroi(h),h);await M.waitForTimeout(2200);
 let s=await M.evaluate(()=>{const s=window.__terramarInst.state;return {nome:s.nome,f:s.attrs["Força"],her:s.heroes.map(x=>x.nome),alvo:window.__terramarCliente.alvo};});
 chk("mestre volta e abre o próprio herói ("+JSON.stringify(s)+")",s.nome==="Mestre Gabi"&&s.f==="Mestre Gabi".length&&!s.alvo&&!s.her.includes("Ana"));
 const seg=await M.evaluate(()=>{const h=window.__terramarInst.state.heroes.find(x=>x.nome==="Segundo");return h&&JSON.parse(h.ficha).attrs["Força"];});
 chk("o outro herói do mestre ficou intacto (Força 77): "+seg,seg===77);
 chk("Ana não foi alterada",await A.evaluate(()=>window.__terramarInst.state.nome==="Ana"&&window.__terramarInst.state.attrs["Força"]===3));
 // jogador troca de herói: servidor recebe a ficha nova
 await A.evaluate(()=>window.__terramarInst.criarFichaNova());await A.waitForTimeout(900);
 await A.evaluate(()=>window.__terramarInst.setState({nome:"Ana Dois"}));await A.waitForTimeout(2500);
 const sv=JSON.parse(fs.readFileSync(path.join(dir,"fichas",idA+".json"),"utf8"));
 chk("servidor recebe a ficha nova do jogador ("+(sv.nome||(sv.d&&sv.d.nome))+")",JSON.stringify(sv).includes("Ana Dois"));
 chk("estante não viaja para o servidor",!JSON.stringify(sv).includes('"heroes"')&&!JSON.stringify(sv).includes("heroiAtual"));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.11B OK":"V4.11B FALHOU");await br.close();mesa.parar&&mesa.parar();process.exit(ok?0:1);
})();
