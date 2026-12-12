const {chromium}=require("playwright");
const falhas=[];const ok=(c,m)=>{if(!c)falhas.push(m);};
(async()=>{
 const br=await chromium.launch();const c=await br.newContext({viewport:{width:1440,height:900}});
 await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 const p=await c.newPage();const erros=[];p.on("pageerror",e=>erros.push(String(e)));
 await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));
 await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarBusca);
 const I=(f,a)=>p.evaluate(f,a);
 await I(()=>window.__terramarInst.setState({titulo:false,portal:false,tab:"identidade",
   habs:[{nome:"Golpe Relâmpago",range:"5m",dano:"2d6",turno:"3 TURNOS",lv:1,desc:"Um ataque veloz como o trovão.",danoTipo:"Cortante",img:null,imgZoom:100}],
   itens:[{nome:"Poção de Cura",desc:"Restaura vida",peso:"P",cd:0,qtd:3,img:null,imgZoom:100}],
   notas:[{titulo:"Missão do Porto",corpo:"Falar com o capitão",cat:"Missão",fixa:false,quando:"hoje",img:null,imgZoom:100,imgRot:0,imgX:50,imgY:50}]}));
 await p.waitForTimeout(800);
 // sem guia em automação
 ok(!(await p.$("#tmx-gd")),"guia não deve abrir em automação");
 // abrir com /
 await p.keyboard.press("/");await p.waitForSelector("#tmx-bs");
 ok(await I(()=>document.activeElement&&document.activeElement.tagName==="INPUT"),"foco no campo");
 const busca=async(q)=>{await p.fill("#tmx-bs input",q);await p.waitForTimeout(80);return p.$$eval("#tmx-bs .i",els=>els.map(e=>e.querySelector("small").textContent+"|"+e.querySelector("b").textContent));};
 let r=await busca("golpe");ok(r[0]==="Habilidade|Golpe Relâmpago","habilidade "+r);
 r=await busca("pocao");ok(r[0]==="Item|Poção de Cura","item sem acento "+r);
 r=await busca("porto bruto");ok(r.some(x=>x==="Lugar|Porto Bruto"),"lugar "+r);
 r=await busca("poder");ok(r.some(x=>x.startsWith("Regra|Poder")),"regra poder "+r);
 r=await busca("elfo");ok(r.some(x=>x==="Raça|Elfo"),"raça "+r);
 r=await busca("capitao");ok(r.some(x=>x.startsWith("Anotação|Missão")),"anotação "+r);
 r=await busca("zzzzqq");ok(r.length===0&&/Nada encontrado/.test(await p.textContent("#tmx-bs .v")),"vazio");
 r=await busca("<img src=x onerror=window.__x=1>");ok(!(await I(()=>window.__x)),"xss na busca");
 // filtro
 await p.fill("#tmx-bs input","porto");await p.click("#tmx-bs .f button:has-text('Lugares')");await p.waitForTimeout(80);
 r=await p.$$eval("#tmx-bs .i small",e=>e.map(x=>x.textContent));ok(r.length>0&&r.every(x=>x==="Lugar"),"filtro lugares "+r);
 // Enter em habilidade leva à aba e destaca
 await p.click("#tmx-bs .f button:has-text('Tudo')");await p.fill("#tmx-bs input","golpe");await p.waitForTimeout(80);
 await p.keyboard.press("Enter");await p.waitForTimeout(500);
 ok(await I(()=>window.__terramarInst.state.tab)==="habilidades","foi para habilidades");
 ok(!(await p.$("#tmx-bs")),"fechou após Enter");
 // setas
 await p.keyboard.press("/");await p.waitForSelector("#tmx-bs");await p.fill("#tmx-bs input","a");await p.waitForTimeout(80);
 await p.keyboard.press("ArrowDown");await p.keyboard.press("ArrowDown");
 ok((await p.$$eval("#tmx-bs .i",e=>e.findIndex(x=>x.classList.contains("on"))))===2,"seta para baixo");
 await p.keyboard.press("ArrowUp");ok((await p.$$eval("#tmx-bs .i",e=>e.findIndex(x=>x.classList.contains("on"))))===1,"seta para cima");
 await p.keyboard.press("Escape");ok(!(await p.$("#tmx-bs")),"Esc fecha");
 // "/" dentro de campo não abre
 await p.evaluate(()=>window.__terramarInst.setState({tab:"identidade"}));
 await p.waitForTimeout(400);const inp=await p.$("input[type=text]");if(inp){await inp.focus().catch(()=>{});await p.keyboard.press("/");ok(!(await p.$("#tmx-bs")),"/ em campo de texto não abre");await p.evaluate(()=>document.activeElement.blur());}
 // lugar abre o mapa e centraliza
 for(let k=0;k<4&&!(await p.$("#tmx-bs"));k++){await p.evaluate(()=>{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();});await p.waitForTimeout(300);await p.keyboard.press("Control+Shift+F");await p.waitForTimeout(500);}await p.waitForSelector("#tmx-bs");await p.fill("#tmx-bs input","porto bruto");await p.waitForTimeout(80);
 await p.keyboard.press("Enter");await p.waitForSelector("#tmm.on",{timeout:3000}).catch(()=>{});
 ok(!!(await p.$("#tmm.on")),"mapa aberto pelo lugar");
 await p.waitForTimeout(400);
 ok((await I(()=>{const m=window.__terramarMapa;return m.lugares().some(l=>l.nome==="Porto Bruto");})),"lugares expostos");
 await p.screenshot({path:"varre/busca-mapa.png"});
 await p.keyboard.press("Escape");
 // guia manual
 await I(()=>window.__terramarGuia());ok(!!(await p.$("#tmx-gd")),"guia abre");
 ok(/Abra a mesa/.test(await p.textContent("#tmx-gd")),"guia mestre");
 await p.click("#tmx-gd .t button:has-text('jogador')");ok(/Entre na mesa/.test(await p.textContent("#tmx-gd")),"guia jogador");
 await p.click("#tmx-gd button.p");ok(!(await p.$("#tmx-gd")),"guia fecha");
 ok(await I(()=>localStorage.getItem("tmx:guia"))==="1","guia lembra que foi visto");
 // tela de título: / não abre
 await I(()=>window.__terramarInst.setState({titulo:true}));await p.waitForTimeout(800);await p.keyboard.press("/");ok(!(await p.$("#tmx-bs")),"/ na tela de título");
 ok(!erros.length,"erros de página "+erros.join("|"));
 // lista de atalhos mostra a busca
 await I(()=>window.__terramarInst.setState({titulo:false}));
 ok(await I(()=>JSON.stringify(window.__terramarInst.renderVals().atalhos).includes("Busca geral")),"atalho listado");
 console.log(falhas.length?"FALHAS:\n"+falhas.join("\n"):"BUSCA E GUIA OK");await br.close();process.exit(falhas.length?1:0);
})();
