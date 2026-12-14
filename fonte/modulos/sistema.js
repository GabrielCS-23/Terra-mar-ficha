
/* ===== 5.0: heróis guardados (Fichas/herois), aviso de atualização e contador do bloqueador ===== */
(function(root){
  "use strict";
  var $=function(id){ return document.getElementById(id); };
  function E(tag, cls, txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  var D=function(){ return root.terramarDesktop; }, inst=function(){ return root.__terramarInst; };
  function css(){
    if($("tmo-sis-css")) return;
    var s=E("style"); s.id="tmo-sis-css";
    s.textContent=[
      ".tmo-hb{position:fixed;inset:0;z-index:99997;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(2,8,16,.62)}",
      ".tmo-hb .cx{position:relative;width:min(620px,100%);max-height:calc(100vh - 40px);overflow:auto;box-sizing:border-box;padding:24px;color:#e9eef5;background:linear-gradient(180deg,rgba(27,68,104,.99),rgba(8,22,38,.99));border:1px solid #b98f47;border-radius:2px 24px 2px 24px;box-shadow:0 24px 70px #000d;font:13px Saira,system-ui,sans-serif}",
      ".tmo-hb small.k{display:block;font:700 10px Cinzel,Georgia,serif;letter-spacing:.24em;text-transform:uppercase;color:#b98f47}.tmo-hb h4{margin:6px 0 4px;font:700 22px Cinzel,Georgia,serif;letter-spacing:.08em;color:#f6e6bd}.tmo-hb p.s{margin:0 0 14px;color:#c9d6e4;line-height:1.5}",
      ".tmo-hb .fx{all:unset;position:absolute;top:12px;right:16px;cursor:pointer;font-size:20px;color:#9db1c7;padding:4px 8px}.tmo-hb .fx:hover{color:#fff}",
      ".tmo-hb .ls{display:flex;flex-direction:column;gap:6px}.tmo-hb .h{display:grid;grid-template-columns:38px 1fr auto;gap:12px;align-items:center;padding:10px 12px;border:1px solid #2c4a6b;border-radius:2px 12px 2px 12px;background:rgba(6,18,31,.55)}",
      ".tmo-hb .h .av{width:38px;height:38px;display:grid;place-items:center;border:1px solid #b98f47;transform:rotate(45deg) scale(.78);font:700 15px Cinzel,Georgia,serif;color:#f6e6bd}.tmo-hb .h .av span{transform:rotate(-45deg)}",
      ".tmo-hb .h b{display:block;font:700 14px Cinzel,Georgia,serif;letter-spacing:.05em;color:#f6e6bd}.tmo-hb .h small{display:block;font-size:11.5px;color:#9db1c7}.tmo-hb .h .tag{display:inline-block;margin-left:6px;padding:1px 7px;font-size:10px;border-radius:2px 6px 2px 6px;background:#1d4a38;color:#a7f0cb}.tmo-hb .h .tag.ap{background:#5a1f2a;color:#ffb3bf}",
      ".tmo-hb .bt{all:unset;box-sizing:border-box;cursor:pointer;padding:9px 14px;font:700 10.5px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;border-radius:2px 10px 2px 10px;color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border:1px solid #b98f47}.tmo-hb .bt.s{color:#c9d6e4;background:#0d2136;border-color:#2c4a6b}.tmo-hb .bt:disabled{opacity:.4;cursor:default}.tmo-hb .bt:focus-visible{outline:2px solid #fff}",
      ".tmo-hb .rd{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;flex-wrap:wrap}.tmo-hb .vz{padding:18px;text-align:center;color:#9db1c7}",
      "#tmo-upd{position:fixed;right:18px;bottom:58px;z-index:99990;display:none;align-items:center;gap:12px;max-width:420px;padding:12px 14px;color:#e9eef5;font:13px Saira,system-ui,sans-serif;background:linear-gradient(180deg,rgba(27,68,104,.98),rgba(8,22,38,.98));border:1px solid #b98f47;border-radius:2px 16px 2px 16px;box-shadow:0 14px 40px #000a}",
      "#tmo-upd.on{display:flex;animation:tmo-updIn .35s ease}@keyframes tmo-updIn{from{opacity:0;transform:translateY(8px)}}#tmo-upd b{color:#f6e6bd}#tmo-upd .br{height:4px;margin-top:6px;background:rgba(0,0,0,.4);border-radius:2px;overflow:hidden}#tmo-upd .br i{display:block;height:100%;background:linear-gradient(90deg,#d8b46a,#f6e6bd)}",
      "#tmo-upd button{all:unset;cursor:pointer;flex:none;padding:8px 12px;font:700 10.5px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border:1px solid #b98f47;border-radius:2px 10px 2px 10px}#tmo-upd button.x{color:#9db1c7;background:none;border:none;font-size:16px;padding:4px}"
    ].join("\n");
    document.head.appendChild(s);
  }
  // ---------- heróis guardados ----------
  function fecha(){ var m=$("tmo-hb"); if(m) m.remove(); }
  function abrir(){
    var d=D(); if(!d || !d.listarHerois) return;
    css(); fecha();
    var m=E("div","tmo-hb"); m.id="tmo-hb"; m.setAttribute("role","dialog"); m.setAttribute("aria-modal","true"); m.setAttribute("aria-label","Heróis guardados");
    var cx=E("div","cx"); m.appendChild(cx);
    var fx=E("button","fx","×"); fx.type="button"; fx.setAttribute("aria-label","Fechar"); fx.onclick=fecha; cx.appendChild(fx);
    cx.appendChild(E("small","k","Backup da estante")); cx.appendChild(E("h4",null,"Heróis guardados"));
    cx.appendChild(E("p","s","Cada herói também fica num arquivo próprio em Fichas/herois, atualizado sozinho. Os apagados da estante continuam lá: traga de volta com um clique. Para levar um herói para outro PC, copie o arquivo dele e use Ficha ▸ Carregar ficha."));
    var ls=E("div","ls"); ls.appendChild(E("div","vz","Carregando…")); cx.appendChild(ls);
    var rd=E("div","rd"), pa=E("button","bt s","Abrir a pasta"); pa.type="button"; pa.onclick=function(){ try{ d.abrirPastaHerois(); }catch(e){} }; rd.appendChild(pa); rd.appendChild(E("small",null,"")); cx.appendChild(rd);
    m.addEventListener("mousedown", function(e){ if(e.target===m) fecha(); });
    m.addEventListener("keydown", function(e){ e.stopPropagation(); if(e.key==="Escape") fecha(); });
    document.body.appendChild(m);
    d.listarHerois().then(function(lista){ pinta(ls, lista||[]); }).catch(function(){ ls.textContent=""; ls.appendChild(E("div","vz","Não consegui ler a pasta de heróis.")); });
    setTimeout(function(){ fx.focus(); }, 30);
  }
  function pinta(ls, lista){
    var I=inst(), st=I&&I.state, est=(st&&st.heroes)||[], lim=(I&&I.LIMITE_HEROIS)||10;
    ls.textContent="";
    if(!lista.length){ ls.appendChild(E("div","vz","Ainda não há heróis guardados. O backup começa assim que você mexer numa ficha.")); return; }
    lista.forEach(function(h){
      var na=est.some(function(x){ return (h.id && x.id===h.id) || x.nome===h.nome; });
      var r=E("div","h"), av=E("div","av"); av.appendChild(E("span",null,(h.nome||"?").charAt(0).toUpperCase())); r.appendChild(av);
      var tx=E("div"), b=E("b",null,h.nome); var tg=E("span","tag"+(na?"":" ap"), na?"na estante":"fora da estante"); b.appendChild(tg); tx.appendChild(b);
      tx.appendChild(E("small",null,[h.raca,h.classe].filter(Boolean).join(" · ")+" · guardado em "+new Date(h.salvo).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})));
      r.appendChild(tx);
      var bt=E("button","bt",na?"Já está":"Trazer de volta"); bt.type="button"; bt.disabled=na || est.length>=lim;
      if(!na && est.length>=lim) bt.title="A estante já tem "+lim+" heróis. Apague um para trazer outro.";
      bt.onclick=function(){ trazer(h, bt, ls); };
      r.appendChild(bt); ls.appendChild(r);
    });
  }
  function trazer(h, bt, ls){
    var d=D(), I=inst(); if(!d || !I) return;
    bt.disabled=true; bt.textContent="…";
    d.lerHeroi(h.arq).then(function(txt){
      var f; try{ f=JSON.parse(txt); }catch(e){ bt.textContent="Arquivo estragado"; return; }
      var meta=f._heroi||{}; delete f._heroi; delete f._sistema;
      var lim=I.LIMITE_HEROIS||10;
      I.setState(function(st){
        var hs=Array.isArray(st.heroes)?st.heroes:[];
        if(hs.length>=lim || hs.some(function(x){ return (meta.id && x.id===meta.id) || x.nome===(meta.nome||f.nome); })) return null;
        var id=meta.id || ("h"+Date.now().toString(36));
        f.heroiAtual=id;
        var nome=meta.nome||f.nome||"Herói";
        return { heroes: hs.concat([{ id:id, nome:nome, raca:meta.raca||f.raca||"Humano", classe:meta.classe||f.classe||"Guerreiro", glyph:nome.charAt(0).toUpperCase(), nivel:1, poder:0, cor:"var(--c3)", nacao:"ferro-porto", ficha:JSON.stringify(f) }]) };
      }, function(){
        try{ I.say((meta.nome||f.nome)+" voltou para a estante."); }catch(e){}
        d.listarHerois().then(function(l){ pinta(ls, l||[]); });
      });
    }).catch(function(){ bt.textContent="Erro"; });
  }

  // ---------- aviso de atualização ----------
  function aviso(o){
    css();
    var el=$("tmo-upd"); if(!el){ el=E("div"); el.id="tmo-upd"; el.setAttribute("role","status"); document.body.appendChild(el); }
    if(o.e==="procurando" || o.e==="nada"){ return; }
    el.textContent="";
    var tx=E("div"); tx.style.flex="1";
    if(o.e==="disponivel" || o.e==="baixando"){
      tx.appendChild(document.createTextNode("Baixando a versão nova"+(o.v?" ("+o.v+")":"")+"…"));
      if(o.p!=null){ var br=E("div","br"), i=E("i"); i.style.width=o.p+"%"; br.appendChild(i); tx.appendChild(br); }
      el.appendChild(tx);
    } else if(o.e==="pronta"){
      tx.appendChild(E("b",null,"Versão "+(o.v||"nova")+" pronta. ")); tx.appendChild(document.createTextNode("Ela entra quando você fechar o app, ou agora:"));
      el.appendChild(tx);
      var b=E("button",null,"Reiniciar e atualizar"); b.type="button"; b.onclick=function(){ b.disabled=true; b.textContent="Reiniciando…"; D().instalarAtualizacao(); }; el.appendChild(b);   // a ficha é gravada ao fechar a janela
    } else if(o.e==="erro"){ return; }
    var x=E("button","x","×"); x.type="button"; x.setAttribute("aria-label","Fechar aviso"); x.onclick=function(){ el.classList.remove("on"); }; el.appendChild(x);
    el.classList.add("on");
  }
  root.__terramarHerois = { abrir:abrir, fechar:fecha, _aviso:aviso };
  function liga(){
    var d=D(), I=inst(); if(!I || !I.state){ setTimeout(liga, 500); return; }
    if(d && d.aoAtualizacao) d.aoAtualizacao(aviso);
    if(d && d.anuncios){
      var conta=function(){ d.anuncios().then(function(r){ var I2=inst(); if(!r || !I2) return; if(I2.state.anuncios!==r.ligado || (I2.state.anunciosN|0)!==(r.bloqueados|0)) I2.setState({ anuncios:r.ligado, anunciosN:r.bloqueados|0 }); }).catch(function(){}); };
      conta(); setInterval(conta, 15000);
    }
  }
  if(document.readyState!=="loading") setTimeout(liga, 300); else document.addEventListener("DOMContentLoaded", function(){ setTimeout(liga, 300); });
})(window);
