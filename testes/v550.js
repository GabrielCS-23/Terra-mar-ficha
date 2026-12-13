// v5.5: mesa online no redesign — tons por aparência, céu e brasão no Painel do Mestre, cabeçalhos com fio, janelas de vidro
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"v55-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 const ctx=await br.newContext({viewport:{width:1440,height:900}});
 await ctx.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 const p=await ctx.newPage();p.on("pageerror",x=>erros.push(x.message));
 await p.goto("file://"+path.join(__dirname,"../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
 await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false,nome:"Mestre",tema:"blood"}));await p.waitForTimeout(300);
 await p.evaluate(([u,c,s])=>window.__terramarCliente.conectar({url:u,codigo:c,senha:s,nome:"Mestre"}),[url,e.codigo,e.senha]);
 await p.waitForFunction(()=>window.__terramarCliente.estado==="online");await p.waitForTimeout(500);
 // azul de estrutura: matiz do azul-marinho, superfície escura ou texto azul-claro
 const azulDe=()=>p.evaluate(()=>{
  function hsl(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let h=0,s=0;if(d){s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;}return [h,s,l];}
  const azul=v=>{const re=/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g;let m;while((m=re.exec(v||""))){if(m[4]!==undefined&&+m[4]<.05)continue;const c=hsl(+m[1],+m[2],+m[3]);if(c[0]>=195&&c[0]<=235&&c[1]>=.12&&(c[2]<.5||(c[1]<.75&&c[2]>=.6)))return true;}return false;};
  const ruins=[];
  for(const el of document.querySelectorAll("#tmo-p, #tmo-p *")){const b=el.getBoundingClientRect();if(b.width<2||b.height<2)continue;
   if(/(^|\s)(bar|tmo-bar)(\s|$)/.test((el.parentElement||{}).className||"")||/\bchip\b/.test(el.className)||/\b(pc|g)\b/.test(el.className))continue; // cores de jogo: PA, tipo de dano, moedas
   const cs=getComputedStyle(el);if(azul(cs.backgroundColor+" "+cs.backgroundImage)||((cs.borderLeftWidth!=="0px")&&azul(cs.borderLeftColor)))ruins.push((el.id||el.className||el.tagName).toString().slice(0,30));}
  return ruins;});
 const secs=["jogadores","combate","bestiario","recompensas","diario","musica","clima","mostrar","deuses","classes","conexao","chat"];
 const ruins={};
 for(const s of secs){await p.evaluate(a=>window.__terramarPainel.abrir(a),s);await p.waitForTimeout(800);const r=await azulDe();if(r.length)ruins[s]=r.slice(0,4);}
 chk("Blood: nenhuma peça de estrutura azul-marinho nas 12 seções "+JSON.stringify(ruins),!Object.keys(ruins).length);
 // a seção de Sons & Clima carrega o CSS só quando abre: a recoloração também cobre o que chega depois
 const tons=await p.evaluate(()=>document.getElementById("gb-mesa-tons").textContent);
 chk("recoloração cobre CSS carregado depois (Sons & Clima) e as duas aparências",/blood"\]\) \.tmo-cl2 \.ef\{/.test(tons)&&/oblivion"\]\) \.tmo-cl2 \.ef\{/.test(tons));
 chk("folha recolorida entra antes do gb-css (o skin continua por cima)",await p.evaluate(()=>{const a=[...document.querySelectorAll("style")];return a.indexOf(document.getElementById("gb-mesa-tons"))<a.indexOf(document.getElementById("gb-css"));}));
 // céu e brasão
 const ceu=await p.evaluate(()=>{const P=document.getElementById("tmo-p"),a=getComputedStyle(P,"::after");return {bg:getComputedStyle(P).backgroundImage.slice(0,80),bra:a.backgroundImage.slice(0,30),op:a.opacity};});
 chk("Painel do Mestre com o céu da aparência e o brasão ao fundo "+JSON.stringify(ceu),/radial-gradient\(.*rgba\(200, 40, 60/.test(ceu.bg)&&/svg/.test(ceu.bra)&&+ceu.op>0);
 // combate: cabeçalho não encolhe (overflow:hidden + flex)
 await p.evaluate(()=>window.__terramarPainel.abrir("combate"));await p.waitForTimeout(500);
 const cbh=await p.evaluate(()=>{const h=document.querySelector(".cbh");return {alt:Math.round(h.getBoundingClientRect().height),fio:getComputedStyle(h,"::before").backgroundImage.slice(0,20)};});
 chk("cabeçalho do Combate inteiro e com o fio de luz "+JSON.stringify(cbh),cbh.alt>=60&&/linear-gradient/.test(cbh.fio));
 // troca de seção: entrada só nos blocos presentes na troca; o que a seção redesenhar depois aparece pronto
 const entra=await p.evaluate(async()=>{document.documentElement.classList.remove("gb-leve");window.__terramarPainel.abrir("bestiario");await new Promise(r=>setTimeout(r,60));
  const c=document.querySelectorAll("#tmo-body .gb-sobe").length, v=document.querySelectorAll("#tmo-body .gb-varre").length;await new Promise(r=>setTimeout(r,1800));
  return [c,v,document.querySelectorAll("#tmo-body .gb-sobe,#tmo-body .gb-varre").length];});
 chk("troca de seção anima os blocos e a luz do cabeçalho, depois limpa "+JSON.stringify(entra),entra[0]>0&&entra[1]>0&&entra[2]===0);
 // seções que se redesenham sozinhas: uma entrada por troca, nunca invisíveis, e tudo pronto quando a entrada acaba
 const legivel=[];const e0=await p.evaluate(()=>window.__terramarGB.entradas||0);
 for(const s of ["musica","clima","mostrar","clima"]){await p.evaluate(a=>window.__terramarPainel.abrir(a),s);await p.waitForTimeout(120);
  const cedo=await p.evaluate(()=>Math.min(...[...document.querySelectorAll("#tmo-body .gb-sobe")].map(k=>+getComputedStyle(k).opacity),1));
  await p.waitForFunction(()=>!document.querySelector("#tmo-body .gb-sobe"),null,{timeout:4000}).catch(()=>{});
  legivel.push([+cedo.toFixed(2),await p.evaluate(()=>Math.min(...[...document.querySelectorAll("#tmo-body>*,#tmo-body>*>*")].map(k=>+getComputedStyle(k).opacity)))]);}
 const e1=await p.evaluate(()=>window.__terramarGB.entradas||0);
 chk("Músicas e Sons & Clima: uma entrada por troca, nunca invisíveis "+JSON.stringify({legivel,entradas:e1-e0}),e1-e0===4&&legivel.every(x=>x[0]>=.29&&x[1]>.95));
 chk("abas do painel com o texto da aparência",await p.evaluate(()=>getComputedStyle(document.querySelector("#tmo-tabs .tmo-tab")).color==="rgb(246, 235, 224)"));
 await p.evaluate(()=>window.__terramarPainel.fechar());await p.waitForTimeout(400);
 // painel pequeno: vidro sobre fundo sólido
 await p.evaluate(()=>document.getElementById("tmo-b").click());await p.waitForTimeout(600);
 const peq=await p.evaluate(()=>{const P=document.getElementById("tmo-p");return {cls:P.className,gr:(getComputedStyle(P).backgroundImage.match(/gradient/g)||[]).length,fio:getComputedStyle(P,"::before").backgroundImage.slice(0,20)};});
 chk("painel pequeno: vidro por cima do fundo sólido, com fio "+JSON.stringify(peq),!/grande/.test(peq.cls)&&peq.gr>=2&&/linear-gradient/.test(peq.fio));
 await p.evaluate(()=>document.getElementById("tmo-b").click());await p.waitForTimeout(300);
 // Terra-Mar continua azul (é a cor dela)
 await p.evaluate(()=>window.__terramarInst.setState({tema:"terramar"}));await p.waitForTimeout(500);
 await p.evaluate(()=>window.__terramarPainel.abrir("clima"));await p.waitForTimeout(700);
 const ef=await p.evaluate(()=>getComputedStyle(document.querySelector(".tmo-cl2 .ef")).backgroundImage);
 chk("Terra-Mar mantém o azul da mesa ("+ef.slice(0,50)+")",/rgba\(27, 68, 104/.test(ef));
 await p.evaluate(()=>window.__terramarInst.setState({tema:"oblivion"}));await p.waitForTimeout(500);
 const efo=await p.evaluate(()=>getComputedStyle(document.querySelector(".tmo-cl2 .ef")).backgroundImage);
 chk("Oblivion gira para o violeta ("+efo.slice(0,50)+")",!/rgba\(27, 68, 104/.test(efo));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V5.5 OK":"V5.5 FALHOU");await br.close();await mesa.parar?.();process.exit(ok?0:1);
})();
