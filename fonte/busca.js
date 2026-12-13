/* Terra-Mar · busca geral ("/" ou Ctrl+Shift+F) e guia da primeira abertura. */
;(function(root){
  "use strict";
  if(typeof document==="undefined") return;

  function inst(){ return root.__terramarInst; }
  function E(tag, cls, txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  function norm(t){ return String(t==null?"":t).normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase(); }
  function irAba(t){ var I=inst(); if(I) I.setState({tab:t, portal:false, titulo:false}); }

  // ---------- regras escritas à mão (o que o jogador mais pergunta) ----------
  var REGRAS = [
    ["Poder","Poder = (atributos × 3) + (equipamentos × 2) + (habilidades × 1) + treino. Uma ficha em branco tem 150.","atributos"],
    ["Nível","O nível sai do poder acima de 150. Cada nível custa mais que o anterior (28 · n^1,2). O teto é o nível 60.","atributos"],
    ["Modificador de atributo","A cada 5 pontos de atributo, +1 no modificador. Equipamento soma direto no modificador.","atributos"],
    ["Teste de atributo","Rola-se 1d20 + modificador do atributo.","atributos"],
    ["Status","Todo status começa em 20 e vai até 100, em degraus de 20. Treine com 1d20 até fechar a meta do degrau.","status"],
    ["Treino","O treino não mexe no status: acumula progresso rumo à meta. Quando a meta fecha, o status sobe um degrau inteiro.","status"],
    ["Dano","O dano é aplicado na barra escolhida (PA ou PV) e não transborda de uma para a outra.","combate"],
    ["Tipos de dano","Cortante ×1,25 · Perfurante · Impacto · Mágico. O multiplicador só vale com o bônus de tipo ligado.","combate"],
    ["Inventário","Começa com 1 arma simples, 1 armadura e 3 itens. Cada item ocupa slots conforme o peso (P 1, M 2, G 3, GG 4, XGG 5).","inventario"],
    ["Habilidades","Cada habilidade tem alcance, dano, recarga em turnos e descrição. A tecla T passa um turno e reduz as recargas.","habilidades"],
    ["Recarga","T passa um turno para todas as habilidades. A recarga também pode ser em dias.","habilidades"]
  ];

  // ---------- índice ----------
  function indice(){
    var I = inst(), s = I.state, D = root.__terramarDados || {}, L = [];
    function add(tipo, titulo, sub, texto, aba, extra){ L.push({tipo:tipo, titulo:titulo, sub:sub||"", n:norm(titulo+" "+(sub||"")+" "+(texto||"")), nt:norm(titulo), aba:aba, extra:extra}); }
    var TM = D.TAB_META || {};
    (D.TABS || []).forEach(function(t){ var m = TM[t]; if(m) add("Aba", m.t, m.s, "", t); });
    add("Aba", "Mapa", "Mapa de Terra-Mar, pins, trilhas e régua", "mapa", "@mapa");
    add("Aba", "Backups e versões", "Exportar, importar e restaurar a ficha", "backup copia restaurar salvar", "@backup");
    add("Aba", "Guia rápido", "Como usar o app (mestre e jogador)", "ajuda tutorial comecar", "@guia");
    REGRAS.forEach(function(r){ add("Regra", r[0], r[1], "", r[2]); });
    Object.keys(D.RACAS||{}).forEach(function(k){ var r=D.RACAS[k]; add("Raça", k, r.racial||"", "pv "+r.pv+" pa "+r.pa+" desvio "+r.desv, "identidade"); });
    Object.keys(D.ORIGENS||{}).forEach(function(k){ var o=D.ORIGENS[k]; add("Origem", k, (o.bonus?o.bonus+" · ":"")+(o.desc||""), "", "historia"); });
    Object.keys(D.DIVINDADES||{}).forEach(function(k){ add("Divindade", k, D.DIVINDADES[k], "", "historia"); });
    Object.keys(D.ENGRAMAS||{}).forEach(function(k){ add("Engrama", k, D.ENGRAMAS[k], "", "historia"); });
    var vistas = {};
    Object.keys(D.CLASSE_LINHAS||{}).forEach(function(k){ D.CLASSE_LINHAS[k].forEach(function(c,i){ if(!vistas[c]){ vistas[c]=1; add("Classe", c, "Linha "+k+" · rank "+(i+1), "", "identidade"); } }); });
    (D.CLASSES_UNICAS||[]).forEach(function(c){ add("Classe", c, "Classe única", "", "identidade"); });
    [["ST_INFO","Status","status"],["DANO_INFO","Dano","combate"],["AT_INFO","Atributo","atributos"],["ARMADURA_INFO","Armadura","inventario"],["RAR_INFO","Raridade","inventario"]].forEach(function(g){
      var o = D[g[0]]||{}; Object.keys(o).forEach(function(k){ if(k==="—"||!o[k].desc) return; add("Regra", g[1]+": "+k, (o[k].tag?o[k].tag+" · ":"")+o[k].desc, "", g[2]); });
    });
    (D.NACOES||[]).forEach(function(n){ add("Nação", n.nome, (n.lema||"")+(n.governo?" · "+n.governo:""), "", "historia"); });
    // do jogador
    (s.habs||[]).forEach(function(h){ add("Habilidade", h.nome||"Habilidade", (h.range?h.range+" · ":"")+(h.dano?"dano "+h.dano+" · ":"")+(h.desc||"").slice(0,120), h.desc, "habilidades", h.nome); });
    (s.itens||[]).forEach(function(i){ add("Item", i.nome||"Item", (i.qtd>1?"×"+i.qtd+" · ":"")+(i.desc||"").slice(0,120), i.desc, "inventario", i.nome); });
    (s.equip||[]).forEach(function(e){ if(e.nome) add("Item", e.nome, "Equipamento"+(e.raridade&&e.raridade!=="—"?" · "+e.raridade:"")+(e.desc?" · "+e.desc.slice(0,100):""), e.desc, "inventario", e.nome); });
    (s.notas||[]).forEach(function(n){ add("Anotação", n.titulo||"Anotação", (n.cat?n.cat+" · ":"")+(n.corpo||"").slice(0,120), n.corpo, "anotacoes", n.titulo); });
    (s.aliados||[]).forEach(function(a){ add("Aliado", a.nome||"Aliado", (a.categoria||"")+" · "+(a.desc||"").slice(0,100), (a.passivaDesc||"")+" "+(a.habDesc||""), "aliados", a.nome); });
    // lugares do mapa
    var M = root.__terramarMapa;
    if(M && M.lugares) try{ M.lugares().forEach(function(l){ add("Lugar", l.nome, (l.cat||"")+(l.nota?" · "+l.nota.slice(0,100):""), "", "@lugar", l.id); }); }catch(e){}
    return L;
  }
  function pontua(it, ts){
    var p = 0;
    for(var i=0;i<ts.length;i++){
      var t = ts[i], k = it.n.indexOf(t); if(k<0) return -1;
      if(it.nt===t) p += 6; else if(it.nt.indexOf(t)===0) p += 4; else if(it.nt.indexOf(" "+t)>=0) p += 3; else if(it.nt.indexOf(t)>=0) p += 2; else p += 1;
    }
    return p;
  }
  var PESO = {"Habilidade":3,"Item":3,"Lugar":2.5,"Anotação":2,"Aliado":2,"Aba":2,"Regra":1.5};

  // ---------- ação ----------
  function destacar(txt){
    if(!txt) return;
    var alvo = null, n = norm(txt);
    var tent = 0, t = setInterval(function(){
      tent++;
      var c = document.querySelectorAll("input,textarea,span,b,div,h3,h4,p");
      for(var i=0;i<c.length && !alvo;i++){
        var e = c[i]; if(e.closest("#tmx-bs")||e.closest("#tmx-gd")) continue;
        var v = (e.value!=null && e.tagName!=="DIV" && e.tagName!=="SPAN") ? e.value : (e.children.length===0 ? e.textContent : "");
        if(v && norm(v).trim()===n){ alvo = e; }
      }
      if(alvo || tent>8){
        clearInterval(t); if(!alvo) return;
        alvo.scrollIntoView({block:"center",behavior:"smooth"});
        var ant = alvo.style.boxShadow; alvo.style.transition = "box-shadow .3s"; alvo.style.boxShadow = "0 0 0 3px #f6c453, 0 0 22px #f6c453";
        setTimeout(function(){ alvo.style.boxShadow = ant; }, 1800);
      }
    }, 120);
  }
  function executa(it){
    fecharBusca();
    var a = it.aba;
    if(a==="@mapa"){ if(root.__terramarMapa) root.__terramarMapa.abrir(); return; }
    if(a==="@backup"){ if(root.__terramarBackupAbrir) root.__terramarBackupAbrir(); return; }
    if(a==="@guia"){ abrirGuia(); return; }
    if(a==="@lugar"){ if(root.__terramarMapa && root.__terramarMapa.focar) root.__terramarMapa.focar(it.extra); return; }
    irAba(a); if(it.extra) destacar(it.extra);
    else if(it.tipo==="Regra"||it.tipo==="Raça"||it.tipo==="Origem"||it.tipo==="Classe") destacar(it.titulo.replace(/^[^:]*: /,""));
  }

  // ---------- janela da busca ----------
  var bs = null, lista = [], res = [], sel = 0, filtro = "Tudo", elIn = null, elRes = null;
  var FILTROS = ["Tudo","Habilidade","Item","Lugar","Regra","Aba","Anotação"];
  var PLURAL = {"Tudo":"Tudo","Habilidade":"Habilidades","Item":"Itens","Lugar":"Lugares","Regra":"Regras","Aba":"Abas","Anotação":"Anotações"};
  function css(){
    var s = document.createElement("style");
    s.textContent = [
      "#tmx-bs,#tmx-gd{position:fixed;inset:0;z-index:100020;background:rgba(6,10,18,.7);display:flex;justify-content:center;font:500 13px Saira,system-ui,sans-serif;color:#e8eef8;padding:12vh 16px 16px}",
      "#tmx-bs .c{width:min(640px,100%);max-height:76vh;display:flex;flex-direction:column;background:#0f1726;border:1px solid #b99350;box-shadow:0 20px 70px #000a;align-self:flex-start}",
      "#tmx-bs input{all:unset;box-sizing:border-box;padding:15px 18px;font:500 16px Saira,system-ui,sans-serif;color:#fff;border-bottom:1px solid #243350}",
      "#tmx-bs .f{display:flex;gap:6px;flex-wrap:wrap;padding:8px 14px;border-bottom:1px solid #243350}",
      "#tmx-bs .f button{all:unset;cursor:pointer;padding:4px 10px;border:1px solid #33466a;font:600 11px Saira,system-ui,sans-serif;color:#9db1c7;letter-spacing:.06em}",
      "#tmx-bs .f button.on{border-color:#f6c453;color:#14100a;background:#f6c453}",
      "#tmx-bs .f button:focus-visible,#tmx-gd button:focus-visible{outline:2px solid #f6e6bd;outline-offset:2px}",
      "#tmx-bs .r{overflow:auto;flex:1}",
      "#tmx-bs .i{display:grid;grid-template-columns:86px 1fr;gap:10px;padding:9px 16px;cursor:pointer;border-left:3px solid transparent}",
      "#tmx-bs .i.on,#tmx-bs .i:hover{background:#18233a;border-left-color:#f6c453}",
      "#tmx-bs .i small{color:#7f93ad;font:700 10px Saira,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;padding-top:3px}",
      "#tmx-bs .i b{color:#f6e6bd;font-weight:700}#tmx-bs .i span{display:block;color:#9db1c7;font-size:12px;line-height:1.4;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}",
      "#tmx-bs .v{padding:22px;color:#9db1c7;text-align:center}#tmx-bs .rod{padding:7px 16px;border-top:1px solid #243350;color:#7f93ad;font-size:11px}",
      "#tmx-gd .c{width:min(680px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#0f1726;border:1px solid #b99350;box-shadow:0 20px 70px #000a;padding:22px;align-self:center}",
      "#tmx-gd{padding:16px;align-items:center}",
      "#tmx-gd h2{margin:0 0 4px;font:700 17px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#f6e6bd}",
      "#tmx-gd .t{display:flex;gap:8px;margin:12px 0}",
      "#tmx-gd button{all:unset;cursor:pointer;padding:8px 14px;border:1px solid #b99350;color:#f6e6bd;font:700 11px Saira,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;background:#1a2438}",
      "#tmx-gd button.on,#tmx-gd button.p{background:#b99350;color:#14100a}",
      "#tmx-gd ol{margin:8px 0;padding-left:22px;line-height:1.6}#tmx-gd li{margin:7px 0;color:#c9d6e8}#tmx-gd li b{color:#f6e6bd}",
      "#tmx-gd kbd{padding:1px 6px;border:1px solid #4a5f85;border-bottom-width:2px;border-radius:3px;font:600 11px Saira,system-ui,sans-serif;color:#f6e6bd;white-space:nowrap}",
      "@media(max-width:560px){#tmx-bs .i{grid-template-columns:1fr}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  function desenhaRes(){
    elRes.textContent = "";
    if(!res.length){ elRes.appendChild(E("div","v", elIn.value.trim() ? "Nada encontrado para \""+elIn.value.trim()+"\"." : "Digite para buscar habilidades, itens, lugares, regras, raças, classes…")); return; }
    res.forEach(function(it, i){
      var d = E("div","i"+(i===sel?" on":"")); d.setAttribute("role","option"); d.setAttribute("aria-selected", i===sel?"true":"false");
      d.appendChild(E("small",null,it.tipo));
      var c = E("div"); c.appendChild(E("b",null,it.titulo)); if(it.sub) c.appendChild(E("span",null,it.sub)); d.appendChild(c);
      d.onmousedown = function(e){ e.preventDefault(); executa(it); };
      d.onmousemove = function(){ if(sel!==i){ sel=i; marca(); } };
      elRes.appendChild(d);
    });
  }
  function marca(){
    var ch = elRes.children; for(var i=0;i<ch.length;i++){ var on = i===sel; ch[i].classList.toggle("on", on); ch[i].setAttribute("aria-selected", on?"true":"false"); if(on) ch[i].scrollIntoView({block:"nearest"}); }
  }
  function busca(){
    var q = norm(elIn.value).trim(), ts = q ? q.split(/\s+/) : [];
    var base = lista.filter(function(it){ return filtro==="Tudo" || it.tipo===filtro; });
    if(!ts.length){ res = base.filter(function(it){ return it.tipo==="Habilidade"||it.tipo==="Item"||it.tipo==="Aba"; }).slice(0,12); sel = 0; desenhaRes(); return; }
    res = base.map(function(it){ var p = pontua(it, ts); return {it:it, p:p<0?-1:p*(PESO[it.tipo]||1)}; })
      .filter(function(x){ return x.p>=0; }).sort(function(a,b){ return b.p-a.p; }).slice(0,40).map(function(x){ return x.it; });
    sel = 0; desenhaRes();
  }
  function fecharBusca(){ if(bs){ bs.remove(); bs = null; } }
  function abrirBusca(){
    if(!inst() || !inst()._pronto) return;
    if(bs){ fecharBusca(); return; }
    lista = indice(); filtro = "Tudo";
    bs = E("div"); bs.id = "tmx-bs"; bs.setAttribute("role","dialog"); bs.setAttribute("aria-modal","true"); bs.setAttribute("aria-label","Busca geral");
    var c = E("div","c"); bs.appendChild(c);
    elIn = document.createElement("input"); elIn.placeholder = "Buscar habilidade, item, lugar ou regra…"; elIn.setAttribute("aria-label","Buscar"); elIn.setAttribute("role","combobox"); elIn.autocomplete = "off"; elIn.spellcheck = false;
    c.appendChild(elIn);
    var f = E("div","f"); FILTROS.forEach(function(n){ var b = E("button", n===filtro?"on":"", PLURAL[n]); b.setAttribute("aria-pressed", n===filtro?"true":"false"); b.onclick = function(){ filtro = n; [].forEach.call(f.children, function(x){ x.classList.remove("on"); x.setAttribute("aria-pressed","false"); }); b.classList.add("on"); b.setAttribute("aria-pressed","true"); busca(); elIn.focus(); }; f.appendChild(b); });
    c.appendChild(f);
    elRes = E("div","r"); elRes.setAttribute("role","listbox"); c.appendChild(elRes);
    c.appendChild(E("div","rod","↑ ↓ para navegar · Enter abre · Esc fecha · / abre a busca de qualquer tela"));
    bs.addEventListener("mousedown", function(e){ if(e.target===bs) fecharBusca(); });
    elIn.addEventListener("input", busca);
    elIn.addEventListener("keydown", function(e){
      if(e.key==="ArrowDown"){ e.preventDefault(); if(res.length){ sel = (sel+1)%res.length; marca(); } }
      else if(e.key==="ArrowUp"){ e.preventDefault(); if(res.length){ sel = (sel-1+res.length)%res.length; marca(); } }
      else if(e.key==="Enter"){ e.preventDefault(); if(res[sel]) executa(res[sel]); }
      else if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); fecharBusca(); }
      else if(e.key==="Tab"){ /* deixa o foco ir para os filtros */ }
      e.stopPropagation();
    });
    document.body.appendChild(bs); busca(); elIn.focus();
  }
  root.__terramarBusca = abrirBusca;

  // ---------- guia ----------
  var gd = null;
  var GUIA = {
    mestre: [
      ["Abra a mesa","Em Online (canto inferior esquerdo) → <b>Sou o mestre</b> → <b>Abrir a mesa</b>. O app liga o servidor neste PC."],
      ["Chame os jogadores","Entre todos na mesma rede do Radmin VPN. Use <b>Copiar convite</b> e mande o endereço e o código da mesa."],
      ["Veja e edite fichas","Na aba Jogadores, <b>Abrir ficha</b> leva você até a ficha do jogador. <b>Voltar à minha</b> traz você de volta, sem misturar as fichas."],
      ["Mapa e mesa tática","O Mapa tem pins, trilhas, régua em km e tempo de viagem. Marque <b>Todos veem a minha mesa tática</b> na aba Mostrar para dividir o tabuleiro."],
      ["Combate","Use a aba Combate para iniciativa e dano. O dano mexe nas barras de PV e PA do jogador."],
      ["Segurança","<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd> abre Backups e versões. A mesa também guarda uma cópia por dia."],
      ["Painel do Mestre","Com a mesa aberta, <kbd>P</kbd> abre o Painel do Mestre: grupo, combate, bestiário, recompensas, diário, sons e o resto ficam nas seções da lateral. O painel segue a aparência da sua ficha."]
    ],
    jogador: [
      ["Entre na mesa","Abra o Radmin VPN, depois em Online → <b>Entrar na mesa de um mestre</b>. Digite o endereço, o código e seu nome."],
      ["Sua ficha","Tudo que você muda é salvo na mesa do mestre na hora. Se cair a conexão, o app reconecta e continua de onde parou."],
      ["Achar qualquer coisa","Aperte <kbd>/</kbd> para buscar habilidade, item, lugar ou regra."],
      ["Atalhos","<kbd>1</kbd>–<kbd>9</kbd> trocam de aba · <kbd>D</kbd> rola 1d20 · <kbd>T</kbd> passa um turno · <kbd>Ctrl</kbd>+<kbd>K</kbd> anotação rápida · <kbd>?</kbd> lista completa."],
      ["Backups","<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd>: o app guarda versões da sua ficha neste computador. Dá para exportar, importar e voltar a uma versão anterior."],
      ["Aparência","Em Opções, toque num dos cartões: Terra-Mar de dia, Terra-Mar à noite, Blood ou Oblivion. Se o PC engasgar, deixe <b>Animações da ficha</b> em Leves."],
      ["Tela de título","As setas <kbd>↑</kbd> <kbd>↓</kbd> andam pelo menu e <kbd>Enter</kbd> confirma: Iniciar aventura, Continuar sessão, Mesa online ou Mapa."]
    ]
  };
  function fechaGuia(){ if(gd){ gd.remove(); gd = null; } try{ localStorage.setItem("tmx:guia","1"); }catch(e){} }
  function abrirGuia(papel){
    if(gd) return;
    gd = E("div"); gd.id = "tmx-gd"; gd.setAttribute("role","dialog"); gd.setAttribute("aria-modal","true"); gd.setAttribute("aria-label","Guia rápido");
    var c = E("div","c"); gd.appendChild(c);
    var cur = papel || "mestre";
    function pinta(){
      c.textContent = "";
      c.appendChild(E("h2",null,"Guia rápido"));
      var p = E("p",null,"Bem-vindo a Fabulas: Terra-Mar. Escolha seu papel — dá para reabrir este guia buscando \"guia\" (/)."); p.style.color = "var(--gb-rol-txt,#9db1c7)"; c.appendChild(p);
      var t = E("div","t");
      [["mestre","Sou o mestre"],["jogador","Sou jogador"]].forEach(function(x){ var b = E("button", x[0]===cur?"on":"", x[1]); b.setAttribute("aria-pressed", x[0]===cur?"true":"false"); b.onclick = function(){ cur = x[0]; pinta(); }; t.appendChild(b); });
      c.appendChild(t);
      var ol = E("ol"); GUIA[cur].forEach(function(g){ var li = E("li"); li.innerHTML = "<b>"+g[0]+".</b> "+g[1]; ol.appendChild(li); }); c.appendChild(ol);
      var ok = E("button","p","Entendi, vamos jogar"); ok.onclick = fechaGuia; c.appendChild(ok);
      ok.focus();
    }
    pinta(); document.body.appendChild(gd);
  }
  root.__terramarGuia = abrirGuia;

  // ---------- teclas ----------
  function digitando(e){ var t = e.target; return t && (t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable); }
  document.addEventListener("keydown", function(e){
    if(e.key==="Escape" && gd){ fechaGuia(); return; }
    var busq = (e.key==="/" && !e.ctrlKey && !e.metaKey && !e.altKey && !digitando(e)) || ((e.ctrlKey||e.metaKey) && e.shiftKey && (e.key==="f"||e.key==="F"));
    if(busq){
      var I = inst(); if(!I || I.state.titulo) return;
      e.preventDefault(); abrirBusca();
    }
  }, true);

  // primeira abertura: mostra o guia uma vez (não em automação)
  function iniciar(){
    css();
    var visto = false; try{ visto = !!localStorage.getItem("tmx:guia"); }catch(e){}
    if(visto || (navigator && navigator.webdriver)) return;
    var t = setInterval(function(){
      var I = inst(); if(!I || !I._pronto) return;
      if(I.state.titulo || I.state.portal) return;
      clearInterval(t); setTimeout(function(){ abrirGuia(); }, 600);
    }, 700);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})(typeof window!=="undefined" ? window : globalThis);
