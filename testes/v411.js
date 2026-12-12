// v4.11: estante guarda a ficha de cada herói, limite de 10, herói apagado não volta, sem retrato herdado
const {chromium}=require("playwright");
(async()=>{
 const br=await chromium.launch();const c=await br.newContext({viewport:{width:1440,height:900}});
 let sess=null;
 await c.exposeFunction("__lerS",()=>sess);await c.exposeFunction("__gravS",t=>{sess=t;return true;});
 await c.addInitScript(()=>{window.terramarDesktop={lerSessao:()=>window.__lerS(),gravarSessao:t=>window.__gravS(t),lerOnline:async()=>"{}",gravarOnline:async()=>true,assetsFaltando:async()=>[]};});
 const p=await c.newPage();const erros=[];p.on("pageerror",e=>erros.push(e.message));
 const arq="file://"+(process.argv[2]||__dirname+"/../app/ficha.html");
 const abre=async()=>{await p.goto(arq);await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);await p.waitForTimeout(900);await p.evaluate(()=>window.__terramarInst.setState({titulo:false}));await p.waitForTimeout(900);};
 let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
 const st=()=>p.evaluate(()=>{const s=window.__terramarInst.state;return {portal:s.portal,nome:s.nome,heroes:s.heroes.map(h=>h.nome),atual:s.heroiAtual,forca:s.attrs["Força"],port:!!s.portrait,ports:Object.keys(s.portraits)};});
 const estante=async()=>{await p.evaluate(()=>window.__terramarInst.setState({portal:true,editHeroes:false}));await p.waitForTimeout(900);};
 const nova=async()=>{await estante();await p.evaluate(()=>[...document.querySelectorAll("button")].find(b=>/nova\s*ficha/i.test(b.textContent)).click());await p.waitForTimeout(1000);};
 const entra=async(nome)=>{await estante();await p.evaluate(n=>{const e=[...document.querySelectorAll("div,span,h3,h4,b")].filter(x=>x.textContent.trim()===n&&x.offsetWidth>0)[0];e.click();},nome);await p.waitForTimeout(1300);};
 const forca=v=>p.evaluate(v=>window.__terramarInst.setState(st=>({attrs:{...st.attrs,"Força":v}})),v);
 const foto=await p.evaluate?null:null;
 await abre();
 await nova();await forca(11);
 const img=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=60;c.height=80;const x=c.getContext("2d");x.fillStyle="#c33";x.fillRect(0,0,60,80);return c.toDataURL("image/png");});
 await p.evaluate(f=>window.__terramarInst.setState(st=>({portrait:f,portraits:{...st.portraits,[st.nome]:f}})),img);
 await nova();await forca(22);
 await nova();await forca(33);
 let s=await st();
 chk("3 heróis criados ("+s.heroes.join(", ")+")",s.heroes.length===3&&s.nome==="Novo aventureiro 3"&&s.forca===33&&!s.port);
 await entra("Novo aventureiro");s=await st();
 chk("abrir o herói 1 traz a ficha DELE (Força 11) e o retrato ("+JSON.stringify(s)+")",s.nome==="Novo aventureiro"&&s.forca===11&&s.port&&!s.portal);
 await entra("Novo aventureiro 2");s=await st();
 chk("herói 2 com Força 22, sem retrato",s.nome==="Novo aventureiro 2"&&s.forca===22&&!s.port);
 await entra("Novo aventureiro 3");s=await st();
 chk("herói 3 com Força 33 (a edição não se perdeu)",s.forca===33);
 // renomear pela identidade atualiza o cartão
 await p.evaluate(()=>window.__terramarInst.setState({nome:"Mira"}));await p.waitForTimeout(500);s=await st();
 chk("renomear na Identidade renomeia o cartão da estante ("+s.heroes.join(",")+")",s.heroes.includes("Mira")&&!s.heroes.includes("Novo aventureiro 3"));
 await entra("Novo aventureiro");await entra("Mira");s=await st();
 chk("Mira continua com a ficha dela",s.nome==="Mira"&&s.forca===33);
 // apagar o herói aberto
 await estante();
 const apaga=async(nome)=>{await p.evaluate(()=>window.__terramarInst.setState({editHeroes:true}));await p.waitForTimeout(500);
   const i=await p.evaluate(n=>window.__terramarInst.state.heroes.findIndex(h=>h.nome===n),nome);
   for(let k=0;k<2;k++){await p.evaluate(i=>{const b=[...document.querySelectorAll("button")].filter(b=>/^(×|Confirmar\?)$/.test(b.textContent.trim()))[i];b.click();},i);await p.waitForTimeout(400);} 
   await p.evaluate(()=>window.__terramarInst.setState({editHeroes:false}));await p.waitForTimeout(300);};
 await apaga("Mira");s=await st();
 chk("apagar o herói aberto limpa a ficha aberta ("+JSON.stringify(s)+")",!s.heroes.includes("Mira")&&s.nome===""&&s.heroes.length===2);
 await p.waitForTimeout(2200);
 await abre();s=await st();
 chk("reabrir o app: herói apagado NÃO volta ("+s.heroes.join(",")+")",!s.heroes.includes("Mira")&&s.heroes.length===2);
 // apagar o herói com foto e criar outros: sem foto herdada
 await apaga("Novo aventureiro");s=await st();
 chk("retrato do herói apagado sai junto",!s.ports.includes("Novo aventureiro"));
 await nova();s=await st();
 chk("nova ficha sem retrato ("+s.nome+")",!s.port&&!s.ports.includes(s.nome));
 await estante();await p.evaluate(()=>window.__terramarInst.setState({editHeroes:true}));await p.waitForTimeout(400);
 await p.evaluate(()=>[...document.querySelectorAll("button")].find(b=>/novo\s*her/i.test(b.textContent)).click());await p.waitForTimeout(600);
 s=await st();const novoH=s.heroes[s.heroes.length-1];
 chk("'Novo herói' entra sem retrato ("+novoH+")",!s.ports.includes(novoH));
 await p.evaluate(()=>window.__terramarInst.setState({editHeroes:false}));
 // desfazer a remoção recupera a ficha guardada
 await entra("Novo aventureiro 2");await forca(44);await entra(novoH);
 await apaga("Novo aventureiro 2");await p.waitForTimeout(900);
 await p.evaluate(()=>window.__terramarInst.desfazer());await p.waitForTimeout(900);
 s=await st();chk("Ctrl+Z traz o herói de volta",s.heroes.includes("Novo aventureiro 2"));
 await entra("Novo aventureiro 2");s=await st();chk("…com a ficha dele (Força 44)",s.forca===44);
 // limite de 10
 for(let k=0;k<12;k++) await nova();
 s=await st();chk("limite de 10 heróis ("+s.heroes.length+")",s.heroes.length===10);
 chk("contador na estante",await p.evaluate(()=>/10 \/ 10 heróis/.test(document.body.textContent)));
 await p.evaluate(()=>window.__terramarInst.setState({editHeroes:true}));await p.waitForTimeout(300);
 await p.evaluate(()=>[...document.querySelectorAll("button")].find(b=>/novo\s*her/i.test(b.textContent)).click());await p.waitForTimeout(500);
 s=await st();chk("'Novo herói' também respeita o limite",s.heroes.length===10);
 await p.evaluate(()=>window.__terramarInst.setState({editHeroes:false}));
 // exportação não carrega as fichas dos outros heróis
 chk("exportar não leva as fichas guardadas",await p.evaluate(()=>!/"ficha":/.test(window.__terramarExportar().json)));
 // cópia velha no navegador não ressuscita heróis
 await p.waitForTimeout(2000);
 const velho=await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem("terramar:ficha"));d.heroes.push({nome:"Fantasma",raca:"Humano",classe:"Guerreiro",nivel:1,poder:0});localStorage.setItem("terramar:ficha",JSON.stringify(d));return true;});
 await abre();s=await st();
 chk("cópia velha do navegador não mistura heróis ("+s.heroes.length+")",!s.heroes.includes("Fantasma")&&s.heroes.length===10);
 // fechar logo depois de editar não perde a edição
 await p.evaluate(()=>window.__terramarInst.setState({portal:false}));await p.waitForTimeout(600);
 await p.evaluate(()=>window.__terramarInst.setState({historia:"Editado no último segundo"}));await p.waitForTimeout(150);
 await abre();
 chk("edição feita logo antes de fechar foi gravada",await p.evaluate(()=>window.__terramarInst.state.historia==="Editado no último segundo"));
 chk("sem erros de página: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.11 OK":"V4.11 FALHOU");await br.close();process.exit(ok?0:1);
})();
