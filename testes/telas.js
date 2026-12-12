const {chromium}=require("playwright");
const fator=(w,h)=>{const peq=Math.min(1,w/1100,h/700);if(peq<1)return Math.max(.55,Math.round(peq*20)/20);const g=Math.min(w/1600,h/950);return g>1?Math.min(2.25,Math.round(g*20)/20):1;};
(async()=>{const br=await chromium.launch();let ok=true;
 for(const [w,h] of [[720,480],[900,600],[1100,700],[1366,768],[2560,1440],[3440,1440]]){
  const f=fator(w,h),cw=Math.round(w/f),ch=Math.round(h/f);
  const c=await br.newContext({viewport:{width:cw,height:ch},deviceScaleFactor:f});
  await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await c.newPage();await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));
  await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);
  for(const tab of ["identidade","atributos","combate","inventario","mesa"]){
   await p.evaluate(t=>window.__terramarInst.setState({titulo:false,portal:false,tab:t}),tab);await p.waitForTimeout(450);
   const m=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:innerWidth,bsw:document.body.scrollWidth}));
   const bad=m.sw>m.cw+1;if(bad)ok=false;
   console.log(w+"x"+h,"f="+f,"css "+cw+"x"+ch,tab,bad?"OVERFLOW "+JSON.stringify(m):"ok");
   if(tab==="combate"||tab==="mesa") await p.screenshot({path:`varre/t2-${w}-${tab}.png`});
  }
  await c.close();}
 console.log(ok?"TELAS OK":"TELAS COM PROBLEMAS");await br.close();})();
