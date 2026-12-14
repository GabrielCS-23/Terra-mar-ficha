
/* ===== Recompensas na ficha (v4.18): pontos de XP para distribuir e a loja do comerciante ===== */
(function(root){
  "use strict";
  var $=function(id){ return document.getElementById(id); };
  function E(tag, cls, txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  var inst=function(){ return root.__terramarInst; }, cli=function(){ return root.__terramarCliente; };
  var MOEDAS=[["pristina","Pristina","❋","#c79bf0"],["septins","Septins","❈","#7fc4e8"],["pratania","Pratania","✧","#b9c6cf"]];

  function css(){
    if($("tmo-rcp-css")) return;
    var s=E("style"); s.id="tmo-rcp-css";
    s.textContent=[
      "#tmo-xpb,#tmo-ljb{all:unset;box-sizing:border-box;position:fixed;z-index:99987;display:none;align-items:center;gap:8px;cursor:pointer;padding:9px 16px;font:700 11.5px Cinzel,Georgia,serif;letter-spacing:.12em;text-transform:uppercase;border-radius:2px 14px 2px 14px;box-shadow:0 8px 24px #0009}",
      "#tmo-xpb{left:18px;bottom:var(--tmo-rcb,58px);color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border:1px solid #b98f47}",
      "#tmo-xpb.on,#tmo-ljb.on{display:flex}#tmo-xpb b{font-size:15px}#tmo-xpb:hover,#tmo-ljb:hover{filter:brightness(1.08)}#tmo-xpb:focus-visible,#tmo-ljb:focus-visible{outline:2px solid #fff}",
      "#tmo-xpb.novo{animation:tmo-xpP 1.1s ease 3}@keyframes tmo-xpP{50%{box-shadow:0 0 0 6px rgba(246,230,189,.35),0 0 30px rgba(216,180,106,.8)}}",
      "#tmo-ljb{left:18px;bottom:calc(var(--tmo-rcb,58px) + 48px);color:#f6e6bd;background:linear-gradient(180deg,rgba(27,68,104,.97),rgba(8,22,38,.97));border:1px solid #b98f47}",
      ".tmo-rcm{position:fixed;inset:0;z-index:99997;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(2,8,16,.62);backdrop-filter:blur(2px);animation:tmo-rcmF .2s ease}@keyframes tmo-rcmF{from{opacity:0}}",
      ".tmo-rcm .cx{position:relative;width:min(560px,100%);max-height:calc(100vh - 40px);overflow:auto;box-sizing:border-box;padding:24px 24px 20px;color:#e9eef5;background:linear-gradient(180deg,rgba(27,68,104,.99),rgba(8,22,38,.99));border:1px solid #b98f47;border-radius:2px 24px 2px 24px;box-shadow:0 24px 70px #000d;font:13px Saira,system-ui,sans-serif;animation:tmo-rcmI .3s cubic-bezier(.2,.9,.3,1.1)}@keyframes tmo-rcmI{from{opacity:0;transform:translateY(10px) scale(.97)}}",
      ".tmo-rcm.lj .cx{width:min(760px,100%)}",
      ".tmo-rcm small.k{display:block;font:700 10px Cinzel,Georgia,serif;letter-spacing:.24em;text-transform:uppercase;color:#b98f47}",
      ".tmo-rcm h4{margin:6px 0 4px;font:700 22px Cinzel,Georgia,serif;letter-spacing:.08em;color:#f6e6bd}.tmo-rcm p.s{margin:0 0 14px;color:#c9d6e4;line-height:1.5}",
      ".tmo-rcm .fx{all:unset;position:absolute;top:12px;right:14px;cursor:pointer;font-size:20px;color:#9db1c7;padding:4px 8px}.tmo-rcm .fx:hover{color:#fff}",
      ".tmo-rcm .rest{display:flex;align-items:baseline;gap:10px;margin:0 0 12px;padding:10px 14px;border:1px solid #2c4a6b;border-radius:2px 12px 2px 12px;background:rgba(0,0,0,.25)}.tmo-rcm .rest b{font:700 30px Cinzel,Georgia,serif;color:#ffe9b0}.tmo-rcm .rest span{color:#9db1c7}",
      ".tmo-rcm .rw{display:grid;grid-template-columns:1fr auto auto auto auto;gap:10px;align-items:center;padding:8px 10px;border-bottom:1px solid rgba(44,74,104,.7)}.tmo-rcm .rw:last-of-type{border-bottom:none}",
      ".tmo-rcm .rw .n b{display:block;font:700 13px Cinzel,Georgia,serif;letter-spacing:.06em;color:#f6e6bd}.tmo-rcm .rw .n small{display:block;font-size:11px;color:#9db1c7}",
      ".tmo-rcm .rw .v{font:700 13px Saira,sans-serif;color:#c9d6e4;min-width:92px;text-align:right}.tmo-rcm .rw .v em{font-style:normal;color:#6fd6a0}",
      ".tmo-rcm .rw .q{min-width:26px;text-align:center;font:700 15px Cinzel,Georgia,serif;color:#ffe9b0}",
      ".tmo-rcm .pm{all:unset;box-sizing:border-box;cursor:pointer;width:30px;height:30px;display:grid;place-items:center;font:700 16px Saira,sans-serif;color:#f6e6bd;background:#0d2136;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px}.tmo-rcm .pm:hover:not(:disabled){border-color:#d8b46a}.tmo-rcm .pm:disabled{opacity:.3;cursor:default}.tmo-rcm .pm:focus-visible{outline:2px solid #f6c453}",
      ".tmo-rcm .ac{display:flex;gap:10px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap;align-items:center}.tmo-rcm .ac .nt{flex:1 1 100%;font-size:11.5px;color:#9db1c7;text-align:right}",
      ".tmo-rcm .bt{all:unset;box-sizing:border-box;cursor:pointer;padding:11px 20px;font:700 11.5px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;border-radius:2px 12px 2px 12px}.tmo-rcm .bt:focus-visible{outline:2px solid #fff}",
      ".tmo-rcm .bt.g{color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border:1px solid #b98f47}.tmo-rcm .bt.g:disabled{opacity:.4;cursor:default}.tmo-rcm .bt.s{color:#c9d6e4;border:1px solid #2c4a6b;background:#0d2136}.tmo-rcm .bt:hover:not(:disabled){filter:brightness(1.08)}",
      ".tmo-rcm .trv{margin:0 0 12px;padding:8px 12px;border-left:3px solid #ff6b7f;background:rgba(255,107,127,.08);color:#ffb3bf;font-size:12px}",
      ".tmo-rcm .bol{display:flex;gap:14px;flex-wrap:wrap;margin:0 0 14px;padding:10px 14px;border:1px solid #2c4a6b;border-radius:2px 12px 2px 12px;background:rgba(0,0,0,.25)}.tmo-rcm .bol span{font:700 14px Saira,sans-serif}.tmo-rcm .bol em{font-style:normal;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#9db1c7;align-self:center}",
      ".tmo-rcm .lji{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}",
      ".tmo-rcm .it{display:flex;flex-direction:column;gap:7px;padding:12px;border:1px solid #2c4a6b;border-top:3px solid #d8b46a;border-radius:2px 16px 2px 16px;background:rgba(6,18,31,.6)}",
      ".tmo-rcm .it .tp{display:flex;gap:10px;align-items:center}.tmo-rcm .it .av{width:46px;height:46px;flex:none;display:grid;place-items:center;border:1px solid #b98f47;border-radius:2px 10px 2px 10px;background:#0d2136 center/cover no-repeat;font:700 18px Cinzel,Georgia,serif;color:#f6e6bd}",
      ".tmo-rcm .it b.nm{display:block;font:700 13.5px Cinzel,Georgia,serif;letter-spacing:.05em;color:#f6e6bd}.tmo-rcm .it small{display:block;font-size:11px;color:#9db1c7}",
      ".tmo-rcm .it .ds{font-size:12px;color:#c9d6e4;line-height:1.45}.tmo-rcm .it .pr{display:flex;gap:10px;flex-wrap:wrap;font:700 13px Saira,sans-serif}",
      ".tmo-rcm .it .cp{display:flex;gap:6px;align-items:center;margin-top:auto}.tmo-rcm .it .cp input{width:52px;box-sizing:border-box;padding:7px;background:#06121f;color:#e9eef5;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;font:13px Saira,sans-serif;text-align:center}",
      ".tmo-rcm .it .cp .bt{flex:1;text-align:center;padding:9px 10px}.tmo-rcm .it .fl{font-size:11px;color:#ff9aa8}.tmo-rcm .it.esg{opacity:.55}",
      ".tmo-rcm .vz{padding:20px;text-align:center;color:#9db1c7}",
      "@media (prefers-reduced-motion:reduce){.tmo-rcm,.tmo-rcm .cx,#tmo-xpb.novo{animation:none}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  function modal(cls, rot){
    fecha(); css();
    var m=E("div","tmo-rcm "+cls); m.id="tmo-rcm"; m.setAttribute("role","dialog"); m.setAttribute("aria-modal","true"); m.setAttribute("aria-label",rot);
    var cx=E("div","cx"); m.appendChild(cx);
    var fx=E("button","fx","×"); fx.type="button"; fx.setAttribute("aria-label","Fechar"); fx.onclick=fecha; cx.appendChild(fx);
    m.addEventListener("mousedown", function(e){ if(e.target===m) fecha(); });
    // teclas dentro da janela não chegam aos atalhos da ficha (D, T, 1–9…)
    m.addEventListener("keydown", function(e){ e.stopPropagation(); if(e.key==="Escape"){ e.preventDefault(); fecha(); } });
    document.body.appendChild(m);
    return cx;
  }
  function fecha(){ var m=$("tmo-rcm"); if(m) m.remove(); }
  // com a janela aberta e o foco fora dela: Esc fecha, Tab volta para a janela, o resto não dispara atalhos
  document.addEventListener("keydown", function(e){
    var m=$("tmo-rcm"); if(!m || m.contains(document.activeElement)) return;
    e.stopImmediatePropagation(); e.stopPropagation();
    if(e.key==="Escape"){ e.preventDefault(); fecha(); }
    else if(e.key==="Tab"){ e.preventDefault(); var b=m.querySelector("button:not(:disabled),input"); if(b) b.focus(); }
  }, true);
  function souJogador(){ var C=cli(); return !C || C.estado!=="online" || C.papel!=="mestre"; }

  // ---------- distribuir pontos ----------
  function abrirXp(){
    var I=inst(); if(!I) return;
    var s=I.state, tot=s.xpPend|0; if(tot<=0) return;
    var C=cli(), travada = C && C.estado==="online" && C.papel==="jogador" && C.travada;
    var cx=modal("xp","Distribuir pontos de XP");
    cx.appendChild(E("small","k","Pontos de XP"));
    cx.appendChild(E("h4",null,"Distribuir pontos"));
    cx.appendChild(E("p","s","1 ponto vale +1 num atributo, +5 de PV máximo ou +5 de PA máximo. O que sobrar fica guardado para depois."));
    if(travada) cx.appendChild(E("div","trv","Sua ficha está travada pelo mestre durante o combate. Dá para distribuir quando ele destravar."));
    var rest=E("div","rest"), rb=E("b"), rs=E("span"); rest.appendChild(rb); rest.appendChild(rs); cx.appendChild(rest);
    var gasto={}, linhas=[];
    var alvos=Object.keys(s.attrs||{}).map(function(k){ return { k:"a:"+k, nome:k, dica:"modificador +"+Math.floor((s.attrs[k]||0)/5)+" · +1 a cada 5 pontos", atual:function(){ return s.attrs[k]; }, passo:1, mod:true }; });
    alvos.push({ k:"pv", nome:"PV máximo", dica:"+5 de PV por ponto", atual:function(){ return s.pvMax; }, passo:5 });
    alvos.push({ k:"pa", nome:"PA máximo", dica:"+5 de PA por ponto", atual:function(){ return s.paMax; }, passo:5 });
    var lista=E("div"); cx.appendChild(lista);
    function usados(){ return Object.keys(gasto).reduce(function(a,k){ return a+gasto[k]; },0); }
    alvos.forEach(function(a){
      gasto[a.k]=0;
      var r=E("div","rw"), n=E("div","n"); n.appendChild(E("b",null,a.nome)); n.appendChild(E("small",null,a.dica)); r.appendChild(n);
      var v=E("div","v"), mn=E("button","pm","−"), q=E("span","q","0"), mx=E("button","pm","+");
      mn.type="button"; mx.type="button"; mn.setAttribute("aria-label","Tirar um ponto de "+a.nome); mx.setAttribute("aria-label","Pôr um ponto em "+a.nome);
      mn.onclick=function(){ if(gasto[a.k]>0){ gasto[a.k]--; pinta(); } };
      mx.onclick=function(){ if(usados()<tot){ gasto[a.k]++; pinta(); } };
      r.appendChild(v); r.appendChild(mn); r.appendChild(q); r.appendChild(mx); lista.appendChild(r);
      linhas.push({ a:a, v:v, q:q, mn:mn, mx:mx });
    });
    var ac=E("div","ac"), nt=E("span","nt"), gu=E("button","bt s","Guardar para depois"), ok=E("button","bt g","Confirmar");
    gu.type="button"; ok.type="button"; ac.appendChild(nt); ac.appendChild(gu); ac.appendChild(ok); cx.appendChild(ac);
    function pinta(){
      var u=usados(), sobra=tot-u;
      rb.textContent=String(sobra); rs.textContent = sobra===1 ? "ponto para distribuir" : "pontos para distribuir";
      linhas.forEach(function(l){
        var g=gasto[l.a.k], at=l.a.atual(), nv=at+g*l.a.passo; l.q.textContent=String(g);
        l.v.textContent=""; l.v.appendChild(document.createTextNode(String(at)));
        if(g){ l.v.appendChild(document.createTextNode(" → ")); l.v.appendChild(E("em",null,String(nv))); }
        if(l.a.mod && g){ var m0=Math.floor(at/5), m1=Math.floor(nv/5); if(m1>m0){ l.v.appendChild(E("em",null," (mod +"+m1+")")); } }
        l.mn.disabled=!g; l.mx.disabled=sobra<=0;
      });
      ok.disabled = !u || travada;
      nt.textContent = u ? (sobra ? sobra+" ficará guardado." : "Todos os pontos serão usados.") : "A cada 5 pontos num atributo, +1 no modificador.";
    }
    gu.onclick=fecha;
    ok.onclick=function(){
      var u=usados(); if(!u || travada) return;
      var I2=inst(), st=I2.state, partes=[];
      if(((st.xpPend|0))<u){ fecha(); return; }
      var attrs=Object.assign({}, st.attrs);
      alvos.forEach(function(a){ var g=gasto[a.k]; if(!g || !a.mod) return; var k=a.k.slice(2); attrs[k]=Math.min(5000,(attrs[k]||0)+g); partes.push("+"+g+" "+k); });
      var dpv=gasto.pv*5, dpa=gasto.pa*5;
      if(dpv) partes.push("+"+dpv+" PV máx"); if(dpa) partes.push("+"+dpa+" PA máx");
      I2.setState(function(s2){ return { attrs:attrs, pvMax:Math.min(9999,s2.pvMax+dpv), pv:Math.min(9999,s2.pv+dpv), paMax:Math.min(9999,s2.paMax+dpa), pa:Math.min(9999,s2.pa+dpa), xpPend:Math.max(0,(s2.xpPend|0)-u) }; });
      setTimeout(function(){ try{ I2.syncFields && I2.syncFields(true); }catch(e){} }, 30);
      var txt=partes.join(", ");
      try{ I2.say("Pontos distribuídos: "+txt+"."); }catch(e){}
      var C2=cli(); if(C2 && C2.distribuiu) C2.distribuiu(txt);
      fecha(); pintaBotoes();
    };
    pinta();
    setTimeout(function(){ var b=cx.querySelector(".pm:not(:disabled)"); if(b) b.focus(); }, 40);
  }

  // ---------- loja ----------
  function abrirLoja(){
    var C=cli(), I=inst(); if(!C || !I || !C.loja || !C.loja.aberta) return;
    var cx=modal("lj","Loja"), L=C.loja;
    cx.appendChild(E("small","k","Loja aberta pelo mestre"));
    cx.appendChild(E("h4",null,L.nome||"Loja do comerciante"));
    var bol=E("div","bol"); cx.appendChild(bol);
    var grade=E("div","lji"); cx.appendChild(grade);
    var qtd={};
    function pinta(){
      L=(cli()&&cli().loja)||L; var b=(inst().state.bolsa)||{};
      bol.textContent=""; bol.appendChild(E("em",null,"Sua carteira"));
      MOEDAS.forEach(function(m){ var s=E("span",null,m[2]+" "+(b[m[0]]||0)); s.style.color=m[3]; s.title=m[1]; bol.appendChild(s); });
      grade.textContent="";
      if(!L.itens.length){ grade.appendChild(E("div","vz","A loja está vazia por enquanto.")); return; }
      L.itens.forEach(function(it){
        var esg = it.est!=null && it.est<=0, q=qtd[it.id]||1;
        var c=E("div","it"+(esg?" esg":"")), tp=E("div","tp"), av=E("span","av"); if(it.img) av.style.backgroundImage="url("+it.img+")"; else av.textContent=it.nome.charAt(0).toUpperCase(); tp.appendChild(av);
        var tx=E("div"); tx.appendChild(E("b","nm",it.nome+(it.qtd>1?" ×"+it.qtd:""))); tx.appendChild(E("small",null,"Peso "+it.peso+(it.est!=null?" · "+(esg?"esgotado":"restam "+it.est):""))); tp.appendChild(tx); c.appendChild(tp);
        if(it.desc) c.appendChild(E("div","ds",it.desc));
        var pr=E("div","pr"), algum=false; MOEDAS.forEach(function(m){ var v=it.preco&&it.preco[m[0]]; if(v){ algum=true; var s=E("span",null,m[2]+" "+v); s.style.color=m[3]; s.title=m[1]; pr.appendChild(s); } }); if(!algum) pr.appendChild(E("span",null,"de graça")); c.appendChild(pr);
        var falta=MOEDAS.filter(function(m){ return ((it.preco&&it.preco[m[0]])||0)*q > (b[m[0]]||0); });
        var cp=E("div","cp"), qi=E("input"); qi.type="number"; qi.min="1"; qi.max=String(it.est!=null?Math.max(1,Math.min(20,it.est)):20); qi.value=String(q); qi.setAttribute("aria-label","Quantas de "+it.nome);
        qi.oninput=function(){ qtd[it.id]=Math.max(1,Math.min(20,parseInt(qi.value,10)||1)); clearTimeout(qi._t); qi._t=setTimeout(pinta, 350); };
        var bc=E("button","bt g",esg?"Esgotado":"Comprar"); bc.type="button"; bc.disabled=esg || falta.length>0;
        bc.onclick=function(){ C.comprar(it.id, qtd[it.id]||1); bc.disabled=true; bc.textContent="…"; };
        cp.appendChild(qi); cp.appendChild(bc); c.appendChild(cp);
        if(!esg && falta.length) c.appendChild(E("div","fl","Faltam "+falta.map(function(m){ return (((it.preco[m[0]]||0)*q)-(b[m[0]]||0))+" "+m[1]; }).join(", ")));
        grade.appendChild(c);
      });
    }
    pinta();
    cx._pinta=pinta;
  }

  // ---------- botões na ficha ----------
  var sigB="", ultXp=0;
  function pintaBotoes(){
    var I=inst(), C=cli(); if(!I || !I.state || !document.body) return;
    css();
    var xb=$("tmo-xpb"); if(!xb){ xb=E("button"); xb.id="tmo-xpb"; xb.type="button"; xb.onclick=abrirXp; document.body.appendChild(xb); }
    var lb=$("tmo-ljb"); if(!lb){ lb=E("button"); lb.id="tmo-ljb"; lb.type="button"; lb.onclick=abrirLoja; document.body.appendChild(lb); }
    var s=I.state, xp=s.xpPend|0, fora = s.titulo || s.portal;
    var mostraXp = xp>0 && souJogador() && !fora;
    var loja = C && C.estado==="online" && C.papel==="jogador" && C.loja && C.loja.aberta && !fora;
    var sig=[mostraXp?xp:0, loja?(C.loja.nome+"|"+C.loja.itens.length):""].join("§");
    if(sig!==sigB){
      sigB=sig;
      xb.classList.toggle("on", mostraXp);
      if(mostraXp){ xb.textContent=""; xb.appendChild(document.createTextNode("✦ ")); xb.appendChild(E("b",null,String(xp))); xb.appendChild(document.createTextNode(xp===1?" ponto para distribuir":" pontos para distribuir")); xb.setAttribute("aria-label",xp+(xp===1?" ponto de XP para distribuir":" pontos de XP para distribuir")); }
      if(mostraXp && xp>ultXp){ xb.classList.remove("novo"); void xb.offsetWidth; xb.classList.add("novo"); }
      ultXp = mostraXp ? xp : 0;
      lb.classList.toggle("on", !!loja);
      if(loja){ lb.textContent="🛒 "+(C.loja.nome||"Loja"); lb.title="Abrir a loja"; }
    }
    // acima do botão Mesa e do relógio (canto de baixo), quando estão na tela
    var mb=$("tmo-b"), base=58;
    if(mb && mb.getClientRects().length){ var r=mb.getBoundingClientRect(); if(r.height) base=Math.max(base, Math.round(window.innerHeight-r.top+10)); }
    document.documentElement.style.setProperty("--tmo-rcb", base+"px");
    lb.style.bottom = mostraXp ? "" : base+"px";
    var m=$("tmo-rcm");
    if(m && m.classList.contains("lj") && !loja) fecha();
  }
  setInterval(pintaBotoes, 600);
  root.__terramarRecomp = {
    abrirXp:abrirXp, abrirLoja:abrirLoja, pinta:pintaBotoes,
    aoGanhar:function(m){ setTimeout(pintaBotoes, 300); },
    aoComprar:function(m){ setTimeout(function(){ var mm=$("tmo-rcm"); if(mm && mm.classList.contains("lj")){ var cx=mm.querySelector(".cx"); if(cx && cx._pinta) cx._pinta(); } }, 500); }
  };
  // a loja aberta acompanha mudanças de estoque e de itens
  var sigL="";
  setInterval(function(){ var C=cli(), mm=$("tmo-rcm"); if(!C || !mm || !mm.classList.contains("lj")) return; var s=JSON.stringify(C.loja)+JSON.stringify((inst()&&inst().state.bolsa)||{}); if(s!==sigL){ sigL=s; var cx=mm.querySelector(".cx"); if(cx && cx._pinta && !(document.activeElement && document.activeElement.tagName==="INPUT" && mm.contains(document.activeElement))) cx._pinta(); } }, 700);
})(window);
