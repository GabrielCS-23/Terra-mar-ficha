// v5.0: bloqueador de anúncios, backup por herói, celular pela mesa (QR), atualização automática
const {chromium,devices}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path"),http=require("http");
const {criarMesa}=require("../app/mesa.js");const adblock=require("../app/adblock.js");const herois=require("../app/herois.js");
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
(async()=>{
 // ---- bloqueador: endereços ----
 const bl=["https://googleads.g.doubleclick.net/pagead/id","https://www.youtube.com/api/stats/ads?ver=2","https://www.youtube.com/pagead/adview?x=1","https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js","https://www.youtube.com/get_midroll_info?ei=1","https://static.doubleclick.net/instream/ad_status.js","https://www.youtube.com/ptracking?x","https://imasdk.googleapis.com/js/sdkloader/ima3.js"];
 const livre=["https://www.youtube.com/embed/dQw4w9WgXcQ","https://rr3---sn-x.googlevideo.com/videoplayback?id=1","https://www.youtube.com/iframe_api","https://i.ytimg.com/vi/x/hqdefault.jpg","https://open.spotify.com/embed/track/1","http://127.0.0.1:5555/player.html"];
 chk("bloqueia anúncios ("+bl.filter(u=>!adblock.bloqueia(u)).join(" ")+")",bl.every(u=>adblock.bloqueia(u)));
 chk("deixa passar o vídeo e o player ("+livre.filter(u=>adblock.bloqueia(u)).join(" ")+")",livre.every(u=>!adblock.bloqueia(u)));
 const br=await chromium.launch();const erros=[];
 // ---- vigia: pula anúncio numa página com a cara do player do YouTube ----
 {const p=await br.newPage();await p.setContent(`<div class="html5-video-player ad-showing"><video></video><button class="ytp-ad-skip-button" onclick="window.pulou=(window.pulou||0)+1;document.querySelector('.html5-video-player').classList.remove('ad-showing')">Pular</button></div><div class="ytp-ad-overlay-container" id="ov">banner</div>`);
  await p.evaluate(()=>{const v=document.querySelector("video");Object.defineProperty(v,"duration",{get:()=>30});v.currentTime=0;});
  const r=await p.evaluate(adblock.VIGIA);await p.waitForTimeout(400);
  const st=await p.evaluate(()=>({pulou:window.pulou,ad:document.querySelector(".html5-video-player").classList.contains("ad-showing"),ov:getComputedStyle(document.getElementById("ov")).display,rate:document.querySelector("video").playbackRate}));
  chk("vigia clica em Pular, esconde o banner e volta a velocidade normal ("+JSON.stringify(st)+")",r==="ok"&&st.pulou>=1&&!st.ad&&st.ov==="none"&&st.rate===1);
  await p.close();}
 // ---- backup por herói (processo principal) ----
 const ph=fs.mkdtempSync(path.join(os.tmpdir(),"her-"));
 const sessao={nome:"Ana",heroes:[{id:"h1abc",nome:"Ana Lúcia",raca:"Humano",classe:"Guerreiro",ficha:JSON.stringify({nome:"Ana Lúcia",raca:"Humano",pv:30,pvMax:30})},{id:"h2xyz",nome:"Bóris",raca:"Anão",classe:"Clérigo",ficha:JSON.stringify({nome:"Bóris",raca:"Anão",pv:40})}]};
 chk("grava um arquivo por herói",herois.backup(ph,JSON.stringify(sessao))===2&&fs.readdirSync(ph).sort().join()==="ana-lucia-h1abc.json,boris-h2xyz.json");
 chk("não regrava o que não mudou",herois.backup(ph,JSON.stringify(sessao))===0);
 const lst=herois.listar(ph);chk("lista os heróis guardados",lst.length===2&&lst.some(h=>h.nome==="Bóris"&&h.raca==="Anão"&&h.id==="h2xyz"));
 const lido=JSON.parse(herois.ler(ph,"boris-h2xyz.json"));chk("o arquivo é a própria ficha (abre em Carregar ficha)",lido.nome==="Bóris"&&lido.pv===40&&lido._heroi.classe==="Clérigo");
 chk("não lê fora da pasta",herois.ler(ph,"../x.json")===null&&herois.ler(ph,"..\\\\a.json")===null);
 // ---- mesa: ficha pelo navegador + QR ----
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m500-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const get=(u)=>new Promise(r=>http.get("http://"+url+u,x=>{let b=[];x.on("data",d=>b.push(d));x.on("end",()=>r({s:x.statusCode,t:x.headers["content-type"],n:Buffer.concat(b).length,txt:Buffer.concat(b).toString("utf8",0,200)}));}));
 let r=await get("/");chk("mesa entrega a ficha em /",r.s===200&&/text\/html/.test(r.t)&&r.n>500000);
 r=await get("/assets/sfx/trovao.ogg");chk("entrega os arquivos do app (sons)",r.s===200&&r.t==="audio/ogg");
 r=await get("/musica-player.html");chk("entrega o player de música",r.s===200);
 r=await get("/assets/../mesa.js");chk("não entrega nada fora de assets",!/criarMesa|require/.test(r.txt));
 r=await get("/mesa.json");chk("não entrega os arquivos da mesa",!/jogadores/.test(r.txt));
 r=await get("/assets/%2e%2e/mesa.js");chk("nem com ponto codificado",!/criarMesa|require/.test(r.txt));
 r=await get("/qr.svg?t="+encodeURIComponent("http://26.1.2.3:"+e.porta+"/?codigo="+e.codigo));chk("QR code em SVG",r.s===200&&r.t==="image/svg+xml"&&/<svg/.test(r.txt));
 r=await get("/qr.svg?t=javascript:alert(1)");chk("QR só de endereço web",r.s===404);
 // mestre pelo app (QR na aba Conexão)
 const cM=await br.newContext({viewport:{width:1440,height:900}});
 await cM.addInitScript(([porta,codigo,senha])=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[],iniciarMesa:async()=>({ok:true,porta,codigo,senha,enderecos:[{ip:"26.10.20.30",nome:"Radmin VPN",radmin:true,tipo:"radmin"},{ip:"192.168.0.10",nome:"Wi-Fi",radmin:false,tipo:"local"}]}),pararMesa:async()=>true,listarHerois:async()=>window.__lista||[],lerHeroi:async(a)=>window.__arqs[a],abrirPastaHerois:async()=>true,anuncios:async(v)=>{if(typeof v==="boolean")window.__ads=v;return {ligado:window.__ads!==false,bloqueados:7};}};window.__ads=true;},[e.porta,e.codigo,e.senha]);
 const M=await cM.newPage();M.on("pageerror",x=>erros.push("M "+x.message));
 await M.goto("file://"+path.join(__dirname,"../app/ficha.html"));await M.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
 await M.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false,nome:"Mestre"}));await M.waitForTimeout(500);
 await M.evaluate(()=>document.getElementById("tmo-b").click());await M.waitForTimeout(500);
 await M.evaluate(()=>{const b=[...document.querySelectorAll("#tmo-p .tmo-tab,#tmo-p button")].find(b=>/Conex/.test(b.textContent));b&&b.click();});await M.waitForTimeout(400);
 await M.evaluate(()=>document.getElementById("tmo-h").click());
 await M.waitForFunction(()=>window.__terramarCliente.estado==="online"&&window.__terramarCliente.papel==="mestre",null,{timeout:15000});await M.waitForTimeout(800);
 await M.evaluate(()=>{const b=[...document.querySelectorAll("#tmo-p .tmo-tab,#tmo-p button")].find(b=>/Conex/.test(b.textContent));b&&b.click();});await M.waitForTimeout(600);
 const urlCel=await M.evaluate(()=>{const i=document.getElementById("tmo-urlcel");return i&&i.value;});
 chk("celular usa o Wi-Fi da casa por padrão (Radmin não tem app de celular) ("+urlCel+")",urlCel==="http://192.168.0.10:"+e.porta+"/?codigo="+encodeURIComponent(e.codigo));
 await M.evaluate(()=>{const s=document.getElementById("tmo-celrede");s.value="1";s.dispatchEvent(new Event("change"));});await M.waitForTimeout(500);
 chk("dá para escolher a rede; no Radmin avisa que é só PC",await M.evaluate(()=>/26\.10\.20\.30/.test(document.getElementById("tmo-urlcel").value)&&/não tem app de celular/.test(document.querySelector(".tmo-celq").textContent)));
 await M.evaluate(()=>{const s=document.getElementById("tmo-celrede");s.value="0";s.dispatchEvent(new Event("change"));});await M.waitForTimeout(500);
 chk("QR code carregado",await M.evaluate(()=>{const i=document.querySelector(".tmo-celq img");return !!i&&i.complete&&i.naturalWidth>50;}));
 await M.screenshot({path:"/tmp/v500-qr.png"});
 // jogador pelo celular
 const cC=await br.newContext({...devices["iPhone 12"]});const C=await cC.newPage();C.on("pageerror",x=>erros.push("cel "+x.message));
 await C.goto("http://"+url+"/?codigo="+e.codigo);await C.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);await C.waitForTimeout(1200);
 chk("modo celular ligado",await C.evaluate(()=>document.body.classList.contains("tmo-cel")&&window.__terramarInst.state.palcoW===440));
 chk("endereço e código já preenchidos",await C.evaluate(([u,c])=>window.__terramarCliente.cfg.url===u&&window.__terramarCliente.cfg.codigo===c,[url,e.codigo]));
 await C.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false,nome:"Lia"}));await C.waitForTimeout(600);
 await C.evaluate(()=>document.getElementById("tmo-b").click());await C.waitForTimeout(500);
 const form=await C.evaluate(()=>({u:(document.getElementById("tmo-url")||{}).value,c:(document.getElementById("tmo-cod")||{}).value}));
 chk("painel Conexão do celular com os campos preenchidos ("+JSON.stringify(form)+")",form.u===url&&form.c===e.codigo);
 await C.evaluate(()=>{const n=document.getElementById("tmo-nom");n.value="Lia";document.getElementById("tmo-c").click();});
 await C.waitForFunction(()=>window.__terramarCliente.estado==="online",null,{timeout:15000});await C.waitForTimeout(1500);
 chk("o celular entra na mesa e o mestre vê a ficha",await M.evaluate(()=>window.__terramarCliente.fichas.some(f=>f.personagem==="Lia")));
 await C.screenshot({path:"/tmp/v500-cel-painel.png"});
 await C.evaluate(()=>document.getElementById("tmo-b").click());await C.waitForTimeout(400);
 for(const t of ["identidade","atributos","inventario","habilidades"]){ await C.evaluate(t=>window.__terramarInst.setState({tab:t}),t);await C.waitForTimeout(700);
   const sw=await C.evaluate(()=>({sw:document.documentElement.scrollWidth,w:innerWidth}));chk("celular sem rolagem lateral da página em "+t+" ("+JSON.stringify(sw)+")",sw.sw<=sw.w+1);}
 chk("aba aberta marcada na faixa de abas",await C.evaluate(()=>{const b=document.querySelector("button.tmo-ativo");return !!b&&/Habilidades/.test(b.textContent);}));
 await C.screenshot({path:"/tmp/v500-cel.png"});
 // dado no celular
 await C.evaluate(()=>window.__terramarInst.testeAtributo("Força"));await C.waitForTimeout(300);
 chk("dados animados no celular",await C.evaluate(()=>!!document.getElementById("tmo-dd")));
 // ---- heróis guardados (estante) ----
 await M.evaluate(()=>{window.__lista=[{arq:"boris-h2xyz.json",id:"h2xyz",nome:"Bóris",raca:"Anão",classe:"Clérigo",salvo:Date.now()}];window.__arqs={"boris-h2xyz.json":JSON.stringify({_sistema:"fabulas-terra-mar",nome:"Bóris",raca:"Anão",classe:"Clérigo",pv:40,pvMax:40,_heroi:{id:"h2xyz",nome:"Bóris",raca:"Anão",classe:"Clérigo"}})};});
 await M.evaluate(()=>window.__terramarInst.setState({portal:true}));await M.waitForTimeout(800);
 chk("estante tem o botão Restaurar herói",await M.evaluate(()=>[...document.querySelectorAll("button")].some(b=>/Restaurar herói/.test(b.textContent))));
 await M.evaluate(()=>[...document.querySelectorAll("button")].find(b=>/Restaurar herói/.test(b.textContent)).click());await M.waitForTimeout(500);
 chk("lista o herói fora da estante",await M.evaluate(()=>/Bóris/.test(document.getElementById("tmo-hb").textContent)&&/fora da estante/.test(document.getElementById("tmo-hb").textContent)));
 await M.screenshot({path:"/tmp/v500-herois.png"});
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-hb button")].find(b=>b.textContent==="Trazer de volta").click());await M.waitForTimeout(700);
 const hs=await M.evaluate(()=>window.__terramarInst.state.heroes.map(h=>({n:h.nome,id:h.id,pv:JSON.parse(h.ficha||"{}").pvMax})));
 chk("Bóris volta para a estante com a ficha ("+JSON.stringify(hs)+")",hs.some(h=>h.n==="Bóris"&&h.id==="h2xyz"&&h.pv===40));
 chk("a lista marca que já está",await M.evaluate(()=>/na estante/.test(document.getElementById("tmo-hb").textContent)));
 await M.keyboard.press("Escape");await M.evaluate(()=>window.__terramarInst.setState({portal:false}));await M.waitForTimeout(300);
 // ---- opções: bloqueador ----
 await M.evaluate(()=>window.__terramarInst.setState({tab:"sistema"}));await M.waitForTimeout(16000);
 chk("opção do bloqueador com o contador",await M.evaluate(()=>{const b=document.querySelector('[aria-label="Bloquear anúncios nas músicas"]');return !!b&&b.getAttribute("aria-checked")==="true"&&/7 bloqueados/.test(document.body.innerText);}));
 await M.evaluate(()=>document.querySelector('[aria-label="Bloquear anúncios nas músicas"]').click());await M.waitForTimeout(300);
 chk("desligar o bloqueador avisa o app",await M.evaluate(()=>window.__ads===false&&document.querySelector('[aria-label="Bloquear anúncios nas músicas"]').getAttribute("aria-checked")==="false"));
 await M.screenshot({path:"/tmp/v500-opcoes.png"});
 // ---- aviso de atualização ----
 await M.evaluate(()=>window.__terramarHerois._aviso({e:"baixando",v:"5.0.1",p:40}));
 chk("aviso de download com barra",await M.evaluate(()=>/Baixando a versão nova \(5\.0\.1\)/.test(document.getElementById("tmo-upd").textContent)));
 await M.evaluate(()=>{window.__inst=0;window.terramarDesktop.instalarAtualizacao=async()=>{window.__inst++;return true;};window.__terramarHerois._aviso({e:"pronta",v:"5.0.1"});});
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-upd button")].find(b=>/Reiniciar/.test(b.textContent)).click());
 chk("pronta: botão reinicia e atualiza",await M.evaluate(()=>window.__inst===1));
 await M.screenshot({path:"/tmp/v500-upd.png"});
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V5.0 OK":"V5.0 FALHOU");await br.close();mesa.parar();process.exit(ok?0:1);
})();
