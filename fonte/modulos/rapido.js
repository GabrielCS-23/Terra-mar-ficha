/* Terra-Mar · atalhos de combate dentro da janela da mesa (v4.6).
 * 1) Aba "Meu combate": rolar dano do tipo, desvio, ajustar PV/PA, parry e bônus de tipo sem sair do chat.
 * 2) Botão de dados do chat, com vantagem e desvantagem. */
;(function(root){
  "use strict";
  if(typeof document==="undefined") return;
  function inst(){ return root.__terramarInst; }
  function cli(){ return root.__terramarCliente; }
  function E(tag, cls, txt){ var e = document.createElement(tag); if(cls) e.className = cls; if(txt!=null) e.textContent = txt; return e; }
  function aviso(t){ try{ root.__terramarAviso && root.__terramarAviso(t); }catch(e){} }
  function travada(){ return !!root.__terramarTravada; }

  function css(){
    if(document.getElementById("tmr-css")) return;
    var s = E("style"); s.id = "tmr-css";
    s.textContent = [
      ".tmr,.tmu{scrollbar-width:none;-ms-overflow-style:none}.tmr::-webkit-scrollbar,.tmu::-webkit-scrollbar{display:none;width:0;height:0}",
      ".tmr{display:flex;flex-direction:column;gap:12px;padding:14px;overflow-y:auto;height:100%;box-sizing:border-box;font:500 13px Saira,system-ui,sans-serif;color:#eaf1f8}",
      ".tmr>*{flex-shrink:0}",
      ".tmr .hero{display:flex;align-items:center;gap:12px;padding:12px 14px;background:linear-gradient(120deg,rgba(216,180,106,.2),rgba(23,57,90,.55));border:1px solid #b98f47;border-radius:2px 18px 2px 18px;position:relative;overflow:hidden}",
      ".tmr .hero::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(246,230,189,.12) 50%,transparent 65%);transform:translateX(-120%);animation:tmrShine 5s ease-in-out infinite}",
      "@keyframes tmrShine{0%,70%{transform:translateX(-120%)}100%{transform:translateX(120%)}}",
      ".tmr .hero .rh{width:38px;height:38px;flex:none;transform:rotate(45deg);border:1px solid #d8b46a;background:rgba(6,18,31,.6);display:grid;place-items:center;margin:3px}.tmr .hero .rh b{transform:rotate(-45deg);font:700 15px Cinzel,Georgia,serif;color:#f6e6bd}",
      ".tmr .nm{min-width:0;flex:1;font:700 16px Cinzel,Georgia,serif;letter-spacing:.06em;color:#f6e6bd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tmr .nm small{display:block;font:600 11px Saira,system-ui,sans-serif;letter-spacing:.04em;color:#9db1c7;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".tmr .cd{padding:12px 13px 13px;background:rgba(255,255,255,.04);border:1px solid rgba(216,180,106,.3);border-radius:2px 16px 2px 16px;display:flex;flex-direction:column;gap:10px;transition:border-color .25s,background .25s;animation:tmrUp .38s cubic-bezier(.2,.9,.3,1.05) both}",
      ".tmr .cd:hover{border-color:rgba(216,180,106,.55);background:rgba(255,255,255,.055)}",
      ".tmr>.cd:nth-of-type(2){animation-delay:.05s}.tmr>.cd:nth-of-type(3){animation-delay:.1s}.tmr>.cd:nth-of-type(4){animation-delay:.15s}",
      "@keyframes tmrUp{from{opacity:0;transform:translateY(12px)}}",
      ".tmr .ch{display:flex;align-items:center;gap:9px}.tmr .ch i{width:8px;height:8px;transform:rotate(45deg);background:#d8b46a;flex:none;box-shadow:0 0 8px rgba(216,180,106,.6)}",
      ".tmr h5{margin:0;font:700 12px Cinzel,Georgia,serif;letter-spacing:.18em;text-transform:uppercase;color:#f6e6bd}.tmr .ch small{margin-left:auto;font-size:10.5px;color:#7f97b0;text-align:right}",
      ".tmr .mt{display:flex;flex-direction:column;gap:6px}.tmr .mh{display:flex;align-items:baseline;gap:8px}.tmr .mh em{font:700 11px Cinzel,Georgia,serif;font-style:normal;letter-spacing:.16em;color:#9db1c7}.tmr .mh b{margin-left:auto;font:700 20px Cinzel,Georgia,serif;color:#f6e6bd;font-variant-numeric:tabular-nums}.tmr .mh b span{font:600 12px Saira,system-ui,sans-serif;color:#7f97b0}",
      ".tmr .bar{position:relative;height:14px;background:#06121f;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;overflow:hidden}.tmr .bar i{position:absolute;left:0;top:0;bottom:0;transition:width .55s cubic-bezier(.3,.8,.3,1);border-radius:inherit}",
      ".tmr .bar i::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.28),transparent 55%)}",
      ".tmr .bar.pv i{background:linear-gradient(90deg,#c0364b,#ff7d8f)}.tmr .bar.pa i{background:linear-gradient(90deg,#2e8fb8,#6fd0ee)}.tmr .bar.bx i{animation:tmrPulse 1s ease-in-out infinite}@keyframes tmrPulse{50%{filter:brightness(.6)}}",
      ".tmr .bar.dano{animation:tmrDn .55s}.tmr .bar.cura{animation:tmrCr .55s}@keyframes tmrDn{0%,35%{box-shadow:0 0 12px 2px rgba(255,90,110,.9)}}@keyframes tmrCr{0%,35%{box-shadow:0 0 12px 2px rgba(111,214,160,.9)}}",
      ".tmr .st{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}",
      ".tmr button.q{all:unset;box-sizing:border-box;cursor:pointer;padding:7px 9px;min-width:38px;text-align:center;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;background:#0d2136;color:#eaf1f8;font:700 12px Saira,system-ui,sans-serif;transition:background .18s,border-color .18s,transform .12s,box-shadow .18s,color .18s}",
      ".tmr button.q:hover{background:#17395a;border-color:#b98f47;color:#f6e6bd;transform:translateY(-1px);box-shadow:0 4px 10px rgba(0,0,0,.35)}.tmr button.q:active{transform:scale(.94);box-shadow:none}.tmr button:focus-visible{outline:2px solid #f6c453;outline-offset:1px}",
      ".tmr button.q.d{color:#ffb3bf;border-color:rgba(217,72,95,.55)}.tmr button.q.d:hover{background:#4a1a26;border-color:#e0566e;color:#fff}.tmr button.q.c{color:#a7efc5;border-color:rgba(90,200,120,.55)}.tmr button.q.c:hover{background:#12402b;border-color:#4fd18b;color:#fff}",
      ".tmr button.q.g{color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border-color:#f6e6bd;font-family:Cinzel,Georgia,serif;letter-spacing:.1em;text-transform:uppercase;font-size:11px}.tmr button.q.g:hover{filter:brightness(1.08);color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a)}",
      ".tmr button.q[disabled]{opacity:.35;cursor:not-allowed;transform:none;box-shadow:none}",
      ".tmr .cu{display:grid;grid-template-columns:78px repeat(4,1fr);gap:6px;align-items:stretch}.tmr .cu input{min-width:0;width:100%;box-sizing:border-box;background:#06121f;color:#f6e6bd;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;padding:6px 8px;font:700 14px Saira,system-ui,sans-serif;text-align:center;outline:none;transition:border-color .18s,box-shadow .18s}.tmr .cu input:focus{border-color:#d8b46a;box-shadow:0 0 0 3px rgba(216,180,106,.18)}",
      ".tmr .at{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}",
      ".tmr .at button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:3px;padding:10px 11px;border:1px solid rgba(216,180,106,.4);border-radius:2px 12px 2px 12px;background:linear-gradient(120deg,rgba(216,180,106,.14),rgba(6,18,31,.55));transition:transform .15s,background .2s,border-color .2s,box-shadow .2s;animation:tmrUp .3s ease both;position:relative;overflow:hidden}",
      ".tmr .at button:hover{background:linear-gradient(120deg,rgba(216,180,106,.3),rgba(23,57,90,.6));border-color:#d8b46a;transform:translateY(-2px);box-shadow:0 6px 14px rgba(0,0,0,.4)}.tmr .at button:active{transform:scale(.96)}",
      ".tmr .at button:focus-visible{outline:2px solid #f6c453}.tmr .at b{font:700 12px Cinzel,Georgia,serif;letter-spacing:.08em;color:#f6e6bd}.tmr .at span{font:600 11.5px Saira,system-ui,sans-serif;color:#c9d6e4}",
      ".tmr .at button::after{content:'';position:absolute;right:-18px;top:-18px;width:36px;height:36px;transform:rotate(45deg);background:rgba(216,180,106,.12);transition:background .2s}.tmr .at button:hover::after{background:rgba(216,180,106,.3)}",
      ".tmr .vz{font-size:12px;color:#7f97b0;padding:6px 2px}",
      ".tmr .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.tmr .row>.q{flex:1 1 130px}",
      ".tmr .pr{display:flex;align-items:center;gap:10px;padding:9px 11px;background:rgba(6,18,31,.55);border:1px solid #2c4a6b;border-radius:2px 10px 2px 10px}.tmr .pr>span:first-child{font:700 11px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#9db1c7}.tmr .pr .q{margin-left:auto}.tmr .pr .q+.q{margin-left:0}",
      ".tmr .pp{display:flex;gap:7px;align-items:center}.tmr .pp i{display:block;width:15px;height:15px;transform:rotate(45deg);border:1px solid #d8b46a;background:#d8b46a;cursor:pointer;box-shadow:0 0 8px rgba(216,180,106,.55);transition:background .25s,box-shadow .25s,transform .25s cubic-bezier(.3,1.6,.4,1)}.tmr .pp i:hover{transform:rotate(45deg) scale(1.2)}.tmr .pp i.u{background:transparent;box-shadow:none}.tmr .pp small{color:#7f97b0}",
      ".tmr .sw{all:unset;cursor:pointer;display:flex;align-items:center;gap:11px;padding:9px 11px;background:rgba(6,18,31,.55);border:1px solid #2c4a6b;border-radius:2px 10px 2px 10px;font:600 12px Saira,system-ui,sans-serif;color:#c9d6e4;transition:border-color .2s,background .2s}.tmr .sw:hover{border-color:#b98f47}.tmr .sw[disabled]{opacity:.4;cursor:not-allowed}",
      ".tmr .sw u{flex:none;display:inline-block;width:38px;height:20px;border-radius:10px;border:1px solid #b98f47;position:relative;background:#06121f;text-decoration:none;transition:background .25s}",
      ".tmr .sw u::after{content:\"\";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#8aa0b8;transition:left .25s cubic-bezier(.3,1.4,.4,1),background .25s}.tmr .sw[aria-pressed=true]{border-color:#d8b46a;background:rgba(216,180,106,.1)}.tmr .sw[aria-pressed=true] u{background:#5c4a1f}.tmr .sw[aria-pressed=true] u::after{left:20px;background:#f6e6bd}",
      ".tmr .sw span{line-height:1.35}.tmr .sw span small{display:block;color:#7f97b0;font-size:10.5px}",
      ".tmr .tr{color:#ffb3bf;font-size:12px;padding:9px 11px;border:1px solid rgba(217,72,95,.5);border-radius:2px 10px 2px 10px;background:rgba(217,72,95,.1);animation:tmrUp .3s ease both}",
      // dados do chat
      ".tmo-in{position:relative}.tmo-in .dv{all:unset;cursor:pointer;flex:0 0 auto;padding:0 11px;font-size:18px;display:flex;align-items:center;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;background:#0d2136;transition:background .18s,border-color .18s,transform .15s}.tmo-in .dv:hover,.tmo-in .dv[aria-expanded=true]{background:#17395a;border-color:#d8b46a}.tmo-in .dv:active{transform:scale(.92) rotate(-12deg)}.tmo-in .dv[aria-expanded=true]{transform:rotate(-8deg)}",
      ".tmr-dd{position:absolute;left:8px;right:8px;bottom:calc(100% + 8px);z-index:5;padding:13px;background:linear-gradient(180deg,#0f2842,#08162a);border:1px solid #b98f47;border-radius:2px 16px 2px 16px;box-shadow:0 -12px 34px rgba(0,0,0,.6);display:flex;flex-direction:column;gap:11px;transform-origin:bottom left;animation:tmrIn .22s cubic-bezier(.2,.9,.3,1.1);color:#eaf1f8;font:500 12px Saira,system-ui,sans-serif}",
      "@keyframes tmrIn{from{opacity:0;transform:translateY(10px) scale(.95)}to{opacity:1;transform:none}}",
      ".tmr-dd .ds{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}",
      ".tmr-dd .ds button{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;padding:10px 0;border:1px solid rgba(216,180,106,.5);border-radius:2px 8px 2px 8px;background:rgba(216,180,106,.1);font:700 13px Cinzel,Georgia,serif;color:#f6e6bd;transition:transform .12s,background .18s,box-shadow .18s}",
      ".tmr-dd .ds button:hover{background:rgba(216,180,106,.3);transform:translateY(-2px);box-shadow:0 5px 12px rgba(0,0,0,.4)}.tmr-dd .ds button:active{transform:scale(.9)}.tmr-dd button:focus-visible{outline:2px solid #f6c453}",
      ".tmr-dd .rw{display:flex;gap:14px;align-items:center;flex-wrap:wrap;font:600 12px Saira,system-ui,sans-serif;color:#9db1c7}",
      ".tmr-dd .stp{display:inline-flex;align-items:center;gap:5px}.tmr-dd .stp button{all:unset;cursor:pointer;width:26px;height:26px;text-align:center;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;background:#0d2136;font:700 14px/26px Saira,system-ui,sans-serif;color:#f6e6bd;transition:background .15s,transform .12s}.tmr-dd .stp button:hover{background:#17395a}.tmr-dd .stp button:active{transform:scale(.88)}.tmr-dd .stp b{min-width:32px;text-align:center;color:#f6e6bd;font:700 14px Cinzel,Georgia,serif}",
      ".tmr-dd .md{display:flex;border-radius:2px 10px 2px 10px;overflow:hidden;border:1px solid #2c4a6b}.tmr-dd .md button{all:unset;flex:1;text-align:center;cursor:pointer;padding:8px 6px;font:700 10.5px Cinzel,Georgia,serif;letter-spacing:.08em;text-transform:uppercase;color:#9db1c7;background:#0d2136;transition:background .2s,color .2s}.tmr-dd .md button+button{border-left:1px solid #2c4a6b}.tmr-dd .md button:hover{color:#f6e6bd}.tmr-dd .md button[aria-pressed=true]{background:linear-gradient(180deg,#f6e6bd,#d8b46a);color:#0d2136}",
      ".tmr-dd small{color:#7f97b0;font-size:10.5px;line-height:1.45}",
      "@media (prefers-reduced-motion:reduce){.tmr *,.tmr-dd,.tmr-dd *{animation:none!important;transition:none!important}}"
    ].join("\n");
    document.head.appendChild(s);
  }

  // ---------- Meu combate ----------
  var R = {};
  function corpo(body){
    css(); R = { qtd:5 };
    var r = E("div","tmr"); r.id = "tmo-rp"; R.raiz = r; body.appendChild(r);
    var hero = E("div","hero"), rh = E("div","rh"); R.ini = E("b"); rh.appendChild(R.ini); hero.appendChild(rh);
    R.nome = E("div","nm"); hero.appendChild(R.nome); r.appendChild(hero);
    function cartao(tit, dica){
      var c = E("section","cd"), h = E("div","ch"); h.appendChild(E("i")); h.appendChild(E("h5",null,tit));
      if(dica) h.appendChild(E("small",null,dica));
      c.appendChild(h); r.appendChild(c); return c;
    }
    function medidor(c, k, rot){
      var m = E("div","mt"), mh = E("div","mh"), em = E("em",null,rot), num = E("b"), vs = E("span");
      mh.appendChild(em); mh.appendChild(num);
      var b = E("div","bar "+k), f = E("i"); b.appendChild(f); m.appendChild(mh); m.appendChild(b); c.appendChild(m);
      R[k] = { f:f, n:num, s:vs, bar:b, ult:null };
      var st = E("div","st");
      [[-10,"d"],[-5,"d"],[-1,"d"],[1,"c"],[5,"c"],[10,"c"]].forEach(function(x){
        var bt = E("button","q "+x[1],(x[0]>0?"+":"\u2212")+Math.abs(x[0])); bt.title = (k==="pv" ? (x[0]<0?"Dano":"Cura") : (x[0]<0?"Gastar PA":"Recuperar PA"));
        bt.onclick = function(){ ajusta(k, x[0]); }; st.appendChild(bt);
      });
      c.appendChild(st); R[k].bts = st;
    }
    var vida = cartao("Vida e Armadura","toque para somar ou tirar");
    medidor(vida,"pv","VIDA \u00b7 PV"); medidor(vida,"pa","ARMADURA \u00b7 PA");
    var cu = E("div","cu"); var inp = E("input"); inp.type = "number"; inp.min = 1; inp.max = 9999; inp.value = 5; inp.setAttribute("aria-label","Valor personalizado");
    R.inp = inp; cu.appendChild(inp);
    [["\u2212 PV","pv",-1,"d"],["+ PV","pv",1,"c"],["\u2212 PA","pa",-1,"d"],["+ PA","pa",1,"c"]].forEach(function(x){
      var bt = E("button","q "+x[3],x[0]); bt.onclick = function(){ var n = Math.max(1, Math.min(9999, parseInt(inp.value,10)||0)); if(n) ajusta(x[1], x[2]*n); }; cu.appendChild(bt); (R.cust = R.cust||[]).push(bt);
    });
    vida.appendChild(E("small","vz","Outro valor: digite e escolha PV ou PA."));
    vida.appendChild(cu);
    var atk = cartao("Ataque","rola o dano do tipo");
    R.at = E("div","at"); atk.appendChild(R.at);
    var sw = E("button","sw"); sw.setAttribute("aria-pressed","true"); sw.appendChild(E("u")); R.swt = E("span"); sw.appendChild(R.swt);
    sw.onclick = function(){ var i = inst(); if(!i || travada()) return; i.setState({ bonusTipo:!i.state.bonusTipo }); pinta(); };
    R.sw = sw; atk.appendChild(sw);
    var def = cartao("Defesa e Iniciativa");
    var df = E("div","row"); var dv = E("button","q g","Rolar desvio"); R.dv = dv; dv.onclick = function(){ var i = inst(); if(i) i.rolarDesvioRapido(); }; df.appendChild(dv);
    var ini = E("button","q g","Iniciativa"); ini.onclick = function(){ var i = inst(); if(i) i.rollNamed("Iniciativa",20,Math.floor((i.state.attrs["Destreza"]||0)/5)); }; df.appendChild(ini);
    def.appendChild(df);
    var pr = E("div","pr"); pr.appendChild(E("span",null,"Parry")); R.pp = E("span","pp"); pr.appendChild(R.pp);
    R.pu = E("button","q","Usar parry"); R.pu.onclick = function(){ var i = inst(); if(!i || travada()) return; var s = i.state; if(s.parryUsed>=s.parryMax){ aviso("Sem parry dispon\u00edvel."); return; } i.setState({ parryUsed:s.parryUsed+1 }); aviso("Parry usado."); pinta(); };
    pr.appendChild(R.pu);
    R.pr = E("button","q","Restaurar"); R.pr.onclick = function(){ var i = inst(); if(!i || travada()) return; i.setState({ parryUsed:0 }); pinta(); }; pr.appendChild(R.pr);
    def.appendChild(pr);
    var dds = cartao("Regras dos dados","desligue se um item anular");
    function chave(rot, sub, campo, msgOn, msgOff){
      var b = E("button","sw"); b.setAttribute("aria-pressed","true"); b.appendChild(E("u")); var sp = E("span"); b.appendChild(sp);
      b.onclick = function(){ var i = inst(); if(!i || travada()) return; var v = !i.state[campo]; var o = {}; o[campo] = v; i.setState(o); aviso(v ? msgOff : msgOn); pinta(); };
      b._rot = rot; b._sub = sub; b._campo = campo; b._sp = sp; dds.appendChild(b); (R.chaves = R.chaves||[]).push(b);
    }
    chave("Falha cr\u00edtica","1 no d20 e dados todos em 1 (meio dano)","semFalhaCrit","Falha cr\u00edtica ligada.","Falha cr\u00edtica desligada.");
    chave("Cr\u00edtico","20 no d20 e dados todos no m\u00e1ximo (dano dobrado)","semCrit","Cr\u00edtico ligado.","Cr\u00edtico desligado.");
    var fim = E("button","q d","Fim de combate (restaura PA e parry)"); R.fim = fim;
    fim.onclick = function(){ var i = inst(); if(!i || travada()) return; i.setState(function(st){ return { pa:st.paMax+i.bonusPaEquip(), parryUsed:0 }; }); aviso("Fim de combate \u2014 PA e parry restaurados."); pinta(); };
    r.appendChild(fim);
    R.tr = E("div","tr","\ud83d\udd12 Sua ficha est\u00e1 travada pelo mestre: PV, PA e parry n\u00e3o podem ser alterados agora."); R.tr.style.display = "none"; r.appendChild(R.tr);
    pinta();
  }
  function poolPa(i){ return i.state.paMax + i.bonusPaEquip(); }
  function ajusta(k, d){
    var i = inst(); if(!i || travada()) return;
    i.setState(function(st){
      var atual = st[k], mx = k==="pv" ? st.pvMax : st.paMax + i.bonusPaEquip();
      var novo = d<0 ? Math.max(0, atual+d) : Math.min(Math.max(atual, mx), atual+d);
      return novo===atual ? null : (k==="pv" ? { pv:novo } : { pa:novo });
    });
    pinta();
  }
  function pinta(){
    var r = R.raiz; if(!r || !r.isConnected) return;
    var i = inst(); if(!i || !i.state) return;
    var s = i.state, c = cli(), tr = travada();
    var alheia = c && c.papel==="mestre" && c.alvo;
    R.nome.textContent = ""; R.nome.appendChild(document.createTextNode(s.nome||"Her\u00f3i sem nome"));
    var sm = E("small",null,(alheia ? "Ficha de "+(c.nomeDe ? c.nomeDe(c.alvo) : "jogador")+" \u00b7 " : "")+[s.raca,s.classe].filter(Boolean).join(" \u00b7 ")); R.nome.appendChild(sm);
    R.ini.textContent = String(s.nome||"?").trim().charAt(0).toUpperCase() || "?";
    var mxp = poolPa(i);
    [["pv",s.pv,s.pvMax],["pa",s.pa,mxp]].forEach(function(x){
      var b = R[x[0]], pct = Math.max(0,Math.min(100,x[1]/Math.max(1,x[2])*100));
      b.f.style.width = pct+"%";
      b.n.textContent = ""; b.n.appendChild(document.createTextNode(String(x[1]))); b.n.appendChild(E("span",null," / "+x[2]));
      b.bar.classList.toggle("bx", x[0]==="pv" && pct<=25 && x[1]>0);
      if(b.ult!==null && b.ult!==x[1]){ var cl = x[1]<b.ult ? "dano" : "cura"; b.bar.classList.remove("dano","cura"); void b.bar.offsetWidth; b.bar.classList.add(cl); }
      b.ult = x[1];
      [].forEach.call(b.bts.children, function(bt){ bt.disabled = tr; });
    });
    R.cust.forEach(function(bt){ bt.disabled = tr; }); R.pu.disabled = tr; R.pr.disabled = tr; R.fim.disabled = tr; R.sw.disabled = tr;
    R.tr.style.display = tr ? "block" : "none";
    var resumo = i.danoResumo(), sig = JSON.stringify(resumo);
    if(R.sig!==sig){
      R.sig = sig; R.at.textContent = "";
      if(!resumo.length) R.at.appendChild(E("div","vz","Nenhum tipo de dano configurado na ficha ainda."));
      resumo.forEach(function(t){
        var bt = E("button"); bt.appendChild(E("b",null,t.label)); bt.appendChild(E("span",null,"Dano "+t.total+" + "+t.dado+(t.mult ? " · "+t.mult : "")));
        bt.onclick = function(){ var j = inst(); if(j) j.atacarTipo(t.key); }; R.at.appendChild(bt);
      });
    }
    (R.chaves||[]).forEach(function(b){
      var on = !s[b._campo]; b.setAttribute("aria-pressed", String(on));
      var txt = b._rot+" "+(on ? "ligad" : "desligad")+(b._rot==="Cr\u00edtico" ? "o" : "a");
      if(b._txt!==txt){ b._txt = txt; b._sp.textContent = ""; b._sp.appendChild(document.createTextNode(txt)); b._sp.appendChild(E("small",null,b._sub)); }
      b.disabled = tr;
    });
    R.sw.setAttribute("aria-pressed", String(!!s.bonusTipo)); R.swt.textContent = ""; R.swt.appendChild(document.createTextNode("Bônus de tipo "+(s.bonusTipo ? "ligado" : "desligado"))); R.swt.appendChild(E("small",null,"cortante ×1,25 · mágico ×1,15"));
    R.dv.textContent = "Rolar desvio ("+i.desvioTxt()+")";
    var pips = (s.parryMax||0)+"|"+(s.parryUsed||0);
    if(R.pips!==pips){
      R.pips = pips; R.pp.textContent = "";
      if(!s.parryMax) R.pp.appendChild(E("small",null,"sem parry"));
      for(var k=0;k<s.parryMax;k++){ (function(k){ var p = E("i", k<s.parryMax-s.parryUsed ? "" : "u"); p.title = "Alternar"; p.onclick = function(){ var j = inst(); if(!j||travada()) return; j.setState(function(st){ return { parryUsed: k<st.parryMax-st.parryUsed ? Math.min(st.parryMax,st.parryUsed+1) : Math.max(0,st.parryUsed-1) }; }); pinta(); }; R.pp.appendChild(p); })(k); }
    }
  }
  setInterval(pinta, 400);

  // ---------- dados do chat ----------
  var D = { qtd:1, mod:0, modo:"normal", aberto:null };
  function rolar(faces){
    var i = inst(), c = cli(); if(!i) return;
    if(!c || c.estado!=="online"){ aviso("Conecte-se à mesa para rolar no chat."); return; }
    var expr = (D.qtd>1 ? D.qtd : "")+"d"+faces+(D.mod ? (D.mod>0 ? "+"+D.mod : String(D.mod)) : "");
    var antigo = i.state.modoD20; i.state.modoD20 = (D.modo!=="normal") ? D.modo : (antigo||"normal");
    try{
      if(faces===20 && D.qtd===1) i.rollNamed("d20", 20, D.mod);
      else i.rollFormulaStr(expr);
    }finally{ i.state.modoD20 = antigo; }
  }
  function fechaDados(){ if(D.aberto){ if(D.aberto.btn) D.aberto.btn.setAttribute("aria-expanded","false"); if(D.aberto.el.parentNode) D.aberto.el.parentNode.removeChild(D.aberto.el); D.aberto = null; } }
  function botaoDados(linha){
    css();
    var btn = E("button","dv","🎲"); btn.type = "button"; btn.title = "Dados"; btn.setAttribute("aria-label","Abrir os dados"); btn.setAttribute("aria-expanded","false");
    btn.onclick = function(){
      if(D.aberto){ fechaDados(); return; }
      var pop = E("div","tmr-dd"); pop.setAttribute("role","dialog"); pop.setAttribute("aria-label","Dados");
      var ds = E("div","ds");
      [4,6,8,10,12,20,100].forEach(function(f){ var b = E("button",null,"d"+f); b.onclick = function(){ rolar(f); }; ds.appendChild(b); });
      pop.appendChild(ds);
      var rw = E("div","rw");
      function stp(rot, get, set, mn, mx, fmt){
        var w = E("span","stp"); w.appendChild(E("span",null,rot));
        var m = E("button",null,"−"), v = E("b"), p = E("button",null,"+");
        var att = function(){ v.textContent = fmt(get()); };
        m.onclick = function(){ set(Math.max(mn,get()-1)); att(); }; p.onclick = function(){ set(Math.min(mx,get()+1)); att(); };
        w.appendChild(m); w.appendChild(v); w.appendChild(p); att(); return w;
      }
      rw.appendChild(stp("Dados", function(){ return D.qtd; }, function(x){ D.qtd = x; }, 1, 10, String));
      rw.appendChild(stp("Bônus", function(){ return D.mod; }, function(x){ D.mod = x; }, -20, 50, function(x){ return x>0 ? "+"+x : String(x); }));
      pop.appendChild(rw);
      var md = E("div","md"); var bts = {};
      [["normal","Normal"],["vantagem","Vantagem"],["desvantagem","Desvantagem"]].forEach(function(x){
        var b = E("button",null,x[1]); b.setAttribute("aria-pressed", String(D.modo===x[0])); bts[x[0]] = b;
        b.onclick = function(){ D.modo = x[0]; Object.keys(bts).forEach(function(k){ bts[k].setAttribute("aria-pressed", String(D.modo===k)); }); }; md.appendChild(b);
      });
      pop.appendChild(md);
      pop.appendChild(E("small",null,"Vantagem rola cada dado duas vezes e fica com o maior; desvantagem, com o menor. O resultado aparece no chat para todos."));
      linha.appendChild(pop); btn.setAttribute("aria-expanded","true"); D.aberto = { el:pop, btn:btn };
    };
    return btn;
  }
  document.addEventListener("keydown", function(e){ if(e.key==="Escape" && D.aberto){ fechaDados(); } }, true);
  document.addEventListener("mousedown", function(e){ if(D.aberto && !D.aberto.el.contains(e.target) && e.target!==D.aberto.btn) fechaDados(); }, true);

  root.__terramarRapido = { corpo:corpo, botaoDados:botaoDados, fechaDados:fechaDados, rolar:rolar, _D:D };
})(typeof window!=="undefined" ? window : globalThis);
