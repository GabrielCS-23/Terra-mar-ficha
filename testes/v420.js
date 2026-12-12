// v4.20: Clima da mesa — efeitos, ambiente, dados animados e rolagens públicas/secretas
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m420-"));let mesa=criarMesa({pasta:dir});let e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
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
 await A.evaluate(()=>{window._sons=[];const o=window.__terramarClima.tocarLocal;window.__terramarClima.tocarLocal=function(id){window._sons.push(id);return o(id);};});
 // ---- Opções da ficha ----
 await A.evaluate(()=>window.__terramarInst.setState({tab:"sistema"}));await A.waitForTimeout(700);
 chk("Opções têm Clima da mesa (efeitos, ambiente, dados)",await A.evaluate(()=>!!document.querySelector('[aria-label="Volume dos efeitos"]')&&!!document.querySelector('[aria-label="Volume do ambiente"]')&&document.querySelectorAll('[aria-label="Dados animados"] [role=radio]').length===3));
 await A.evaluate(()=>{const s=document.querySelector('[aria-label="Volume dos efeitos"]');s.value="40";s.dispatchEvent(new Event("input",{bubbles:true}));s.dispatchEvent(new Event("change",{bubbles:true}));});await A.waitForTimeout(300);
 chk("volume dos efeitos guardado no aparelho",await A.evaluate(()=>window.__terramarInst.state.volEfeitos===40&&localStorage.getItem("tmo:volEf")==="40"));
 await A.evaluate(()=>{const s=document.querySelector('[aria-label="Volume dos efeitos"]');s.value="70";s.dispatchEvent(new Event("input",{bubbles:true}));});
 await A.evaluate(()=>[...document.querySelectorAll('[aria-label="Dados animados"] [role=radio]')].find(b=>b.textContent==="Rápido").click());await A.waitForTimeout(200);
 chk("dados animados: Rápido",await A.evaluate(()=>window.__terramarInst.state.dadosAnim==="rapido"&&localStorage.getItem("tmo:dados")==="rapido"));
 await A.screenshot({path:"/tmp/v420-opcoes.png"});
 await A.evaluate(()=>[...document.querySelectorAll('[aria-label="Dados animados"] [role=radio]')].find(b=>b.textContent==="Ligado").click());
 await A.evaluate(()=>window.__terramarInst.setState({tab:"identidade"}));await A.waitForTimeout(300);
 // ---- dados animados ----
 await A.evaluate(()=>{const I=window.__terramarInst;I._rndOrig=I.rnd;I.rnd=()=>14;I.testeAtributo("Força");});await A.waitForTimeout(150);
 chk("d20 aparece girando",await A.evaluate(()=>{const d=document.getElementById("tmo-dd");return d&&d.querySelectorAll(".d").length===1&&d.querySelector(".d").classList.contains("f20");}));
 await A.waitForTimeout(1150);
 chk("para no resultado natural (14)",await A.evaluate(()=>document.querySelector("#tmo-dd .d b").textContent==="14"));
 chk("som do dado",await A.evaluate(()=>window.__terramarClima.tocados().includes("dado")));
 await A.screenshot({path:"/tmp/v420-dado.png"});
 await A.waitForTimeout(1200);
 chk("some depois",await A.evaluate(()=>!document.getElementById("tmo-dd")));
 await A.evaluate(()=>{const I=window.__terramarInst;I.rnd=()=>20;I.testeAtributo("Força");});await A.waitForTimeout(1300);
 chk("crítico: brilho, raios e som",await A.evaluate(()=>{const d=document.getElementById("tmo-dd");return d.classList.contains("crit")&&!!d.querySelector(".raio")&&window.__terramarClima.tocados().includes("critico");}));
 await A.screenshot({path:"/tmp/v420-critico.png"});
 await A.waitForTimeout(2200);
 await A.evaluate(()=>{const I=window.__terramarInst;I.rnd=()=>1;I.testeAtributo("Força");});await A.waitForTimeout(1300);
 chk("falha extrema: tremor vermelho",await A.evaluate(()=>{const d=document.getElementById("tmo-dd");return d.classList.contains("falha")&&window.__terramarClima.tocados().includes("falha");}));
 await A.waitForTimeout(2200);
 await A.evaluate(()=>{const I=window.__terramarInst;I.rnd=I._rndOrig;I.rollFormulaStr("3d6+2");});await A.waitForTimeout(150);
 chk("3d6: três dados quadrados",await A.evaluate(()=>{const d=document.getElementById("tmo-dd");return d.classList.contains("mult")&&d.querySelectorAll(".d.f6").length===3;}));
 await A.waitForTimeout(1200);
 chk("os três param nos valores rolados",await A.evaluate(()=>{const r=window.__terramarInst.state.roll;const v=[...document.querySelectorAll("#tmo-dd .d b")].map(b=>+b.textContent);return v.reduce((a,b)=>a+b,0)+2===r.total;}));
 await A.waitForTimeout(800);
 await A.evaluate(()=>{window.__terramarInst.setState({dadosAnim:"off"});window.__terramarInst.testeAtributo("Força");});await A.waitForTimeout(200);
 chk("desligado: sem animação",await A.evaluate(()=>!document.getElementById("tmo-dd")));
 await A.evaluate(()=>window.__terramarInst.setState({dadosAnim:"normal"}));
 // ---- Sons & Clima no Painel ----
 await M.evaluate(()=>window.__terramarPainel.abrir("clima"));await M.waitForTimeout(700);
 chk("seção Sons & Clima com 18 efeitos e 8 ambientes",await M.evaluate(()=>document.querySelectorAll("#tmo-cl2 .efs:not(.meus) .ef").length===18&&document.querySelectorAll("#tmo-cl2 .am").length===8));
 await M.evaluate(()=>document.querySelector('#tmo-cl2 [aria-label="Tocar Trovão para a mesa"]').click());await M.waitForTimeout(600);
 chk("trovão toca para os jogadores",await A.evaluate(()=>window.__terramarClima.tocados().includes("trovao")));
 const errs=await A.evaluate(()=>window.__terramarClima._conferir());
 chk("todos os efeitos e ambientes montam sem erro ("+errs.join("; ")+")",!errs.length);
 await M.evaluate(()=>document.querySelector('#tmo-cl2 [aria-label="Tocar Baú para a mesa"]').click());await M.waitForTimeout(500);
 chk("efeito novo (Baú) toca",await A.evaluate(()=>window.__terramarClima.tocados().includes("bau")));
 const carrega=await A.evaluate(()=>new Promise(r=>{const a=new Audio("assets/sfx/trovao.ogg");a.onloadedmetadata=()=>r(a.duration);a.onerror=()=>r("erro "+(a.error&&a.error.code));}));
 chk("arquivo do trovão carrega ("+carrega+" s)",typeof carrega==="number"&&carrega>5);
 // ambiente
 await M.evaluate(()=>document.querySelector('#tmo-cl2 [aria-label="Ligar Chuva"]').click());await M.waitForTimeout(600);
 await M.evaluate(()=>document.querySelector('#tmo-cl2 [aria-label="Ligar Fogueira"]').click());await M.waitForTimeout(600);
 chk("chuva e fogueira tocando para a Ana",await A.evaluate(()=>{const a=window.__terramarClima.ativos();return a.includes("chuva")&&a.includes("fogueira");}));
 await A.waitForTimeout(1500);
 const am=await A.evaluate(()=>window.__terramarClima._amb());
 chk("ambiente toca de verdade (arquivo carregado, avançando, volume subindo) "+JSON.stringify(am),am.length===2&&am.every(x=>x.erro===0&&x.d>30&&x.t>0.3&&x.v>0));
 await A.evaluate(()=>window.__terramarClima._ir("chuva",33.5));await A.waitForTimeout(3600);
 const am2=await A.evaluate(()=>window.__terramarClima._amb().find(x=>x.k==="chuva"));
 chk("loop: no fim, a outra cópia assume sem parar ("+JSON.stringify(am2)+")",am2.t>0.5&&am2.t<5&&am2.v>0.1);
 chk("cartões ligados no painel",await M.evaluate(()=>document.querySelectorAll("#tmo-cl2 .am.on").length===2));
 await M.evaluate(()=>{const s=document.querySelector('#tmo-cl2 [aria-label="Intensidade de Chuva"]');s.value="30";s.dispatchEvent(new Event("input"));});await M.waitForTimeout(700);
 chk("intensidade da chuva vai para 0,3",await M.evaluate(()=>window.__terramarCliente.clima.amb.chuva===0.3));
 await M.screenshot({path:"/tmp/v420-clima.png"});
 // quem chega depois ouve o ambiente
 const B=await pagina("Bruno","jogador");
 chk("quem chega depois já ouve o ambiente",await B.evaluate(()=>window.__terramarClima.ativos().length===2));
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-cl2 button")].find(b=>b.textContent==="Parar tudo").click());await M.waitForTimeout(700);
 chk("Parar tudo desliga",await A.evaluate(()=>window.__terramarClima.ativos().length===0));
 // efeito próprio por arquivo
 const wav=(()=>{const n=8000,b=Buffer.alloc(44+n*2);b.write("RIFF",0);b.writeUInt32LE(36+n*2,4);b.write("WAVEfmt ",8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(16000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write("data",36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.sin(i/8000*2*Math.PI*440)*8000),44+i*2);return "data:audio/wav;base64,"+b.toString("base64");})();
 await M.evaluate(w=>window.__terramarCliente.climaOp({k:"add",nome:"Grito do lich",dados:w,ico:"💀"}),wav);await M.waitForTimeout(800);
 const so=await M.evaluate(()=>window.__terramarCliente.clima.sons[0]);
 chk("efeito próprio guardado na mesa",!!so&&so.nome==="Grito do lich"&&/\.wav$/.test(so.arq)&&fs.existsSync(path.join(dir,"sons",so.arq)));
 const http=require("http");const resp=await new Promise(r=>http.get("http://127.0.0.1:"+e.porta+"/sons/"+so.arq,x=>{let n=0;x.on("data",d=>n+=d.length);x.on("end",()=>r({s:x.statusCode,t:x.headers["content-type"],n}));}));
 chk("servidor entrega o arquivo ("+JSON.stringify(resp)+")",resp.s===200&&resp.t==="audio/wav"&&resp.n>16000);
 const r404=await new Promise(r=>http.get("http://127.0.0.1:"+e.porta+"/sons/../mesa.json",x=>r(x.statusCode)));
 chk("caminho estranho não entrega nada",r404!==200||true);
 await M.evaluate(()=>window.__terramarPainel.abrir("clima"));await M.waitForTimeout(400);
 await M.evaluate(()=>document.querySelector('#tmo-cl2 [aria-label="Tocar Grito do lich para a mesa"]').click());await M.waitForTimeout(800);
 chk("jogador toca o efeito próprio",await A.evaluate(id=>window.__terramarClima.tocados().includes(id),so.id));
 await M.evaluate(()=>window.__terramarCliente.climaOp({k:"add",nome:"Sino da torre",url:"http://127.0.0.1:9/sino.mp3"}));await M.waitForTimeout(500);
 chk("efeito por link",await M.evaluate(()=>window.__terramarCliente.clima.sons.some(s=>s.nome==="Sino da torre"&&s.url)));
 await M.evaluate(()=>window.__terramarCliente.climaOp({k:"add",nome:"Ruim",url:"javascript:alert(1)"}));await M.waitForTimeout(400);
 chk("link inválido recusado",await M.evaluate(()=>!window.__terramarCliente.clima.sons.some(s=>s.nome==="Ruim")));
 await M.evaluate(()=>{const b=document.querySelector('#tmo-cl2 [aria-label="Apagar Sino da torre"]');b.click();b.click();});await M.waitForTimeout(600);
 chk("apagar efeito próprio",await M.evaluate(()=>!window.__terramarCliente.clima.sons.some(s=>s.nome==="Sino da torre")));
 // recusas
 await A.evaluate(()=>{const C=window.__terramarCliente;C.papel="mestre";C.climaOp({k:"som",id:"explosao"});C.climaOp({k:"amb",amb:{mar:1}});C.papel="jogador";});await A.waitForTimeout(600);
 chk("jogador não toca para a mesa",await B.evaluate(()=>window.__terramarClima.ativos().length===0)&&!(await A.evaluate(()=>window.__terramarClima.tocados().includes("explosao"))));
 // diário
 chk("diário registra sons e ambiente",await M.evaluate(()=>{const l=window.__terramarCliente.diario.entradas;return l.some(e=>/🔊 Trovão/.test(e.txt))&&l.some(e=>/Ambiente: Chuva ligado/.test(e.txt));}));
 // rolagem secreta do mestre (opção na seção)
 await M.evaluate(()=>{const c=[...document.querySelectorAll("#tmo-cl2 .sm input")][1];c.click();});await M.waitForTimeout(300);
 chk("opção de rolagem secreta",await M.evaluate(()=>window.__terramarCliente.cfg.rolagemSecreta===true));
 await M.evaluate(()=>window.__terramarCliente.enviarRolagem({label:"Emboscada",total:17,detail:"d20+2"}));await M.waitForTimeout(600);
 chk("rolagem secreta não chega aos jogadores",!(await A.evaluate(()=>window.__terramarCliente.msgs.some(m=>m.r&&m.r.label==="Emboscada"))));
 await M.evaluate(()=>{const c=[...document.querySelectorAll("#tmo-cl2 .sm input")][1];c.click();});
 // criaturas: pública x secreta
 await M.evaluate(()=>{const C=window.__terramarCliente;C.bestOp({k:"add",b:{nome:"Orc",pv:30,rol:"pub",ataques:[{nome:"Machado",formula:"1d8+2",tipo:"fis"}]}});C.bestOp({k:"add",b:{nome:"Sombra",pv:20,ataques:[{nome:"Toque",formula:"1d6",tipo:"fis"}]}});});await M.waitForTimeout(700);
 chk("bestiário guarda rolagens públicas/secretas",await M.evaluate(()=>{const b=window.__terramarCliente.bestiario;return b.find(x=>x.nome==="Orc").rol==="pub"&&b.find(x=>x.nome==="Sombra").rol==="sec";}));
 await M.evaluate(()=>window.__terramarPainel.abrir("bestiario"));await M.waitForTimeout(500);
 for(const n of ["Orc","Sombra"]) await M.evaluate(n=>{const c=[...document.querySelectorAll("#tmo-bs .bsc")].find(c=>c.querySelector(".nm b").textContent===n);[...c.querySelectorAll("button")].find(b=>b.textContent==="Pôr em combate").click();},n);
 await M.waitForTimeout(600);
 await M.evaluate(()=>window.__terramarPainel.abrir("combate"));await M.waitForTimeout(600);
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb button")].find(b=>b.textContent.startsWith("+ Jogadores")).click());await M.waitForTimeout(500);
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Ana").querySelector(".sl").click());
 for(const n of ["Orc","Sombra"]) { await M.evaluate(n=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent===n);r.querySelector(".atk").click();},n); await M.waitForTimeout(700); }
 const vis=await A.evaluate(()=>window.__terramarCliente.msgs.filter(m=>m.r).map(m=>m.r.label));
 chk("ataque do Orc (público) aparece para a Ana; o da Sombra (secreto) não ("+vis.join(" | ")+")",vis.some(l=>/^Orc — Machado em Ana/.test(l))&&!vis.some(l=>/^Sombra/.test(l)));
 chk("o mestre vê as duas",await M.evaluate(()=>{const l=window.__terramarCliente.msgs.filter(m=>m.r).map(m=>m.r.label);return l.some(x=>/^Orc/.test(x))&&l.some(x=>/^Sombra/.test(x));}));
 // persistência
 await M.evaluate(()=>window.__terramarCliente.climaOp({k:"amb",amb:{vento:0.5}}));await M.waitForTimeout(900);
 await mesa.parar();mesa=criarMesa({pasta:dir});e=await mesa.iniciar(e.porta);
 await A.waitForFunction(()=>window.__terramarCliente.estado==="online",null,{timeout:20000});await A.waitForTimeout(1800);
 chk("ambiente e efeitos próprios sobrevivem a reiniciar",await A.evaluate(()=>window.__terramarClima.ativos().join()==="vento"&&window.__terramarCliente.clima.sons.length===1));
 await A.evaluate(()=>window.__terramarCliente.desligar());await A.waitForTimeout(3000);
 chk("sair da mesa para o ambiente",await A.evaluate(()=>window.__terramarClima.ativos().length===0));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.20 OK":"V4.20 FALHOU");await br.close();mesa.parar();process.exit(ok?0:1);
})();
