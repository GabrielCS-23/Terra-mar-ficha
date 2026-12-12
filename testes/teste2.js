const fs=require("fs"),os=require("os"),path=require("path"),assert=require("assert");
const WebSocket=require("ws");
global.window=undefined;
const {criarMesa}=require("../app/mesa.js");
const src=fs.readFileSync(require("path").join(__dirname,"online.js"),"utf8");
const root={}; new Function("window","globalThis",src.replace(/\}\)\(typeof window!=="undefined" \? window : globalThis\);\s*$/, "})(window);").replace("(function(root){","(function(root){"))(root,root);
const O=root.__terramarOnline;
const codec={paraBytes(u){const m=/^data:([^;,]+);base64,(.*)$/s.exec(u);return {mime:m[1],bytes:new Uint8Array(Buffer.from(m[2],"base64"))};},
  deBytes(mime,u){return "data:"+mime+";base64,"+Buffer.from(u).toString("base64");}};
const esp=ms=>new Promise(r=>setTimeout(r,ms));
async function ate(f,ms=3000,msg=""){if(typeof ms==="string"){msg=ms;ms=3000;}const t=Date.now();while(Date.now()-t<ms){if(f())return;await esp(10);}throw new Error("timeout "+msg);}
function ficha(nome){return {_sistema:"fabulas-terra-mar",_versao:3,nome,pv:10,pvMax:10,pa:3,paMax:3,attrs:{for:1,des:2},notas:[{titulo:"a",corpo:"x"},{titulo:"b",corpo:"y"}],portraits:["",""],heroes:[],night:false,tema:"x",volMusica:1,uiZoom:1,mmDesenho:""};}
function fake(nome){
  const I={dados:ficha(nome),_pronto:true,cli:null,state:{heroes:[]},
    dadosFicha(){return JSON.parse(JSON.stringify(this.dados));},
    aplicarInstantanea(j){this.dados=JSON.parse(j);setTimeout(()=>this.cli&&this.cli.mudou(),5);},
    fichaVazia(){return !this.dados.nome;},setState(){},
    edit(fn){fn(this.dados);this.cli.mudou();}};
  I.cli=O.criar({inst:()=>I,WS:WebSocket,salvarCfg(){},aoMudar(){},codec});I.cli.digitou=0;return I;}
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"mesa-"));
(async()=>{
  const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);
  const url="127.0.0.1:"+e.porta;
  const M=fake(""),J=fake("Aria"),K=fake("");
  M.cli.conectar({url,codigo:e.codigo,senha:e.senha,nome:"Mestre"});
  J.cli.conectar({url,codigo:e.codigo,nome:"Ana"});
  await ate(()=>M.cli.estado==="online"&&J.cli.estado==="online","conectar");
  await ate(()=>M.cli.fichas.length===1,2000,"lista");
  await esp(300);
  M.cli.abrir(M.cli.fichas[0].id);
  await ate(()=>M.dados.nome==="Aria",2000,"abrir");console.log("ok abrir");
  // 1 latência de texto
  let t=Date.now();J.edit(d=>d.notas[0].corpo="olá mundo");
  await ate(()=>M.dados.notas[0].corpo==="olá mundo",2000,"texto");console.log("texto jogador->mestre",Date.now()-t,"ms");
  t=Date.now();M.edit(d=>d.pv=7);
  await ate(()=>J.dados.pv===7,2000,"pv");console.log("pv mestre->jogador",Date.now()-t,"ms");
  await ate(()=>M.cli.latencia!=null,6000,"ping");console.log("latência",M.cli.latencia,"ms");
  // 2 edição simultânea em campos diferentes
  J.edit(d=>d.notas[1].titulo="J");M.edit(d=>d.attrs.for=9);
  await ate(()=>M.dados.notas[1].titulo==="J"&&J.dados.attrs.for===9,2000,"simult");
  assert.strictEqual(M.dados.pv,7);console.log("ok simultâneo");
  // 3 edições seguidas rápidas (sem janela de silêncio)
  for(let i=1;i<=5;i++){J.edit(d=>d.pa=i);await esp(30);}
  await ate(()=>M.dados.pa===5,2000,"rajada");console.log("ok rajada");
  // 4 imagem grande
  const png="data:image/png;base64,"+Buffer.alloc(2*1024*1024,7).toString("base64");
  t=Date.now();J.edit(d=>d.portraits[0]=png);
  await ate(()=>M.dados.portraits[0]===png,5000,"imagem");console.log("imagem 2MB",Date.now()-t,"ms");
  // texto não espera imagem
  const png2="data:image/png;base64,"+Buffer.alloc(3*1024*1024,9).toString("base64");
  J.edit(d=>{d.portraits[1]=png2;d.nome="Aria2";});
  await ate(()=>M.dados.nome==="Aria2",2000,"texto antes da imagem");console.log("texto chegou antes da imagem:",M.dados.portraits[1]!==png2);
  await ate(()=>M.dados.portraits[1]===png2,6000,"img2");
  // 5 desenho que muda a cada traço
  for(let i=0;i<8;i++){J.edit(d=>d.mmDesenho="data:image/png;base64,"+Buffer.from("traço"+i+"x".repeat(50)).toString("base64"));await esp(80);}
  await ate(()=>M.dados.mmDesenho===J.dados.mmDesenho,3000,"desenho");console.log("ok desenho estável");
  // 6 desconexão: jogador edita offline, mestre edita outro campo
  J.cli._t.estado(); 
  const wsJ=J.cli; wsJ.desligar(true);
  J.edit(d=>d.notas[0].titulo="offline-J");
  M.edit(d=>d.attrs.des=77);
  await esp(300);
  wsJ.conectar({url,codigo:e.codigo,nome:"Ana"});
  await ate(()=>wsJ.estado==="online","reconectar");
  try{await ate(()=>M.dados.notas[0].titulo==="offline-J"&&J.dados.attrs.des===77,3000,"reconciliar");}catch(e){console.log(M.dados.notas[0].titulo,J.dados.attrs.des,J.cli.log.slice(-8),M.cli.log.slice(-5));throw e;}
  console.log("ok reconexão: edição offline chegou ao mestre e a do mestre ao jogador");
  // 7 reconexão por queda do servidor (mesmo base)
  // 8 patch malicioso
  const w=new WebSocket("ws://"+url);await new Promise(r=>w.on("open",r));
  w.send(JSON.stringify({t:"entrar",v:2,codigo:e.codigo,senha:e.senha}));await esp(100);
  w.send(JSON.stringify({t:"patch",id:M.cli.alvo,seq:1,ops:[{p:["__proto__","x"],v:1},{p:["constructor","prototype","y"],v:1}]}));await esp(150);
  assert.strictEqual({}.x,undefined);assert.strictEqual({}.y,undefined);w.close();console.log("ok proto");
  // 9 versão antiga
  const w2=new WebSocket("ws://"+url);let msg="";w2.on("message",d=>msg+=d);await new Promise(r=>w2.on("open",r));
  w2.send(JSON.stringify({t:"entrar",codigo:e.codigo}));await esp(200);assert(/desatualizado/.test(msg));console.log("ok versão antiga rejeitada");
  // 10 persistência
  await esp(500);await mesa.parar();
  const mesa2=criarMesa({pasta:dir});const e2=await mesa2.iniciar(0);
  const K2=fake("");K2.cli.conectar({url:"127.0.0.1:"+e2.porta,codigo:e2.codigo,nome:"Ana",token:J.cli.cfg.token});
  await ate(()=>K2.cli.estado==="online","reentrar");await ate(()=>K2.dados.nome==="Aria2","recuperar");
  await ate(()=>K2.dados.portraits[0]===png,5000,"imagem recuperada");console.log("ok persistência (inclui imagem em bytes)");
  console.log("arquivos:",fs.readdirSync(dir),fs.readdirSync(path.join(dir,"imagens")));
  // 11 migração v1
  const d2=fs.mkdtempSync(path.join(os.tmpdir(),"mig-"));
  fs.writeFileSync(path.join(d2,"fichas.json"),JSON.stringify({jabcdefgh:{id:"jabcdefgh",nome:"Velho",token:"tok",dados:ficha("Antiga"),pendente:false,atualizado:1}}));
  fs.mkdirSync(path.join(d2,"imagens"));fs.writeFileSync(path.join(d2,"imagens","abcdefgh12"),"data:image/png;base64,"+Buffer.from("oi123").toString("base64"));
  const m3=criarMesa({pasta:d2});await m3.iniciar(0);
  assert(fs.existsSync(path.join(d2,"fichas.json.v1.bak")));assert(fs.existsSync(path.join(d2,"imagens","abcdefgh12.png")));
  console.log("ok migração v1");await m3.parar();await mesa2.parar();
  console.log("\nTUDO OK");process.exit(0);
})().catch(e=>{console.error("FALHOU:",e.message);process.exit(1);});
