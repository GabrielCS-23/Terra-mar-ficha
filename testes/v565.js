// v5.6.5: nível e poder dos cartões da Estante de Heróis acompanham a ficha;
// menus abertos nas linhas de habilidade (Recarga, Recupera...) ficam por cima da linha seguinte.
const {chromium}=require("playwright");const path=require("path");
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
(async()=>{
 const br=await chromium.launch();const erros=[];
 const ctx=await br.newContext({viewport:{width:1600,height:900}});
 await ctx.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 const p=await ctx.newPage();p.on("pageerror",x=>erros.push(x.message));
 const abre=async()=>{await p.goto("file://"+path.join(__dirname,"../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);await p.waitForTimeout(600);};
 const ev=(f,a)=>p.evaluate(f,a);
 await abre();await ev(()=>window.__terramarInst.setState({titulo:false}));await p.waitForTimeout(200);
 // dois heróis; o primeiro fica forte
 await ev(()=>window.__terramarInst.renderVals().novaFicha());await p.waitForTimeout(300);
 await ev(()=>window.__terramarInst.setState({nome:"Aelin",attrs:{"Força":40,"Destreza":35,"Inteligência":30,"Carisma":30,"Percepção":30}}));await p.waitForTimeout(300);
 const vivo=await ev(()=>{const v=window.__terramarInst.renderVals();return {nivel:v.nivel,poder:v.poder};});
 await ev(()=>window.__terramarInst.renderVals().novaFicha());await p.waitForTimeout(300);
 await ev(()=>window.__terramarInst.setState({nome:"Bruno"}));await p.waitForTimeout(300);
 await ev(()=>window.__terramarInst.renderVals().abrirPortal());await p.waitForTimeout(900);
 const cartao=nome=>ev(n=>{const h=window.__terramarInst.state.heroes.find(h=>h.nome===n);return h?{nivel:h.nivel,poder:h.poder}:null;},nome);
 const a=await cartao("Aelin");
 chk("estante: herói guardado mostra o nível da ficha ("+JSON.stringify(a)+" vs ficha "+JSON.stringify(vivo)+")",a&&vivo.nivel>1&&a.nivel===vivo.nivel&&a.poder.toLocaleString("pt-BR")===vivo.poder);
 const txt=await ev(()=>document.querySelector(".gb-palco").innerText);
 chk("o cartão mostra esse nível na tela",new RegExp("Aelin[\\s\\S]{0,200}N[ií]vel\\s*"+vivo.nivel,"i").test(txt));
 // herói aberto: sobe junto, sem precisar trocar de herói
 await ev(()=>{const I=window.__terramarInst;const i=I.state.heroes.findIndex(h=>h.nome==="Bruno");I.renderVals().heroCards[i].entrar();});
 await p.waitForFunction(()=>!window.__terramarInst.state.portal&&window.__terramarInst.state.nome==="Bruno",null,{timeout:4000});
 await ev(()=>window.__terramarInst.setState({attrs:{"Força":60,"Destreza":60,"Inteligência":60,"Carisma":60,"Percepção":60}}));await p.waitForTimeout(400);
 const vb=await ev(()=>window.__terramarInst.renderVals().nivel);const b=await cartao("Bruno");
 chk("estante: herói aberto acompanha na hora (Bruno "+JSON.stringify(b)+", ficha nível "+vb+")",b&&vb>1&&b.nivel===vb);
 // reabrir o app: continua certo
 await p.waitForTimeout(1300);await abre();await ev(()=>window.__terramarInst.setState({titulo:false,portal:true}));await p.waitForTimeout(800);
 const a2=await cartao("Aelin"),b2=await cartao("Bruno");
 chk("depois de reabrir o app ("+JSON.stringify([a2,b2])+")",a2.nivel===vivo.nivel&&b2.nivel===vb);
 // modo editar: herói com ficha não tem campo de nível solto (ele vem do poder)
 await ev(()=>window.__terramarInst.setState({editHeroes:true}));await p.waitForTimeout(500);
 chk("editar estante: sem campo de nível para herói com ficha",await ev(()=>document.querySelectorAll('input[aria-label="Nível do herói"]').length===0));
 await ev(()=>{const I=window.__terramarInst;I.renderVals().addHero();});await p.waitForTimeout(400);
 chk("herói só de estante (sem ficha) ainda tem o campo de nível",await ev(()=>document.querySelectorAll('input[aria-label="Nível do herói"]').length===1));
 await ev(()=>window.__terramarInst.setState({editHeroes:false,portal:false,tab:"habilidades"}));await p.waitForTimeout(700);
 // menus das habilidades por cima da linha de baixo, em todas as aparências
 for(let k=0;k<2;k++){await ev(()=>{const b=[...document.querySelectorAll(".gb-palco button")].find(b=>/Nova habilidade/i.test(b.textContent));b&&b.click();});await p.waitForTimeout(400);}
 for(const [tm,nt] of [["terramar",false],["terramar",true],["blood",false],["oblivion",false]]){
   await ev(([a,b])=>window.__terramarInst.setState({tema:a,night:b}),[tm,nt]);await p.waitForTimeout(1500);
   await p.waitForFunction(()=>!document.querySelector(".tm-pop"),null,{timeout:3000}).catch(()=>{});
   await ev(()=>{const b=[...document.querySelectorAll(".gb-corpo button")].find(b=>/^Recarga/i.test(b.textContent.trim()));b.scrollIntoView({block:"center"});b.click();});await p.waitForTimeout(700);
   // (a troca de aparência passa por uma transição de tela; mede de novo se ela ainda estiver no meio)
   const mede=()=>ev(()=>{const pop=document.querySelector(".tm-pop");if(!pop)return -1;const r=pop.getBoundingClientRect();let ruins=0;
     for(let y=r.top+6;y<r.bottom-4;y+=12)for(let x=r.left+20;x<r.right-10;x+=60){const el=document.elementFromPoint(x,y);if(el&&!pop.contains(el))ruins++;}return ruins;});
   let cobre=await mede();for(let k=0;k<4&&cobre!==0;k++){await p.waitForTimeout(500);cobre=await mede();}
   chk("menu Recarga aberto fica por cima da linha seguinte ("+tm+(nt?" noite":"")+", pontos cobertos: "+cobre+")",cobre===0);
   await p.keyboard.press("Escape");await ev(()=>document.body.click());await p.waitForTimeout(300);
 }
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V5.6.5 OK":"V5.6.5 FALHOU");await br.close();process.exit(ok?0:1);
})();
