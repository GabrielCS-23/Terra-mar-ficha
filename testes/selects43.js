// v4.3: listas de seleção temáticas (ficha, mapa e mesa)
const {chromium}=require("playwright");let f=[];const ok=(c,m)=>{if(!c)f.push(m)};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:1440,height:1000}});
await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
const p=await c.newPage();const erros=[];p.on("pageerror",e=>erros.push(e.message));
await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);
await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));await p.waitForTimeout(500);
await p.getByText("Iniciar aventura").first().click().catch(()=>{});await p.waitForTimeout(600);
await p.evaluate(()=>window.__terramarInst.setState({tab:"combate"}));await p.waitForTimeout(1500);
const sel=p.locator("select").first();ok(await sel.count()===1,"select de raça existe");
const antes=await sel.inputValue();
await sel.evaluate(e=>e.scrollIntoView({block:"center"}));
await sel.click({force:true});await p.waitForTimeout(300);
ok(await p.locator(".tm-sl").count()===1,"lista temática abriu (não a nativa)");
const n=await p.locator(".tm-sl .op").count();ok(n>=2,"opções listadas "+n);
await p.screenshot({path:"/tmp/sel1.png"});
await p.keyboard.press("ArrowDown");await p.keyboard.press("Enter");await p.waitForTimeout(400);
ok(await p.locator(".tm-sl").count()===0,"fechou ao escolher");
const dep=await sel.inputValue();ok(dep!==antes,"valor mudou "+antes+" → "+dep);
const st=await p.evaluate(()=>window.__terramarInst.state.alvoDano||window.__terramarInst.state.danoAlvo||"?");console.log("estado alvo:",st);
// Esc fecha sem alterar
await sel.click({force:true});await p.waitForTimeout(200);await p.keyboard.press("Escape");await p.waitForTimeout(200);
ok(await p.locator(".tm-sl").count()===0&&(await sel.inputValue())===dep,"Esc cancela");
// teclado no select focado
await sel.focus();await p.keyboard.press("Enter");await p.waitForTimeout(200);ok(await p.locator(".tm-sl").count()===1,"Enter abre");await p.keyboard.press("Escape");
// clique fora fecha
await sel.click({force:true});await p.waitForTimeout(150);await p.mouse.click(5,5);await p.waitForTimeout(200);ok(await p.locator(".tm-sl").count()===0,"clique fora fecha");
// painel online (selects do mapa/mesa)
const tem=await p.evaluate(()=>typeof window.__terramarSelects.abrir);ok(tem==="function","api exposta");
ok(erros.length===0,"erros: "+erros.join("|"));
console.log(f.length?"FALHAS:\n"+f.join("\n"):"SELECTS OK");await br.close();process.exit(f.length?1:0)})();
