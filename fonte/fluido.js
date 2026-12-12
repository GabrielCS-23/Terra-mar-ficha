/* Terra-Mar · fluidez da ficha (v4.8).
 * - Troca de aba, de tema e de tela (título, estante, ficha) em fusão suave (View Transitions).
 * - Cartões de cada aba entram em cascata; itens novos de listas e janelas entram deslizando.
 * - Botões sem animação própria ganham transição e resposta ao clique.
 * Tudo respeita "reduzir movimento" do sistema. */
;(function(root){
  "use strict";
  if(typeof document==="undefined") return;
  var reduz = root.matchMedia ? root.matchMedia("(prefers-reduced-motion: reduce)") : { matches:false };
  function ok(){ return !reduz.matches && !root.__terramarSemAnim; }
  function css(){
    if(document.getElementById("tmf-css")) return;
    var s = document.createElement("style"); s.id = "tmf-css";
    s.textContent = [
      "::view-transition-old(root),::view-transition-new(root){animation-duration:.32s;animation-timing-function:cubic-bezier(.3,.8,.3,1)}",
      "html.tmf-tema::view-transition-old(root),html.tmf-tema::view-transition-new(root){animation-duration:.8s;animation-timing-function:ease-in-out}",
      "html.tmf-tela::view-transition-old(root),html.tmf-tela::view-transition-new(root){animation-duration:.55s}",
      // botões "all:unset" sem transição própria: suavizam cor, borda, brilho e resposta ao clique
      "button[style*='all: unset']:not([style*='transition']),[role=button][style*='all: unset']:not([style*='transition']){transition:background-color .22s ease,border-color .22s ease,color .22s ease,box-shadow .22s ease,filter .22s ease,opacity .22s ease,scale .14s cubic-bezier(.3,1.4,.4,1)!important}",
      "button:not(:disabled):active,[role=button]:active{scale:.965}",
      "input,textarea,select{transition:border-color .2s ease,box-shadow .25s ease,background-color .2s ease}",
      "input:focus,textarea:focus,select:focus{box-shadow:0 0 0 3px rgba(216,180,106,.2)}",
      "@media (prefers-reduced-motion:reduce){button:not(:disabled):active,[role=button]:active{scale:1}::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}}"
    ].join("\n");
    document.head.appendChild(s);
  }

  // ---- fusão entre estados (aba, tema, tela)
  var emVT = false, TELA = { titulo:1, portal:1 }, TEMA = { tema:1, night:1 };
  function armaVT(inst){
    var orig = inst.setState, pend = false, tocadas = null;
    inst.setState = function(p, cb){
      if(pend && tocadas && p && typeof p === "object"){   // transição ainda não aplicou o estado antigo:
        for(var kk in p) tocadas[kk] = 1;                // o que for gravado agora não pode ser sobrescrito depois
      }
      var chave = null;
      if(ok() && !emVT && typeof document.startViewTransition === "function" && p && typeof p === "object" && this._pronto){
        var s = this.state;
        if("tab" in p && p.tab !== s.tab) chave = "tab";
        for(var k in TEMA) if(k in p && p[k] !== s[k]) chave = "tema";
        for(var k2 in TELA) if(k2 in p && p[k2] !== s[k2] && !chave) chave = "tela";
      }
      if(!chave) return orig.call(this, p, cb);
      emVT = true; pend = true; var meu = tocadas = {}; var self = this, de = document.documentElement;   // cada transição com o seu registro (duas podem se cruzar)
      if(chave !== "tab") de.classList.add(chave==="tema" ? "tmf-tema" : "tmf-tela");
      var limpa = function(){ emVT = false; de.classList.remove("tmf-tema","tmf-tela"); };
      var feito = false;
      var aplica = function(){
        if(feito) return; feito = true;
        var q = p;
        if(q && typeof q === "object"){ q = {}; for(var k3 in p) if(!meu[k3]) q[k3] = p[k3]; }
        if(tocadas === meu){ pend = false; tocadas = null; }
        orig.call(self, q, cb);
      };
      try{
        var vt = document.startViewTransition(function(){
          try{ root.ReactDOM.flushSync(aplica); }catch(e){ aplica(); }
        });
        var mudo = function(){};
        try{ vt.ready.catch(mudo); vt.updateCallbackDone.catch(mudo); }catch(e2){}
        vt.finished.then(limpa, limpa);
        setTimeout(function(){ aplica(); }, 450);      // rede de segurança: janela oculta/sem quadro
        setTimeout(limpa, 1600);
      }catch(e){ limpa(); aplica(); }
    };
  }

  // ---- entradas: cascata dos cartões da aba, itens novos e janelas
  var TAGS = { DIV:1, LI:1, SECTION:1, ARTICLE:1, TR:1 };
  function anima(el, de, ms, atraso){
    try{ el.animate(de, { duration:ms, delay:atraso||0, easing:"cubic-bezier(.2,.85,.3,1)", fill:"backwards" }); }catch(e){}
  }
  function cascata(painel){
    var f = painel.children, n = Math.min(f.length, 14);
    for(var i = 0; i < n; i++){
      var c = f[i]; if(!c || !c.getBoundingClientRect) continue;
      anima(c, [{ opacity:0, transform:"translateY(18px) scale(.985)" }, { opacity:1, transform:"none" }], 480, 40 + i*55);
    }
  }
  function visto(e){
    if(!e || e.nodeType !== 1) return;
    var st = e.getAttribute("style") || "";
    if(st.indexOf("tmPanelIn") >= 0){ cascata(e); return; }
    if(e.querySelector){ var p = e.querySelector("[style*='tmPanelIn']"); if(p){ cascata(p); return; } }
    if(!TAGS[e.tagName] || /animation/.test(st) || e.closest("#tmo-p,#tmo-b,#tmo-t,#tmo-n,.tm-pop,#tmu-box,[data-tmf-quieto]")) return;
    var cs = root.getComputedStyle(e);
    if((cs.position === "absolute" || cs.position === "fixed") && /inset: 0/.test(st) && parseInt(cs.zIndex,10) >= 40){
      anima(e, [{ opacity:0 }, { opacity:1 }], 320); return;     // janelas e sobreposições
    }
    var r = e.getBoundingClientRect();
    if(r.height < 28 || r.width < 60 || r.width > root.innerWidth) return;
    if(!e.closest("[style*='tmPanelIn']")) return;                // só dentro das abas
    anima(e, [{ opacity:0, transform:"translateY(12px) scale(.98)" }, { opacity:1, transform:"none" }], 340);
  }
  function observa(){
    var fila = [], agendado = false;
    var processa = function(){ agendado = false; var l = fila; fila = []; if(!ok()) return; l.slice(0, 40).forEach(visto); };
    new MutationObserver(function(ms){
      if(!ok()) return;
      for(var i = 0; i < ms.length; i++){
        var a = ms[i].addedNodes;
        for(var j = 0; j < a.length; j++) if(a[j].nodeType === 1) fila.push(a[j]);
      }
      if(fila.length && !agendado){ agendado = true; root.requestAnimationFrame(processa); }
    }).observe(document.body, { childList:true, subtree:true });
  }

  // Antes de avisar o app, decodifica as imagens de fundo da primeira tela: a janela aparece já pintada.
  function avisaPronto(){
    var avisa = function(){ setTimeout(function(){ try{ if(root.terramarDesktop && root.terramarDesktop.pronto) root.terramarDesktop.pronto(); }catch(e){} }, 220); };
    if(!(root.terramarDesktop && root.terramarDesktop.pronto)) return;
    try{
      var urls = [];
      Array.prototype.forEach.call(document.querySelectorAll("div,section,span"), function(e){
        var m = /url\(["']?([^"')]+)["']?\)/.exec(root.getComputedStyle(e).backgroundImage || "");
        if(m && urls.indexOf(m[1]) < 0 && /^(blob:|file:|data:)/.test(m[1])) urls.push(m[1]);
      });
      var ps = urls.slice(0, 10).map(function(u){ var im = new Image(); im.src = u; return im.decode ? im.decode().catch(function(){}) : Promise.resolve(); });
      Promise.race([Promise.all(ps), new Promise(function(r){ setTimeout(r, 3000); })]).then(avisa, avisa);
    }catch(e){ avisa(); }
  }

  // ---- aviso fixo: vantagem/desvantagem ligada (vale para todos os dados da ficha)
  function avisoModo(inst){
    var el = null, ultimo = "";
    function css2(){
      if(document.getElementById("tmf-adv-css")) return;
      var s = document.createElement("style"); s.id = "tmf-adv-css";
      s.textContent = [
        "#tmf-adv{position:fixed;top:66px;left:50%;transform:translateX(-50%);z-index:9500;display:flex;align-items:center;gap:12px;padding:7px 8px 7px 14px;font:700 12px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#fff;border:1px solid;border-radius:2px 14px 2px 14px;box-shadow:0 10px 30px rgba(0,0,0,.45),0 0 0 3px var(--adv-glow);backdrop-filter:blur(6px);max-width:calc(100vw - 24px)}",
        "#tmf-adv.v{background:linear-gradient(180deg,#1f8a3a,#14602a);border-color:#8be3a0;--adv-glow:rgba(70,200,110,.28)}",
        "#tmf-adv.d{background:linear-gradient(180deg,#b3283c,#7d1626);border-color:#f2a0ac;--adv-glow:rgba(230,80,100,.28)}",
        "#tmf-adv i{font-style:normal;font-size:15px;line-height:1}",
        "#tmf-adv small{font:600 11px Saira,system-ui,sans-serif;letter-spacing:.02em;text-transform:none;opacity:.92}",
        "#tmf-adv button{all:unset;cursor:pointer;padding:5px 11px;border:1px solid rgba(255,255,255,.65);border-radius:2px 8px 2px 8px;font:700 10px Cinzel,Georgia,serif;letter-spacing:.12em;background:rgba(0,0,0,.25)}",
        "#tmf-adv button:hover{background:rgba(0,0,0,.45)}#tmf-adv button:focus-visible{outline:2px solid #fff;outline-offset:2px}",
        "#tmf-adv.pulsa{animation:tmfAdvP 2.4s ease-in-out infinite}@keyframes tmfAdvP{50%{box-shadow:0 10px 30px rgba(0,0,0,.45),0 0 0 7px var(--adv-glow)}}",
        "@media (max-width:760px){#tmf-adv small{display:none}}",
        "@media (prefers-reduced-motion:reduce){#tmf-adv.pulsa{animation:none}}"
      ].join("\n");
      document.head.appendChild(s);
    }
    function sync(){
      var s = inst.state || {}, m = s.modoD20 || "normal";
      if(m !== "vantagem" && m !== "desvantagem") m = "normal";
      if(s.titulo || s.portal) m = "normal";
      if(m === ultimo) return; ultimo = m;
      if(m === "normal"){
        if(el){ var e0 = el; el = null; try{ if(root.__terramarSemAnim || reduz.matches){ e0.remove(); } else { var an = e0.animate([{ opacity:1 }, { opacity:0 }], { duration:200, fill:"forwards" }); an.onfinish = function(){ e0.remove(); }; } }catch(x){ e0.remove(); } }
        return;
      }
      css2();
      if(el){ el.remove(); el = null; }
      var adv = m === "vantagem";
      el = document.createElement("div"); el.id = "tmf-adv"; el.className = (adv ? "v" : "d") + " pulsa";
      el.setAttribute("role","status"); el.setAttribute("aria-live","polite");
      var ic = document.createElement("i"); ic.textContent = adv ? "▲" : "▼";
      var tx = document.createElement("span"); tx.textContent = adv ? "Vantagem ativa" : "Desvantagem ativa";
      var sm = document.createElement("small"); sm.textContent = adv ? "Todo dado rola 2× e fica o maior" : "Todo dado rola 2× e fica o menor";
      var bt = document.createElement("button"); bt.type = "button"; bt.textContent = "Voltar ao normal";
      bt.onclick = function(){ try{ inst.setState({ modoD20:"normal" }); }catch(x){} };
      el.appendChild(ic); el.appendChild(tx); el.appendChild(sm); el.appendChild(bt);
      document.body.appendChild(el);
      try{ if(!reduz.matches) el.animate([{ opacity:0, transform:"translate(-50%,-14px) scale(.96)" }, { opacity:1, transform:"translate(-50%,0) scale(1)" }], { duration:320, easing:"cubic-bezier(.2,.9,.3,1.2)" }); }catch(x){}
    }
    var o2 = inst.setState;
    inst.setState = function(p, cb){ var r = o2.call(this, p, cb); if(p && typeof p === "object" && ("modoD20" in p || "titulo" in p || "portal" in p)) setTimeout(sync, 30); return r; };
    setInterval(sync, 500);   // rede de segurança: ficha carregada, estado restaurado, transição adiada
    sync();
    root.__terramarAvisoModo = { sync:sync };
  }
  function arma(){
    css();
    var iv = setInterval(function(){
      var i = root.__terramarInst;
      if(i && i._pronto){ clearInterval(iv); armaVT(i); avisoModo(i); observa();
        // abertura do app: a janela só aparece depois que a ficha montou e pintou o primeiro quadro
        avisaPronto(); }
    }, 80);
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", arma); else arma();
  root.__terramarFluido = { ok:ok };
})(typeof window!=="undefined" ? window : globalThis);
