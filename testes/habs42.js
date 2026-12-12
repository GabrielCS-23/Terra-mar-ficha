// v4.2: cura PV/PA, recarga e nível em caixas de seleção
const {chromium}=require("playwright");
const falhas=[];const ok=(c,m)=>{if(!c)falhas.push(m)};
(async()=>{
 const br=await chromium.launch();const c=await br.newContext({viewport:{width:1440,height:900}});
 await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 const p=await c.newPage();const erros=[];p.on("pageerror",e=>erros.push(String(e)));
 await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));
 await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);
 const r=await p.evaluate(()=>{
  const I=window.__terramarInst,o=[];const e=(c,m)=>{if(!c)o.push(m)};
  I.setState(st=>({habs:[...st.habs,{nome:"Cura teste",range:"",dano:"",turno:"1 TURNO",lv:1,desc:"x",fav:false,cd:0,cdd:0,passiva:false,racial:false,danoTipo:"",img:""}]}));
  const i=I.state.habs.length-1;
  e(i>=0,"sem hab");
  I.setState({pv:10,pvMax:50,pa:5,paMax:30});
  I.editHab(i,"danoTipo","PV");I.editHab(i,"dano","1d4+4");
  I.editHab(i,"turno","3 turnos");
  I.editHab(i,"turno","99 turnos");
  const rec=I.state.habs[i].turno;
    const antes={pv:I.state.pv,pa:I.state.pa};const h=I.state.habs[i];
  const cur=I.aplicarCura(I.state.habs[i]);
  e(cur.length===1&&cur[0].alvo==="PV","uma cura de PV");
  e(I.state.pv>=antes.pv+5&&I.state.pv<=antes.pv+8,"pv "+I.state.pv);
  I.editHab(i,"danoTipo","PA");I.editHab(i,"dano","3");const c2=I.aplicarCura(I.state.habs[i]);e(c2.length===1&&c2[0].alvo==="PA"&&I.state.pa===8,"pa "+I.state.pa);
  I.editHab(i,"danoTipo","Cortante");e(I.rolarCuras(I.state.habs[i]).length===0,"tipo comum não cura");
  I.editHab(i,"danoTipo","PV");I.editHab(i,"dano","20");I.setState({pv:49});I.aplicarCura(I.state.habs[i]);e(I.state.pv===50,"teto pv");
  const dd=I.rolarFormula("2d6+3");e(dd&&dd.total>=5&&dd.total<=15,"formula");
  e(I.rolarFormula("lixo")===null,"formula invalida");
  return {o,rec};
 });
 console.log("turno 99 ->",r.rec);
 ok(r.o.length===0,r.o.join("; "));
 // UI: abre caixa de recarga e nível
 const aba=await p.evaluate(()=>{const I=window.__terramarInst;return Object.keys(I.state).filter(k=>/aba|tab/i.test(k))});
 console.log("estado abas",aba.join(","));
 await p.evaluate(()=>{const I=window.__terramarInst;for(const k of ["aba","tab","pagina"]) if(k in I.state) {try{I.setState({[k]:"habilidades"})}catch(e){}}});
 await p.getByText("Iniciar aventura",{exact:false}).first().click().catch(()=>{});await p.waitForTimeout(1200);
 await p.waitForTimeout(400);
 const n=await p.locator('[aria-label="Recarga da habilidade"]').count();
 console.log("botoes recarga",n);
 if(n){await p.locator('[aria-label="Recarga da habilidade"]').first().evaluate(el=>el.click());await p.waitForTimeout(300);
  const chips=await p.locator('button').evaluateAll(b=>b.filter(x=>/^\d+ (turnos?|dias?|semanas?)$/.test(x.getAttribute("aria-label")||"")).length);console.log("chips",chips);ok(chips===31,"chips recarga "+chips);
  await p.locator('button[aria-label="7 dias"]').first().evaluate(el=>el.click());await p.waitForTimeout(200);
  const t=await p.evaluate(()=>{const I=window.__terramarInst;return I.state.habs.map(h=>h.turno)});console.log(t);ok(t.includes("7 DIAS"),"7 dias aplicado");
  await p.locator('[aria-label="Nível da habilidade (1 a 5)"]').first().evaluate(el=>el.click());await p.waitForTimeout(200);
  ok(await p.locator('button[aria-label="Nível 5"]').count()>=1,"nível 5");ok(await p.locator('button[aria-label="Nível 6"]').count()===0,"sem nível 6");
  await p.locator('button[aria-label="Nível 5"]').first().evaluate(el=>el.click());
  const lv=await p.evaluate(()=>window.__terramarInst.state.habs.map(h=>h.lv));console.log(lv);ok(lv.includes(5),"lv 5");
  await p.screenshot({path:"/tmp/habs42.png"});await p.locator('[aria-label="Recarga da habilidade"]').first().evaluate(el=>el.click());await p.waitForTimeout(400);await p.screenshot({path:"/tmp/habs42b.png"});
 } else ok(false,"botão recarga não renderizou");
 // temas nas abas online e mapa
 for(const t of ["blood","oblivion","terramar"]){
  await p.evaluate(t=>window.__terramarInst.setState({tema:t}),t);await p.waitForTimeout(700);
  const r=await p.evaluate(()=>({tm:document.documentElement.getAttribute("data-tm"),g:getComputedStyle(document.documentElement).getPropertyValue("--tm-g1").trim(),vestido:/var\(--tm-/.test([...document.querySelectorAll("style")].map(s=>s.textContent).join(""))}));
  ok(r.tm===t&&r.vestido&&r.g,"tema "+t+" "+JSON.stringify(r));
 }
 ok(erros.length===0,"erros de página: "+erros.join("|"));
 console.log(falhas.length?"FALHAS:\n"+falhas.join("\n"):"TUDO OK");await br.close();process.exit(falhas.length?1:0);
})();
