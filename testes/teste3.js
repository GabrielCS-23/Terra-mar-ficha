const fs=require("fs"),os=require("os"),path=require("path"),assert=require("assert");
const WebSocket=require("ws");global.window=undefined;
const {criarMesa}=require("../app/mesa.js");
const src=fs.readFileSync(require("path").join(__dirname,"online.js"),"utf8");
const root={};new Function("window","globalThis",src.replace(/\}\)\(typeof window!=="undefined" \? window : globalThis\);\s*$/,"})(window);"))(root,root);
const O=root.__terramarOnline;
const codec={paraBytes(u){const m=/^data:([^;,]+);base64,(.*)$/s.exec(u);return{mime:m[1],bytes:new Uint8Array(Buffer.from(m[2],"base64"))};},deBytes(m,u){return"data:"+m+";base64,"+Buffer.from(u).toString("base64");}};
const esp=ms=>new Promise(r=>setTimeout(r,ms));
async function ate(f,msg,ms=3000){const t=Date.now();while(Date.now()-t<ms){if(f())return;await esp(10);}throw new Error("timeout "+msg);}
const ficha=n=>({_sistema:"fabulas-terra-mar",nome:n,pv:10,pvMax:10,pa:3,paMax:3,notas:[{titulo:"a"}],portraits:[""],mmDesenho:""});
function fake(n,ev={}){const I={dados:ficha(n),_pronto:true,cli:null,state:{heroes:[]},dadosFicha(){return JSON.parse(JSON.stringify(this.dados))},aplicarInstantanea(j){this.dados=JSON.parse(j);setTimeout(()=>this.cli&&this.cli.mudou(),5)},fichaVazia(){return!this.dados.nome},setState(){},edit(f){f(this.dados);this.cli.mudou()}};
 I.cli=O.criar(Object.assign({inst:()=>I,WS:WebSocket,salvarCfg(){},aoMudar(){},codec},ev));return I;}
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m3-"));
(async()=>{
  let mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
  const mostrados=[];const M=fake("",{aoMostrar:m=>mostrados.push(m)}),J=fake("Aria",{aoMostrar:m=>mostrados.push(m)});
  M.cli.conectar({url,codigo:e.codigo,senha:e.senha,nome:"Mestre"});J.cli.conectar({url,codigo:e.codigo,nome:"Ana"});
  await ate(()=>M.cli.estado==="online"&&J.cli.estado==="online"&&M.cli.fichas.length===1,"conectar");await esp(300);
  const id=M.cli.fichas[0].id;
  // backup diário criado ao iniciar
  assert(fs.readdirSync(path.join(dir,"backups")).length>=1);console.log("ok backup ao iniciar");
  // versões: edita, espera, edita de novo -> versões guardadas, volta
  J.edit(d=>d.pv=9);await ate(()=>M.cli.fichas[0].pv===9,"pv9");
  M.cli.pedirVersoes(id);await ate(()=>M.cli.versoes[id]&&M.cli.versoes[id].length>=1,"versoes");
  const v=M.cli.versoes[id][M.cli.versoes[id].length-1];console.log("versões:",M.cli.versoes[id].length);
  await esp(300);J.edit(d=>{d.pv=2;d.nome="Mudou";});await ate(()=>M.cli.fichas[0].pv===2,"pv2");
  M.cli.voltarVersao(id,v.ts);await ate(()=>J.dados.nome==="Aria","jogador recebeu versão antiga");console.log("ok voltar versão",J.dados.pv);
  // trava
  M.cli.travar(id,true);await ate(()=>J.cli.travada,"trava");
  J.edit(d=>d.pv=1);await esp(500);assert.notStrictEqual(M.cli.fichas[0].pv,1,"servidor rejeitou edição travada");
  assert.notStrictEqual(J.dados.pv,1,"cliente desfez a edição travada: "+J.dados.pv);console.log("ok trava");
  M.cli.travar(id,false);await ate(()=>!J.cli.travada,"destrava");J.edit(d=>d.pv=4);await ate(()=>M.cli.fichas[0].pv===4,"edita após destravar");console.log("ok destrava");
  // iniciativa
  J.cli.dizer("/ini 15");await ate(()=>M.cli.ini.itens.length===1&&M.cli.ini.itens[0].valor===15,"ini jogador");
  const ini=JSON.parse(JSON.stringify(M.cli.ini));ini.ativa=true;ini.itens.push({id:"g1",nome:"Goblin",valor:18,tipo:"npc"});ini.itens.sort((a,b)=>b.valor-a.valor);M.cli.setIni(ini);
  await ate(()=>J.cli.ini.ativa&&J.cli.ini.itens[0].nome==="Goblin","ini broadcast");console.log("ok iniciativa");
  // mostrar
  const png="data:image/png;base64,"+Buffer.alloc(300000,5).toString("base64");
  assert(M.cli.mostrarImagem(png,"Mapa","olhem"));await ate(()=>mostrados.length===1&&mostrados[0].hash,"mostrar");
  J.cli.imagem(mostrados[0].hash);await ate(()=>J.cli.imagem(mostrados[0].hash)===png,"imagem do mostrar");console.log("ok mostrar imagem");
  M.cli.mostrarTexto("Carta","Querido herói");await ate(()=>mostrados.length===2&&mostrados[1].texto==="Querido herói","mostrar texto");
  // backup/restore
  M.cli.pedirBackups();await ate(()=>M.cli.backups&&M.cli.backups.lista.length>=1,"lista backups");
  M.cli.backupAgora();await esp(300);const nome=M.cli.backups.lista.find(n=>/^\d{4}/.test(n));
  J.edit(d=>d.nome="DEPOIS-DO-BACKUP");await ate(()=>M.cli.fichas[0].personagem==="DEPOIS-DO-BACKUP","nome novo");
  M.cli.restaurar(nome);await ate(()=>J.dados.nome!=="DEPOIS-DO-BACKUP","restaurado");console.log("ok restaurar backup ->",J.dados.nome);
  assert(fs.readdirSync(path.join(dir,"backups")).some(n=>/^antes-/.test(n)),"cópia de segurança antes de restaurar");
  await mesa.parar();console.log("\nFASE 5 OK");process.exit(0);
})().catch(e=>{console.error("FALHOU:",e.message);process.exit(1)});
