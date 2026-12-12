// v5.2: as quatro aparências com a mesma estrutura; Oblivion à noite sem inverter; opção de animações
const {chromium}=require("playwright");const path=require("path");
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
(async()=>{
 const br=await chromium.launch();const p=await br.newPage({viewport:{width:1600,height:900}});const erros=[];p.on("pageerror",x=>erros.push(x.message));
 await p.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 await p.goto("file://"+path.join(__dirname,"../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);
 await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false,nome:"Ana"}));await p.waitForTimeout(1000);
 const ver=()=>p.evaluate(()=>{const c=s=>getComputedStyle(document.querySelector(s));return {tema:document.documentElement.dataset.tm,palco:c(".gb-palco").filter,cristal:getComputedStyle(document.querySelector(".gb-nav:not([data-on=\"1\"])"),"::before").backgroundImage,feixe:c(".gb-feixe").backgroundImage,painel:c(".gb-painel").backgroundImage,placa:c(".gb-placa").backgroundImage,brasao:getComputedStyle(document.querySelector(".gb-painel"),"::after").backgroundImage.slice(0,40),titulo:c(".gb-titulo").color};});
 const res={};
 for(const t of ["terramar","blood","oblivion"]){await p.evaluate(t=>window.__terramarInst.setState({tema:t,night:false}),t);await p.waitForTimeout(900);res[t]=await ver();}
 chk("o tema chega ao html (paleta da aparência)",res.blood.tema==="blood"&&res.oblivion.tema==="oblivion");
 chk("cristal: azul no Terra-Mar, rubi no Blood, ametista no Oblivion",/169, 220, 245/.test(res.terramar.cristal)&&/240, 122, 140/.test(res.blood.cristal)&&/196, 171, 255/.test(res.oblivion.cristal));
 chk("feixe com a cor de cada aparência",/54, 165, 228/.test(res.terramar.feixe)&&/214, 46, 70/.test(res.blood.feixe)&&/132, 94, 240/.test(res.oblivion.feixe));
 chk("vidro claro no Terra-Mar e escuro no Blood/Oblivion",/255, 255, 255, 0.8/.test(res.terramar.painel)&&/34, 12, 16/.test(res.blood.painel)&&/30, 24, 66/.test(res.oblivion.painel));
 chk("placas e títulos acompanham",/46, 12, 18/.test(res.blood.placa)&&/42, 35, 88/.test(res.oblivion.placa)&&res.blood.titulo==="rgb(246, 231, 195)");
 chk("brasão no fundo do painel em todas",["terramar","blood","oblivion"].every(t=>/svg/.test(res[t].brasao)));
 // noite: Terra-Mar inverte o palco; Blood e Oblivion não (antes o Oblivion virava claro)
 for(const t of ["terramar","blood","oblivion"]){await p.evaluate(t=>window.__terramarInst.setState({tema:t,night:true}),t);await p.waitForTimeout(1600);res[t+"N"]=await ver();}
 chk("noite: só o Terra-Mar inverte; Oblivion e Blood ficam escuros "+JSON.stringify([res.terramarN.palco,res.oblivionN.palco]),/invert\(1\)/.test(res.terramarN.palco)&&!/invert\(1\)/.test(res.bloodN.palco)&&!/invert\(1\)/.test(res.oblivionN.palco));
 await p.evaluate(()=>window.__terramarInst.setState({tema:"terramar",night:false,tab:"sistema"}));await p.waitForTimeout(900);
 // opção de animações
 const op=await p.evaluate(()=>!!document.querySelector('[aria-label="Animações da ficha"]')&&document.querySelectorAll('[aria-label="Animações da ficha"] button').length===3);
 chk("Opções tem 'Animações da ficha' com 3 escolhas",op);
 await p.evaluate(()=>[...document.querySelectorAll('[aria-label="Animações da ficha"] button')].find(b=>/Leves/.test(b.textContent)).click());await p.waitForTimeout(300);
 chk("Leves liga o modo leve e fica guardado",await p.evaluate(()=>document.documentElement.classList.contains("gb-leve")&&localStorage.getItem("tmo:anim")==="leves"));
 await p.evaluate(()=>[...document.querySelectorAll('[aria-label="Animações da ficha"] button')].find(b=>/Completas/.test(b.textContent)).click());await p.waitForTimeout(300);
 chk("Completas desliga o modo leve",await p.evaluate(()=>!document.documentElement.classList.contains("gb-leve")&&localStorage.getItem("tmo:anim")==="completas"&&document.querySelector('[aria-label="Animações da ficha"] [aria-checked="true"]').textContent.trim()==="Completas"));
 await p.evaluate(()=>[...document.querySelectorAll('[aria-label="Animações da ficha"] button')].find(b=>/Automático/.test(b.textContent)).click());await p.waitForTimeout(300);
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V5.2 OK":"V5.2 FALHOU");await br.close();process.exit(ok?0:1);
})();
