/* Terra-Mar · caixas de seleção com o design da ficha (v4.3).
 * O <select> nativo continua sendo o gatilho (mantém o visual e os eventos da ficha); só a lista que ele abre
 * deixa de ser a do sistema e passa a ser uma lista temática, com teclado, grupos e animação. */
(function(root){
  "use strict";
  var aberta = null;
  function css(){
    if(document.getElementById("tm-sel-css")) return;
    var s = document.createElement("style"); s.id = "tm-sel-css";
    s.textContent = [
      ".tm-sl{position:fixed;z-index:2147483200;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;padding:4px;outline:none;transform-origin:top center;border:1px solid var(--sl-bd);background:var(--sl-bg);box-shadow:0 22px 48px -14px rgba(0,0,0,.55),0 0 0 1px rgba(0,0,0,.04);border-radius:2px 10px 2px 10px;font-family:var(--sl-ff)}",
      ".tm-sl.cima{transform-origin:bottom center}",
      ".tm-sl .og{padding:7px 10px 3px;font-size:9.5px;letter-spacing:.18em;text-transform:uppercase;font-weight:700;color:var(--sl-mut);cursor:default}",
      ".tm-sl .op{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;padding:7px 10px;cursor:pointer;color:var(--sl-fg);font-size:var(--sl-fs);letter-spacing:.04em;border-left:3px solid transparent;transition:background .14s,border-color .14s,padding-left .14s}",
      ".tm-sl .op[aria-disabled=true]{opacity:.4;cursor:not-allowed}",
      ".tm-sl .op.at{background:var(--sl-hv);border-left-color:var(--sl-ac);padding-left:13px}",
      ".tm-sl .op[aria-selected=true]{font-weight:700;color:var(--sl-sel)}.tm-sl .op[aria-selected=true]::after{content:\"✓\";margin-left:auto;color:var(--sl-ac);font-weight:700}",
      "@keyframes tmSlIn{from{opacity:0;transform:translateY(-6px) scaleY(.94)}to{opacity:1;transform:none}}@keyframes tmSlInCima{from{opacity:0;transform:translateY(6px) scaleY(.94)}to{opacity:1;transform:none}}",
      "@media (prefers-reduced-motion:no-preference){.tm-sl{animation:tmSlIn .16s cubic-bezier(.2,.9,.3,1.1) both}.tm-sl.cima{animation-name:tmSlInCima}}",
      "select:not([disabled]){cursor:pointer}select:focus-visible{outline:2px solid var(--c3,var(--tm-g2,#d8b46a))!important;outline-offset:1px}",
      "input[type=checkbox],input[type=radio],input[type=range]{accent-color:var(--c3,var(--tm-g2,#d8b46a))}",
      "#tmo-p input[type=number]::-webkit-inner-spin-button,#tmo-p input[type=number]::-webkit-outer-spin-button,#tmm input[type=number]::-webkit-inner-spin-button,#tmm input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}#tmo-p input[type=number],#tmm input[type=number]{-moz-appearance:textfield;appearance:textfield}"
    ].join("\n");
    document.head.appendChild(s);
  }
  function fecha(volta){
    if(!aberta) return; var a = aberta; aberta = null;
    document.removeEventListener("mousedown", a.fora, true); document.removeEventListener("keydown", a.tecla, true);
    root.removeEventListener("resize", a.fecha, true); document.removeEventListener("scroll", a.rola, true);
    a.el.remove(); a.sel.setAttribute("aria-expanded","false");
    if(volta){ try{ a.sel.focus({preventScroll:true}); }catch(e){} }
  }
  function paleta(sel){
    var cs = getComputedStyle(sel), g = function(n){ return cs.getPropertyValue(n).trim(); }, ficha = !!g("--c103");
    return ficha ? {
      "--sl-bg":"linear-gradient(180deg,"+g("--c103")+","+g("--c104")+")", "--sl-bd":g("--c3"), "--sl-fg":g("--c67")||"#2a2418", "--sl-mut":g("--c46")||g("--c3"),
      "--sl-hv":g("--c137")||"rgba(216,180,106,.2)", "--sl-ac":g("--c3"), "--sl-sel":g("--c46")||g("--c3")
    } : {
      "--sl-bg":"linear-gradient(180deg,var(--tm-b3,#12304d),var(--tm-b1,#0d2136))", "--sl-bd":"var(--tm-g1,#b98f47)", "--sl-fg":"#eaf1f8", "--sl-mut":"var(--tm-m1,#9db1c7)",
      "--sl-hv":"rgba(var(--tm-g2r,216,180,106),.2)", "--sl-ac":"var(--tm-g2,#d8b46a)", "--sl-sel":"var(--tm-g3,#f6e6bd)"
    };
  }
  function abre(sel){
    if(sel.disabled || !sel.options.length) return;
    if(aberta){ var mesma = aberta.sel===sel; fecha(false); if(mesma) return; }
    css();
    var rect = sel.getBoundingClientRect(), cs = getComputedStyle(sel), pal = paleta(sel);
    var el = document.createElement("div"); el.className = "tm-sl"; el.setAttribute("role","listbox"); el.tabIndex = -1;
    if(sel.getAttribute("aria-label")) el.setAttribute("aria-label", sel.getAttribute("aria-label"));
    Object.keys(pal).forEach(function(k){ el.style.setProperty(k, pal[k]); });
    el.style.setProperty("--sl-ff", cs.fontFamily); el.style.setProperty("--sl-fs", Math.max(12, parseFloat(cs.fontSize)||12)+"px");
    var itens = [], nodes = [];
    function addOp(o){
      var b = document.createElement("button"); b.type = "button"; b.className = "op"; b.setAttribute("role","option"); b.textContent = o.textContent;
      b.setAttribute("aria-selected", o.selected ? "true" : "false"); if(o.disabled) b.setAttribute("aria-disabled","true");
      b.onmouseenter = function(){ ativa(itens.indexOf(o)); };
      b.onclick = function(e){ e.preventDefault(); e.stopPropagation(); escolhe(o); };
      el.appendChild(b); itens.push(o); nodes.push(b);
    }
    [].forEach.call(sel.children, function(c){
      if(c.tagName==="OPTGROUP"){ var h = document.createElement("div"); h.className = "og"; h.textContent = c.label; el.appendChild(h); [].forEach.call(c.children, function(o){ if(o.tagName==="OPTION") addOp(o); }); }
      else if(c.tagName==="OPTION") addOp(c);
    });
    var at = Math.max(0, itens.findIndex(function(o){ return o.selected; }));
    function ativa(i, rola){
      if(i<0 || i>=nodes.length) return; if(nodes[at]) nodes[at].classList.remove("at"); at = i; nodes[at].classList.add("at");
      if(rola!==false){ var n=nodes[at], t=n.offsetTop, b=t+n.offsetHeight; if(t<el.scrollTop) el.scrollTop=t-4; else if(b>el.scrollTop+el.clientHeight) el.scrollTop=b-el.clientHeight+4; }
    }
    function escolhe(o){
      if(o.disabled) return; var mudou = sel.value!==o.value; fecha(true);
      if(mudou){ sel.value = o.value; sel.dispatchEvent(new Event("input",{bubbles:true})); sel.dispatchEvent(new Event("change",{bubbles:true})); }
    }
    var tec = "", tt = 0;
    var tecla = function(e){
      var k = e.key;
      if(k==="Escape"){ e.preventDefault(); e.stopPropagation(); fecha(true); }
      else if(k==="ArrowDown"){ e.preventDefault(); ativa(Math.min(nodes.length-1, at+1)); }
      else if(k==="ArrowUp"){ e.preventDefault(); ativa(Math.max(0, at-1)); }
      else if(k==="Home"){ e.preventDefault(); ativa(0); } else if(k==="End"){ e.preventDefault(); ativa(nodes.length-1); }
      else if(k==="Enter" || k===" "){ e.preventDefault(); e.stopPropagation(); escolhe(itens[at]); }
      else if(k==="Tab"){ fecha(false); }
      else if(k.length===1 && !e.ctrlKey && !e.metaKey){ var agora = Date.now(); tec = agora-tt>700 ? k.toLowerCase() : tec+k.toLowerCase(); tt = agora;
        var j = itens.findIndex(function(o,ix){ return ix>=(tec.length>1?at:at+1) && o.textContent.trim().toLowerCase().indexOf(tec)===0; }); if(j<0) j = itens.findIndex(function(o){ return o.textContent.trim().toLowerCase().indexOf(tec)===0; }); if(j>=0) ativa(j); }
    };
    var fora = function(e){ if(!el.contains(e.target) && e.target!==sel) fecha(false); else if(e.target===sel){ e.preventDefault(); e.stopPropagation(); fecha(true); } };
    var t0 = Date.now(), rola = function(e){ if(Date.now()-t0>250 && !el.contains(e.target)) fecha(false); };
    document.body.appendChild(el);
    var larg = Math.max(rect.width, 140), alto = Math.min(el.scrollHeight+2, 320);
    var abaixo = innerHeight-rect.bottom-8, acima = rect.top-8, cima = abaixo<Math.min(alto,180) && acima>abaixo;
    el.style.minWidth = larg+"px"; el.style.maxWidth = Math.min(innerWidth-16, 420)+"px";
    el.style.maxHeight = Math.max(120, Math.min(320, cima?acima:abaixo))+"px";
    el.style.left = Math.max(8, Math.min(rect.left, innerWidth-Math.max(larg,el.offsetWidth)-8))+"px";
    if(cima){ el.classList.add("cima"); el.style.bottom = (innerHeight-rect.top+2)+"px"; } else el.style.top = (rect.bottom+2)+"px";
    aberta = { el:el, sel:sel, fora:fora, tecla:tecla, rola:rola, fecha:function(){ fecha(false); } };
    sel.setAttribute("aria-expanded","true"); sel.setAttribute("aria-haspopup","listbox");
    document.addEventListener("mousedown", fora, true); document.addEventListener("keydown", tecla, true);
    root.addEventListener("resize", aberta.fecha, true); document.addEventListener("scroll", rola, true);
    ativa(at); el.focus({preventScroll:true});
  }
  // o gatilho é o próprio <select>: o clique e as teclas de abrir passam a abrir a lista temática
  document.addEventListener("mousedown", function(e){
    var s = e.target && e.target.closest ? e.target.closest("select") : null;
    if(!s || e.button!==0 || (aberta && aberta.el.contains(e.target))) return;
    e.preventDefault(); if(document.activeElement!==s){ try{ s.focus({preventScroll:true}); }catch(er){} }
    abre(s);
  }, true);
  document.addEventListener("keydown", function(e){
    if(aberta) return;
    var s = e.target && e.target.tagName==="SELECT" ? e.target : null; if(!s) return;
    if(e.key==="Enter" || e.key===" " || e.key==="ArrowDown" || e.key==="ArrowUp" || e.key==="F4"){ e.preventDefault(); abre(s); }
  }, true);
  root.__terramarSelects = { abrir:abre, fechar:function(){ fecha(false); }, aberta:function(){ return !!aberta; } };
})(typeof window!=="undefined" ? window : this);
