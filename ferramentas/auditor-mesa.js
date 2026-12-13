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
// ---- mesa online: Painel do Mestre (12 seções), aba Mesa do jogador e a ficha no celular, nas 4 aparências ----
// uso: node auditor-mesa.js SAIDA   (a mesa sobe sozinha, com a pasta app/ do projeto)
const path=require("path"),os=require("os");
const {criarMesa}=require(path.join(path.dirname(FICHA),"mesa.js"));
const SECS=["jogadores","combate","bestiario","recompensas","diario","musica","clima","mostrar","deuses","classes","conexao","chat"];
(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"audm-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
  const br=await chromium.launch();const erros=[];
  const novo=async(vp,extra)=>{const ctx=await br.newContext(Object.assign({viewport:vp},extra||{}));
    if(!(extra&&extra.http)) await ctx.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
    const p=await ctx.newPage();p.on("pageerror",x=>erros.push(x.message));return p;};
  const pronto=p=>p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente,null,{timeout:30000});
  const entra=async(p,nome,mestre)=>{await p.evaluate(([u,c,s,n])=>window.__terramarCliente.conectar(s?{url:u,codigo:c,senha:s,nome:n}:{url:u,codigo:c,nome:n}),[url,e.codigo,mestre?e.senha:"",nome]);await p.waitForFunction(()=>window.__terramarCliente.estado==="online",null,{timeout:20000});await p.waitForTimeout(600);};
  const foto=async(p,nome,raiz)=>{await p.waitForTimeout(+(process.env.ESPERA||1800));await p.screenshot({path:OUT+"/"+nome+".png"});fs.writeFileSync(OUT+"/"+nome+".json",JSON.stringify(await p.evaluate(COLETA,raiz||null)));};
  // mestre
  const M=await novo({width:1440,height:900});await M.goto("file://"+FICHA);await pronto(M);
  await M.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false,nome:"Mestre Gabriel"}));await entra(M,"Mestre Gabriel",true);
  // jogador no computador, com uma ficha de verdade
  const J=await novo({width:1440,height:900});await J.goto("file://"+FICHA);await pronto(J);
  await J.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false,nome:"Ana Lúcia de Ferro-Porto",raca:"Elfo",classe:"Mago"}));await entra(J,"Ana Lúcia de Ferro-Porto");
  // jogador no celular, pela página que a mesa serve
  const C=await novo({width:390,height:844},{http:1,isMobile:true,hasTouch:true,deviceScaleFactor:1,userAgent:"Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36"});
  await C.goto("http://"+url+"/?codigo="+e.codigo);await pronto(C);
  await C.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false,nome:"Bruno do Celular"}));await entra(C,"Bruno do Celular");
  await M.waitForTimeout(1500);
  for(const [nm,tm,nt] of LOOKS){
    for(const p of [M,J,C]){await p.evaluate(([a,b])=>window.__terramarInst.setState({tema:a,night:b}),[tm,nt]);}
    await M.waitForTimeout(1300);
    for(const s of SECS){await M.evaluate(a=>window.__terramarPainel.abrir(a),s);await foto(M,nm+"-mestre-"+s);}
    await M.evaluate(()=>window.__terramarPainel.fechar());
    await J.evaluate(()=>window.__terramarInst.setState({tab:"mesa"}));await foto(J,nm+"-jogador-mesa");
    for(const tab of TABS){await C.evaluate(t=>window.__terramarInst.setState({tab:t,aberto:null}),tab);await foto(C,nm+"-celular-"+tab);}
    await C.evaluate(()=>window.__terramarInst.setState({portal:true}));await foto(C,nm+"-celular-estante");await C.evaluate(()=>window.__terramarInst.setState({portal:false}));
  }
  fs.writeFileSync(OUT+"/erros.txt",erros.join("\n"));console.log("ok, erros:",erros.length,erros.slice(0,5).join(" | "));
  await br.close();await mesa.parar&&mesa.parar();process.exit(0);
})();
