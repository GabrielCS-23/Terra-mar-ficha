/* Terra-Mar · Músicas da mesa (v4.6).
 * O mestre adiciona links (YouTube, Spotify ou áudio direto); todos ouvem em sincronia, cada um com o próprio volume.
 * O player roda num quadro (musica-player.html); esta aba só comanda e mostra o que está tocando. */
;(function(root){
  "use strict";
  if(typeof document==="undefined") return;

  var M = { lista:[], atual:-1, tocando:false, loop:"nenhum", pos:0, rev:0 };
  var recebido = 0, aplicadoRev = -1, curId = null, quadro = null, quadroOk = false, fila = [], prontoUrl = false;
  var P = { pos:0, dur:0, tocando:false, pronto:false, erro:"", t:0 };   // o que o player reportou
  var vol = 70, mudo = false, video = false, titulos = {}, ui = {}, confLimpar = false, ultAtual = null;
  // vídeos do YouTube com incorporação desligada tocam pela página do YouTube (só no app desktop)
  var modo = "quadro", bloqueadosYT = {}, emAnuncio = false;
  // sincronia: quando a faixa voltou a tocar e quando foi o último salto de correção
  var tocandoDesde = 0, ultSalto = 0;
  // vídeos sem incorporação já conhecidos vão direto para a página do YouTube (sem tentar o quadro antes)
  try{ bloqueadosYT = JSON.parse(root.localStorage.getItem("tmo:ytSemQuadro")||"{}") || {}; }catch(e){ bloqueadosYT = {}; }
  function lembraBloqueado(ref){ bloqueadosYT[ref] = 1; try{ var ks = Object.keys(bloqueadosYT); if(ks.length>300) ks.slice(0, ks.length-300).forEach(function(k){ delete bloqueadosYT[k]; }); root.localStorage.setItem("tmo:ytSemQuadro", JSON.stringify(bloqueadosYT)); }catch(e){} }
  function desk(){ var d = root.terramarDesktop; return d && d.ytCmd && d.aoYt ? d : null; }

  try{ var v0 = parseInt(root.localStorage.getItem("tmo:musVol"),10); if(isFinite(v0)) vol = Math.max(0,Math.min(100,v0)); }catch(e){}

  function cli(){ return root.__terramarCliente; }
  function ehMestre(){ var c = cli(); return !!c && c.papel==="mestre"; }
  function E(tag, cls, txt){ var e = document.createElement(tag); if(cls) e.className = cls; if(txt!=null) e.textContent = txt; return e; }
  function volEf(){ return mudo ? 0 : vol; }
  function cmd(o){ var c = cli(); if(c && c.papel==="mestre") c.musica(o); }
  function hms(ms){ ms = Math.max(0, Math.floor((ms||0)/1000)); var h = Math.floor(ms/3600), m = Math.floor(ms%3600/60), s = ms%60; return (h ? h+":"+(m<10?"0":"") : "")+m+":"+(s<10?"0":"")+s; }
  function alvoPos(){ return M.tocando ? M.pos + (Date.now()-recebido) : M.pos; }
  // onde o player local deve estar agora (a última posição informada + o tempo desde então, se tocando)
  function posLocal(){ return P.pos + (P.tocando ? Math.max(0, Date.now()-P.t) : 0); }
  function atual(){ return M.atual>=0 ? M.lista[M.atual] : null; }
  var TIPO = { yt:"YouTube", sp:"Spotify", audio:"Áudio" };
  function nomeDe(it){ return it ? (it.titulo || (it.tipo==="yt" ? "YouTube · "+it.ref : it.tipo==="sp" ? "Spotify · "+it.ref.split("/")[0] : "Áudio")) : ""; }

  // ---------- quadro do player ----------
  function css(){
    if(document.getElementById("tmu-css")) return;
    var s = E("style"); s.id = "tmu-css";
    s.textContent = [
      "#tmu-box{position:fixed;left:14px;bottom:76px;width:300px;height:170px;z-index:2147482000;background:#050d16;border:1px solid #b98f47;border-radius:2px 14px 2px 14px;overflow:visible;box-shadow:0 14px 40px rgba(0,0,0,.55);opacity:0;pointer-events:none;transform:translateY(12px) scale(.96);transition:opacity .25s,transform .3s cubic-bezier(.2,.9,.3,1.1)}",
      "#tmu-box.on{opacity:1;pointer-events:auto;transform:none}",
      "#tmu-box iframe{width:100%;height:100%;border:0;display:block;border-radius:inherit}",
      "#tmu-box button{position:absolute;right:-1px;top:-28px;border:1px solid #b98f47;border-radius:2px 8px 0 0;background:#0d2136;color:#f6e6bd;font:700 10px Cinzel,Georgia,serif;letter-spacing:.12em;text-transform:uppercase;padding:5px 11px;cursor:pointer;transition:background .15s}#tmu-box button:hover{background:#17395a}",
      ".tmu,.tmr{scrollbar-width:none;-ms-overflow-style:none}.tmu::-webkit-scrollbar{display:none;width:0;height:0}",
      ".tmu{display:flex;flex-direction:column;gap:12px;padding:14px;overflow-y:auto;height:100%;box-sizing:border-box;font:500 13px Saira,system-ui,sans-serif;color:#eaf1f8}",
      ".tmu>*{flex-shrink:0}",
      ".tmu .cd{padding:12px 13px 13px;background:rgba(255,255,255,.04);border:1px solid rgba(216,180,106,.3);border-radius:2px 16px 2px 16px;display:flex;flex-direction:column;gap:10px;animation:tmuUp .38s cubic-bezier(.2,.9,.3,1.05) both;transition:border-color .25s}.tmu .cd:hover{border-color:rgba(216,180,106,.55)}",
      "@keyframes tmuUp{from{opacity:0;transform:translateY(12px)}}",
      ".tmu .ch{display:flex;align-items:center;gap:9px}.tmu .ch i{width:8px;height:8px;transform:rotate(45deg);background:#d8b46a;flex:none;box-shadow:0 0 8px rgba(216,180,106,.6)}.tmu h5{margin:0;font:700 12px Cinzel,Georgia,serif;letter-spacing:.18em;text-transform:uppercase;color:#f6e6bd}.tmu .ch small{margin-left:auto;font-size:10.5px;color:#7f97b0}",
      ".tmu .add{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tmu .add input{grid-column:1/-1;min-width:0;background:#06121f;color:#eaf1f8;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;padding:9px 11px;font:600 13px Saira,system-ui,sans-serif;outline:none;transition:border-color .18s,box-shadow .18s}",
      ".tmu .add input:focus{border-color:#d8b46a;box-shadow:0 0 0 3px rgba(216,180,106,.18)}.tmu .add input::placeholder{color:#5f7791}",
      ".tmu .er{color:#ffb3bf;font-size:12px}.tmu .er:empty{display:none}.tmu .er:not(:empty){padding:8px 10px;border:1px solid rgba(217,72,95,.5);border-radius:2px 10px 2px 10px;background:rgba(217,72,95,.1);animation:tmuUp .25s ease both}",
      ".tmu .dica{font-size:11px;color:#7f97b0;line-height:1.5}",
      ".tmu .np{display:flex;gap:14px;align-items:center;padding:14px;background:linear-gradient(120deg,rgba(216,180,106,.2),rgba(23,57,90,.55));border:1px solid #b98f47;border-radius:2px 18px 2px 18px;position:relative;overflow:hidden;animation:tmuUp .38s cubic-bezier(.2,.9,.3,1.05) both}",
      ".tmu.tocando .np::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(246,230,189,.12) 50%,transparent 65%);transform:translateX(-120%);animation:tmuShine 4.5s ease-in-out infinite;pointer-events:none}@keyframes tmuShine{0%,60%{transform:translateX(-120%)}100%{transform:translateX(120%)}}",
      ".tmu .th{flex:0 0 92px;height:92px;background:#0a1c2d center/cover no-repeat;border:1px solid #b98f47;border-radius:2px 14px 2px 14px;display:flex;align-items:center;justify-content:center;font-size:30px;color:#d8b46a;transition:transform .4s cubic-bezier(.2,.9,.3,1.2);box-shadow:0 6px 16px rgba(0,0,0,.45)}.tmu.tocando .th{transform:scale(1.04)}",
      ".tmu .inf{flex:1;min-width:0}.tmu .inf b{display:block;font:700 15px Cinzel,Georgia,serif;letter-spacing:.04em;color:#f6e6bd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".tmu .sub{font-size:11px;color:#9db1c7;margin-top:4px;display:flex;gap:8px;align-items:center}",
      ".tmu .eq{display:inline-flex;gap:2px;align-items:flex-end;height:14px}.tmu .eq i{display:block;width:3px;border-radius:1px;background:#d8b46a;height:3px;transition:height .3s}",
      ".tmu.tocando .eq i{animation:tmuEq .8s ease-in-out infinite}.tmu.tocando .eq i:nth-child(2){animation-delay:.15s}.tmu.tocando .eq i:nth-child(3){animation-delay:.3s}.tmu.tocando .eq i:nth-child(4){animation-delay:.45s}",
      "@keyframes tmuEq{0%,100%{height:3px}50%{height:14px}}",
      ".tmu.carregando .eq i{animation:tmuEq 1.8s ease-in-out infinite!important;opacity:.55}.tmu.carregando .sub span:last-child{color:#f6e6bd}",
      ".tmu .pb{height:8px;background:#06121f;border:1px solid #2c4a6b;border-radius:4px;margin-top:11px;position:relative;overflow:hidden}.tmu .pb i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#b98f47,#f6e6bd);width:0;transition:width .5s linear}",
      ".tmu .pb.m{cursor:pointer;transition:height .15s,margin .15s}.tmu .pb.m:hover{height:11px;margin-top:9px;margin-bottom:-2px}.tmu .tm{display:flex;justify-content:space-between;font-size:11px;color:#9db1c7;margin-top:4px;font-variant-numeric:tabular-nums}",
      ".tmu .pe{color:#ffb3bf;font-size:11px;margin-top:5px;line-height:1.4}",
      ".tmu .vz{text-align:center;padding:6px;color:#7f97b0}",
      ".tmu .ct{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.tmu .ct .tmo-bt{transition:transform .12s,filter .18s,background .18s}.tmu .ct .tmo-bt:hover{filter:brightness(1.12);transform:translateY(-1px)}.tmu .ct .tmo-bt:active{transform:scale(.94)}",
      ".tmu .ct.main{display:grid;grid-template-columns:auto 1fr auto;gap:8px}.tmu .ct.main .tmo-bt{padding:10px 12px}",
      ".tmu .ct.sec{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tmu .ct.sec .tmo-bt{padding:9px 8px;font-size:10px}",
      ".tmu .ct .tmo-bt[disabled]{opacity:.4}.tmu .ct.sec .tmo-bt:only-child{grid-column:1/-1}",
      ".tmu .vl{display:flex;gap:12px;align-items:center;font-size:12px;color:#c9d6e4}.tmu .vl .tmo-bt{padding:7px 10px;transition:transform .12s}.tmu .vl .tmo-bt:active{transform:scale(.9)}.tmu .vl span{min-width:38px;text-align:right;font:700 12px Cinzel,Georgia,serif;color:#f6e6bd}",
      ".tmu input[type=range]{flex:1;-webkit-appearance:none;appearance:none;height:6px;border-radius:3px;background:#06121f;border:1px solid #2c4a6b;outline:none;cursor:pointer}.tmu input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;transform:rotate(45deg);background:#d8b46a;border:1px solid #f6e6bd;border-radius:2px;transition:transform .15s,box-shadow .15s}.tmu input[type=range]::-webkit-slider-thumb:hover{transform:rotate(45deg) scale(1.25);box-shadow:0 0 10px rgba(216,180,106,.7)}",
      ".tmu input[type=range]::-moz-range-thumb{width:14px;height:14px;background:#d8b46a;border:1px solid #f6e6bd;border-radius:2px}",
      ".tmu .ls{display:flex;flex-direction:column;gap:6px}.tmu .it{display:flex;gap:9px;align-items:center;padding:9px 10px;background:rgba(6,18,31,.55);border:1px solid #2c4a6b;border-left:3px solid #2c4a6b;border-radius:2px 10px 2px 10px;font-size:12.5px;transition:background .2s,border-color .2s,transform .18s;animation:tmuUp .3s ease both}",
      ".tmu .it:nth-child(2){animation-delay:.03s}.tmu .it:nth-child(3){animation-delay:.06s}.tmu .it:nth-child(4){animation-delay:.09s}.tmu .it:nth-child(n+5){animation-delay:.12s}",
      ".tmu .it>span:first-child{width:20px;text-align:center;font:700 11px Cinzel,Georgia,serif;color:#7f97b0;flex:none}",
      ".tmu .it.at{border-color:#b98f47;border-left-color:#d8b46a;background:linear-gradient(90deg,rgba(216,180,106,.2),rgba(6,18,31,.55))}.tmu .it.at>span:first-child{color:#f6e6bd}.tmu .it.m{cursor:pointer}.tmu .it.m:hover{background:#17395a;border-color:#b98f47;transform:translateX(2px)}.tmu .it .n{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#eaf1f8}",
      ".tmu .it em{font-style:normal;font:700 9px Cinzel,Georgia,serif;letter-spacing:.12em;text-transform:uppercase;padding:2px 6px;border-radius:2px 6px 2px 6px;background:#17395a;color:#9db1c7;flex:none}.tmu .it button{all:unset;cursor:pointer;padding:3px 7px;color:#7f97b0;border-radius:2px 6px 2px 6px;transition:color .15s,background .15s,transform .12s}.tmu .it button:hover{color:#f6e6bd;background:rgba(216,180,106,.18)}.tmu .it button:active{transform:scale(.85)}",
      "#tmo-b .tmo-mus{margin-left:6px;color:#d8b46a;animation:tmuEq2 1.4s ease-in-out infinite}@keyframes tmuEq2{50%{opacity:.35}}",
      "@media (prefers-reduced-motion:reduce){.tmu *,.tmu .np::after{animation:none!important;transition:none!important}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  function garanteQuadro(){
    if(quadro) return;
    css();
    var box = E("div"); box.id = "tmu-box";
    var fx = E("button", null, "Fechar vídeo"); fx.onclick = function(){ video = false; box.className = ""; if(ui.vb) ui.vb.setAttribute("aria-pressed","false"); }; box.appendChild(fx);
    var fr = E("iframe"); fr.setAttribute("allow","autoplay; encrypted-media; fullscreen"); fr.setAttribute("title","Player de música");
    box.appendChild(fr); document.body.appendChild(box); quadro = fr; quadro._box = box;
    var d = root.terramarDesktop;
    var abre = function(u){ quadro.src = u; };
    if(d && d.urlPlayer){ d.urlPlayer().then(function(u){ abre(u || new URL("musica-player.html", root.location.href).href); }).catch(function(){ abre(new URL("musica-player.html", root.location.href).href); }); }
    else abre(new URL("musica-player.html", root.location.href).href);
  }
  function enviarAoPlayer(o){
    if(modo==="janela"){ var d = desk(); if(d){ var c = Object.assign({}, o); if(c.c==="vol") c.v = +c.v||0; d.ytCmd(c).catch(function(){}); } return; }
    var m = Object.assign({ tm:"musica" }, o);
    if(!quadroOk || !quadro || !quadro.contentWindow){ fila.push(m); return; }
    try{ quadro.contentWindow.postMessage(m, "*"); }catch(e){}
  }
  function paraJanela(ref){
    var d = desk(), it = atual();
    if(!d || !it || it.tipo!=="yt" || it.ref!==ref) return false;
    lembraBloqueado(ref);
    if(modo!=="janela"){ try{ quadro && quadro.contentWindow && quadro.contentWindow.postMessage({ tm:"musica", c:"parar" }, "*"); }catch(e){} }
    modo = "janela"; P.erro = ""; P.pronto = false; emAnuncio = false;
    d.ytCmd({ c:"load", ref:ref, vol:volEf() }).catch(function(){});
    if(video) d.ytCmd({ c:"mostrar", v:true }).catch(function(){});
    enviaPlayer({ c:"seek", ms:alvoPos() }); enviaPlayer({ c: M.tocando ? "play" : "pause" });
    atualiza(); return true;
  }
  (function(){ var d = desk(); if(d) d.aoYt(function(m){ if(modo!=="janela" || !m) return;
    if(m.e==="anuncio"){ if(!emAnuncio){ emAnuncio = true; P.pronto = false; P.erro = "Anúncio do YouTube… a música começa em seguida."; atualiza(); } return; }
    if(m.e==="janela"){ video = !!m.aberta; if(ui.vb) ui.vb.setAttribute("aria-pressed", String(video)); return; }
    if(emAnuncio && (m.e==="tempo" || m.e==="pronto")){ emAnuncio = false; P.erro = ""; P.pronto = true; enviaPlayer({ c:"seek", ms:alvoPos() }); enviaPlayer({ c: M.tocando ? "play" : "pause" }); atualiza(); }
    if(m.e==="tempo" && m.tocando && !M.tocando) enviaPlayer({ c:"pause" });
    aoEvento(m); }); })();
  root.addEventListener("message", function(ev){
    var m = ev.data; if(!m || m.tm!=="player" || !quadro || ev.source!==quadro.contentWindow) return;
    if(m.e==="iniciado"){ quadroOk = true; var f = fila.splice(0); f.forEach(function(x){ try{ quadro.contentWindow.postMessage(x,"*"); }catch(e){} }); return; }
    if(m.e==="bloqueadoYT"){ if(!paraJanela(m.ref)){ P.erro = desk() ? "" : "Este vídeo não permite ser tocado fora do YouTube. No app de computador ele toca normalmente; aqui, escolha outro link."; atualiza(); } return; }
    if(modo==="janela") return;
    aoEvento(m);
  });
  function aoEvento(m){
    if(m.e==="tempo"){
      var antes = P.carregando;
      if(m.tocando && !P.tocando) tocandoDesde = Date.now();
      P.pos = m.pos||0; P.dur = m.dur||P.dur; P.tocando = !!m.tocando; P.carregando = !!m.carregando; P.t = Date.now();
      if(antes!==P.carregando) estadoTxt();
      return;
    }
    if(m.e==="pronto"){
      P.pronto = true; if(m.dur) P.dur = m.dur; P.erro = "";
      var it = atual(); if(it && m.titulo && !it.titulo && ehMestre()){ it.titulo = m.titulo; cmd({ k:"titulo", id:it.id, titulo:m.titulo }); }
      atualiza(); return;
    }
    if(m.e==="fim"){ var a = atual(); if(a && ehMestre()) cmd({ k:"fim", id:a.id }); return; }
    if(m.e==="erro"){ P.erro = m.t || ""; atualiza(); return; }
    if(m.e==="bloqueado"){ P.erro = "O navegador bloqueou o início automático. Clique em qualquer lugar da janela para ouvir."; atualiza(); }
  }
  function enviaPlayer(c){ enviarAoPlayer(c); }

  // ---------- aplicar o estado da mesa ao player local ----------
  function saiDaJanela(){
    if(modo!=="janela") return;
    modo = "quadro"; emAnuncio = false;
    var d = desk(); if(d) d.ytCmd({ c:"parar" }).catch(function(){});
  }
  function aplicar(duro){
    var it = atual();
    if(!it){ if(curId){ enviaPlayer({ c:"parar" }); saiDaJanela(); curId = null; P = { pos:0, dur:0, tocando:false, pronto:false, erro:"", t:0 }; } return; }
    garanteQuadro();
    if(curId!==it.id){
      curId = it.id; P = { pos:0, dur:0, tocando:false, pronto:false, erro:"", t:0 }; ultSalto = 0;
      saiDaJanela();
      if(it.tipo==="yt" && bloqueadosYT[it.ref] && paraJanela(it.ref)) return;
      enviaPlayer({ c:"load", tipo:it.tipo, ref:it.ref }); enviaPlayer({ c:"vol", v:volEf() }); duro = true;
    }
    // mesma faixa e já perto de onde a mesa está: não salta (um salto faz o YouTube carregar de novo e soluçar)
    else if(duro && P.pronto && P.dur>0 && Date.now()-P.t<2500 && Math.abs(posLocal()-alvoPos())<2500) duro = false;
    if(duro){ ultSalto = Date.now(); enviaPlayer({ c:"seek", ms:alvoPos() }); }
    enviaPlayer({ c: M.tocando ? "play" : "pause" });
  }
  function resolveTitulo(it){
    if(it.titulo || titulos[it.id] || !ehMestre() || it.tipo==="audio" || typeof fetch!=="function") return;
    titulos[it.id] = 1;
    var u = it.tipo==="yt" ? "https://www.youtube.com/oembed?format=json&url="+encodeURIComponent(it.url) : "https://open.spotify.com/oembed?url="+encodeURIComponent(it.url);
    var ac = typeof AbortController==="function" ? new AbortController() : null, tm = setTimeout(function(){ try{ ac && ac.abort(); }catch(e){} }, 5000);
    fetch(u, ac ? { signal:ac.signal } : {}).then(function(r){ return r.json(); }).then(function(j){ clearTimeout(tm); if(j && j.title) cmd({ k:"titulo", id:it.id, titulo:String(j.title).slice(0,120) }); }).catch(function(){ clearTimeout(tm); });
  }
  var ultSigT = null;
  function aoMsg(m){
    if(!m) return;
    var antes = atual() && atual().id;
    M = { lista:m.lista||[], atual:typeof m.atual==="number"?m.atual:-1, tocando:!!m.tocando, loop:m.loop||"nenhum", pos:m.pos||0, rev:m.rev||0 };
    recebido = Date.now();
    var duro = M.rev!==aplicadoRev; aplicadoRev = M.rev;
    aplicar(duro);
    var it = atual();
    if(it && it.id!==antes && M.tocando && !ehMestre()){ try{ root.__terramarAviso && root.__terramarAviso("♪ Tocando agora: "+nomeDe(it)); }catch(e){} }
    M.lista.forEach(resolveTitulo);
    atualiza();
    // o ícone de música na barra só muda quando muda o que toca; mexer na lista não precisa repintar a mesa
    var sigT = (it ? it.id : "")+"|"+M.tocando;
    if(sigT!==ultSigT){ ultSigT = sigT; try{ root.__terramarPintar && root.__terramarPintar(); }catch(e){} }
  }
  // sincronia: corrige só uma deriva grande, com a faixa tocando firme há alguns segundos e sem corrigir de novo logo
  // em seguida (com internet lenta, saltar durante o carregamento fazia o YouTube carregar de novo — o "lag" em ciclo)
  setInterval(function(){
    if(!curId || !M.tocando || !P.pronto) return;
    if(!P.tocando){ if(!P.carregando && !emAnuncio) enviaPlayer({ c:"play" }); return; }
    var agora = Date.now();
    if(P.dur>0 && agora-P.t<1500 && agora-tocandoDesde>4000 && agora-ultSalto>12000 && Math.abs(posLocal()-alvoPos())>4000){
      ultSalto = agora; enviaPlayer({ c:"seek", ms:alvoPos() });
    }
  }, 4000);

  // ---------- aba ----------
  function atualiza(){
    var r = ui.raiz; if(!r || !r.isConnected) return;
    var it = atual(), mestre = ehMestre();
    r.className = "tmu"+(M.tocando && it ? " tocando" : "");
    // cartão
    ui.np.style.display = it ? "flex" : "none"; ui.vazio.style.display = it ? "none" : "block";
    if(it){
      if(ui.ti.textContent!==nomeDe(it)) ui.ti.textContent = nomeDe(it);
      estadoTxt();
      var cap = it.tipo==="yt" ? "url(https://i.ytimg.com/vi/"+it.ref+"/mqdefault.jpg)" : "";
      if(ui.th.dataset.cap!==cap){ ui.th.dataset.cap = cap; ui.th.style.backgroundImage = cap; ui.th.textContent = cap ? "" : (it.tipo==="sp" ? "♫" : "♪"); }
      ui.pe.textContent = P.erro; ui.pe.style.display = P.erro ? "block" : "none";
    }
    // lista: atualizada por diferença — itens que já estão na tela ficam (sem piscar nem animar de novo);
    // só o que entrou é criado e só o que saiu é removido
    listaPinta(mestre);
    if(ui.pp) ui.pp.textContent = M.tocando ? "❚❚ Pausar" : "▶ Tocar";
    if(ui.lp) ui.lp.textContent = M.loop==="faixa" ? "🔂 Repete a faixa" : (M.loop==="lista" ? "🔁 Repete a lista" : "➡ Sem repetição");
    if(ui.lm) ui.lm.textContent = confLimpar ? "Confirmar limpar" : "Limpar lista";
    tempo();
  }
  function estadoTxt(){
    var it = atual(); if(!it || !ui.st || !ui.raiz || !ui.raiz.isConnected) return;
    var est = emAnuncio ? "pulando anúncio…" : (M.tocando && (!P.pronto || P.carregando) ? "carregando…" : (M.tocando ? "tocando" : "pausada"));
    var txt = (TIPO[it.tipo]||"")+" · "+est+(M.loop==="faixa" ? " · repete a faixa" : (M.loop==="lista" ? " · repete a lista" : ""));
    if(ui.st.textContent!==txt) ui.st.textContent = txt;
    ui.raiz.classList.toggle("carregando", M.tocando && (!P.pronto || !!P.carregando || emAnuncio));
  }
  function itemNovo(x, mestre){
    var li = E("div","it"+(mestre?" m":"")); li._id = x.id;
    li._num = E("span"); li.appendChild(li._num);
    li._nome = E("span","n"); li.appendChild(li._nome); li.appendChild(E("em",null,TIPO[x.tipo]||""));
    if(mestre){
      li.onclick = function(){ cmd({ k:"tocar", id:li._id }); };
      [["▲",-1,"Subir"],["▼",1,"Descer"],["✕",0,"Remover"]].forEach(function(b){
        var bt = E("button",null,b[0]); bt.title = b[2]; bt._rot = b[2];
        bt.onclick = function(e){ e.stopPropagation(); if(b[1]) cmd({ k:"mover", id:li._id, d:b[1] }); else cmd({ k:"rem", id:li._id }); };
        li.appendChild(bt);
      });
    }
    return li;
  }
  function listaPinta(mestre){
    var ls = ui.ls; if(!ls) return;
    if(ui.lsMestre!==mestre){ ui.lsMestre = mestre; ls.textContent = ""; ui.lsMapa = {}; }
    var mapa = ui.lsMapa || (ui.lsMapa = {});
    var vazio = ls.querySelector(".dica");
    if(!M.lista.length){
      Object.keys(mapa).forEach(function(k){ if(mapa[k].parentNode) mapa[k].parentNode.removeChild(mapa[k]); }); ui.lsMapa = {};
      if(!vazio) ls.appendChild(E("div","dica", mestre ? "A lista está vazia. Cole um link acima." : "O mestre ainda não adicionou músicas."));
      return;
    }
    if(vazio) vazio.parentNode.removeChild(vazio);
    var vivos = {};
    M.lista.forEach(function(x, i){
      vivos[x.id] = 1;
      var li = mapa[x.id]; if(!li){ li = itemNovo(x, mestre); mapa[x.id] = li; }
      var cls = "it"+(i===M.atual?" at":"")+(mestre?" m":""); if(li.className!==cls) li.className = cls;
      var num = i===M.atual ? (M.tocando?"▶":"❚❚") : String(i+1); if(li._num.textContent!==num) li._num.textContent = num;
      var nm = nomeDe(x); if(li._nome.textContent!==nm){ li._nome.textContent = nm; [].forEach.call(li.querySelectorAll("button"), function(bt){ bt.setAttribute("aria-label", bt._rot+" "+nm); }); }
      // só mexe na posição se estiver fora do lugar (mover um nó reinicia a animação dele)
      if(ls.children[i]!==li) ls.insertBefore(li, ls.children[i]||null);
    });
    Object.keys(mapa).forEach(function(k){ if(!vivos[k]){ var li = mapa[k]; if(li.parentNode) li.parentNode.removeChild(li); delete mapa[k]; } });
  }
  function tempo(){
    var r = ui.raiz; if(!r || !r.isConnected || !ui.pbi) return;
    var dur = P.dur||0, pos = M.tocando && P.pronto && Date.now()-P.t<2000 ? P.pos : alvoPos();
    if(!atual()){ pos = 0; dur = 0; }
    ui.t1.textContent = hms(pos); ui.t2.textContent = dur ? hms(dur) : "—";
    ui.pbi.style.width = dur ? Math.max(0,Math.min(100,pos/dur*100))+"%" : "0%";
  }
  setInterval(tempo, 500);

  function corpo(body){
    css(); ui = {};
    var r = E("div","tmu"); r.id = "tmo-mu"; ui.raiz = r; body.appendChild(r);
    var mestre = ehMestre();
    function cartao(tit, dica){ var c = E("section","cd"), h = E("div","ch"); h.appendChild(E("i")); h.appendChild(E("h5",null,tit)); if(dica) h.appendChild(E("small",null,dica)); c.appendChild(h); r.appendChild(c); return c; }
    if(mestre){
      var cAdd = cartao("Adicionar m\u00fasica","YouTube \u00b7 Spotify \u00b7 \u00e1udio");
      var add = E("div","add"), inp = E("input"); inp.type = "text"; inp.maxLength = 400; inp.placeholder = "Cole o link: YouTube, Spotify ou arquivo de áudio"; inp.setAttribute("aria-label","Link da música");
      var b1 = E("button","tmo-bt","Adicionar"), b2 = E("button","tmo-bt p","Adicionar e tocar");
      var envia = function(tocar){ var u = inp.value.trim(); if(!u) return; ui.er.textContent = ""; cmd({ k:"add", url:u, tocar:!!tocar }); inp.value = ""; };
      b1.onclick = function(){ envia(false); }; b2.onclick = function(){ envia(true); };
      inp.onkeydown = function(e){ if(e.key==="Enter"){ e.preventDefault(); envia(!e.shiftKey); } };
      add.appendChild(inp); add.appendChild(b1); add.appendChild(b2); cAdd.appendChild(add);
      ui.er = E("div","er"); cAdd.appendChild(ui.er);
      cAdd.appendChild(E("div","dica","Enter adiciona e toca; Shift+Enter só adiciona. Não há limite de duração. Todos os jogadores ouvem o que você tocar, em sincronia."));
    } else { ui.er = E("div","er"); r.appendChild(ui.er); }
    var np = E("div","np"); ui.np = np; ui.th = E("div","th"); np.appendChild(ui.th);
    var inf = E("div","inf"); ui.ti = E("b"); inf.appendChild(ui.ti);
    var sub = E("div","sub"); var eq = E("span","eq"); for(var k=0;k<4;k++) eq.appendChild(E("i")); sub.appendChild(eq); ui.st = E("span"); sub.appendChild(ui.st); inf.appendChild(sub);
    var pb = E("div","pb"+(mestre?" m":"")); ui.pbi = E("i"); pb.appendChild(ui.pbi);
    if(mestre){ pb.title = "Clique para ir a outro ponto"; pb.onclick = function(e){ var d = P.dur; if(!d) return; var x = e.offsetX/pb.clientWidth; cmd({ k:"seek", ms:Math.round(x*d) }); }; }
    inf.appendChild(pb); var tm = E("div","tm"); ui.t1 = E("span"); ui.t2 = E("span"); tm.appendChild(ui.t1); tm.appendChild(ui.t2); inf.appendChild(tm);
    ui.pe = E("div","pe"); ui.pe.style.display = "none"; inf.appendChild(ui.pe);
    np.appendChild(inf); r.appendChild(np);
    ui.vazio = E("div","cd vz","\u266a Nada tocando agora."); r.appendChild(ui.vazio);
    var cCtl = cartao("Controles",mestre ? "valem para todos" : "s\u00f3 para voc\u00ea");
    if(mestre){
      var ct = E("div","ct main");
      var ant = E("button","tmo-bt s","⏮"); ant.title = "Anterior"; ant.onclick = function(){ cmd({ k:"ant" }); };
      ui.pp = E("button","tmo-bt p","▶ Tocar"); ui.pp.onclick = function(){ cmd({ k: M.tocando ? "pausa" : "retomar" }); };
      var prx = E("button","tmo-bt s","⏭"); prx.title = "Próxima"; prx.onclick = function(){ cmd({ k:"prox" }); };
      ui.lp = E("button","tmo-bt s","➡ Sem repetição"); ui.lp.onclick = function(){ cmd({ k:"loop", v: M.loop==="nenhum" ? "faixa" : (M.loop==="faixa" ? "lista" : "nenhum") }); };
      ct.appendChild(ant); ct.appendChild(ui.pp); ct.appendChild(prx); cCtl.appendChild(ct);
    }
    var vl = E("div","vl"); var mu = E("button","tmo-bt s", mudo ? "🔇" : "🔊"); mu.title = "Silenciar só para mim";
    var rg = E("input"); rg.type = "range"; rg.min = 0; rg.max = 100; rg.value = vol; rg.setAttribute("aria-label","Volume");
    var nv = E("span",null,vol+"%");
    rg.oninput = function(){ vol = +rg.value; if(vol>0) mudo = false; nv.textContent = vol+"%"; mu.textContent = mudo ? "🔇" : "🔊"; enviaPlayer({ c:"vol", v:volEf() }); try{ root.localStorage.setItem("tmo:musVol", String(vol)); }catch(e){} };
    mu.onclick = function(){ mudo = !mudo; mu.textContent = mudo ? "🔇" : "🔊"; enviaPlayer({ c:"vol", v:volEf() }); };
    vl.appendChild(mu); vl.appendChild(rg); vl.appendChild(nv); cCtl.appendChild(vl);
    var ex = E("div","ct sec"); if(ui.lp) ex.appendChild(ui.lp); ui.vb = E("button","tmo-bt s","Mostrar vídeo / player"); ui.vb.setAttribute("aria-pressed", String(video));
    ui.vb.onclick = function(){
      garanteQuadro(); video = !video; ui.vb.setAttribute("aria-pressed", String(video));
      if(modo==="janela"){ var d = desk(); if(d) d.ytCmd({ c:"mostrar", v:video }).catch(function(){}); quadro._box.className = ""; return; }
      quadro._box.className = video ? "on" : "";
    };
    ex.appendChild(ui.vb);
    if(mestre){ ui.lm = E("button","tmo-bt s","Limpar lista"); ui.lm.onclick = function(){ if(confLimpar){ confLimpar = false; cmd({ k:"limpar" }); } else { confLimpar = true; atualiza(); setTimeout(function(){ confLimpar = false; atualiza(); }, 4000); } }; ex.appendChild(ui.lm); }
    cCtl.appendChild(ex);
    cCtl.appendChild(E("div","dica","Volume e silêncio valem só para você. No Spotify o volume é controlado dentro do próprio player (botão acima) e a música completa exige entrar na sua conta Spotify ali."));
    var cLs = cartao("Lista de m\u00fasicas"); ui.ls = E("div","ls"); cLs.appendChild(ui.ls);
    ui.lsMapa = {}; ui.lsMestre = null; atualiza();
  }
  function parar(){ M = { lista:[], atual:-1, tocando:false, loop:"nenhum", pos:0, rev:0 }; aplicadoRev = -1; aplicar(false); curId = null; }

  root.__terramarMusica = { corpo:corpo, aoMsg:aoMsg, parar:parar, tocando:function(){ return !!(M.tocando && atual()); },
    aoErro:function(t){ if(ui.er && ui.raiz && ui.raiz.isConnected) ui.er.textContent = t || ""; },
    _t:{ estado:function(){ return { M:M, P:P, curId:curId, modo:modo, video:video }; } } };
})(typeof window!=="undefined" ? window : globalThis);
