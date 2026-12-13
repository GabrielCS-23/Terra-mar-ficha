// Fuzz dos caminhos de dados: cria, abre, edita, renomeia, troca arte, apaga heróis e fecha/reabre o app
// em ordens aleatórias (com semente), comparando sempre com um modelo do que deveria existir.
// Usa os mesmos botões da tela (renderVals), e um "disco" falso que sobrevive ao fechar o app.
// uso: node fuzz-dados.js [sementes=4] [acoes=45] [semente inicial=1]   (na investigação rodaram 80 sementes × 60–70 ações)
const {chromium}=require("playwright");const path=require("path");
const NS=+process.argv[2]||4, NA=+process.argv[3]||45, S0=+process.argv[4]||1;
const FICHA="file://"+path.join(__dirname,"../app/ficha.html");
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
(async()=>{
 const br=await chromium.launch();let falhas=0;
 for(let semente=S0;semente<S0+NS;semente++){
  const R=rng(semente),pick=a=>a[Math.floor(R()*a.length)];
  const ctx=await br.newContext({viewport:{width:1500,height:900}});
  await ctx.addInitScript(()=>{
    const D="__disco_sessao";
    window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,assetsFaltando:async()=>[],
      lerSessao:async()=>sessionStorage.getItem(D),
      // o processo principal do app grava na ordem em que os pedidos chegam (escrita síncrona): aqui também
      gravarSessao:(t)=>{try{sessionStorage.setItem(D,String(t));}catch(e){} return new Promise(ok=>setTimeout(()=>ok(true),Math.random()*120));},
      gravarSessaoAgora:(t)=>{try{sessionStorage.setItem(D,String(t));}catch(e){} return true;}};
    window.__rastro=[];const ganchoArte=setInterval(()=>{const I=window.__terramarInst;if(!I||I.__gancho)return;I.__gancho=1;const ss=I.setState.bind(I);
      I.setState=function(arg,cb){const antes=Object.keys(I.state.portraits||{}),hAntes=I.state.heroiAtual;const pilha=new Error().stack.split("\n").slice(2,6).map(x=>x.trim().slice(0,90)).join(" < ");
        return ss(arg,function(){const depois=Object.keys(I.state.portraits||{});const sumiu=antes.filter(k=>!depois.includes(k));if(I.state.heroiAtual!==hAntes)window.__rastro.push({heroi:hAntes+"→"+I.state.heroiAtual,nome:I.state.nome,chaves:typeof arg==="object"&&arg?Object.keys(arg).slice(0,6).join(","):typeof arg,pilha});if(window.__rastro.length>40)window.__rastro.splice(0,10);if(sumiu.length&&0)window.__rastro.push({sumiu,nome:I.state.nome,tipo:typeof arg,chaves:typeof arg==="object"&&arg?Object.keys(arg).slice(0,12).join(","):"",pilha});if(cb)return cb.apply(this,arguments);});};},20);
    window.__erros=[];window.addEventListener("error",e=>window.__erros.push(String(e.message)));
  });
  const p=await ctx.newPage();const errosPg=[];p.on("pageerror",e=>errosPg.push(e.message));
  const log=[];let n=0,artes=0;
  const M=new Map();let atual=null; // modelo: id -> {nome,historia,pv,forca,arte}
  const ev=(f,a)=>p.evaluate(f,a);
  const espera=ms=>p.waitForTimeout(ms);
  const abreApp=async()=>{await p.goto(FICHA);await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarInst._sessaoLida!==false);await espera(350);};
  const portal=async()=>{await ev(()=>{const I=window.__terramarInst;I.renderVals().abrirPortal&&I.renderVals().abrirPortal();I.setState({titulo:false,portal:true,editHeroes:false});});await espera(120);};
  const assenta=async id=>{await p.waitForFunction(id=>{const s=window.__terramarInst.state;return s.heroiAtual===id&&!s.portal;},id,{timeout:4000}).catch(()=>{});await espera(80);};
  const idx=id=>ev(id=>window.__terramarInst.state.heroes.findIndex(h=>h.id===id),id);
  const nomeNovo=()=>"Herói "+(++n)+pick([""," da Silva"," Ó'Brien","-Mar"," 🐉"]);
  const A={
   async criar(){ if(M.size>=10)return; await ev(()=>{window.__terramarInst.renderVals().novaFicha();});await espera(200);
     const s=await ev(()=>{const s=window.__terramarInst.state;return{id:s.heroiAtual,nome:s.nome};});
     M.set(s.id,{nome:s.nome,historia:"",pv:30,forca:0,arte:null});atual=s.id;return s.nome;},
   async adicionarNaEstante(){ if(M.size>=10)return; await portal();await ev(()=>{const I=window.__terramarInst;I.renderVals().addHero();I.setState({editHeroes:false});});await espera(150);
     const h=await ev(()=>{const hs=window.__terramarInst.state.heroes;return hs[hs.length-1];});M.set(h.id,{nome:h.nome,historia:"",pv:30,forca:0,arte:null});return h.nome;},
   async abrir(){ if(!M.size)return; const id=pick([...M.keys()]);await portal();const i=await idx(id);if(i<0)throw new Error("herói "+M.get(id).nome+" sumiu da estante");
     await ev(i=>window.__terramarInst.renderVals().heroCards[i].entrar(),i);await assenta(id);atual=id;return M.get(id).nome;},
   async editar(){ if(!atual)return; const naFicha=await ev(()=>!window.__terramarInst.state.portal);if(!naFicha)await A.continuar();
     const v={historia:"História "+Math.floor(R()*1e6)+" — ç ã \"aspas\"",pv:1+Math.floor(R()*29),forca:Math.floor(R()*5)};
     await ev(v=>{const I=window.__terramarInst;I.setState(st=>({historia:v.historia,pv:v.pv,attrs:{...st.attrs,"Força":v.forca}}));},v);await espera(60);
     Object.assign(M.get(atual),v);return JSON.stringify(v);},
   async renomearNaFicha(){ if(!atual)return; if(await ev(()=>window.__terramarInst.state.portal))await A.continuar();const nome=nomeNovo();
     await ev(nome=>window.__terramarInst.setState({nome}),nome);await espera(120);M.get(atual).nome=nome;return nome;},
   async renomearNaEstante(){ if(!M.size)return; const id=pick([...M.keys()]);await portal();const i=await idx(id);const nome=nomeNovo();
     await ev(([i,nome])=>window.__terramarInst.renderVals().heroCards[i].setNome({target:{value:nome}}),[i,nome]);await espera(120);M.get(id).nome=nome;return M.get(id).nome+" ("+(id===atual?"aberto":"outro")+")";},
   async arte(){ if(!atual)return; if(await ev(()=>window.__terramarInst.state.portal))await A.continuar();
     const url="data:image/png;base64,"+Buffer.from("arte-"+semente+"-"+(++artes)).toString("base64");
     await ev(url=>window.__terramarInst.setState(st=>({portrait:url,portraits:{...st.portraits,[st.nome]:url}})),url);await espera(60);M.get(atual).arte=url;return "arte "+artes;},
   async apagar(){ if(!M.size)return; const id=pick([...M.keys()]);await portal();const i=await idx(id);
     await ev(i=>window.__terramarInst.renderVals().heroCards[i].remover(),i);await espera(40);
     await ev(i=>window.__terramarInst.renderVals().heroCards[i].remover(),i);await espera(150);
     const nome=M.get(id).nome;M.delete(id);if(id===atual)atual=null;return nome;},
   async apagarEDesfazer(){ if(!M.size)return; const id=pick([...M.keys()]);await portal();const i=await idx(id);
     await ev(i=>window.__terramarInst.renderVals().heroCards[i].remover(),i);await espera(40);
     await ev(i=>window.__terramarInst.renderVals().heroCards[i].remover(),i);await espera(+(process.env.ESPERA_Z||300));
     await p.keyboard.press("Control+z");await espera(900);
     if(id===atual){await assenta(id);} return M.get(id).nome;},
   async continuar(){ if(!atual)return; await ev(()=>window.__terramarInst.renderVals().continuarSessao());await espera(150);},
   async reabrir(){ await espera(R()<.5?1300:30);await abreApp();return "fechou e abriu";},
  };
  const pesos=[["criar",3],["adicionarNaEstante",1],["abrir",4],["editar",6],["renomearNaFicha",2],["renomearNaEstante",2],["arte",3],["apagar",2],["apagarEDesfazer",2],["reabrir",4]];
  const sorteia=()=>{const tot=pesos.reduce((a,x)=>a+x[1],0);let r=R()*tot;for(const[k,w]of pesos){if((r-=w)<0)return k;}};
  const confere=async(onde)=>{
    const s=await ev(()=>{const s=window.__terramarInst.state;return{heroes:s.heroes.map(h=>({id:h.id,nome:h.nome,ficha:h.ficha||null})),atual:s.heroiAtual,nome:s.nome,historia:s.historia,pv:s.pv,forca:s.attrs["Força"],portraits:s.portraits,portrait:s.portrait,portal:s.portal};});
    const prob=[];
    if(s.heroes.length!==M.size)prob.push("estante tem "+s.heroes.length+" heróis, esperado "+M.size+" ["+s.heroes.map(h=>h.nome).join(", ")+"]");
    for(const[id,m]of M){
      const h=s.heroes.find(h=>h.id===id);if(!h){prob.push("sumiu: "+m.nome);continue;}
      if(h.nome!==m.nome)prob.push("nome na estante "+JSON.stringify(h.nome)+" ≠ "+JSON.stringify(m.nome));
      let d;if(id===s.atual&&id===atual){d={historia:s.historia,pv:s.pv,forca:s.forca,nome:s.nome};}
      else{const f=h.ficha?JSON.parse(h.ficha):{};d={historia:f.historia||"",pv:f.pv==null?30:f.pv,forca:(f.attrs||{})["Força"]||0};}
      for(const k of["historia","pv","forca"])if(d[k]!==m[k])prob.push(m.nome+"."+k+" = "+JSON.stringify(d[k])+", esperado "+JSON.stringify(m[k]));
      if(d.nome!==undefined&&d.nome!==m.nome)prob.push("ficha aberta com nome "+JSON.stringify(d.nome)+" ≠ "+JSON.stringify(m.nome));
      const a=(s.portraits||{})[m.nome]||null;if(a!==m.arte)prob.push("arte de "+m.nome+": "+(a?a.slice(22,40):"nenhuma")+" ≠ "+(m.arte?m.arte.slice(22,40):"nenhuma"));
    }
    if(atual&&!s.portal&&s.atual===atual&&(s.portrait||null)!==M.get(atual).arte)prob.push("foto exibida de "+M.get(atual).nome+" errada: "+(s.portrait?s.portrait.slice(22,40):"nenhuma"));
    if(atual&&s.atual!==atual)prob.push("herói aberto mudou: "+s.atual+" ≠ "+atual);
    if(prob.length&&process.env.DBG)console.log("   estado:",JSON.stringify({atual:s.atual,nome:s.nome,portal:s.portal,hs:s.heroes.map(h=>h.id+"="+h.nome+(h.ficha?"*":""))}),"modelo:",JSON.stringify([...M].map(([id,m])=>id+"="+m.nome)),"aberto:",atual);
    if(prob.length){const r=await ev(()=>window.__rastro);throw new Error(onde+": "+prob.join(" | ")+"\n     rastro: "+JSON.stringify(r.slice(-6)));}
  };
  try{
    await abreApp();await ev(()=>window.__terramarInst.setState({titulo:false}));
    await A.criar();log.push("criar");
    for(let k=0;k<NA;k++){
      const a=sorteia();const r=await A[a]();log.push(a+(r?" ("+r+")":""));if(process.env.DBG)console.log("  ",a,r||"",JSON.stringify(await ev(()=>{const s=window.__terramarInst.state;return{nome:s.nome,ps:Object.keys(s.portraits||{}),hs:s.heroes.map(h=>h.nome)};})));
      if(a==="reabrir"){await confere("depois de reabrir");await A.continuar();}
      await confere("depois de "+a);
    }
    await A.reabrir();await confere("no fim");
    // abre cada herói e confere a ficha carregada
    for(const id of[...M.keys()]){await portal();const i=await idx(id);await ev(i=>window.__terramarInst.renderVals().heroCards[i].entrar(),i);await assenta(id);atual=id;await confere("abrindo "+M.get(id).nome);}
    const e=errosPg.concat(await ev(()=>window.__erros));if(e.length)throw new Error("erros de página: "+e.join(" | "));
    console.log("ok   semente "+semente+" ("+log.length+" ações, "+M.size+" heróis)");
  }catch(err){falhas++;console.log("FALHA semente "+semente+": "+err.message.slice(0,2600));console.log("     últimas ações: "+log.slice(-8).join(" → "));}
  await ctx.close();
 }
 await br.close();console.log(falhas?"FUZZ DADOS: "+falhas+" FALHA(S)":"FUZZ DADOS LIMPO");process.exit(falhas?1:0);
})();
