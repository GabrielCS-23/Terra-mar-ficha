// v5.6: acabamento — prévias de aparência, anel de recarga, animações (dados, números, medalha) e as correções da verificação
const {chromium}=require("playwright");const path=require("path");
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
(async()=>{
 const br=await chromium.launch();const erros=[];
 const p=await br.newPage({viewport:{width:1600,height:900}});p.on("pageerror",x=>erros.push(x.message));
 await p.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 await p.goto("file://"+path.join(__dirname,"../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);await p.waitForTimeout(1500);
 const I=(f,a)=>p.evaluate(f,a);
 await I(()=>{document.documentElement.classList.remove("gb-leve");window.__terramarInst.setState({titulo:false,portal:false,tab:"sistema",tema:"terramar",night:false});});await p.waitForTimeout(900);
 // ---- prévias de aparência ----
 const on=()=>I(()=>[...document.querySelectorAll(".gb-ap")].map(b=>b.dataset.ap+"="+b.dataset.on+"/"+b.getAttribute("aria-checked")).join(" "));
 chk("quatro cartões de prévia, Terra-Mar de dia em uso ("+await on()+")",(await on())==="dia=1/true noite=0/false blood=0/false oblivion=0/false");
 chk("miniatura com céu, menu, vidro e placa",await I(()=>{const m=document.querySelector('.gb-ap[data-ap="blood"] .gb-ap-mini');return !!m&&m.getBoundingClientRect().height>40&&/gradient/.test(getComputedStyle(m.querySelector(".gb-ap-ceu")).backgroundImage);}));
 await I(()=>document.querySelector('.gb-ap[data-ap="blood"]').click());await p.waitForTimeout(1400);
 chk("cartão Blood troca a aparência",await I(()=>window.__terramarInst.state.tema)==="blood");
 await I(()=>document.querySelector('.gb-ap[data-ap="noite"]').click());await p.waitForTimeout(1600);
 const st=await I(()=>({t:window.__terramarInst.state.tema,n:window.__terramarInst.state.night}));
 chk("cartão Terra-Mar estrelado volta ao Terra-Mar com o céu noturno "+JSON.stringify(st),st.t==="terramar"&&st.n===true);
 chk("à noite a miniatura desfaz a inversão (cores reais)",await I(()=>/invert\(1\)/.test(getComputedStyle(document.querySelector(".gb-ap-mini")).filter)));
 await I(()=>document.querySelector('.gb-ap[data-ap="dia"]').click());await p.waitForTimeout(600);
 chk("cartão de dia desliga a noite sem trocar de aparência",await I(()=>window.__terramarInst.state.night===false&&window.__terramarInst.state.tema==="terramar"));
 chk("estado das aparências sem ponto duplicado",await I(()=>!/\.\.\s*$|Desligada\.\.|agora\.\./.test(document.querySelector(".gb-corpo").innerText)));
 chk("interruptores de aparência com nome e estado",await I(()=>{const b=document.querySelector('button[aria-label="Céu noturno"]');return !!b&&b.getAttribute("role")==="switch"&&b.getAttribute("aria-checked")==="false";}));
 // ---- anel de recarga ----
 await I(()=>window.__terramarInst.setState({tab:"habilidades",habs:[{nome:"Golpe",turno:"3 TURNOS",cd:2,lv:1,alvo:"si",desc:"",passiva:false,danoTipo:"—"},{nome:"Fúria",turno:"1 SEMANA",cd:1,cdd:3,lv:1,alvo:"si",desc:"",passiva:false,danoTipo:"—"},{nome:"Corte",turno:"1 TURNO",cd:0,lv:1,alvo:"si",desc:"",passiva:false,danoTipo:"—"}]}));await p.waitForTimeout(900);
 const an=await I(()=>[...document.querySelectorAll(".gb-anel")].map(a=>({rot:a.getAttribute("aria-label"),bg:a.style.background||a.getAttribute("style")})));
 chk("anel só nas habilidades em recarga ("+an.length+")",an.length===2);
 chk("anel: 1 de 3 turnos já passou ("+an[0].rot+")",/faltam 2 turnos \(33% recarregada\)/.test(an[0].rot)&&/120deg/.test(an[0].bg));
 chk("anel semanal conta em dias ("+an[1].rot+")",/faltam 4 dias/.test(an[1].rot));
 // ---- rolagem: crítico, falha e total contando ----
 await I(()=>window.__terramarInst.setState({tab:"combate"}));await p.waitForTimeout(500);
 await I(()=>window.__terramarInst.showRoll({label:"Teste",total:20,detail:"d20 20",veredito:"Sucesso extremo",cor:"#1f7a33",faces:20,nat:20}));
 await p.waitForFunction(()=>{const n=document.querySelector(".gb-rolnum");return n&&n.getAttribute("data-gb-contou")==="20";},null,{timeout:3000}).catch(()=>{});
 const cr=await I(()=>({res:document.querySelector(".gb-rolagem").dataset.res,raios:getComputedStyle(document.querySelector(".gb-roldiam"),"::before").opacity,conta:document.querySelector(".gb-rolnum").getAttribute("data-gb-contou")==="20"}));
 chk("crítico solta os raios e o total conta "+JSON.stringify(cr),cr.res==="crit"&&+cr.raios>0&&cr.conta);
 await p.waitForTimeout(1400);
 chk("ao fim da contagem fica o número verdadeiro",await I(()=>!document.querySelector(".gb-conta")&&!document.querySelector(".gb-rolnum").classList.contains("gb-contando")&&document.querySelector(".gb-rolnum").textContent.trim()==="20"));
 await I(()=>window.__terramarInst.showRoll({label:"Teste",total:1,detail:"d20 1",veredito:"Falha extrema",cor:"#8a2334",faces:20,nat:1}));await p.waitForTimeout(300);
 chk("falha extrema marcada (tremor)",await I(()=>document.querySelector(".gb-rolagem").dataset.res==="falha"));
 await I(()=>window.__terramarInst.setState({roll:null}));await p.waitForTimeout(300);
 // ---- números do topo: dano e cura ----
 await I(()=>window.__terramarInst.setState(s=>({pv:s.pv-4})));await p.waitForTimeout(150);
 const perda=await I(()=>[...document.querySelectorAll(".gb-placa b")].some(b=>b.classList.contains("gb-perda")));
 await p.waitForTimeout(1000);await I(()=>window.__terramarInst.setState(s=>({pv:s.pv+4})));await p.waitForTimeout(150);
 const ganho=await I(()=>[...document.querySelectorAll(".gb-placa b")].some(b=>b.classList.contains("gb-ganho")));
 chk("PV que cai pisca vermelho, PV que sobe pisca verde (perda "+perda+", ganho "+ganho+")",perda&&ganho);
 // ---- medalha de nível ----
 await I(()=>window.__terramarInst.setState({tab:"identidade"}));await p.waitForTimeout(600);
 await I(()=>{const b=document.querySelector(".gb-nvl");b.textContent=String(parseInt(b.textContent)+1);});await p.waitForTimeout(400);
 chk("subir de nível mostra a medalha",await I(()=>!!document.querySelector(".gb-medalha")&&getComputedStyle(document.querySelector(".gb-medalha")).pointerEvents==="none"));
 await p.waitForTimeout(3100);chk("a medalha some sozinha",await I(()=>!document.querySelector(".gb-medalha")));
 // ---- correções da verificação ----
 await I(()=>window.__terramarInst.setState({tema:"terramar",night:true,portal:true}));await p.waitForTimeout(2400);
 chk("janelas escuras à noite em azul-marinho (não sépia)",await I(()=>{const h=document.querySelector(".gb-etit");let e=h;while(e&&!/gradient/.test(getComputedStyle(e).backgroundImage))e=e.parentElement;return !!e&&/213, 232, 255/.test(getComputedStyle(e).backgroundImage);}));
 await I(()=>window.__terramarInst.setState({portal:false,night:false,tema:"blood",tab:"mesa"}));await p.waitForTimeout(1300);
 chk("mapa tático vazio em Blood sem o xadrez cinza-claro",await I(()=>{const c=document.querySelector('button[aria-label^="Mover para a coluna"]');return !!c&&!/214, 232, 244|255, 255, 255, 0.34/.test(getComputedStyle(c).backgroundColor);}));
 await I(()=>window.__terramarInst.setState({tab:"anotacoes",notas:[{titulo:"Pista",corpo:"x",cat:"Segredo",fixa:false,quando:"x",img:null,imgZoom:100}]}));await p.waitForTimeout(900);
 chk("categoria das anotações legível em Blood",await I(()=>[...document.querySelectorAll(".gb-palco span")].some(s=>s.textContent.trim()==="Segredo"&&getComputedStyle(s).color==="rgb(255, 113, 134)")));
 chk("botão Foto não acende como se estivesse escolhido",await I(()=>{const b=document.querySelector('button[aria-label="Adicionar foto à anotação"]');return !!b&&!/gradient\(90deg/.test(getComputedStyle(b).backgroundImage.slice(0,30))||!/feixe/.test(b.className);}));
 chk("contador do chip escolhido em pastilha escura",await I(()=>{const b=document.querySelector('span[style*="min-width: 18px"]');return !!b&&getComputedStyle(b).backgroundColor==="rgba(6, 20, 40, 0.55)";}));
 await I(()=>window.__terramarGuia&&window.__terramarGuia("jogador"));await p.waitForTimeout(400);
 chk("guia rápido fala de aparência e do menu do título",await I(()=>/Aparência/.test(document.getElementById("tmx-gd").innerText)&&/Tela de título/.test(document.getElementById("tmx-gd").innerText)));
 await I(()=>window.__terramarInst.setState({tab:"habilidades",habs:[{nome:"Velha",turno:"1 TURNO",cd:0,lv:1}],itens:[{nome:"Antigo"}]}));await p.waitForTimeout(700);
 const u1=await I(()=>[...document.querySelectorAll("input,textarea")].filter(e=>/undefined|null/.test(e.value)).length);
 await I(()=>window.__terramarInst.setState({tab:"inventario"}));await p.waitForTimeout(700);
 const u2=await I(()=>[...document.querySelectorAll("input,textarea")].filter(e=>/undefined|null/.test(e.value)).length);
 chk("ficha antiga com campos faltando não mostra \"undefined\" ("+u1+"/"+u2+")",u1===0&&u2===0);
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V5.6 OK":"V5.6 FALHOU");await br.close();process.exit(ok?0:1);
})();
