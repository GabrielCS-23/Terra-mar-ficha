/* Terra-Mar · extras locais (funcionam com ou sem mesa online):
 * migração de versão da ficha, backups no próprio app (exportar, importar com confirmação, restaurar). */
;(function(root){
  "use strict";
  if(typeof document==="undefined") return;

  var FICHA_V = 7, APP_V = "5.6.3";
  var STATUS_KEYS = ["vida","fadiga","sede","fome","sanidade","calor","frio","doencas"];
  root.__terramarVersao = {ficha:FICHA_V, app:APP_V};

  // ---------- migração ----------
  // Cada passo recebe a ficha na versão n e devolve a versão n+1, sem mexer no original.
  var MIGR = {
    1: function(d){ return d; },
    2: function(d){ // v3 passou a guardar o degrau fechado de cada status
      var st = (d.st && typeof d.st==="object") ? d.st : {}, mx = {};
      STATUS_KEYS.forEach(function(k){ var v=+st[k]||0; mx[k]=Math.max(20,Math.min(100,Math.floor(v/20)*20)); });
      var o = Object.assign({}, d); o.stMax = (d.stMax && typeof d.stMax==="object") ? d.stMax : mx; return o;
    },
    3: function(d){ return d; }, // v4: só o carimbo de versão
    6: function(d){ // v7: cura/PA viram tipos de dano (PV, PA) da rolagem de DANO; alvos de 1 a 5; sem efeito elemental na habilidade
      var o = Object.assign({}, d);
      if(Array.isArray(d.habs)) o.habs = d.habs.map(function(h){
        if(!h || typeof h!=="object") return h;
        var n = Object.assign({}, h), vazio = function(x){ return !x || x==="—"; };
        if(typeof n.cura==="string" && n.cura.trim() && (!n.danoTipo || n.danoTipo==="—")){ n.danoTipo = "PV"; if(vazio(n.dano)) n.dano = n.cura.trim(); }
        else if(typeof n.curaPA==="string" && n.curaPA.trim() && (!n.danoTipo || n.danoTipo==="—")){ n.danoTipo = "PA"; if(vazio(n.dano)) n.dano = n.curaPA.trim(); }
        n.alvo = n.alvo==="todos" ? "5" : (n.alvo==="aliado" ? "1" : (/^[1-5]$/.test(String(n.alvo)) ? String(n.alvo) : "si"));
        delete n.cura; delete n.curaPA; delete n.efTipo; delete n.efLv; return n;
      });
      return o;
    },
    5: function(d){ // v6: habilidades ganham alvo e efeito elemental
      var o = Object.assign({}, d);
      if(Array.isArray(d.habs)) o.habs = d.habs.map(function(h){ if(!h || typeof h!=="object") return h; var n = Object.assign({ alvo:"si", efTipo:"", efLv:1 }, h); return n; });
      return o;
    },
    4: function(d){ // v5: nível de habilidade vai de 1 a 5; ganha cura de PV/PA
      var o = Object.assign({}, d);
      if(Array.isArray(d.habs)) o.habs = d.habs.map(function(h){
        if(!h || typeof h!=="object") return h;
        var n = Object.assign({}, h); n.lv = Math.max(1, Math.min(5, Math.floor(+h.lv)||1));
        if(typeof n.cura!=="string") n.cura = ""; if(typeof n.curaPA!=="string") n.curaPA = ""; return n;
      });
      return o;
    }
  };
  function migrar(d){
    if(!d || typeof d!=="object" || d._sistema!=="fabulas-terra-mar") return {d:d, de:0, para:0, nova:false};
    var de = Math.floor(+d._versao); if(!(de>=1)) de = 1;
    if(de > FICHA_V) return {d:d, de:de, para:de, nova:true};
    var c = Object.assign({}, d), v = de;
    while(v < FICHA_V){ var f = MIGR[v]; if(f) c = f(c); v++; }
    c._versao = FICHA_V; c._app = APP_V;
    return {d:c, de:de, para:FICHA_V, nova:false};
  }
  root.__terramarMigrar = migrar;

  // ---------- armazenamento (IndexedDB) ----------
  var DB = null;
  function abre(){
    if(DB) return DB;
    DB = new Promise(function(ok, no){
      try{
        var rq = indexedDB.open("terramar-backups", 1);
        rq.onupgradeneeded = function(){ rq.result.createObjectStore("b", {keyPath:"id", autoIncrement:true}); };
        rq.onsuccess = function(){ ok(rq.result); };
        rq.onerror = function(){ no(rq.error); };
      }catch(e){ no(e); }
    });
    DB.catch(function(){ DB = null; });
    return DB;
  }
  function tx(modo, fn){
    return abre().then(function(db){ return new Promise(function(ok, no){
      var t = db.transaction("b", modo), s = t.objectStore("b"), r = fn(s);
      t.oncomplete = function(){ ok(r && r.result); }; t.onerror = t.onabort = function(){ no(t.error); };
    }); });
  }
  var BK = {
    listar: function(){ return tx("readonly", function(s){ return s.getAll(); }).then(function(l){ return (l||[]).sort(function(a,b){ return b.ts-a.ts; }); }); },
    obter: function(id){ return tx("readonly", function(s){ return s.get(id); }); },
    apagar: function(id){ return tx("readwrite", function(s){ return s.delete(id); }); },
    guardar: function(json, motivo, manual){
      var nome = "ficha", poder = null;
      try{ var o = JSON.parse(json); nome = o.nome || "ficha"; }catch(e){}
      var reg = {ts:Date.now(), motivo:motivo, manual:!!manual, nome:nome, bytes:json.length, json:json};
      return tx("readwrite", function(s){ return s.add(reg); }).then(function(){ return BK.podar(); }).then(function(){ return reg; });
    },
    podar: function(){
      return BK.listar().then(function(l){
        var aut = l.filter(function(x){ return !x.manual; }), man = l.filter(function(x){ return x.manual; });
        var sobra = aut.slice(20).concat(man.slice(20));
        return Promise.all(sobra.map(function(x){ return BK.apagar(x.id); }));
      });
    }
  };
  root.__terramarBackups = BK;

  // ---------- utilidades ----------
  function inst(){ return root.__terramarInst; }
  function aviso(t){ if(root.__terramarAviso) root.__terramarAviso(t); }
  function E(tag, cls, txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  function hash(str){
    var h1=0xdeadbeef, h2=0x41c6ce57;
    for(var i=0;i<str.length;i++){ var c=str.charCodeAt(i); h1=Math.imul(h1^c,2654435761); h2=Math.imul(h2^c,1597334677); }
    return (h1>>>0).toString(36)+(h2>>>0).toString(36)+str.length;
  }
  function tam(b){ return b>1048576 ? (b/1048576).toFixed(1)+" MB" : Math.max(1,Math.round(b/1024))+" KB"; }
  function quando(ts){ var d=new Date(ts); return d.toLocaleDateString("pt-BR")+" "+d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}); }
  function alheio(){ return !!root.__terramarAlheio; }
  // Fechar a janela logo depois de editar: grava na hora o que o autosave (que espera ~1 s) ainda não gravou.
  function gravaAoFechar(){
    try{
      var I = inst(); if(!I || !I._pronto || I._sessaoLida===false || root.__terramarAlheio) return;
      var bruto = I.brutoFicha(); if(bruto === I._ultSalvo) return;
      var D = root.terramarDesktop;
      if(D && D.gravarSessaoAgora) D.gravarSessaoAgora(bruto);
      else if(D && D.gravarSessao) D.gravarSessao(bruto);
      try{ localStorage.setItem("terramar:ficha", bruto); }catch(e){ if(D && D.gravarSessao){ try{ localStorage.removeItem("terramar:ficha"); }catch(e2){} } }
      I._ultSalvo = bruto;
    }catch(e){}
  }
  root.addEventListener("beforeunload", gravaAoFechar);
  root.addEventListener("pagehide", gravaAoFechar);
  function jsonAtual(){ var I=inst(); return I ? JSON.stringify(I.dadosFicha()) : null; }
  function salvarAgora(motivo, manual){
    var j = jsonAtual(); if(!j) return Promise.resolve(null);
    ultimoHash = hash(j);
    return BK.guardar(j, motivo, manual).catch(function(){ return null; });
  }
  function baixar(nome, json){
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([json],{type:"application/json"}));
    a.download = String(nome||"ficha").replace(/[^\p{L}\p{N} _-]/gu,"").trim().replace(/\s+/g,"-").toLowerCase()+".json";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
  }

  // ---------- painel ----------
  var painel = null, previa = null, ultimoHash = "";
  function css(){
    var s = document.createElement("style");
    s.textContent = [
      "#tmx-bk{position:fixed;inset:0;z-index:100010;background:rgba(6,10,18,.72);display:grid;place-items:center;padding:16px;font:500 13px Saira,system-ui,sans-serif;color:#e8eef8}",
      "#tmx-bk .c{width:min(680px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#0f1726;border:1px solid #b99350;box-shadow:0 20px 70px #000a;padding:20px 22px}",
      "#tmx-bk h2{margin:0 0 4px;font:700 17px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#f6e6bd}",
      "#tmx-bk p,#tmx-bk small{color:#9db1c7;line-height:1.5}",
      "#tmx-bk .l{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}",
      "#tmx-bk button{all:unset;cursor:pointer;padding:8px 13px;border:1px solid #b99350;color:#f6e6bd;font:700 11px Saira,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;background:#1a2438}",
      "#tmx-bk button:hover{background:#243350}#tmx-bk button.d{border-color:#e0566e;color:#ffd5db}#tmx-bk button.p{background:#b99350;color:#14100a}",
      "#tmx-bk button:focus-visible{outline:2px solid #f6e6bd;outline-offset:2px}",
      "#tmx-bk .r{display:grid;grid-template-columns:1fr auto;gap:6px 10px;padding:9px 0;border-top:1px solid #243350;align-items:center}",
      "#tmx-bk .r b{color:#f6e6bd}#tmx-bk .r .a{display:flex;gap:6px;flex-wrap:wrap}",
      "#tmx-bk .pv{margin:10px 0;padding:12px;border:1px dashed #b99350;background:#141d30}",
      "#tmx-bk .x{position:absolute}",
      "@media(max-width:560px){#tmx-bk .r{grid-template-columns:1fr}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  function fecha(){ if(painel){ painel.remove(); painel = null; } previa = null; }
  function confirma(btn, rotulo, fn){
    btn.onclick = function(){
      if(btn.dataset.c){ fn(); return; }
      btn.dataset.c = "1"; var t0 = btn.textContent; btn.textContent = rotulo; btn.classList.add("d");
      setTimeout(function(){ if(btn.isConnected){ btn.dataset.c=""; btn.textContent=t0; btn.classList.remove("d"); } }, 4000);
    };
  }
  function descreve(d, mig){
    var I = inst(), poder = "", nivel = "";
    try{
      var ant = I.state, tmp = d;
      var a = Object.values(d.attrs||{}).reduce(function(x,y){ return x+(+y||0); },0);
      poder = " · atributos somam "+a;
    }catch(e){}
    var v = "versão da ficha v"+mig.de+(mig.nova ? " (mais nova que este app, v"+FICHA_V+")" : mig.de<FICHA_V ? " → será atualizada para v"+FICHA_V : " (atual)");
    return (d.nome||"sem nome")+" · "+(d.raca||"?")+" · "+(d.classe||"?")+poder+" · "+v;
  }
  function pintarPrevia(box){
    box.textContent = "";
    if(!previa) return;
    var d = previa.mig.d, I = inst();
    box.className = "pv";
    box.appendChild(E("b", null, "Importar: "+descreve(d, previa.mig)));
    box.appendChild(E("p", null, "A ficha aberta ("+(I.state.nome||"sem nome")+") será substituída. Uma cópia dela é guardada antes, e você pode voltar pelo histórico abaixo."+(previa.mig.nova ? " Atenção: campos criados numa versão mais nova podem ser ignorados." : "")));
    var l = E("div","l");
    var ok = E("button","p","Confirmar importação"), no = E("button",null,"Cancelar");
    ok.onclick = function(){
      salvarAgora("antes de importar "+(d.nome||"ficha"), false).then(function(){
        if(previa.mig.de && previa.mig.de<FICHA_V) BK.guardar(previa.bruto, "arquivo original v"+previa.mig.de+" (antes da atualização)", false).catch(function(){});
        var res = I.aplicarFicha(previa.bruto_obj);
        aviso(res ? "Ficha importada: "+(d.nome||"sem nome")+(previa.mig.de<FICHA_V && !previa.mig.nova ? " (atualizada de v"+previa.mig.de+" para v"+FICHA_V+", nada foi perdido)." : ".") : "Este arquivo não é uma ficha Terra-Mar.");
        previa = null; desenha();
      });
    };
    no.onclick = function(){ previa = null; desenha(); };
    l.appendChild(ok); l.appendChild(no); box.appendChild(l);
  }
  function desenha(){
    if(!painel) return;
    var c = painel.firstChild; c.textContent = "";
    c.appendChild(E("h2", null, "Backups e versões"));
    c.appendChild(E("p", null, "Guardados neste computador. O app cria uma cópia automática a cada alteração relevante (a cada 5 min no máximo) e antes de importar, restaurar ou apagar. Ficam as 20 mais recentes automáticas e até 20 manuais."));
    if(alheio()){ c.appendChild(E("p", null, "Você está na ficha de outro jogador: backups e importação ficam desativados aqui. Volte para a sua ficha.")); var f0=E("button",null,"Fechar"); f0.onclick=fecha; c.appendChild(f0); return; }
    var l = E("div","l");
    var b1 = E("button","p","Criar backup agora"), b2 = E("button",null,"Exportar ficha (.json)"), b3 = E("button",null,"Importar de arquivo…"), b4 = E("button",null,"Fechar");
    var inp = document.createElement("input"); inp.type="file"; inp.accept="application/json,.json"; inp.style.display="none";
    b1.onclick = function(){ salvarAgora("manual", true).then(function(r){ aviso(r ? "Backup criado." : "Não foi possível criar o backup neste navegador."); desenha(); }); };
    b2.onclick = function(){ var I0 = inst(), j = JSON.stringify(I0.dadosExport ? I0.dadosExport() : I0.dadosFicha(),null,2); baixar(inst().state.nome, j); aviso("Ficha exportada."); };
    b3.onclick = function(){ inp.click(); };
    b4.onclick = fecha;
    inp.onchange = function(){
      var f = inp.files && inp.files[0]; inp.value = ""; if(!f) return;
      if(f.size > 12*1024*1024){ aviso("Arquivo muito grande."); return; }
      var rd = new FileReader();
      rd.onerror = function(){ aviso("Não foi possível ler o arquivo."); };
      rd.onload = function(){
        var o; try{ o = JSON.parse(String(rd.result)); }catch(e){ aviso("JSON inválido — o arquivo está corrompido."); return; }
        var m = migrar(o);
        if(!m.de){ aviso("Este arquivo não é uma ficha Terra-Mar."); return; }
        previa = {mig:m, bruto:String(rd.result), bruto_obj:o}; desenha();
      };
      rd.readAsText(f);
    };
    [b1,b2,b3,b4,inp].forEach(function(x){ l.appendChild(x); }); c.appendChild(l);
    var pv = E("div"); c.appendChild(pv); pintarPrevia(pv);
    var lista = E("div"); c.appendChild(lista); lista.appendChild(E("small", null, "Carregando…"));
    BK.listar().then(function(ls){
      lista.textContent = "";
      if(!ls.length){ lista.appendChild(E("small", null, "Nenhuma cópia ainda.")); return; }
      ls.forEach(function(x){
        var r = E("div","r"), t = E("div"); t.appendChild(E("b", null, quando(x.ts)+" · "+x.nome)); t.appendChild(document.createElement("br"));
        t.appendChild(E("small", null, (x.manual?"manual":"automático")+" · "+x.motivo+" · "+tam(x.bytes)));
        var a = E("div","a");
        var rs = E("button",null,"Restaurar"), bx = E("button",null,"Baixar"), ap = E("button",null,"Apagar");
        confirma(rs, "Confirmar restauração", function(){
          salvarAgora("antes de restaurar "+quando(x.ts), false).then(function(){
            var res = false; try{ var o = JSON.parse(x.json); res = inst().aplicarFicha(migrar(o).d); }catch(e){}
            aviso(res ? "Ficha restaurada para a versão de "+quando(x.ts)+"." : "Essa cópia não pôde ser restaurada.");
            desenha();
          });
        });
        bx.onclick = function(){ baixar(x.nome+"-"+new Date(x.ts).toISOString().slice(0,16).replace(/[:T]/g,"-"), x.json); };
        confirma(ap, "Apagar mesmo?", function(){ BK.apagar(x.id).then(desenha); });
        a.appendChild(rs); a.appendChild(bx); a.appendChild(ap); r.appendChild(t); r.appendChild(a); lista.appendChild(r);
      });
    }).catch(function(){ lista.textContent = ""; lista.appendChild(E("small", null, "O armazenamento de backups não está disponível aqui. Use Exportar para guardar um arquivo.")); });
  }
  function abrir(){
    if(painel){ fecha(); return; }
    painel = E("div"); painel.id = "tmx-bk"; painel.setAttribute("role","dialog"); painel.setAttribute("aria-modal","true"); painel.setAttribute("aria-label","Backups e versões");
    painel.appendChild(E("div","c"));
    painel.addEventListener("mousedown", function(e){ if(e.target===painel) fecha(); });
    document.body.appendChild(painel); desenha();
    var f = painel.querySelector("button"); if(f) f.focus();
  }
  root.__terramarBackupAbrir = abrir;

  // ---------- ganchos ----------
  function ganchos(I){
    // reset: copia antes de apagar tudo
    var orig = I.setState.bind(I);
    I.setState = function(p, cb){
      try{
        if(p && typeof p==="object" && p.desvioSorteado==="" && p.formaIbins===null && p.historia==="" && p.nome==="Novo aventureiro" && I.fichaEditada && I.fichaEditada() && !alheio()) salvarAgora("antes de apagar a ficha", false);
      }catch(e){}
      return orig(p, cb);
    };
    // importação pelo botão "Carregar": copia antes de substituir
    document.addEventListener("change", function(e){
      var t = e.target; if(t && t.type==="file" && t===I._json && !alheio() && I.fichaEditada && I.fichaEditada()) salvarAgora("antes de carregar arquivo", false);
    }, true);
    // aviso de migração ao abrir ficha antiga
    var oa = I.aplicarFicha.bind(I);
    I.aplicarFicha = function(d, mv){
      var m = null; try{ m = migrar(d); }catch(e){}
      var r = oa(d, mv);
      try{
        if(r && m && m.de && !mv){
          if(m.nova) aviso("Esta ficha foi criada numa versão mais nova do app (v"+m.de+"). Alguns campos podem não ser reconhecidos.");
          else if(m.de < FICHA_V && !root.__terramarExato) aviso("Ficha antiga (v"+m.de+") atualizada para v"+FICHA_V+". Nada foi perdido.");
        }
      }catch(e){}
      return r;
    };
    // cópias automáticas
    var ult = 0;
    setInterval(function(){
      try{
        if(!I._pronto || I.state.portal || I.state.titulo || alheio() || !I.fichaEditada()) return;
        if(Date.now()-ult < 300000) return;
        var j = jsonAtual(); if(!j || hash(j)===ultimoHash) return;
        ult = Date.now(); ultimoHash = hash(j); BK.guardar(j, "automático", false).catch(function(){});
      }catch(e){}
    }, 30000);
    // 5.6.2: artes de herói perdidas pelo filtro antigo (formato AVIF/BMP/SVG... descartado ao reabrir).
    // Uma vez por versão: procura nas cópias automáticas e devolve só as artes nesses formatos que faltam hoje,
    // convertidas para PNG/JPEG. Uma arte apagada de propósito em PNG/JPEG nunca volta por aqui.
    setTimeout(function recuperaArtes(){
      try{
        if(!I._pronto || I._sessaoLida===false){ setTimeout(recuperaArtes, 1500); return; }
        if(alheio()) return;
        var marca = "tmo:artesRecuperadas"; if(root.localStorage.getItem(marca)==="5.6.2") return;
        BK.listar().then(function(l){
          var achou = {}, atuais = I.state.portraits || {};
          var vivos = {}; (I.state.heroes||[]).forEach(function(h){ if(h && h.nome) vivos[h.nome] = 1; }); if(I.state.nome) vivos[I.state.nome] = 1;
          (l||[]).forEach(function(x){
            var o; try{ o = JSON.parse(x.json); }catch(e){ return; }
            var ps = o && o.portraits; if(!ps || typeof ps!=="object") return;
            Object.keys(ps).forEach(function(k){
              var v = ps[k];
              if(achou[k] || atuais[k] || !vivos[k] || typeof v!=="string") return;
              if(/^data:image\/[a-z0-9.+-]+;base64,/i.test(v) && !/^data:image\/(png|jpe?g|webp|gif);/i.test(v)) achou[k] = v;
            });
          });
          var nomes = Object.keys(achou);
          try{ root.localStorage.setItem(marca, "5.6.2"); }catch(e){}
          if(!nomes.length) return;
          var feitos = 0, conv = {};
          nomes.forEach(function(k){
            I.comprimir(achou[k], 1800, function(url){
              conv[k] = url;
              if(++feitos < nomes.length) return;
              I.setState(function(st){ var p = Object.assign({}, st.portraits); Object.keys(conv).forEach(function(n){ if(!p[n]) p[n] = conv[n]; });
                return { portraits:p, portrait: p[st.nome] || st.portrait }; });
              aviso(nomes.length===1 ? "Arte de "+nomes[0]+" recuperada de uma cópia de segurança." : nomes.length+" artes de heróis recuperadas de cópias de segurança.");
            });
          });
        }).catch(function(){});
      }catch(e){}
    }, 2500);
    // botão na tela de Salvar/Carregar e atalho
    document.addEventListener("click", function(e){ var b = e.target && e.target.closest && e.target.closest("[data-tmx-backup]"); if(b) abrir(); });
    var pinta = function(){
      var inp = document.querySelector('input[type=file][accept="application/json,.json"]');
      if(!inp || document.querySelector("[data-tmx-backup]")) return;
      var ref = inp.previousElementSibling && inp.previousElementSibling.previousElementSibling; if(!ref) return;
      var b = ref.cloneNode(true); b.removeAttribute("sc-camel-on-click"); b.setAttribute("data-tmx-backup","1");
      b.setAttribute("aria-label","Backups e versões da ficha");
      var sv = b.querySelector("svg"); sv = sv ? sv.cloneNode(true) : null;
      b.textContent = ""; if(sv) b.appendChild(sv);
      b.appendChild(document.createTextNode("Backups e versões"));
      b.style.color = ""; inp.parentNode.insertBefore(b, inp);
    };
    new MutationObserver(pinta).observe(document.body, {childList:true, subtree:true}); pinta();
  }
  document.addEventListener("keydown", function(e){
    if((e.ctrlKey||e.metaKey) && e.shiftKey && (e.key==="b"||e.key==="B")){ e.preventDefault(); abrir(); }
    else if(e.key==="Escape" && painel){ fecha(); }
  });

  function iniciar(){
    css();
    var t = setInterval(function(){
      var I = inst(); if(!I || !I._pronto) return;
      clearInterval(t); ganchos(I);
      // primeira cópia do dia, se a ficha já tem conteúdo
      BK.listar().then(function(l){ if(!l.length || Date.now()-l[0].ts > 3600000) setTimeout(function(){ if(I.fichaEditada() && !alheio() && !I.state.portal) salvarAgora("início da sessão", false); }, 15000); }).catch(function(){});
    }, 300);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})(typeof window!=="undefined" ? window : globalThis);
