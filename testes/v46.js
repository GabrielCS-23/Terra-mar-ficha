// v4.6: apagar fichas, retrato, estante, imagens, limites, dados do chat, Meu combate e Músicas
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path"),http=require("http");
const {criarMesa}=require("../app/mesa.js");
const PNG="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAEklEQVR4nGP4z8DwHwyRaGwAAKH6Mc8vNw3pAAAAAElFTkSuQmCC";
function wav(seg){const sr=8000,n=sr*seg,b=Buffer.alloc(44+n,128);b.write("RIFF",0);b.writeUInt32LE(36+n,4);b.write("WAVEfmt ",8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr,28);b.writeUInt16LE(1,32);b.writeUInt16LE(8,34);b.write("data",36);b.writeUInt32LE(n,40);return b;}
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"mp-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const WAV=wav(30);const srvAudio=http.createServer((rq,rs)=>{const h={"Content-Type":"audio/wav","Access-Control-Allow-Origin":"*","Accept-Ranges":"bytes"};const m=/bytes=(\d*)-(\d*)/.exec(rq.headers.range||"");
  if(m){const i=m[1]?+m[1]:0,j=m[2]?Math.min(+m[2],WAV.length-1):WAV.length-1;rs.writeHead(206,Object.assign(h,{"Content-Range":"bytes "+i+"-"+j+"/"+WAV.length,"Content-Length":j-i+1}));rs.end(WAV.subarray(i,j+1));}
  else{rs.writeHead(200,Object.assign(h,{"Content-Length":WAV.length}));rs.end(WAV);}});await new Promise(r=>srvAudio.listen(0,"127.0.0.1",r));
 const urlAudio="http://127.0.0.1:"+srvAudio.address().port+"/som-de-teste.wav";
 const br=await chromium.launch({args:["--autoplay-policy=no-user-gesture-required"]});const erros=[];
 async function pagina(nome,papel,conectar=true){
  const c=await br.newContext({viewport:{width:1440,height:1000}});
  await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();p.on("pageerror",x=>erros.push(nome+" PAGEERROR "+x.message));
  await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
  await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));
  if(conectar){await p.evaluate(([u,cod,sen,n])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen||undefined,nome:n}),[url,e.codigo,papel==="mestre"?e.senha:"",nome]);
  await p.waitForFunction(()=>window.__terramarCliente.estado==="online");await p.waitForTimeout(900);}
  return p;}
 let ok=true;const chk=(n,c)=>{console.log(c?"ok  ":"FALHA",n);if(!c)ok=false;};
 const M=await pagina("Mestre","mestre"),A=await pagina("Ana","jogador"),B=await pagina("Beto","jogador");

 // ---- retrato aparece para o mestre
 await A.evaluate(p=>{const I=window.__terramarInst;I.setState(st=>({nome:"Ana Heroína",portrait:p,portraits:{...st.portraits,"Ana Heroína":p}}));},PNG);
 await A.waitForTimeout(1500);
 const fa=await M.evaluate(()=>window.__terramarCliente.fichas.map(f=>({n:f.nome,p:f.personagem,r:f.retrato})));
 chk("resumo da Ana tem retrato ("+JSON.stringify(fa.map(f=>!!f.r))+")",fa.some(f=>f.p==="Ana Heroína"&&f.r));
 await M.evaluate(()=>{const I=window.__terramarInst;document.getElementById("tmo-b").click();});
 await M.evaluate(()=>{[...document.querySelectorAll(".tmo-tab")].find(b=>/Jogadores/.test(b.textContent)).click();});
 await M.waitForTimeout(1500);
 const av=await M.evaluate(()=>[...document.querySelectorAll(".tmo-av")].map(a=>a.style.backgroundImage.slice(0,22)));
 chk("avatar do mestre usa a imagem ("+av.join("|")+")",av.some(x=>/^url\(/.test(x)));

 // ---- mestre vê a ficha: estante não ganha heróis
 const h0=await M.evaluate(()=>window.__terramarInst.state.heroes.map(h=>h.nome));
 const idAna=await A.evaluate(()=>window.__terramarCliente.id),idBeto=await B.evaluate(()=>window.__terramarCliente.id);
 await M.evaluate(i=>window.__terramarCliente.abrir(i),idAna);await M.waitForTimeout(1200);
 await M.evaluate(i=>window.__terramarCliente.abrir(i),idBeto);await M.waitForTimeout(1200);
 const h1=await M.evaluate(()=>window.__terramarInst.state.heroes.map(h=>h.nome));
 chk("ver fichas não cria heróis na estante ("+h0.length+"→"+h1.length+")",h1.length===h0.length);
 await M.evaluate(()=>window.__terramarCliente.voltar());await M.waitForTimeout(500);
 const h2=await M.evaluate(()=>window.__terramarInst.state.heroes.map(h=>h.nome));
 chk("voltar mantém a estante ("+h2.length+")",h2.length===h0.length);
 // abrir a estante com ficha alheia aberta volta para a ficha do mestre
 await M.evaluate(i=>window.__terramarCliente.abrir(i),idAna);await M.waitForTimeout(900);
 await M.evaluate(()=>window.__terramarInst.abrirPortalTeste?0:0);
 await M.evaluate(()=>{window.__terramarInst.sairDaFichaAlheia();});await M.waitForTimeout(400);
 chk("sair da ficha alheia ao usar a estante",(await M.evaluate(()=>window.__terramarCliente.alvo))===null);

 // ---- apagar ficha
 const tokenAna=await A.evaluate(()=>window.__terramarCliente.cfg.token);
 await M.evaluate(i=>window.__terramarCliente.remover(i),idAna);await A.waitForTimeout(1500);
 const sa=await A.evaluate(()=>({est:window.__terramarCliente.estado,tok:window.__terramarCliente.cfg.token,erro:window.__terramarCliente.erro,papel:window.__terramarCliente.papel}));
 chk("jogador é avisado e desconectado ("+sa.est+")",sa.est==="desligado"&&sa.tok===""&&/removeu/.test(sa.erro));
 let lm=await M.evaluate(()=>window.__terramarCliente.fichas.map(f=>f.id));
 chk("mestre não vê mais a ficha",!lm.includes(idAna)&&lm.length===1);
 const pes=await M.evaluate(()=>window.__terramarCliente.pessoas.map(p=>p.id));
 chk("lista de pessoas atualizada",!pes.includes(idAna));
 // volta com o token antigo (estava fora quando foi apagada): não recria sozinho
 await A.evaluate(([u,cod,t])=>window.__terramarCliente.conectar({url:u,codigo:cod,token:t,nome:"Ana"}),[url,e.codigo,tokenAna]);await A.waitForTimeout(1800);
 lm=await M.evaluate(()=>window.__terramarCliente.fichas.map(f=>f.id));
 const sa2=await A.evaluate(()=>({est:window.__terramarCliente.estado,erro:window.__terramarCliente.erro}));
 chk("token apagado não cria ficha nova ("+lm.length+" ficha, "+sa2.est+")",lm.length===1&&sa2.est==="desligado"&&/removeu/.test(sa2.erro));
 // conectar de novo de propósito cria uma ficha nova, uma só
 await A.evaluate(([u,cod])=>window.__terramarCliente.conectar({url:u,codigo:cod,token:"",nome:"Ana"}),[url,e.codigo]);await A.waitForTimeout(1800);
 lm=await M.evaluate(()=>window.__terramarCliente.fichas.map(f=>f.id));
 chk("reconexão explícita cria exatamente uma ficha ("+lm.length+")",lm.length===2);
 // mestre 2 vendo a ficha apagada por outro mestre
 const M2=await pagina("Mestre2","mestre");const idB=await B.evaluate(()=>window.__terramarCliente.id);
 await M2.evaluate(i=>window.__terramarCliente.abrir(i),idB);await M2.waitForTimeout(900);
 await M.evaluate(i=>window.__terramarCliente.remover(i),idB);await M2.waitForTimeout(1200);
 chk("outro mestre que via a ficha volta para a própria",(await M2.evaluate(()=>window.__terramarCliente.alvo))===null);

 // ---- estante com rolagem + imagens inteiras
 const E2=await pagina("Solo","jogador",false);
 await E2.evaluate(p=>{const I=window.__terramarInst;const hs=[];for(let i=0;i<15;i++)hs.push({nome:"Herói "+i,raca:"Humano",classe:"Guerreiro",nivel:1,poder:0,glyph:"H",cor:"var(--c3)",nacao:"ferro-porto"});I.setState({portal:true,heroes:hs,portraits:{"Herói 0":p}});},PNG);
 await E2.waitForSelector("#tm-estante",{timeout:8000});await E2.waitForTimeout(700);
 const es=await E2.evaluate(()=>{const e=document.getElementById("tm-estante");const cs=getComputedStyle(e);return {sh:e.scrollHeight,ch:e.clientHeight,ov:cs.overflowY};});
 chk("estante rola ("+es.sh+">"+es.ch+", "+es.ov+")",es.sh>es.ch&&es.ov==="auto");
 await E2.evaluate(()=>{document.getElementById("tm-estante").scrollTop=9999;});
 const fit=await E2.evaluate(()=>{const im=[...document.querySelectorAll("#tm-estante img")].map(i=>getComputedStyle(i).objectFit);return im;});
 chk("foto do herói aparece inteira (contain) ("+fit.join(",")+")",fit.includes("contain"));
 await E2.evaluate(()=>window.__terramarInst.setState({portal:false}));

 // ---- limites de texto
 await E2.evaluate(()=>window.__terramarInst.setState({tab:"habilidades"}));await E2.waitForTimeout(300);
 await E2.evaluate(()=>{const I=window.__terramarInst;I.setState({habs:[{nome:"H",range:"MÉDIO",dano:"1d6",turno:"1 TURNO",lv:1,desc:"x",alvo:"si",danoTipo:"—",fav:false,cd:0,cdd:0,passiva:false,racial:false,img:null,imgZoom:100}]});});await E2.waitForTimeout(500);
 const lim=await E2.evaluate(()=>{const t=document.querySelector('textarea[data-fld^="hab-desc-"]');if(!t)return null;t.focus();return {max:t.maxLength};});
 chk("descrição de habilidade tem limite ("+JSON.stringify(lim)+")",lim&&lim.max===600);
 const longo=await E2.evaluate(()=>{const I=window.__terramarInst;const d=I.dadosFicha();d.habs=[{nome:"X",range:"M",dano:"1",turno:"1 TURNO",lv:1,desc:"a".repeat(500),alvo:"si",danoTipo:"—",fav:false,cd:0,cdd:0,passiva:false,racial:false,img:null,imgZoom:100}];d.itens=[{nome:"I",desc:"b".repeat(450),peso:"P",cd:0,qtd:1,img:null,imgZoom:100}];d.aliados=[{nome:"Al",desc:"c".repeat(580),categoria:"Comum",passivaNome:"P",passivaDesc:"d".repeat(390),habNome:"H",habDesc:"e".repeat(390),img:null,imgZoom:100}];I.aplicarFicha(d,true);const s=I.state;return [s.habs[0].desc.length,s.itens[0].desc.length,s.aliados[0].desc.length,s.aliados[0].passivaDesc.length,s.aliados[0].habDesc.length];});
 chk("descrições longas sobrevivem ao carregar ("+longo.join(",")+")",longo.join()==="500,450,580,390,390");

 // ---- dados do chat com vantagem/desvantagem
 await M.evaluate(()=>{if(!document.querySelector("#tmo-p.on"))document.getElementById("tmo-b").click();});
 await M.evaluate(()=>{[...document.querySelectorAll(".tmo-tab")].find(b=>/Chat/.test(b.textContent)).click();});await M.waitForTimeout(300);
 await M.evaluate(()=>document.querySelector(".tmo-in .dv").click());await M.waitForSelector(".tmr-dd");
 await M.evaluate(()=>{[...document.querySelectorAll(".tmr-dd .md button")].find(b=>/^Vantagem/.test(b.textContent)).click();[...document.querySelectorAll(".tmr-dd .ds button")].find(b=>b.textContent==="d20").click();});
 await M.waitForTimeout(700);
 let ult=await A.evaluate(()=>{const m=window.__terramarCliente.msgs.filter(x=>x.tipo==="rolagem").pop();return m&&m.r;});
 chk("d20 com vantagem chega no chat com os dois dados ("+JSON.stringify(ult&&ult.label)+")",ult&&/vantagem/.test(ult.label)&&ult.par&&ult.par.length===2);
 await M.evaluate(()=>{[...document.querySelectorAll(".tmr-dd .md button")].find(b=>/^Normal/.test(b.textContent)).click();const stp=[...document.querySelectorAll(".tmr-dd .stp")];stp[0].querySelectorAll("button")[1].click();for(let i=0;i<3;i++)stp[1].querySelectorAll("button")[1].click();[...document.querySelectorAll(".tmr-dd .ds button")].find(b=>b.textContent==="d6").click();});
 await M.waitForTimeout(700);
 ult=await A.evaluate(()=>{const m=window.__terramarCliente.msgs.filter(x=>x.tipo==="rolagem").pop();return m&&m.r;});
 chk("2d6+3 normal ("+JSON.stringify(ult&&ult.label)+")",ult&&/^2d6\+3$/.test(ult.label)&&ult.total>=5&&ult.total<=15);
 await M.evaluate(()=>{[...document.querySelectorAll(".tmr-dd .md button")].find(b=>/^Desvantagem/.test(b.textContent)).click();[...document.querySelectorAll(".tmr-dd .ds button")].find(b=>b.textContent==="d100").click();});await M.waitForTimeout(600);
 ult=await A.evaluate(()=>{const m=window.__terramarCliente.msgs.filter(x=>x.tipo==="rolagem").pop();return m&&m.r;});
 chk("d100 com desvantagem ("+JSON.stringify(ult&&ult.label)+")",ult&&/desvantagem/.test(ult.label));
 await M.keyboard.press("Escape");chk("Esc fecha os dados",(await M.locator(".tmr-dd").count())===0);

 // ---- Meu combate
 await M.evaluate(()=>window.__terramarInst.setState({pv:20,pvMax:30,pa:5,paMax:10,parryMax:2,parryUsed:0,bonusTipo:true,dano:{cortante:{base:3,dado:"1d6"},perfurante:{base:0,dado:"1d6"},impacto:{base:0,dado:"1d6"},magico:{base:0,dado:"1d6"}}}));
 await M.evaluate(()=>{[...document.querySelectorAll(".tmo-tab")].find(b=>/Meu combate/.test(b.textContent)).click();});await M.waitForSelector("#tmo-rp");await M.waitForTimeout(600);
 await M.evaluate(()=>{const b=[...document.querySelectorAll("#tmo-rp .st")[0].querySelectorAll("button")].find(x=>x.textContent==="−5");b.click();});
 chk("−5 de PV",(await M.evaluate(()=>window.__terramarInst.state.pv))===15);
 await M.evaluate(()=>{const b=[...document.querySelectorAll("#tmo-rp .st")[0].querySelectorAll("button")].find(x=>x.textContent==="+10");b.click();});
 chk("cura não passa do máximo",(await M.evaluate(()=>window.__terramarInst.state.pv))===25);
 await M.evaluate(()=>{const b=[...document.querySelectorAll("#tmo-rp .st")[1].querySelectorAll("button")].find(x=>x.textContent==="−1");b.click();});
 chk("−1 de PA",(await M.evaluate(()=>window.__terramarInst.state.pa))===4);
 await M.evaluate(()=>{document.querySelector("#tmo-rp .cu input").value="3";[...document.querySelectorAll("#tmo-rp .cu button")].find(b=>b.textContent==="− PV").click();});
 chk("valor personalizado",(await M.evaluate(()=>window.__terramarInst.state.pv))===22);
 await M.evaluate(()=>{document.querySelector("#tmo-rp .at button").click();});await M.waitForTimeout(600);
 ult=await A.evaluate(()=>{const m=window.__terramarCliente.msgs.filter(x=>x.tipo==="rolagem").pop();return m&&m.r;});
 chk("ataque cortante vai ao chat ("+(ult&&ult.label)+")",ult&&ult.label==="Cortante");
 await M.evaluate(()=>{[...document.querySelectorAll("#tmo-rp button")].find(b=>/^Rolar desvio/.test(b.textContent)).click();});await M.waitForTimeout(600);
 ult=await A.evaluate(()=>{const m=window.__terramarCliente.msgs.filter(x=>x.tipo==="rolagem").pop();return m&&m.r;});
 chk("desvio vai ao chat ("+(ult&&ult.label)+")",ult&&/desvio/i.test(ult.label));
 await M.evaluate(()=>{[...document.querySelectorAll("#tmo-rp button")].find(b=>b.textContent==="Usar parry").click();});
 chk("usar parry",(await M.evaluate(()=>window.__terramarInst.state.parryUsed))===1);
 await M.evaluate(()=>{document.querySelector("#tmo-rp .sw").click();});
 chk("alterna bônus de tipo",(await M.evaluate(()=>window.__terramarInst.state.bonusTipo))===false);
 await M.evaluate(()=>{[...document.querySelectorAll("#tmo-rp button")].find(b=>/^Fim de combate/.test(b.textContent)).click();});
 chk("fim de combate restaura PA e parry",await M.evaluate(()=>window.__terramarInst.state.pa===10&&window.__terramarInst.state.parryUsed===0));

 // ---- Músicas
 const cm=(k,o)=>M.evaluate(([k,o])=>window.__terramarCliente.musica(Object.assign({k},o||{})),[k,o]);
 await M.evaluate(()=>{[...document.querySelectorAll(".tmo-tab")].find(b=>/Músicas/.test(b.textContent)).click();});await M.waitForSelector("#tmo-mu");
 await M.fill("#tmo-mu .add input","isto não é link");await M.click("#tmo-mu .add .tmo-bt.p");await M.waitForTimeout(600);
 chk("link inválido mostra erro",/Link não reconhecido/.test(await M.evaluate(()=>document.querySelector("#tmo-mu .er").textContent)));
 await M.fill("#tmo-mu .add input","https://youtu.be/dQw4w9WgXcQ");await M.click("#tmo-mu .add .tmo-bt:not(.p)");await M.waitForTimeout(500);
 await M.fill("#tmo-mu .add input","https://open.spotify.com/intl-pt/track/4uLU6hMCjMI75M1A2tKUQC?si=abc");await M.click("#tmo-mu .add .tmo-bt:not(.p)");await M.waitForTimeout(500);
 await M.fill("#tmo-mu .add input",urlAudio);await M.press("#tmo-mu .add input","Enter");await M.waitForTimeout(900);
 let st=await A.evaluate(()=>{const s=window.__terramarMusica._t.estado();return {n:s.M.lista.length,t:s.M.lista.map(x=>x.tipo),atual:s.M.atual,tocando:s.M.tocando,tit:s.M.lista[2]&&s.M.lista[2].titulo};});
 chk("3 músicas na lista de todos ("+JSON.stringify(st)+")",st.n===3&&st.t.join()==="yt,sp,audio"&&st.atual===2&&st.tocando&&/som de teste/.test(st.tit));
 // o player do jogador toca e avança
 await A.waitForTimeout(2500);
 let pa=await A.evaluate(()=>{const s=window.__terramarMusica._t.estado();return {tocando:s.P.tocando,pos:s.P.pos,dur:s.P.dur,erro:s.P.erro};});
 chk("jogador está ouvindo ("+JSON.stringify(pa)+")",pa.tocando&&pa.pos>1000&&pa.dur>20000&&!pa.erro);
 // pausa do mestre pausa todos
 await cm("pausa");await A.waitForTimeout(1500);
 pa=await A.evaluate(()=>window.__terramarMusica._t.estado().P);const pos1=pa.pos;await A.waitForTimeout(1200);
 const pa2=await A.evaluate(()=>window.__terramarMusica._t.estado().P);
 chk("pausa chega ao jogador ("+pa.tocando+" pos "+Math.round(pos1)+"→"+Math.round(pa2.pos)+")",!pa2.tocando&&Math.abs(pa2.pos-pos1)<300);
 await cm("seek",{ms:15000});await A.waitForTimeout(900);
 pa=await A.evaluate(()=>window.__terramarMusica._t.estado().P);chk("seek chega ao jogador (pos "+Math.round(pa.pos)+")",pa.pos>14000&&pa.pos<17000);
 await cm("retomar");await A.waitForTimeout(1800);
 pa=await A.evaluate(()=>window.__terramarMusica._t.estado().P);chk("retomar continua do ponto ("+Math.round(pa.pos)+")",pa.tocando&&pa.pos>16000);
 // jogador não controla
 await A.evaluate(()=>{const C=window.__terramarCliente;C.papel="mestre";C.musica({k:"pausa"});C.papel="jogador";});await A.waitForTimeout(600);
 chk("jogador não consegue pausar",(await M.evaluate(()=>window.__terramarMusica._t.estado().M.tocando))===true);
 // loop de lista: fim da faixa 3 volta à 1
 await cm("loop",{v:"lista"});await cm("fim",{id:await M.evaluate(()=>window.__terramarMusica._t.estado().M.lista[2].id)});await M.waitForTimeout(600);
 chk("repetir lista volta à primeira",(await A.evaluate(()=>window.__terramarMusica._t.estado().M.atual))===0);
 await cm("loop",{v:"faixa"});await cm("fim",{id:await M.evaluate(()=>window.__terramarMusica._t.estado().M.lista[0].id)});await M.waitForTimeout(500);
 chk("repetir faixa mantém a mesma",(await A.evaluate(()=>window.__terramarMusica._t.estado().M.atual))===0);
 await cm("loop",{v:"nenhum"});await cm("tocar",{id:await M.evaluate(()=>window.__terramarMusica._t.estado().M.lista[2].id)});await cm("fim",{id:await M.evaluate(()=>window.__terramarMusica._t.estado().M.lista[2].id)});await M.waitForTimeout(500);
 chk("sem repetição, a última faixa para",await A.evaluate(()=>{const m=window.__terramarMusica._t.estado().M;return !m.tocando;}));
 // visualização para o jogador
 await cm("tocar",{id:await M.evaluate(()=>window.__terramarMusica._t.estado().M.lista[2].id)});await A.waitForTimeout(500);
 await A.evaluate(()=>{if(!document.querySelector("#tmo-p.on"))document.getElementById("tmo-b").click();[...document.querySelectorAll(".tmo-tab")].find(b=>/Músicas/.test(b.textContent)).click();});await A.waitForSelector("#tmo-mu");
 const vis=await A.evaluate(()=>({nome:document.querySelector("#tmo-mu .np b").textContent,sub:document.querySelector("#tmo-mu .np .sub").textContent,botoes:document.querySelectorAll("#tmo-mu .add").length}));
 chk("jogador vê o nome e não vê os controles ("+JSON.stringify(vis)+")",/som de teste/.test(vis.nome)&&/tocando/.test(vis.sub)&&vis.botoes===0);
 // música guardada com a mesa
 await cm("rem",{id:await M.evaluate(()=>window.__terramarMusica._t.estado().M.lista[0].id)});await M.waitForTimeout(400);
 chk("remover tira da lista de todos",(await A.evaluate(()=>window.__terramarMusica._t.estado().M.lista.length))===2);
 // mestre sai: música para para o jogador que se desconectar
 await A.evaluate(()=>window.__terramarCliente.desligar());await A.waitForTimeout(400);
 chk("desconectar para a música",(await A.evaluate(()=>window.__terramarMusica._t.estado().curId))===null);

 chk("sem erros de página",erros.length===0);if(erros.length)console.log(erros.slice(0,5).join("\n"));
 console.log(ok?"V4.6 OK":"V4.6 COM FALHAS");await br.close();await mesa.parar();srvAudio.close();process.exit(ok?0:1);
})();
