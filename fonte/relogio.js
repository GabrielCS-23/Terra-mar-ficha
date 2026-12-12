/* Terra-Mar · Relógio da mesa (v4.13).
 * O mestre passa o turno, o dia ou a semana; a ficha de cada um recarrega as próprias habilidades
 * (o mesmo "Tempo · Turno/Dia/Semana" da aba Habilidades). A contagem fica guardada na mesa. */
;(function(root){
  "use strict";
  if(typeof document==="undefined") return;
  function E(tag, cls, txt){ var e = document.createElement(tag); if(cls) e.className = cls; if(txt!=null) e.textContent = txt; return e; }
  function cli(){ return root.__terramarCliente; }
  var el = null, ui = {}, ultSig = "", confirma = { k:null, t:null }, travado = false;

  function css(){
    if(document.getElementById("tmo-tp-css")) return;
    var s = E("style"); s.id = "tmo-tp-css";
    s.textContent = [
      "#tmo-tp{position:fixed;z-index:99989;display:none;align-items:stretch;gap:0;height:38px;box-sizing:border-box;color:#f6e6bd;background:linear-gradient(180deg,#1b4468,#0d2136);border:1px solid #b98f47;border-radius:2px 14px 2px 14px;box-shadow:0 6px 20px #000a;font:700 12px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;overflow:hidden;animation:tmoTpIn .35s cubic-bezier(.2,.8,.2,1)}",
      "#tmo-tp.on{display:flex}",
      "@keyframes tmoTpIn{from{opacity:0;transform:translateX(-8px)}}",
      "#tmo-tp .ct{display:flex;align-items:center;gap:11px;padding:0 13px 0 11px;position:relative}",
      "#tmo-tp .ic{width:16px;height:16px;flex:none;color:#d8b46a;transition:transform .6s cubic-bezier(.3,1.4,.4,1)}",
      "#tmo-tp.tick .ic{transform:rotate(180deg)}",
      "#tmo-tp .bl{display:flex;flex-direction:column;align-items:center;line-height:1;min-width:30px}",
      "#tmo-tp .bl small{font:700 7.5px Cinzel,Georgia,serif;letter-spacing:.18em;color:#9db1c7;margin-bottom:2px}",
      "#tmo-tp .bl b{display:block;font:700 14px Cinzel,Georgia,serif;letter-spacing:.04em;color:#f6e6bd;min-width:1ch;text-align:center}",
      "#tmo-tp .bl.t b{font-size:16px;color:#ffe9b0;text-shadow:0 0 10px rgba(216,180,106,.55)}",
      "#tmo-tp .bl b.flip{animation:tmoTpFlip .5s cubic-bezier(.2,.9,.25,1.2)}",
      "@keyframes tmoTpFlip{0%{opacity:0;transform:translateY(-70%) scale(.8)}60%{opacity:1}100%{transform:none}}",
      "#tmo-tp .sp{width:1px;align-self:stretch;margin:8px 0;background:linear-gradient(180deg,transparent,#b98f47,transparent)}",
      "#tmo-tp::after{content:'';position:absolute;inset:0;pointer-events:none;border-radius:inherit;box-shadow:inset 0 0 0 0 rgba(255,233,176,0);transition:box-shadow .5s}",
      "#tmo-tp.tick::after{box-shadow:inset 0 0 22px 2px rgba(255,233,176,.45)}",
      "#tmo-tp button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:6px;padding:0 12px;font:700 10.5px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#f6e6bd;border-left:1px solid rgba(185,143,71,.45);transition:background .18s,color .18s}",
      "#tmo-tp button:hover:not([disabled]){background:rgba(216,180,106,.16)}",
      "#tmo-tp button:focus-visible{outline:2px solid #f6e6bd;outline-offset:-3px}",
      "#tmo-tp button[disabled]{opacity:.45;cursor:default}",
      "#tmo-tp button.pt{color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border-left:1px solid #b98f47;padding:0 15px;font-size:11px}",
      "#tmo-tp button.pt:hover:not([disabled]){background:linear-gradient(180deg,#fff3d1,#e6c47c)}",
      "#tmo-tp button.pt:active:not([disabled]){transform:scale(.97)}",
      "#tmo-tp button.pt svg{width:12px;height:12px}",
      "#tmo-tp button.cf{background:#7a2230;color:#ffe0e4}",
      "#tmo-tp button.zr{padding:0 10px;color:#9db1c7;font-size:13px}",
      "#tmo-tp button.pn svg{width:13px;height:13px;color:#d8b46a}",
      "#tmo-tp.cmp button{padding:0 9px}#tmo-tp.cmp button.pt{padding:0 11px}#tmo-tp.cmp button.pn span,#tmo-tp.cmp .bl small{letter-spacing:.08em}#tmo-tp.cmp .ct{gap:8px;padding:0 9px}",
      "body.tmo-pm-on #tmo-tp{z-index:99993;box-shadow:0 4px 14px #0008}body.tmo-pm-on #tmo-tp button.pn{background:rgba(216,180,106,.2)}",
      "#tmo-tpb{position:fixed;left:50%;top:22%;z-index:99995;pointer-events:none;transform:translateX(-50%);text-align:center;color:#ffe9b0;opacity:0}",
      "#tmo-tpb.on{animation:tmoTpB 2.1s ease both}",
      "#tmo-tpb b{display:block;font:700 44px Cinzel,Georgia,serif;letter-spacing:.2em;text-shadow:0 2px 0 #3d2a0c,0 0 26px rgba(216,180,106,.85),0 0 60px rgba(13,33,54,.9)}",
      "#tmo-tpb span{display:inline-block;margin-top:8px;padding:5px 16px;font:700 11px Cinzel,Georgia,serif;letter-spacing:.2em;text-transform:uppercase;color:#f6e6bd;background:linear-gradient(180deg,rgba(27,68,104,.92),rgba(13,33,54,.92));border:1px solid #b98f47;border-radius:2px 10px 2px 10px}",
      "#tmo-tpb i{display:block;width:0;height:1px;margin:10px auto 0;background:linear-gradient(90deg,transparent,#d8b46a,transparent);animation:tmoTpL 2.1s ease both}",
      "@keyframes tmoTpB{0%{opacity:0;transform:translate(-50%,10px) scale(.94)}14%{opacity:1;transform:translate(-50%,0) scale(1)}78%{opacity:1}100%{opacity:0;transform:translate(-50%,-8px)}}",
      "@keyframes tmoTpL{0%{width:0}30%{width:260px}100%{width:260px}}",
      "@media (prefers-reduced-motion:reduce){#tmo-tp,#tmo-tp *,#tmo-tpb,#tmo-tpb *{animation:none!important;transition:none!important}#tmo-tpb.on{opacity:1}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  var SVG_AMP = '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" d="M3.5 1.5h9M3.5 14.5h9M4.5 1.5c0 3.5 3.5 4.5 3.5 6.5S4.5 11 4.5 14.5M11.5 1.5c0 3.5-3.5 4.5-3.5 6.5s3.5 3 3.5 6.5"/><path fill="currentColor" d="M6 13.5c.5-1.4 1.3-2 2-2.3.7.3 1.5.9 2 2.3z"/></svg>';
  var SVG_SETA = '<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M2 1.5 7.5 6 2 10.5zM8 1.5h2v9H8z"/></svg>';

  function monta(){
    css();
    var C = cli(), mestre = !!C && C.papel==="mestre";
    if(!el){ el = E("div"); el.id = "tmo-tp"; el.setAttribute("role","group"); el.setAttribute("aria-label","Relógio da mesa"); document.body.appendChild(el); }
    el.textContent = ""; ui = {}; el.className = (el.className.indexOf("on")>=0 ? "on" : "")+(mestre ? " m" : "");
    var ct = E("div","ct"); ct.setAttribute("aria-live","polite"); ct.innerHTML = SVG_AMP;
    function bloco(cls, rot){ var b = E("div","bl"+(cls?" "+cls:"")); b.appendChild(E("small",null,rot)); var n = E("b",null,"–"); b.appendChild(n); ct.appendChild(b); return n; }
    ui.t = bloco("t","Turno"); ct.appendChild(E("span","sp")); ui.d = bloco("","Dia"); ui.s = bloco("","Semana");
    ct.title = mestre ? "Relógio da mesa — a contagem fica guardada na mesa" : "Relógio da mesa — o mestre passa o tempo e suas habilidades recarregam sozinhas";
    el.appendChild(ct);
    if(mestre){
      ui.pt = E("button","pt"); ui.pt.type = "button"; ui.pt.innerHTML = SVG_SETA+"<span>Passar turno</span>";
      ui.pt.title = "Passa o turno para toda a mesa: as habilidades de recarga por turno andam um passo em todas as fichas";
      ui.pt.onclick = function(){ passa("turno"); };
      ui.dia = E("button","sec","+ Dia"); ui.dia.type = "button"; ui.dia.title = "Um novo dia: devolve tudo o que é de turno e desconta as diárias em todas as fichas (clique duas vezes para confirmar)";
      ui.dia.onclick = function(){ pede("dia", ui.dia, "+ Dia"); };
      ui.sem = E("button","sec","+ Semana"); ui.sem.type = "button"; ui.sem.title = "Uma nova semana: desconta as semanais e devolve o resto em todas as fichas (clique duas vezes para confirmar)";
      ui.sem.onclick = function(){ pede("semana", ui.sem, "+ Semana"); };
      ui.zr = E("button","zr","↺"); ui.zr.type = "button"; ui.zr.title = "Zerar a contagem (volta para Turno 1 · Dia 1 · Semana 1; não mexe nas habilidades)"; ui.zr.setAttribute("aria-label","Zerar a contagem");
      ui.zr.onclick = function(){ pede("zerar", ui.zr, "↺"); };
      ui.pn = E("button","pn"); ui.pn.type = "button"; ui.pn.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2 2.5h12v11H2zM2 6h12M6 6v7.5"/></svg><span>Painel</span>';
      ui.pn.title = "Abrir ou fechar o Painel do Mestre (tecla P)";
      ui.pn.onclick = function(){ var P = root.__terramarPainel; if(!P) return; if(P.aberto()) P.fechar(); else P.abrir(); };
      [ui.pt, ui.dia, ui.sem, ui.zr, ui.pn].forEach(function(b){ el.appendChild(b); });
    }
    ultSig = ""; pinta(false);
  }
  function pede(k, bt, txt){
    if(confirma.k===k){ clearTimeout(confirma.t); confirma.k = null; bt.className = k==="zerar" ? "zr" : "sec"; bt.textContent = txt; passa(k); return; }
    if(confirma.k){ clearTimeout(confirma.t); var velho = confirma; velho.bt.className = velho.k==="zerar" ? "zr" : "sec"; velho.bt.textContent = velho.txt; }
    confirma = { k:k, bt:bt, txt:txt, t:setTimeout(function(){ confirma.k = null; bt.className = k==="zerar" ? "zr" : "sec"; bt.textContent = txt; }, 3500) };
    bt.className = (k==="zerar" ? "zr" : "sec")+" cf"; bt.textContent = k==="zerar" ? "Zerar?" : "Confirmar?";
  }
  function passa(k){
    var C = cli(); if(!C || travado) return;
    travado = true; [ui.pt, ui.dia, ui.sem, ui.zr].forEach(function(b){ if(b) b.disabled = true; });
    setTimeout(function(){ travado = false; [ui.pt, ui.dia, ui.sem, ui.zr].forEach(function(b){ if(b) b.disabled = false; }); }, 700);
    C.tempoOp(k);
  }
  function numero(n, v, anima){
    var s = String(v); if(n.textContent===s) return;
    n.textContent = s;
    if(anima){ n.classList.remove("flip"); void n.offsetWidth; n.classList.add("flip"); }
  }
  function pinta(anima){
    var C = cli(); if(!el || !C) return;
    var c = C.tempo || { turno:1, dia:1, semana:1 };
    numero(ui.t, c.turno, anima); numero(ui.d, c.dia, anima); numero(ui.s, c.semana, anima);
  }
  function faixa(m){
    var c = m.cont || {}, b = document.getElementById("tmo-tpb");
    if(!b){ b = E("div"); b.id = "tmo-tpb"; b.setAttribute("aria-hidden","true"); document.body.appendChild(b); }
    var tit = m.k==="turno" ? "Turno "+c.turno : (m.k==="dia" ? "Dia "+c.dia : "Semana "+c.semana);
    var sub = m.k==="turno" ? "recargas de turno avançam" : (m.k==="dia" ? "um novo dia · as diárias recarregam" : "uma nova semana · as semanais recarregam");
    b.textContent = ""; b.appendChild(E("b",null,tit)); b.appendChild(E("span",null,sub)); b.appendChild(E("i"));
    b.className = ""; void b.offsetWidth; b.className = "on";
    clearTimeout(faixa._t); faixa._t = setTimeout(function(){ b.className = ""; }, 2300);
    el.classList.add("tick"); clearTimeout(faixa._u); faixa._u = setTimeout(function(){ el && el.classList.remove("tick"); }, 900);
  }
  // segue o botão "Mesa": ao lado dele, ou acima se a janela for estreita
  function posiciona(){
    var C = cli(), b = document.getElementById("tmo-b");
    var noPainel = document.body.classList.contains("tmo-pm-on");
    var mostra = !!C && C.estado==="online" && !!b && b.getClientRects().length>0 && (noPainel || getComputedStyle(b).visibility!=="hidden");
    if(mostra){
      var sig = (C.papel||"")+"|"+(C.id||"");
      if(!el || el.dataset.sig!==sig){ monta(); el.dataset.sig = sig; }
    }
    if(!el) return;
    if(!mostra){ el.classList.remove("on"); return; }
    el.classList.add("on");
    var r = b.getBoundingClientRect(), w = el.offsetWidth, vw = root.innerWidth;
    // no Painel do Mestre o relógio vai para o cabeçalho, antes do "Voltar à ficha"
    el.classList.toggle("cmp", noPainel && vw < 1240);
    if(noPainel){ var fx = document.querySelector("#tmo-p.grande .tmo-fx"), fr = fx ? fx.getBoundingClientRect() : { left: vw - 170 };
      el.style.left = Math.max(260, Math.round(fr.left - 16 - w))+"px"; el.style.top = "19px"; el.style.bottom = ""; return; }
    if(r.right + 10 + w <= vw - 8){ el.style.left = Math.round(r.right + 10)+"px"; el.style.top = Math.round(r.top + (r.height-38)/2)+"px"; el.style.bottom = ""; }
    else { el.style.left = Math.round(r.left)+"px"; el.style.top = Math.max(4, Math.round(r.top - 38 - 8))+"px"; el.style.bottom = ""; }
  }
  setInterval(posiciona, 400);
  root.addEventListener("resize", posiciona);
  root.__terramarRelogio = {
    aoTempo: function(m, novo){ posiciona(); pinta(!!novo); if(novo && (m.k==="turno"||m.k==="dia"||m.k==="semana")) faixa(m); }
  };
})(typeof window!=="undefined" ? window : this);
