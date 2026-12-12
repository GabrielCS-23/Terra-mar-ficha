/* Terra-Mar · limites de campos (v4.6).
 * 1) Campos numéricos aplicam o teto/piso enquanto a pessoa digita (antes só valia ao sair do campo).
 * 2) Caixas de texto têm tamanho máximo por tipo de campo: nada quebra o layout nem pesa na digitação. */
;(function(root){
  "use strict";
  if(typeof document==="undefined") return;

  // prefixo do data-fld -> máximo de caracteres (nunca acima do que o saneador da ficha aceita)
  var LIM = [
    ["nota-c-",4000],["historia",4000],["nota-t-",60],["buscaNota",80],
    ["al-desc-",600],["al-pd-",400],["al-hd-",400],["al-pn-",60],["al-hn-",60],["al-nome-",60],["al-cat-",30],
    ["hab-desc-",600],["hab-nome-",60],["hab-range-",20],["hab-dano-",40],["hab-turno-",20],
    ["item-desc-",600],["item-nome-",60],["eq-desc-",600],["eq-nome-",60],
    ["mmno-",500],["mmtag-",24],["quadro-",40],["tk-nome-",18],["hero-nome-",60],
    ["dano-dado-",12],["desvioManual",12],["dmg",8],["formula",24],["nome",60]
  ];
  function limiteDe(el){
    var k = el.getAttribute && el.getAttribute("data-fld");
    if(k){ for(var i=0;i<LIM.length;i++){ if(k.indexOf(LIM[i][0])===0) return LIM[i][1]; } }
    if(el.tagName==="TEXTAREA") return 1000;
    return 80;
  }
  // 1) tamanho: ao focar, o campo ganha maxLength (cobre digitar e colar)
  document.addEventListener("focusin", function(e){
    var el = e.target; if(!el || !el.tagName) return;
    var t = el.tagName;
    if(t==="TEXTAREA" || (t==="INPUT" && (!el.type || el.type==="text" || el.type==="search"))){
      if(el.closest && el.closest("#tmo-p,#tmm,#tmx-bs")) return;       // painéis próprios já têm os seus limites
      if(!el.getAttribute("maxlength")) el.maxLength = limiteDe(el);
    }
  }, true);
  // texto já salvo acima do limite (ficha antiga) não é cortado à força; só deixa de crescer.

  // 2) números: aplica o limite enquanto digita
  var timers = new WeakMap();
  function aplicaAgora(el){
    var inst = root.__terramarInst; if(!inst || !el.isConnected) return;
    var v = el.value; if(v==="" || v==="-") return;
    var n = parseFloat(v); if(!isFinite(n)) return;
    var mx = el.getAttribute("max"), mn = el.getAttribute("min");
    var lim = n;
    if(mx!=="" && mx!=null && n>parseFloat(mx)) lim = parseFloat(mx);
    if(mn!=="" && mn!=null && n<parseFloat(mn)) lim = parseFloat(mn);
    if(lim!==n) el.value = String(lim);
    // o estado da ficha já foi atualizado e limitado pelo handler a cada tecla; aqui só mostramos o valor final no campo em foco
    setTimeout(function(){ try{ if(inst.syncFields) inst.syncFields(el); }catch(e){} }, 40);
  }
  document.addEventListener("input", function(e){
    var el = e.target;
    if(!el || el.tagName!=="INPUT" || el.type!=="number" || !el.getAttribute("data-fld")) return;
    var t = timers.get(el); if(t) clearTimeout(t);
    timers.set(el, setTimeout(function(){ aplicaAgora(el); }, 180));
  }, true);
  root.__terramarLimites = { limiteDe:limiteDe };
})(typeof window!=="undefined" ? window : globalThis);
