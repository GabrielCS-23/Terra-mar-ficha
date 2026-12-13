// Auditor da ficha: percorre aparências × abas × janelas, fotografa e coleta dados para a análise de contraste
// e problemas de layout. Uso: node auditor.js SAIDA [ficha.html]
const {chromium}=require("playwright");const fs=require("fs");
const OUT=process.argv[2]||"/tmp/aud", FICHA=process.argv[3]||"/home/claude/w/proj/app/ficha.html";
fs.mkdirSync(OUT,{recursive:true});
const TABS=["identidade","atributos","status","combate","habilidades","inventario","historia","anotacoes","aliados","mesa","sistema"];
const LOOKS=[["dia","terramar",false],["noite","terramar",true],["blood","blood",false],["oblivion","oblivion",false]];
// coleta dentro da página: textos visíveis, cortes, sobreposições, rótulos, imagens, texto quebrado
const COLETA=(raizSel)=>{
  const raiz=raizSel?document.querySelector(raizSel):document.body; if(!raiz) return {erro:"sem raiz "+raizSel};
  const vw=innerWidth, vh=innerHeight, out={textos:[],cortes:[],sobre:[],semNome:[],imgs:[],ruim:[],fora:[]};
  const vis=el=>{ let e=el; while(e&&e.nodeType===1){ const c=getComputedStyle(e); if(c.display==="none"||c.visibility==="hidden"||+c.opacity<.05) return false; e=e.parentElement; } return true; };
  const nome=el=>{ const id=el.id?"#"+el.id:""; const cl=(typeof el.className==="string"&&el.className.trim())?"."+el.className.trim().split(/\s+/).slice(0,2).join("."):""; const p=el.parentElement; const pc=p?(p.id?"#"+p.id:(typeof p.className==="string"&&p.className.trim()?"."+p.className.trim().split(/\s+/)[0]:p.tagName.toLowerCase())):""; return pc+">"+el.tagName.toLowerCase()+id+cl; };
  const els=[...raiz.querySelectorAll("*")], refs=[];
  for(const el of els){
    if(["SCRIPT","STYLE","SVG","PATH","svg","path"].includes(el.tagName)) continue;
    const r=el.getBoundingClientRect(); if(r.width<2||r.height<2) continue;
    if(r.bottom<0||r.right<0||r.top>vh||r.left>vw) continue;
    const direto=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join("").replace(/\s+/g," ").trim();
    const cs=getComputedStyle(el);
    if(direto && vis(el)){
      // retângulo só do texto (Range), não da caixa inteira
      const rg=document.createRange(); let tr=null;
      for(const n of el.childNodes) if(n.nodeType===3&&n.textContent.trim()){ rg.selectNodeContents(n); const b=rg.getBoundingClientRect(); if(b.width>1){ tr=tr?{l:Math.min(tr.l,b.left),t:Math.min(tr.t,b.top),r:Math.max(tr.r,b.right),b:Math.max(tr.b,b.bottom)}:{l:b.left,t:b.top,r:b.right,b:b.bottom}; } }
      // recorte das caixas roladas/escondidas acima: mede quanto do texto aparece de fato
      if(tr){ let c={l:tr.l,t:tr.t,r:tr.r,b:tr.b}; let e=el.parentElement; while(e && e!==document.body){ const ce=getComputedStyle(e);
          if(ce.overflow!=="visible"||ce.overflowX!=="visible"||ce.overflowY!=="visible"){ const q=e.getBoundingClientRect(); c={l:Math.max(c.l,q.left),t:Math.max(c.t,q.top),r:Math.min(c.r,q.right),b:Math.min(c.b,q.bottom)}; } e=e.parentElement; }
        const aT=(tr.r-tr.l)*(tr.b-tr.t), aV=Math.max(0,c.r-c.l)*Math.max(0,c.b-c.t); if(aT>0 && aV/aT<.6) tr=null; }
      // está mesmo na frente? (janela, estante ou rodapé por cima esconde o texto de baixo)
      let frente=true;
      if(tr){ const cx=(tr.l+tr.r)/2, cy=(tr.t+tr.b)/2; if(cx>=0&&cy>=0&&cx<vw&&cy<vh){ const pilha=document.elementsFromPoint(cx,cy); const k=pilha.findIndex(x=>x===el||el.contains(x));
        if(k>0 && pilha.slice(0,k).some(x=>!x.contains(el) && !el.contains(x))) frente=false;
        if(k===-1 && pilha.length && !pilha[0].contains(el) && getComputedStyle(el).pointerEvents!=="none") frente=false; } }
      if(tr && frente && cs.color!=="rgba(0, 0, 0, 0)" && cs.color!=="transparent"){ el.__aud=out.textos.length; out.textos.push({s:nome(el),t:direto.slice(0,50),x:tr.l,y:tr.t,w:tr.r-tr.l,h:tr.b-tr.t,fs:parseFloat(cs.fontSize),fw:cs.fontWeight}); refs.push(el); }
      if(/\b(undefined|NaN|null)\b|\[object Object\]/.test(direto)) out.ruim.push({s:nome(el),t:direto.slice(0,60)});
      // texto cortado: a caixa esconde o que transborda
      if((cs.overflow==="hidden"||cs.overflowX==="hidden"||cs.textOverflow==="ellipsis") && el.scrollWidth>el.clientWidth+2 && el.clientWidth>0) out.cortes.push({s:nome(el),t:direto.slice(0,50),sw:el.scrollWidth,cw:el.clientWidth});
    }
    if((el.tagName==="BUTTON"||el.getAttribute("role")==="button") && vis(el)){
      const nm=(el.getAttribute("aria-label")||el.getAttribute("title")||el.textContent||"").trim();
      if(!nm) out.semNome.push({s:nome(el)});
    }
    if(el.tagName==="IMG" && vis(el) && el.getAttribute("src") && el.complete && el.naturalWidth===0) out.imgs.push({s:nome(el),src:el.getAttribute("src").slice(0,60)});
  }
  // textos sobrepostos (caixas de texto de elementos diferentes que se cruzam bastante)
  const T=out.textos;
  for(let i=0;i<T.length;i++) for(let j=i+1;j<T.length;j++){ const a=T[i],b=T[j];
    const ix=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)), iy=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
    if(refs[i].contains(refs[j])||refs[j].contains(refs[i])) continue;
    const area=ix*iy, menor=Math.min(a.w*a.h,b.w*b.h); if(menor>20 && area/menor>.35 && a.t!==b.t) out.sobre.push({a:a.s+" «"+a.t+"»",b:b.s+" «"+b.t+"»",pct:Math.round(area/menor*100)}); }
  // texto saindo da tela
  for(const t of T) if(t.x+t.w>vw+1||t.x<-1) out.fora.push({s:t.s,t:t.t});
  return out;
};
(async()=>{
  const br=await chromium.launch();const erros=[];
  const ctx=await br.newContext({viewport:{width:+(process.env.VW||1600),height:+(process.env.VH||900)}});
  await ctx.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
  const p=await ctx.newPage();p.on("pageerror",x=>erros.push(x.message));p.on("console",m=>{ if(m.type()==="error" && !/ERR_|net::|Failed to load resource/.test(m.text())) erros.push("console: "+m.text().slice(0,160)); });
  await p.goto("file://"+FICHA);await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);await p.waitForTimeout(1500);
  const I=(f,a)=>p.evaluate(f,a);
  const tela=async(nome,raiz)=>{ await p.waitForTimeout(900); await p.screenshot({path:OUT+"/"+nome+".png"}); const d=await I(COLETA,raiz||null); fs.writeFileSync(OUT+"/"+nome+".json",JSON.stringify(d)); };
  // título (dia) e estante
  await tela("titulo");
  await I(()=>window.__terramarInst.setState({titulo:false,portal:false,tab:"identidade"}));await p.waitForTimeout(900);
  // preenche como um usuário: botões de criar em cada aba
  const clica=async(tab,re)=>{ await I(t=>window.__terramarInst.setState({tab:t}),tab);await p.waitForTimeout(500);
    const ok=await I(r=>{const b=[...document.querySelectorAll(".gb-palco button")].find(b=>new RegExp(r,"i").test(b.textContent.trim()));if(b){b.click();return b.textContent.trim().slice(0,30);}return null;},re); await p.waitForTimeout(400); return ok; };
  const feitos=[await clica("habilidades","^\\+?\\s*Nova habilidade"),await clica("habilidades","^\\+?\\s*Nova habilidade"),await clica("inventario","Novo item"),await clica("anotacoes","Nova anota|^\\+?\\s*Nova"),await clica("aliados","Novo aliado|^\\+?\\s*Novo")];
  fs.writeFileSync(OUT+"/preenchido.txt",JSON.stringify(feitos));
  // usa uma habilidade para ter recarga
  await I(()=>{const s=window.__terramarInst.state;window.__terramarInst.setState({habs:s.habs.map((h,i)=>i===0?{...h,turno:"3 TURNOS",cd:2}:h)});});
  for(const [nm,tm,nt] of LOOKS){
    await I(([a,b])=>window.__terramarInst.setState({tema:a,night:b}),[tm,nt]);await p.waitForTimeout(1300);
    for(const tab of TABS){ await I(t=>window.__terramarInst.setState({tab:t,aberto:null}),tab); await tela(nm+"-"+tab); }
    // janelas da ficha
    await I(()=>window.__terramarInst.setState({tab:"identidade"}));await p.waitForTimeout(400);
    await p.keyboard.press("?");await tela(nm+"-j-atalhos");await p.keyboard.press("Escape");await p.waitForTimeout(300);
    await p.keyboard.press("Control+k");await tela(nm+"-j-nota");await p.keyboard.press("Escape");await p.waitForTimeout(300);
    await I(()=>window.__terramarBusca&&window.__terramarBusca());await p.keyboard.type("forç");await tela(nm+"-j-busca","#tmx-bs");await p.keyboard.press("Escape");await p.waitForTimeout(300);
    await I(()=>window.__terramarGuia&&window.__terramarGuia());await tela(nm+"-j-guia","#tmx-gd");await p.keyboard.press("Escape");await p.waitForTimeout(300);
    await I(()=>window.__terramarInst.setState({confirmRaca:"Elfo"}));await tela(nm+"-j-raca");await I(()=>window.__terramarInst.setState({confirmRaca:null}));
    await I(()=>window.__terramarInst.showRoll({label:"Teste de Força",total:17,detail:"d20 14 + 3",veredito:"Neutro",cor:"var(--c53)",faces:20,nat:14}));await p.waitForTimeout(1500);await tela(nm+"-j-dado");await I(()=>window.__terramarInst.setState({roll:null}));await p.waitForTimeout(2500);
    // estante
    await I(()=>window.__terramarInst.setState({portal:true}));await p.waitForTimeout(2200);await tela(nm+"-estante");await I(()=>window.__terramarInst.setState({portal:false}));
  }
  fs.writeFileSync(OUT+"/erros.txt",erros.join("\n"));
  console.log("ok, erros:",erros.length);await br.close();
})();
