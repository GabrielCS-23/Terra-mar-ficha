/* Terra-Mar · mesa tática: régua de distância, névoa de guerra e permissão para o jogador mover o próprio token.
 * Fica por cima da grade da ficha (aba Mesa → Mapa tático). Os dados (fog, fogOn, tReg, token.dono) viajam com a mesa compartilhada. */
;(function(root){
  "use strict";
  if(typeof document==="undefined") return;

  var COLS = 12, LIN = 8, M_POR_CASA = 1.5;
  var ferr = "", pA = null, pB = null, pintando = null, sig = "", grade = null, ov = null, bar = null;

  function inst(){ return root.__terramarInst; }
  function cli(){ return root.__terramarCliente; }
  function E(tag, cls, txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  function ehMestre(){ var c = cli(); return !c || c.estado!=="online" || c.papel==="mestre"; }
  function podeEditar(){ var c = cli(); if(!ehMestre()) return false; if(c && c.estado==="online" && root.__terramarAlheio && !(c.tatica && c.tatica.on)) return false; return true; }
  function meuId(){ var c = cli(); return c && c.estado==="online" && c.papel==="jogador" ? c.id : null; }
  function idx(x,y){ return y*COLS+x; }

  function css(){
    var s = document.createElement("style");
    s.textContent = [
      "#tmt-bar{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:0 0 12px;padding:9px 14px;background:linear-gradient(120deg,var(--c138,#eaf3fb),var(--c139,#dcebf7));border:1px solid var(--c49,#b9a06a);font:600 12px Saira,system-ui,sans-serif;color:var(--c16,#1d2b3a)}",
      "#tmt-bar button,#tmt-bar select{all:unset;box-sizing:border-box;cursor:pointer;padding:6px 12px;border:1px solid var(--c3,#b98f47);background:linear-gradient(180deg,var(--c91,#fff),var(--c92,#f3e7c8));color:var(--c67,#5a4216);font:700 10.5px Saira,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase}",
      "#tmt-bar select{text-transform:none;letter-spacing:0;font-weight:600;max-width:190px}",
      "#tmt-bar button[aria-pressed=true]{background:var(--c3,#b98f47);color:#fff}",
      "#tmt-bar button:focus-visible,#tmt-bar select:focus-visible,#tmt-bar input:focus-visible{outline:2px solid #2f83bd;outline-offset:2px}",
      "#tmt-bar label{display:flex;gap:6px;align-items:center;cursor:pointer}",
      "#tmt-bar .sep{width:1px;align-self:stretch;background:var(--c49,#b9a06a);opacity:.5}",
      "#tmt-bar .res{flex:1 1 100%;font-weight:700;color:var(--c53,#6a4a14)}",
      "#tmt-ov{position:absolute;pointer-events:none;display:grid;gap:2px;z-index:3}",
      "#tmt-ov i{display:block;position:relative}",
      "#tmt-ov i.f{background:#0a1220}",
      "#tmt-ov.m i.f{background:repeating-linear-gradient(135deg,rgba(10,18,32,.62) 0 6px,rgba(10,18,32,.45) 6px 12px)}",
      "#tmt-ov i.d::after{content:'★';position:absolute;right:3px;top:1px;font-size:11px;color:#f6c453;text-shadow:0 0 3px #000}",
      "#tmt-ov i.p{outline:2px solid #f6c453;outline-offset:-2px}",
      "#tmt-ov svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}",
      "@media(max-width:700px){#tmt-bar select{max-width:140px}}"
    ].join("\n");
    document.head.appendChild(s);
  }

  // ---------- localizar a grade ----------
  function acha(){
    var b = document.querySelector('button[aria-label^="Mover para a coluna"],button[aria-label^="Selecionar "]');
    var g = null;
    var todos = document.querySelectorAll('button[aria-label^="Mover para a coluna"]');
    for(var i=0;i<todos.length && !g;i++){ var p = todos[i].parentElement; if(p && p.children.length===COLS*LIN) g = p; }
    return g;
  }

  // ---------- régua ----------
  function pontoDe(btn){ var i = Array.prototype.indexOf.call(grade.children, btn); return i<0 ? null : {x:i%COLS, y:Math.floor(i/COLS)}; }
  function textoRegua(){
    if(!pA) return "Régua: clique na casa de origem.";
    if(!pB) return "Régua: origem em coluna "+(pA.x+1)+", linha "+(pA.y+1)+". Clique no destino (Esc cancela).";
    var dx = Math.abs(pA.x-pB.x), dy = Math.abs(pA.y-pB.y), mx = Math.max(dx,dy), mn = Math.min(dx,dy);
    var alt = mx + Math.floor(mn/2), reta = Math.sqrt(dx*dx+dy*dy)*M_POR_CASA;
    var f = function(n){ return String(Math.round(n*10)/10).replace(".",","); };
    return "Distância: "+mx+" casa"+(mx===1?"":"s")+" ("+f(mx*M_POR_CASA)+" m) contando diagonal como 1 · "+alt+" casas ("+f(alt*M_POR_CASA)+" m) com diagonal alternada 1-2 · em linha reta "+f(reta)+" m.";
  }

  // ---------- desenho ----------
  function garanteOv(){
    var pai = grade.parentElement; if(!pai) return false;
    if(!ov || !ov.isConnected){
      ov = E("div"); ov.id = "tmt-ov"; ov.setAttribute("aria-hidden","true");
      for(var i=0;i<COLS*LIN;i++) ov.appendChild(E("i"));
      var sv = document.createElementNS("http://www.w3.org/2000/svg","svg"); sv.setAttribute("viewBox","0 0 "+COLS+" "+LIN); sv.setAttribute("preserveAspectRatio","none");
      ov.appendChild(sv);
      pai.appendChild(ov);
    }
    ov.style.left = grade.offsetLeft+"px"; ov.style.top = grade.offsetTop+"px";
    ov.style.width = grade.offsetWidth+"px"; ov.style.height = grade.offsetHeight+"px";
    ov.style.gridTemplateColumns = "repeat("+COLS+",1fr)"; ov.style.gridTemplateRows = "repeat("+LIN+",1fr)";
    return true;
  }
  function desenha(){
    var I = inst(); if(!I || !grade || !garanteOv()) return;
    var s = I.state, mestre = ehMestre(), eu = meuId();
    var fog = {}; (s.fogOn ? (s.fog||[]) : []).forEach(function(n){ fog[n]=1; });
    ov.className = mestre ? "m" : "";
    var cs = ov.children, donoEm = {};
    (s.tokens||[]).forEach(function(t){ if(t.dono && (mestre || t.dono===eu)) donoEm[idx(t.x,t.y)] = 1; });
    for(var i=0;i<COLS*LIN;i++){
      var c = cs[i], cl = (fog[i]?"f":"")+(donoEm[i]?" d":"")+((pA && idx(pA.x,pA.y)===i)||(pB && idx(pB.x,pB.y)===i)?" p":"");
      if(c.className!==cl) c.className = cl;
    }
    var sv = ov.querySelector("svg"); sv.textContent = "";
    if(pA && pB){
      var ns = "http://www.w3.org/2000/svg", ln = document.createElementNS(ns,"line");
      ln.setAttribute("x1",pA.x+.5); ln.setAttribute("y1",pA.y+.5); ln.setAttribute("x2",pB.x+.5); ln.setAttribute("y2",pB.y+.5);
      ln.setAttribute("stroke","#f6c453"); ln.setAttribute("stroke-width","3"); ln.setAttribute("stroke-linecap","round"); ln.setAttribute("vector-effect","non-scaling-stroke"); ln.setAttribute("stroke-dasharray","8 5");
      sv.appendChild(ln);
    }
  }

  // ---------- barra ----------
  function assinatura(){
    var I = inst(), s = I.state, c = cli();
    return JSON.stringify([s.fogOn, s.fog, s.tReg, (s.tokens||[]).map(function(t){ return [t.id,t.x,t.y,t.dono,t.nome]; }), s.selToken, ferr, pA, pB, ehMestre(), podeEditar(), meuId(), c && c.estado, c && c.fichas && c.fichas.map(function(f){ return f.id+f.nome; })]);
  }
  function set(patch){ var I = inst(); if(I && podeEditar()) I.setState(patch); }
  function pintaBarra(){
    var I = inst(), s = I.state, mestre = ehMestre(), edita = podeEditar(), c = cli(), eu = meuId();
    bar.textContent = "";
    var br = E("button", null, "Régua"); br.setAttribute("aria-pressed", ferr==="regua"?"true":"false"); br.title = "Medir distância entre duas casas";
    br.onclick = function(){ ferr = ferr==="regua" ? "" : "regua"; pA = pB = null; pintando = null; sig=""; };
    bar.appendChild(br);
    if(mestre){
      bar.appendChild(E("span","sep"));
      var lf = E("label"), cf = E("input"); cf.type = "checkbox"; cf.checked = !!s.fogOn; cf.disabled = !edita;
      cf.onchange = function(){ set({fogOn:cf.checked}); }; lf.appendChild(cf); lf.appendChild(document.createTextNode("Névoa de guerra")); bar.appendChild(lf);
      var bp = E("button", null, "Pintar névoa"); bp.setAttribute("aria-pressed", ferr==="nevoa"?"true":"false"); bp.disabled = !edita; bp.title = "Clique ou arraste nas casas para cobrir/revelar";
      bp.onclick = function(){ if(ferr!=="nevoa" && !s.fogOn) set({fogOn:true}); ferr = ferr==="nevoa" ? "" : "nevoa"; pA = pB = null; sig=""; };
      var bt = E("button", null, "Cobrir tudo"); bt.disabled = !edita; bt.onclick = function(){ var a=[]; for(var i=0;i<COLS*LIN;i++) a.push(i); set({fog:a, fogOn:true}); };
      var bl = E("button", null, "Revelar tudo"); bl.disabled = !edita; bl.onclick = function(){ set({fog:[]}); };
      bar.appendChild(bp); bar.appendChild(bt); bar.appendChild(bl);
      bar.appendChild(E("span","sep"));
      // permissões de movimento
      var sel = (s.tokens||[]).filter(function(t){ return t.id===s.selToken; })[0];
      var jogadores = (c && c.fichas) || [];
      var sd = E("select"); sd.setAttribute("aria-label","Dono do token selecionado"); sd.disabled = !edita || !sel || !jogadores.length;
      var o0 = E("option", null, sel ? "Token "+sel.nome+": sem dono" : "Selecione um token"); o0.value = ""; sd.appendChild(o0);
      jogadores.forEach(function(f){ var o = E("option", null, "Dono: "+(f.personagem||f.nome)); o.value = f.id; if(sel && sel.dono===f.id) o.selected = true; sd.appendChild(o); });
      sd.onchange = function(){ var v = sd.value || null; set({tokens:(inst().state.tokens||[]).map(function(t){ return t.id===s.selToken ? Object.assign({}, t, {dono:v}) : t; })}); };
      bar.appendChild(sd);
      var reg = s.tReg || {}, lm = E("label"), cm = E("input"); cm.type = "checkbox"; cm.checked = !!reg.mover; cm.disabled = !edita;
      cm.onchange = function(){ set({tReg:{mover:cm.checked, soNaVez:!!(inst().state.tReg||{}).soNaVez}}); };
      lm.appendChild(cm); lm.appendChild(document.createTextNode("Donos movem o próprio token")); bar.appendChild(lm);
      var lv = E("label"), cv = E("input"); cv.type = "checkbox"; cv.checked = !!reg.soNaVez; cv.disabled = !edita || !reg.mover;
      cv.onchange = function(){ set({tReg:{mover:!!(inst().state.tReg||{}).mover, soNaVez:cv.checked}}); };
      lv.appendChild(cv); lv.appendChild(document.createTextNode("só na vez dele")); bar.appendChild(lv);
      if(c && c.estado==="online" && !(c.tatica && c.tatica.on)) bar.appendChild(E("span","res","Para os jogadores verem névoa e moverem tokens, ligue \"Todos veem a minha mesa tática\" na aba Mostrar do painel da mesa."));
    } else {
      var meus = (s.tokens||[]).filter(function(t){ return t.dono===eu; });
      var reg2 = s.tReg || {};
      if(meus.length){
        var msg = reg2.mover ? "Seu token: "+meus.map(function(t){ return t.nome; }).join(", ")+". Clique nele e depois na casa de destino."+(reg2.soNaVez ? " (só na sua vez)" : "") : "Seu token: "+meus.map(function(t){ return t.nome; }).join(", ")+" — o mestre ainda não liberou o movimento.";
        bar.appendChild(E("span", null, msg));
      }
    }
    if(ferr==="regua") bar.appendChild(E("span","res",textoRegua()));
    else if(ferr==="nevoa") bar.appendChild(E("span","res","Névoa: clique ou arraste nas casas para cobrir ou revelar. Esc sai."));
  }

  // ---------- eventos na grade ----------
  function aplicaNevoa(i, valor){
    var I = inst(), cur = (I.state.fog||[]).slice(), tem = cur.indexOf(i)>=0;
    if(valor===tem) return;
    set({fog: valor ? cur.concat([i]) : cur.filter(function(n){ return n!==i; })});
  }
  function celulaEm(ev){ var el = document.elementFromPoint(ev.clientX, ev.clientY); var b = el && el.closest ? el.closest("button") : null; return b && b.parentElement===grade ? b : null; }
  function ligaEventos(){
    grade.addEventListener("click", function(e){
      if(!ferr) return;
      var b = e.target.closest && e.target.closest("button"); if(!b || b.parentElement!==grade) return;
      e.stopPropagation(); e.preventDefault();
      if(ferr==="regua"){ var p = pontoDe(b); if(!p) return; if(!pA || pB){ pA = p; pB = null; } else pB = p; sig = ""; }
    }, true);
    grade.addEventListener("pointerdown", function(e){
      if(ferr!=="nevoa" || !podeEditar()) return;
      var b = celulaEm(e); if(!b) return;
      var i = Array.prototype.indexOf.call(grade.children, b), cur = (inst().state.fog||[]).indexOf(i)>=0;
      pintando = !cur; aplicaNevoa(i, pintando); e.preventDefault();
    }, true);
    grade.addEventListener("pointermove", function(e){
      if(pintando===null || ferr!=="nevoa") return;
      var b = celulaEm(e); if(!b) return; aplicaNevoa(Array.prototype.indexOf.call(grade.children, b), pintando);
    }, true);
  }
  document.addEventListener("pointerup", function(){ pintando = null; });
  document.addEventListener("keydown", function(e){ if(e.key==="Escape" && ferr){ ferr = ""; pA = pB = null; pintando = null; sig = ""; } });

  // ---------- ciclo ----------
  function ciclo(){
    var I = inst(); if(!I || !I._pronto) return;
    var g = acha();
    if(!g){ if(ov){ ov.remove(); ov = null; } if(bar){ bar.remove(); bar = null; } grade = null; return; }
    if(g!==grade){ grade = g; ligaEventos(); sig = ""; if(ov){ ov.remove(); ov = null; } }
    if(!bar || !bar.isConnected){
      bar = E("div"); bar.id = "tmt-bar"; bar.setAttribute("role","toolbar"); bar.setAttribute("aria-label","Ferramentas da mesa tática");
      var dois = grade.parentElement.parentElement.parentElement; // wrapper -> painel da grade -> grid de 2 colunas
      if(dois && dois.parentElement) dois.parentElement.insertBefore(bar, dois); else grade.parentElement.parentElement.insertBefore(bar, grade.parentElement);
      sig = "";
    }
    var s2 = assinatura();
    if(s2!==sig){ sig = s2; pintaBarra(); }
    desenha();
  }
  function iniciar(){ css(); setInterval(ciclo, 220); window.addEventListener("resize", function(){ sig = ""; }); }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})(typeof window!=="undefined" ? window : globalThis);
