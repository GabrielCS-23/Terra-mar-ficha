const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"mp-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 async function pagina(nome,papel){
  const c=await br.newContext({viewport:{width:1440,height:900}});
  await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();p.on("pageerror",x=>erros.push(nome+" PAGEERROR "+x.message));
  await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
  await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));
  await p.evaluate(([u,cod,sen,n])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen||undefined,nome:n}),[url,e.codigo,papel==="mestre"?e.senha:"",nome]);
  await p.waitForFunction(()=>window.__terramarCliente.estado==="online");await p.waitForTimeout(1000);return p;}
 let ok=true;const chk=(n,c)=>{console.log(c?"ok  ":"FALHA",n);if(!c)ok=false;};
 const M=await pagina("Mestre","mestre"),A=await pagina("Ana","jogador"),B=await pagina("Beto","jogador");
 const idA=await A.evaluate(()=>window.__terramarCliente.id);
 const tk=(p)=>p.evaluate(()=>window.__terramarInst.state.tokens.map(t=>t.nome+"@"+t.x+","+t.y+(t.dono?"*":"")));
 const base={cor:"#c00",aliado:false,img:null,imgZoom:100,imgRot:0,imgX:50,imgY:50};
 await M.evaluate(([b,id])=>window.__terramarInst.setState({tokens:[{...b,id:1,nome:"Orc",x:2,y:3},{...b,id:2,nome:"Ana",x:0,y:0,aliado:true,dono:id}],selToken:2,fog:[38],fogOn:true,tReg:{mover:false,soNaVez:false}}),[base,idA]);
 await M.evaluate(()=>window.__terramarCliente.ligarTatica(true));await A.waitForTimeout(1500);
 chk("jogador dona vê só o próprio token (Orc sob névoa)",JSON.stringify(await tk(A))==='["Ana@0,0*"]');
 chk("outro jogador não vê o Orc",JSON.stringify(await tk(B))==='["Ana@0,0*"]'||JSON.stringify(await tk(B))==='["Ana@0,0"]');
 chk("mestre vê tudo",(await tk(M)).length===2);
 chk("névoa chega ao jogador",JSON.stringify(await A.evaluate(()=>window.__terramarInst.state.fog))==="[38]");
 // sem permissão: reverte
 const mover=async(p,id,x,y)=>{await p.evaluate(([id,x,y])=>window.__terramarInst.setState(st=>({tokens:st.tokens.map(t=>t.id===id?{...t,x,y}:t)})),[id,x,y]);await p.waitForTimeout(1300);};
 await mover(A,2,1,0);chk("sem permissão: token volta",JSON.stringify(await tk(A))==='["Ana@0,0*"]'&&JSON.stringify(await tk(M)).includes("Ana@0,0"));
 // com permissão
 await M.evaluate(()=>window.__terramarInst.setState({tReg:{mover:true,soNaVez:false}}));await A.waitForTimeout(1200);
 await mover(A,2,1,0);chk("com permissão: dono move e o mestre vê",JSON.stringify(await tk(A))==='["Ana@1,0*"]'&&(await tk(M)).includes("Ana@1,0*"));
 chk("outro jogador também vê o movimento",(await tk(B)).some(x=>x.startsWith("Ana@1,0")));
 // casa ocupada pelo Orc (38 = x2,y3): reverte
 await mover(A,2,2,3);chk("casa ocupada: volta",(await tk(A)).some(x=>x==="Ana@1,0*")&&(await tk(M)).includes("Ana@1,0*"));
 // fora do tabuleiro
 await mover(A,2,50,50);chk("fora do tabuleiro: volta",(await tk(A)).some(x=>x==="Ana@1,0*")&&(await tk(M)).includes("Ana@1,0*"));
 // outro jogador tenta mover token alheio
 await mover(B,2,5,5);chk("não-dono não move",(await tk(M)).includes("Ana@1,0*")&&(await tk(B)).some(x=>x.startsWith("Ana@1,0")));
 // dono tenta alterar nome/cor do próprio token: reverte
 await A.evaluate(()=>window.__terramarInst.setState(st=>({tokens:st.tokens.map(t=>t.id===2?{...t,nome:"Hack",x:4}:t)})));await A.waitForTimeout(1300);
 chk("alterar mais que a posição é revertido",(await tk(M)).includes("Ana@1,0*")&&(await tk(A)).some(x=>x==="Ana@1,0*"));
 // só na vez: combate ativo, vez do orc
 await M.evaluate(()=>window.__terramarInst.setState({tReg:{mover:true,soNaVez:true}}));
 await M.evaluate(([id])=>window.__terramarCliente.setIni({ativa:true,rodada:1,turno:0,itens:[{id:"n1",nome:"Orc",valor:20,tipo:"npc",ref:null},{id:"p1",nome:"Ana",valor:5,tipo:"jogador",ref:id}]}),[idA]);
 await A.waitForTimeout(1200);
 await mover(A,2,2,0);chk("só na vez: fora da vez volta",(await tk(M)).includes("Ana@1,0*"));
 await M.evaluate(([id])=>window.__terramarCliente.setIni({ativa:true,rodada:1,turno:1,itens:[{id:"n1",nome:"Orc",valor:20,tipo:"npc",ref:null},{id:"p1",nome:"Ana",valor:5,tipo:"jogador",ref:id}]}),[idA]);
 await A.waitForTimeout(1200);
 await mover(A,2,2,0);chk("só na vez: na vez move",(await tk(M)).includes("Ana@2,0*"));
 // revelar a névoa: jogador passa a ver o Orc
 await M.evaluate(()=>window.__terramarInst.setState({fogOn:false}));await A.waitForTimeout(1300);
 chk("sem névoa o jogador vê o Orc",(await tk(A)).some(x=>x.startsWith("Orc@2,3")));
 // reconexão tardia com névoa ligada: não vaza
 await M.evaluate(()=>window.__terramarInst.setState({fogOn:true}));await A.waitForTimeout(1000);
 const C=await pagina("Caio","jogador");await C.waitForTimeout(1200);
 chk("jogador novo com névoa não recebe o Orc",!(await tk(C)).some(x=>x.startsWith("Orc")));
 // arquivo da mesa no disco guarda tudo (o servidor filtra só no envio)
 const mp=JSON.parse(fs.readFileSync(path.join(dir,"mapa.json")));chk("servidor guarda o Orc no disco",mp.tatica.d.tokens.some(t=>t.nome==="Orc")&&mp.tatica.d.fog.includes(38)&&mp.tatica.d.tReg.soNaVez===true);
 // saneamento de lixo
 await M.evaluate(()=>window.__terramarInst.setState({fog:[-5,999,"x",38,38,3.7],tokens:[{id:1,nome:"Orc",x:2,y:3,cor:"#c00",aliado:false,img:null,imgZoom:100,imgRot:0,imgX:50,imgY:50,dono:{a:1}}]}));await M.waitForTimeout(1300);
 const mp2=JSON.parse(fs.readFileSync(path.join(dir,"mapa.json")));chk("lixo em fog/dono é limpo no servidor",JSON.stringify(mp2.tatica.d.fog)==="[3,38]"&&mp2.tatica.d.tokens[0].dono===null);
 // UI: régua e névoa no mestre
 await M.evaluate(()=>window.__terramarInst.setState({tab:"mesa",fog:[38],fogOn:true,tokens:[{id:1,nome:"Orc",x:2,y:3,cor:"#c00",aliado:false,img:null,imgZoom:100,imgRot:0,imgX:50,imgY:50,dono:null}]}));
 await M.waitForSelector("#tmt-bar",{timeout:5000});await M.waitForSelector("#tmt-ov");
 await M.click("#tmt-bar button:has-text('Régua')");
 const cel=(x,y)=>({click:async()=>{const r=await M.evaluate(([x,y])=>{const g=[...document.querySelectorAll('button[aria-label^="Mover para a coluna"]')].map(b=>b.parentElement).find(p=>p.children.length===96);g.children[y*12+x].scrollIntoView({block:"center"});const b=g.children[y*12+x].getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};},[x,y]);await M.mouse.click(r.x,r.y);}});
 await cel(1,1).click();await cel(5,4).click();await M.waitForTimeout(400);
 const txt=await M.textContent("#tmt-bar .res");
 chk("régua mede 4 casas (6 m)",/4 casas \(6 m\)/.test(txt)&&/7,5 m|6 casas|em linha reta 7,5 m/.test(txt));console.log("  ",txt.slice(0,160));
 chk("régua não moveu token",(await tk(M))[0]==="Orc@2,3");
 await M.keyboard.press("Escape");
 await M.click("#tmt-bar button:has-text('Pintar névoa')");
 await cel(8,7).click();await M.waitForTimeout(300);
 chk("pintar névoa liga a casa",(await M.evaluate(()=>window.__terramarInst.state.fog)).includes(92));
 await cel(8,7).click();await M.waitForTimeout(300);
 chk("clicar de novo revela",!(await M.evaluate(()=>window.__terramarInst.state.fog)).includes(92));
 await M.click("#tmt-bar button:has-text('Cobrir tudo')");await M.waitForTimeout(300);
 chk("cobrir tudo = 96 casas",(await M.evaluate(()=>window.__terramarInst.state.fog.length))===96);
 await M.click("#tmt-bar button:has-text('Revelar tudo')");await M.waitForTimeout(300);
 chk("revelar tudo",(await M.evaluate(()=>window.__terramarInst.state.fog.length))===0);
 await M.screenshot({path:"varre/tat-mestre.png"});
 // jogador vê a barra com a régua e a nota do token
 await A.evaluate(()=>window.__terramarInst.setState({tab:"mesa"}));await A.waitForSelector("#tmt-bar");await A.waitForTimeout(500);
 chk("jogador não tem controles de névoa",!(await A.textContent("#tmt-bar")).includes("Névoa de guerra"));
 await A.screenshot({path:"varre/tat-jogador.png"});
 chk("sem erros de página",!erros.length);if(erros.length)console.log(erros);
 await br.close();await mesa.parar();console.log(ok?"TATICA 2 OK":"TATICA 2 COM FALHAS");process.exit(ok?0:1);
})();
