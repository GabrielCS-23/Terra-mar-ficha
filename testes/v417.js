// v4.17: Bestiário — criaturas na mesa, editor, pôr em combate, ataques, habilidades e sub-efeitos
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m417-"));let mesa=criarMesa({pasta:dir});let e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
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
 await M.evaluate(()=>localStorage.setItem("tmo:bestiario",JSON.stringify([{nome:"Goblin",pv:12,pa:4,bi:1,eq:"inimigo"}])));
 await M.evaluate(()=>window.__terramarPainel.abrir("bestiario"));await M.waitForTimeout(800);
 chk("Bestiário sem a marca 'em breve'",await M.evaluate(()=>{const b=[...document.querySelectorAll("#tmo-tabs .tmo-tab")].find(b=>/Bestiário/.test(b.textContent));return !!b&&!b.querySelector(".eb");}));
 chk("bestiário vazio com convite",await M.evaluate(()=>/está vazio/.test(document.getElementById("tmo-bs").textContent)));
 // importar modelos antigos deste aparelho
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-bs button")].find(b=>/Importar/.test(b.textContent)).click());await M.waitForTimeout(900);
 chk("importa modelo antigo (Goblin)",await M.evaluate(()=>window.__terramarCliente.bestiario.some(b=>b.nome==="Goblin"&&b.pv===12)&&!JSON.parse(localStorage.getItem("tmo:bestiario")).length));
 // nova criatura pelo editor
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-bs button")].find(b=>/Nova criatura/.test(b.textContent)).click());await M.waitForTimeout(600);
 const fld=async(rot,v)=>{await M.evaluate(([r,v])=>{const l=[...document.querySelectorAll("#tmo-bs .fld")].find(l=>l.querySelector("span").textContent.startsWith(r));const el=l.querySelector("input,select");el.value=v;el.dispatchEvent(new Event("input"));el.dispatchEvent(new Event("change"));},[rot,v]);};
 await fld("Nome","Lobo Alfa");await fld("Categoria","3");await fld("PV","80");await fld("PA","10");await fld("Bônus","2");await fld("Etiquetas","floresta, matilha");
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-bs .chip")].find(b=>b.textContent==="+ ataque").click());
 await M.evaluate(()=>{const r=document.querySelector("#tmo-bs .rws .rw2");r.querySelector('[aria-label="Nome do ataque"]').value="Mordida";r.querySelector('[aria-label="Dano do ataque"]').value="2d6+2";r.querySelector('[aria-label="Tipo do ataque"]').value="sangue";r.querySelector('[aria-label="Aplicações do ataque"]').value="3";});
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-bs .chip")].find(b=>b.textContent==="+ habilidade").click());
 await M.evaluate(()=>{const r=document.querySelector("#tmo-bs .rw2.hb2");r.querySelector('[aria-label="Nome da habilidade"]').value="Uivo";r.querySelector('[aria-label="Recarga da habilidade"]').value="2 TURNOS";r.querySelector('[aria-label="Descrição da habilidade"]').value="A matilha ganha coragem";});
 chk("sub-efeito mostra valor escalado pela categoria (raras: +400)",await M.evaluate(()=>/\+?400/.test([...document.querySelectorAll("#tmo-bs .sbi")].find(l=>/Ferida Aberta/.test(l.textContent)).textContent)));
 await M.evaluate(()=>{["Anemia","Ferida Aberta"].forEach(n=>{const l=[...document.querySelectorAll("#tmo-bs .sbi")].find(l=>l.querySelector("b").textContent===n);l.querySelector("input").click();});});
 await M.evaluate(()=>{const t=document.querySelector('#tmo-bs [aria-label="Anotações secretas"]');t.value="Fraco a fogo";});
 await M.screenshot({path:"/tmp/v417-editor.png"});
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-bs button")].find(b=>b.textContent==="Criar criatura").click());await M.waitForTimeout(900);
 const L=await M.evaluate(()=>window.__terramarCliente.bestiario.find(b=>b.nome==="Lobo Alfa"));
 chk("criatura salva com tudo ("+JSON.stringify(L&&{c:L.cat,pv:L.pv,a:L.ataques,h:L.habs,s:L.subs,t:L.tags})+")",!!L&&L.cat===3&&L.pv===80&&L.pa===10&&L.bi===2&&L.ataques[0].tipo==="sangue"&&L.ataques[0].ap===3&&L.habs[0].rec==="2 TURNOS"&&L.subs.join()==="anemia,feridaAberta"&&L.tags.join()==="floresta,matilha"&&L.notas==="Fraco a fogo");
 chk("cartão aparece na grade",await M.evaluate(()=>/Lobo Alfa/.test(document.querySelector("#tmo-bs .bsg").textContent)&&/Criaturas raras/.test(document.querySelector("#tmo-bs .bsg").textContent)));
 await M.screenshot({path:"/tmp/v417-grade.png"});
 chk("jogador não recebe o bestiário",await A.evaluate(()=>!(window.__terramarCliente.bestiario||[]).length));
 // busca e etiqueta
 await M.fill('#tmo-bs [aria-label="Buscar no bestiário"]',"mordida");await M.waitForTimeout(200);
 chk("busca por ataque",await M.evaluate(()=>document.querySelectorAll("#tmo-bs .bsc").length===1));
 await M.fill('#tmo-bs [aria-label="Buscar no bestiário"]',"");
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-bs .bsf .chip")].find(b=>b.textContent==="matilha").click());await M.waitForTimeout(200);
 chk("filtro por etiqueta",await M.evaluate(()=>document.querySelectorAll("#tmo-bs .bsc").length===1));
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-bs .bsf .chip")].find(b=>b.textContent==="Todas").click());
 // duplicar, editar, apagar
 const noCard=async(nome,txt)=>{await M.evaluate(([n,t])=>{const c=[...document.querySelectorAll("#tmo-bs .bsc")].find(c=>c.querySelector(".nm b").textContent===n);[...c.querySelectorAll("button")].find(b=>b.textContent===t).click();},[nome,txt]);await M.waitForTimeout(700);};
 await noCard("Goblin","Duplicar");chk("duplicar",await M.evaluate(()=>window.__terramarCliente.bestiario.some(b=>b.nome==="Goblin (cópia)")));
 await noCard("Goblin (cópia)","Editar");await fld("PV","15");await M.evaluate(()=>[...document.querySelectorAll("#tmo-bs button")].find(b=>b.textContent==="Salvar").click());await M.waitForTimeout(800);
 chk("editar",await M.evaluate(()=>window.__terramarCliente.bestiario.find(b=>b.nome==="Goblin (cópia)").pv===15));
 await noCard("Goblin (cópia)","Apagar");chk("apagar pede confirmação",await M.evaluate(()=>window.__terramarCliente.bestiario.some(b=>b.nome==="Goblin (cópia)")));
 await M.evaluate(()=>{const c=[...document.querySelectorAll("#tmo-bs .bsc")].find(c=>c.querySelector(".nm b").textContent==="Goblin (cópia)");[...c.querySelectorAll("button")].find(b=>b.textContent==="Confirmar").click();});await M.waitForTimeout(700);
 chk("apagar",await M.evaluate(()=>!window.__terramarCliente.bestiario.some(b=>b.nome==="Goblin (cópia)")));
 // persistência (inclusive ao reiniciar o servidor)
 await M.waitForTimeout(800);
 await mesa.parar();mesa=criarMesa({pasta:dir});e=await mesa.iniciar(e.porta);
 await M.waitForFunction(()=>window.__terramarCliente.estado==="online",{timeout:20000});await M.waitForTimeout(1500);
 chk("bestiário sobrevive a reiniciar o servidor",await M.evaluate(()=>window.__terramarCliente.bestiario.length===2&&window.__terramarCliente.bestiario.some(b=>b.nome==="Lobo Alfa"&&b.subs.length===2)));
 await A.waitForFunction(()=>window.__terramarCliente.estado==="online",{timeout:20000});await A.waitForTimeout(800);
 // pôr em combate
 await M.evaluate(()=>window.__terramarPainel.abrir("bestiario"));await M.waitForTimeout(500);
 await M.evaluate(()=>{const c=[...document.querySelectorAll("#tmo-bs .bsc")].find(c=>c.querySelector(".nm b").textContent==="Lobo Alfa");const q=c.querySelector('input[type=number]');q.value="2";q.dispatchEvent(new Event("input"));[...c.querySelectorAll("button")].find(b=>b.textContent==="Pôr em combate").click();});await M.waitForTimeout(700);
 let I=await M.evaluate(()=>window.__terramarCliente.ini);
 const lobos=I.itens.filter(i=>/^Lobo Alfa \d$/.test(i.nome));
 chk("2 Lobos na ordem, com PV 80 e vínculo ao modelo",lobos.length===2&&lobos.every(l=>l.pv===80&&l.mod&&l.valor>=3&&l.valor<=22));
 // combate: ataque do modelo na Ana
 await M.evaluate(()=>window.__terramarPainel.abrir("combate"));await M.waitForTimeout(700);
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb button")].find(b=>b.textContent.startsWith("+ Jogadores")).click());await M.waitForTimeout(500);
 chk("cartão do lobo mostra ataque e habilidade",await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Lobo Alfa 1");return !!r.querySelector(".atk")&&/Mordida/.test(r.textContent)&&/Uivo/.test(r.textContent)&&/Criaturas raras/.test(r.textContent);}));
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Lobo Alfa 1");r.querySelector(".atk").click();});await M.waitForTimeout(300);
 chk("ataque sem alvo pede para marcar",(await M.evaluate(()=>window.__terramarCliente.ini.itens.find(i=>i.nome==="Ana").conds||[])).length===0);
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Ana").querySelector(".sl").click());
 const st0=await A.evaluate(()=>({pv:window.__terramarInst.state.pv,pa:window.__terramarInst.state.pa,sede:window.__terramarInst.state.st.sede}));
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Lobo Alfa 1");r.querySelector(".atk").click();});await M.waitForTimeout(1500);
 I=await M.evaluate(()=>window.__terramarCliente.ini);const sg=I.itens.find(i=>i.nome==="Ana").conds.find(c=>c.k==="sangue");
 const st1=await A.evaluate(()=>({pv:window.__terramarInst.state.pv,pa:window.__terramarInst.state.pa,sede:window.__terramarInst.state.st.sede}));
 chk("Mordida tira PA/PV da Ana",st1.pa+st1.pv<st0.pa+st0.pv);
 chk("Sangramento Lv2 com sub-efeitos ativos e escala 3 ("+JSON.stringify(sg)+")",!!sg&&sg.lv===2&&sg.ap===3&&sg.sub.slice().sort().join()==="anemia,feridaAberta"&&sg.esc===3);
 chk("cartão mostra os sub-efeitos ativos",await M.evaluate(()=>(t=>/Ferida Aberta/.test(t)&&/Anemia/.test(t))([...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Ana").textContent)));
 chk("jogador recebe aviso do ataque",await A.evaluate(()=>/Lobo Alfa 1 — Mordida/.test(JSON.stringify(window.__terramarInst.state.log||"")+document.body.innerText)));
 // Anemia: −15 de Sede no turno (relógio, fora do combate)
 await M.evaluate(()=>window.__terramarCliente.tempoOp("turno"));await M.waitForTimeout(1800);
 const st2=await A.evaluate(()=>({sede:window.__terramarInst.state.st.sede}));
 chk("Anemia tira 15 de Sede ("+st1.sede+"→"+st2.sede+")",st2.sede===Math.max(0,st1.sede-15));
 chk("jogador é avisado do que a condição fez no turno",await A.evaluate(()=>/Anemia: Sede \d+ → \d+/.test(JSON.stringify(window.__terramarInst.state.log||"")+document.body.innerText)));
 // habilidade com recarga
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Lobo Alfa 1");r.querySelector(".hab").click();});await M.waitForTimeout(500);
 I=await M.evaluate(()=>window.__terramarCliente.ini);
 chk("Uivo entra em recarga (2)",I.itens.find(i=>i.nome==="Lobo Alfa 1").cds["0"]===2&&await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Lobo Alfa 1").querySelector(".hab").disabled));
 await M.evaluate(()=>window.__terramarCliente.tempoOp("turno"));await M.waitForTimeout(1500);
 I=await M.evaluate(()=>window.__terramarCliente.ini);chk("recarga anda com o turno (2→1)",I.itens.find(i=>i.nome==="Lobo Alfa 1").cds["0"]===1);
 // Hemotoxina: cura pela metade
 await A.evaluate(()=>window.__terramarInst.setState({pv:10}));await A.waitForTimeout(1300);
 await M.evaluate(()=>{const C=window.__terramarCliente,i=JSON.parse(JSON.stringify(C.ini));i.itens.find(x=>x.nome==="Ana").conds=[{n:"Envenenamento",k:"veneno",ap:3,lv:2,r:2,d:0,dado:"1d100",sub:["hemotoxina"],esc:0}];C.setIni(i);});await M.waitForTimeout(700);
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Ana");r.querySelector(".qv").value="10";[...r.querySelectorAll("button")].find(b=>b.textContent==="Cura").click();});await M.waitForTimeout(1300);
 chk("Hemotoxina: cura 10 vira 5",(await A.evaluate(()=>window.__terramarInst.state.pv))===15);
 chk("jogador é avisado da cura do painel de Ações",await A.evaluate(()=>/Mestre: \+5 PV \(Hemotoxina: metade\)/.test(JSON.stringify(window.__terramarInst.state.log||"")+document.body.innerText)));
 await M.evaluate(()=>{const r=[...document.querySelectorAll("#tmo-cb .row.card")].find(r=>r.querySelector(".nm b").textContent==="Ana");r.querySelector(".qv").value="7";[...r.querySelectorAll("button")].find(b=>/^Dano/.test(b.textContent)).click();});await M.waitForTimeout(1300);
 chk("dano manual do painel de Ações chega e é avisado",await A.evaluate(()=>/Mestre: 7 /.test(JSON.stringify(window.__terramarInst.state.log||"")+document.body.innerText)));
 // vida aproximada visível aos jogadores
 await M.evaluate(()=>document.querySelector('#tmo-cb [aria-label="Mostrar a vida de Lobo Alfa 1 aos jogadores"]').click());await M.waitForTimeout(400);
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb button")].find(b=>b.textContent==="Iniciar combate").click());await M.waitForTimeout(1000);
 chk("jogador vê barra aproximada só do lobo marcado",await A.evaluate(()=>{const ch=[...document.querySelectorAll("#tmo-i .ch")];const l1=ch.find(c=>/Lobo Alfa 1/.test(c.textContent)),l2=ch.find(c=>/Lobo Alfa 2/.test(c.textContent));return !!l1&&!!l1.querySelector(".vida")&&!!l2&&!l2.querySelector(".vida");}));
 // Derretimento: PA zerado pela Corrosão não volta no fim do combate
 await A.evaluate(()=>window.__terramarInst.setState({pa:0,parryUsed:1}));await A.waitForTimeout(1300);
 await M.evaluate(()=>{const C=window.__terramarCliente,i=JSON.parse(JSON.stringify(C.ini));i.itens.find(x=>x.nome==="Ana").conds=[{n:"Corrosão",k:"acido",ap:3,lv:2,r:2,d:0,dado:"1d80",sub:["derretimento"],esc:0}];C.setIni(i);});await M.waitForTimeout(700);
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb button")].find(b=>b.textContent==="Fim de combate").click());await M.waitForTimeout(200);
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-cb button")].find(b=>b.textContent==="Confirmar fim").click());await M.waitForTimeout(1500);
 const st3=await A.evaluate(()=>({pa:window.__terramarInst.state.pa,parry:window.__terramarInst.state.parryUsed}));
 chk("Derretimento: PA continua 0, parry volta ("+JSON.stringify(st3)+")",st3.pa===0&&st3.parry===0);
 chk("fim de combate zera recargas das criaturas",await M.evaluate(()=>window.__terramarCliente.ini.itens.filter(i=>i.mod).every(i=>!Object.keys(i.cds||{}).length)));
 // formulário do combate lista o bestiário
 chk("formulário do combate oferece 'Do bestiário'",await M.evaluate(()=>/Do bestiário/.test(document.querySelector("#tmo-cb .best").textContent)&&/Lobo Alfa/.test(document.querySelector("#tmo-cb .best").textContent)));
 await M.screenshot({path:"/tmp/v417-combate.png"});
 // jogador não mexe no bestiário
 await A.evaluate(()=>{const C=window.__terramarCliente;C.papel="mestre";C.bestOp({k:"add",b:{nome:"Hack"}});C.papel="jogador";});await A.waitForTimeout(700);
 chk("jogador não cria criatura",await M.evaluate(()=>!window.__terramarCliente.bestiario.some(b=>b.nome==="Hack")));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.17 OK":"V4.17 FALHOU");await br.close();mesa.parar();process.exit(ok?0:1);
})();
