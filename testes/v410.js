// v4.10: linhas de classe da mesa (mestre cadastra linha + ranks, sincroniza, persiste)
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m410-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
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
 const M=await pagina("Mestre","mestre"),A=await pagina("Ana","jogador");
 const lin=(p,k)=>p.evaluate(k=>{const d=window.__terramarDados.CLASSE_LINHAS[k];return d?d.slice():null;},k);
 // aba Classes só para o mestre online
 await M.evaluate(()=>window.__terramarPainel.abrir("classes"));await M.waitForTimeout(700);
 chk("aba Classes existe para o mestre",await M.evaluate(()=>!!document.getElementById("tmo-cl")));
 chk("jogador não tem aba Classes",await A.evaluate(()=>{document.getElementById("tmo-b").click();return ![...document.querySelectorAll(".tmo-tab")].some(b=>/Classes/.test(b.textContent));}));
 // cria pela interface (nome + 2 ranks + 1 extra adicionado)
 await M.fill("#tmo-cl .ds:last-of-type input >> nth=0","Samurai");
 const ult="#tmo-cl .ds:last-of-type";
 await M.fill(ult+" textarea >> nth=0","Guerreiros de honra do leste.");
 const ins=M.locator(ult+" .rw input");
 await ins.nth(0).fill("Ronin");await ins.nth(1).fill("Bushi");
 await M.click(ult+" >> text=Adicionar rank");await M.waitForTimeout(300);
 await M.locator(ult+" .rw input").nth(2).fill("Shogun");
 await M.locator(ult+" .rw textarea").nth(2).fill("Comanda exércitos.");
 chk("contadores nos campos da linha",await M.evaluate(()=>document.querySelectorAll("#tmo-cl .ds:last-of-type .cn").length>=4));
 await M.click(ult+" >> text=Criar linha");await M.waitForTimeout(1500);
 chk("linha chega ao jogador com 3 ranks ("+JSON.stringify(await lin(A,"Samurai"))+")",JSON.stringify(await lin(A,"Samurai"))==='["Ronin","Bushi","Shogun"]');
 chk("e ao mestre",JSON.stringify(await lin(M,"Samurai"))==='["Ronin","Bushi","Shogun"]');
 await M.screenshot({path:"/tmp/v410-aba.png"});
 // jogador escolhe a classe da mesa
 await A.evaluate(()=>window.__terramarInst.setState({classe:"Bushi"}));await A.waitForTimeout(1800);
 const r=await A.evaluate(()=>{const i=window.__terramarInst;return {c:i.dadosFicha().classe,ranks:i.state.classe};});
 chk("ficha guarda a classe da mesa",r.c==="Bushi");
 const sel=await A.evaluate(()=>{const o=window.__terramarInst; return JSON.stringify(window.__terramarClassesMesa.porClasse.Bushi);});
 chk("info do rank disponível ("+sel+")",/"rank":2,"total":3/.test(sel));
 // linha de evolução aparece na ficha com 3 ranks
 await A.evaluate(()=>window.__terramarInst.setState({tab:"identidade"}));await A.waitForTimeout(1200);
 const evo=await A.evaluate(()=>[...document.querySelectorAll("[title]")].filter(x=>/^Comanda exércitos/.test(x.getAttribute("title"))).length);
 chk("rank mostra a descrição como dica",evo>=1);
 await A.screenshot({path:"/tmp/v410-ficha.png"});
 // aplicar ficha offline com classe custom não é descartada
 chk("sanitizador mantém a classe customizada",await A.evaluate(()=>{const i=window.__terramarInst;const d=i.dadosFicha();d.classe="Shogun";i.aplicarFicha(d,true);return i.state.classe==="Shogun";}));
 // editar: renomeia linha, move rank e acrescenta
 const id=await M.evaluate(()=>window.__terramarCliente.classes[0].id);
 await M.evaluate(id=>window.__terramarCliente.classesOp({k:"edit",id,nome:"Samurai X",desc:"d",ranks:[{nome:"Ronin",desc:""},{nome:"Bushi",desc:""},{nome:"Shogun",desc:""},{nome:"Daimyo",desc:"Senhor feudal"}]}),id);await M.waitForTimeout(1200);
 chk("editar atualiza (4 ranks, nova chave)",JSON.stringify(await lin(A,"Samurai X"))==='["Ronin","Bushi","Shogun","Daimyo"]'&&!(await lin(A,"Samurai")));
 // validações
 await M.evaluate(()=>{const C=window.__terramarCliente;C.classesOp({k:"add",nome:"Mago",ranks:[{nome:"Zzz"}]});C.classesOp({k:"add",nome:"Nova",ranks:[{nome:"Bushi"}]});C.classesOp({k:"add",nome:"  ",ranks:[{nome:"Q"}]});C.classesOp({k:"add",nome:"Vazia",ranks:[]});});await M.waitForTimeout(1000);
 chk("duplicados (rank repetido) e vazios são ignorados — linha 'Mago' do mesmo nome do livro só entra como '(mesa)'",await M.evaluate(()=>{const n=window.__terramarCliente.classes.map(c=>c.nome);return !n.includes("Nova")&&!n.includes("Vazia")&&n.length<=2;}));
 chk("interface avisa nome já usado",await M.evaluate(()=>window.__terramarCliente.nomeClasseOcupado("Guerreiro")&&window.__terramarCliente.nomeClasseOcupado("bushi")&&!window.__terramarCliente.nomeClasseOcupado("Livre")));
 // jogador não consegue
 await A.evaluate(()=>{const C=window.__terramarCliente;const p=C.papel;C.papel="mestre";C.classesOp({k:"add",nome:"Intruso",ranks:[{nome:"Xx"}]});C.papel=p;});await A.waitForTimeout(900);
 chk("jogador não cadastra",!(await M.evaluate(()=>window.__terramarCliente.classes.some(c=>c.nome==="Intruso"))));
 // quem entra depois
 const Cc=await pagina("Caio","jogador");
 chk("quem entra depois já vê",JSON.stringify(await lin(Cc,"Samurai X"))==='["Ronin","Bushi","Shogun","Daimyo"]');
 // lista de seleção traz classes da mesa primeiro
 chk("seletor de classe lista a da mesa",await A.evaluate(()=>!!window.__terramarClassesMesa.porClasse.Daimyo));
 // persistência
 await M.waitForTimeout(1200);
 const mj=JSON.parse(fs.readFileSync(path.join(dir,"mesa.json"),"utf8"));
 chk("gravado no mesa.json",Array.isArray(mj.classes)&&mj.classes.some(c=>c.nome==="Samurai X"&&c.ranks.length===4));
 // remover
 await M.evaluate(id=>window.__terramarCliente.classesOp({k:"del",id}),id);await M.waitForTimeout(1000);
 chk("remover tira de todos (ficha com classe antiga continua com o nome)",!(await lin(A,"Samurai X"))&&await A.evaluate(()=>window.__terramarInst.state.classe==="Shogun"));
 // desconectado
 const D=await br.newContext({viewport:{width:1440,height:900}});await D.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[],hospedar:async()=>({}),parar:async()=>({})};});
 const X=await D.newPage();await X.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await X.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
 await X.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));await X.waitForTimeout(800);await X.click("#tmo-b");await X.waitForTimeout(600);
 chk("desconectado: sem aba Classes",await X.evaluate(()=>![...document.querySelectorAll(".tmo-tab")].some(b=>/Classes/.test(b.textContent))));
 chk("sem erros de página: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.10 OK":"V4.10 FALHOU");await br.close();mesa.parar&&mesa.parar();process.exit(ok?0:1);
})();
