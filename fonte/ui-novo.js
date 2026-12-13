
  // =====================  interface  =====================
  var cliente=null, aberto=false, grande=false, abaPeq="chat", abaGrande="jogadores", aba="chat", confirma=null, host=null, ocupado=false, naoLidas=0, sigConexao="";
  var cards=new Map(), feedEl=null, inputEl=null, sigCb="";
  var cbQ=5, cbAlvo="pa", cbCond="Atordoado", cbRod=2, cbCd=0;
  var CONDS=["Atordoado","Sangrando","Envenenado","Queimando","Congelado","Caído","Cego","Silenciado","Enraizado","Assustado","Protegido","Inspirado","Invisível"];
  var esc = function(t){ return String(t==null?"":t).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); };
  function E(tag, cls, txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  function $(id){ return document.getElementById(id); }
  var ponte = function(){ return root.terramarDesktop && root.terramarDesktop.iniciarMesa ? root.terramarDesktop : null; };
  var euId = function(){ return cliente.papel==="mestre" ? "mestre" : cliente.id; };
  var hora = function(ts){ return new Date(ts||Date.now()).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}); };
  function ha(ts){
    if(!ts) return "ainda não editou";
    var s = Math.max(0, Math.round((Date.now()-ts)/1000));
    if(s<10) return "editado agora";
    if(s<60) return "editado há "+s+" s";
    if(s<3600) return "editado há "+Math.round(s/60)+" min";
    if(s<86400) return "editado há "+Math.round(s/3600)+" h";
    return "editado em "+new Date(ts).toLocaleDateString("pt-BR");
  }

  function css(){
    var s=document.createElement("style");
    s.textContent=[
    "#tmo-b,#tmo-p,#tmo-n,#tmo-t,#tmo-p *{box-sizing:border-box}",
    "html{scrollbar-width:thin;scrollbar-color:#b98f47 #0a1a2c}*{scrollbar-width:thin;scrollbar-color:rgba(185,143,71,.7) transparent}",
    "::-webkit-scrollbar{width:11px;height:11px}::-webkit-scrollbar-track{background:rgba(6,18,31,.55);border-left:1px solid rgba(216,180,106,.12)}::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#d8b46a,#8d6a2c);border-radius:6px 2px 6px 2px;border:2px solid #0a1a2c;min-height:36px}::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,#f6e6bd,#b98f47)}::-webkit-scrollbar-thumb:active{background:#f6e6bd}::-webkit-scrollbar-corner{background:transparent}",
    ".tmo-feed,.tmo-rol{scrollbar-width:thin;scroll-behavior:smooth}.tmo-feed::-webkit-scrollbar,.tmo-rol::-webkit-scrollbar{width:7px}.tmo-feed::-webkit-scrollbar-track,.tmo-rol::-webkit-scrollbar-track{background:transparent;border:0}.tmo-feed::-webkit-scrollbar-thumb,.tmo-rol::-webkit-scrollbar-thumb{background:rgba(216,180,106,.45);border:1px solid transparent;background-clip:padding-box;border-radius:4px}.tmo-feed::-webkit-scrollbar-thumb:hover,.tmo-rol::-webkit-scrollbar-thumb:hover{background:rgba(246,230,189,.8);background-clip:padding-box}",
    "#tmo-p.sem-barra .tmo-rol::-webkit-scrollbar{display:none}",
    ".tmo-tab{transition:color .2s,background .2s}.tmo-tab::after{content:'';position:absolute;left:12%;right:12%;bottom:-2px;height:2px;background:#d8b46a;transform:scaleX(0);transition:transform .28s cubic-bezier(.3,.9,.3,1)}.tmo-tab.on::after{transform:scaleX(1)}.tmo-tab.on{border-bottom-color:transparent!important}.tmo-tab:hover{background:rgba(216,180,106,.08)}",
    ".tmo-bt{transition:transform .12s,filter .18s,box-shadow .18s,background .2s}.tmo-bt:hover{filter:brightness(1.1)}.tmo-bt:active{transform:scale(.95)}",
    "#tmo-b{transition:transform .18s,border-color .2s,box-shadow .2s}#tmo-b:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(0,0,0,.5)}#tmo-b:active{transform:scale(.97)}",
    ".tmo-card{transition:border-color .3s,background .3s,transform .2s,box-shadow .2s}.tmo-card:hover{transform:translateY(-1px);box-shadow:0 6px 16px rgba(0,0,0,.35)}.tmo-m,.tmo-roll{transition:background .2s}",
    ".tmo-in input{transition:border-color .18s,box-shadow .18s}.tmo-in input:focus{border-color:#d8b46a;box-shadow:0 0 0 3px rgba(216,180,106,.18)}",
    "#tmo-p{transition:opacity .2s,transform .24s}#tmo-p.fecha{display:flex;opacity:0;transform:translateY(14px) scale(.97);pointer-events:none}",
    "#tmo-n.on{animation:tmo-pop .25s ease}",

    "button:focus-visible,[role=button]:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible,a:focus-visible,[tabindex]:focus-visible{outline:2px solid #f6c453!important;outline-offset:2px}",
    "#tmo-b{position:fixed;left:14px;bottom:46px;z-index:99990;display:flex;align-items:center;gap:9px;font:700 12px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#f6e6bd;background:linear-gradient(180deg,#1b4468,#0d2136);border:1px solid #b98f47;border-radius:2px 14px 2px 14px;padding:10px 18px 10px 14px;cursor:pointer;box-shadow:0 6px 20px #000a}",
    "#tmo-b:hover{border-color:#f6e6bd}#tmo-b small{font:600 10px Saira,system-ui,sans-serif;letter-spacing:.04em;color:#9db1c7;text-transform:none}",
    ".tmo-dot{width:9px;height:9px;transform:rotate(45deg);background:#778;flex:none}.on .tmo-dot,.tmo-dot.on{background:#4fd18b;box-shadow:0 0 8px #4fd18b}.ct .tmo-dot,.tmo-dot.ct{background:#e8b060;animation:tmo-p 1s infinite}.er .tmo-dot{background:#e0566e}",
    "@keyframes tmo-p{50%{opacity:.25}}",
    ".tmo-bd{min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#e0566e;color:#fff;font:700 11px Saira,system-ui,sans-serif;display:grid;place-items:center;letter-spacing:0}",
    "#tmo-p{position:fixed;left:14px;bottom:96px;z-index:99990;width:430px;max-width:calc(100vw - 28px);height:min(72vh,620px);display:none;flex-direction:column;background:linear-gradient(180deg,rgba(15,40,66,.985),rgba(8,22,38,.985));border:1px solid #b98f47;border-radius:2px 20px 2px 20px;box-shadow:0 16px 48px #000c,inset 0 0 0 1px rgba(246,230,189,.07);color:#e9eef5;font:13px Saira,system-ui,sans-serif;overflow:hidden}",
    "#tmo-p.on{display:flex}",
    ".tmo-hd{display:flex;align-items:center;gap:10px;padding:13px 16px 9px}.tmo-ti{flex:1;min-width:0}.tmo-ti b{display:block;font:700 14px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#f6e6bd}.tmo-ti span{font-size:11px;color:#9db1c7}",
    ".tmo-fx{all:unset;cursor:pointer;color:#9db1c7;font-size:18px;padding:2px 8px}.tmo-fx:hover{color:#f6e6bd}",
    ".tmo-tabs{display:flex;flex-wrap:wrap;padding:0 10px;border-bottom:1px solid rgba(216,180,106,.35)}",
    ".tmo-tab{all:unset;cursor:pointer;position:relative;font:700 11px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#8aa0b8;padding:10px 13px;border-bottom:2px solid transparent;margin-bottom:-1px}.tmo-tab:hover{color:#f6e6bd}.tmo-tab.on{color:#f6e6bd;border-bottom-color:#d8b46a}.tmo-tab .tmo-bd{position:absolute;top:2px;right:-4px;height:15px;min-width:15px;font-size:10px}",
    ".tmo-body{flex:1;min-height:0;display:flex;flex-direction:column}.tmo-rol{flex:1;overflow-y:auto;padding:14px 16px 16px}",
    ".tmo-tools{display:flex;gap:8px;align-items:center;padding:8px 14px;border-bottom:1px solid rgba(255,255,255,.07);font-size:11px;color:#9db1c7}.tmo-tools label{display:flex;gap:6px;align-items:center;cursor:pointer;margin-left:auto}.tmo-tools input{accent-color:#d8b46a}",
    ".tmo-bt{all:unset;cursor:pointer;text-align:center;font:700 11px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);padding:9px 14px;border-radius:2px 10px 2px 10px}.tmo-bt:hover{filter:brightness(1.08)}.tmo-bt[disabled]{opacity:.5;cursor:default}",
    ".tmo-bt.s{color:#f6e6bd;background:#17395a;box-shadow:inset 0 0 0 1px #2c4a6b}.tmo-bt.d{color:#fff;background:#c0364b}.tmo-bt.p{padding:5px 10px;font-size:10px}",
    ".tmo-feed{flex:1;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:9px}",
    ".tmo-m{max-width:92%;align-self:flex-start;padding:7px 11px 8px;background:rgba(255,255,255,.06);border-radius:2px 12px 2px 12px;line-height:1.4;word-break:break-word}.tmo-m.eu{align-self:flex-end;background:rgba(46,143,190,.22)}",
    ".tmo-m header{display:flex;gap:7px;align-items:baseline;font-size:11px;color:#9db1c7;margin-bottom:2px}.tmo-m header b{font:700 12px Cinzel,Georgia,serif;letter-spacing:.06em;color:#f6e6bd;cursor:pointer}.tmo-m header time{margin-left:auto;opacity:.7}.tmo-m p{margin:0;white-space:pre-wrap;color:#eaf1f8}",
    ".tmo-m.sus{background:rgba(150,110,210,.2);box-shadow:inset 0 0 0 1px rgba(190,150,255,.35)}.tmo-m.sus header em{color:#cdb2ff;font-style:normal}",
    ".tmo-sis{align-self:center;font-size:11px;letter-spacing:.04em;color:#8aa0b8;padding:2px 10px}",
    ".tmo-roll{align-self:stretch;display:grid;grid-template-columns:1fr auto;align-items:center;gap:1px 14px;padding:9px 13px;background:linear-gradient(90deg,rgba(255,255,255,.07),rgba(255,255,255,.02));border-left:4px solid var(--c,#d8b46a);border-radius:2px 14px 2px 14px}",
    ".tmo-roll .q{grid-column:1/-1;font-size:11px;color:#9db1c7}.tmo-roll .q b{font:700 12px Cinzel,Georgia,serif;letter-spacing:.06em;color:#f6e6bd}.tmo-roll .l{font-weight:600;color:#eaf1f8}.tmo-roll .dt{font-size:11px;color:#9db1c7;grid-column:1}.tmo-roll .v{font:700 11px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:var(--c,#d8b46a)}",
    ".tmo-roll .n{grid-row:2/5;grid-column:2;font:700 34px/1 Cinzel,Georgia,serif;color:var(--c,#f6e6bd);text-shadow:0 0 16px var(--c,transparent);text-align:right;min-width:52px}",
    ".tmo-roll .pr{display:flex;gap:6px;margin-top:3px}.tmo-roll .pr i{font-style:normal;font-size:11px;padding:1px 7px;border-radius:2px 8px 2px 8px;background:rgba(255,255,255,.1);color:#9db1c7;text-decoration:line-through}.tmo-roll .pr i.k{text-decoration:none;color:#0d2136;background:var(--c,#d8b46a);font-weight:700}",
    ".tmo-roll.ex .n{font-size:40px}.tmo-roll.sec .q::after{content:'SECRETA';margin-left:8px;padding:1px 6px;border-radius:8px;background:#7a1f2b;color:#fff;font-size:9px;letter-spacing:.12em}",
    ".tmo-in{display:flex;gap:8px;padding:10px 12px;border-top:1px solid rgba(216,180,106,.3);background:rgba(0,0,0,.18)}.tmo-in input{flex:1;min-width:0;background:#06121f;color:#eaf1f8;border:1px solid #2c4a6b;border-radius:2px 10px 2px 10px;padding:9px 12px;font:13px Saira,system-ui,sans-serif}.tmo-in input:focus{outline:2px solid #d8b46a;outline-offset:1px}",
    ".tmo-dica{padding:0 14px 8px;font-size:10px;color:#6f86a0;background:rgba(0,0,0,.18)}",
    ".tmo-card{margin:0 0 11px;padding:12px;background:rgba(255,255,255,.04);border:1px solid rgba(216,180,106,.28);border-radius:2px 16px 2px 16px;transition:border-color .3s}.tmo-card.vendo{border-color:#d8b46a;background:rgba(216,180,106,.08)}.tmo-card.off{opacity:.62}",
    ".tmo-ct{display:flex;gap:12px;align-items:center}.tmo-av{width:50px;height:50px;flex:none;border-radius:2px 14px 2px 14px;background:#17395a center/cover;border:1px solid #b98f47;display:grid;place-items:center;font:700 20px Cinzel,Georgia,serif;color:#f6e6bd}",
    ".tmo-ci{flex:1;min-width:0}.tmo-ci b{display:block;font:700 14px Cinzel,Georgia,serif;letter-spacing:.05em;color:#f6e6bd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tmo-ci span{display:block;font-size:11px;color:#9db1c7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tmo-vt{display:flex;align-items:center;gap:8px;margin-top:9px}.tmo-vt em{font:700 10px Cinzel,Georgia,serif;font-style:normal;letter-spacing:.14em;width:20px;color:#9db1c7}.tmo-bar{flex:1;height:9px;background:rgba(255,255,255,.1);transform:skewX(-22deg);overflow:hidden}.tmo-bar i{display:block;height:100%;width:0;transition:width .55s cubic-bezier(.2,.8,.2,1),background .4s}",
    ".tmo-bar.pv i{background:linear-gradient(90deg,#c0364b,#ff7d8f)}.tmo-bar.pv.bx i{background:linear-gradient(90deg,#8a1020,#e0364b);animation:tmo-p 1s infinite}.tmo-bar.pa i{background:linear-gradient(90deg,#2e8fbe,#7fd0ff)}",
    ".tmo-vt span{font:600 12px Saira,system-ui,sans-serif;min-width:54px;text-align:right;color:#eaf1f8}.tmo-q{all:unset;cursor:pointer;width:24px;height:22px;text-align:center;line-height:22px;font:700 14px Saira,system-ui,sans-serif;color:#f6e6bd;background:#17395a;box-shadow:inset 0 0 0 1px #2c4a6b;border-radius:2px 8px 2px 8px}.tmo-q:hover{background:#245580}",
    ".tmo-ac{display:flex;gap:8px;margin-top:10px}",
    ".tmo-cx label{display:block;margin:12px 0 4px;font:700 10px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#9db1c7}.tmo-cx input{width:100%;background:#06121f;color:#eaf1f8;border:1px solid #2c4a6b;border-radius:2px 10px 2px 10px;padding:9px 12px;font:13px Saira,system-ui,sans-serif}.tmo-cx input:focus{outline:2px solid #d8b46a;outline-offset:1px}.tmo-cx input[readonly]{font:600 14px ui-monospace,Consolas,monospace;color:#f6e6bd}",
    ".tmo-cx h5{margin:20px 0 2px;font:700 12px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#f6e6bd}.tmo-cx small{color:#9db1c7;line-height:1.45}.tmo-cx .err{margin-top:10px;color:#ff9aa8}.tmo-cx .aviso{margin-top:10px;color:#f1c98a}.tmo-cx .lin{display:flex;gap:8px;margin-top:14px;align-items:center}",
    ".tmo-cx .cx{margin-top:12px;padding:6px 14px 14px;border:1px solid rgba(216,180,106,.3);border-radius:2px 14px 2px 14px;background:rgba(0,0,0,.2)}",
    "#tmo-n{position:fixed;bottom:46px;left:200px;max-width:calc(100vw - 210px);z-index:99991;display:none;align-items:center;gap:12px;background:linear-gradient(180deg,#1b4468,#0d2136);color:#f6e6bd;border:1px solid #d8b46a;border-radius:2px 14px 2px 14px;padding:8px 18px;font:600 13px Saira,system-ui,sans-serif;box-shadow:0 6px 22px #000a}#tmo-n.rc{background:linear-gradient(180deg,#8a4a12,#5c2f08);border-color:#e8b060}#tmo-n.rc .tmo-dot{background:#ffd48a;animation:tmo-p 1s infinite}",
    "#tmo-n button{all:unset;cursor:pointer;font:700 10px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#0d2136;background:#f6e6bd;padding:5px 10px;border-radius:2px 8px 2px 8px}",
    "#tmo-t{position:fixed;top:78px;right:14px;z-index:99992;display:flex;flex-direction:column;gap:8px;width:300px;max-width:calc(100vw - 28px);pointer-events:none}",
    "#tmo-t .tmo-roll,#tmo-t .tmo-m{pointer-events:auto;background:rgba(10,28,46,.97);box-shadow:0 8px 26px #000b;animation:tmo-in .25s ease-out}@keyframes tmo-in{from{transform:translateX(30px);opacity:0}}#tmo-t .tmo-m{max-width:100%;align-self:stretch}",
    "@keyframes tmglow{0%{box-shadow:0 0 0 2px #f6e6bd,0 0 22px 6px rgba(216,180,106,.95)}100%{box-shadow:0 0 0 0 transparent,0 0 0 0 transparent}}.tm-glow{animation:tmglow 1.9s ease-out;border-radius:4px}",
    ".tmo-tab{padding:10px 9px}.tmo-cx .lin{flex-wrap:wrap}.tmo-cx .lin .tmo-bt{white-space:nowrap;padding:9px 11px;font-size:10px}.tmo-card .tmo-ac{flex-wrap:wrap}.tmo-ver{margin-top:9px;padding:8px 10px;background:rgba(0,0,0,.25);border-radius:2px 10px 2px 10px;font-size:12px}.tmo-ver div{display:flex;gap:8px;align-items:center;padding:3px 0;color:#c9d6e4}.tmo-ver div span{flex:1}.tmo-lk{font-size:10px;letter-spacing:.1em;color:#ffd48a}",
    ".tmo-cb h5,.tmo-mo h5{margin:0 0 8px;font:700 12px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#f6e6bd}.tmo-cb .bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;align-items:center}.tmo-cb .row{display:flex;gap:8px;align-items:center;padding:7px 10px;margin-bottom:6px;background:rgba(255,255,255,.05);border-left:3px solid #2c4a6b;border-radius:2px 10px 2px 10px}.tmo-cb .row.vez{border-left-color:#d8b46a;background:rgba(216,180,106,.14)}.tmo-cb .row b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:700 13px Cinzel,Georgia,serif;color:#f6e6bd}.tmo-cb .row em{font-style:normal;font-size:10px;color:#9db1c7;letter-spacing:.08em}",
    ".tmo-cb input[type=number],.tmo-cb input[type=text],.tmo-mo input[type=text],.tmo-mo textarea{background:#06121f;color:#eaf1f8;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;padding:7px 9px;font:13px Saira,system-ui,sans-serif}.tmo-cb input[type=number]{width:64px;text-align:center}.tmo-cb .add{display:flex;gap:8px;margin-top:10px}.tmo-cb .add input[type=text]{flex:1;min-width:0}.tmo-cb label{font-size:12px;color:#c9d6e4;display:flex;gap:8px;align-items:center;margin:10px 0}",
    ".tmo-mo textarea{width:100%;min-height:120px;resize:vertical}.tmo-mo input[type=text]{width:100%;margin-bottom:10px}.tmo-mo .pv{max-width:100%;max-height:150px;margin:10px 0;border:1px solid #b98f47;border-radius:2px 12px 2px 12px;display:block}.tmo-mo p{color:#9db1c7;font-size:12px;margin:0 0 10px;line-height:1.45}",
    ".tmo-cx .res{margin-top:10px;padding:10px 12px;background:rgba(0,0,0,.25);border-radius:2px 12px 2px 12px;font-size:12px;line-height:1.6}.tmo-cx .res .ok{color:#6fe39a}.tmo-cx .res .no{color:#ff9aa8}.tmo-cx .res code{display:block;margin-top:6px;padding:6px 8px;background:#06121f;color:#f6e6bd;font:12px ui-monospace,Consolas,monospace;word-break:break-all;user-select:all}.tmo-cx .bk{display:flex;gap:8px;align-items:center;padding:5px 0;border-top:1px solid rgba(255,255,255,.07);font-size:12px}.tmo-cx .bk span{flex:1}",
    ".tmo-cb .dm{display:flex;gap:8px;align-items:center;margin:0 0 8px;flex-wrap:wrap}.tmo-cb .dm em{font-style:normal;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#9db1c7}.tmo-cb select{background:#06121f;color:#eaf1f8;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;padding:6px 8px;font:13px Saira,system-ui,sans-serif}.tmo-cb .vit{display:flex;gap:10px;flex:1 1 100%;order:5}.tmo-cb .vb{display:flex;align-items:center;gap:6px;flex:1;min-width:0}.tmo-cb .vb .tmo-bar{flex:1;height:8px}.tmo-cb .vb span{font-size:11px;color:#c9d6e4;min-width:44px;text-align:right}.tmo-cb .acd{display:flex;gap:6px;flex:1 1 100%;order:6}.tmo-cb .cds{display:flex;gap:5px;flex-wrap:wrap;flex:1 1 100%;order:7}.tmo-cb .cd,#tmo-i .cd{font-style:normal;font-size:11px;padding:2px 4px 2px 8px;border-radius:9px;background:#5a2a46;color:#ffd9ec;white-space:nowrap}#tmo-i .cd{padding:1px 7px;font-size:10px}.tmo-cb .cd button{all:unset;cursor:pointer;margin-left:5px;padding:0 5px;color:#ffd9ec}.tmo-cb .cd button:focus-visible{outline:2px solid #f6e6bd}",
    "#tmo-i{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:99989;display:none;align-items:center;gap:6px;max-width:min(62vw,720px);padding:7px 12px;background:linear-gradient(180deg,#1b4468,#0d2136);border:1px solid #b98f47;border-radius:2px 14px 2px 14px;box-shadow:0 6px 20px #000a;overflow-x:auto}#tmo-i .rd{font:700 10px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#9db1c7;margin-right:6px;white-space:nowrap}",
    "#tmo-i .ch .vida{display:inline-block;width:46px;height:5px;margin-left:4px;background:rgba(0,0,0,.4);border-radius:3px;overflow:hidden;vertical-align:middle}#tmo-i .ch .vida i{display:block;height:100%}",
    "#tmo-i .ch{flex:none;display:flex;gap:6px;align-items:baseline;padding:4px 10px;border-radius:2px 8px 2px 8px;background:rgba(255,255,255,.07);color:#c9d6e4;font:600 12px Saira,system-ui,sans-serif;white-space:nowrap}#tmo-i .ch b{font:700 11px Cinzel,Georgia,serif;color:#9db1c7}#tmo-i .ch.vez{background:linear-gradient(180deg,#f6e6bd,#d8b46a);color:#0d2136;box-shadow:0 0 14px rgba(216,180,106,.7)}#tmo-i .ch.vez b{color:#0d2136}#tmo-i .ch.eu{box-shadow:inset 0 0 0 1px #7fd0ff}",
    "#tmo-l{position:fixed;top:12px;left:14px;z-index:99988;display:none;padding:6px 14px;background:linear-gradient(180deg,#8a4a12,#5c2f08);color:#ffe6bd;border:1px solid #e8b060;border-radius:2px 12px 2px 12px;font:700 11px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase}body.tm-travada [data-fld]{pointer-events:none;opacity:.85}",
    "#tmo-o{position:fixed;inset:0;z-index:99993;display:none;align-items:center;justify-content:center;padding:24px;background:rgba(3,10,18,.88);cursor:pointer}#tmo-o .cx{max-width:min(92vw,980px);max-height:92vh;overflow:auto;padding:18px 22px;background:linear-gradient(180deg,#12304d,#0a1c2e);border:1px solid #d8b46a;border-radius:2px 22px 2px 22px;box-shadow:0 20px 70px #000;cursor:default;color:#eaf1f8;font:15px/1.55 Saira,system-ui,sans-serif}",
    "#tmo-o h3{margin:0 0 10px;font:700 18px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#f6e6bd}#tmo-o img{display:block;max-width:100%;max-height:70vh;margin:0 auto 12px;border-radius:2px 14px 2px 14px}#tmo-o p{margin:0;white-space:pre-wrap}#tmo-o small{display:block;margin-top:14px;color:#8aa0b8;font-size:11px;text-align:center}",
    "#tmo-p.on{animation:tmo-pop .28s cubic-bezier(.2,.9,.3,1.08)}@keyframes tmo-pop{from{opacity:0;transform:translateY(16px) scale(.96)}}",
    ".tmo-body>*{animation:tmo-fd .24s ease-out both}.tmo-body>*:nth-child(2){animation-delay:.04s}.tmo-body>*:nth-child(3){animation-delay:.08s}@keyframes tmo-fd{from{opacity:0;transform:translateY(6px)}}",
    ".tmo-m.novo,.tmo-roll.novo{animation:tmo-msg .32s cubic-bezier(.2,.9,.3,1.1)}@keyframes tmo-msg{from{opacity:0;transform:translateY(12px) scale(.97)}}.tmo-roll.novo .n{animation:tmo-num .6s cubic-bezier(.2,1.4,.4,1)}@keyframes tmo-num{0%{transform:scale(.4);opacity:0}60%{transform:scale(1.25)}}",
    ".tmo-dot.on,.on .tmo-dot{animation:tmo-ring 2.4s ease-out infinite}@keyframes tmo-ring{0%{box-shadow:0 0 0 0 rgba(79,209,139,.7)}70%,100%{box-shadow:0 0 0 8px rgba(79,209,139,0)}}",
    ".tmo-dig{height:0;overflow:hidden;padding:0 16px;font-size:11px;color:#9db1c7;transition:height .2s,padding .2s;display:flex;align-items:center;gap:6px;background:rgba(0,0,0,.18)}.tmo-dig.on{height:22px}.tmo-dig i{width:4px;height:4px;border-radius:50%;background:#d8b46a;animation:tmo-dg 1s infinite}.tmo-dig i:nth-of-type(2){animation-delay:.15s}.tmo-dig i:nth-of-type(3){animation-delay:.3s}@keyframes tmo-dg{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-4px);opacity:1}}",
    ".tmo-bar.dano{animation:tmo-dn .6s}.tmo-bar.cura{animation:tmo-cr .6s}@keyframes tmo-dn{0%,40%{box-shadow:0 0 12px 2px rgba(255,90,110,.9)}}@keyframes tmo-cr{0%,40%{box-shadow:0 0 12px 2px rgba(111,214,160,.9)}}",
    ".tmo-bd{animation:tmo-bump .4s cubic-bezier(.2,1.6,.4,1)}@keyframes tmo-bump{from{transform:scale(.3)}}",
    "@media (prefers-reduced-motion:reduce){#tmo-p.on,.tmo-body>*,.tmo-m.novo,.tmo-roll.novo,.tmo-roll.novo .n,.tmo-dot,.tmo-dig i,.tmo-bar.dano,.tmo-bar.cura,.tmo-bd{animation:none!important}}",
    "#tmo-r{position:fixed;right:10px;top:50%;transform:translateY(-50%);z-index:99990;display:none;flex-direction:column;gap:8px;width:98px;max-height:calc(100vh - 140px);padding:10px 7px 9px;background:linear-gradient(180deg,rgba(27,68,104,.95),rgba(13,33,54,.95));border:1px solid #d8b46a;border-radius:2px 16px 2px 16px;box-shadow:0 10px 30px #000a;backdrop-filter:blur(6px)}#tmo-r.on{display:flex;animation:tmo-rin .35s cubic-bezier(.2,.9,.3,1.1)}@keyframes tmo-rin{from{opacity:0;transform:translateY(-50%) translateX(26px)}}",
    "#tmo-r .t{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;font:700 9px Cinzel,Georgia,serif;letter-spacing:.2em;text-transform:uppercase;color:#f6e6bd;padding:2px 0 6px;border-bottom:1px solid rgba(216,180,106,.35)}#tmo-r .t:focus-visible{outline:2px solid #f6e6bd}",
    "#tmo-r .l{overflow-y:auto;display:flex;flex-direction:column;gap:6px;scrollbar-width:thin;scrollbar-color:#b98f47 transparent;min-height:0}",
    "#tmo-r .j{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 2px 5px;border:1px solid transparent;border-radius:2px 12px 2px 12px;transition:background .2s,border-color .2s,transform .18s}#tmo-r .j:hover{background:rgba(255,255,255,.09);transform:translateY(-1px)}#tmo-r .j:focus-visible{outline:2px solid #f6e6bd}#tmo-r .j.v{border-color:#d8b46a;background:rgba(216,180,106,.2);cursor:default}#tmo-r .j.v:hover{transform:none}",
    "#tmo-r .a{position:relative;width:56px;height:56px;border-radius:2px 14px 2px 14px;background:#17395a center/cover;border:1px solid #b98f47;display:grid;place-items:center;font:700 22px Cinzel,Georgia,serif;color:#f6e6bd}#tmo-r .j.v .a{box-shadow:0 0 0 2px #d8b46a,0 0 16px rgba(216,180,106,.55)}",
    "#tmo-r .a i{position:absolute;right:-4px;top:-4px;width:11px;height:11px;transform:rotate(45deg);background:#778;border:1px solid #0d2136}#tmo-r .j.o .a i{background:#4fd18b;box-shadow:0 0 8px #4fd18b}",
    "#tmo-r .j b{font:700 10px Saira,system-ui,sans-serif;color:#f6e6bd;max-width:88px;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tmo-r .j small{font:700 8px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#4fd18b}",
    "#tmo-r .m{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;font:700 9px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#0d2136;background:#f6e6bd;padding:7px 4px;border-radius:2px 9px 2px 9px;transition:filter .2s}#tmo-r .m:hover{filter:brightness(1.08)}#tmo-r .m:focus-visible{outline:2px solid #fff}",
    "#tmo-r.rec{width:auto;padding:8px 12px}#tmo-r.rec .l,#tmo-r.rec .m{display:none}#tmo-r.rec .t{border:0;padding:0}",
    ".tmo-dv .ds{margin:12px 0;padding:11px;background:rgba(255,255,255,.04);border:1px solid rgba(216,180,106,.28);border-radius:2px 14px 2px 14px}.tmo-dv input,.tmo-dv textarea{width:100%;background:#06121f;color:#eaf1f8;border:1px solid #2c4a68;border-radius:2px 8px 2px 8px;padding:8px 10px;font:13px Saira,system-ui,sans-serif;margin-bottom:7px}.tmo-dv textarea{min-height:74px;resize:vertical}.tmo-dv .lin{display:flex;gap:8px;flex-wrap:wrap}.tmo-dv h5{margin:16px 0 2px;font:700 12px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#f6e6bd}.tmo-dv small{color:#9db1c7;line-height:1.45;display:block}.tmo-dv .vz{padding:18px 8px;text-align:center;color:#9db1c7}.tmo-dv input,.tmo-dv textarea{display:block;margin-bottom:3px;transition:border-color .2s,box-shadow .2s}.tmo-dv input:focus,.tmo-dv textarea:focus{outline:none;border-color:#d8b46a;box-shadow:0 0 0 2px rgba(216,180,106,.25)}.tmo-dv textarea{min-height:84px;max-height:240px;resize:vertical;line-height:1.45;overflow-wrap:anywhere}.tmo-dv ::placeholder{color:#6f86a0}.tmo-dv .cn{display:block;text-align:right;margin:0 2px 8px;font:600 10px Saira,system-ui,sans-serif;letter-spacing:.06em;color:#6f86a0;transition:color .2s}.tmo-dv .cn.per{color:#e8b060}.tmo-dv .cn.max{color:#ff9aa8}",
    "body.tmo-pm-on #tmo-b,body.tmo-pm-on #tmo-n{visibility:hidden}",
    "body.tmo-pm-on #tmo-t{top:90px;z-index:99994}",
    "#tmo-p.grande{left:0;top:0;right:0;bottom:0;width:auto;max-width:none;height:auto;border-radius:0;border:0;display:none;flex-direction:row;flex-wrap:wrap;align-content:stretch;background:radial-gradient(120% 90% at 70% 0%,rgba(27,68,104,.55),transparent 60%),linear-gradient(180deg,#0e2740,#071322);z-index:99992;box-shadow:none}",
    "#tmo-p.grande.on{display:flex;animation:tmo-pmIn .32s cubic-bezier(.2,.8,.2,1)}@keyframes tmo-pmIn{from{opacity:0;transform:scale(.985)}}",
    "#tmo-p.grande.fecha{display:flex;opacity:0;transform:scale(.985)}",
    "#tmo-p.grande .tmo-hd{flex:0 0 100%;box-sizing:border-box;height:76px;padding:0 22px 0 26px;gap:16px;border-bottom:1px solid rgba(216,180,106,.38);background:linear-gradient(180deg,rgba(27,68,104,.65),rgba(13,33,54,.4))}",
    "#tmo-p.grande .tmo-hd::after{content:'';position:absolute;left:0;right:0;top:76px;height:1px;background:linear-gradient(90deg,transparent,rgba(246,230,189,.5),transparent);pointer-events:none}",
    "#tmo-p.grande .tmo-ti b{font:700 20px Cinzel,Georgia,serif;letter-spacing:.12em;color:#f6e6bd}#tmo-p.grande .tmo-ti small.pm{display:block;font:700 10px Cinzel,Georgia,serif;letter-spacing:.26em;color:#b98f47;text-transform:uppercase;margin-bottom:2px}",
    "#tmo-p.grande .tmo-ti #tmo-st{font-size:12px}",
    "#tmo-p.grande .tmo-fx{font:700 11px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;width:auto;height:auto;padding:10px 16px;border:1px solid #b98f47;border-radius:2px 12px 2px 12px;color:#f6e6bd;background:linear-gradient(180deg,#1b4468,#0d2136)}",
    "#tmo-p.grande .tmo-fx:hover{background:linear-gradient(180deg,#21547f,#11304d)}",
    "#tmo-p.grande .tmo-tabs{flex:0 0 238px;box-sizing:border-box;height:calc(100% - 76px);flex-direction:column;flex-wrap:nowrap;gap:6px;padding:20px 14px 20px 18px;border-bottom:0;border-right:1px solid rgba(216,180,106,.22);overflow:auto;background:linear-gradient(90deg,rgba(6,18,31,.45),transparent)}",
    "#tmo-p.grande .tmo-gr{font:700 9.5px Cinzel,Georgia,serif;letter-spacing:.24em;text-transform:uppercase;color:#b98f47;margin:12px 0 2px 6px}#tmo-p.grande .tmo-gr:first-child{margin-top:0}",
    "#tmo-p.grande .tmo-tab{display:flex;align-items:center;gap:11px;padding:11px 14px 11px 13px;margin:0;font-size:11.5px;color:#c9d6e4;border:1px solid rgba(44,74,104,.9);border-radius:2px 14px 2px 14px;background:linear-gradient(90deg,rgba(23,57,90,.85),rgba(13,33,54,.6));clip-path:polygon(0 0,calc(100% - 12px) 0,100% 50%,calc(100% - 12px) 100%,0 100%);transition:background .2s,color .2s,transform .18s}",
    "#tmo-p.grande .tmo-tab::after{display:none}",
    "#tmo-p.grande .tmo-tab svg{width:15px;height:15px;flex:none;color:#d8b46a}",
    "#tmo-p.grande .tmo-tab:hover{transform:translateX(3px);color:#f6e6bd;background:linear-gradient(90deg,#21547f,rgba(13,33,54,.7))}",
    "#tmo-p.grande .tmo-tab.on{color:#0d2136;background:linear-gradient(90deg,#f6e6bd,#d8b46a);border-color:#b98f47}#tmo-p.grande .tmo-tab.on svg{color:#0d2136}",
    "#tmo-p.grande .tmo-tab .eb{margin-left:auto;white-space:nowrap;font:700 8.5px Saira,sans-serif;letter-spacing:.06em;padding:2px 6px;border-radius:2px 6px 2px 6px;background:rgba(216,180,106,.18);color:#d8b46a}#tmo-p.grande .tmo-tab.on .eb{background:rgba(13,33,54,.18);color:#0d2136}",
    "#tmo-p.grande .tmo-tab:focus-visible{outline:2px solid #f6e6bd;outline-offset:2px}",
    "#tmo-p.grande .tmo-body{flex:1 1 0;min-width:0;height:calc(100% - 76px);box-sizing:border-box;padding:26px clamp(18px,3vw,44px) 22px;position:relative}",
    "#tmo-p.grande .tmo-body>*{max-width:1080px;width:100%;margin:0 auto;box-sizing:border-box}",
    "#tmo-p.grande .tmo-body::before,#tmo-p.grande .tmo-body::after{content:'';position:absolute;width:10px;height:10px;background:#d8b46a;transform:rotate(45deg);opacity:.7;pointer-events:none}#tmo-p.grande .tmo-body::before{left:12px;top:14px}#tmo-p.grande .tmo-body::after{right:14px;top:14px}",
    "#tmo-p.grande .tmo-dv{max-width:880px}",
    ".tmo-bs .bsg>.vz{grid-column:1/-1}",
    ".tmo-dv>.gph,.tmo-mo>.gph,.tmo-bs>.gph,.tmo-cx>.gph,.tmo-mu>.gph{margin-bottom:14px}",
    "#tmo-p .gph{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 18px;border:1px solid #b98f47;border-radius:2px 20px 2px 20px;background:linear-gradient(110deg,rgba(27,68,104,.85),rgba(13,33,54,.85))}",
    "#tmo-p .gph h5{margin:0;font:700 18px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#f6e6bd}#tmo-p .gph>div>span,#tmo-p .gph .sub{display:block;margin-top:3px;color:#c9d6e4;font:12.5px/1.45 Saira,system-ui,sans-serif;letter-spacing:0;text-transform:none;max-width:640px}",
    "#tmo-p .gph .btns{display:flex;gap:8px;flex-wrap:wrap;align-items:center}#tmo-p .gph .tt{display:flex;align-items:center;gap:14px;min-width:0;flex:1}",
    "#tmo-p .gph .ic{flex:none;margin:0;width:44px;height:44px;display:grid;place-items:center;color:#0d2136;background:linear-gradient(135deg,#f6e6bd,#c9993f);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}#tmo-p .gph .ic svg{width:18px;height:18px}",
    "#tmo-p .tmo-sec{margin:16px 0 10px;padding:14px 16px;border:1px solid #2c4a6b;border-radius:2px 16px 2px 16px;background:linear-gradient(180deg,rgba(23,57,90,.45),rgba(6,18,31,.45))}#tmo-p .tmo-sec>h5:first-child{margin-top:0}",
    "#tmo-p.grande .tmo-cb.v2 .vz,#tmo-p.grande .tmo-dv .vz{padding:34px 22px;text-align:center;color:#9db1c7;border:1px dashed #3d5f84;border-radius:2px 16px 2px 16px;background:rgba(6,18,31,.35);font-size:13px}",
    "#tmo-p:not(.grande) .tmo-tabs{flex-wrap:nowrap;justify-content:space-between;padding:0 6px;overflow-x:auto;scrollbar-width:none}#tmo-p:not(.grande) .tmo-tabs::-webkit-scrollbar{display:none}",
    "#tmo-p:not(.grande) .tmo-tab{padding:10px 7px;letter-spacing:.09em;font-size:10.5px;white-space:nowrap;flex:none}",
    ".tmo-cx .stc{display:flex;flex-direction:column;gap:10px;padding:13px 14px;border:1px solid #2c4a6b;border-radius:2px 14px 2px 14px;background:linear-gradient(180deg,rgba(23,57,90,.55),rgba(6,18,31,.55))}",
    ".tmo-cx .stc .st{display:flex;align-items:center;gap:9px;font:700 12px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#a7f0cb}.tmo-cx .stc .st i{width:9px;height:9px;border-radius:50%;background:#3ddc97;box-shadow:0 0 0 3px rgba(61,220,151,.18),0 0 10px #3ddc97;flex:none}.tmo-cx .stc .st em{margin-left:auto;font:600 11px Saira,sans-serif;letter-spacing:0;text-transform:none;color:#9db1c7}",
    ".tmo-cx .stc dl{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;margin:0;font-size:12.5px}.tmo-cx .stc dt{font:700 9.5px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#9db1c7;align-self:center}.tmo-cx .stc dd{margin:0;color:#eaf1f8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".tmo-cx input[type=range]{background:none;border:0;padding:0}.tmo-cx input[type=checkbox]{width:auto}",
    ".tmo-cx .prf{display:flex;flex-direction:column;gap:10px;padding:12px 14px;border:1px solid #2c4a6b;border-radius:2px 14px 2px 14px;background:rgba(6,18,31,.4)}.tmo-cx .prf .rg{display:grid;grid-template-columns:96px 1fr 40px;gap:10px;align-items:center;font-size:12.5px;color:#c9d6e4}.tmo-cx .prf .rg input{width:100%;accent-color:#d8b46a;margin:0}.tmo-cx .prf .rg b{font:700 12px Cinzel,Georgia,serif;color:#f6e6bd;text-align:right}",
    ".tmo-cx .prf .seg{display:flex;gap:4px}.tmo-cx .prf .seg button{all:unset;cursor:pointer;flex:1;text-align:center;padding:6px 4px;font:700 9.5px Cinzel,Georgia,serif;letter-spacing:.12em;text-transform:uppercase;color:#c9d6e4;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px}.tmo-cx .prf .seg button.on{color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border-color:#b98f47}.tmo-cx .prf .seg button:focus-visible{outline:2px solid #f6e6bd}",
    ".tmo-eb{display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px;padding:46px 28px;margin-top:10px;border:1px solid rgba(216,180,106,.35);border-radius:2px 22px 2px 22px;background:linear-gradient(180deg,rgba(23,57,90,.55),rgba(6,18,31,.55))}",
    ".tmo-eb .ic{width:64px;height:64px;display:grid;place-items:center;color:#0d2136;background:linear-gradient(135deg,#f6e6bd,#c9993f);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}.tmo-eb .ic svg{width:26px;height:26px}",
    ".tmo-eb h4{margin:4px 0 0;font:700 22px Cinzel,Georgia,serif;letter-spacing:.12em;color:#f6e6bd}.tmo-eb .ver{font:700 10px Cinzel,Georgia,serif;letter-spacing:.22em;text-transform:uppercase;color:#b98f47}",
    ".tmo-eb p{margin:0;max-width:560px;color:#c9d6e4;line-height:1.6}.tmo-eb ul{margin:4px 0 0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;width:100%;max-width:760px;text-align:left}",
    ".tmo-eb li{padding:10px 12px 10px 30px;position:relative;background:rgba(6,18,31,.55);border:1px solid #2c4a68;border-radius:2px 10px 2px 10px;color:#e9eef5;font-size:12.5px;line-height:1.45}.tmo-eb li::before{content:'';position:absolute;left:12px;top:15px;width:7px;height:7px;background:#d8b46a;transform:rotate(45deg)}",
    "#tmo-pmb{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px;margin:10px 12px 2px;padding:11px 14px;font:700 11px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border:1px solid #b98f47;border-radius:2px 12px 2px 12px;transition:filter .15s,transform .12s}#tmo-pmb:hover{filter:brightness(1.07)}#tmo-pmb:active{transform:scale(.98)}#tmo-pmb svg{width:14px;height:14px}#tmo-pmb kbd{font:700 9px Saira,sans-serif;padding:1px 5px;border:1px solid rgba(13,33,54,.4);border-radius:3px}",
    "@media (prefers-reduced-motion:reduce){#tmo-p.grande,#tmo-p.grande *{animation:none!important;transition:none!important}}",
    ".tmo-dv h6{margin:12px 0 2px;font:700 11px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#f6e6bd}.tmo-dv .lb{display:block;margin:6px 0 3px;font:700 10px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#9db1c7}.tmo-dv .rw{margin:8px 0;padding:8px 9px 2px;border:1px solid rgba(216,180,106,.22);border-radius:2px 10px 2px 10px;background:rgba(0,0,0,.18)}.tmo-dv .rw textarea{min-height:54px}.tmo-dv .rh{display:flex;gap:6px;align-items:center;margin-bottom:6px}.tmo-dv .rh input{flex:1;min-width:0;margin:0}.tmo-dv .rh .bg{flex:none;width:36px;height:36px;display:grid;place-items:center;background:linear-gradient(135deg,#f6e6bd,#c9993f);color:#0d2136;font:700 11px Cinzel,Georgia,serif;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}.tmo-dv .rh button{all:unset;box-sizing:border-box;cursor:pointer;flex:none;width:28px;height:32px;display:grid;place-items:center;border:1px solid #2c4a68;border-radius:2px 8px 2px 8px;color:#f6e6bd;font:700 13px/1 Saira,sans-serif;transition:background .15s}.tmo-dv .rh button:hover:not([disabled]){background:rgba(255,255,255,.12)}.tmo-dv .rh button:focus-visible{outline:2px solid #f6e6bd}.tmo-dv .rh button[disabled]{opacity:.3;cursor:default}.tmo-dv .rh button.x{color:#ff9aa8}.tmo-dv .er{color:#ff9aa8;font:600 12px Saira,system-ui,sans-serif;margin:6px 0 0}.tmo-dv .rk{animation:tmo-rin2 .25s ease}@keyframes tmo-rin2{from{opacity:.4;transform:translateY(-3px)}}",
    "@media (prefers-reduced-motion:reduce){#tmo-r.on{animation:none}#tmo-r .j,#tmo-r .m{transition:none}}",
    "@media (prefers-reduced-motion:reduce){.tm-glow,.ct .tmo-dot,#tmo-n.rc .tmo-dot,.tmo-bar.pv.bx i{animation:none}.tmo-bar i{transition:none}}"
    ].join("\n");
    document.head.appendChild(s);
  }

  // ---------- brilho nos campos que o outro alterou ----------
  function foto(){
    var m = new Map();
    Array.prototype.forEach.call(document.querySelectorAll("[data-fld]"), function(e){ m.set(e, String(e.value)); });
    return m;
  }
  function brilho(f){
    f.forEach(function(v, e){
      if(!e.isConnected || String(e.value)===v) return;
      e.classList.remove("tm-glow"); void e.offsetWidth; e.classList.add("tm-glow");
      setTimeout(function(){ e.classList.remove("tm-glow"); }, 2000);
    });
  }

  // ---------- som opcional ----------
  var audio=null;
  function bipe(tipo){
    if(!cliente || cliente.cfg.som===false) return;
    try{
      audio = audio || new (root.AudioContext||root.webkitAudioContext)();
      var t0 = audio.currentTime, notas = tipo==="rolagem" ? [660,880] : [520,780];
      notas.forEach(function(f,i){
        var o=audio.createOscillator(), g=audio.createGain(); o.type="triangle"; o.frequency.value=f;
        g.gain.setValueAtTime(0.0001,t0+i*.09); g.gain.exponentialRampToValueAtTime(.12,t0+i*.09+.015); g.gain.exponentialRampToValueAtTime(.0001,t0+i*.09+.16);
        o.connect(g); g.connect(audio.destination); o.start(t0+i*.09); o.stop(t0+i*.09+.2);
      });
    }catch(e){}
  }

  // ---------- mensagens ----------
  function corVeredito(v){
    v = String(v||"");
    if(/falha/i.test(v)) return "#ff7d8f";
    if(/sucesso/i.test(v)) return "#6fe39a";
    return "#f6e6bd";
  }
  function quem(m){ return m.de.pers && m.de.pers!==m.de.nome ? m.de.nome+" · "+m.de.pers : m.de.nome; }
  function msgEl(m, naToast){
    var eu = cliente && m.de.id===euId();
    var d;
    if(m.tipo==="sistema"){ d=E("div","tmo-sis",m.texto); return d; }
    if(m.tipo==="rolagem"){
      var r=m.r||{}; d=E("div","tmo-roll"+(m.secreta?" sec":"")+(/extremo/i.test(r.veredito)?" ex":""));
      d.style.setProperty("--c", corVeredito(r.veredito));
      var q=E("div","q"); var b=E("b",null,quem(m)); q.appendChild(b); d.appendChild(q);
      d.appendChild(E("div","l",r.label));
      d.appendChild(E("div","n",String(r.total)));
      if(r.detail) d.appendChild(E("div","dt",r.detail));
      if(r.veredito) d.appendChild(E("div","v",r.veredito));
      if(r.par){ var pr=E("div","pr"); r.par.forEach(function(p){ pr.appendChild(E("i",p.escolhido?"k":"",String(p.valor))); }); d.appendChild(pr); }
      return d;
    }
    d=E("div","tmo-m"+(eu?" eu":"")+(m.tipo==="sussurro"?" sus":""));
    var h=E("header"); var nm=E("b",null,quem(m)); nm.title="Sussurrar";
    nm.onclick=function(){ if(!eu && inputEl){ inputEl.value="/w "+m.de.nome.split(" ")[0]+" "; inputEl.focus(); } };
    h.appendChild(nm);
    if(m.tipo==="sussurro"){ h.appendChild(E("em",null, eu ? "sussurrou para "+(m.para&&m.para.nome) : "sussurrou para você")); }
    h.appendChild(E("time",null,hora(m.ts))); d.appendChild(h); d.appendChild(E("p",null,m.texto));
    return d;
  }
  function pertoDoFim(){ return !feedEl || feedEl.scrollHeight-feedEl.scrollTop-feedEl.clientHeight < 90; }
  function rolaFim(){ if(feedEl) feedEl.scrollTop = feedEl.scrollHeight; }
  function toast(m){
    var box=$("tmo-t"); if(!box) return;
    var e = m.tipo==="rolagem" ? msgEl(m) : (function(){ var x=msgEl(m); return x; })();
    box.appendChild(e);
    while(box.children.length>4) box.removeChild(box.firstChild);
    setTimeout(function(){ if(e.parentNode) e.parentNode.removeChild(e); }, m.tipo==="rolagem" ? 5200 : 4200);
  }
  function aoMsg(m, historico){
    if(historico){ if(feedEl) desenhaFeed(); return; }
    var meu = m.de.id===euId(), vendo = aberto && aba==="chat";
    if(vendo && feedEl){ var fim=pertoDoFim()||meu; var nm=msgEl(m); nm.classList.add("novo"); feedEl.appendChild(nm); digFim(m.de&&m.de.id); while(feedEl.children.length>300) feedEl.removeChild(feedEl.firstChild); if(fim) rolaFim(); }
    if(meu || m.tipo==="sistema" || m.local) return;
    if(!vendo){ naoLidas++; toast(m); pintaDock(); pintaAbas(); }
    bipe(m.tipo);
  }
  // número que conta até o novo valor (barras do mestre)
  function contar(el, de, para, mx){
    var t0=Date.now(), d=420; if(el._raf) cancelAnimationFrame(el._raf);
    if(root.matchMedia && root.matchMedia("(prefers-reduced-motion:reduce)").matches){ el.textContent=para+" / "+mx; return; }
    (function passo(){ var p=Math.min(1,(Date.now()-t0)/d), e=1-Math.pow(1-p,3); el.textContent=Math.round(de+(para-de)*e)+" / "+mx; if(p<1) el._raf=requestAnimationFrame(passo); })();
  }
  // "fulano está digitando…"
  var digs={}, digEl=null, digT=null, ultDig=0;
  function digPinta(){
    if(!digEl) return; var now=Date.now(), nomes=[];
    for(var k in digs){ if(now-digs[k].t>3200) delete digs[k]; else nomes.push(digs[k].nome); }
    digEl.className="tmo-dig"+(nomes.length?" on":"");
    digEl.innerHTML=""; if(nomes.length){ digEl.appendChild(E("span",null,nomes.slice(0,2).join(", ")+(nomes.length>2?" e mais "+(nomes.length-2):"")+(nomes.length===1?" está digitando":" estão digitando"))); for(var i=0;i<3;i++) digEl.appendChild(E("i")); }
    clearTimeout(digT); if(nomes.length) digT=setTimeout(digPinta,800);
  }
  function aoDig(m){ if(!m||!m.de) return; digs[m.de]={nome:m.nome||"Alguém",t:Date.now()}; digPinta(); }
  function digFim(id){ if(id&&digs[id]){ delete digs[id]; digPinta(); } }
  function desenhaFeed(){
    feedEl.textContent="";
    cliente.msgs.forEach(function(m){ feedEl.appendChild(msgEl(m)); });
    if(!cliente.msgs.length) feedEl.appendChild(E("div","tmo-sis","Nenhuma mensagem ainda. Role um dado ou escreva algo."));
    rolaFim();
  }

  // ---------- peças da tela ----------
  function pintaDock(){
    var b=$("tmo-b"); if(!b) return;
    var C=cliente, c = C.estado==="online" ? "on" : (C.estado==="conectando" ? "ct" : (C.erro ? "er" : ""));
    b.className = c;
    b.textContent="";
    b.appendChild(E("span","tmo-dot"));
    b.appendChild(E("span",null,(C.papel==="mestre" || host) ? "Mesa" : "Online"));
    if(C.estado==="online" && C.latencia!=null) b.appendChild(E("small",null,C.latencia+" ms"));
    if(naoLidas>0) b.appendChild(E("span","tmo-bd",naoLidas>99?"99+":String(naoLidas)));
    if(root.__terramarMusica && root.__terramarMusica.tocando()) b.appendChild(E("span","tmo-mus","♪"));
    var rc = C.estado==="conectando" && C.papel, n=$("tmo-n");
    n.textContent="";
    if(rc){
      n.className="rc"; n.style.display="flex";
      n.appendChild(E("span","tmo-dot")); n.appendChild(E("span",null,"Reconectando à mesa… o que você editar será enviado quando voltar."));
    } else if(C.papel==="mestre" && C.alvo){
      n.className=""; n.style.display="flex";
      var sp=E("span"); sp.appendChild(document.createTextNode("Editando a ficha de ")); sp.appendChild(E("b",null,C.nomeDe(C.alvo))); n.appendChild(sp);
      var bt=E("button",null,"Voltar à minha"); bt.onclick=function(){ C.voltar(); }; n.appendChild(bt);
    } else n.style.display="none";
  }
  function pintaCab(){
    var hd=document.querySelector("#tmo-p .tmo-hd"), ti=hd && hd.querySelector(".tmo-ti b"), fx=hd && hd.querySelector(".tmo-fx");
    if(ti){
      var pm=hd.querySelector(".tmo-ti small.pm");
      if(grande){ ti.textContent="Painel do Mestre"; if(!pm){ pm=E("small","pm","Fabulas · Terra-Mar"); ti.parentNode.insertBefore(pm, ti); } fx.textContent="Voltar à ficha"; fx.title="Voltar à ficha (Esc)"; }
      else { ti.textContent="Fabulas · Mesa"; if(pm) pm.remove(); fx.textContent="×"; fx.title="Fechar"; }
    }
    var pmb=$("tmo-pmb");
    if(!grande && ehMestreOnline()){
      if(!pmb){ pmb=E("button"); pmb.id="tmo-pmb"; pmb.type="button"; pmb.innerHTML=ico("painel")+"<span>Abrir Painel do Mestre</span><kbd>P</kbd>"; pmb.onclick=function(){ abrirPainelMestre(); }; var tb=$("tmo-tabs"); tb.parentNode.insertBefore(pmb, tb); }
    } else if(pmb) pmb.remove();
    var C=cliente, st = C.estado==="online" ? (C.papel==="mestre" ? "Mesa aberta · você é o mestre" : "Conectado à mesa") : (C.estado==="conectando" ? "Conectando…" : (host ? "Mesa parada" : "Desconectado"));
    $("tmo-st").textContent = st+(C.estado==="online" && C.latencia!=null ? " · "+C.latencia+" ms" : "");
  }

  // ---------- seletor de jogadores (mestre dentro de uma ficha alheia) ----------
  var railSig="", railRec=false;
  function pintaRail(){
    var C=cliente, r=$("tmo-r"); if(!r) return;
    var lista=(C&&C.fichas)||[];
    var mostra = C.estado==="online" && C.papel==="mestre" && !!C.alvo && lista.length>0;
    if(!mostra){ if(r.classList.contains("on")){ r.classList.remove("on"); r.textContent=""; } railSig=""; return; }
    var sig=JSON.stringify([C.alvo, railRec, lista.map(function(f){ return [f.id, f.personagem||f.nome, f.retrato?(C.imagem(f.retrato)?1:0):-1, f.online?1:0]; })]);
    if(sig===railSig && r.classList.contains("on")) return;
    railSig=sig; r.textContent=""; r.className="on"+(railRec?" rec":"");
    var tt=E("button","t"); tt.type="button"; tt.title=railRec?"Mostrar os jogadores":"Recolher";
    tt.appendChild(E("span",null,"Jogadores")); tt.appendChild(E("span",null,railRec?"▸":"▾"));
    tt.onclick=function(){ railRec=!railRec; railSig=""; pintaRail(); };
    r.appendChild(tt);
    var box=E("div","l");
    lista.forEach(function(f){
      var atual=C.alvo===f.id, nome=f.personagem||f.nome||"Jogador";
      var b=E("button","j"+(atual?" v":"")+(f.online?" o":"")); b.type="button";
      b.title=nome+(f.classe?" · "+f.classe:"")+(atual?" (aberta)":" — abrir a ficha");
      b.setAttribute("aria-label",(atual?"Ficha aberta: ":"Abrir a ficha de ")+nome); if(atual) b.setAttribute("aria-current","true");
      var a=E("div","a"), img=f.retrato?C.imagem(f.retrato):null;
      if(img) a.style.backgroundImage="url("+img+")"; else a.textContent=nome.trim().charAt(0).toUpperCase()||"?";
      a.appendChild(E("i"));
      b.appendChild(a); b.appendChild(E("b",null,nome));
      if(atual) b.appendChild(E("small",null,"aberta"));
      b.onclick=function(){ C.abrir(f.id); };
      box.appendChild(b);
    });
    r.appendChild(box);
    var m=E("button","m","Minha ficha"); m.type="button"; m.title="Voltar à ficha do mestre"; m.onclick=function(){ C.voltar(); };
    r.appendChild(m);
  }

  // ---------- divindades da mesa ----------
  // campo de texto com limite: mostra "n/máx" e avisa perto do limite
  function comContador(el, max, pai){
    var c=E("span","cn"); el.maxLength=max;
    function at(){ var n=el.value.length; c.textContent=n+" / "+max; c.className="cn"+(n>=max?" max":(n>=max*0.9?" per":"")); }
    el.addEventListener("input",at); at(); pai.appendChild(el); pai.appendChild(c); return el;
  }
  function corpoDeuses(body){
    var C=cliente, sc=E("div","tmo-rol tmo-dv"); sc.id="tmo-dv"; sc.dataset.sig=JSON.stringify(C.deuses||[]);
    sc.appendChild(cabecalho("deuses","Divindades da mesa",(C.deuses||[]).length+" de 40 · aparecem na lista de Divindade de todas as fichas da mesa, com a descrição. Só você cria, edita e remove."));
    var lista=C.deuses||[];
    if(!lista.length) sc.appendChild(E("div","vz","Nenhuma divindade da mesa ainda."));
    lista.forEach(function(d){
      var el=E("div","ds"), nm=E("input"), ds=E("textarea");
      nm.value=d.nome; nm.setAttribute("aria-label","Nome da divindade"); ds.value=d.desc||""; ds.setAttribute("aria-label","Descrição de "+d.nome);
      var ln=E("div","lin"), sv=E("button","tmo-bt","Salvar"), rm=E("button","tmo-bt s","Remover");
      sv.onclick=function(){ if(!nm.value.trim()) return; C.deusesOp({ k:"edit", id:d.id, nome:nm.value, desc:ds.value }); sv.textContent="Salvo ✓"; setTimeout(function(){ sv.textContent="Salvar"; },1400); };
      var conf=false; rm.onclick=function(){ if(conf){ C.deusesOp({ k:"del", id:d.id }); return; } conf=true; rm.textContent="Confirmar"; rm.className="tmo-bt d"; setTimeout(function(){ conf=false; rm.textContent="Remover"; rm.className="tmo-bt s"; },4000); };
      ln.appendChild(sv); ln.appendChild(rm); comContador(nm,40,el); comContador(ds,1200,el); el.appendChild(ln); sc.appendChild(el);
    });
    var nvD=E("div","tmo-sec"); sc.appendChild(nvD); nvD.appendChild(E("h5",null,"Nova divindade"));
    var nn=E("input"), nd=E("textarea"), ad=E("button","tmo-bt","Adicionar divindade");
    nn.placeholder="Nome do deus ou deusa"; nn.setAttribute("aria-label","Nome da nova divindade");
    nd.placeholder="Descrição: domínio, dogmas, o que concede a seus devotos…"; nd.setAttribute("aria-label","Descrição da nova divindade");
    ad.onclick=function(){ if(!nn.value.trim()){ nn.focus(); return; } C.deusesOp({ k:"add", nome:nn.value, desc:nd.value }); nn.value=""; nd.value=""; nn.dispatchEvent(new Event("input")); nd.dispatchEvent(new Event("input")); };
    var ln2=E("div","lin"); ln2.appendChild(ad);
    comContador(nn,40,nvD); comContador(nd,1200,nvD); nvD.appendChild(ln2);
    body.appendChild(sc);
  }

  // ---------- classes da mesa (linhas com ranks) ----------
  function editorLinha(d, novo){
    var C=cliente, el=E("div","ds"), ranks=(d.ranks||[]).map(function(r){ return { nome:r.nome, desc:r.desc||"" }; });
    if(!ranks.length) ranks=[{ nome:"", desc:"" },{ nome:"", desc:"" }];
    var nm=E("input"), ds=E("textarea"), area=E("div","rk"), er=E("div","er");
    nm.value=d.nome||""; nm.placeholder="Nome da linha (ex.: Samurai)"; nm.setAttribute("aria-label","Nome da linha de classe");
    ds.value=d.desc||""; ds.placeholder="Descrição da linha (opcional): estilo de luta, origem, o que a define…"; ds.setAttribute("aria-label","Descrição da linha");
    el.appendChild(E("span","lb","Linha")); comContador(nm,40,el);
    el.appendChild(E("span","lb","Descrição")); comContador(ds,600,el);
    el.appendChild(E("h6",null,"Ranks"));
    el.appendChild(E("small",null,"A ordem define o rank: o primeiro é o Rank 1. Uma linha com um rank só vira classe única."));
    el.appendChild(area);
    function pinta(foca){
      area.textContent=""; area.className="rk";
      ranks.forEach(function(r,i){
        var rw=E("div","rw"), rh=E("div","rh"), bg=E("span","bg","R"+(i+1)), ni=E("input"), td=E("textarea");
        ni.value=r.nome; ni.maxLength=40; ni.placeholder="Nome do rank "+(i+1); ni.setAttribute("aria-label","Nome do rank "+(i+1));
        td.value=r.desc; td.placeholder="O que muda neste rank (opcional)"; td.setAttribute("aria-label","Descrição do rank "+(i+1));
        ni.addEventListener("input",function(){ r.nome=ni.value; }); td.addEventListener("input",function(){ r.desc=td.value; });
        function btn(txt,tit,fn,cls,off){ var b=E("button",cls||null,txt); b.type="button"; b.title=tit; b.setAttribute("aria-label",tit+" (rank "+(i+1)+")"); if(off) b.disabled=true; else b.onclick=fn; return b; }
        rh.appendChild(bg); rh.appendChild(ni);
        rh.appendChild(btn("▲","Subir",function(){ ranks.splice(i-1,0,ranks.splice(i,1)[0]); pinta(i-1); },null,i===0));
        rh.appendChild(btn("▼","Descer",function(){ ranks.splice(i+1,0,ranks.splice(i,1)[0]); pinta(i+1); },null,i===ranks.length-1));
        rh.appendChild(btn("✕","Remover rank",function(){ ranks.splice(i,1); pinta(); },"x",ranks.length<=1));
        rw.appendChild(rh); comContador(td,600,rw);
        area.appendChild(rw);
        if(foca===i) ni.focus();
      });
      var add=E("button","tmo-bt s","+ Adicionar rank"); add.type="button";
      if(ranks.length>=12){ add.disabled=true; add.textContent="Máximo de 12 ranks"; }
      add.onclick=function(){ ranks.push({ nome:"", desc:"" }); pinta(ranks.length-1); };
      area.appendChild(add);
    }
    pinta();
    function coleta(){
      var nome=nm.value.replace(/\s+/g," ").trim(), rs=ranks.map(function(r){ return { nome:r.nome.replace(/\s+/g," ").trim(), desc:r.desc.trim() }; }).filter(function(r){ return r.nome; });
      if(!nome) return { erro:"Dê um nome à linha." };
      if(!rs.length) return { erro:"A linha precisa de pelo menos um rank com nome." };
      var vistos={};
      for(var i=0;i<rs.length;i++){ var b=rs[i].nome.toLowerCase(); if(vistos[b]) return { erro:"Há dois ranks chamados \""+rs[i].nome+"\"." }; vistos[b]=1; if(C.nomeClasseOcupado(rs[i].nome, d.id)) return { erro:"\""+rs[i].nome+"\" já existe como classe (no livro ou em outra linha da mesa)." }; }
      if(C.nomeClasseOcupado(nome, d.id) && !vistos[nome.toLowerCase()]) return { erro:"Já existe uma classe ou linha chamada \""+nome+"\"." };
      return { nome:nome, desc:ds.value.trim(), ranks:rs };
    }
    var ln=E("div","lin"), sv=E("button","tmo-bt", novo?"Criar linha":"Salvar linha");
    sv.type="button";
    sv.onclick=function(){
      var r=coleta(); if(r.erro){ er.textContent=r.erro; return; } er.textContent="";
      if(novo){ C.classesOp({ k:"add", nome:r.nome, desc:r.desc, ranks:r.ranks }); return; }
      C.classesOp({ k:"edit", id:d.id, nome:r.nome, desc:r.desc, ranks:r.ranks }); sv.textContent="Salvo ✓"; setTimeout(function(){ sv.textContent="Salvar linha"; },1400);
    };
    ln.appendChild(sv);
    if(!novo){
      var rm=E("button","tmo-bt s","Remover linha"), conf=false; rm.type="button";
      rm.onclick=function(){ if(conf){ C.classesOp({ k:"del", id:d.id }); return; } conf=true; rm.textContent="Confirmar"; rm.className="tmo-bt d"; setTimeout(function(){ conf=false; rm.textContent="Remover linha"; rm.className="tmo-bt s"; },4000); };
      ln.appendChild(rm);
    }
    el.appendChild(ln); el.appendChild(er);
    return el;
  }
  function corpoClasses(body){
    var C=cliente, sc=E("div","tmo-rol tmo-dv"); sc.id="tmo-cl"; sc.dataset.sig=JSON.stringify(C.classes||[]);
    sc.appendChild(cabecalho("classes","Classes da mesa",(C.classes||[]).length+" linha"+((C.classes||[]).length===1?"":"s")+" · entram no topo da lista de Classe de todas as fichas, com a etiqueta Mesa."));
    sc.appendChild(E("small","dica","Crie linhas de evolução novas, com quantos ranks quiser (até 12). Elas entram na lista de Classe de todas as fichas, no topo, com a etiqueta Mesa, e cada rank aparece na Linha de evolução da ficha com a sua descrição. Só você, mestre, cria e edita. Se renomear um rank, fichas que já usam o nome antigo continuam com ele."));
    var lista=C.classes||[];
    if(!lista.length) sc.appendChild(E("div","vz","Nenhuma linha da mesa ainda."));
    lista.forEach(function(l){ sc.appendChild(editorLinha(l,false)); });
    var nvC=E("div","tmo-sec"); nvC.appendChild(E("h5",null,"Nova linha de classe")); nvC.appendChild(editorLinha({},true)); sc.appendChild(nvC);
    body.appendChild(sc);
  }

  // ---------- Painel do Mestre (o painel da mesa em tela cheia) ----------
  var ICO = {
    jogadores:'<path d="M5.5 7.2a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8zM1.5 13.5c0-2.4 1.8-4.2 4-4.2s4 1.8 4 4.2M11 7.2a2 2 0 1 0 0-4 2 2 0 0 0 0 4M10.6 9.4c2.2 0 3.9 1.7 3.9 4.1"/>',
    combate:'<path d="M2.5 2.5l7 7M9.5 2.5h4v4M13.5 2.5l-7 7M2.5 13.5l2-2M13.5 13.5l-2-2M4 9.5l2.5 2.5M12 9.5L9.5 12"/>',
    mostrar:'<path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>',
    bestiario:'<path d="M3 13.5c0-4 1.5-8 5-10.5 3.5 2.5 5 6.5 5 10.5M5.5 9.5h.01M10.5 9.5h.01M6 12.5c1.3.7 2.7.7 4 0"/>',
    recompensas:'<path d="M2.5 6.5h11v2.5h-11zM3.5 9v4.5h9V9M8 6.5v7M8 6.5C6.5 6.5 4.5 5.8 4.5 4.3s2.3-1.6 3.5 2.2c1.2-3.8 3.5-3.7 3.5-2.2S9.5 6.5 8 6.5z"/>',
    diario:'<path d="M3.5 2h7.5a1.5 1.5 0 0 1 1.5 1.5v10.5H5A1.5 1.5 0 0 1 3.5 12.5zM3.5 12.5A1.5 1.5 0 0 1 5 11h7.5M6 5h4M6 7.5h4"/>',
    deuses:'<path d="M8 1.5l1.6 3.6 3.9.4-2.9 2.6.8 3.9L8 10.1 4.6 12l.8-3.9-2.9-2.6 3.9-.4z"/>',
    classes:'<path d="M8 1.5l6 3-6 3-6-3zM2 8l6 3 6-3M2 11.5l6 3 6-3"/>',
    musica:'<path d="M6 12.5V3.5l7-1.5v9M6 12.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM13 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0z"/>',
    clima:'<path d="M2.5 6.5h2l3-3v9l-3-3h-2zM10 5.5c1 .8 1 4.2 0 5M12 3.8c2 1.8 2 6.6 0 8.4"/>',
    chat:'<path d="M2 3.5h12v7.5H7.5L4 13.5v-2.5H2z"/>',
    conexao:'<path d="M5.5 10.5l5-5M6.5 4l1.4-1.4a2.8 2.8 0 0 1 4 4L10.5 8M9.5 12l-1.4 1.4a2.8 2.8 0 0 1-4-4L5.5 8"/>',
    painel:'<path d="M2 2.5h12v11H2zM2 6h12M6 6v7.5"/>'
  };
  // cabeçalho padrão das seções do painel grande (mesmo visual de Grupo, Combate, Diário…)
  function cabecalho(chave, titulo, sub){
    var hd=E("div","gph"), tt=E("div","tt"), ic=E("span","ic"); ic.innerHTML=ico(chave); tt.appendChild(ic);
    var tx=E("div"); tx.appendChild(E("h5",null,titulo)); if(sub) tx.appendChild(E("span",null,sub)); tt.appendChild(tx); hd.appendChild(tt);
    var bt=E("div","btns"); hd.appendChild(bt); hd._btns=bt; return hd;
  }
  function ico(k){ return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICO[k]||"")+'</svg>'; }
  var EM_BREVE = {
    _bestiario:{ t:"Bestiário", v:"Chega na versão 4.17", d:"Suas criaturas e NPCs guardados na mesa, prontos para entrar em combate com um clique.", i:["Ficha curta: PV, PA, atributos, ataques e habilidades","Categorias de Aldeões a Deuses, com os sub-efeitos elementais","Várias cópias em combate, cada uma com o próprio PV","Entram na iniciativa e viram token no mapa"] },
    _recompensas:{ t:"Recompensas", v:"Chega na versão 4.18", d:"XP, itens e moedas entregues direto na ficha de cada jogador.", i:["XP como pontos: +1 atributo, +5 PV máx ou +5 PA máx","O jogador distribui (ou guarda) na própria ficha","Dar itens do catálogo da mesa e moedas","Loja do comerciante opcional"] },
    _diario:{ t:"Diário da sessão", v:"Chega na versão 4.19", d:"Tudo o que acontece na mesa registrado sozinho, separado por sessão.", i:["Rolagens, dano, condições, turnos e recompensas","Notas do mestre, com marcação de segredo","Resumo “Da última vez…” para abrir a próxima sessão","Exportar para o Discord"] }
  };
  function corpoEmBreve(body, k){
    var x = EM_BREVE[k], sc = E("div","tmo-rol"); sc.id = "tmo-eb-"+k;
    var c = E("div","tmo-eb"), ic = E("div","ic"); ic.innerHTML = ico(k); c.appendChild(ic);
    c.appendChild(E("span","ver",x.v)); c.appendChild(E("h4",null,x.t)); c.appendChild(E("p",null,x.d));
    var ul = E("ul"); x.i.forEach(function(s){ ul.appendChild(E("li",null,s)); }); c.appendChild(ul);
    sc.appendChild(c); body.appendChild(sc);
  }
  function ehMestreOnline(){ return !!cliente && cliente.papel==="mestre" && cliente.estado==="online"; }
  function abrirPainelMestre(qual){
    if(!ehMestreOnline()) return false;
    if(!grande){ abaPeq = aba; }
    grande = true; aberto = true;
    aba = qual || abaGrande || "jogadores";
    document.body.classList.add("tmo-pm-on");
    $("tmo-p").classList.add("grande");
    pintar(true);
    return true;
  }
  function fecharPainelMestre(){
    if(!grande) return;
    abaGrande = aba; grande = false; aberto = false;
    document.body.classList.remove("tmo-pm-on");
    var pp = $("tmo-p"); pp.classList.remove("grande");
    if(["bestiario","recompensas","diario","deuses","classes","mostrar","combate","clima"].indexOf(aba)>=0) aba = abaPeq && ["bestiario","recompensas","diario","deuses","classes","mostrar","combate","clima"].indexOf(abaPeq)<0 ? abaPeq : "chat";
    bsEdit=null; rcEdit=null; dgEdit=null;
    pintar(true);
  }
  root.__terramarPainel = { abrir:abrirPainelMestre, fechar:fecharPainelMestre, aberto:function(){ return grande; } };
  function pintaAbas(){
    var C=cliente, box=$("tmo-tabs"); box.textContent="";
    if(grande){
      box.setAttribute("role","navigation"); box.setAttribute("aria-label","Seções do Painel do Mestre");
      [["Mesa",[["jogadores","Grupo"],["combate","Combate"],["mostrar","Mostrar"]]],
       ["Preparo",[["bestiario","Bestiário"],["recompensas","Recompensas"],["diario","Diário"]]],
       ["Mundo",[["deuses","Deuses"],["classes","Classes"]]],
       ["Som",[["musica","Músicas"],["clima","Sons & Clima"]]],
       ["Conversa",[["chat","Chat"],["conexao","Conexão"]]]].forEach(function(g){
        box.appendChild(E("div","tmo-gr",g[0]));
        g[1].forEach(function(a){
          var t=E("button","tmo-tab"+(aba===a[0]?" on":"")); t.type="button"; t.innerHTML=ico(a[0]); t.appendChild(E("span",null,a[1]));
          if(aba===a[0]) t.setAttribute("aria-current","page");
          if(a[2]){ var eb=E("span","eb","v"+a[2]); eb.title="Chega na versão "+a[2]; t.appendChild(eb); }
          if(a[0]==="chat" && naoLidas>0) t.appendChild(E("span","tmo-bd",naoLidas>99?"99+":String(naoLidas)));
          t.onclick=function(){ aba=a[0]; if(aba==="chat") naoLidas=0; sigConexao=""; pintar(true); };
          box.appendChild(t);
        });
      });
      return;
    }
    box.removeAttribute("role"); box.removeAttribute("aria-label");
    var abas=[["chat","Chat"]]; if(C.estado==="online"){ abas.push(["rapido","Meu combate"]); } if(C.papel==="mestre"){ abas.push(["jogadores","Jogadores"]); } if(C.estado==="online"){ abas.push(["musica","Músicas"]); } abas.push(["conexao","Conexão"]);
    abas.forEach(function(a){
      var t=E("button","tmo-tab"+(aba===a[0]?" on":""),a[1]);
      if(a[0]==="chat" && naoLidas>0) t.appendChild(E("span","tmo-bd",naoLidas>99?"99+":String(naoLidas)));
      t.onclick=function(){ aba=a[0]; if(aba==="chat") naoLidas=0; sigConexao=""; pintar(true); };
      box.appendChild(t);
    });
  }

  function corpoChat(body){
    var C=cliente;
    if(C.papel==="mestre"){
      var tl=E("div","tmo-tools"); tl.appendChild(E("span",null,"/r dados · /s em segredo · /w sussurro"));
      var lb=E("label"), ck=E("input"); ck.type="checkbox"; ck.checked=!!C.cfg.rolagemSecreta;
      ck.onchange=function(){ C.cfg.rolagemSecreta=ck.checked; salvar(C.cfg); };
      lb.appendChild(ck); lb.appendChild(document.createTextNode("Minhas rolagens secretas")); tl.appendChild(lb); body.appendChild(tl);
    }
    feedEl=E("div","tmo-feed"); body.appendChild(feedEl); desenhaFeed();
    digEl=E("div","tmo-dig"); body.appendChild(digEl); digPinta();
    try{ root.__terramarRapido.fechaDados(); }catch(e){}
    var f=E("div","tmo-in"); inputEl=E("input"); inputEl.maxLength=500; inputEl.placeholder="Mensagem ou /r 2d8+3"; inputEl.setAttribute("aria-label","Mensagem");
    var env_=E("button","tmo-bt","Enviar");
    var enviar=function(){ var t=inputEl.value; if(!t.trim()) return; C.dizer(t); inputEl.value=""; };
    inputEl.onkeydown=function(e){ if(e.key==="Enter"){ e.preventDefault(); enviar(); } };
    inputEl.oninput=function(){ if(inputEl.value && inputEl.value.charAt(0)!=="/" && Date.now()-ultDig>2200){ ultDig=Date.now(); C.digitando(); } };
    env_.onclick=enviar; try{ f.appendChild(root.__terramarRapido.botaoDados(f)); }catch(e){} f.appendChild(inputEl); f.appendChild(env_); body.appendChild(f);
    body.appendChild(E("div","tmo-dica","Clique no nome de alguém para sussurrar. As rolagens de todos aparecem aqui."));
    setTimeout(function(){ if(inputEl) inputEl.focus(); }, 30);
  }

  // cartões do mestre: atualizados no lugar, para as barras animarem
  // ---------- ações do mestre recebidas pelo jogador ----------
  // o que o mestre faz no Grupo e no Combate vai para o Diário da sessão
  function dlog(txt){ var C=cliente; if(C && C.papel==="mestre" && C.diarioOp && txt) C.diarioOp({ k:"log", txt:String(txt).slice(0,1500) }); }
  function aoAcao(m){
    var I=root.__terramarInst, C=cliente; if(!I || !m) return;
    if(m.k==="aviso"){ try{ I.say("✦ Mestre: "+m.txt, true); }catch(e){} C.aviso && C.aviso("Mestre: "+m.txt); return; }
    if(m.k==="restaurar"){ try{ I.setState(function(st){ return { pa:st.paMax+(I.bonusPaEquip?I.bonusPaEquip():0), parryUsed:0 }; }); I.say("O mestre restaurou seu PA e parry."); }catch(e){} return; }
    if(m.k==="teste"){ cartaoTeste(m); return; }
    if(m.k==="recompensa"){ var tx="🎁 Mestre: "+m.txt+(m.motivo?" — "+m.motivo:""); try{ I.say(tx, true); }catch(e){} C.aviso && C.aviso(tx); try{ root.__terramarRecomp && root.__terramarRecomp.aoGanhar(m); }catch(e){} return; }
    if(m.k==="comprou"){ try{ I.say("🛒 Comprado: "+m.txt, true); }catch(e){} try{ root.__terramarRecomp && root.__terramarRecomp.aoComprar(m); }catch(e){} return; }
    if(m.k==="fimTeste"){ var c=$("tmo-ts"); if(c && c.dataset.id===m.id) c.remove(); return; }
  }
  function cartaoTeste(m){
    var C=cliente, I=root.__terramarInst, velho=$("tmo-ts"); if(velho) velho.remove();
    if(!$("tmo-ts-css")){ var s=E("style"); s.id="tmo-ts-css"; s.textContent="#tmo-ts{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:99996;width:min(380px,calc(100vw - 32px));box-sizing:border-box;padding:22px 22px 18px;text-align:center;color:#e9eef5;background:linear-gradient(180deg,rgba(27,68,104,.98),rgba(8,22,38,.98));border:1px solid #b98f47;border-radius:2px 22px 2px 22px;box-shadow:0 20px 60px #000c;animation:tmo-tsIn .35s cubic-bezier(.2,.9,.3,1.1);font:13px Saira,system-ui,sans-serif}@keyframes tmo-tsIn{from{opacity:0;transform:translate(-50%,-12px) scale(.96)}}#tmo-ts small{display:block;font:700 10px Cinzel,Georgia,serif;letter-spacing:.24em;text-transform:uppercase;color:#b98f47}#tmo-ts h4{margin:8px 0 6px;font:700 22px Cinzel,Georgia,serif;letter-spacing:.1em;color:#f6e6bd}#tmo-ts p{margin:0 0 14px;color:#c9d6e4}#tmo-ts button{all:unset;box-sizing:border-box;cursor:pointer;padding:12px 26px;font:700 12px Cinzel,Georgia,serif;letter-spacing:.18em;text-transform:uppercase;color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border:1px solid #b98f47;border-radius:2px 12px 2px 12px}#tmo-ts button:hover{filter:brightness(1.07)}#tmo-ts button:focus-visible{outline:2px solid #fff}#tmo-ts .rs{font:700 40px Cinzel,Georgia,serif;color:#ffe9b0;text-shadow:0 0 18px rgba(216,180,106,.6)}@media (prefers-reduced-motion:reduce){#tmo-ts{animation:none}}"; document.head.appendChild(s); }
    var c=E("div"); c.id="tmo-ts"; c.dataset.id=m.id; c.setAttribute("role","dialog"); c.setAttribute("aria-label","Teste pedido pelo mestre");
    c.appendChild(E("small",null,"O mestre pede um teste"));
    c.appendChild(E("h4",null,m.attr ? "Teste de "+m.attr : "Teste de d20"));
    c.appendChild(E("p",null, m.rot || "Role com o seu modificador. A dificuldade fica com o mestre."));
    var b=E("button",null,"Rolar"); b.type="button";
    b.onclick=function(){
      var r=null; try{ r=I && I.testeAtributo ? I.testeAtributo(m.attr, "Teste pedido pelo mestre · "+(m.attr||"d20")) : null; }catch(e){}
      if(!r){ r={ total:d(20), nat:0, veredito:"" }; r.nat=r.total; }
      C.responderTeste(m.id, r);
      c.textContent=""; c.appendChild(E("small",null,"Resultado enviado ao mestre")); c.appendChild(E("div","rs",String(r.total))); c.appendChild(E("p",null,(m.attr?"Teste de "+m.attr:"d20")+" · dado "+r.nat+(r.veredito?" · "+r.veredito:"")));
      setTimeout(function(){ if(c.isConnected) c.remove(); }, 3200);
    };
    c.appendChild(b); document.body.appendChild(c);
    ["keydown","keyup","keypress"].forEach(function(ev){ c.addEventListener(ev,function(e){ e.stopPropagation(); if(ev==="keydown" && e.key==="Enter" && b.isConnected) b.click(); }); });
    setTimeout(function(){ try{ b.focus(); }catch(e){} }, 50);
  }

  // ---------- Grupo (Painel do Mestre) ----------
  var gpSel={}, gpVal="5", gpModo="auto", gpTipo="fis", gpAp=0, gpAttr="", gpCd="12", gpMsg="", gpCond="Atordoado", gpRod=2;
  function itemIniDe(ini, f, cria){
    var it=ini.itens.filter(function(i){ return i.ref===f.id; })[0];
    if(!it && cria && ini.itens.length<40){ it={ id:"p"+f.id, nome:f.personagem||f.nome, valor:0, tipo:"jogador", ref:f.id, conds:[] }; ini.itens.push(it); }
    return it;
  }
  function corpoGrupo(body){
    cssCombate(); cssCombate2(); cssGrupo();
    var C=cliente, sc=E("div","tmo-rol tmo-gp tmo-cb v2"); sc.id="tmo-gp"; body.appendChild(sc);
    var hd=E("div","gph"), ht=E("div"); ht.appendChild(E("h5",null,"Grupo")); var hs=E("span"); ht.appendChild(hs); hd.appendChild(ht);
    var hb=E("div","chips");
    [["todos","Todos"],["online","Só online"],["nenhum","Limpar"]].forEach(function(o){ var b=E("button","chip",o[1]); b.type="button"; b.onclick=function(){ gpSel={}; if(o[0]!=="nenhum") C.fichas.forEach(function(f){ if(o[0]==="todos" || f.online) gpSel[f.id]=true; }); atualizaJog(); }; hb.appendChild(b); });
    hd.appendChild(hb); sc.appendChild(hd);
    var gr=E("div","cbg"), esq=E("div"), dir=E("div","cbr"); gr.appendChild(esq); gr.appendChild(dir); sc.appendChild(gr);
    var lista=E("div","gpl"); lista.id="tmo-lista"; esq.appendChild(lista);
    esq.appendChild(E("div","tmo-sis","Clique no cartão para marcar. Os botões − e + mexem nas barras na hora (Shift = 5). “Abrir ficha” leva você para a ficha do jogador."));
    // ----- painel: ações em grupo -----
    var ap=E("div","sec acoes"); dir.appendChild(ap);
    var aph=E("div","aph"); aph.appendChild(E("h6",null,"Ações em grupo")); var apn=E("span","apn"); aph.appendChild(apn); ap.appendChild(aph);
    var alv=E("div","alv"); ap.appendChild(alv);
    function marcados(){ return C.fichas.filter(function(f){ return gpSel[f.id]; }); }
    function precisa(){ var l=marcados(); if(!l.length){ C.aviso("Marque os jogadores no cartão (ou use Todos / Só online)."); alv.classList.remove("pisca"); void alv.offsetWidth; alv.classList.add("pisca"); } return l; }
    function grupo(rotulo, itens, getV, setV, cls){
      var w=E("div","chips"); if(rotulo) w.appendChild(E("em",null,rotulo));
      var bs=itens.map(function(o){ var b=E("button","chip"+(cls?" "+cls:""),o.t); b.type="button"; if(o.titulo) b.title=o.titulo; b.onclick=function(){ setV(o.v); w._pinta(); pintaPainel(); }; w.appendChild(b); return { b:b, o:o }; });
      w._pinta=function(){ var at=String(getV()); bs.forEach(function(x){ var on=String(x.o.v)===at; x.b.classList.toggle("on",on); x.b.setAttribute("aria-pressed",on?"true":"false"); if(x.o.cor){ x.b.style.color=on?"#06121f":x.o.cor; x.b.style.background=on?x.o.cor:""; } }); };
      return w;
    }
    var lv=E("div","chips vl"), vi=E("input","val"); vi.type="text"; vi.value=gpVal; vi.placeholder="12 ou 2d8+3"; vi.setAttribute("aria-label","Valor de dano ou cura do grupo"); vi.oninput=function(){ gpVal=vi.value; };
    vi.onkeydown=function(e){ if(e.key==="Enter"){ gpVal=vi.value; if(e.shiftKey) cura(); else dano(); } };
    lv.appendChild(E("em",null,"Valor")); lv.appendChild(vi); ap.appendChild(lv);
    var gB=grupo("Barra",[{v:"auto",t:"PA → PV",titulo:"O PA absorve primeiro; o resto vai para o PV"},{v:"pv",t:"PV"},{v:"pa",t:"PA"}],function(){ return gpModo; },function(v){ gpModo=v; });
    var gT=grupo("Tipo",[{v:"fis",t:TD_ICO.fis+" Físico",cor:TD_COR.fis}].concat(TD_ORDEM.map(function(k){ return { v:k, t:TD_ICO[k]+" "+TD[k].nome, cor:TD_COR[k] }; })),function(){ return gpTipo; },function(v){ gpTipo=v; if(v==="fis") gpAp=0; else if(!gpAp) gpAp=1; },"t");
    var gA=grupo("Aplicações",[{v:0,t:"só dano"},{v:1,t:"+1"},{v:2,t:"+2"},{v:3,t:"+3"},{v:6,t:"+6"}],function(){ return gpAp; },function(v){ gpAp=v; });
    ap.appendChild(gB); ap.appendChild(gT); ap.appendChild(gA);
    function comIni(fn){ var ini=JSON.parse(JSON.stringify(C.ini||{ ativa:false, rodada:1, turno:0, itens:[] })); if(!Array.isArray(ini.itens)) ini.itens=[]; var mo=motor(ini); var mud=fn(ini, mo); if(mud) C.setIni(ini); }
    function dano(){
      var l=precisa(); if(!l.length) return;
      comIni(function(ini, mo){
        var mudou=false;
        l.forEach(function(f){
          var r=rolaTxt(gpVal), q=r?r.total:0, partes=[], it=itemIniDe(ini, f, gpTipo!=="fis" && gpAp>0) || { ref:f.id, nome:f.personagem||f.nome };
          if(q>0){ var g=mo.danoBarra(it,q,gpModo); partes.push("−"+q+(gpTipo!=="fis"?" de "+TD[gpTipo].nome.toLowerCase():"")+(g.pa?" (−"+g.pa+" PA":"")+(g.pv?(g.pa?", ":" (")+"−"+g.pv+" PV)":(g.pa?")":""))); }
          if(gpTipo!=="fis" && gpAp>0 && it.id){ var e=efeitoEm(it,gpTipo,gpAp); if(e){ partes.push(e); mudou=true; } }
          if(partes.length){ C.acao("aviso",[f.id],{ txt:partes.join(" · ") }); C.aviso((f.personagem||f.nome)+": "+partes.join(" · ")); dlog((f.personagem||f.nome)+": "+partes.join(" · ")); }
        });
        return mudou;
      });
    }
    function cura(){
      var l=precisa(); if(!l.length) return;
      l.forEach(function(f){ var r=rolaTxt(gpVal); if(!r||r.total<=0) return; var campo=gpModo==="pa"?"pa":"pv", a=f[campo]; if(a==null) return; C.ajustar(f.id, campo, r.total); var g=f[campo]-a; C.acao("aviso",[f.id],{ txt:"+"+g+" "+campo.toUpperCase() }); C.aviso((f.personagem||f.nome)+": +"+g+" "+campo.toUpperCase()); dlog((f.personagem||f.nome)+": +"+g+" "+campo.toUpperCase()); });
    }
    var bt=E("div","btns");
    var bd=E("button","tmo-bt d p","Dano"); bd.type="button"; bd.onclick=dano;
    var bc=E("button","tmo-bt s p","Cura"); bc.type="button"; bc.onclick=cura;
    var bcd=E("button","tmo-bt s p","Só condição"); bcd.type="button"; bcd.onclick=function(){ var l=precisa(); if(!l.length) return; if(gpTipo==="fis"||gpAp<1){ C.aviso("Escolha um tipo elemental e as aplicações."); return; } comIni(function(ini){ var m=false; l.forEach(function(f){ var it=itemIniDe(ini,f,true); if(!it) return; var e=efeitoEm(it,gpTipo,gpAp); if(e){ m=true; C.acao("aviso",[f.id],{ txt:e }); dlog((f.personagem||f.nome)+": "+e); } }); return m; }); };
    var brs=E("button","tmo-bt s p","Restaurar PA e parry"); brs.type="button"; brs.title="PA volta ao máximo (com o bônus dos equipamentos) e o parry é liberado"; brs.onclick=function(){ var l=precisa(); if(!l.length) return; C.acao("restaurar", l.map(function(f){ return f.id; })); C.aviso("PA e parry restaurados: "+l.map(function(f){ return f.personagem||f.nome; }).join(", ")); dlog("PA e parry restaurados: "+l.map(function(f){ return f.personagem||f.nome; }).join(", ")); };
    [bd,bc,bcd,brs].forEach(function(b){ bt.appendChild(b); }); ap.appendChild(bt);
    var cl=E("div","chips"); cl.appendChild(E("em",null,"Condição livre"));
    var cs=E("select"); cs.setAttribute("aria-label","Condição livre do grupo"); CONDS.forEach(function(n){ var o=E("option",null,n); o.value=n; if(n===gpCond) o.selected=true; cs.appendChild(o); }); cs.onchange=function(){ gpCond=cs.value; };
    var cr=E("input"); cr.type="number"; cr.min="0"; cr.value=String(gpRod); cr.setAttribute("aria-label","Turnos da condição livre do grupo"); cr.title="Turnos (0 = até remover)"; cr.oninput=function(){ gpRod=Math.max(0,Math.min(99,parseInt(cr.value,10)||0)); };
    var ca=E("button","chip","+ aplicar"); ca.type="button"; ca.onclick=function(){ var l=precisa(); if(!l.length) return; comIni(function(ini){ var m=false; l.forEach(function(f){ var it=itemIniDe(ini,f,true); if(!it) return; it.conds=(it.conds||[]).filter(function(c){ return c.n!==gpCond; }); if(it.conds.length>=8) return; it.conds.push({ n:gpCond, r:gpRod, d:0 }); m=true; C.acao("aviso",[f.id],{ txt:gpCond+(gpRod?" por "+gpRod+" turno(s)":" até remover") }); }); return m; }); };
    cl.appendChild(cs); cl.appendChild(E("em",null,"turnos")); cl.appendChild(cr); cl.appendChild(ca); ap.appendChild(cl);
    var av=E("div","add"), ai=E("input"); ai.type="text"; ai.maxLength=240; ai.placeholder="Mensagem só para os marcados"; ai.value=gpMsg; ai.setAttribute("aria-label","Aviso para os marcados"); ai.style.flex="1"; ai.style.minWidth="0"; ai.oninput=function(){ gpMsg=ai.value; };
    var ab=E("button","tmo-bt s p","Avisar"); ab.type="button"; ab.onclick=function(){ var l=precisa(); if(!l.length) return; var t=ai.value.trim(); if(!t){ ai.focus(); return; } C.acao("aviso", l.map(function(f){ return f.id; }), { txt:t }); C.aviso("Aviso enviado a "+l.length+" jogador"+(l.length>1?"es":"")+"."); ai.value=""; gpMsg=""; };
    ai.onkeydown=function(e){ if(e.key==="Enter") ab.onclick(); };
    av.appendChild(ai); av.appendChild(ab); ap.appendChild(av);
    // ----- painel: pedir teste -----
    var pt=E("div","sec teste"); dir.appendChild(pt); pt.appendChild(E("h6",null,"Pedir teste"));
    var I=root.__terramarInst, attrs=I && I.state && I.state.attrs ? Object.keys(I.state.attrs) : [];
    if(!gpAttr && attrs.length) gpAttr=attrs[0];
    var tl=E("div","add"), ts=E("select"); ts.setAttribute("aria-label","Atributo do teste");
    attrs.concat([""]).forEach(function(a){ var o=E("option",null,a||"d20 puro (sem atributo)"); o.value=a; if(a===gpAttr) o.selected=true; ts.appendChild(o); }); ts.onchange=function(){ gpAttr=ts.value; };
    var tc=E("input"); tc.type="number"; tc.min="0"; tc.value=gpCd; tc.style.width="86px"; tc.setAttribute("aria-label","Dificuldade do teste"); tc.title="Dificuldade (CD) — só você vê"; tc.oninput=function(){ gpCd=tc.value; };
    tl.appendChild(ts); tl.appendChild(E("em","cdl","CD")); tl.appendChild(tc); pt.appendChild(tl);
    var tb=E("button","tmo-bt p","Pedir teste aos marcados"); tb.type="button";
    tb.onclick=function(){ var l=precisa(); if(!l.length) return; C.acao("teste", l.map(function(f){ return f.id; }), { attr:gpAttr, cd:parseInt(gpCd,10)||0 }); };
    pt.appendChild(tb);
    var tr=E("div","tres"); pt.appendChild(tr);
    function pintaTeste(){
      tr.textContent=""; var T=C.teste; if(!T){ tr.appendChild(E("div","dica","Os jogadores recebem um cartão com o botão Rolar, que usa o modificador da ficha (vantagem e desvantagem valem). Só você vê a dificuldade.")); return; }
      tr.appendChild(E("b",null,(T.attr?"Teste de "+T.attr:"Teste de d20")+" · CD "+T.cd));
      var feitos=0, passou=0;
      T.alvos.forEach(function(id){
        var f=C.fichas.filter(function(x){ return x.id===id; })[0], r=T.res[id], ln=E("div","tl");
        ln.appendChild(E("span","n",f ? (f.personagem||f.nome) : "jogador"));
        if(r){ feitos++;
          // o dado manda primeiro (regra da ficha): 1–2 falham e 19–20 passam; no meio, vale a dificuldade
          var ver=String(r.ver||""), ok = /^Falha/i.test(ver) ? false : (/^Sucesso/i.test(ver) ? true : r.total>=T.cd); if(ok) passou++;
          ln.appendChild(E("span","v",String(r.total))); ln.appendChild(E("span","s "+(ok?"ok":"no"), ok?"passou":"falhou"));
          if(ver && !/^Neutro/i.test(ver)) ln.appendChild(E("span","s cr",ver+" (dado "+r.nat+")")); }
        else ln.appendChild(E("span","s pd","esperando…"));
        tr.appendChild(ln);
      });
      tr.appendChild(E("div","dica",feitos+" de "+T.alvos.length+" rolaram · "+passou+" passaram"));
      var fe=E("button","tmo-bt s p","Encerrar teste"); fe.type="button"; fe.onclick=function(){ C.acao("fimTeste",[]); }; tr.appendChild(fe);
    }
    function pintaPainel(){
      gB._pinta(); gT._pinta(); gA._pinta(); gA.style.display = gpTipo==="fis" ? "none" : "";
      bcd.disabled = gpTipo==="fis" || gpAp<1;
    }
    sc._pintaSel=function(){
      Object.keys(gpSel).forEach(function(k){ if(!C.fichas.some(function(f){ return f.id===k; })) delete gpSel[k]; });
      var l=marcados(); apn.textContent=l.length ? l.length+" marcado"+(l.length>1?"s":"") : ""; alv.textContent="";
      if(l.length) l.forEach(function(f){ var c=E("span","alc jogador"); c.appendChild(document.createTextNode(f.personagem||f.nome)); var x=E("button",null,"×"); x.type="button"; x.setAttribute("aria-label","Desmarcar "+(f.personagem||f.nome)); x.onclick=function(){ delete gpSel[f.id]; atualizaJog(); }; c.appendChild(x); alv.appendChild(c); });
      else alv.appendChild(E("span","alz","Nenhum jogador marcado — clique nos cartões."));
      bd.textContent="Dano"+(l.length?" · "+l.length:""); bc.textContent="Cura"+(l.length?" · "+l.length:"");
      var on=C.fichas.filter(function(f){ return f.online; }).length; hs.textContent=C.fichas.length+" jogador"+(C.fichas.length===1?"":"es")+" · "+on+" online";
      pintaTeste();
    };
    pintaPainel(); cards.clear(); atualizaJog();
  }
  function cssGrupo(){
    if($("tmo-gp-css")) return;
    var s=E("style"); s.id="tmo-gp-css";
    s.textContent=[
      ".tmo-gp .gph{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 18px;border:1px solid #b98f47;border-radius:2px 20px 2px 20px;background:linear-gradient(110deg,rgba(27,68,104,.85),rgba(13,33,54,.85))}",
      ".tmo-gp .gph h5{margin:0;font:700 18px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#f6e6bd}.tmo-gp .gph span{display:block;margin-top:3px;color:#c9d6e4;font-size:12.5px}",
      ".tmo-gp .gpl{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px;align-content:start}",
      ".tmo-gp .tmo-card{margin:0;cursor:pointer;display:flex;flex-direction:column;gap:8px;padding:14px;background:linear-gradient(180deg,rgba(23,57,90,.6),rgba(6,18,31,.6));border:1px solid #2c4a6b;border-radius:2px 18px 2px 18px;transition:border-color .18s,box-shadow .2s,background .2s}",
      ".tmo-gp .tmo-card:hover{border-color:#4f7aa5}.tmo-gp .tmo-card.sel{border-color:#7fb6e8;box-shadow:0 0 0 1px #7fb6e8,0 0 18px rgba(127,208,255,.18);background:linear-gradient(180deg,rgba(43,82,120,.75),rgba(13,33,54,.7))}",
      ".tmo-gp .tmo-card.off{opacity:.72}.tmo-gp .tmo-card button,.tmo-gp .tmo-card input{cursor:pointer}",
      ".tmo-gp .tmo-av{width:58px;height:58px;font-size:22px}",
      ".tmo-gp .tmo-ext .xp{padding:3px 9px;font:700 11px Saira,sans-serif;color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border-radius:2px 8px 2px 8px}.tmo-gp .tmo-ext .mo{font:700 11.5px Saira,sans-serif}",
      ".tmo-gp .tmo-ext{display:flex;flex-direction:column;gap:7px}.tmo-gp .tmo-ext .lin{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.tmo-gp .tmo-ext em{font-style:normal;font:700 9px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#9db1c7;margin-right:2px}",
      ".tmo-gp .hb{padding:2px 8px;font-size:11px;border-radius:2px 8px 2px 8px;background:#0d2136;border:1px solid #2c4a6b;color:#c9d6e4}.tmo-gp .hb.pr{border-color:#3f8f63;color:#a7f0cb}.tmo-gp .hb.rc{color:#9db1c7}.tmo-gp .hb b{color:#ffe066;font-weight:700}",
      ".tmo-gp .frio{color:#7fd0ff;font-size:12px}",
      ".tmo-gp .sk{width:18px;height:18px;flex:none;accent-color:#d8b46a;margin:0 0 0 auto;align-self:flex-start}",
      ".tmo-gp .teste .tres{display:flex;flex-direction:column;gap:6px}.tmo-gp .teste .tres>b{font:700 12px Cinzel,Georgia,serif;letter-spacing:.08em;color:#f6e6bd}",
      ".tmo-gp .tl{display:flex;align-items:center;gap:8px;padding:6px 9px;background:rgba(6,18,31,.6);border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px}.tmo-gp .tl .n{flex:1}.tmo-gp .tl .v{font:700 16px Cinzel,Georgia,serif;color:#ffe9b0}.tmo-gp .tl .s{font:700 9.5px Cinzel,Georgia,serif;letter-spacing:.12em;text-transform:uppercase;padding:3px 7px;border-radius:2px 6px 2px 6px}",
      ".tmo-gp .tl .s.ok{background:#1d4a38;color:#a7f0cb}.tmo-gp .tl .s.no{background:#5a1f2a;color:#ffb3bf}.tmo-gp .tl .s.pd{color:#9db1c7}.tmo-gp .tl .s.cr{background:#5a4a1a;color:#ffe066}",
      ".tmo-gp .teste select{flex:1;min-width:0}.tmo-gp .cdl{font-style:normal;font:700 10px Cinzel,Georgia,serif;letter-spacing:.14em;color:#9db1c7;align-self:center}"
    ].join("\n");
    document.head.appendChild(s);
  }
  // ---------- Bestiário (Painel do Mestre) ----------
  var bsBusca="", bsTag="", bsEdit=null, bsQtd={};
  function bestaVazia(){ return { nome:"", img:"", tipo:"criatura", cat:1, lado:"inimigo", rol:"sec", pv:null, pa:null, bi:0, ataques:[], habs:[], subs:[], notas:"", tags:[] }; }
  function corpoBestiario(body){
    cssCombate(); cssCombate2(); cssBest();
    var C=cliente, sc=E("div","tmo-rol tmo-bs tmo-cb v2"); sc.id="tmo-bs"; body.appendChild(sc);
    sc.dataset.sig=JSON.stringify(C.bestiario||[])+"|"+(bsEdit?1:0);
    if(bsEdit){ editorBesta(sc); return; }
    var hd=cabecalho("bestiario","Bestiário",(C.bestiario||[]).length+" de 150 criaturas · guardadas na mesa, só você vê");
    var hb=hd._btns, nv=E("button","tmo-bt grd","+ Nova criatura"); nv.type="button"; nv.onclick=function(){ bsEdit=bestaVazia(); pintar(true); }; hb.appendChild(nv);
    var loc=bestiario();
    if(loc.length){ var im=E("button","tmo-bt s p","Importar "+loc.length+" modelo"+(loc.length>1?"s":"")+" deste aparelho"); im.type="button"; im.title="Traz para o bestiário da mesa os modelos que estavam salvos só neste computador"; im.onclick=function(){ loc.forEach(function(m){ if(!(C.bestiario||[]).some(function(b){ return b.nome===m.nome; })) C.bestOp({ k:"add", b:{ nome:m.nome, pv:m.pv, pa:m.pa, bi:m.bi, lado:m.eq } }); }); salvaBest([]); C.aviso("Modelos importados para o bestiário."); }; hb.appendChild(im); }
    sc.appendChild(hd);
    var fl=E("div","bsf"), bu=E("input"); bu.type="search"; bu.placeholder="Buscar por nome, etiqueta ou ataque…"; bu.value=bsBusca; bu.setAttribute("aria-label","Buscar no bestiário"); fl.appendChild(bu);
    var tags={}; (C.bestiario||[]).forEach(function(b){ (b.tags||[]).forEach(function(tg){ tags[tg]=(tags[tg]||0)+1; }); });
    var tw=E("div","chips"); var tt=Object.keys(tags).sort();
    if(tt.length){ tw.appendChild(E("em",null,"Etiquetas")); [""].concat(tt).forEach(function(tg){ var b=E("button","chip"+(bsTag===tg?" on":""),tg||"Todas"); b.type="button"; b.onclick=function(){ bsTag=tg; pinta(); [].forEach.call(tw.querySelectorAll(".chip"),function(x){ x.classList.toggle("on", x===b); }); }; tw.appendChild(b); }); }
    fl.appendChild(tw); sc.appendChild(fl);
    var grade=E("div","bsg"); sc.appendChild(grade);
    bu.oninput=function(){ bsBusca=bu.value; pinta(); };
    function pinta(){
      grade.textContent="";
      var q=bsBusca.trim().toLowerCase(), lista=(C.bestiario||[]).filter(function(b){
        if(bsTag && (b.tags||[]).indexOf(bsTag)<0) return false;
        if(!q) return true;
        return (b.nome+" "+(b.tags||[]).join(" ")+" "+(b.ataques||[]).map(function(a){ return a.nome; }).join(" ")+" "+CATEGORIAS[b.cat]).toLowerCase().indexOf(q)>=0;
      });
      if(!(C.bestiario||[]).length){ grade.appendChild(E("div","vz","O bestiário está vazio. Crie a primeira criatura com “+ Nova criatura”.")); return; }
      if(!lista.length){ grade.appendChild(E("div","vz","Nenhuma criatura com esse filtro.")); return; }
      lista.forEach(function(b){
        var c=E("div","bsc "+b.lado), tp=E("div","bt");
        var av=E("span","av"); if(b.img) av.style.backgroundImage="url("+b.img+")"; else av.textContent=b.nome.charAt(0).toUpperCase(); tp.appendChild(av);
        var nm=E("div","nm"); nm.appendChild(E("b",null,b.nome));
        var tg=E("div","tgs"); tg.appendChild(E("span","tag ct2",CATEGORIAS[b.cat])); tg.appendChild(E("span","tag",b.tipo==="chefe"?"Chefe":b.tipo==="npc"?"NPC":"Criatura")); tg.appendChild(E("span","tag "+(b.lado==="aliado"?"al":"in"),b.lado==="aliado"?"Aliado":"Inimigo")); tg.appendChild(E("span","tag",b.rol==="pub"?"🎲 públicas":"🔒 secretas"));
        (b.tags||[]).forEach(function(x){ tg.appendChild(E("span","tag et","#"+x)); }); nm.appendChild(tg); tp.appendChild(nm); c.appendChild(tp);
        var vs=E("div","vs"); vs.appendChild(E("span",null,"PV "+(b.pv||"—"))); vs.appendChild(E("span",null,"PA "+(b.pa||"—"))); vs.appendChild(E("span",null,"Ini "+(b.bi>=0?"+":"")+b.bi)); c.appendChild(vs);
        if((b.ataques||[]).length){ var at=E("div","ls"); (b.ataques||[]).forEach(function(a){ var s=E("span","la"); if(a.tipo!=="fis") s.style.setProperty("--cor",TD_COR[a.tipo]); s.textContent=(a.tipo!=="fis"?TD_ICO[a.tipo]:"⚔")+" "+a.nome+" · "+a.formula+(a.tipo!=="fis"&&a.ap?" (+"+a.ap+")":""); at.appendChild(s); }); c.appendChild(at); }
        if((b.habs||[]).length){ var hs=E("div","ls"); (b.habs||[]).forEach(function(h){ hs.appendChild(E("span","lh2","✦ "+h.nome+(h.rec?" · "+h.rec:""))); }); c.appendChild(hs); }
        if((b.subs||[]).length){ var ss=E("div","ls"); (b.subs||[]).forEach(function(s){ var x=E("span","lsb",SUB[s].nome); x.style.setProperty("--cor",TD_COR[SUB[s].el]); x.title=subTxt(s,b.cat); ss.appendChild(x); }); c.appendChild(ss); }
        if(b.notas){ var nt=E("div","nts",b.notas.length>140?b.notas.slice(0,140)+"…":b.notas); nt.title=b.notas; c.appendChild(nt); }
        var ac=E("div","bsa"), qt=E("input"); qt.type="number"; qt.min="1"; qt.max="20"; qt.value=String(bsQtd[b.id]||1); qt.setAttribute("aria-label","Quantas cópias de "+b.nome); qt.title="Quantas cópias"; qt.oninput=function(){ bsQtd[b.id]=Math.max(1,Math.min(20,parseInt(qt.value,10)||1)); };
        var pc=E("button","tmo-bt p","Pôr em combate"); pc.type="button"; pc.onclick=function(){ porEmCombate(b, bsQtd[b.id]||1); pc.textContent="✓ Na ordem"; setTimeout(function(){ if(pc.isConnected) pc.textContent="Pôr em combate"; },1500); };
        var ed=E("button","tmo-bt s p","Editar"); ed.type="button"; ed.onclick=function(){ bsEdit=JSON.parse(JSON.stringify(b)); pintar(true); };
        var dp=E("button","tmo-bt s p","Duplicar"); dp.type="button"; dp.onclick=function(){ var x=JSON.parse(JSON.stringify(b)); delete x.id; x.nome=(b.nome+" (cópia)").slice(0,40); C.bestOp({ k:"add", b:x }); };
        var rm=E("button","tmo-bt s p","Apagar"); rm.type="button"; rm.onclick=function(){ if(rm.dataset.c){ C.bestOp({ k:"del", id:b.id }); return; } rm.dataset.c="1"; rm.textContent="Confirmar"; rm.classList.add("cf"); setTimeout(function(){ if(rm.isConnected){ rm.dataset.c=""; rm.textContent="Apagar"; rm.classList.remove("cf"); } },3500); };
        ac.appendChild(qt); ac.appendChild(pc); ac.appendChild(ed); ac.appendChild(dp); ac.appendChild(rm); c.appendChild(ac);
        grade.appendChild(c);
      });
    }
    pinta();
  }
  function porEmCombate(b, qtd){
    var C=cliente, ini=JSON.parse(JSON.stringify(C.ini||{ ativa:false, rodada:1, turno:0, itens:[] })); if(!Array.isArray(ini.itens)) ini.itens=[];
    qtd=Math.max(1,Math.min(20,qtd|0||1));
    var base=b.nome.replace(/\s\d+$/,""), ja=ini.itens.filter(function(x){ return x.nome===base || x.nome.replace(/\s\d+$/,"")===base; }).length, n=0;
    for(var q=0;q<qtd && ini.itens.length<40;q++){
      var nome=(qtd>1||ja>0) ? base+" "+(ja+q+1) : base;
      ini.itens.push({ id:novoId(), nome:nome.slice(0,40), valor:d(20)+(b.bi||0), tipo:"npc", eq:b.lado||"inimigo", bi:b.bi||0, ref:null, pv:b.pv, pvMax:b.pv, pa:b.pa, paMax:b.pa, conds:[], nota:"", mod:b.id, cds:{} }); n++;
    }
    if(!n){ C.aviso("A ordem de combate já tem 40."); return; }
    if(ini.ativa){ var at=ini.itens[ini.turno]&&ini.itens[ini.turno].id; ini.itens.sort(function(a,c){ return c.valor-a.valor; }); var k=ini.itens.findIndex(function(z){ return z.id===at; }); ini.turno=k>=0?k:0; }
    C.setIni(ini); C.aviso(n+"× "+b.nome+" na ordem de combate.");
  }
  function editorBesta(sc){
    var C=cliente, b=bsEdit, novo=!b.id;
    var hd=E("div","gph"), ht=E("div"); ht.appendChild(E("h5",null,novo?"Nova criatura":"Editar: "+b.nome)); ht.appendChild(E("span",null,"Campos vazios ficam de fora. Só você vê o bestiário.")); hd.appendChild(ht);
    var hb=E("div","btns"), sv=E("button","tmo-bt grd",novo?"Criar criatura":"Salvar"), cn=E("button","tmo-bt s","Cancelar"); sv.type="button"; cn.type="button";
    hb.appendChild(cn); hb.appendChild(sv); hd.appendChild(hb); sc.appendChild(hd);
    var gr=E("div","cbg"), e1=E("div","sec"), e2=E("div","cbr"); gr.appendChild(e1); gr.appendChild(e2); sc.appendChild(gr);
    function rot(txt, el, pai){ var w=E("label","fld"); w.appendChild(E("span",null,txt)); w.appendChild(el); (pai||e1).appendChild(w); return el; }
    function inp(tipo, val, ph, max){ var i=E("input"); i.type=tipo; if(val!=null) i.value=val; if(ph) i.placeholder=ph; if(max) i.maxLength=max; return i; }
    function sel(ops, val){ var s=E("select"); ops.forEach(function(o){ var x=E("option",null,o[1]); x.value=o[0]; if(String(o[0])===String(val)) x.selected=true; s.appendChild(x); }); return s; }
    e1.appendChild(E("h6",null,"Identidade"));
    var l1=E("div","duo");
    var fImg=E("div","fimg"), av=E("span","av big"); if(b.img) av.style.backgroundImage="url("+b.img+")"; else av.textContent="?";
    var fi=E("input"); fi.type="file"; fi.accept="image/*"; fi.style.display="none";
    var bi=E("button","tmo-bt s p","Imagem"); bi.type="button"; bi.onclick=function(){ fi.click(); };
    var br=E("button","tmo-bt s p","Tirar"); br.type="button"; br.onclick=function(){ b.img=""; av.style.backgroundImage=""; av.textContent="?"; };
    fi.onchange=function(){ var f=fi.files&&fi.files[0]; if(!f) return; miniatura(f, function(u){ if(!u){ C.aviso("Não consegui ler essa imagem."); return; } b.img=u; av.style.backgroundImage="url("+u+")"; av.textContent=""; }); };
    fImg.appendChild(av); var fb=E("div","btns"); fb.appendChild(bi); fb.appendChild(br); fImg.appendChild(fb); fImg.appendChild(fi); l1.appendChild(fImg);
    var col=E("div","col"); l1.appendChild(col); e1.appendChild(l1);
    var nm=rot("Nome", inp("text", b.nome, "Ex.: Lobo de Valfrost", 40), col);
    var tp=rot("Tipo", sel([["criatura","Criatura"],["npc","NPC"],["chefe","Chefe"]], b.tipo), col);
    var ct=rot("Categoria (escala os sub-efeitos)", sel(CATEGORIAS.map(function(n,i){ return [i,n]; }), b.cat), col);
    var ld=rot("Lado", sel([["inimigo","Inimigo"],["aliado","Aliado"]], b.lado), col);
    var rl=rot("Rolagens no chat", sel([["sec","🔒 Secretas (só você)"],["pub","Públicas (todos veem)"]], b.rol||"sec"), col);
    var l2=E("div","tri"); e1.appendChild(l2);
    var pv=rot("PV", inp("number", b.pv||"", "—"), l2), pa=rot("PA", inp("number", b.pa||"", "—"), l2), ib=rot("Bônus de iniciativa", inp("number", b.bi||0), l2);
    var tg=rot("Etiquetas (separe por vírgula, até 4)", inp("text", (b.tags||[]).join(", "), "Ex.: floresta, matilha", 90));
    e1.appendChild(E("h6",null,"Ataques"));
    var la=E("div","rws"); e1.appendChild(la);
    function linhaAtk(a){
      var r=E("div","rw2"), n=inp("text", a.nome, "Nome (Mordida)", 30), f=inp("text", a.formula, "2d6+3", 20), tpS=sel([["fis","⚔ Físico"]].concat(TD_ORDEM.map(function(k){ return [k, TD_ICO[k]+" "+TD[k].nome]; })), a.tipo), ap=sel([[0,"sem aplic."],[1,"+1 aplic."],[2,"+2"],[3,"+3"],[6,"+6"]], a.ap||0), al=inp("text", a.alc, "alcance", 20), x=E("button","tmo-q","×");
      n.setAttribute("aria-label","Nome do ataque"); f.setAttribute("aria-label","Dano do ataque"); tpS.setAttribute("aria-label","Tipo do ataque"); ap.setAttribute("aria-label","Aplicações do ataque"); al.setAttribute("aria-label","Alcance do ataque");
      x.type="button"; x.title="Tirar ataque"; x.onclick=function(){ r.remove(); };
      [n,f,tpS,ap,al,x].forEach(function(z){ r.appendChild(z); }); r._v=function(){ return { nome:n.value.trim(), formula:f.value.trim(), tipo:tpS.value, ap:+ap.value, alc:al.value.trim() }; };
      la.appendChild(r);
    }
    (b.ataques||[]).forEach(linhaAtk);
    var aa=E("button","chip","+ ataque"); aa.type="button"; aa.onclick=function(){ if(la.children.length>=8){ C.aviso("Até 8 ataques."); return; } linhaAtk({ nome:"", formula:"", tipo:"fis", ap:0, alc:"" }); }; e1.appendChild(aa);
    e1.appendChild(E("h6",null,"Habilidades"));
    var lh=E("div","rws"); e1.appendChild(lh);
    function linhaHab(h){
      var r=E("div","rw2 hb2"), n=inp("text", h.nome, "Nome (Uivo)", 30), rc=inp("text", h.rec, "2 TURNOS, 1 DIA…", 16), ds=inp("text", h.desc, "O que faz", 300), x=E("button","tmo-q","×");
      n.setAttribute("aria-label","Nome da habilidade"); rc.setAttribute("aria-label","Recarga da habilidade"); ds.setAttribute("aria-label","Descrição da habilidade");
      x.type="button"; x.title="Tirar habilidade"; x.onclick=function(){ r.remove(); };
      [n,rc,ds,x].forEach(function(z){ r.appendChild(z); }); r._v=function(){ return { nome:n.value.trim(), rec:rc.value.trim(), desc:ds.value.trim() }; };
      lh.appendChild(r);
    }
    (b.habs||[]).forEach(linhaHab);
    var ah=E("button","chip","+ habilidade"); ah.type="button"; ah.onclick=function(){ if(lh.children.length>=8){ C.aviso("Até 8 habilidades."); return; } linhaHab({ nome:"", rec:"", desc:"" }); }; e1.appendChild(ah);
    // sub-efeitos e notas
    var s2=E("div","sec"); e2.appendChild(s2); s2.appendChild(E("h6",null,"Sub-efeitos (até 6)"));
    s2.appendChild(E("div","dica","Ativam na 3ª aplicação do elemento e duram enquanto a condição estiver ativa. Os valores fixos dobram a cada categoria acima de Aldeões."));
    var marc={}; (b.subs||[]).forEach(function(s){ marc[s]=1; });
    TD_ORDEM.forEach(function(el){
      var g=E("div","sbg"); g.appendChild(E("em",null,TD_ICO[el]+" "+TD[el].nome)); g.style.setProperty("--cor",TD_COR[el]);
      Object.keys(SUB).filter(function(s){ return SUB[s].el===el; }).forEach(function(s){
        var lb=E("label","sbi"), ck=E("input"); ck.type="checkbox"; ck.checked=!!marc[s]; ck.onchange=function(){ if(ck.checked){ if(Object.keys(marc).length>=6){ ck.checked=false; C.aviso("Até 6 sub-efeitos."); return; } marc[s]=1; } else delete marc[s]; };
        lb.appendChild(ck); var tx=E("span"); tx.appendChild(E("b",null,SUB[s].nome)); var dt=E("small",null,subTxt(s,+ct.value)); tx.appendChild(dt); lb.appendChild(tx); lb._dt=dt; lb._s=s; g.appendChild(lb);
      });
      s2.appendChild(g);
    });
    ct.addEventListener("change", function(){ [].forEach.call(s2.querySelectorAll(".sbi"), function(lb){ lb._dt.textContent=subTxt(lb._s,+ct.value); }); });
    var s3=E("div","sec"); e2.appendChild(s3); s3.appendChild(E("h6",null,"Anotações secretas"));
    var nt=E("textarea"); nt.maxLength=1200; nt.value=b.notas||""; nt.placeholder="Fraquezas, táticas, o que dropa…"; nt.setAttribute("aria-label","Anotações secretas"); s3.appendChild(nt);
    cn.onclick=function(){ bsEdit=null; pintar(true); };
    sv.onclick=function(){
      var o={ id:b.id, nome:nm.value.trim(), img:b.img||"", tipo:tp.value, cat:+ct.value, lado:ld.value, rol:rl.value, pv:parseInt(pv.value,10)||null, pa:parseInt(pa.value,10)||null, bi:parseInt(ib.value,10)||0,
        ataques:[].map.call(la.children,function(r){ return r._v(); }).filter(function(a){ return a.nome && a.formula; }),
        habs:[].map.call(lh.children,function(r){ return r._v(); }).filter(function(h){ return h.nome; }),
        subs:Object.keys(marc), notas:nt.value.trim(), tags:tg.value.split(",").map(function(s){ return s.trim(); }).filter(Boolean).slice(0,4) };
      if(!o.nome){ C.aviso("Dê um nome à criatura."); nm.focus(); return; }
      var ruins=[].map.call(la.children,function(r){ return r._v(); }).filter(function(a){ return a.nome && a.formula && !/^(\d{1,2}d\d{1,4}([+-]\d{1,4})?|\d{1,5})$/i.test(a.formula.replace(/\s+/g,"")); });
      if(ruins.length){ C.aviso("Dano inválido em “"+ruins[0].nome+"”: use algo como 2d6+3 ou 12."); return; }
      C.bestOp({ k:novo?"add":"edit", b:o }); bsEdit=null; pintar(true);
    };
    setTimeout(function(){ try{ nm.focus(); }catch(e){} }, 30);
  }
  function miniatura(arq, cb, lado){
    var fr=new FileReader();
    fr.onload=function(){ var im=new Image(); im.onload=function(){ var k=Math.min(1, (lado||220)/Math.max(im.width, im.height)), cv=document.createElement("canvas"); cv.width=Math.max(1,Math.round(im.width*k)); cv.height=Math.max(1,Math.round(im.height*k)); var cx=cv.getContext("2d"); cx.fillStyle="#0d2136"; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(im,0,0,cv.width,cv.height); cb(cv.toDataURL("image/jpeg",0.82)); }; im.onerror=function(){ cb(null); }; im.src=fr.result; };
    fr.onerror=function(){ cb(null); }; fr.readAsDataURL(arq);
  }
  function cssBest(){
    if($("tmo-bs-css")) return; cssGrupo();
    var s=E("style"); s.id="tmo-bs-css";
    s.textContent=[
      ".tmo-bs{display:flex;flex-direction:column;gap:14px;padding-bottom:22px}",
      ".tmo-bs .bsf{display:flex;flex-direction:column;gap:8px}.tmo-bs .bsf input[type=search]{width:100%;box-sizing:border-box;padding:10px 12px;background:#06121f;color:#e9eef5;border:1px solid #2c4a6b;border-radius:2px 10px 2px 10px;font:13px Saira,sans-serif}",
      ".tmo-bs .bsg{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;align-content:start}",
      ".tmo-bs .bsc{display:flex;flex-direction:column;gap:8px;padding:14px;background:linear-gradient(180deg,rgba(23,57,90,.6),rgba(6,18,31,.6));border:1px solid #2c4a6b;border-top:3px solid #c0364b;border-radius:2px 18px 2px 18px}.tmo-bs .bsc.aliado{border-top-color:#6fd6a0}",
      ".tmo-bs .bt{display:flex;gap:10px;align-items:center}.tmo-bs .av{width:56px;height:56px;flex:none;display:grid;place-items:center;border:1px solid #b98f47;border-radius:2px 12px 2px 12px;background:#0d2136 center/cover no-repeat;font:700 20px Cinzel,Georgia,serif;color:#f6e6bd}.tmo-bs .av.big{width:96px;height:96px;font-size:32px}",
      ".tmo-bs .nm{min-width:0}.tmo-bs .nm b{display:block;font:700 15px Cinzel,Georgia,serif;letter-spacing:.06em;color:#f6e6bd}.tmo-bs .tgs{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.tmo-bs .tag.al{background:#1d4a38;color:#a7f0cb}.tmo-bs .tag.in{background:#5a1f2a;color:#ffb3bf}.tmo-bs .tag.et{background:transparent;border:1px solid #2c4a6b}",
      ".tmo-bs .vs{display:flex;gap:12px;font:700 12px Saira,sans-serif;color:#e9eef5}.tmo-bs .ls{display:flex;flex-wrap:wrap;gap:5px}.tmo-bs .la,.tmo-bs .lh2,.tmo-bs .lsb{padding:3px 8px;font-size:11.5px;border-radius:2px 8px 2px 8px;background:rgba(6,18,31,.7);border:1px solid var(--cor,#2c4a6b);color:#e9eef5}.tmo-bs .lh2{--cor:#9b8cff}.tmo-bs .lsb{color:var(--cor)}",
      ".tmo-bs .nts{font-size:12px;color:#9db1c7;line-height:1.45;font-style:italic}.tmo-bs .bsa{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:auto}.tmo-bs .bsa input{width:56px;text-align:center}",
      ".tmo-bs .fld{display:flex;flex-direction:column;gap:4px;margin:0 0 10px}.tmo-bs .fld>span{font:700 9.5px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#9db1c7}",
      ".tmo-bs input,.tmo-bs select,.tmo-bs textarea{background:#06121f;color:#e9eef5;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;padding:7px 9px;font:13px Saira,sans-serif;box-sizing:border-box;min-width:0}.tmo-bs textarea{width:100%;min-height:150px;resize:vertical}",
      ".tmo-bs .duo{display:flex;gap:16px;align-items:flex-start}.tmo-bs .fimg{display:flex;flex-direction:column;align-items:center;gap:8px}.tmo-bs .col{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.tmo-bs .col .fld:first-child{grid-column:1/-1}",
      ".tmo-bs .tri{display:grid;grid-template-columns:repeat(3,1fr);gap:0 12px}",
      ".tmo-bs .rws{display:flex;flex-direction:column;gap:6px;margin-bottom:8px}.tmo-bs .rw2{display:grid;grid-template-columns:1.3fr .9fr 1.1fr .9fr .8fr auto;gap:6px;align-items:center}.tmo-bs .rw2.hb2{grid-template-columns:1.1fr .8fr 2fr auto}",
      ".tmo-bs .sbg{display:flex;flex-direction:column;gap:4px;padding:8px 0;border-top:1px solid rgba(44,74,104,.6)}.tmo-bs .sbg>em{font-style:normal;font:700 10.5px Cinzel,Georgia,serif;letter-spacing:.12em;color:var(--cor)}",
      ".tmo-bs .sbi{display:flex;gap:8px;align-items:flex-start;cursor:pointer;padding:3px 0}.tmo-bs .sbi input{accent-color:#d8b46a;margin-top:2px}.tmo-bs .sbi b{display:block;font-size:12.5px;color:#e9eef5}.tmo-bs .sbi small{display:block;font-size:11px;color:#9db1c7;line-height:1.35}",
      "@media (max-width:1180px){.tmo-bs .rw2{grid-template-columns:1fr 1fr}.tmo-bs .rw2.hb2{grid-template-columns:1fr 1fr}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  // ---------- Recompensas (Painel do Mestre) ----------
  var rcAba="dar", rcSel={}, rcMotivo="", rcXp=10, rcMo={ pristina:0, septins:0, pratania:0 }, rcItem="", rcQtd=1, rcEdit=null, rcLoja=null, rcLojaSuja=false, rcFiltro="", rcBusca="";
  var MOEDAS_RC=[["pristina","Pristina","❋","#c79bf0"],["septins","Septins","❈","#7fc4e8"],["pratania","Pratania","✧","#b9c6cf"]];
  function precoTxt(p){ return MOEDAS_RC.filter(function(m){ return p && p[m[0]]; }).map(function(m){ return p[m[0]]+" "+m[2]; }).join("  ") || "de graça"; }
  function precoEls(pai, p){ var ok=false; MOEDAS_RC.forEach(function(m){ if(p && p[m[0]]){ ok=true; var s=E("span","pc",m[2]+" "+p[m[0]]); s.style.color=m[3]; s.title=m[1]; pai.appendChild(s); } }); if(!ok) pai.appendChild(E("span","pc","de graça")); }
  function sigRc(){ var C=cliente; return JSON.stringify([rcAba, !!rcEdit, C.catalogo, C.recompensas, C.loja, (C.fichas||[]).map(function(f){ return [f.id,f.personagem,f.nome,f.online,f.xp,f.bolsa,f.retrato?1:0]; })]); }
  function corpoRecompensas(body){
    cssCombate(); cssCombate2(); cssBest(); cssRc();
    var C=cliente, sc=E("div","tmo-rol tmo-bs tmo-rc tmo-gp tmo-cb v2"); sc.id="tmo-rc"; body.appendChild(sc); sc.dataset.sig=sigRc();
    if(rcEdit){ editorItem(sc); return; }
    var hd=E("div","gph"), ht=E("div"); ht.appendChild(E("h5",null,"Recompensas")); ht.appendChild(E("span",null,"XP, moedas e itens direto na ficha · 1 ponto = +1 atributo, +5 PV máx ou +5 PA máx")); hd.appendChild(ht);
    var tabs=E("div","chips rct");
    [["dar","Dar"],["catalogo","Catálogo · "+(C.catalogo||[]).length],["loja","Loja"+(C.loja&&C.loja.aberta?" · aberta":"")],["historico","Histórico"]].forEach(function(o){ var b=E("button","chip"+(rcAba===o[0]?" on":""),o[1]); b.type="button"; b.setAttribute("aria-pressed",rcAba===o[0]?"true":"false"); b.onclick=function(){ rcAba=o[0]; pintar(true); }; tabs.appendChild(b); });
    hd.appendChild(tabs); sc.appendChild(hd);
    if(rcAba==="dar") rcDar(sc); else if(rcAba==="catalogo") rcCatalogo(sc); else if(rcAba==="loja") rcLojaV(sc); else rcHist(sc);
  }
  function rcDar(sc){
    var C=cliente, gr=E("div","cbg"), esq=E("div","sec"), dir=E("div","cbr"); gr.appendChild(esq); gr.appendChild(dir); sc.appendChild(gr);
    var fs=C.fichas||[];
    Object.keys(rcSel).forEach(function(id){ if(!fs.some(function(f){ return f.id===id; })) delete rcSel[id]; });
    var h=E("div","rch"); h.appendChild(E("h6",null,"Quem recebe")); var at=E("div","chips");
    [["todos","Todos"],["online","Só online"],["nenhum","Limpar"]].forEach(function(o){ var b=E("button","chip",o[1]); b.type="button"; b.onclick=function(){ rcSel={}; if(o[0]!=="nenhum") fs.forEach(function(f){ if(o[0]==="todos" || f.online) rcSel[f.id]=true; }); pintaSel(); }; at.appendChild(b); });
    h.appendChild(at); esq.appendChild(h);
    if(!fs.length){ esq.appendChild(E("div","vz","Nenhum jogador na mesa ainda.")); }
    var linhas=[];
    fs.forEach(function(f){
      var r=E("label","rcj"+(f.online?"":" off")), ck=E("input"); ck.type="checkbox"; ck.checked=!!rcSel[f.id]; ck.setAttribute("aria-label","Marcar "+(f.personagem||f.nome));
      ck.onchange=function(){ if(ck.checked) rcSel[f.id]=true; else delete rcSel[f.id]; pintaSel(); };
      var av=E("span","av"); if(f.retrato) av.style.backgroundImage="url("+f.retrato+")"; else av.textContent=(f.personagem||f.nome||"?").charAt(0).toUpperCase();
      var nm=E("span","nm"); nm.appendChild(E("b",null,f.personagem||f.nome)); nm.appendChild(E("small",null,(f.online?"online":"offline")+(f.personagem&&f.nome&&f.nome!==f.personagem?" · "+f.nome:"")));
      var ex=E("span","ex"); if(f.xp>0){ var xp=E("span","xp","✦ "+f.xp); xp.title=f.xp+" ponto"+(f.xp>1?"s":"")+" guardado"+(f.xp>1?"s":""); ex.appendChild(xp); }
      var bo=f.bolsa||{}; MOEDAS_RC.forEach(function(m){ var s=E("span","pc",m[2]+" "+(bo[m[0]]||0)); s.style.color=m[3]; s.title=m[1]; ex.appendChild(s); });
      r.appendChild(ck); r.appendChild(av); r.appendChild(nm); r.appendChild(ex); esq.appendChild(r); linhas.push([r,ck,f]);
    });
    var res=E("div","rcres"); esq.appendChild(res);
    function marcados(){ return fs.filter(function(f){ return rcSel[f.id]; }).map(function(f){ return f.id; }); }
    function pintaSel(){ linhas.forEach(function(l){ l[1].checked=!!rcSel[l[2].id]; l[0].classList.toggle("sel", !!rcSel[l[2].id]); }); var n=marcados().length; res.textContent = n ? n+" marcado"+(n>1?"s":"") : "Marque quem recebe (clique na linha)."; res.classList.toggle("alz", !n); }
    pintaSel();
    function precisa(){ var l=marcados(); if(!l.length){ C.aviso("Marque quem recebe."); res.classList.remove("pisca"); void res.offsetWidth; res.classList.add("pisca"); } return l; }
    function feito(b, txt){ b.textContent="✓ "+txt; b.disabled=true; setTimeout(function(){ if(b.isConnected){ b.disabled=false; b.textContent=b.dataset.t; } },1400); }
    // motivo
    var sm=E("div","sec"); dir.appendChild(sm); sm.appendChild(E("h6",null,"Motivo (opcional)"));
    var mi=E("input"); mi.type="text"; mi.maxLength=80; mi.placeholder="Ex.: Derrotaram o Lobo Alfa"; mi.value=rcMotivo; mi.setAttribute("aria-label","Motivo da recompensa"); mi.oninput=function(){ rcMotivo=mi.value; }; sm.appendChild(mi);
    // XP
    var sx=E("div","sec"); dir.appendChild(sx); sx.appendChild(E("h6",null,"✦ Pontos de XP"));
    var lx=E("div","lnx"), xi=E("input"); xi.type="number"; xi.min="1"; xi.max="999"; xi.value=String(rcXp); xi.setAttribute("aria-label","Pontos de XP"); xi.oninput=function(){ rcXp=Math.max(1,Math.min(999,parseInt(xi.value,10)||1)); };
    lx.appendChild(xi); [5,10,20,30].forEach(function(n){ var b=E("button","chip","+"+n); b.type="button"; b.onclick=function(){ rcXp=n; xi.value=String(n); }; lx.appendChild(b); });
    var bx=E("button","tmo-bt grd","Dar XP"); bx.type="button"; bx.dataset.t="Dar XP"; bx.onclick=function(){ var l=precisa(); if(!l.length) return; C.recompensa("xp", l, { n:rcXp, motivo:rcMotivo.trim() }); feito(bx,"Dado"); };
    lx.appendChild(bx); sx.appendChild(lx);
    sx.appendChild(E("div","dica","O jogador distribui na própria ficha (ou guarda para depois). Referência: 10 a 30 pontos por missão ou capítulo."));
    // moedas
    var so=E("div","sec"); dir.appendChild(so); so.appendChild(E("h6",null,"Moedas"));
    var lm=E("div","lnm"); MOEDAS_RC.forEach(function(m){ var w=E("label","mo"); var g=E("span","g",m[2]); g.style.color=m[3]; w.appendChild(g); var i=E("input"); i.type="number"; i.min="0"; i.max="9999"; i.value=rcMo[m[0]]?String(rcMo[m[0]]):""; i.placeholder="0"; i.setAttribute("aria-label",m[1]); i.oninput=function(){ rcMo[m[0]]=Math.max(0,Math.min(9999,parseInt(i.value,10)||0)); }; w.appendChild(i); w.appendChild(E("small",null,m[1])); lm.appendChild(w); });
    var bm=E("button","tmo-bt grd","Dar moedas"); bm.type="button"; bm.dataset.t="Dar moedas"; bm.onclick=function(){ var l=precisa(); if(!l.length) return; if(!rcMo.pristina && !rcMo.septins && !rcMo.pratania){ C.aviso("Quantas moedas?"); return; } C.recompensa("moedas", l, { moedas:{ pristina:rcMo.pristina, septins:rcMo.septins, pratania:rcMo.pratania }, motivo:rcMotivo.trim() }); feito(bm,"Dado"); };
    lm.appendChild(bm); so.appendChild(lm);
    so.appendChild(E("div","dica","Cada jogador recebe o valor inteiro (até 9999 de cada moeda na carteira)."));
    // item
    var si=E("div","sec"); dir.appendChild(si); si.appendChild(E("h6",null,"Item do catálogo"));
    var cat=C.catalogo||[];
    if(!cat.length){ var vz=E("div","dica","O catálogo está vazio. "); var ir=E("button","chip","Criar item"); ir.type="button"; ir.onclick=function(){ rcAba="catalogo"; rcEdit=itemVazio(); pintar(true); }; vz.appendChild(ir); si.appendChild(vz); }
    else {
      if(!cat.some(function(i){ return i.id===rcItem; })) rcItem=cat[0].id;
      var li=E("div","lni"), se=E("select"); se.setAttribute("aria-label","Item do catálogo");
      cat.forEach(function(i){ var o=E("option",null,i.nome+(i.qtd>1?" ×"+i.qtd:"")); o.value=i.id; if(i.id===rcItem) o.selected=true; se.appendChild(o); });
      var qi=E("input"); qi.type="number"; qi.min="1"; qi.max="99"; qi.value=String(rcQtd); qi.title="Quantidade"; qi.setAttribute("aria-label","Quantidade do item"); qi.oninput=function(){ rcQtd=Math.max(1,Math.min(99,parseInt(qi.value,10)||1)); };
      var prev=E("div","ipv");
      function pinta(){ prev.textContent=""; var it=cat.filter(function(i){ return i.id===rcItem; })[0]; if(!it) return; var av=E("span","av"); if(it.img) av.style.backgroundImage="url("+it.img+")"; else av.textContent=it.nome.charAt(0).toUpperCase(); prev.appendChild(av); var tx=E("div"); tx.appendChild(E("b",null,it.nome)); tx.appendChild(E("small",null,"Peso "+it.peso+(it.desc?" · "+it.desc.slice(0,90)+(it.desc.length>90?"…":""):""))); prev.appendChild(tx); }
      se.onchange=function(){ rcItem=se.value; var it=cat.filter(function(i){ return i.id===rcItem; })[0]; if(it){ rcQtd=it.qtd||1; qi.value=String(rcQtd); } pinta(); };
      var bi=E("button","tmo-bt grd","Dar item"); bi.type="button"; bi.dataset.t="Dar item"; bi.onclick=function(){ var l=precisa(); if(!l.length) return; C.recompensa("item", l, { id:rcItem, qtd:rcQtd, motivo:rcMotivo.trim() }); feito(bi,"Dado"); };
      li.appendChild(se); li.appendChild(qi); li.appendChild(bi); si.appendChild(li); si.appendChild(prev); pinta();
    }
  }
  function itemVazio(){ return { nome:"", img:"", desc:"", peso:"P", qtd:1, preco:{ pristina:0, septins:0, pratania:0 }, tags:[] }; }
  function rcCatalogo(sc){
    var C=cliente, cat=C.catalogo||[];
    var bar=E("div","bsf rcbar"), bu=E("input"); bu.type="search"; bu.placeholder="Buscar item…"; bu.value=rcBusca; bu.setAttribute("aria-label","Buscar no catálogo"); bar.appendChild(bu);
    var nv=E("button","tmo-bt grd","+ Novo item"); nv.type="button"; nv.onclick=function(){ rcEdit=itemVazio(); pintar(true); }; bar.appendChild(nv);
    sc.appendChild(bar);
    sc.appendChild(E("div","dica",cat.length+" de 200 itens · só você vê o catálogo. O item vai para a mochila do jogador com nome, descrição, peso, quantidade e imagem."));
    var grade=E("div","bsg"); sc.appendChild(grade);
    bu.oninput=function(){ rcBusca=bu.value; pinta(); };
    function pinta(){
      grade.textContent=""; var q=rcBusca.trim().toLowerCase();
      var l=cat.filter(function(i){ return !q || (i.nome+" "+i.desc+" "+(i.tags||[]).join(" ")).toLowerCase().indexOf(q)>=0; });
      if(!cat.length){ grade.appendChild(E("div","vz","O catálogo está vazio. Crie o primeiro item com “+ Novo item”.")); return; }
      if(!l.length){ grade.appendChild(E("div","vz","Nenhum item com essa busca.")); return; }
      l.forEach(function(i){
        var c=E("div","bsc rci"), tp=E("div","bt"), av=E("span","av"); if(i.img) av.style.backgroundImage="url("+i.img+")"; else av.textContent=i.nome.charAt(0).toUpperCase(); tp.appendChild(av);
        var nm=E("div","nm"); nm.appendChild(E("b",null,i.nome)); var tg=E("div","tgs"); tg.appendChild(E("span","tag","Peso "+i.peso)); if(i.qtd>1) tg.appendChild(E("span","tag","×"+i.qtd)); (i.tags||[]).forEach(function(x){ tg.appendChild(E("span","tag et","#"+x)); }); nm.appendChild(tg); tp.appendChild(nm); c.appendChild(tp);
        var pr=E("div","vs"); precoEls(pr, i.preco); c.appendChild(pr);
        if(i.desc){ var d=E("div","nts",i.desc.length>160?i.desc.slice(0,160)+"…":i.desc); d.title=i.desc; c.appendChild(d); }
        var ac=E("div","bsa");
        var ed=E("button","tmo-bt s p","Editar"); ed.type="button"; ed.onclick=function(){ rcEdit=JSON.parse(JSON.stringify(i)); pintar(true); };
        var dp=E("button","tmo-bt s p","Duplicar"); dp.type="button"; dp.onclick=function(){ var x=JSON.parse(JSON.stringify(i)); delete x.id; x.nome=(i.nome+" (cópia)").slice(0,40); C.catOp({ k:"add", i:x }); };
        var rm=E("button","tmo-bt s p","Apagar"); rm.type="button"; rm.onclick=function(){ if(rm.dataset.c){ C.catOp({ k:"del", id:i.id }); return; } rm.dataset.c="1"; rm.textContent="Confirmar"; rm.classList.add("cf"); setTimeout(function(){ if(rm.isConnected){ rm.dataset.c=""; rm.textContent="Apagar"; rm.classList.remove("cf"); } },3500); };
        ac.appendChild(ed); ac.appendChild(dp); ac.appendChild(rm); c.appendChild(ac); grade.appendChild(c);
      });
    }
    pinta();
  }
  function editorItem(sc){
    var C=cliente, it=rcEdit, novo=!it.id;
    var hd=E("div","gph"), ht=E("div"); ht.appendChild(E("h5",null,novo?"Novo item":"Editar: "+it.nome)); ht.appendChild(E("span",null,"Entra na mochila do jogador como um item da ficha.")); hd.appendChild(ht);
    var hb=E("div","btns"), cn=E("button","tmo-bt s","Cancelar"), sv=E("button","tmo-bt grd",novo?"Criar item":"Salvar"); cn.type="button"; sv.type="button"; hb.appendChild(cn); hb.appendChild(sv); hd.appendChild(hb); sc.appendChild(hd);
    var gr=E("div","cbg"), e1=E("div","sec"), e2=E("div","sec"); gr.appendChild(e1); gr.appendChild(e2); sc.appendChild(gr);
    function rot(txt, el, pai){ var w=E("label","fld"); w.appendChild(E("span",null,txt)); w.appendChild(el); pai.appendChild(w); return el; }
    e1.appendChild(E("h6",null,"Item"));
    var l1=E("div","duo"), fImg=E("div","fimg"), av=E("span","av big"); if(it.img) av.style.backgroundImage="url("+it.img+")"; else av.textContent="?";
    var fi=E("input"); fi.type="file"; fi.accept="image/*"; fi.style.display="none";
    var bi=E("button","tmo-bt s p","Imagem"); bi.type="button"; bi.onclick=function(){ fi.click(); };
    var br=E("button","tmo-bt s p","Tirar"); br.type="button"; br.onclick=function(){ it.img=""; av.style.backgroundImage=""; av.textContent="?"; };
    fi.onchange=function(){ var f=fi.files&&fi.files[0]; if(!f) return; miniatura(f, function(u){ if(!u){ C.aviso("Não consegui ler essa imagem."); return; } it.img=u; av.style.backgroundImage="url("+u+")"; av.textContent=""; }, 160); };
    fImg.appendChild(av); var fb=E("div","btns"); fb.appendChild(bi); fb.appendChild(br); fImg.appendChild(fb); fImg.appendChild(fi); l1.appendChild(fImg);
    var col=E("div","col"); l1.appendChild(col); e1.appendChild(l1);
    var nm=E("input"); nm.type="text"; nm.maxLength=40; nm.value=it.nome; nm.placeholder="Ex.: Poção de cura"; rot("Nome", nm, col);
    var pe=E("select"); ["P","M","G","GG","XGG","—"].forEach(function(p){ var o=E("option",null,p==="—"?"— (sem peso)":p); o.value=p; if(p===it.peso) o.selected=true; pe.appendChild(o); }); rot("Peso (slots da mochila)", pe, col);
    var qt=E("input"); qt.type="number"; qt.min="1"; qt.max="99"; qt.value=String(it.qtd||1); rot("Quantidade padrão", qt, col);
    var ds=E("textarea"); ds.maxLength=600; ds.value=it.desc||""; ds.placeholder="O que faz, dano, PA, bônus… (aparece na descrição do item na ficha)"; rot("Descrição", ds, e1);
    var tg=E("input"); tg.type="text"; tg.maxLength=90; tg.value=(it.tags||[]).join(", "); tg.placeholder="Ex.: poção, consumível"; rot("Etiquetas (separe por vírgula, até 4)", tg, e1);
    e2.appendChild(E("h6",null,"Preço na loja"));
    e2.appendChild(E("div","dica","Preço sugerido quando você põe o item na loja (dá para mudar lá). Deixe tudo em 0 para de graça."));
    var lm=E("div","lnm"), pin={};
    MOEDAS_RC.forEach(function(m){ var w=E("label","mo"); var g=E("span","g",m[2]); g.style.color=m[3]; w.appendChild(g); var i=E("input"); i.type="number"; i.min="0"; i.max="9999"; i.value=it.preco&&it.preco[m[0]]?String(it.preco[m[0]]):""; i.placeholder="0"; i.setAttribute("aria-label","Preço em "+m[1]); w.appendChild(i); w.appendChild(E("small",null,m[1])); lm.appendChild(w); pin[m[0]]=i; });
    e2.appendChild(lm);
    cn.onclick=function(){ rcEdit=null; pintar(true); };
    sv.onclick=function(){
      var o={ id:it.id, nome:nm.value.trim(), img:it.img||"", desc:ds.value.trim(), peso:pe.value, qtd:Math.max(1,Math.min(99,parseInt(qt.value,10)||1)),
        preco:{ pristina:Math.max(0,parseInt(pin.pristina.value,10)||0), septins:Math.max(0,parseInt(pin.septins.value,10)||0), pratania:Math.max(0,parseInt(pin.pratania.value,10)||0) },
        tags:tg.value.split(",").map(function(s){ return s.trim(); }).filter(Boolean).slice(0,4) };
      if(!o.nome){ C.aviso("Dê um nome ao item."); nm.focus(); return; }
      C.catOp({ k:novo?"add":"edit", i:o }); rcEdit=null; pintar(true);
    };
    setTimeout(function(){ try{ nm.focus(); }catch(e){} }, 30);
  }
  function rcLojaV(sc){
    var C=cliente, cat=C.catalogo||[], srv=C.loja||{ aberta:false, nome:"Loja do comerciante", itens:[] };
    if(!rcLoja || !rcLojaSuja) rcLoja={ aberta:!!srv.aberta, nome:srv.nome||"Loja do comerciante", itens:(srv.itens||[]).map(function(i){ return { id:i.id, preco:JSON.parse(JSON.stringify(i.preco||{})), est:i.est==null?null:i.est }; }) };
    var L=rcLoja;
    var top=E("div","sec rclt"); sc.appendChild(top);
    var st=E("div","lst"+(srv.aberta?" on":"")); st.appendChild(E("b",null,srv.aberta?"🛒 Loja aberta":"Loja fechada")); st.appendChild(E("small",null,srv.aberta?"Os jogadores veem a loja e compram com as próprias moedas.":"Escolha os itens e abra para os jogadores.")); top.appendChild(st);
    var nmw=E("label","fld"); nmw.appendChild(E("span",null,"Nome da loja")); var nm=E("input"); nm.type="text"; nm.maxLength=40; nm.value=L.nome; nm.oninput=function(){ L.nome=nm.value; suja(); }; nmw.appendChild(nm); top.appendChild(nmw);
    var bt=E("div","btns"), sv=E("button","tmo-bt s p","Salvar mudanças"), ab=E("button","tmo-bt grd",srv.aberta?"Fechar loja":"Abrir loja");
    sv.type="button"; ab.type="button"; sv.disabled=!rcLojaSuja;
    function suja(){ rcLojaSuja=true; sv.disabled=false; }
    function manda(aberta){ var o={ aberta:aberta, nome:(L.nome||"").trim()||"Loja do comerciante", itens:L.itens }; C.lojaSet(o); rcLojaSuja=false; rcLoja=null; }
    sv.onclick=function(){ manda(!!srv.aberta); sv.disabled=true; };
    ab.onclick=function(){ if(!srv.aberta && !L.itens.length){ C.aviso("Ponha pelo menos um item na loja."); return; } manda(!srv.aberta); };
    bt.appendChild(sv); bt.appendChild(ab); top.appendChild(bt);
    if(!cat.length){ sc.appendChild(E("div","vz","Crie itens no Catálogo para pôr na loja.")); return; }
    sc.appendChild(E("div","dica","Marque o que entra na loja (até 30). Estoque vazio = sem limite. As mudanças valem ao salvar."));
    var tb=E("div","rclj"); sc.appendChild(tb);
    var cab=E("div","lr hd"); ["","Item","Pristina","Septins","Pratania","Estoque"].forEach(function(x){ cab.appendChild(E("span",null,x)); }); tb.appendChild(cab);
    cat.forEach(function(i){
      var na=L.itens.filter(function(x){ return x.id===i.id; })[0];
      var r=E("label","lr"+(na?" on":"")), ck=E("input"); ck.type="checkbox"; ck.checked=!!na; ck.setAttribute("aria-label","Pôr "+i.nome+" na loja");
      var nmc=E("span","nmc"), av=E("span","av"); if(i.img) av.style.backgroundImage="url("+i.img+")"; else av.textContent=i.nome.charAt(0).toUpperCase(); nmc.appendChild(av); nmc.appendChild(E("b",null,i.nome+(i.qtd>1?" ×"+i.qtd:"")));
      r.appendChild(ck); r.appendChild(nmc);
      var ins={};
      MOEDAS_RC.forEach(function(m){ var p=E("input"); p.type="number"; p.min="0"; p.max="9999"; p.placeholder="0"; p.setAttribute("aria-label","Preço de "+i.nome+" em "+m[1]); var v=na?na.preco[m[0]]:(i.preco&&i.preco[m[0]]); p.value=v?String(v):""; p.disabled=!na; p.oninput=function(){ var x=L.itens.filter(function(z){ return z.id===i.id; })[0]; if(x){ x.preco[m[0]]=Math.max(0,parseInt(p.value,10)||0); suja(); } }; r.appendChild(p); ins[m[0]]=p; });
      var es=E("input"); es.type="number"; es.min="0"; es.max="999"; es.placeholder="∞"; es.setAttribute("aria-label","Estoque de "+i.nome); es.value=na&&na.est!=null?String(na.est):""; es.disabled=!na; es.oninput=function(){ var x=L.itens.filter(function(z){ return z.id===i.id; })[0]; if(x){ x.est=es.value===""?null:Math.max(0,parseInt(es.value,10)||0); suja(); } }; r.appendChild(es);
      ck.onchange=function(){
        if(ck.checked){ if(L.itens.length>=30){ ck.checked=false; C.aviso("A loja aceita até 30 itens."); return; } L.itens.push({ id:i.id, preco:{ pristina:(i.preco&&i.preco.pristina)||0, septins:(i.preco&&i.preco.septins)||0, pratania:(i.preco&&i.preco.pratania)||0 }, est:null }); }
        else L.itens=L.itens.filter(function(z){ return z.id!==i.id; });
        var x=L.itens.filter(function(z){ return z.id===i.id; })[0];
        MOEDAS_RC.forEach(function(m){ ins[m[0]].disabled=!x; if(x) ins[m[0]].value=x.preco[m[0]]?String(x.preco[m[0]]):""; }); es.disabled=!x; if(!x) es.value="";
        r.classList.toggle("on", !!x); suja();
      };
      tb.appendChild(r);
    });
  }
  function rcHist(sc){
    var C=cliente, l=(C.recompensas||[]).slice().reverse();
    var fl=E("div","chips"); fl.appendChild(E("em",null,"Mostrar"));
    [["","Tudo"],["xp","XP"],["moedas","Moedas"],["item","Itens"],["compra","Compras"],["distribuiu","Distribuições"]].forEach(function(o){ var b=E("button","chip"+(rcFiltro===o[0]?" on":""),o[1]); b.type="button"; b.onclick=function(){ rcFiltro=o[0]; pintar(true); }; fl.appendChild(b); });
    sc.appendChild(fl);
    if(rcFiltro) l=l.filter(function(r){ return r.k===rcFiltro; });
    var ls=E("div","rch2"); sc.appendChild(ls);
    if(!l.length){ ls.appendChild(E("div","vz","Nada registrado ainda.")); return; }
    var ICO={ xp:"✦", moedas:"❋", item:"🎁", compra:"🛒", distribuiu:"⬆" };
    l.slice(0,200).forEach(function(r){
      var d=E("div","rg k-"+r.k); d.appendChild(E("i",null,ICO[r.k]||"•"));
      var tx=E("div"), tt=E("b"); tt.textContent=r.k==="distribuiu" ? r.quem+" distribuiu: "+r.txt : (r.k==="compra" ? r.quem+" comprou "+r.txt : r.quem+" — "+r.txt); tx.appendChild(tt);
      if(r.motivo) tx.appendChild(E("small",null,r.k==="compra"?r.motivo:"Motivo: "+r.motivo)); d.appendChild(tx);
      var dt=new Date(r.ts||0); d.appendChild(E("time",null,dt.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})+" "+dt.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})));
      ls.appendChild(d);
    });
  }
  function cssRc(){
    if($("tmo-rc-css")) return;
    var s=E("style"); s.id="tmo-rc-css";
    s.textContent=[
      ".tmo-rc .rct .chip{padding:7px 12px;font-size:11px}.tmo-rc .rct .chip.on{color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border-color:#b98f47}",
      ".tmo-rc .chips .chip.on{color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border-color:#b98f47}",
      ".tmo-rc .rch{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}",
      ".tmo-rc .rcj{display:grid;grid-template-columns:auto auto 1fr auto;gap:10px;align-items:center;padding:8px 10px;border:1px solid #2c4a6b;border-radius:2px 12px 2px 12px;background:rgba(6,18,31,.55);cursor:pointer;transition:border-color .15s,background .15s}",
      ".tmo-rc .rcj:hover{border-color:#4a6f94}.tmo-rc .rcj.sel{border-color:#d8b46a;background:rgba(216,180,106,.12)}.tmo-rc .rcj.off{opacity:.65}.tmo-rc .rcj input{accent-color:#d8b46a;width:16px;height:16px}",
      ".tmo-rc .rcj .av{width:38px;height:38px;font-size:15px}.tmo-rc .rcj .nm b{font-size:13.5px}.tmo-rc .rcj .nm small{display:block;font-size:11px;color:#9db1c7}",
      ".tmo-rc .ex{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end}.tmo-rc .xp{padding:2px 8px;font:700 11px Saira,sans-serif;color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border-radius:2px 8px 2px 8px}",
      ".tmo-rc .pc{font:700 12px Saira,sans-serif;white-space:nowrap}",
      ".tmo-rc .rcres{font-size:12px;color:#d8b46a}.tmo-rc .rcres.alz{color:#9db1c7}.tmo-rc .rcres.pisca{animation:tmo-rcP .6s 2}@keyframes tmo-rcP{50%{color:#ff6b7f}}",
      ".tmo-rc .dica{font-size:11.5px;color:#9db1c7;line-height:1.45}.tmo-rc .dica .chip{margin-left:6px}",
      ".tmo-rc .lnx,.tmo-rc .lnm,.tmo-rc .lni{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.tmo-rc .lnx input{width:80px;text-align:center;font-size:15px;font-weight:700}",
      ".tmo-rc .lnx .tmo-bt,.tmo-rc .lnm .tmo-bt,.tmo-rc .lni .tmo-bt{margin-left:auto}",
      ".tmo-rc .mo{display:flex;align-items:center;gap:5px}.tmo-rc .mo .g{font-size:16px}.tmo-rc .mo input{width:76px}.tmo-rc .mo small{font-size:10.5px;color:#9db1c7}",
      ".tmo-rc .lni select{flex:1;min-width:150px}.tmo-rc .lni input{width:60px;text-align:center}",
      ".tmo-rc .ipv{display:flex;gap:10px;align-items:center}.tmo-rc .ipv .av{width:44px;height:44px;font-size:17px}.tmo-rc .ipv b{display:block;font-size:13px;color:#f6e6bd}.tmo-rc .ipv small{display:block;font-size:11.5px;color:#9db1c7}",
      ".tmo-rc .rcbar{flex-direction:row;align-items:center}.tmo-rc .rcbar input[type=search]{flex:1}",
      ".tmo-rc .bsc.rci{border-top-color:#d8b46a}.tmo-rc .bsc.rci .vs{gap:10px}",
      ".tmo-rc .rclt{flex-direction:row;flex-wrap:wrap;align-items:flex-end;gap:14px}.tmo-rc .rclt .fld{margin:0;flex:1;min-width:200px}.tmo-rc .rclt .btns{display:flex;gap:8px}",
      ".tmo-rc .lst{display:flex;flex-direction:column;gap:2px;padding:8px 14px;border-left:3px solid #4a6f94}.tmo-rc .lst.on{border-left-color:#6fd6a0}.tmo-rc .lst b{font:700 14px Cinzel,Georgia,serif;letter-spacing:.08em;color:#f6e6bd}.tmo-rc .lst small{font-size:11.5px;color:#9db1c7}",
      ".tmo-rc .rclj{display:flex;flex-direction:column;gap:4px}.tmo-rc .lr{display:grid;grid-template-columns:28px minmax(160px,1.6fr) repeat(3,minmax(70px,.6fr)) minmax(70px,.6fr);gap:8px;align-items:center;padding:6px 10px;border:1px solid #2c4a6b;border-radius:2px 10px 2px 10px;background:rgba(6,18,31,.5)}",
      ".tmo-rc .lr.hd{background:none;border:none;font:700 9.5px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#9db1c7;padding-bottom:0}.tmo-rc .lr.on{border-color:#d8b46a}.tmo-rc .lr input[type=checkbox]{accent-color:#d8b46a;width:16px;height:16px}.tmo-rc .lr input:disabled{opacity:.35}",
      ".tmo-rc .nmc{display:flex;gap:8px;align-items:center;min-width:0}.tmo-rc .nmc .av{width:30px;height:30px;font-size:13px}.tmo-rc .nmc b{font-size:13px;color:#e9eef5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".tmo-rc .rch2{display:flex;flex-direction:column;gap:6px}.tmo-rc .rg{display:grid;grid-template-columns:32px 1fr auto;gap:10px;align-items:center;padding:9px 12px;border:1px solid #2c4a6b;border-radius:2px 12px 2px 12px;background:rgba(6,18,31,.5)}",
      ".tmo-rc .rg i{font-style:normal;font-size:17px;text-align:center;color:#d8b46a}.tmo-rc .rg b{display:block;font-size:13px;color:#e9eef5;font-weight:600}.tmo-rc .rg small{display:block;font-size:11.5px;color:#9db1c7}.tmo-rc .rg time{font-size:11px;color:#9db1c7;white-space:nowrap}",
      ".tmo-rc .rg.k-compra i{color:#7fc4e8}.tmo-rc .rg.k-distribuiu i{color:#6fd6a0}",
      "@media (max-width:1180px){.tmo-rc .lr{grid-template-columns:28px 1fr repeat(4,64px)}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  // ---------- Diário da sessão (Painel do Mestre) ----------
  var dgSes="atual", dgFiltro="", dgBusca="", dgImp=false, dgMax=300, dgEdit=null, dgNovaNome="", dgNota="", dgNotaImp=false, dgNotaSeg=false, dgResumo={}, dgAntigos=false;
  var DG_TIPOS=[["","Tudo"],["rolagem","Rolagens"],["combate","Combate"],["teste","Testes"],["tempo","Tempo"],["recompensa","Recompensas"],["musica","Músicas"],["mestre","Mestre"],["nota","Notas"]];
  var DG_ICO={ rolagem:"🎲", combate:"⚔", teste:"🎯", tempo:"⏳", recompensa:"🎁", musica:"♪", mestre:"💬", nota:"✎", sessao:"📖" };
  function dgData(ts, hora){ var d=new Date(ts||0); return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit",year:"numeric"})+(hora?" "+d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}):""); }
  function dgHora(ts){ return new Date(ts||0).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}); }
  function dgNomeSes(s){ return s ? "Sessão "+s.num+(s.nome?" — "+s.nome:"") : "Fora de sessão"; }
  function dgEntradas(sid){
    var D=cliente.diario, l=D.entradas;
    if(sid==="todas") return l.slice();
    if(sid==="fora") return l.filter(function(e){ return !e.s; });
    return l.filter(function(e){ return e.s===sid; });
  }
  function dgSesAlvo(){ var D=cliente.diario; if(dgSes==="atual") return D.atual || (D.sessoes.length ? D.sessoes[D.sessoes.length-1].id : "todas"); if(dgSes!=="todas" && dgSes!=="fora" && !D.sessoes.some(function(s){ return s.id===dgSes; })) return "todas"; return dgSes; }
  // "Da última vez…": a última sessão encerrada (ou a última, se nenhuma fechou)
  function dgUltima(){ var S=cliente.diario.sessoes.filter(function(s){ return s.fim; }); return S.length ? S[S.length-1] : null; }
  function dgGeraResumo(s){
    var l=dgEntradas(s.id).filter(function(e){ return !e.seg; }), linhas=[];
    linhas.push("Da última vez… — "+dgNomeSes(s)+" ("+dgData(s.ini)+")");
    var comb=l.filter(function(e){ return e.k==="combate" && /^⚔ Combate começou/.test(e.txt); }).length;
    var cai=l.filter(function(e){ return e.k==="combate" && /^💀 /.test(e.txt); }).map(function(e){ return e.txt.replace(/^💀 /,"").replace(/ caiu$/,""); });
    if(comb || cai.length) linhas.push("⚔ "+(comb ? comb+" combate"+(comb>1?"s":"") : "Combate")+(cai.length ? " — caíram: "+cai.join(", ") : ""));
    var dias=l.filter(function(e){ return e.k==="tempo" && /^Passou o dia/.test(e.txt); }).length, sem=l.filter(function(e){ return e.k==="tempo" && /^Passou a semana/.test(e.txt); }).length;
    if(dias || sem) linhas.push("⏳ Passaram "+[sem?sem+" semana"+(sem>1?"s":""):"", dias?dias+" dia"+(dias>1?"s":""):""].filter(Boolean).join(" e ")+".");
    var rec=l.filter(function(e){ return e.k==="recompensa" && !/distribuiu pontos/.test(e.txt); }).map(function(e){ return "  • "+e.txt; });
    if(rec.length) linhas.push("🎁 Recompensas:\n"+rec.slice(-8).join("\n"));
    var imp=l.filter(function(e){ return e.imp; }).map(function(e){ return "  • "+e.txt; });
    if(imp.length) linhas.push("★ Importante:\n"+imp.slice(-6).join("\n"));
    var notas=l.filter(function(e){ return e.k==="nota"; });
    if(notas.length) linhas.push("📍 Onde paramos: "+notas[notas.length-1].txt);
    if(linhas.length===1) linhas.push("(Escreva aqui o que aconteceu — o registro desta sessão ainda está vazio.)");
    return linhas.join("\n\n");
  }
  function dgDiscord(sid){
    var D=cliente.diario, s=D.sessoes.filter(function(x){ return x.id===sid; })[0];
    var l=dgEntradas(sid).filter(function(e){ return !e.seg; });
    var cab = s ? "**📖 "+dgNomeSes(s)+"** · "+dgData(s.ini) : (sid==="fora" ? "**📖 Diário — fora de sessão**" : "**📖 Diário da mesa**");
    var out=[cab];
    var dia="";
    l.forEach(function(e){ var d=dgData(e.ts); if(!s && d!==dia){ dia=d; out.push("__"+d+"__"); } out.push("`"+dgHora(e.ts)+"` "+(DG_ICO[e.k]||"•")+" "+(e.imp?"**":"")+e.txt.replace(/\*/g,"\\*")+(e.imp?"**":"")); });
    if(l.length===0) out.push("_(nada registrado)_");
    // o Discord aceita 2000 caracteres por mensagem: divide em partes
    var partes=[], cur="";
    out.forEach(function(ln){ if((cur+"\n"+ln).length>1900){ if(cur) partes.push(cur); cur=ln.slice(0,1900); } else cur = cur ? cur+"\n"+ln : ln; });
    if(cur) partes.push(cur);
    return partes;
  }
  function copiar(txt, b){
    function ok(){ if(b){ var o=b.textContent; b.textContent="✓ Copiado"; setTimeout(function(){ if(b.isConnected) b.textContent=o; },1400); } }
    function velho(){ var ta=E("textarea"); ta.value=txt; ta.style.position="fixed"; ta.style.opacity="0"; document.body.appendChild(ta); ta.select(); try{ document.execCommand("copy"); ok(); }catch(e){} ta.remove(); }
    try{ if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, velho); else velho(); }catch(e){ velho(); }
  }
  function sigDg(){ var C=cliente; return [C.diario.rev, dgSes, dgFiltro, dgImp, dgMax, dgEdit, dgAntigos].join("|"); }
  function corpoDiario(body){
    cssCombate(); cssCombate2(); cssBest(); cssRc(); cssDg();
    var C=cliente, D=C.diario, sc=E("div","tmo-rol tmo-bs tmo-rc tmo-dg tmo-gp tmo-cb v2"); sc.id="tmo-dg"; body.appendChild(sc); sc.dataset.sig=sigDg();
    var atual=D.sessoes.filter(function(s){ return s.id===D.atual; })[0];
    // cabeçalho: sessão aberta ou abrir uma nova
    var hd=E("div","gph"), ht=E("div"); ht.appendChild(E("h5",null,"Diário da sessão"));
    ht.appendChild(E("span",null, atual ? dgNomeSes(atual)+" · aberta às "+dgHora(atual.ini)+" de "+dgData(atual.ini) : "Nenhuma sessão aberta · o registro continua em “Fora de sessão”"));
    hd.appendChild(ht);
    var hb=E("div","btns dgab");
    if(atual){
      var fs=E("button","tmo-bt s","Encerrar sessão"); fs.type="button"; fs.onclick=function(){ if(fs.dataset.c){ C.diarioOp({ k:"fechar" }); return; } fs.dataset.c="1"; fs.textContent="Confirmar"; fs.classList.add("cf"); setTimeout(function(){ if(fs.isConnected){ fs.dataset.c=""; fs.textContent="Encerrar sessão"; fs.classList.remove("cf"); } },3500); };
      hb.appendChild(fs);
    } else {
      var ni=E("input"); ni.type="text"; ni.maxLength=60; ni.placeholder="Nome (opcional): A torre de Valfrost"; ni.value=dgNovaNome; ni.setAttribute("aria-label","Nome da sessão"); ni.oninput=function(){ dgNovaNome=ni.value; };
      var ab=E("button","tmo-bt grd","Abrir Sessão "+((D.sessoes.reduce(function(a,s){ return Math.max(a,s.num); },0))+1)); ab.type="button"; ab.onclick=function(){ C.diarioOp({ k:"abrir", nome:dgNovaNome.trim() }); dgNovaNome=""; dgSes="atual"; };
      ni.onkeydown=function(e){ if(e.key==="Enter") ab.click(); };
      hb.appendChild(ni); hb.appendChild(ab);
    }
    hd.appendChild(hb); sc.appendChild(hd);
    var gr=E("div","cbg"), esq=E("div","dgl"), dir=E("div","cbr"); gr.appendChild(esq); gr.appendChild(dir); sc.appendChild(gr);
    // filtros
    var alvo=dgSesAlvo();
    var bar=E("div","dgbar"), se=E("select"); se.setAttribute("aria-label","Qual sessão");
    [["atual", atual ? "Sessão atual ("+atual.num+")" : "Última sessão"]].concat(D.sessoes.slice().reverse().map(function(s){ return [s.id, dgNomeSes(s)+" · "+dgData(s.ini)]; })).concat([["fora","Fora de sessão"],["todas","Todo o diário"]]).forEach(function(o){ var x=E("option",null,o[1]); x.value=o[0]; if(o[0]===dgSes) x.selected=true; se.appendChild(x); });
    se.onchange=function(){ dgSes=se.value; dgMax=300; pintar(true); };
    var bu=E("input"); bu.type="search"; bu.placeholder="Buscar no diário…"; bu.value=dgBusca; bu.setAttribute("aria-label","Buscar no diário");
    var ex=E("button","tmo-bt s p","Exportar para o Discord"); ex.type="button"; ex.onclick=function(){ exportarDg(alvo); };
    bar.appendChild(se); bar.appendChild(bu); bar.appendChild(ex); esq.appendChild(bar);
    var ch=E("div","chips dgf");
    DG_TIPOS.forEach(function(o){ var b=E("button","chip"+(dgFiltro===o[0]?" on":""),o[1]); b.type="button"; b.onclick=function(){ dgFiltro=o[0]; pintaLista(); [].forEach.call(ch.querySelectorAll(".chip.tp"),function(x){ x.classList.toggle("on", x===b); }); }; b.classList.add("tp"); ch.appendChild(b); });
    var bi=E("button","chip"+(dgImp?" on":""),"★ Só importantes"); bi.type="button"; bi.onclick=function(){ dgImp=!dgImp; bi.classList.toggle("on",dgImp); pintaLista(); }; ch.appendChild(bi);
    esq.appendChild(ch);
    var lista=E("div","dgls"); lista.setAttribute("aria-live","polite"); esq.appendChild(lista);
    bu.oninput=function(){ dgBusca=bu.value; pintaLista(); };
    function pintaLista(){
      lista.textContent="";
      var q=dgBusca.trim().toLowerCase(), l=dgEntradas(alvo).filter(function(e){ return (!dgFiltro || e.k===dgFiltro || (dgFiltro==="nota" && e.k==="sessao")) && (!dgImp || e.imp) && (!q || e.txt.toLowerCase().indexOf(q)>=0); }).reverse();
      if(!l.length){ lista.appendChild(E("div","vz", D.entradas.length ? "Nada com esse filtro." : "O diário começa vazio. Rolagens, combates, turnos, recompensas e músicas entram aqui sozinhos; suas notas também.")); return; }
      var dia="";
      l.slice(0,dgMax).forEach(function(e){
        var d=dgData(e.ts); if(d!==dia){ dia=d; lista.appendChild(E("div","dgd",d)); }
        var r=E("div","dge k-"+e.k+(e.imp?" imp":"")+(e.seg?" seg":"")); r.dataset.id=e.id;
        r.appendChild(E("time",null,dgHora(e.ts))); r.appendChild(E("i",null,DG_ICO[e.k]||"•"));
        var tx=E("div","tx");
        if(dgEdit===e.id){
          var ta=E("textarea"); ta.value=e.txt; ta.maxLength=1500; ta.setAttribute("aria-label","Editar nota"); tx.appendChild(ta);
          var eb=E("div","btns"), es=E("button","tmo-bt grd","Salvar"), ec=E("button","tmo-bt s p","Cancelar"); es.type="button"; ec.type="button";
          es.onclick=function(){ C.diarioOp({ k:"editar", id:e.id, txt:ta.value }); dgEdit=null; pintar(true); }; ec.onclick=function(){ dgEdit=null; pintar(true); };
          eb.appendChild(ec); eb.appendChild(es); tx.appendChild(eb); setTimeout(function(){ try{ ta.focus(); }catch(x){} },20);
        } else {
          var p=E("p"); p.textContent=e.txt; tx.appendChild(p);
          var tg=E("div","tgs"); if(e.seg) tg.appendChild(E("span","tag sg","🔒 segredo")); if(e.imp) tg.appendChild(E("span","tag im","★ importante")); if(e.quem && e.k==="rolagem") tg.appendChild(E("span","tag",e.quem)); if(tg.children.length) tx.appendChild(tg);
        }
        r.appendChild(tx);
        var ac=E("div","dga");
        var bI=E("button","mi"+(e.imp?" on":""),"★"); bI.type="button"; bI.title=e.imp?"Tirar de importante":"Marcar como importante"; bI.setAttribute("aria-label",bI.title); bI.onclick=function(){ C.diarioOp({ k:"editar", id:e.id, imp:!e.imp }); };
        var bS=E("button","mi"+(e.seg?" on":""),"🔒"); bS.type="button"; bS.title=e.seg?"Deixar de ser segredo":"Marcar como segredo (fica fora do resumo e da exportação)"; bS.setAttribute("aria-label",bS.title); bS.onclick=function(){ C.diarioOp({ k:"editar", id:e.id, seg:!e.seg }); };
        ac.appendChild(bI); ac.appendChild(bS);
        if(e.k==="nota"){ var bE=E("button","mi","✎"); bE.type="button"; bE.title="Editar nota"; bE.setAttribute("aria-label","Editar nota"); bE.onclick=function(){ dgEdit=e.id; pintar(true); }; ac.appendChild(bE); }
        var bX=E("button","mi x","×"); bX.type="button"; bX.title="Apagar do diário"; bX.setAttribute("aria-label","Apagar do diário"); bX.onclick=function(){ if(bX.dataset.c){ C.diarioOp({ k:"apagar", id:e.id }); return; } bX.dataset.c="1"; bX.textContent="Apagar?"; bX.classList.add("cf"); setTimeout(function(){ if(bX.isConnected){ bX.dataset.c=""; bX.textContent="×"; bX.classList.remove("cf"); } },3000); };
        ac.appendChild(bX); r.appendChild(ac);
        lista.appendChild(r);
      });
      if(l.length>dgMax){ var mm=E("button","tmo-bt s p mais","Mostrar mais ("+(l.length-dgMax)+")"); mm.type="button"; mm.onclick=function(){ dgMax+=300; pintaLista(); }; lista.appendChild(mm); }
    }
    pintaLista(); sc._lista=pintaLista;
    // nota do mestre
    var sn=E("div","sec"); dir.appendChild(sn); sn.appendChild(E("h6",null,"✎ Nota do mestre"));
    var nt=E("textarea"); nt.maxLength=1500; nt.placeholder="O que aconteceu, ganchos, onde o grupo parou…"; nt.value=dgNota; nt.setAttribute("aria-label","Nota do mestre"); nt.oninput=function(){ dgNota=nt.value; }; sn.appendChild(nt);
    var no=E("div","dgop");
    function ck(rot, val, set){ var w=E("label","dgck"), c=E("input"); c.type="checkbox"; c.checked=val; c.onchange=function(){ set(c.checked); }; w.appendChild(c); w.appendChild(document.createTextNode(rot)); return w; }
    no.appendChild(ck("★ Importante", dgNotaImp, function(v){ dgNotaImp=v; })); no.appendChild(ck("🔒 Segredo", dgNotaSeg, function(v){ dgNotaSeg=v; }));
    var na=E("button","tmo-bt grd","Anotar"); na.type="button"; na.onclick=function(){ var t=nt.value.trim(); if(!t){ nt.focus(); return; } C.diarioOp({ k:"nota", txt:t, imp:dgNotaImp, seg:dgNotaSeg }); dgNota=""; nt.value=""; dgNotaImp=false; dgNotaSeg=false; [].forEach.call(no.querySelectorAll("input"),function(x){ x.checked=false; }); };
    nt.onkeydown=function(e){ if(e.key==="Enter" && (e.ctrlKey||e.metaKey)){ e.preventDefault(); na.click(); } };
    no.appendChild(na); sn.appendChild(no);
    sn.appendChild(E("div","dica","Segredo nunca aparece no resumo nem na exportação. Ctrl+Enter anota."));
    // da última vez
    var ult=dgUltima(), sr=E("div","sec dgres"); dir.appendChild(sr);
    sr.appendChild(E("h6",null,"Da última vez…"));
    if(!ult){ sr.appendChild(E("div","dica","Quando uma sessão for encerrada, o resumo dela aparece aqui para você editar e mostrar a todos na próxima.")); }
    else {
      sr.appendChild(E("div","dgrt",dgNomeSes(ult)+" · "+dgData(ult.ini)));
      var rt=E("textarea"); rt.maxLength=3000; rt.setAttribute("aria-label","Resumo da última sessão");
      rt.value = dgResumo[ult.id]!=null ? dgResumo[ult.id] : (ult.resumo || dgGeraResumo(ult));
      rt.oninput=function(){ dgResumo[ult.id]=rt.value; };
      sr.appendChild(rt);
      var rb=E("div","btns"), rg=E("button","tmo-bt s p","Gerar de novo"), rs=E("button","tmo-bt s p","Salvar"), rm=E("button","tmo-bt grd","Mostrar a todos");
      [rg,rs,rm].forEach(function(b){ b.type="button"; });
      rg.onclick=function(){ rt.value=dgGeraResumo(ult); dgResumo[ult.id]=rt.value; };
      rs.onclick=function(){ C.diarioOp({ k:"sessao", id:ult.id, resumo:rt.value }); delete dgResumo[ult.id]; rs.textContent="✓ Salvo"; setTimeout(function(){ if(rs.isConnected) rs.textContent="Salvar"; },1400); };
      rm.onclick=function(){ var t=rt.value.trim(); if(!t) return; C.diarioOp({ k:"sessao", id:ult.id, resumo:rt.value }); C.diarioOp({ k:"resumoTodos", titulo:"Da última vez…", txt:t }); rm.textContent="✓ Mostrado"; setTimeout(function(){ if(rm.isConnected) rm.textContent="Mostrar a todos"; },1600); };
      rb.appendChild(rg); rb.appendChild(rs); rb.appendChild(rm); sr.appendChild(rb);
    }
    // sessões anteriores
    if(D.sessoes.length){
      var ss=E("div","sec"); dir.appendChild(ss); ss.appendChild(E("h6",null,"Sessões"));
      D.sessoes.slice().reverse().slice(0, dgAntigos?300:6).forEach(function(s){
        var r=E("button","dgs"+(s.id===D.atual?" on":"")+(s.id===alvo?" vendo":"")); r.type="button";
        r.appendChild(E("b",null,dgNomeSes(s))); r.appendChild(E("small",null,dgData(s.ini)+(s.fim?" · "+dgEntradas(s.id).length+" registros":" · aberta")));
        r.onclick=function(){ dgSes=s.id; dgMax=300; pintar(true); };
        ss.appendChild(r);
      });
      if(D.sessoes.length>6 && !dgAntigos){ var ma=E("button","chip","Ver todas ("+D.sessoes.length+")"); ma.type="button"; ma.onclick=function(){ dgAntigos=true; pintar(true); }; ss.appendChild(ma); }
    }
  }
  function exportarDg(sid){
    var partes=dgDiscord(sid), velho=$("tmo-dgx"); if(velho) velho.remove();
    var m=E("div"); m.id="tmo-dgx"; m.setAttribute("role","dialog"); m.setAttribute("aria-label","Exportar para o Discord");
    var cx=E("div","cx"); m.appendChild(cx);
    var fx=E("button","fx","×"); fx.type="button"; fx.setAttribute("aria-label","Fechar"); fx.onclick=function(){ m.remove(); }; cx.appendChild(fx);
    cx.appendChild(E("h4",null,"Exportar para o Discord"));
    cx.appendChild(E("p",null, partes.length>1 ? "O Discord aceita 2000 caracteres por mensagem: o texto foi dividido em "+partes.length+" partes. Copie e cole uma de cada vez." : "Copie e cole no canal da mesa. Segredos ficam de fora."));
    partes.forEach(function(p,i){
      var w=E("div","pt"), ta=E("textarea"); ta.readOnly=true; ta.value=p; ta.setAttribute("aria-label","Parte "+(i+1)); w.appendChild(ta);
      var b=E("button","tmo-bt grd",partes.length>1?"Copiar parte "+(i+1):"Copiar"); b.type="button"; b.onclick=function(){ copiar(p, b); };
      var rd=E("div","rd"); rd.appendChild(E("small",null,p.length+" caracteres")); rd.appendChild(b); w.appendChild(rd); cx.appendChild(w);
    });
    m.addEventListener("mousedown", function(e){ if(e.target===m) m.remove(); });
    var tec=function(e){ if(!m.isConnected){ document.removeEventListener("keydown",tec,true); return; } if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); m.remove(); document.removeEventListener("keydown",tec,true); } else if(!m.contains(document.activeElement)) e.stopPropagation(); };
    document.addEventListener("keydown",tec,true);
    m.addEventListener("keydown", function(e){ e.stopPropagation(); });
    document.body.appendChild(m); setTimeout(function(){ var b=m.querySelector(".tmo-bt"); if(b) b.focus(); },30);
  }
  function cssDg(){
    if($("tmo-dg-css")) return;
    var s=E("style"); s.id="tmo-dg-css";
    s.textContent=[
      ".tmo-dg .dgab{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.tmo-dg .dgab input{min-width:260px}",
      ".tmo-dg .dgl{display:flex;flex-direction:column;gap:10px;min-width:0}",
      ".tmo-dg .dgbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.tmo-dg .dgbar select{max-width:320px}.tmo-dg .dgbar input[type=search]{flex:1;min-width:160px;padding:8px 10px}",
      ".tmo-dg .dgf .chip.on{color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border-color:#b98f47}",
      ".tmo-dg .dgls{display:flex;flex-direction:column;gap:4px}",
      ".tmo-dg .dgd{margin:10px 0 2px;font:700 10px Cinzel,Georgia,serif;letter-spacing:.2em;text-transform:uppercase;color:#d8b46a}",
      ".tmo-dg .dge{display:grid;grid-template-columns:44px 24px 1fr auto;gap:8px;align-items:start;padding:8px 10px;border:1px solid rgba(44,74,104,.8);border-left:3px solid #2c4a6b;border-radius:2px 10px 2px 10px;background:rgba(6,18,31,.55)}",
      ".tmo-dg .dge time{font:600 11px Saira,sans-serif;color:#9db1c7;padding-top:2px}.tmo-dg .dge>i{font-style:normal;font-size:14px;text-align:center}",
      ".tmo-dg .dge p{margin:0;font-size:13px;line-height:1.5;color:#e9eef5;white-space:pre-wrap;word-break:break-word}",
      ".tmo-dg .dge.k-combate{border-left-color:#c0364b}.tmo-dg .dge.k-rolagem{border-left-color:#7fc4e8}.tmo-dg .dge.k-tempo{border-left-color:#9b8cff}.tmo-dg .dge.k-recompensa{border-left-color:#d8b46a}.tmo-dg .dge.k-musica{border-left-color:#6fd6a0}.tmo-dg .dge.k-mestre{border-left-color:#f6e6bd}.tmo-dg .dge.k-teste{border-left-color:#ffb86b}.tmo-dg .dge.k-nota{border-left-color:#f6e6bd;background:rgba(246,230,189,.06)}",
      ".tmo-dg .dge.k-sessao{border-color:#b98f47;background:linear-gradient(110deg,rgba(27,68,104,.7),rgba(13,33,54,.7))}.tmo-dg .dge.k-sessao p{font:700 13px Cinzel,Georgia,serif;letter-spacing:.06em;color:#f6e6bd}",
      ".tmo-dg .dge.imp{box-shadow:inset 0 0 0 1px rgba(216,180,106,.55)}.tmo-dg .dge.seg{background:repeating-linear-gradient(135deg,rgba(6,18,31,.6) 0 10px,rgba(40,20,40,.45) 10px 20px)}",
      ".tmo-dg .dge .tgs{margin-top:4px}.tmo-dg .tag.sg{background:#3a1f3a;color:#e6b3ff}.tmo-dg .tag.im{background:#4a3a14;color:#ffe9b0}",
      ".tmo-dg .dga{display:flex;gap:3px;opacity:.35;transition:opacity .15s}.tmo-dg .dge:hover .dga,.tmo-dg .dga:focus-within{opacity:1}",
      ".tmo-dg .mi{all:unset;box-sizing:border-box;cursor:pointer;min-width:26px;height:26px;padding:0 6px;display:grid;place-items:center;font-size:12px;color:#c9d6e4;border:1px solid transparent;border-radius:2px 8px 2px 8px}.tmo-dg .mi:hover{border-color:#2c4a6b;background:#0d2136}.tmo-dg .mi.on{color:#ffe9b0}.tmo-dg .mi.x:hover,.tmo-dg .mi.cf{color:#ff9aa8;border-color:#7a2a38}.tmo-dg .mi:focus-visible{outline:2px solid #f6c453}",
      ".tmo-dg .dge textarea{width:100%;min-height:70px}.tmo-dg .dge .btns{display:flex;gap:6px;justify-content:flex-end;margin-top:6px}",
      ".tmo-dg .mais{align-self:center;margin-top:6px}",
      ".tmo-dg .sec textarea{width:100%;min-height:90px}.tmo-dg .dgres textarea{min-height:220px;font-size:12.5px;line-height:1.5}",
      ".tmo-dg .dgop{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.tmo-dg .dgop .tmo-bt{margin-left:auto}.tmo-dg .dgck{display:flex;gap:6px;align-items:center;font-size:12.5px;color:#c9d6e4;cursor:pointer}.tmo-dg .dgck input{accent-color:#d8b46a}",
      ".tmo-dg .dgres .btns{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.tmo-dg .dgrt{font:700 12px Cinzel,Georgia,serif;letter-spacing:.06em;color:#f6e6bd}",
      ".tmo-dg .dgs{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:2px;padding:8px 12px;border:1px solid #2c4a6b;border-radius:2px 10px 2px 10px;background:rgba(6,18,31,.5)}.tmo-dg .dgs:hover{border-color:#4a6f94}.tmo-dg .dgs.vendo{border-color:#d8b46a}.tmo-dg .dgs.on b::after{content:' · aberta';color:#6fd6a0;font-family:Saira,sans-serif;font-size:11px;letter-spacing:0;text-transform:none}",
      ".tmo-dg .dgs b{font:700 12px Cinzel,Georgia,serif;letter-spacing:.05em;color:#e9eef5}.tmo-dg .dgs small{font-size:11px;color:#9db1c7}.tmo-dg .dgs:focus-visible{outline:2px solid #f6c453}",
      "#tmo-dgx{position:fixed;inset:0;z-index:99997;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(2,8,16,.62)}",
      "#tmo-dgx .cx{position:relative;width:min(720px,100%);max-height:calc(100vh - 40px);overflow:auto;box-sizing:border-box;padding:24px;color:#e9eef5;background:linear-gradient(180deg,rgba(27,68,104,.99),rgba(8,22,38,.99));border:1px solid #b98f47;border-radius:2px 24px 2px 24px;box-shadow:0 24px 70px #000d;font:13px Saira,system-ui,sans-serif}",
      "#tmo-dgx h4{margin:0 0 6px;font:700 20px Cinzel,Georgia,serif;letter-spacing:.08em;color:#f6e6bd}#tmo-dgx p{margin:0 0 14px;color:#c9d6e4}",
      "#tmo-dgx .fx{all:unset;position:absolute;top:12px;right:16px;cursor:pointer;font-size:20px;color:#9db1c7;padding:4px 8px}#tmo-dgx .fx:hover{color:#fff}",
      "#tmo-dgx .pt{margin:0 0 12px}#tmo-dgx textarea{width:100%;min-height:180px;box-sizing:border-box;padding:10px;background:#06121f;color:#e9eef5;border:1px solid #2c4a6b;border-radius:2px 10px 2px 10px;font:12px ui-monospace,Consolas,monospace;resize:vertical}",
      "#tmo-dgx .rd{display:flex;justify-content:space-between;align-items:center;margin-top:6px}#tmo-dgx small{color:#9db1c7}"
    ].join("\n");
    document.head.appendChild(s);
  }
  function corpoJogadores(body){
    var sc=E("div","tmo-rol"); sc.id="tmo-lista"; body.appendChild(sc); cards.clear(); atualizaJog();
  }
  function atualizaJog(){
    var sc=$("tmo-lista"), C=cliente; if(!sc || aba!=="jogadores") return;
    var vivos={};
    if(!C.fichas.length){ if(!sc.querySelector(".tmo-vazio")){ sc.textContent=""; cards.clear(); sc.appendChild(E("div","tmo-sis tmo-vazio","Ninguém entrou ainda. Passe o endereço e o código (aba Conexão).")); } return; }
    var v0=sc.querySelector(".tmo-vazio"); if(v0) sc.removeChild(v0);
    var gp0=$("tmo-gp"); if(gp0 && gp0._pintaSel) setTimeout(function(){ if(gp0.isConnected) gp0._pintaSel(); },0);
    C.fichas.forEach(function(f, i){
      vivos[f.id]=1;
      var c=cards.get(f.id);
      if(!c){ c=montaCard(f); cards.set(f.id,c.el); sc.appendChild(c.el); c=cards.get(f.id); }
      preencheCard(c, f);
    });
    cards.forEach(function(el,id){ if(!vivos[id]){ if(el.parentNode) el.parentNode.removeChild(el); cards.delete(id); } });
    var gp=$("tmo-gp"); if(gp && gp._pintaSel) gp._pintaSel();
  }
  function montaCard(f){
    var el=E("div","tmo-card"), C=cliente;
    var ct=E("div","tmo-ct"), av=E("div","tmo-av"), ci=E("div","tmo-ci"), nm=E("b"), l1=E("span"), l2=E("span");
    ci.appendChild(nm); ci.appendChild(l1); ci.appendChild(l2); ct.appendChild(av); ct.appendChild(ci); el.appendChild(ct);
    var barras={};
    ["pv","pa"].forEach(function(k){
      var vt=E("div","tmo-vt"), lab=E("em",null,k.toUpperCase()), bar=E("div","tmo-bar "+k), fill=E("i"), txt=E("span");
      bar.appendChild(fill); vt.appendChild(lab); vt.appendChild(bar); vt.appendChild(txt);
      [["−",-1],["+",1]].forEach(function(q){
        var b=E("button","tmo-q",q[0]); b.title=(k==="pv" ? (q[1]<0?"Dano":"Cura") : (q[1]<0?"Gastar":"Recuperar"))+" · Shift = 5";
        b.onclick=function(e){ C.ajustar(f.id,k,q[1]*(e.shiftKey?5:1)); };
        vt.appendChild(b);
      });
      el.appendChild(vt); barras[k]={fill:fill,txt:txt,bar:bar};
    });
    var ac=E("div","tmo-ac"), ab=E("button","tmo-bt p","Abrir ficha"), rm=E("button","tmo-bt s p","Remover");
    ab.onclick=function(){ C.abrir(f.id); };
    rm.onclick=function(){
      if(confirma===f.id){ confirma=null; C.remover(f.id); }
      else { confirma=f.id; rm.textContent="Confirmar"; rm.className="tmo-bt d p"; setTimeout(function(){ if(confirma===f.id){ confirma=null; rm.textContent="Remover"; rm.className="tmo-bt s p"; } },4000); }
    };
    var vb=E("button","tmo-bt s p","Versões"), tb=E("button","tmo-bt s p","Travar");
    var ver=E("div","tmo-ver"); ver.style.display="none"; ver.dataset.aberto="";
    vb.onclick=function(){ var a=!ver.dataset.aberto; ver.dataset.aberto=a?"1":""; ver.style.display=a?"block":"none"; if(a){ C.pedirVersoes(f.id); ver.textContent="Carregando…"; } };
    tb.onclick=function(){ var fi=C.fichas.filter(function(x){ return x.id===f.id; })[0]; C.travar(f.id, !(fi && fi.travada)); if(fi) fi.travada=!fi.travada; atualizaJog(); };
    var ext=E("div","tmo-ext"); el.insertBefore(ext, el.querySelector(".tmo-vt"));
    el.appendChild(ext);
    ac.appendChild(ab); ac.appendChild(vb); ac.appendChild(tb); ac.appendChild(rm); el.appendChild(ac); el.appendChild(ver);
    // no Painel do Mestre, clicar no cartão marca o jogador para as ações em grupo
    var sk=E("input","sk"); sk.type="checkbox"; sk.setAttribute("aria-label","Marcar "+(f.personagem||f.nome)); sk.onchange=function(){ if(sk.checked) gpSel[f.id]=true; else delete gpSel[f.id]; atualizaJog(); }; ct.appendChild(sk);
    el.addEventListener("click", function(e){ if(!grande || e.target.closest("button,input,select,textarea,a,.tmo-ver")) return; if(gpSel[f.id]) delete gpSel[f.id]; else gpSel[f.id]=true; atualizaJog(); });
    el._r={ av:av, nm:nm, l1:l1, l2:l2, barras:barras, ab:ab, tb:tb, ver:ver, ext:ext, sk:sk };
    return { el:el };
  }
  function preencheCard(c, f){
    var el = c.el || c, R=el._r, C=cliente;
    el.className="tmo-card"+(f.online?"":" off")+(C.alvo===f.id?" vendo":"")+(grande && gpSel[f.id]?" sel":"");
    if(R.sk){ R.sk.style.display = grande ? "" : "none"; R.sk.checked = !!gpSel[f.id]; }
    if(R.ext){
      var sigX=JSON.stringify([grande, f.frio, f.habs, f.xp, f.bolsa, (function(){ var it=(C.ini&&C.ini.itens||[]).filter(function(x){ return x.ref===f.id; })[0]; return it?it.conds:null; })()]);
      if(R.ext.dataset.sig!==sigX){ R.ext.dataset.sig=sigX; R.ext.textContent=""; R.ext.style.display=grande?"":"none";
        if(grande){
          var it2=(C.ini&&C.ini.itens||[]).filter(function(x){ return x.ref===f.id; })[0], cs=it2&&it2.conds||[];
          if(f.frio!=null || cs.length){ var l1x=E("div","lin cds"); l1x.appendChild(E("em",null,"Condições"));
            if(!cs.length) l1x.appendChild(E("span","alz","nenhuma"));
            cs.forEach(function(c){ var ch=E("span","cd"+(c.k?" k":"")); if(c.k){ ch.style.setProperty("--cor",TD_COR[c.k]); ch.appendChild(E("i",null,TD_ICO[c.k])); ch.appendChild(E("b",null,c.n+" Lv."+(c.lv||1))); ch.appendChild(E("span",null,(c.r||0)+"t")); if(c.ef) ch.appendChild(E("em","ef",c.ef)); } else { ch.appendChild(E("b",null,c.n)); ch.appendChild(E("span",null,c.r>0?c.r+"t":"∞")); } l1x.appendChild(ch); });
            if(f.frio!=null) l1x.appendChild(E("span","frio","❄ Frio "+f.frio));
            R.ext.appendChild(l1x); }
          var hs=(f.habs||[]).filter(function(h){ return !h.p && h.n; });
          if(hs.length){ var l2x=E("div","lin"), pr=hs.filter(function(h){ return !(h.cd>0); }), rc=hs.filter(function(h){ return h.cd>0; });
            l2x.appendChild(E("em",null,pr.length+" pronta"+(pr.length===1?"":"s")+" · "+rc.length+" em recarga"));
            pr.slice(0,6).forEach(function(h){ l2x.appendChild(E("span","hb pr",h.n)); });
            rc.slice(0,6).forEach(function(h){ var s2=E("span","hb rc"); s2.appendChild(document.createTextNode(h.n+" ")); s2.appendChild(E("b",null,String(h.cd))); s2.title="faltam "+h.cd+" ("+(h.t||"")+")"; l2x.appendChild(s2); });
            R.ext.appendChild(l2x); }
          var bo=f.bolsa||{};
          if(f.xp>0 || bo.pristina || bo.septins || bo.pratania){ var l3x=E("div","lin");
            if(f.xp>0){ var xc=E("span","xp","✦ "+f.xp+" ponto"+(f.xp>1?"s":"")+" guardado"+(f.xp>1?"s":"")); xc.title="XP que ainda não foi distribuído"; l3x.appendChild(xc); }
            [["pristina","❋","#c79bf0"],["septins","❈","#7fc4e8"],["pratania","✧","#b9c6cf"]].forEach(function(m){ if(bo[m[0]]){ var mc=E("span","mo",m[1]+" "+bo[m[0]]); mc.style.color=m[2]; mc.title=m[0].charAt(0).toUpperCase()+m[0].slice(1); l3x.appendChild(mc); } });
            R.ext.appendChild(l3x); }
        }
      }
    }
    R.nm.textContent = f.personagem || f.nome;
    R.l1.textContent = [f.personagem && f.nome!==f.personagem ? f.nome : "", f.classe||"", f.raca||""].filter(Boolean).join(" · ");
    R.l2.textContent = (f.online ? "● online" : "○ offline")+" · "+ha(f.atualizado)+(f.travada ? " · 🔒 travada" : "");
    R.l2.setAttribute("data-ts", f.atualizado||0);
    var img = f.retrato ? C.imagem(f.retrato) : null;
    if(img){ R.av.style.backgroundImage="url("+img+")"; R.av.textContent=""; }
    else { R.av.style.backgroundImage=""; R.av.textContent=(f.personagem||f.nome||"?").trim().charAt(0).toUpperCase(); }
    ["pv","pa"].forEach(function(k){
      var v=f[k], mx=f[k+"Max"], b=R.barras[k];
      var ok = v!=null && mx>0, pct = ok ? Math.max(0,Math.min(100,v/mx*100)) : 0;
      var ant=b.bar.dataset.v; b.fill.style.width=pct+"%";
      if(ok){ if(ant!=null && +ant!==v){ b.bar.classList.remove("dano","cura"); void b.bar.offsetWidth; b.bar.classList.add(v<+ant?"dano":"cura"); contar(b.txt, +ant, v, mx); } else if(ant==null) b.txt.textContent = v+" / "+mx; b.bar.dataset.v=v; }
      else { b.txt.textContent="—"; delete b.bar.dataset.v; }
      if(k==="pv"){ var fl=b.bar.classList.contains("dano")?" dano":(b.bar.classList.contains("cura")?" cura":""); b.bar.className="tmo-bar pv"+(ok && pct<=25 ? " bx" : "")+fl; }
    });
    R.ab.textContent = C.alvo===f.id ? "Aberta" : "Abrir ficha"; R.ab.disabled = C.alvo===f.id;
    R.tb.textContent = f.travada ? "Destravar" : "Travar";
    if(R.ver.dataset.aberto && C.versoes[f.id]){
      var lv=C.versoes[f.id]; R.ver.textContent="";
      if(!lv.length) R.ver.appendChild(E("div",null,"Nenhuma versão guardada ainda nesta sessão."));
      lv.forEach(function(v){
        var r=E("div"); r.appendChild(E("span",null,hora(v.ts)+" · PV "+(v.pv==null?"—":v.pv)+"/"+(v.pvMax==null?"—":v.pvMax)+(v.nome?" · "+v.nome:"")));
        var b=E("button","tmo-bt s p","Voltar a esta");
        b.onclick=function(){ if(b.dataset.c){ C.voltarVersao(f.id, v.ts); setTimeout(function(){ C.pedirVersoes(f.id); },400); b.textContent="…"; } else { b.dataset.c="1"; b.textContent="Confirmar"; b.className="tmo-bt d p"; setTimeout(function(){ b.dataset.c=""; b.textContent="Voltar a esta"; b.className="tmo-bt s p"; },4000); } };
        r.appendChild(b); R.ver.appendChild(r);
      });
    }
  }
  setInterval(function(){
    if(!aberto || aba!=="jogadores") return;
    cards.forEach(function(el){ var l=el._r.l2, ts=+l.getAttribute("data-ts")||0; var on=/^●/.test(l.textContent), tr=/travada/.test(l.textContent); l.textContent=(on?"● online":"○ offline")+" · "+ha(ts)+(tr?" · 🔒 travada":""); });
  }, 15000);

  function corpoConexao(body){
    var C=cliente, cfg=C.cfg||{}, sc=E("div","tmo-rol tmo-cx"), h="";
    if(grande){
      var nOn=(C.fichas||[]).filter(function(f){ return f.online; }).length;
      var cabCx=(cabecalho("conexao","Conexão", C.estado==="online" && C.papel==="mestre" ? "Mesa aberta · código "+(host ? host.codigo : cfg.codigo||"")+" · "+nOn+" jogador"+(nOn===1?"":"es")+" online" : "Endereços para os jogadores, convite, teste da rede e backups da mesa."));
    }
    if(C.erro) h+="<div class='err'>"+esc(C.erro)+"</div>";
    if(C.estado==="online" && C.papel==="mestre"){
      var ends=(host && host.enderecos) || [], rad=ends.filter(function(a){ return a.radmin; }), outros=ends.filter(function(a){ return !a.radmin; });
      h+="<div class='cx'><label>Passe aos jogadores</label>";
      if(rad.length) rad.forEach(function(a){ h+="<label>Endereço (Radmin VPN)</label><input readonly value='"+esc(a.ip+":"+host.porta)+"'>"; });
      else h+="<div class='aviso'>Não encontrei o Radmin VPN neste PC. Abra o Radmin VPN, entre na rede e reabra a mesa. Enquanto isso só quem está na mesma rede local consegue entrar.</div>";
      if(!rad.length) outros.slice(0,2).forEach(function(a){ h+="<label>Endereço ("+esc(a.nome)+")</label><input readonly value='"+esc(a.ip+":"+host.porta)+"'>"; });
      h+="<label>Código da mesa</label><input readonly value='"+esc(host ? host.codigo : cfg.codigo||"")+"'></div><small style='display:block;margin-top:10px'>Divindades e classes da mesa: cadastre nas abas <b>Deuses</b> e <b>Classes</b>.</small>";
      // jogadores pelo celular: a mesa entrega a ficha no navegador; o QR leva o endereço com o código
      // celulares não têm Radmin VPN (o Radmin só existe para Windows): o celular entra pelo Wi-Fi da casa
      // ou por Tailscale/ZeroTier (que têm app de celular). O QR escolhe o melhor endereço; dá para trocar.
      var ordemCel={ tailscale:0, zerotier:1, local:2, outro:3, radmin:4 }, NOME_REDE={ tailscale:"Tailscale", zerotier:"ZeroTier", local:"Wi-Fi / rede da casa", outro:"outra rede", radmin:"Radmin VPN (só PC)" };
      var celEnds=ends.slice().sort(function(a,b){ return (ordemCel[a.tipo||(a.radmin?"radmin":"outro")]||3)-(ordemCel[b.tipo||(b.radmin?"radmin":"outro")]||3); });
      if(celEnds.length && host && host.porta){
        var esc1=function(a){ return "http://"+a.ip+":"+host.porta+"/?codigo="+encodeURIComponent(host.codigo||""); };
        var sel=celEnds[Math.min(celEnds.length-1, Math.max(0, +(cfg.celRede||0)))] ? Math.min(celEnds.length-1, Math.max(0, +(cfg.celRede||0))) : 0;
        var a0=celEnds[sel], tipo0=a0.tipo||(a0.radmin?"radmin":"outro"), urlCel=esc1(a0);
        h+="<div class='cx tmo-celq'><label>Jogadores pelo celular</label>";
        if(celEnds.length>1){ h+="<select id='tmo-celrede' aria-label='Rede do celular'>"+celEnds.map(function(a,i){ var tp=a.tipo||(a.radmin?"radmin":"outro"); return "<option value='"+i+"'"+(i===sel?" selected":"")+">"+esc(NOME_REDE[tp]+" · "+a.ip)+"</option>"; }).join("")+"</select>"; }
        h+="<div class='qrl'><img alt='QR code do endereço da mesa para o celular' src='http://127.0.0.1:"+host.porta+"/qr.svg?t="+encodeURIComponent(urlCel)+"'><div><input readonly id='tmo-urlcel' value='"+esc(urlCel)+"'><small>"+
          (tipo0==="local" ? "Celular <b>no mesmo Wi-Fi</b> deste PC: aponte a câmera para o código (ou abra o endereço no navegador)." :
           tipo0==="tailscale"||tipo0==="zerotier" ? "Celular com o app <b>"+NOME_REDE[tipo0]+"</b> ligado na mesma rede deste PC (vale de qualquer lugar): aponte a câmera para o código." :
           tipo0==="radmin" ? "O Radmin VPN não tem app de celular. Este endereço só serve para PCs; para celular use o Wi-Fi da casa ou o Tailscale." :
           "Aponte a câmera para o código ou abra o endereço no navegador do celular.")+
          " A ficha abre com o endereço e o código da mesa; o jogador só põe o nome e entra.</small><button class='tmo-bt s' id='tmo-cpcel'>Copiar endereço</button></div></div></div>";
      }
      h+="<div class='lin'><button class='tmo-bt' id='tmo-conv'>Copiar convite</button><button class='tmo-bt s' id='tmo-teste'>Testar conexão</button><button class='tmo-bt s' id='tmo-par'>Parar a mesa</button></div><div id='tmo-res' class='res' style='display:none'></div>";
    } else if(C.estado==="online"){
      var euF=(C.fichas||[]).filter(function(f){ return f.id===euId(); })[0];
      h+="<div class='stc'><div class='st'><i></i>Conectado à mesa"+(C.latencia!=null ? "<em>"+esc(C.latencia+" ms")+"</em>" : "")+"</div><dl>"+
        "<dt>Mesa</dt><dd>"+esc(cfg.url||"—")+"</dd><dt>Código</dt><dd>"+esc(cfg.codigo||"—")+"</dd><dt>Você</dt><dd>"+esc(cfg.nome||"—")+(euF && euF.personagem && euF.personagem!==cfg.nome ? " · "+esc(euF.personagem) : "")+"</dd></dl>"+
        "<small>Sua ficha é salva na mesa do mestre a cada alteração. Se a internet cair, o app volta sozinho assim que puder.</small>"+
        "<div class='lin'><button class='tmo-bt s' id='tmo-x'>Desconectar</button></div></div>";
    } else {
      h+="<h5>Entrar na mesa de um mestre</h5>"+
        "<label for='tmo-url'>Endereço do mestre</label><input id='tmo-url' placeholder='ex.: 26.12.34.56:8787' value='"+esc(cfg.hospedando ? "" : (cfg.url||""))+"' spellcheck='false'>"+
        "<label for='tmo-cod'>Código da mesa</label><input id='tmo-cod' value='"+esc(cfg.hospedando ? "" : (cfg.codigo||""))+"' spellcheck='false'>"+
        "<label for='tmo-nom'>Seu nome</label><input id='tmo-nom' value='"+esc(cfg.nome||"")+"'>"+
        "<div class='lin'><button class='tmo-bt' id='tmo-c'>"+(C.estado==="conectando" ? "Reconectar" : "Entrar")+"</button><button class='tmo-bt s' id='tmo-tj'>Testar conexão</button>"+(C.estado==="conectando" ? "<button class='tmo-bt s' id='tmo-x'>Cancelar</button>" : "")+"</div><div id='tmo-res2' class='res' style='display:none'></div>";
      if(ponte()){
        h+="<h5>Sou o mestre</h5><small>O app abre a mesa neste PC. Os jogadores entram pelo seu endereço do Radmin VPN.</small>"+
          "<label for='tmo-porta'>Porta</label><input id='tmo-porta' value='"+esc(cfg.porta||8787)+"' inputmode='numeric' style='width:110px'>"+
          "<div class='lin'><button class='tmo-bt' id='tmo-h'"+(ocupado?" disabled":"")+">"+(ocupado ? "Abrindo…" : "Abrir a mesa")+"</button></div>";
      }
    }
    var stI=(root.__terramarInst && root.__terramarInst.state) || {}, temVol=stI.volEfeitos!=null;
    h+="<h5>Preferências</h5><div class='prf'><label style='margin:0;display:flex;gap:8px;align-items:center;text-transform:none;letter-spacing:0;font:13px Saira,system-ui,sans-serif;color:var(--gb-m-txt,#eaf1f8)'><input type='checkbox' id='tmo-som' style='width:auto'"+(cfg.som===false?"":" checked")+"> Som ao chegar mensagem ou rolagem</label>";
    if(temVol){
      h+="<div class='rg'><span>Efeitos</span><input type='range' min='0' max='100' id='tmo-vef' aria-label='Volume dos efeitos da mesa' value='"+(+stI.volEfeitos||0)+"'><b id='tmo-vefv'>"+(+stI.volEfeitos||0)+"%</b></div>"+
        "<div class='rg'><span>Ambiente</span><input type='range' min='0' max='100' id='tmo-vam' aria-label='Volume do som ambiente' value='"+(+stI.volAmbiente||0)+"'><b id='tmo-vamv'>"+(+stI.volAmbiente||0)+"%</b></div>"+
        "<div class='rg'><span>Dados</span><div class='seg' id='tmo-dan' role='group' aria-label='Animação dos dados'>"+[["normal","Ligado"],["rapido","Rápido"],["off","Desligado"]].map(function(o){ return "<button type='button' data-v='"+o[0]+"' class='"+((stI.dadosAnim||"normal")===o[0]?"on":"")+"'>"+o[1]+"</button>"; }).join("")+"</div><b></b></div>";
    }
    h+="</div>";
    sc.innerHTML=h; body.appendChild(sc);
    if(grande && cabCx) sc.insertBefore(cabCx, sc.firstChild);
    var q=function(s){ return sc.querySelector(s); };
    var bcv=q("#tmo-conv"), bte=q("#tmo-teste"), btj=q("#tmo-tj"), bcc=q("#tmo-cpcel");
    if(bcc) bcc.onclick=function(){ copiar(q("#tmo-urlcel").value, bcc); };
    var scr=q("#tmo-celrede"); if(scr) scr.onchange=function(){ C.cfg.celRede=+scr.value||0; salvar(C.cfg); pintar(true); };
    if(!q("#tmo-celq-css")){ var sq=E("style"); sq.id="tmo-celq-css"; sq.textContent=".tmo-celq .qrl{display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap}.tmo-celq img{width:148px;height:148px;flex:none;border:1px solid #b98f47;border-radius:2px 12px 2px 12px;background:#f6e6bd}.tmo-celq .qrl>div{flex:1;min-width:180px;display:flex;flex-direction:column;gap:8px}.tmo-celq small{font-size:12px;line-height:1.5;color:#c9d6e4}.tmo-celq select{margin:0 0 10px;width:100%;background:#06121f;color:#eaf1f8;border:1px solid #2c4a6b;border-radius:2px 10px 2px 10px;padding:8px 10px;font:13px Saira,system-ui,sans-serif;cursor:pointer}.tmo-celq select:focus{outline:2px solid #d8b46a;outline-offset:1px}.tmo-celq #tmo-urlcel{font-size:12px;padding:8px 10px}#tmo-p:not(.grande) .tmo-celq .qrl>div{min-width:100%}"; sc.appendChild(sq); }
    if(bcv) bcv.onclick=function(){ copiar(textoConvite(), bcv); };
    if(bte) bte.onclick=function(){ var r=q("#tmo-res"); r.style.display="block"; testarMestre(r, bte); };
    if(btj) btj.onclick=function(){ var r=q("#tmo-res2"); r.style.display="block"; testarJogador(r, btj, (q("#tmo-url")||{}).value); };
    if(C.estado==="online" && C.papel==="mestre") blocoBackup(sc);
    var bc=q("#tmo-c"), bx=q("#tmo-x"), bh=q("#tmo-h"), bp=q("#tmo-par"), so=q("#tmo-som");
    if(so) so.onchange=function(){ C.cfg.som=so.checked; salvar(C.cfg); if(so.checked) bipe("chat"); };
    // volumes e dados: os mesmos de Opções da ficha (ficam guardados neste aparelho)
    [["#tmo-vef","volEfeitos","tmo:volEf"],["#tmo-vam","volAmbiente","tmo:volAmb"]].forEach(function(v){
      var r=q(v[0]); if(!r) return;
      r.oninput=function(){ var n=Math.max(0,Math.min(100,parseInt(r.value,10)||0)), o={}; o[v[1]]=n; q(v[0]+"v").textContent=n+"%"; try{ root.__terramarInst.setState(o); }catch(e){} try{ localStorage.setItem(v[2],String(n)); }catch(e){} try{ root.__terramarClima && root.__terramarClima.volumes(); }catch(e){} };
      r.onchange=function(){ if(v[1]==="volEfeitos") try{ root.__terramarClima && root.__terramarClima.tocarLocal("moedas"); }catch(e){} };
    });
    var dan=q("#tmo-dan"); if(dan) [].forEach.call(dan.querySelectorAll("button"),function(b){ b.onclick=function(){ try{ root.__terramarInst.setState({ dadosAnim:b.dataset.v }); }catch(e){} try{ localStorage.setItem("tmo:dados",b.dataset.v); }catch(e){} [].forEach.call(dan.querySelectorAll("button"),function(x){ x.classList.toggle("on", x===b); }); }; });
    if(bc) bc.onclick=function(){
      var g=function(i){ return (q(i).value||"").trim(); };
      var novo={ url:g("#tmo-url"), codigo:g("#tmo-cod").toUpperCase(), nome:g("#tmo-nom"), senha:"", hospedando:false, auto:true };
      if(novo.url!==cfg.url || novo.codigo!==cfg.codigo) novo.token="";
      host=null; C.cfg=Object.assign({}, cfg, novo); salvar(C.cfg); C.conectar(novo);
    };
    if(bx) bx.onclick=function(){ C.desligar(); C.cfg.auto=false; salvar(C.cfg); };
    if(bh) bh.onclick=function(){ hospedar(parseInt(q("#tmo-porta").value,10) || 8787, (q("#tmo-nom")||{}).value); };
    if(bp) bp.onclick=function(){ parar(); };
  }


  // ---------- iniciativa (barra para todos, controle para o mestre) ----------
  // condições de quem está com a ficha aberta (o jogador, ou o jogador que o mestre está vendo)
  function pintaConds(){
    var C=cliente, ini=C.ini, el=$("tmo-cs");
    if(!el){ el=E("div"); el.id="tmo-cs"; el.setAttribute("role","status"); el.setAttribute("aria-label","Condições do personagem"); document.body.appendChild(el);
      var s=E("style"); s.textContent="#tmo-cs{position:fixed;left:50%;bottom:62px;transform:translateX(-50%);z-index:99988;display:none;flex-wrap:wrap;justify-content:center;gap:6px;max-width:min(70vw,760px);pointer-events:auto}#tmo-cs.on{display:flex;animation:tmo-csIn .3s ease}@keyframes tmo-csIn{from{opacity:0;transform:translate(-50%,8px)}}#tmo-cs .c{display:flex;align-items:center;gap:7px;padding:6px 11px 6px 9px;background:linear-gradient(180deg,rgba(27,68,104,.96),rgba(13,33,54,.96));border:1px solid var(--cor,#b98f47);border-radius:2px 12px 2px 12px;box-shadow:0 6px 18px #0009,inset 3px 0 0 var(--cor,#b98f47);color:#e9eef5;font:600 12px Saira,system-ui,sans-serif}#tmo-cs .c i{font-style:normal;font-size:14px}#tmo-cs .c b{font:700 11.5px Cinzel,Georgia,serif;letter-spacing:.06em;color:var(--cor,#f6e6bd)}#tmo-cs .c span{color:#9db1c7}#tmo-cs .c em{font-style:normal;font-weight:700;color:#ffe066}@media (prefers-reduced-motion:reduce){#tmo-cs.on{animation:none}}"; document.head.appendChild(s); }
    var quem = C.alvo || (C.papel!=="mestre" ? C.id : null), it = quem && ini ? ini.itens.filter(function(x){ return x.ref===quem; })[0] : null;
    var cs = it && it.conds ? it.conds : [];
    var sig = JSON.stringify(cs)+"|"+quem;
    if(el.dataset.sig===sig) return; el.dataset.sig=sig; el.textContent="";
    if(!cs.length || C.estado!=="online"){ el.className=""; return; }
    cs.forEach(function(c){
      var x=E("div","c"), t=c.k ? TD[c.k] : null;
      if(t){ x.style.setProperty("--cor", TD_COR[c.k]); x.appendChild(E("i",null,TD_ICO[c.k])); x.appendChild(E("b",null,c.n+" Lv."+(c.lv||1))); x.appendChild(E("span",null,(c.r||0)+" turno"+(c.r===1?"":"s")+" · "+(c.dado||"")+(t.mult>1?" ×"+t.mult:"")+" por turno")); x.title=t.cond+" — "+t.extra; }
      else { x.appendChild(E("b",null,c.n)); x.appendChild(E("span",null,c.r>0 ? c.r+" turno"+(c.r===1?"":"s") : "até remover")); }
      if(c.ef) x.appendChild(E("em",null,c.ef));
      el.appendChild(x);
    });
    el.className="on";
  }
  function pintaIni(){
    pintaConds();
    var b=$("tmo-i"); if(!b) return;
    var ini=cliente.ini; b.textContent="";
    if(!ini || !ini.ativa || !ini.itens.length){ b.style.display="none"; return; }
    b.style.display="flex"; b.appendChild(E("span","rd","Rodada "+ini.rodada));
    ini.itens.forEach(function(it,i){
      var c=E("span","ch"+(i===ini.turno?" vez":"")+(it.ref && it.ref===cliente.id?" eu":""));
      c.appendChild(E("b",null,String(it.valor))); c.appendChild(document.createTextNode(it.nome));
      if(!it.ref && it.vis && it.pvMax>0){ var vb=E("i","vida"), vi=E("i"); var pc=Math.max(0,Math.min(1,(it.pv||0)/it.pvMax)); vi.style.width=(Math.ceil(pc*4)/4*100)+"%"; vi.style.background=pc>0.5?"#6fd6a0":(pc>0.25?"#ffe066":"#ff6b7f"); vb.appendChild(vi); vb.title=pc<=0?"caído":(pc>0.75?"quase intacto":pc>0.5?"ferido":pc>0.25?"muito ferido":"quase caindo"); c.appendChild(vb); }
      (it.conds||[]).forEach(function(k){ c.appendChild(E("i","cd",k.n+(k.r>0?" "+k.r:""))); });
      b.appendChild(c);
    });
  }
  // ---------- combate do mestre (v4.15: regras do documento "Danos Elementais e Sub-efeitos") ----------
  // Cada categoria aplica uma condição com três níveis. O nível vem das aplicações acumuladas
  // (1, 3 e 6) e a duração, em turnos, é igual ao nível. O dano é rolado a cada turno.
  var TD = {
    fogo:    { nome:"Fogo",         cond:"Queimadura",    dados:["1d10","1d80","1d150"],  mult:1, extra:"—" },
    frio:    { nome:"Frio",         cond:"Congelamento",  dados:["1d10","1d50","1d100"],  mult:1, frio:[5,10,15], extra:"−5 / −10 / −15 no status Frio; Frio em 0: perde 30% do PV por turno e rola 1d2 para agir" },
    eletrico:{ nome:"Eletricidade", cond:"Paralisia",     dados:["1d10","1d50","1d100"],  mult:1, extra:"atordoa se o alvo estiver sem armadura (PA 0)" },
    acido:   { nome:"Ácido",        cond:"Corrosão",      dados:["1d10","1d80","1d150"],  mult:1, pa:[30,100,300], extra:"−30 / −100 / −300 de PA por turno" },
    veneno:  { nome:"Veneno",       cond:"Envenenamento", dados:["1d20","1d100","1d200"], mult:2, extra:"o dano rolado conta duas vezes" },
    sangue:  { nome:"Sangramento",  cond:"Sangramento",   dados:["1d20","1d80","1d180"],  mult:1, extra:"—" }
  };
  var TD_ORDEM = ["fogo","frio","eletrico","acido","veneno","sangue"];
  var TD_COR = { fis:"#c9d6e4", fogo:"#ff9a52", frio:"#7fd0ff", eletrico:"#ffe066", acido:"#9be15d", veneno:"#c58bff", sangue:"#ff6b7f" };
  var TD_ICO = { fis:"⚔", fogo:"🔥", frio:"❄", eletrico:"⚡", acido:"☣", veneno:"☠", sangue:"🩸" };
  var LIMIARES = [1,3,6];
  // Sub-efeitos (só certos inimigos têm): ativam na 3ª aplicação e duram enquanto a condição estiver ativa.
  // Valores fixos (Estilhaçar, CorroerArma, Ferida Aberta) dobram a cada categoria acima de Aldeões.
  var CATEGORIAS = ["Aldeões","Criaturas comuns","Criaturas incomuns","Criaturas raras","Criaturas épicas","Criaturas lendárias","Entidades","Deuses"];
  var SUB = {
    chamaAmarela:  { el:"fogo",     nome:"Chama Amarela",   st:{ sanidade:-10 },        txt:"−10 de Sanidade por turno enquanto queimar" },
    combustao:     { el:"fogo",     nome:"Combustão",       gatilho:true,               txt:"na 3ª aplicação o alvo explode: quem estiver a curta distância recebe o dano atual da Queimadura e 1 aplicação de Fogo" },
    calorSufocante:{ el:"fogo",     nome:"Calor Sufocante", st:{ calor:-10, sede:-10 }, txt:"−10 de Calor e −10 de Sede por turno" },
    estilhacar:    { el:"frio",     nome:"Estilhaçar",      esc:50,                     txt:"o próximo ataque de Impacto causa +{x} de dano e encerra o Congelamento" },
    lentidao:      { el:"frio",     nome:"Lentidão Glacial",                            txt:"falha no Desvio com 6 ou menos (em vez de 4)" },
    hipotermia:    { el:"frio",     nome:"Hipotermia",      st:{ fadiga:-10 },          txt:"−10 de Fadiga por turno (tremores)" },
    sobrecarga:    { el:"eletrico", nome:"Sobrecarga",                                  txt:"com armadura pesada, o dano da Paralisia ignora o PA e vai direto ao PV" },
    arco:          { el:"eletrico", nome:"Arco Voltaico",                               txt:"a cada turno, a Paralisia salta para outro alvo a curta distância (1 aplicação de Eletricidade)" },
    nervos:        { el:"eletrico", nome:"Nervos Queimados",                            txt:"não pode usar Técnicas por 1 turno — só ataque básico ou ação livre" },
    derretimento:  { el:"acido",    nome:"Derretimento",                                txt:"se a Corrosão zerar o PA, a armadura não volta no fim do combate" },
    vapor:         { el:"acido",    nome:"Vapor Cáustico",                              txt:"−2 em dados gerais (vapores nos olhos)" },
    corroerArma:   { el:"acido",    nome:"CorroerArma",     esc:-30,                    txt:"a arma perde {x} de dano até o fim do combate" },
    peste:         { el:"veneno",   nome:"Peste",           st:{ doencas:-10 },         txt:"−10 de Doenças por turno; se zerar, fica infectado pela doença do inimigo" },
    hemotoxina:    { el:"veneno",   nome:"Hemotoxina",                                  txt:"recebe só metade de qualquer cura" },
    neurotoxina:   { el:"veneno",   nome:"Neurotoxina",                                 txt:"cada golpe ou ação custa 5 de Fadiga" },
    hemorragia:    { el:"sangue",   nome:"Hemorragia",                                  txt:"se andar ou fizer ação livre, recebe o dano do Sangramento de novo" },
    feridaAberta:  { el:"sangue",   nome:"Ferida Aberta",   esc:50,                     txt:"ataques Cortantes e Perfurantes causam +{x} de dano" },
    anemia:        { el:"sangue",   nome:"Anemia",          st:{ sede:-15 },            txt:"−15 de Sede por turno (perda de sangue)" }
  };
  var ST_NOME = { vida:"Vida", fadiga:"Fadiga", sede:"Sede", fome:"Fome", sanidade:"Sanidade", calor:"Calor", frio:"Frio", doencas:"Doenças" };
  function subTxt(id, esc){ var s=SUB[id]; if(!s) return ""; var x=s.esc ? (s.esc>0?"+":"")+(s.esc*Math.pow(2,esc||0)).toLocaleString("pt-BR") : ""; return s.txt.replace("{x}", x.replace(/^[+-]/,"")); }
  function subsAtivos(c){ return c && c.k && apDe(c)>=3 && Array.isArray(c.sub) ? c.sub.filter(function(s){ return SUB[s] && SUB[s].el===c.k; }) : []; }
  function nivelDe(ap){ return ap>=6 ? 3 : (ap>=3 ? 2 : 1); }
  function apDe(c){ return c.ap>0 ? c.ap : LIMIARES[Math.max(0,Math.min(2,(c.lv||1)-1))]; }
  var cbSel = {}, cbModo = "auto", cbTipo = "fis", cbLv = 0, cbVal = "5", cbFala = false, cbArr = null;
  var cbForm = { nome:"", qtd:"1", ini:"", pv:"", pa:"", bi:"", eq:"inimigo" };
  function novoId(){ return "n"+Math.random().toString(36).slice(2,8); }
  function d(n){ return 1+Math.floor(Math.random()*n); }
  function rolaTxt(t){
    t = String(t||"").trim();
    if(/^\d{1,5}$/.test(t)) return { total:+t, det:t };
    var m = t.match(/^(\d{0,2})d(\d{1,4})\s*([+-]\s*\d{1,4})?$/i); if(!m) return null;
    var n = Math.min(20, Math.max(1, parseInt(m[1]||"1",10))), f = Math.max(2, parseInt(m[2],10)), b = m[3] ? parseInt(m[3].replace(/\s/g,""),10) : 0, s = 0, p = [];
    for(var i=0;i<n;i++){ var v=d(f); s+=v; p.push(v); }
    return { total:Math.max(0, s+b), det:n+"d"+f+(b?(b>0?"+"+b:b):"")+" ["+p.join("+")+"]" };
  }
  function bestiario(){ try{ var v=JSON.parse(root.localStorage.getItem("tmo:bestiario")||"[]"); return Array.isArray(v)?v.slice(0,30):[]; }catch(e){ return []; } }
  function salvaBest(l){ try{ root.localStorage.setItem("tmo:bestiario", JSON.stringify(l.slice(0,30))); }catch(e){} }
  // soma aplicações de uma categoria; o nível e a duração saem das aplicações acumuladas
  function efeitoEm(it,tipo,aplic,op){
    var t=TD[tipo]; aplic=Math.max(0,Math.min(99,aplic|0)); if(!t || aplic<1) return "";
    op=op||{};
    it.conds=it.conds||[]; var c=it.conds.filter(function(x){ return x.k===tipo; })[0];
    var base = 0;
    if(!c){ if(it.conds.length>=8) return ""; c={ n:t.cond, k:tipo, ap:0, r:1, d:0, dado:t.dados[0], pm:0 }; it.conds.push(c); }
    else base = apDe(c);
    var antes = base;
    c.ap = Math.min(99, base + aplic);
    var lv = nivelDe(c.ap); c.lv = lv; c.r = lv; c.dado = t.dados[lv-1]; c.ef = "";
    // sub-efeitos de quem aplicou (só os do mesmo elemento)
    var novos = (Array.isArray(op.sub) ? op.sub : []).filter(function(s){ return SUB[s] && SUB[s].el===tipo; });
    if(novos.length){ c.sub = (c.sub||[]).concat(novos.filter(function(s){ return (c.sub||[]).indexOf(s)<0; })).slice(0,6); }
    if(op.esc!=null) c.esc = Math.max(c.esc||0, Math.max(0,Math.min(7,op.esc|0)));
    var txt = t.cond+" Lv."+lv+" ("+c.ap+" aplic. · "+t.dados[lv-1]+(t.mult>1?" ×"+t.mult:"")+" por turno · "+lv+" turno"+(lv>1?"s":"")+")";
    var at = subsAtivos(c);
    if(at.length && antes<3) txt += " · sub-efeitos ativos: "+at.map(function(s){ return SUB[s].nome; }).join(", ");
    if(antes<3 && c.ap>=3 && at.indexOf("combustao")>=0) txt += " · 💥 COMBUSTÃO: quem estiver a curta distância recebe "+t.dados[lv-1]+" (o dano atual da Queimadura) e 1 aplicação de Fogo";
    return txt;
  }
  // motor do combate: lê e mexe nas barras de fichas (pelo servidor) e de NPCs (na própria ordem)
  function motor(ini){
    var C=cliente;
    function fichaDe(it){ return it.ref ? C.fichas.filter(function(f){ return f.id===it.ref; })[0] : null; }
    function barra(it,c){ var f=fichaDe(it); return f ? { v:f[c], m:f[c+"Max"] } : { v:it[c], m:it[c+"Max"] }; }
    function tem(it,c){ return barra(it,c).v!=null; }
    function mexe(it,campo,delta){
      var f=fichaDe(it); if(f){ C.ajustar(f.id, campo, delta); return; }
      if(it[campo]==null) return;
      var mx=it[campo+"Max"]; it[campo]=Math.max(0, Math.min(mx!=null ? mx : 99999, it[campo]+delta));
    }
    function mexeMax(it,campo,delta){
      var f=fichaDe(it);
      if(f){ if(f[campo]==null) return 0; var antes=f[campo]; C.ajustar(f.id, campo, delta); var depois=f[campo]; var pv=campo.slice(0,2); if(f[pv]>depois) C.ajustar(f.id, pv, depois-f[pv]); return depois-antes; }
      if(it[campo]==null) return 0;
      var a=it[campo]; it[campo]=Math.max(1, a+delta); var p=campo.slice(0,2); if(it[p]!=null && it[p]>it[campo]) it[p]=it[campo]; return it[campo]-a;
    }
    function vivo(it){ if(it.tipo==="jogador") return true; var b=barra(it,"pv"); return b.v==null || b.v>0; }
    function danoBarra(it,qtd,modo){
      var pa=0, pv=0;
      if(modo==="pa"){ if(tem(it,"pa")) pa=qtd; else pv=qtd; }
      else if(modo==="pv") pv=qtd;
      else { pa=tem(it,"pa") ? Math.min(barra(it,"pa").v, qtd) : 0; pv=qtd-pa; }
      var a0=barra(it,"pa").v, v0=barra(it,"pv").v;
      if(pa) mexe(it,"pa",-pa); if(pv && tem(it,"pv")) mexe(it,"pv",-pv);
      return { pa:a0!=null ? a0-barra(it,"pa").v : 0, pv:v0!=null ? v0-barra(it,"pv").v : 0 };
    }
    function tiraCond(it,ci){ var c=it.conds[ci]; if(!c) return; if(c.pm>0) mexeMax(it,"pvMax",c.pm); it.conds.splice(ci,1); }
    // um turno de condições: rola o dano do nível e aplica os efeitos extras
    function tique(it){
      var falas=[];
      (it.conds||[]).slice().forEach(function(c){
        var partes=[], t=c.k ? TD[c.k] : null, f=fichaDe(it);
        c.ef="";
        if(t){
          var lv=Math.max(1,Math.min(3,c.lv||1)), r=rolaTxt(t.dados[lv-1]), tot=(r?r.total:0)*t.mult;
          if(tot>0){ var g=danoBarra(it,tot,"auto"); partes.push(tot+" de dano ("+t.dados[lv-1]+(t.mult>1?" ×"+t.mult:"")+" = "+(r?r.total:0)+(t.mult>1?" ×"+t.mult:"")+") → "+(g.pa?"−"+g.pa+" PA ":"")+(g.pv?"−"+g.pv+" PV":"").trim()); }
          if(t.pa && tem(it,"pa") && barra(it,"pa").v>0){ var a0=barra(it,"pa").v; mexe(it,"pa",-t.pa[lv-1]); partes.push("−"+(a0-barra(it,"pa").v)+" PA (corrosão)"); }
          if(t.frio){
            if(f && f.frio!=null){
              var fr0=f.frio; C.ajustarSt(f.id,"frio",-t.frio[lv-1]); var fr1=f.frio; partes.push("Frio "+fr0+" → "+fr1);
              if(fr1<=0){ var perda=Math.max(1,Math.round((barra(it,"pv").m||barra(it,"pv").v||0)*0.3)); mexe(it,"pv",-perda); var dd=d(2); c.ef=dd===2?"Frio zerado · age (1d2 = 2)":"Frio zerado · não age (1d2 = 1)"; partes.push("Frio zerado: −"+perda+" PV (30%) · 1d2 = "+dd+(dd===2?", consegue agir":", não consegue agir")); }
            } else partes.push("−"+t.frio[lv-1]+" no status Frio");
          }
          if(c.k==="eletrico"){ var semArm=!tem(it,"pa") || barra(it,"pa").v<=0; if(semArm){ c.ef="Atordoado"; partes.push("sem armadura: ATORDOADO"); } }
          subsAtivos(c).forEach(function(sid){
            var s=SUB[sid];
            if(s.st){
              if(f && f.st){ Object.keys(s.st).forEach(function(k){ var a0=f.st[k]; if(typeof a0!=="number") return; C.ajustarSt(f.id,k,s.st[k]); partes.push(s.nome+": "+ST_NOME[k]+" "+a0+" → "+f.st[k]); if(sid==="peste" && k==="doencas" && f.st[k]<=0) partes.push("Doenças zerou: INFECTADO pela doença do inimigo"); }); }
              else partes.push(s.nome+": "+s.txt);
            } else if(sid==="arco") partes.push("Arco Voltaico: a Paralisia salta para outro alvo a curta distância (1 aplicação)");
          });
          if(partes.length) falas.push(it.nome+" · "+t.cond+" Lv."+lv+": "+partes.join(", ")+(!vivo(it)?" — caiu!":""));
        } else {
          var tot2=0, det="";
          if(c.dado){ var r2=rolaTxt(c.dado); tot2=r2?r2.total:0; det=c.dado+" = "+tot2; } else if(c.d>0){ tot2=c.d; det=String(tot2); }
          if(tot2>0 && tem(it,"pv")){ mexe(it,"pv",-tot2); falas.push(it.nome+" · "+c.n+": −"+tot2+" PV ("+det+")"+(!vivo(it)?" — caiu!":"")); }
        }
      });
      return falas;
    }
    function fimTurno(it){
      var falas=[]; if(!it) return falas;
      if(it.cds) Object.keys(it.cds).forEach(function(k){ if(it.cds[k]>0) it.cds[k]--; });
      if(!it.conds) return falas;
      for(var i=it.conds.length-1;i>=0;i--){ var c=it.conds[i]; if(c.r>0){ c.r--; if(c.r===0){ falas.push(it.nome+": acabou "+c.n+"."); tiraCond(it,i); } } }
      return falas;
    }
    return { fichaDe:fichaDe, barra:barra, tem:tem, mexe:mexe, mexeMax:mexeMax, vivo:vivo, danoBarra:danoBarra, tiraCond:tiraCond, tique:tique, fimTurno:fimTurno };
  }
  // relógio da mesa fora do combate ativo: todas as condições andam um turno
  // o jogador atingido recebe o aviso na própria ficha (dano, cura e o que as condições fizeram)
  function avisaRef(it, txts){
    var C=cliente; if(!C || !it || !it.ref || !C.acao) return;
    var l=(Array.isArray(txts)?txts:[txts]).filter(Boolean); if(!l.length) return;
    C.acao("aviso",[it.ref],{ txt:l.join(" · ").slice(0,400) });
  }
  function tiqueGeral(){
    var C=cliente; if(!C || C.papel!=="mestre" || !C.ini) return;
    var ini=JSON.parse(JSON.stringify(C.ini)); if(ini.ativa) return;
    var mo=motor(ini), falas=[], mud=false;
    ini.itens.forEach(function(it){ if((it.conds||[]).length || (it.cds && Object.keys(it.cds).some(function(k){ return it.cds[k]>0; }))){ mud=true; var fx=mo.tique(it).concat(mo.fimTurno(it)); avisaRef(it, fx); falas=falas.concat(fx); } });
    if(!mud) return;
    C.setIni(ini); falas.forEach(function(t){ C.aviso(t); dlog(t); if(cbFala && C.falar) C.falar(t, true); });
  }
  root.__terramarCombate = { tiqueGeral:tiqueGeral, TD:TD, nivelDe:nivelDe };
  function aoEfeito(e){
    if(!e || !cliente) return;
    var C=cliente, eu=euId(), alvoEu=C.papel!=="mestre" && e.alvos.indexOf(eu)>=0;
    var partes=[]; if(e.pv) partes.push("+"+e.pv+" PV"); if(e.pa) partes.push("+"+e.pa+" PA"); if(e.tipo && TD[e.tipo]) partes.push(TD[e.tipo].cond+" Lv."+e.lv);
    if(alvoEu){
      var I=root.__terramarInst; if(I){ var s=I.state, patch={};
        if(e.pv) patch.pv=Math.min(s.pvMax, s.pv+e.pv);
        if(e.pa){ var teto=s.paMax+(I.bonusPaEquip?I.bonusPaEquip():0); patch.pa=Math.min(teto, s.pa+e.pa); }
        if(Object.keys(patch).length) I.setState(patch); }
      C.aviso("✦ "+e.de.nome+" usou "+e.hab+" em você: "+partes.join(" · "));
    }
    if(C.papel==="mestre" && e.tipo && TD[e.tipo]){
      var ini=JSON.parse(JSON.stringify(C.ini)), mud=false;
      ini.itens.forEach(function(it){ if(it.ref && e.alvos.indexOf(it.ref)>=0){ if(efeitoEm(it,e.tipo,e.lv)) mud=true; } });
      if(mud) C.setIni(ini);
    }
  }
  // janelinha para escolher qual aliado recebe a habilidade
  function escolherAlvo(cb, max){
    cssCombate(); max=Math.max(1,Math.min(5,max|0||1));
    var C=cliente, lista=(C.papel==="mestre" ? C.fichas.map(function(f){ return { id:f.id, nome:f.personagem||f.nome }; }) : (C.pessoas||[]).filter(function(p){ return p.id!=="mestre"; }).map(function(p){ return { id:p.id, nome:p.nome }; }));
    var fundo=E("div","tmo-alvo"); fundo.setAttribute("role","dialog"); fundo.setAttribute("aria-label","Escolher aliados");
    var cx=E("div","cx"), tit=E("h5",null,max===1?"Quem recebe?":"Quem recebe? (até "+max+")"); cx.appendChild(tit);
    var marc={}, botoes=[], conf=null;
    var fecha=function(v){ fundo.remove(); document.removeEventListener("keydown",tecla,true); if(v&&v.length) cb(v); };
    var tecla=function(e){ if(e.key==="Escape"){ e.stopPropagation(); fecha(null); } else if(e.key==="Enter" && conf && !conf.disabled){ e.preventDefault(); e.stopPropagation(); conf.onclick(); } };
    document.addEventListener("keydown",tecla,true);
    var ids=function(){ return Object.keys(marc).filter(function(k){ return marc[k]; }); };
    var pinta=function(){ var n=ids().length; botoes.forEach(function(x){ x.b.className="tmo-bt "+(marc[x.id]?"":"s"); x.b.setAttribute("aria-pressed",marc[x.id]?"true":"false"); x.b.textContent=(marc[x.id]?"✓ ":"")+x.nome; }); if(conf){ conf.disabled=n===0; conf.textContent="Aplicar"+(n?" · "+n+"/"+max:""); conf.style.opacity=n?1:.5; } };
    if(!lista.length) cx.appendChild(E("div","tmo-sis","Ninguém mais na mesa ainda."));
    lista.forEach(function(p){
      var nome=p.nome+(p.id===euId()?" (você)":""), b=E("button","tmo-bt s",nome); b.type="button";
      b.onclick=function(){ if(max===1){ fecha([p.id]); return; } if(marc[p.id]) marc[p.id]=false; else if(ids().length<max) marc[p.id]=true; else { tit.textContent="Máximo de "+max+" aliados"; } pinta(); };
      botoes.push({id:p.id,nome:nome,b:b}); cx.appendChild(b);
    });
    if(max>1 && lista.length){ conf=E("button","tmo-bt","Aplicar"); conf.type="button"; conf.onclick=function(){ var l=ids(); if(l.length) fecha(l); }; cx.appendChild(conf); pinta(); }
    var c2=E("button","tmo-bt d p","Cancelar"); c2.onclick=function(){ fecha(null); }; cx.appendChild(c2);
    fundo.onclick=function(e){ if(e.target===fundo) fecha(null); };
    fundo.appendChild(cx); document.body.appendChild(fundo);
    var pr=cx.querySelector("button"); if(pr) pr.focus();
  }
  function cssCombate(){
    if($("tmo-cb2")) return;
    var s=document.createElement("style"); s.id="tmo-cb2";
    s.textContent=[
      ".tmo-alvo{position:fixed;inset:0;z-index:2147483000;background:rgba(3,10,18,.6);display:flex;align-items:center;justify-content:center}.tmo-alvo .cx{background:linear-gradient(180deg,#0f2842,#08162a);border:1px solid #b98f47;border-radius:2px 16px 2px 16px;padding:18px;display:flex;flex-direction:column;gap:8px;min-width:240px;max-height:80vh;overflow:auto;animation:tmo-panel .22s ease both}.tmo-alvo h5{margin:0 0 6px;font:700 12px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#f6e6bd}",
      ".tmo-cb .chips{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.tmo-cb .chips>em{font-style:normal;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#9db1c7;margin-right:2px}",
      ".tmo-cb .chip{all:unset;box-sizing:border-box;cursor:pointer;padding:5px 9px;font:700 10.5px Cinzel,Georgia,serif;letter-spacing:.08em;color:#c9d6e4;background:#0d2136;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;transition:background .18s,color .18s,transform .15s,box-shadow .2s}.tmo-cb .chip:hover{transform:translateY(-1px);box-shadow:0 0 10px rgba(216,180,106,.28)}.tmo-cb .chip.on{color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border-color:#d8b46a}",
      ".tmo-cb .chip.t.on{color:#06121f;border-color:transparent}.tmo-cb .chip:focus-visible{outline:2px solid #f6c453}",
      ".tmo-cb .sec{margin:0 0 12px;padding:10px;background:rgba(0,0,0,.22);border:1px solid #2c4a6b;border-radius:2px 12px 2px 12px;display:flex;flex-direction:column;gap:8px}.tmo-cb .sec>h6{margin:0;font:700 10.5px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#d8b46a}",
      ".tmo-cb .dica{font-size:11px;color:#9db1c7;line-height:1.4}.tmo-cb .btns{display:flex;gap:6px;flex-wrap:wrap}",
      ".tmo-cb input[type=text].val{width:100%;box-sizing:border-box;flex:1;min-width:90px}",
      ".tmo-cb .row.morto{opacity:.5}.tmo-cb .row.morto>b{text-decoration:line-through}.tmo-cb .row.aliado{border-left-color:#6fd6a0}.tmo-cb .row.inimigo{border-left-color:#c0364b}.tmo-cb .row.jogador{border-left-color:#4fb4e8}.tmo-cb .row.vez{border-left-color:#d8b46a}",
      ".tmo-cb .row{transition:background .25s,opacity .25s,transform .18s,box-shadow .2s;flex-wrap:wrap}.tmo-cb .row.arr{opacity:.4}.tmo-cb .row.alvo{box-shadow:0 -3px 0 #f6c453}",
      ".tmo-cb .row .al{cursor:grab;color:#9db1c7;user-select:none;padding:0 2px;letter-spacing:-2px}.tmo-cb .row .sl{width:16px;height:16px;accent-color:#d8b46a;margin:0}",
      ".tmo-cb .row .qv{width:64px!important;padding:5px 6px!important}.tmo-cb .row .mini{all:unset;cursor:pointer;color:#9db1c7;padding:2px 6px;border-radius:2px 6px 2px 6px;font-size:12px}.tmo-cb .row .mini:hover{background:rgba(255,255,255,.1);color:#f6e6bd}",
      ".tmo-cb .cds .cd.k{border:1px solid currentColor;background:rgba(0,0,0,.25)}",
      ".tmo-cb .tag{font:700 9px Cinzel,Georgia,serif;letter-spacing:.12em;padding:2px 6px;border-radius:2px 6px 2px 6px;background:#17395a;color:#9db1c7}.tmo-cb .row.inimigo .tag{background:#5a1f2a;color:#ffb3bf}.tmo-cb .row.aliado .tag{background:#1d4a38;color:#a7f0cb}",
      ".tmo-cb .nota{flex:1 1 100%;order:6;font-size:11px;color:#9db1c7}.tmo-cb .nota input{width:100%;box-sizing:border-box}",
      ".tmo-cb .best .chip{display:inline-flex;gap:6px;align-items:center}.tmo-cb .best .chip b{color:inherit}",
      "@media (prefers-reduced-motion:no-preference){.tmo-cb .row{animation:tmo-lis .25s ease both}.tmo-cb .row.vez{animation:tmo-lis .25s ease both,tmo-vez 2.4s ease-in-out infinite}@keyframes tmo-vez{0%,100%{box-shadow:0 0 0 0 rgba(216,180,106,0)}50%{box-shadow:0 0 14px 0 rgba(216,180,106,.35)}}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  function chipsDe(rotulo, itens, atual, aoEscolher, extraCls){
    var w=E("div","chips"); if(rotulo) w.appendChild(E("em",null,rotulo));
    itens.forEach(function(o){
      var b=E("button","chip"+(extraCls?" "+extraCls:"")+(String(o.v)===String(atual)?" on":""),o.t); b.type="button"; b.setAttribute("aria-pressed", String(o.v)===String(atual)?"true":"false");
      if(o.titulo) b.title=o.titulo; if(o.cor){ b.style.color=o.cor; if(String(o.v)===String(atual)){ b.style.background=o.cor; b.style.color="#06121f"; } }
      b.onclick=function(){ aoEscolher(o.v); }; w.appendChild(b);
    });
    return w;
  }
  function corpoCombate(body){
    cssCombate(); cssCombate2();
    var C=cliente, sc=E("div","tmo-rol tmo-cb v2"); sc.id="tmo-cb"; body.appendChild(sc);
    var ini, mo;
    function carrega(){ ini=JSON.parse(JSON.stringify(C.ini||{ ativa:false, rodada:1, turno:0, itens:[] })); if(!Array.isArray(ini.itens)) ini.itens=[]; mo=motor(ini); }
    carrega();
    function fichaDe(it){ return mo.fichaDe(it); } function barra(it,c){ return mo.barra(it,c); } function tem(it,c){ return mo.tem(it,c); } function vivo(it){ return mo.vivo(it); } function tiraCond(it,ci){ mo.tiraCond(it,ci); }
    // tira da seleção quem saiu da ordem
    function limpaSel(){ Object.keys(cbSel).forEach(function(k){ if(!ini.itens.some(function(i){ return i.id===k; })) delete cbSel[k]; }); }
    // grava a ordem e redesenha só o que depende dela (o painel de ações e o formulário ficam como estão)
    function salva(){ var a=document.activeElement; if(a && lista.contains(a) && a.tagName==="INPUT" && a.type!=="checkbox") a.blur(); limpaSel(); C.setIni(ini); carrega(); pintaCab(); pintaLista(); pintaSel(); }
    // o aviso repinta o painel; por isso sai depois que a ação foi salva (senão a mudança local se perde)
    var filaFala=[];
    function fala(txt){ filaFala.push(txt); if(filaFala.length===1) setTimeout(function(){ var l=filaFala; filaFala=[]; l.forEach(function(x){ C.aviso(x); dlog(x); if(cbFala && C.falar) C.falar(x, true); }); },0); }
    function falaTudo(l){ (l||[]).forEach(fala); }
    function aplicaDano(it,txt){
      var r=rolaTxt(txt); var qtd=r?r.total:0, partes=[];
      if(qtd>0){ var g=mo.danoBarra(it,qtd,cbModo); partes.push(qtd+(cbTipo!=="fis"?" de "+TD[cbTipo].nome.toLowerCase():"")+(r.det!==String(qtd)?" ("+r.det+")":"")+" → "+(g.pa?"−"+g.pa+" PA ":"")+(g.pv?"−"+g.pv+" PV":"")); }
      if(cbTipo!=="fis" && cbLv>0){ var e=efeitoEm(it,cbTipo,cbLv); if(e) partes.push(e); }
      if(!partes.length) return false;
      fala(it.nome+": "+partes.join(" · ")+(!vivo(it)?" — caiu!":"")); avisaRef(it, "Mestre: "+partes.join(" · ")); return true;
    }
    function aplicaCura(it,txt){
      var r=rolaTxt(txt); if(!r || r.total<=0) return false;
      var campo=cbModo==="pa" && tem(it,"pa") ? "pa" : "pv"; var a=barra(it,campo).v; if(a==null) return false;
      var hemo=(it.conds||[]).some(function(c){ return subsAtivos(c).indexOf("hemotoxina")>=0; }), qtd=hemo ? Math.floor(r.total/2) : r.total;
      mo.mexe(it,campo,qtd); var g=barra(it,campo).v-a;
      var tc="+"+g+" "+campo.toUpperCase()+(hemo?" (Hemotoxina: metade)":"")+(g<qtd?" (até o máximo)":""); fala(it.nome+": "+tc); avisaRef(it, "Mestre: "+tc); return true;
    }
    function avanca(){
      var n=ini.itens.length; if(!n) return;
      var fim=mo.fimTurno(ini.itens[ini.turno]); falaTudo(fim); avisaRef(ini.itens[ini.turno], fim);
      var virou=false;
      for(var k=0;k<n;k++){ ini.turno=(ini.turno+1)%n; if(ini.turno===0){ ini.rodada++; virou=true; } if(vivo(ini.itens[ini.turno])) break; }
      var ti=mo.tique(ini.itens[ini.turno]); falaTudo(ti); avisaRef(ini.itens[ini.turno], ti); salva();
      if(virou && ini.auto!==false && C.tempoOp) C.tempoOp("turno", { ini:true });
    }
    function volta(){ var n=ini.itens.length; if(!n) return; ini.turno=(ini.turno-1+n)%n; if(ini.turno===n-1 && ini.rodada>1) ini.rodada--; salva(); }
    function ordena(){ var at=ini.itens[ini.turno]&&ini.itens[ini.turno].id; ini.itens.sort(function(a,b){ return b.valor-a.valor; }); var k=ini.itens.findIndex(function(i){ return i.id===at; }); ini.turno=k>=0?k:0; }
    function mover(de,para){
      if(de===para || de<0 || para<0 || de>=ini.itens.length || para>=ini.itens.length) return;
      var at=ini.itens[ini.turno]&&ini.itens[ini.turno].id, x=ini.itens.splice(de,1)[0]; ini.itens.splice(para,0,x);
      var k=ini.itens.findIndex(function(i){ return i.id===at; }); ini.turno=k>=0?k:0; salva();
    }
    function alvos(){ return ini.itens.filter(function(i){ return cbSel[i.id]; }); }
    function emLote(fn, vazio){
      var l=alvos(); if(!l.length){ C.aviso(vazio||"Marque quem recebe: clique no cartão (ou na caixinha) ou use os atalhos de Marcar."); piscaAlvos(); return; }
      var ok=false; l.forEach(function(it){ if(fn(it)) ok=true; }); if(ok) salva();
    }
    function fimDeCombate(){
      var semPA=ini.itens.filter(function(it){ return it.ref && (it.conds||[]).some(function(c){ return subsAtivos(c).indexOf("derretimento")>=0; }) && barra(it,"pa").v===0; }).map(function(it){ return it.ref; });
      ini.ativa=false; ini.rodada=1; ini.turno=0;
      ini.itens.forEach(function(it){ it.cds={}; for(var i=(it.conds||[]).length-1;i>=0;i--){ var c=it.conds[i]; if(c.k || c.r>0) tiraCond(it,i); } });
      if(C.cfg.travarCombate!==false) C.travar("todos",false);
      salva(); if(C.tempoOp) C.tempoOp("fim", semPA.length ? { semPA:semPA } : null);
      fala("Fim de combate — PA e parry restaurados, condições de combate encerradas."+(semPA.length?" Armadura derretida (não volta): "+semPA.map(function(id){ var f=C.fichas.filter(function(x){ return x.id===id; })[0]; return f?(f.personagem||f.nome):id; }).join(", ")+".":""));
    }
    function lado(it){ return it.tipo==="jogador"?"jogador":(it.eq==="aliado"?"aliado":"inimigo"); }
    function atacar(it, modelo, a){
      var l=alvos().filter(function(x){ return x.id!==it.id; });
      if(!l.length){ C.aviso("Marque o alvo do ataque de "+it.nome+" (clique no cartão do alvo)."); piscaAlvos(); return; }
      l.forEach(function(alvo){
        var r=rolaTxt(a.formula), q=r?r.total:0, partes=[];
        // a rolagem vai para o chat: pública (todos veem) ou secreta (só o mestre), conforme a criatura
        if(r && C.enviarRolagem) C.enviarRolagem({ label:it.nome+" — "+a.nome+" em "+alvo.nome, total:q, detail:a.formula+(r.det!==String(q)?" ("+r.det+")":""), veredito:a.tipo!=="fis" ? TD[a.tipo].nome : "Dano", secreta:modelo.rol!=="pub" });
        if(q>0){ var g=mo.danoBarra(alvo,q,"auto"); partes.push(q+(a.tipo!=="fis"?" de "+TD[a.tipo].nome.toLowerCase():"")+(r.det!==String(q)?" ("+r.det+")":"")+" → "+(g.pa?"−"+g.pa+" PA ":"")+(g.pv?"−"+g.pv+" PV":"")); }
        if(a.tipo!=="fis" && a.ap>0){ var e=efeitoEm(alvo,a.tipo,a.ap,{ sub:modelo.subs||[], esc:modelo.cat||0 }); if(e) partes.push(e); }
        var txt=it.nome+" usa "+a.nome+" em "+alvo.nome+": "+partes.join(" · ")+(!vivo(alvo)?" — caiu!":"");
        fala(txt); if(alvo.ref) C.acao("aviso",[alvo.ref],{ txt:it.nome+" — "+a.nome+": "+partes.join(" · ") });
      });
      salva();
    }
    function usarHab(it, modelo, hi){
      var h=(modelo.habs||[])[hi]; if(!h) return;
      var s=String(h.rec||"").toUpperCase(), n=parseInt((s.match(/\d+/)||["1"])[0],10)||1, cd=/DIA|SEMAN/.test(s) ? 99 : (/TURNO|RODAD/.test(s) ? n : 0);
      it.cds=it.cds||{}; if(cd>0) it.cds[hi]=cd;
      fala(it.nome+" usa "+h.nome+(h.desc?": "+h.desc:"")); salva();
    }
    function marca(id, v){ if(v) cbSel[id]=true; else delete cbSel[id]; pintaSel(); }
    function confirma(b, txt, fn){ var orig=b.textContent; b.onclick=function(){ if(b.dataset.c){ b.dataset.c=""; b.textContent=orig; b.classList.remove("cf"); fn(); return; } b.dataset.c="1"; b.textContent=txt; b.classList.add("cf"); setTimeout(function(){ if(b.isConnected && b.dataset.c){ b.dataset.c=""; b.textContent=orig; b.classList.remove("cf"); } },3500); }; }

    // ===== estrutura fixa =====
    var cab=E("div","cbh"); sc.appendChild(cab);
    var barraOp=E("div","cbs"); sc.appendChild(barraOp);
    var grade=E("div","cbg"), esq=E("div","cbl"), dir=E("div","cbr"); grade.appendChild(esq); grade.appendChild(dir); sc.appendChild(grade);
    var lh=E("div","lh"), lhT=E("h6",null,"Ordem de iniciativa"), lhN=E("span"); lh.appendChild(lhT); lh.appendChild(lhN); esq.appendChild(lh);
    var lista=E("div","lst"); esq.appendChild(lista);
    var rod=E("div","btns"); esq.appendChild(rod);

    // ===== cabeçalho =====
    function pintaCab(){
      cab.textContent="";
      var vez=ini.ativa && ini.itens[ini.turno];
      var hl=E("div","hl"), rd=E("div","rd"); rd.appendChild(E("small",null,ini.ativa?"Rodada":"Combate")); rd.appendChild(E("b",null,ini.ativa?String(ini.rodada):"—")); hl.appendChild(rd);
      var hi=E("div","hi"); hi.appendChild(E("h5",null,ini.ativa ? "Combate em andamento" : "Combate parado"));
      hi.appendChild(E("span",null, vez ? "Vez de "+vez.nome : (ini.itens.length ? ini.itens.length+" na ordem · inicie quando todos estiverem prontos" : "Adicione os jogadores e os inimigos para começar")));
      hl.appendChild(hi); cab.appendChild(hl);
      var hb=E("div","hb");
      if(ini.ativa){
        var bp=E("button","tmo-bt s","◀"); bp.type="button"; bp.title="Voltar a vez (não desfaz dano)"; bp.setAttribute("aria-label","Turno anterior"); bp.onclick=volta; hb.appendChild(bp);
        var bn=E("button","tmo-bt grd","Próximo turno ▶"); bn.type="button"; bn.title="Encerra a vez atual e passa para o próximo da ordem"; bn.onclick=avanca; hb.appendChild(bn);
        var bf=E("button","tmo-bt d","Fim de combate"); bf.type="button"; bf.title="Encerra o combate: restaura PA e parry de todos e tira as condições de combate"; confirma(bf,"Confirmar fim",fimDeCombate); hb.appendChild(bf);
      } else {
        var bi=E("button","tmo-bt grd","Iniciar combate"); bi.type="button";
        bi.onclick=function(){ if(!ini.itens.length){ C.aviso("Adicione quem vai lutar antes de iniciar."); return; } ini.ativa=true; ini.rodada=1; ordena(); ini.turno=0; if(C.cfg.travarCombate!==false) C.travar("todos",true); falaTudo(mo.tique(ini.itens[0])); salva(); };
        hb.appendChild(bi);
      }
      cab.appendChild(hb);
    }
    // ===== barra de opções (montada uma vez) =====
    (function(){
      var bo=E("button","tmo-bt s p","Ordenar"); bo.type="button"; bo.title="Ordena por iniciativa"; bo.onclick=function(){ ordena(); salva(); }; barraOp.appendChild(bo);
      var br=E("button","tmo-bt s p","Rolar ini dos NPCs"); br.type="button"; br.title="d20 + bônus de cada NPC"; br.onclick=function(){ ini.itens.forEach(function(it){ if(!it.ref){ it.valor=d(20)+(it.bi||0); } }); ordena(); salva(); }; barraOp.appendChild(br);
      var bj=E("button","tmo-bt s p","+ Jogadores"); bj.type="button"; bj.title="Põe na ordem todos os jogadores da mesa";
      bj.onclick=function(){ var n=0; C.fichas.forEach(function(fi){ if(!ini.itens.some(function(i){ return i.ref===fi.id; }) && ini.itens.length<40){ ini.itens.push({ id:"p"+fi.id, nome:fi.personagem||fi.nome, valor:0, tipo:"jogador", ref:fi.id, conds:[] }); n++; } }); if(!n){ C.aviso(C.fichas.length ? "Todos os jogadores já estão na ordem." : "Nenhum jogador na mesa ainda."); return; } salva(); };
      barraOp.appendChild(bj);
      function opc(txt, val, fn, dica){ var l=E("label","op"), ck=E("input"); ck.type="checkbox"; ck.checked=val; ck.onchange=function(){ fn(ck.checked); }; if(dica) l.title=dica; l.appendChild(ck); l.appendChild(document.createTextNode(txt)); return l; }
      barraOp.appendChild(opc("Rodada fechada passa o turno do relógio", ini.auto!==false, function(v){ ini.auto=v; salva(); }, "Quando a ordem dá a volta, o relógio da mesa passa o turno: as habilidades das fichas recarregam"));
      barraOp.appendChild(opc("Travar fichas no combate", C.cfg.travarCombate!==false, function(v){ C.cfg.travarCombate=v; salvar(C.cfg); }, "Os jogadores não editam a ficha enquanto o combate está ativo"));
      barraOp.appendChild(opc("Anunciar no chat", cbFala, function(v){ cbFala=v; }, "Dano, cura e condições aparecem no chat da mesa"));
    })();

    // ===== ordem de iniciativa =====
    var drag=null;
    function pintaLista(){
      lista.textContent="";
      lhN.textContent=ini.itens.length+" / 40";
      ini.itens.forEach(function(it,i){
        var ld=lado(it), f=fichaDe(it), naVez=ini.ativa && i===ini.turno;
        var r=E("div","row card "+ld+(naVez?" vez":"")+(!vivo(it)?" morto":"")); r.dataset.id=it.id;
        r.title="Clique no cartão para marcar ou desmarcar como alvo";
        // clicar no cartão (fora de botões e campos) marca/desmarca
        r.addEventListener("click", function(e){ if(e.target.closest("button,input,select,textarea,label,a,.al")) return; marca(it.id, !cbSel[it.id]); });
        var top=E("div","ct");
        var al=E("span","al","⠿"); al.title="Arraste para reordenar"; al.onmousedown=function(){ r.draggable=true; }; top.appendChild(al);
        var sl=E("input","sl"); sl.type="checkbox"; sl.setAttribute("aria-label","Marcar "+it.nome); sl.onchange=function(){ marca(it.id, sl.checked); }; top.appendChild(sl);
        var modelo=it.mod ? (C.bestiario||[]).filter(function(b){ return b.id===it.mod; })[0] : null;
        var av=E("span","av"), img=f && f.retrato ? C.imagem(f.retrato) : (modelo && modelo.img ? modelo.img : null);
        if(img) av.style.backgroundImage="url("+img+")"; else av.textContent=(it.nome||"?").trim().charAt(0).toUpperCase();
        top.appendChild(av);
        var nm=E("div","nm"); nm.appendChild(E("b",null,it.nome));
        if(modelo) nm.appendChild(E("span","tag ct2",CATEGORIAS[modelo.cat]||""));
        nm.appendChild(E("span","tag",ld==="jogador"?"Jogador":ld==="aliado"?"Aliado":"Inimigo"));
        if(naVez) nm.appendChild(E("span","tag vz","▶ na vez"));
        if(!vivo(it)) nm.appendChild(E("span","tag mt","caído"));
        top.appendChild(nm);
        var iv=E("label","iv"); iv.appendChild(E("small",null,"Ini"));
        var v=E("input"); v.type="number"; v.value=it.valor; v.title="Iniciativa (Enter grava)"; v.setAttribute("aria-label","Iniciativa de "+it.nome);
        v.onchange=function(){ it.valor=parseInt(v.value,10)||0; salva(); }; v.onkeydown=function(e){ if(e.key==="Enter") v.blur(); };
        iv.appendChild(v); top.appendChild(iv);
        var mn=E("div","mn");
        var up=E("button","mini","▲"); up.type="button"; up.title="Subir"; up.setAttribute("aria-label","Subir "+it.nome); up.disabled=i===0; up.onclick=function(){ mover(i,i-1); }; mn.appendChild(up);
        var dn=E("button","mini","▼"); dn.type="button"; dn.title="Descer"; dn.setAttribute("aria-label","Descer "+it.nome); dn.disabled=i===ini.itens.length-1; dn.onclick=function(){ mover(i,i+1); }; mn.appendChild(dn);
        if(!f && it.pvMax){ var vb2=E("button","mini"+(it.vis?" on":""),it.vis?"👁":"◌"); vb2.type="button"; vb2.title=it.vis?"Os jogadores veem uma barra de vida aproximada (clique para esconder)":"Mostrar aos jogadores uma barra de vida aproximada"; vb2.setAttribute("aria-label",(it.vis?"Esconder":"Mostrar")+" a vida de "+it.nome+" aos jogadores"); vb2.onclick=function(){ it.vis=!it.vis; salva(); }; mn.appendChild(vb2); }
        if(!f){ var dp=E("button","mini","⧉"); dp.type="button"; dp.title="Duplicar"; dp.setAttribute("aria-label","Duplicar "+it.nome); dp.onclick=function(){ if(ini.itens.length>=40){ C.aviso("A ordem já tem 40."); return; } var c=JSON.parse(JSON.stringify(it)); c.id=novoId(); c.conds=[]; c.pv=c.pvMax; c.pa=c.paMax; var base=it.nome.replace(/\s\d+$/,""); c.nome=base+" "+(ini.itens.filter(function(x){ return x.nome.replace(/\s\d+$/,"")===base; }).length+1); ini.itens.splice(i+1,0,c); salva(); }; mn.appendChild(dp); }
        var x=E("button","tmo-q","×"); x.type="button"; x.title="Tirar da ordem"; x.setAttribute("aria-label","Remover "+it.nome); x.onclick=function(){ ini.itens.splice(i,1); delete cbSel[it.id]; if(ini.turno>=ini.itens.length) ini.turno=0; else if(i<ini.turno) ini.turno--; salva(); }; mn.appendChild(x);
        top.appendChild(mn); r.appendChild(top);
        var vit=E("div","vit");
        [["pv",barra(it,"pv")],["pa",barra(it,"pa")]].forEach(function(b){
          if(b[1].v==null) return;
          var w=E("div","vb "+b[0]); w.appendChild(E("em",null,b[0].toUpperCase()));
          var bb=E("div","tmo-bar "+b[0]), fi=E("i"); fi.style.width=(b[1].m>0?Math.max(0,Math.min(100,b[1].v/b[1].m*100)):0)+"%"; bb.appendChild(fi); w.appendChild(bb);
          w.appendChild(E("span",null,b[1].v+(b[1].m!=null?" / "+b[1].m:""))); vit.appendChild(w);
        });
        if(f && f.frio!=null){ var wf=E("div","vb fr"); wf.appendChild(E("em",null,"Frio")); wf.appendChild(E("span",null,String(f.frio))); vit.appendChild(wf); }
        r.appendChild(vit);
        if(it.conds && it.conds.length){
          var cw=E("div","cds");
          it.conds.forEach(function(c,ci){
            var ch=E("span","cd"+(c.k?" k":""));
            if(c.k){
              ch.style.setProperty("--cor", TD_COR[c.k]);
              ch.appendChild(E("i",null,TD_ICO[c.k]));
              ch.appendChild(E("b",null,c.n+" Lv."+(c.lv||1)));
              ch.appendChild(E("span",null,apDe(c)+" aplic. · "+c.r+" turno"+(c.r===1?"":"s")+" · "+(c.dado||"")+(TD[c.k].mult>1?" ×"+TD[c.k].mult:"")));
              var sa=subsAtivos(c), sp=(c.sub||[]).filter(function(s){ return sa.indexOf(s)<0 && SUB[s] && SUB[s].el===c.k; });
              ch.title=TD[c.k].cond+" — "+TD[c.k].extra+(sa.length?"\nSub-efeitos ativos:\n"+sa.map(function(s){ return "• "+SUB[s].nome+": "+subTxt(s,c.esc); }).join("\n"):"")+(sp.length?"\nAtivam na 3ª aplicação: "+sp.map(function(s){ return SUB[s].nome; }).join(", "):"");
              if(c.ef) ch.appendChild(E("em","ef",c.ef));
              if(sa.length) ch.appendChild(E("em","sb","+ "+sa.map(function(s){ return SUB[s].nome; }).join(", ")));
            } else { ch.appendChild(E("b",null,c.n)); ch.appendChild(E("span",null,(c.r>0?c.r+" turno"+(c.r===1?"":"s"):"até remover")+(c.d>0?" · −"+c.d+" PV":""))); }
            var cx=E("button",null,"×"); cx.type="button"; cx.title="Remover "+c.n; cx.setAttribute("aria-label","Remover condição "+c.n+" de "+it.nome); cx.onclick=function(){ tiraCond(it,ci); salva(); }; ch.appendChild(cx); cw.appendChild(ch);
          });
          r.appendChild(cw);
        }
        if(modelo && ((modelo.ataques||[]).length || (modelo.habs||[]).length)){
          var mw=E("div","mod");
          (modelo.ataques||[]).forEach(function(a){
            var b=E("button","atk"); b.type="button";
            if(a.tipo!=="fis"){ b.style.setProperty("--cor",TD_COR[a.tipo]); }
            b.appendChild(E("i",null,a.tipo!=="fis"?TD_ICO[a.tipo]:"⚔")); b.appendChild(E("b",null,a.nome)); b.appendChild(E("span",null,a.formula+(a.tipo!=="fis"&&a.ap?" · +"+a.ap+" aplic.":"")+(a.alc?" · "+a.alc:"")));
            b.title="Ataca os alvos marcados: rola "+a.formula+(a.tipo!=="fis"?" de "+TD[a.tipo].nome.toLowerCase()+(a.ap?" e soma "+a.ap+" aplicação(ões) de "+TD[a.tipo].cond:""):"");
            b.onclick=function(){ atacar(it, modelo, a); }; mw.appendChild(b);
          });
          (modelo.habs||[]).forEach(function(h,hi){
            var cd=it.cds&&it.cds[hi]||0, b=E("button","hab"+(cd>0?" rc":"")); b.type="button";
            b.appendChild(E("i",null,"✦")); b.appendChild(E("b",null,h.nome)); b.appendChild(E("span",null,cd>0 ? (cd>=99?"usada neste combate":"recarga: "+cd+" turno"+(cd===1?"":"s")) : (h.rec||"livre")));
            b.title=(h.desc||h.nome)+(h.rec?" · recarga "+h.rec:""); b.disabled=cd>0;
            b.onclick=function(){ usarHab(it, modelo, hi); }; mw.appendChild(b);
          });
          r.appendChild(mw);
        }
        var ac=E("div","acd");
        var qv=E("input","qv"); qv.type="text"; qv.placeholder="valor"; qv.title="Enter = dano · Shift+Enter = cura (vazio usa o valor do painel de ações)"; qv.setAttribute("aria-label","Dano ou cura rápido em "+it.nome);
        var uso=function(cura){ var t=qv.value.trim()||cbVal; if(cura ? aplicaCura(it,t) : aplicaDano(it,t)) salva(); };
        qv.onkeydown=function(e){ if(e.key==="Enter"){ uso(e.shiftKey); } };
        var b1=E("button","tmo-bt d p","Dano"); b1.type="button"; b1.onclick=function(){ uso(false); };
        var b2=E("button","tmo-bt s p","Cura"); b2.type="button"; b2.onclick=function(){ uso(true); };
        var b3=E("button","tmo-bt s p","Condição"); b3.type="button"; b3.title="Aplica a condição escolhida no painel de ações só neste"; b3.onclick=function(){ if(cbTipo==="fis"||cbLv<1){ C.aviso("Escolha um tipo elemental e as aplicações no painel de ações."); return; } var e=efeitoEm(it,cbTipo,cbLv); if(e){ fala(it.nome+": "+e); salva(); } };
        ac.appendChild(qv); ac.appendChild(b1); ac.appendChild(b2); ac.appendChild(b3);
        if(!f){ var ni=E("input","nt"); ni.type="text"; ni.maxLength=120; ni.placeholder="anotação (fraqueza, ataque, loot…)"; ni.value=it.nota||""; ni.setAttribute("aria-label","Anotação de "+it.nome); ni.onchange=function(){ it.nota=ni.value.slice(0,120); salva(); }; ac.appendChild(ni); }
        r.appendChild(ac);
        r.ondragstart=function(e){ drag=it.id; r.classList.add("arr"); try{ e.dataTransfer.effectAllowed="move"; e.dataTransfer.setData("text/plain",it.id); }catch(er){} };
        r.ondragend=function(){ r.draggable=false; r.classList.remove("arr"); drag=null; };
        r.ondragover=function(e){ if(drag){ e.preventDefault(); r.classList.add("alvo"); } };
        r.ondragleave=function(){ r.classList.remove("alvo"); };
        r.ondrop=function(e){ e.preventDefault(); r.classList.remove("alvo"); var de=ini.itens.findIndex(function(z){ return z.id===drag; }); drag=null; if(de>=0) mover(de,i); };
        lista.appendChild(r);
      });
      if(!ini.itens.length) lista.appendChild(E("div","vz","Ninguém na ordem ainda. Use “+ Jogadores” e adicione inimigos no painel ao lado."));
    }
    (function(){
      var bcu=E("button","tmo-bt s p","Curar NPCs"); bcu.type="button"; bcu.title="PV e PA de todos os NPCs voltam ao máximo"; bcu.onclick=function(){ ini.itens.forEach(function(it){ if(it.pvMax!=null) it.pv=it.pvMax; if(it.paMax!=null) it.pa=it.paMax; }); salva(); };
      var bmo=E("button","tmo-bt s p","Remover caídos"); bmo.type="button"; bmo.title="Tira da lista os NPCs com PV 0"; bmo.onclick=function(){ var at=ini.itens[ini.turno]&&ini.itens[ini.turno].id; ini.itens=ini.itens.filter(function(it){ return it.tipo==="jogador" || vivo(it); }); var k=ini.itens.findIndex(function(z){ return z.id===at; }); ini.turno=k>=0?k:0; salva(); };
      var bzr=E("button","tmo-bt s p","Zerar combate"); bzr.type="button"; bzr.title="Remove todos os NPCs, tira as condições e volta a rodada 1";
      confirma(bzr,"Confirmar",function(){ ini.itens=ini.itens.filter(function(it){ return it.tipo==="jogador"; }); ini.itens.forEach(function(it){ it.conds=[]; }); ini.rodada=1; ini.turno=0; ini.ativa=false; cbSel={}; salva(); });
      [bcu,bmo,bzr].forEach(function(b){ rod.appendChild(b); });
    })();

    // ===== painel de ações (montado uma vez; só os estados mudam) =====
    var ap=E("div","sec acoes"); dir.appendChild(ap);
    var apH=E("div","aph"); apH.appendChild(E("h6",null,"Ações")); var apN=E("span","apn"); apH.appendChild(apN); ap.appendChild(apH);
    var alv=E("div","alv"); ap.appendChild(alv);
    function piscaAlvos(){ alv.classList.remove("pisca"); void alv.offsetWidth; alv.classList.add("pisca"); }
    var sel=E("div","chips"); sel.appendChild(E("em",null,"Marcar"));
    [["todos","Todos"],["inimigo","Inimigos"],["jogador","Jogadores"],["aliado","Aliados"],["nenhum","Limpar"]].forEach(function(o){
      var b=E("button","chip",o[1]); b.type="button";
      b.title=o[0]==="nenhum" ? "Desmarca todos" : "Marca só "+o[1].toLowerCase()+" (desmarca o resto)";
      b.onclick=function(){ cbSel={}; if(o[0]!=="nenhum") ini.itens.forEach(function(it){ if(o[0]==="todos"||o[0]===lado(it)) cbSel[it.id]=true; }); pintaSel(); };
      sel.appendChild(b);
    }); ap.appendChild(sel);
    var lin=E("div","chips vl"); var vi=E("input","val"); vi.type="text"; vi.value=cbVal; vi.placeholder="12 ou 2d8+3"; vi.setAttribute("aria-label","Valor ou dados de dano e cura"); vi.title="Número ou dados (2d8+3). Enter aplica dano; Shift+Enter cura.";
    vi.oninput=function(){ cbVal=vi.value; };
    vi.onkeydown=function(e){ if(e.key==="Enter"){ cbVal=vi.value; emLote(function(it){ return e.shiftKey ? aplicaCura(it,cbVal) : aplicaDano(it,cbVal); }); } };
    lin.appendChild(E("em",null,"Valor")); lin.appendChild(vi); ap.appendChild(lin);
    // grupo de escolha única que só troca a marcação (sem redesenhar nada)
    function grupo(rotulo, itens, getV, setV, cls){
      var w=E("div","chips"); if(rotulo) w.appendChild(E("em",null,rotulo));
      var bs=itens.map(function(o){
        var b=E("button","chip"+(cls?" "+cls:""),o.t); b.type="button"; b.dataset.v=String(o.v); if(o.titulo) b.title=o.titulo;
        b.onclick=function(){ setV(o.v); w._pinta(); pintaAcoes(); }; w.appendChild(b); return { b:b, o:o };
      });
      w._pinta=function(){ var at=String(getV()); bs.forEach(function(x){ var on=String(x.o.v)===at; x.b.classList.toggle("on",on); x.b.setAttribute("aria-pressed",on?"true":"false"); if(x.o.cor){ x.b.style.color=on?"#06121f":x.o.cor; x.b.style.background=on?x.o.cor:""; } }); };
      return w;
    }
    var gBarra=grupo("Barra",[{v:"auto",t:"PA → PV",titulo:"O PA absorve primeiro; o resto vai para o PV"},{v:"pv",t:"PV",titulo:"Direto no PV"},{v:"pa",t:"PA",titulo:"Só no PA"}],function(){ return cbModo; },function(v){ cbModo=v; });
    var gTipo=grupo("Tipo",[{v:"fis",t:TD_ICO.fis+" Físico",cor:TD_COR.fis}].concat(TD_ORDEM.map(function(k){ return { v:k, t:TD_ICO[k]+" "+TD[k].nome, cor:TD_COR[k] }; })),function(){ return cbTipo; },function(v){ cbTipo=v; if(v==="fis") cbLv=0; else if(!cbLv) cbLv=1; },"t");
    var gAp=grupo("Aplicações",[{v:0,t:"só dano",titulo:"Aplica só o dano, sem condição"},{v:1,t:"+1"},{v:2,t:"+2"},{v:3,t:"+3"},{v:6,t:"+6"}],function(){ return cbLv; },function(v){ cbLv=v; });
    ap.appendChild(gBarra); ap.appendChild(gTipo); ap.appendChild(gAp);
    var info=E("div","inf"); ap.appendChild(info);
    var bt=E("div","btns");
    var bd=E("button","tmo-bt d p","Dano"); bd.type="button"; bd.onclick=function(){ emLote(function(it){ return aplicaDano(it,cbVal); }); };
    var bc=E("button","tmo-bt s p","Cura"); bc.type="button"; bc.onclick=function(){ emLote(function(it){ return aplicaCura(it,cbVal); }); };
    var be=E("button","tmo-bt s p","Só condição"); be.type="button"; be.title="Aplica a condição do tipo escolhido, sem dano"; be.onclick=function(){ if(cbTipo==="fis"||cbLv<1){ C.aviso("Escolha um tipo elemental e as aplicações."); return; } emLote(function(it){ var e=efeitoEm(it,cbTipo,cbLv); if(e) fala(it.nome+": "+e); return !!e; }); };
    var bl=E("button","tmo-bt s p","Limpar condições"); bl.type="button"; bl.title="Tira todas as condições dos marcados"; bl.onclick=function(){ emLote(function(it){ if(!(it.conds||[]).length) return false; for(var i=it.conds.length-1;i>=0;i--) tiraCond(it,i); C.aviso(it.nome+": condições removidas."); return true; }); };
    [bd,bc,be,bl].forEach(function(b){ bt.appendChild(b); }); ap.appendChild(bt);
    var cl=E("div","chips"); cl.appendChild(E("em",null,"Condição livre"));
    var cs=E("select"); cs.setAttribute("aria-label","Condição livre"); CONDS.forEach(function(n){ var o=E("option",null,n); o.value=n; if(n===cbCond) o.selected=true; cs.appendChild(o); }); cs.onchange=function(){ cbCond=cs.value; };
    var cr=E("input"); cr.type="number"; cr.min="0"; cr.max="99"; cr.value=String(cbRod); cr.title="Turnos (0 = até remover)"; cr.setAttribute("aria-label","Turnos da condição livre"); cr.oninput=function(){ cbRod=Math.max(0,Math.min(99,parseInt(cr.value,10)||0)); };
    var ca=E("button","chip","+ aplicar"); ca.type="button"; ca.onclick=function(){ emLote(function(it){ it.conds=(it.conds||[]).filter(function(c){ return c.n!==cbCond; }); if(it.conds.length>=8){ C.aviso(it.nome+" já tem 8 condições."); return false; } it.conds.push({ n:cbCond, r:cbRod, d:0 }); fala(it.nome+": "+cbCond+(cbRod?" por "+cbRod+" turno(s)":" até remover")); return true; }); };
    cl.appendChild(cs); cl.appendChild(E("em",null,"turnos")); cl.appendChild(cr); cl.appendChild(ca); ap.appendChild(cl);
    function pintaAcoes(){
      gBarra._pinta(); gTipo._pinta(); gAp._pinta();
      gAp.style.display = cbTipo==="fis" ? "none" : "";
      info.textContent=""; info.style.display = cbTipo==="fis" ? "none" : "";
      if(cbTipo!=="fis"){
        var tt=TD[cbTipo]; info.style.setProperty("--cor", TD_COR[cbTipo]);
        info.appendChild(E("b",null,TD_ICO[cbTipo]+" "+tt.nome+" — "+tt.cond));
        var tb=E("div","niv");
        [0,1,2].forEach(function(i){ var c=E("div","nv"); c.appendChild(E("small",null,"Lv."+(i+1)+" · "+LIMIARES[i]+" aplic.")); c.appendChild(E("strong",null,tt.dados[i]+(tt.mult>1?" ×"+tt.mult:""))); c.appendChild(E("small",null,(i+1)+" turno"+(i?"s":""))); tb.appendChild(c); });
        info.appendChild(tb); info.appendChild(E("span",null,"Efeito extra: "+tt.extra+". Cada aplicação soma; o nível sobe com 3 e 6 aplicações e a duração volta ao nível."));
      }
      be.disabled = cbTipo==="fis" || cbLv<1;
    }
    function pintaSel(){
      limpaSel();
      var l=alvos(), n=l.length;
      apN.textContent = n ? n+" marcado"+(n>1?"s":"") : "";
      alv.textContent="";
      if(n){ l.forEach(function(it){ var c=E("span","alc "+lado(it)); c.appendChild(document.createTextNode(it.nome)); var x=E("button",null,"×"); x.type="button"; x.title="Desmarcar "+it.nome; x.setAttribute("aria-label","Desmarcar "+it.nome); x.onclick=function(){ marca(it.id,false); }; c.appendChild(x); alv.appendChild(c); }); }
      else alv.appendChild(E("span","alz","Nenhum alvo marcado — clique nos cartões ou use Marcar."));
      bd.textContent="Dano"+(n?" · "+n:""); bc.textContent="Cura"+(n?" · "+n:"");
      [].forEach.call(lista.querySelectorAll(".row.card"), function(r){ var on=!!cbSel[r.dataset.id]; r.classList.toggle("sel",on); var ck=r.querySelector(".sl"); if(ck) ck.checked=on; });
    }

    // ===== novo inimigo / aliado =====
    var nv=E("div","sec"); nv.appendChild(E("h6",null,"Novo inimigo ou aliado")); dir.appendChild(nv);
    function campo(ph,k,larg,tipo,rot){ var i=E("input"); i.type=tipo||"number"; i.placeholder=ph; i.value=cbForm[k]; i.style.width=larg; i.setAttribute("aria-label",rot||ph); i.oninput=function(){ cbForm[k]=i.value; }; return i; }
    var l1=E("div","add"); var nmI=campo("Nome (ex.: Goblin)","nome","auto","text","Nome do NPC"); nmI.style.flex="1"; nmI.style.minWidth="0"; l1.appendChild(nmI); l1.appendChild(campo("Qtd","qtd","58px","number","Quantidade")); nv.appendChild(l1);
    var l2=E("div","add");
    l2.appendChild(campo("PV","pv","70px","number","PV máximo")); l2.appendChild(campo("PA","pa","70px","number","PA máximo")); l2.appendChild(campo("Ini (vazio = d20)","ini","120px","number","Iniciativa")); l2.appendChild(campo("+Ini","bi","62px","number","Bônus de iniciativa")); nv.appendChild(l2);
    var gLado=grupo("Lado",[{v:"inimigo",t:"Inimigo"},{v:"aliado",t:"Aliado"}],function(){ return cbForm.eq; },function(v){ cbForm.eq=v; });
    nv.appendChild(gLado);
    function modeloAtual(){ var pv=parseInt(cbForm.pv,10), pa=parseInt(cbForm.pa,10); return { nome:cbForm.nome.trim().slice(0,40), pv:pv>0?pv:null, pa:pa>0?pa:null, bi:parseInt(cbForm.bi,10)||0, eq:cbForm.eq }; }
    function criaNpcs(m,qtd){
      if(!m.nome){ C.aviso("Dê um nome ao NPC."); if(!m.id) nmI.focus(); return; }
      qtd=Math.max(1,Math.min(20,qtd|0||1));
      if(ini.itens.length>=40){ C.aviso("A ordem já tem 40."); return; }
      var base=m.nome.replace(/\s\d+$/,""), ja=ini.itens.filter(function(x){ return x.nome===base || x.nome.replace(/\s\d+$/,"")===base; }).length;
      for(var q=0;q<qtd && ini.itens.length<40;q++){
        var nome=(qtd>1||ja>0) ? base+" "+(ja+q+1) : base;
        var ivv=parseInt(cbForm.ini,10);
        ini.itens.push({ id:novoId(), nome:nome.slice(0,40), valor:(isFinite(ivv) && !m.id)?ivv:(d(20)+(m.bi||0)), tipo:"npc", eq:m.eq||m.lado||"inimigo", bi:m.bi||0, ref:null, pv:m.pv, pvMax:m.pv, pa:m.pa, paMax:m.pa, conds:[], nota:"", mod:m.id||null, cds:{} });
      }
      if(ini.ativa){ var at=ini.itens[ini.turno]&&ini.itens[ini.turno].id; ini.itens.sort(function(a,b){ return b.valor-a.valor; }); var kk=ini.itens.findIndex(function(z){ return z.id===at; }); ini.turno=kk>=0?kk:0; }
      salva();
    }
    var l3=E("div","btns");
    var ba=E("button","tmo-bt p","Adicionar"); ba.type="button"; ba.onclick=function(){ criaNpcs(modeloAtual(), parseInt(cbForm.qtd,10)||1); };
    var bsv=E("button","tmo-bt s p","Salvar no bestiário"); bsv.type="button"; bsv.title="Guarda no Bestiário da mesa (lá dá para pôr ataques, habilidades e sub-efeitos)"; bsv.onclick=function(){ var m=modeloAtual(); if(!m.nome){ C.aviso("Dê um nome à criatura."); return; } C.bestOp({ k:"add", b:{ nome:m.nome, pv:m.pv, pa:m.pa, bi:m.bi, lado:m.eq } }); C.aviso("Salvo no bestiário: "+m.nome); };
    l3.appendChild(ba); l3.appendChild(bsv); nv.appendChild(l3);
    nmI.onkeydown=function(e){ if(e.key==="Enter") ba.onclick(); };
    var mods=E("div","chips best"); nv.appendChild(mods);
    function pintaModelos(){
      mods.textContent=""; var bs=C.bestiario||[], bl2=bestiario(); mods.style.display=(bs.length||bl2.length)?"":"none";
      if(bs.length){
        mods.appendChild(E("em",null,"Do bestiário"));
        bs.forEach(function(m){ var ch=E("button","chip"); ch.type="button"; ch.title="Põe "+(parseInt(cbForm.qtd,10)||1)+"× "+m.nome+" na ordem"+(m.pv?" · PV "+m.pv:"")+(m.pa?" · PA "+m.pa:""); ch.appendChild(E("b",null,m.nome)); ch.onclick=function(){ criaNpcs({ id:m.id, nome:m.nome, pv:m.pv, pa:m.pa, bi:m.bi, eq:m.lado }, parseInt(cbForm.qtd,10)||1); }; mods.appendChild(ch); });
      }
      if(!bl2.length) return;
      mods.appendChild(E("em",null,"Modelos deste aparelho"));
      bl2.forEach(function(m){
        var ch=E("button","chip"); ch.type="button"; ch.title="Adiciona "+(parseInt(cbForm.qtd,10)||1)+"× "+m.nome+(m.pv?" · PV "+m.pv:"")+(m.pa?" · PA "+m.pa:"");
        ch.appendChild(E("b",null,m.nome)); var xx=E("span",null,"×"); xx.title="Apagar modelo"; xx.setAttribute("aria-label","Apagar modelo "+m.nome);
        xx.onclick=function(e){ e.stopPropagation(); salvaBest(bestiario().filter(function(z){ return z.nome!==m.nome; })); pintaModelos(); }; ch.appendChild(xx);
        ch.onclick=function(){ criaNpcs(m, parseInt(cbForm.qtd,10)||1); }; mods.appendChild(ch);
      });
    }
    dir.appendChild(E("div","tmo-sis","Dica: clique no cartão para marcar como alvo. Jogadores definem a própria iniciativa com /ini 14 no chat. As condições rolam o dano no começo da vez de quem sofre e a duração cai no fim da vez dele; fora do combate, o Passar turno do relógio faz as condições andarem um turno."));

    pintaCab(); pintaLista(); pintaAcoes(); gLado._pinta(); pintaSel(); pintaModelos();
    var sigBest=JSON.stringify(C.bestiario||[]);
    // mudanças que chegam do servidor (fichas, ordem): atualiza no lugar, sem recriar o painel
    var pendente=false;
    // adiado um instante: um clique pode mexer numa ficha (e o painel repintar) no meio da ação, antes de salvar a ordem
    var tAt=null;
    sc._atualiza=function(){ if(!tAt) tAt=setTimeout(function(){ tAt=null; if(sc.isConnected) atualizaJa(); },0); };
    function atualizaJa(){
      carrega(); pintaCab();
      var sb2=JSON.stringify(C.bestiario||[]); if(sb2!==sigBest){ sigBest=sb2; pintaModelos(); }
      var a=document.activeElement;
      if(a && lista.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)){ if(!pendente){ pendente=true; a.addEventListener("blur", function(){ setTimeout(function(){ if(pendente && sc.isConnected){ pendente=false; carrega(); pintaLista(); pintaSel(); } },0); }, { once:true }); } }
      else { pendente=false; pintaLista(); }
      pintaSel();
    }
  }
  function cssCombate2(){
    if($("tmo-cb3")) return;
    var s=document.createElement("style"); s.id="tmo-cb3";
    s.textContent=[
      ".tmo-cb.v2{display:flex;flex-direction:column;gap:14px;padding-bottom:22px}",
      ".tmo-cb.v2 .cbh{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:16px 18px;border:1px solid #b98f47;border-radius:2px 20px 2px 20px;background:linear-gradient(110deg,rgba(27,68,104,.85),rgba(13,33,54,.85));box-shadow:inset 0 0 0 1px rgba(246,230,189,.06)}",
      ".tmo-cb.v2 .hl{display:flex;align-items:center;gap:16px;min-width:0}",
      ".tmo-cb.v2 .rd{width:74px;height:74px;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#0d2136;background:linear-gradient(135deg,#f6e6bd,#c9993f);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}",
      ".tmo-cb.v2 .rd small{font:700 7.5px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;margin-top:6px}.tmo-cb.v2 .rd b{font:700 22px Cinzel,Georgia,serif;line-height:1}",
      ".tmo-cb.v2 .hi h5{margin:0;font:700 16px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#f6e6bd}.tmo-cb.v2 .hi span{display:block;margin-top:4px;color:#c9d6e4;font-size:13px}",
      ".tmo-cb.v2 .hb{display:flex;gap:8px;flex-wrap:wrap}.tmo-cb.v2 .tmo-bt.grd{padding:12px 20px;font-size:12px;color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);border-color:#b98f47}.tmo-cb.v2 .tmo-bt.grd:hover{filter:brightness(1.07)}",
      ".tmo-cb.v2 .cbs{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.tmo-cb.v2 .op{display:inline-flex;align-items:center;gap:7px;font-size:12px;color:#c9d6e4;padding:6px 10px;border:1px solid #2c4a6b;border-radius:2px 10px 2px 10px;background:rgba(6,18,31,.5);cursor:pointer}.tmo-cb.v2 .op input{accent-color:#d8b46a;margin:0}",
      ".tmo-cb.v2 .cbg{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(300px,1fr);gap:16px;align-items:start}@media (max-width:1180px){.tmo-cb.v2 .cbg{grid-template-columns:1fr}}",
      ".tmo-cb.v2 .cbr{position:sticky;top:0;display:flex;flex-direction:column;gap:12px}",
      ".tmo-cb.v2 .lh{display:flex;align-items:baseline;justify-content:space-between;margin:0 2px 6px}.tmo-cb.v2 .lh h6{margin:0;font:700 11px Cinzel,Georgia,serif;letter-spacing:.18em;text-transform:uppercase;color:#d8b46a}.tmo-cb.v2 .lh span{font-size:11px;color:#7f97b0}",
      ".tmo-cb.v2 .row.card{display:flex;flex-direction:column;gap:9px;margin:0 0 10px;padding:12px 14px;background:linear-gradient(180deg,rgba(23,57,90,.6),rgba(6,18,31,.6));border:1px solid #2c4a6b;border-left:4px solid #2c4a6b;border-radius:2px 16px 2px 16px}",
      ".tmo-cb.v2 .row.card{align-items:stretch;justify-content:flex-start}.tmo-cb.v2 .row.card>*{width:auto;max-width:none;flex:none}",
      ".tmo-cb.v2 .tmo-bar{position:relative;height:9px;background:#06121f;border:1px solid #2c4a6b;border-radius:5px;overflow:hidden}.tmo-cb.v2 .tmo-bar i{position:absolute;left:0;top:0;bottom:0;display:block;background:linear-gradient(90deg,#a32a3c,#ff6b7f);transition:width .4s ease}.tmo-cb.v2 .tmo-bar.pa i{background:linear-gradient(90deg,#2b6fa8,#7fd0ff)}",
      ".tmo-cb.v2 .row.card.sel{background:linear-gradient(180deg,rgba(43,82,120,.75),rgba(13,33,54,.7));border-color:#4f7aa5}",
      ".tmo-cb.v2 .row.card.vez{border-color:#d8b46a;box-shadow:0 0 0 1px rgba(216,180,106,.5),0 0 22px rgba(216,180,106,.22)}",
      ".tmo-cb.v2 .ct{display:flex;align-items:center;gap:10px;min-width:0}",
      ".tmo-cb.v2 .av{width:40px;height:40px;flex:none;display:grid;place-items:center;border-radius:2px 12px 2px 12px;border:1px solid #b98f47;background:#0d2136 center/cover no-repeat;font:700 16px Cinzel,Georgia,serif;color:#f6e6bd}",
      ".tmo-cb.v2 .row.inimigo .av{border-color:#c0364b}.tmo-cb.v2 .row.aliado .av{border-color:#6fd6a0}.tmo-cb.v2 .row.jogador .av{border-color:#4fb4e8}",
      ".tmo-cb.v2 .nm{flex:1;min-width:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.tmo-cb.v2 .nm b{font:700 14px Cinzel,Georgia,serif;letter-spacing:.06em;color:#f6e6bd}.tmo-cb.v2 .tag.vz{background:linear-gradient(180deg,#f6e6bd,#d8b46a);color:#0d2136}",
      ".tmo-cb.v2 .iv{display:flex;flex-direction:column;align-items:center;gap:2px}.tmo-cb.v2 .iv small{font:700 8px Cinzel,Georgia,serif;letter-spacing:.16em;color:#9db1c7;text-transform:uppercase}.tmo-cb.v2 .iv input{width:52px;text-align:center;padding:5px 4px}",
      ".tmo-cb.v2 .mn{display:flex;align-items:center;gap:2px}",
      ".tmo-cb.v2 .vit{display:grid;grid-template-columns:1fr 1fr auto;gap:8px 14px;align-items:center}.tmo-cb.v2 .vb{display:flex;align-items:center;gap:8px;font-size:12px;color:#e9eef5}.tmo-cb.v2 .vb em{font:700 9px Cinzel,Georgia,serif;letter-spacing:.14em;font-style:normal;color:#9db1c7;width:20px}.tmo-cb.v2 .vb .tmo-bar{flex:1;height:9px}.tmo-cb.v2 .vb span{min-width:62px;text-align:right;font:700 12px Saira,sans-serif}.tmo-cb.v2 .vb.fr{color:#7fd0ff}.tmo-cb.v2 .vb.fr em{width:auto}",
      ".tmo-cb.v2 .cds{display:flex;flex-wrap:wrap;gap:6px}.tmo-cb.v2 .cd{display:inline-flex;align-items:center;gap:6px;padding:4px 6px 4px 8px;font-size:11.5px;color:#e9eef5;background:rgba(6,18,31,.7);border:1px solid #2c4a6b;border-radius:2px 10px 2px 10px}",
      ".tmo-cb.v2 .cd.k{border-color:var(--cor);box-shadow:inset 3px 0 0 var(--cor)}.tmo-cb.v2 .cd i{font-style:normal}.tmo-cb.v2 .cd b{color:var(--cor,#f6e6bd);font:700 11px Cinzel,Georgia,serif;letter-spacing:.06em}.tmo-cb.v2 .cd span{color:#9db1c7}.tmo-cb.v2 .cd em.ef{font-style:normal;font-weight:700;color:#ffe066}",
      ".tmo-cb.v2 .cd button{all:unset;cursor:pointer;padding:0 4px;color:#9db1c7;border-radius:4px}.tmo-cb.v2 .cd button:hover{color:#ff9aa8;background:rgba(255,255,255,.08)}",
      ".tmo-cb.v2 .acd{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.tmo-cb.v2 .acd .qv{width:78px!important}.tmo-cb.v2 .acd .nt{flex:1;min-width:150px;font-size:12px}",
      ".tmo-cb.v2 .acoes{border-color:#b98f47}.tmo-cb.v2 .alv{display:flex;flex-wrap:wrap;gap:5px;min-height:24px}.tmo-cb.v2 .alc{padding:3px 9px;font-size:11.5px;border-radius:2px 8px 2px 8px;background:#17395a;color:#e9eef5;border-left:3px solid #4fb4e8}.tmo-cb.v2 .alc.inimigo{border-left-color:#c0364b}.tmo-cb.v2 .alc.aliado{border-left-color:#6fd6a0}.tmo-cb.v2 .alz{font-size:12px;color:#7f97b0}",
      ".tmo-cb.v2 .inf{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:1px solid var(--cor);border-radius:2px 12px 2px 12px;background:rgba(6,18,31,.6)}.tmo-cb.v2 .inf>b{font:700 12px Cinzel,Georgia,serif;letter-spacing:.1em;color:var(--cor)}.tmo-cb.v2 .inf>span{font-size:11.5px;color:#c9d6e4;line-height:1.45}",
      ".tmo-cb.v2 .niv{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.tmo-cb.v2 .nv{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;background:rgba(23,57,90,.5);border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px}.tmo-cb.v2 .nv small{font-size:10px;color:#9db1c7}.tmo-cb.v2 .nv strong{font:700 13px Saira,sans-serif;color:#f6e6bd}",
      ".tmo-cb.v2 select{background:#06121f;color:#e9eef5;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;padding:5px 8px;font:12px Saira,sans-serif}",
      ".tmo-cb.v2 .add{display:flex;gap:6px;flex-wrap:wrap;margin:0}",
      ".tmo-cb.v2 .row,.tmo-cb.v2 .row.vez{animation:none}.tmo-cb.v2 .row.card{cursor:pointer;transition:background .18s,border-color .18s,box-shadow .2s}.tmo-cb.v2 .row.card:hover{border-color:#4f7aa5}.tmo-cb.v2 .row.card input,.tmo-cb.v2 .row.card button{cursor:auto}.tmo-cb.v2 .row.card button{cursor:pointer}",
      ".tmo-cb.v2 .row.card.sel{box-shadow:inset 0 0 0 1px #7fb6e8}.tmo-cb.v2 .row.card.sel .av{box-shadow:0 0 0 2px #7fd0ff}",
      ".tmo-cb.v2 .tag.mt{background:#3a1018;color:#ff9aa8}.tmo-cb.v2 .mini[disabled]{opacity:.3;cursor:default}",
      ".tmo-cb.v2 .aph{display:flex;align-items:baseline;justify-content:space-between}.tmo-cb.v2 .aph h6{margin:0;font:700 10.5px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#d8b46a}.tmo-cb.v2 .apn{font:700 10px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#7fd0ff}",
      ".tmo-cb.v2 .alc{display:inline-flex;align-items:center;gap:4px}.tmo-cb.v2 .alc button{all:unset;cursor:pointer;padding:0 3px;color:#9db1c7;border-radius:3px}.tmo-cb.v2 .alc button:hover{color:#ff9aa8;background:rgba(255,255,255,.1)}",
      ".tmo-cb.v2 .alv.pisca{animation:tmo-pisca .7s ease 2}@keyframes tmo-pisca{50%{background:rgba(216,180,106,.18);box-shadow:0 0 0 1px #d8b46a}}",
      ".tmo-cb.v2 .tmo-bt.cf{background:#7a2230!important;color:#ffe0e4!important;border-color:#c0364b!important}.tmo-cb.v2 .tmo-bt[disabled]{opacity:.45;cursor:default}",
      ".tmo-cb.v2 .mod{display:flex;flex-wrap:wrap;gap:6px}.tmo-cb.v2 .atk,.tmo-cb.v2 .hab{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:5px 10px 5px 8px;font-size:11.5px;color:#e9eef5;background:rgba(6,18,31,.7);border:1px solid var(--cor,#b98f47);border-radius:2px 10px 2px 10px;transition:background .15s,transform .12s}",
      ".tmo-cb.v2 .atk:hover,.tmo-cb.v2 .hab:hover:not([disabled]){background:rgba(216,180,106,.16);transform:translateY(-1px)}.tmo-cb.v2 .atk i,.tmo-cb.v2 .hab i{font-style:normal}.tmo-cb.v2 .atk b,.tmo-cb.v2 .hab b{font:700 11px Cinzel,Georgia,serif;letter-spacing:.06em;color:var(--cor,#f6e6bd)}.tmo-cb.v2 .atk span,.tmo-cb.v2 .hab span{color:#9db1c7}",
      ".tmo-cb.v2 .hab{--cor:#9b8cff}.tmo-cb.v2 .hab.rc,.tmo-cb.v2 .hab[disabled]{opacity:.55;cursor:default}.tmo-cb.v2 .cd em.sb{font-style:normal;color:#ffb36b;font-size:11px}.tmo-cb.v2 .tag.ct2{background:#3a2f12;color:#f6e6bd}.tmo-cb.v2 .mini.on{color:#7fd0ff}",
      ".tmo-cb.v2 .vz{padding:22px;text-align:center;color:#9db1c7;border:1px dashed #2c4a6b;border-radius:2px 14px 2px 14px}"
    ].join("\n");
    document.head.appendChild(s);
  }

  // ---------- mostrar aos jogadores ----------
  function comprime(arq, cb){
    var fr=new FileReader();
    fr.onload=function(){
      var im=new Image();
      im.onload=function(){
        var k=Math.min(1, 1600/Math.max(im.width, im.height)), cv=document.createElement("canvas");
        cv.width=Math.max(1,Math.round(im.width*k)); cv.height=Math.max(1,Math.round(im.height*k));
        var cx=cv.getContext("2d"); cx.fillStyle="#fff"; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(im,0,0,cv.width,cv.height);
        cb(cv.toDataURL("image/jpeg",0.85));
      };
      im.onerror=function(){ cb(null); }; im.src=fr.result;
    };
    fr.onerror=function(){ cb(null); }; fr.readAsDataURL(arq);
  }
  function corpoMostrar(body){
    var C=cliente, pai=E("div","tmo-rol tmo-mo"); pai.id="tmo-mo"; body.appendChild(pai);
    pai.appendChild(cabecalho("mostrar","Mostrar aos jogadores","Mapas, retratos, pistas e textos na tela de todos — e a mesa tática que todos acompanham."));
    var sc=E("div","tmo-sec"); pai.appendChild(sc);
    sc.appendChild(E("h5",null,"Mesa tática compartilhada"));
    var lbT=E("label","tmo-ck"), ckT=E("input"); ckT.type="checkbox"; ckT.checked=!!C.tatica.on;
    ckT.onchange=function(){ C.ligarTatica(ckT.checked); };
    lbT.appendChild(ckT); lbT.appendChild(document.createTextNode(" Todos veem a minha mesa tática")); sc.appendChild(lbT);
    sc.appendChild(E("p",null,"Ligado: o mapa tático (imagem, grade e tokens) fica igual para todos e acompanha o que você mexer, mesmo enquanto edita a ficha de alguém. Os jogadores só acompanham. Desligado: cada ficha usa o seu."));
    sc=E("div","tmo-sec"); pai.appendChild(sc);
    sc.appendChild(E("h5",null,"Mostrar na tela de todos"));
    sc.appendChild(E("p",null,"Abre uma imagem (mapa, retrato de NPC, pista) e/ou um texto na tela de todos os jogadores. Eles fecham com um clique."));
    var ti=E("input"); ti.type="text"; ti.maxLength=80; ti.placeholder="Título (opcional)"; sc.appendChild(ti);
    var tx=E("textarea"); tx.maxLength=2000; tx.placeholder="Texto para ler (opcional)"; sc.appendChild(tx);
    var img=null, pv=E("img","pv"); pv.style.display="none";
    var lbl=E("label","tmo-bt s","Escolher imagem…"); lbl.style.display="inline-block";
    var fi=E("input"); fi.type="file"; fi.accept="image/*"; fi.style.display="none"; lbl.appendChild(fi); sc.appendChild(lbl); sc.appendChild(pv);
    fi.onchange=function(){ if(!fi.files[0]) return; comprime(fi.files[0], function(u){ img=u; if(u){ pv.src=u; pv.style.display="block"; } else C.aviso("Não consegui ler essa imagem."); }); };
    var st=E("div","tmo-sis"); var bt=E("button","tmo-bt","Mostrar a todos"); bt.style.display="block"; bt.style.marginTop="12px";
    bt.onclick=function(){
      if(!img && !tx.value.trim()){ st.textContent="Escolha uma imagem ou escreva um texto."; return; }
      if(img){ if(!C.mostrarImagem(img, ti.value, tx.value)){ st.textContent="Não deu para enviar a imagem."; return; } }
      else C.mostrarTexto(ti.value, tx.value);
      st.textContent="Enviado."; tx.value=""; ti.value=""; img=null; pv.style.display="none"; fi.value="";
    };
    sc.appendChild(bt); sc.appendChild(st);
  }
  var mostrando=null;
  function aoMostrar(m){
    var o=$("tmo-o"); if(!o) return; mostrando=m; desenhaMostrar(); o.style.display="flex"; bipe("rolagem");
  }
  function desenhaMostrar(){
    var o=$("tmo-o"), m=mostrando; if(!o || !m) return;
    o.textContent=""; var cx=E("div","cx"); cx.onclick=function(e){ e.stopPropagation(); };
    if(m.titulo) cx.appendChild(E("h3",null,m.titulo));
    if(m.hash){ var u=cliente.imagem(m.hash); if(u){ var im=E("img"); im.src=u; im.alt=m.titulo||"Imagem do mestre"; cx.appendChild(im); } else cx.appendChild(E("p",null,"Carregando imagem…")); }
    if(m.texto) cx.appendChild(E("p",null,m.texto));
    cx.appendChild(E("small",null,"Clique fora ou pressione Esc para fechar"));
    o.appendChild(cx);
  }
  function fechaMostrar(){ mostrando=null; var o=$("tmo-o"); if(o){ o.style.display="none"; o.textContent=""; } }

  // ---------- ficha travada ----------
  function aoTrava(v){
    document.body.classList.toggle("tm-travada", !!v);
    var l=$("tmo-l"); if(l){ l.style.display=v?"block":"none"; }
  }

  // ---------- convite e teste de conexão ----------
  // (copiar() fica uma só, lá no Diário — antes havia duas com o mesmo nome)
  function textoConvite(){
    var ends=(host && host.enderecos)||[], a=ends.filter(function(x){ return x.radmin; })[0] || ends[0];
    var ip = a ? a.ip+":"+host.porta : "(endereço do mestre)";
    return "Mesa de Fabulas: Terra-Mar\n1) Abra o Radmin VPN e entre na rede do grupo.\n2) No app: botão Online > Conexão > Entrar.\nEndereço: "+ip+"\nCódigo: "+(host ? host.codigo : (cliente.cfg.codigo||""))+"\n";
  }
  function linhaRes(ok, txt){ return "<div><span class='"+(ok?"ok":"no")+"'>"+(ok?"✔":"✖")+"</span> "+txt+"</div>"; }
  function regraFirewall(porta){ return 'netsh advfirewall firewall add rule name="Fabulas Terra-Mar" dir=in action=allow protocol=TCP localport='+porta+' profile=any'; }
  async function testarMestre(box, btn){
    var d=ponte(), porta=host ? host.porta : (cliente.cfg.porta||8787), h="";
    box.innerHTML="Testando…"; btn.disabled=true;
    try{
      var r = d && d.testarPorta ? await d.testarPorta(porta) : [];
      var rad=r.filter(function(x){ return x.radmin; });
      h+=linhaRes(rad.length>0, rad.length ? "Radmin VPN detectado neste PC ("+esc(rad[0].ip)+")" : "Radmin VPN <b>não</b> encontrado neste PC. Abra o Radmin VPN e entre na rede.");
      r.forEach(function(x){ h+=linhaRes(x.ok, "Porta "+porta+" "+(x.ok?"responde":"não responde")+" em "+esc(x.ip)+(x.radmin?" (Radmin)":"")+(x.ok?" · "+x.ms+" ms":"")); });
      h+=linhaRes(cliente.estado==="online", cliente.estado==="online" ? "Você está conectado à própria mesa"+(cliente.latencia!=null ? " · "+cliente.latencia+" ms" : "") : "Mesa sem conexão");
      h+="<div style='margin-top:6px;color:#c9d6e4'>Este teste roda no seu PC e <b>não enxerga o firewall do Windows</b>. Se um jogador não conseguir entrar mesmo com tudo ✔, libere a porta: abra o Prompt de Comando <b>como administrador</b> e rode:<code>"+esc(regraFirewall(porta))+"</code></div>";
    }catch(e){ h="Não foi possível testar: "+esc(e.message||e); }
    box.innerHTML=h; btn.disabled=false;
  }
  function sondar(url, ms){
    return new Promise(function(res){
      var t0=Date.now(), w, fim=false;
      var acaba=function(ok){ if(fim) return; fim=true; try{ w.close(); }catch(e){} res({ ok:ok, ms:Date.now()-t0 }); };
      try{ w=new root.WebSocket(url); }catch(e){ return res({ ok:false, ms:0, invalido:true }); }
      w.onopen=function(){ acaba(true); }; w.onerror=function(){ acaba(false); }; w.onclose=function(){ acaba(false); };
      setTimeout(function(){ acaba(false); }, ms||5000);
    });
  }
  async function testarJogador(box, btn, url){
    var h="", d=ponte();
    box.innerHTML="Testando…"; btn.disabled=true;
    var u=cliente._t.normalizaUrl(url);
    if(!u){ box.innerHTML="<div class='no'>Digite o endereço do mestre (ex.: 26.12.34.56:8787).</div>"; btn.disabled=false; return; }
    try{
      var rede = d && d.redeLocal ? await d.redeLocal() : null;
      if(rede){ var rad=rede.enderecos.filter(function(x){ return x.radmin; }); h+=linhaRes(rad.length>0, rad.length ? "Radmin VPN detectado neste PC ("+esc(rad[0].ip)+")" : "Radmin VPN <b>não</b> encontrado neste PC. Abra o Radmin VPN e entre na rede do grupo."); }
      var r=await sondar(u, 5000);
      if(r.invalido) h+=linhaRes(false,"Endereço inválido.");
      else if(r.ok) h+=linhaRes(true,"Mesa encontrada em "+esc(url)+" · "+r.ms+" ms. É só entrar com o código.");
      else h+=linhaRes(false,"Não consegui falar com "+esc(url)+".")+"<div style='color:#c9d6e4;margin-top:4px'>Confira: (1) o mestre abriu a mesa; (2) vocês dois estão na mesma rede do Radmin VPN; (3) o endereço e a porta estão certos; (4) o mestre liberou o firewall do Windows (ele tem o botão Testar conexão com o comando).</div>";
    }catch(e){ h="Erro no teste."; }
    box.innerHTML=h; btn.disabled=false;
  }
  function blocoBackup(sc){
    var C=cliente, sec=E("div","cx"); sc.appendChild(sec);
    sec.appendChild(E("label",null,"Segurança da mesa"));
    sec.appendChild(E("small",null,"O app guarda uma cópia por dia (últimos 7 dias) e uma extra antes de cada restauração."));
    var lin=E("div","lin");
    var bf=E("button","tmo-bt s p","Abrir pasta da mesa"); bf.onclick=async function(){ var d=ponte(); if(d&&d.abrirPastaMesa){ var r=await d.abrirPastaMesa(); if(r && !r.ok) C.aviso("Não consegui abrir a pasta: "+r.erro); } else C.aviso("Pasta: "+((C.backups&&C.backups.pasta)||"Fichas/mesa")); };
    var bb=E("button","tmo-bt s p","Fazer backup agora"); bb.onclick=function(){ C.backupAgora(); };
    lin.appendChild(bf); lin.appendChild(bb); sec.appendChild(lin);
    var lista=E("div"); sec.appendChild(lista);
    if(!C.backups){ C.pedirBackups(); lista.appendChild(E("small",null,"Carregando cópias…")); return; }
    if(!C.backups.lista.length) lista.appendChild(E("small",null,"Nenhuma cópia ainda."));
    C.backups.lista.forEach(function(n){
      var r=E("div","bk"); r.appendChild(E("span",null,n.replace(/^antes-/,"antes de restaurar · ")));
      var b=E("button","tmo-bt s p","Restaurar");
      b.onclick=function(){ if(b.dataset.c){ C.restaurar(n); b.textContent="…"; } else { b.dataset.c="1"; b.textContent="Confirmar"; b.className="tmo-bt d p"; setTimeout(function(){ b.dataset.c=""; b.textContent="Restaurar"; b.className="tmo-bt s p"; },4000); } };
      r.appendChild(b); lista.appendChild(r);
    });
  }

  // ---------- montagem ----------
  function pintar(forca){
    if(!cliente || !$("tmo-b")) return;
    var C=cliente;
    pintaDock(); pintaIni(); pintaRail();
    if(!aberto){ var pp=$("tmo-p"); pp.classList.remove("grande"); document.body.classList.remove("tmo-pm-on"); grande=false; if(pp.className==="on"){ pp.className="fecha"; setTimeout(function(){ if(!aberto && pp.className==="fecha") pp.className=""; },240); } else if(pp.className!=="fecha") pp.className=""; return; }
    if(grande && !ehMestreOnline()){ grande=false; document.body.classList.remove("tmo-pm-on"); aba="chat"; }
    $("tmo-p").className="on"+(grande?" grande":""); pintaCab();
    if(C.papel!=="mestre" && (aba==="jogadores"||aba==="combate"||aba==="mostrar"||aba==="deuses"||aba==="classes"||aba==="bestiario"||aba==="recompensas"||aba==="diario"||aba==="clima"||EM_BREVE[aba])) aba="chat";
    // no painel pequeno do mestre ficam só Chat, Meu combate, Jogadores, Músicas e Conexão
    if(!grande && (aba==="combate"||aba==="mostrar"||aba==="deuses"||aba==="classes"||aba==="bestiario"||aba==="recompensas"||aba==="diario"||aba==="clima"||EM_BREVE[aba])) aba="jogadores";
    if(grande && aba==="rapido") aba="jogadores";
    if(C.estado!=="online" && (aba==="rapido"||aba==="musica")) aba="chat";
    if(C.estado!=="online" && !C.papel && aba!=="conexao"){ aba="conexao"; forca=true; }
    var body=$("tmo-body");
    if(aba==="jogadores"){ if(forca || !$("tmo-lista") || (grande !== !!$("tmo-gp"))){ body.textContent=""; if(grande) corpoGrupo(body); else corpoJogadores(body); pintaAbas(); } else atualizaJog(); return; }
    if(aba==="combate"){
      var sg=JSON.stringify(C.ini)+"|"+C.fichas.length+"|"+C.fichas.map(function(f){ return f.pv+"/"+f.pa+"/"+f.pvMax+"/"+f.paMax+"/"+JSON.stringify(f.st||null); }).join(",")+"|"+JSON.stringify(C.bestiario||[]).length, at=document.activeElement;
      if(forca || !$("tmo-cb")){ body.textContent=""; corpoCombate(body); sigCb=sg; pintaAbas(); }
      else if(sg!==sigCb){ sigCb=sg; var cbx=$("tmo-cb"); if(cbx._atualiza) cbx._atualiza(); }
      return;
    }
    if(aba==="rapido"){ if(forca || !$("tmo-rp")){ body.textContent=""; root.__terramarRapido.corpo(body); pintaAbas(); } return; }
    if(aba==="clima"){ if(forca || !$("tmo-cl2")){ body.textContent=""; root.__terramarClima.corpo(body); pintaAbas(); } return; }
    if(aba==="musica"){ if(forca || !$("tmo-mu")){ body.textContent=""; if(grande) body.appendChild(cabecalho("musica","Músicas da mesa","YouTube, Spotify ou arquivo de áudio — toca em sincronia para todos. Volume e silêncio valem só para você.")); root.__terramarMusica.corpo(body); pintaAbas(); } return; }
    if(aba==="classes"){
      var cl=$("tmo-cl"), sg2=JSON.stringify(cliente.classes||[]), foco2=document.activeElement;
      if(forca || !cl || (cl.dataset.sig!==sg2 && !(foco2 && cl.contains(foco2) && /^(INPUT|TEXTAREA)$/.test(foco2.tagName)))){ body.textContent=""; corpoClasses(body); pintaAbas(); }
      return;
    }
    if(aba==="deuses"){
      var dv=$("tmo-dv"), sgD=JSON.stringify(cliente.deuses||[]), foco=document.activeElement;
      if(forca || !dv || (dv.dataset.sig!==sgD && !(foco && dv.contains(foco) && /^(INPUT|TEXTAREA)$/.test(foco.tagName)))){ body.textContent=""; corpoDeuses(body); pintaAbas(); }
      return;
    }
    if(aba==="mostrar"){ if(forca || !$("tmo-mo")){ body.textContent=""; corpoMostrar(body); pintaAbas(); } return; }
    if(aba==="diario"){
      var dgx=$("tmo-dg"), sgd=sigDg(), fd=document.activeElement;
      var busc = dgx && fd && dgx.contains(fd) && fd.type==="search";
      var digD = dgx && fd && dgx.contains(fd) && /^(INPUT|TEXTAREA|SELECT)$/.test(fd.tagName) && fd.type!=="checkbox" && !busc;
      // digitando uma nota ou o resumo: só a lista se atualiza (o campo não perde o que está escrito)
      if(!forca && dgx && dgx.dataset.sig!==sgd && digD && dgEdit==null && dgx._lista && !fd.closest(".dgls")){ dgx._lista(); dgx.dataset.sig=sgd; return; }
      if(forca || !dgx || (dgx.dataset.sig!==sgd && !digD && dgEdit==null)){
        var rolY=forca ? 0 : body.scrollTop, cur=busc ? [fd.selectionStart, fd.selectionEnd] : null;
        body.textContent=""; corpoDiario(body); pintaAbas(); if(rolY) body.scrollTop=rolY;
        if(cur){ var nb=document.querySelector('#tmo-dg [aria-label="Buscar no diário"]'); if(nb){ nb.focus(); try{ nb.setSelectionRange(cur[0],cur[1]); }catch(e){} } }
      }
      return;
    }
    if(aba==="recompensas"){
      var rcx=$("tmo-rc"), sgr=sigRc(), fr=document.activeElement;
      var digitando = rcx && fr && rcx.contains(fr) && /^(INPUT|TEXTAREA|SELECT)$/.test(fr.tagName) && fr.type!=="search" && fr.type!=="checkbox";
      if(forca || !rcx || (rcx.dataset.sig!==sgr && !rcEdit && !digitando && !(rcAba==="loja" && rcLojaSuja))){ body.textContent=""; corpoRecompensas(body); pintaAbas(); }
      return;
    }
    if(aba==="bestiario"){
      var bsx=$("tmo-bs"), sgb=JSON.stringify(cliente.bestiario||[])+"|"+(bsEdit?1:0), fb=document.activeElement;
      if(forca || !bsx || (bsx.dataset.sig!==sgb && !bsEdit && !(fb && bsx.contains(fb) && /^(INPUT|TEXTAREA|SELECT)$/.test(fb.tagName) && fb.type!=="search"))){ body.textContent=""; corpoBestiario(body); pintaAbas(); }
      return;
    }
    if(EM_BREVE[aba]){ if(forca || !$("tmo-eb-"+aba)){ body.textContent=""; corpoEmBreve(body, aba); pintaAbas(); } return; }
    if(aba==="chat"){ if(forca || !feedEl || !feedEl.isConnected){ body.textContent=""; corpoChat(body); pintaAbas(); } return; }
    // conexão: só reconstrói quando algo relevante mudou e a pessoa não está digitando
    var sig=[C.estado,C.erro,C.papel,!!host,ocupado,C.cfg.som,C.cfg.url,C.fichas.length].join("|");
    var ativo=document.activeElement;
    if(!forca && sig===sigConexao) return;
    if(!forca && ativo && body.contains(ativo) && ativo.tagName==="INPUT" && ativo.type!=="checkbox") return;
    sigConexao=sig; feedEl=null; inputEl=null; body.textContent=""; corpoConexao(body); pintaAbas();
  }
  function alternar(){
    aberto=!aberto;
    if(aberto){ if(cliente.estado!=="online") aba="conexao"; else if(aba==="conexao" && !sigConexao) aba="chat"; if(aba==="chat"){ naoLidas=0; var tt=$("tmo-t"); if(tt) [].slice.call(tt.querySelectorAll(".tmo-m")).forEach(function(x){ x.remove(); }); } }
    pintar(true);
  }
  function montar(){
    var b=E("button"); b.id="tmo-b"; b.setAttribute("aria-label","Abrir a mesa online"); document.body.appendChild(b);
    var p=E("div"); p.id="tmo-p"; p.setAttribute("role","dialog"); p.setAttribute("aria-label","Mesa online");
    var hd=E("div","tmo-hd"), ti=E("div","tmo-ti"); ti.appendChild(E("b",null,"Fabulas · Mesa")); var st=E("span"); st.id="tmo-st"; ti.appendChild(st); hd.appendChild(ti);
    var fx=E("button","tmo-fx","×"); fx.title="Fechar"; fx.onclick=function(){ if(grande) fecharPainelMestre(); else alternar(); }; hd.appendChild(fx); p.appendChild(hd);
    var tabs=E("div","tmo-tabs"); tabs.id="tmo-tabs"; p.appendChild(tabs);
    var body=E("div","tmo-body"); body.id="tmo-body"; p.appendChild(body);
    document.body.appendChild(p);
    var n=E("div"); n.id="tmo-n"; document.body.appendChild(n);
    var rl=E("div"); rl.id="tmo-r"; rl.setAttribute("role","navigation"); rl.setAttribute("aria-label","Trocar de ficha de jogador"); document.body.appendChild(rl);
    var t=E("div"); t.id="tmo-t"; document.body.appendChild(t);
    var ib=E("div"); ib.id="tmo-i"; document.body.appendChild(ib);
    var lk=E("div"); lk.id="tmo-l"; lk.textContent="🔒 Ficha travada pelo mestre"; document.body.appendChild(lk);
    var ov=E("div"); ov.id="tmo-o"; ov.onclick=fechaMostrar; document.body.appendChild(ov);
    document.addEventListener("keydown", function(e){ if(e.key==="Escape" && mostrando) fechaMostrar(); });
    b.onclick=alternar;
    // P abre/fecha o Painel do Mestre; Esc fecha (fora de campos de texto)
    document.addEventListener("keydown", function(e){
      if(e.ctrlKey||e.metaKey||e.altKey) return;
      var a=document.activeElement, digit=a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable);
      // uma janela por cima do painel (exportar, distribuir pontos, loja, escolher alvo) cuida das próprias teclas
      if(document.querySelector("#tmo-dgx,#tmo-rcm,.tmo-alvo")) return;
      if(grande && e.key==="Escape" && !digit && !mostrando){ e.preventDefault(); e.stopPropagation(); fecharPainelMestre(); return; }
      // com o painel aberto, os atalhos da ficha (d, t, 1-9, m…) não disparam por trás dele
      if(grande && !digit && e.key!=="p" && e.key!=="P" && (e.key.length===1 || /^Arrow/.test(e.key))){ e.stopPropagation(); return; }
      if((e.key==="p"||e.key==="P") && !digit && ehMestreOnline()){ var I=root.__terramarInst; if(!grande && I && I.state && (I.state.titulo || I.state.portal)) return; e.preventDefault(); e.stopPropagation(); if(grande) fecharPainelMestre(); else abrirPainelMestre(); }
    }, true);
    // atalhos da ficha não podem disparar enquanto se digita no painel
    ["keydown","keyup","keypress"].forEach(function(ev){ p.addEventListener(ev,function(e){ e.stopPropagation(); }); });
  }

  // ---- hospedagem: o servidor da mesa roda dentro do app (processo principal do Electron) ----
  async function hospedar(porta, nome){
    var d = ponte(); if(!d) return;
    ocupado = true; cliente.erro=""; pintar(true);
    var r; try{ r = await d.iniciarMesa(porta); }catch(e){ r = { ok:false, erro:String(e&&e.message||e) }; }
    ocupado = false;
    if(!r || !r.ok){ cliente.erro = (r && r.erro) || "Não foi possível abrir a mesa."; pintar(true); return; }
    host = r;
    var cfg = Object.assign({}, cliente.cfg, { hospedando:true, porta:r.porta, url:"127.0.0.1:"+r.porta, codigo:r.codigo, senha:r.senha, nome:(nome||"").trim() || cliente.cfg.nome || "Mestre", token:"", auto:true });
    cliente.cfg = cfg; salvar(cfg); cliente.conectar(cfg);
  }
  async function parar(){
    var d = ponte();
    cliente.desligar();
    if(d){ try{ await d.pararMesa(); }catch(e){} }
    host = null;
    cliente.cfg = Object.assign({}, cliente.cfg, { hospedando:false, auto:false, senha:"" }); salvar(cliente.cfg);
    pintar(true);
  }
  root.__terramarOnlineSalvar = function(cfg){ salvar(cfg); };
  function salvar(cfg){
    var d = root.terramarDesktop;
    if(d && d.gravarOnline){ try{ d.gravarOnline(JSON.stringify(cfg)); }catch(e){} }
  }
  async function carregar(){
    var d = root.terramarDesktop;
    if(d && d.lerOnline){ try{ var t = await d.lerOnline(); if(t) return JSON.parse(t); }catch(e){} }
    return {};
  }
  function faltaAssets(fa){
    var d=E("div"); d.id="tmo-a"; document.body.appendChild(d);
    d.style.cssText="position:fixed;top:0;left:0;right:0;z-index:99999;background:#7a1f2b;color:#fff;font:600 13px system-ui;padding:10px 16px;text-align:center;box-shadow:0 4px 18px #000a";
    d.innerHTML="Faltam "+fa.length+" arquivo(s) de imagem/música neste app (ex.: "+esc(fa[0])+"). Copie a pasta <b>assets</b> completa ao lado do ficha.html e gere o executável de novo. <button style='margin-left:10px;border:0;border-radius:6px;padding:4px 10px;cursor:pointer;font:600 12px system-ui'>Fechar</button>";
    d.querySelector("button").onclick=function(){ d.remove(); };
  }

  async function iniciar(){
    try{ if(!document.documentElement.lang) document.documentElement.lang="pt-BR"; }catch(e){}
    var n=0; while(!root.__terramarInst && n<120){ await new Promise(function(r){ setTimeout(r,250); }); n++; }
    if(!root.__terramarInst) return;
    css();
    cliente = criar({ inst:function(){ return root.__terramarInst; }, WS:root.WebSocket, salvarCfg:salvar, aoMudar:function(){ pintar(); }, aoAbrirFicha:function(){ if(grande) fecharPainelMestre(); else if(aberto) alternar(); pintaRail(); }, codec:root.__terramarOnline.codec,
      aoMsg:aoMsg, aoDig:aoDig, aoImagem:function(){ atualizaJog(); pintaRail(); if(mostrando) desenhaMostrar(); try{ root.__terramarMapa && root.__terramarMapa.aoImagem(); }catch(e){} }, foto:foto, brilho:brilho,
      aoTrava:aoTrava, aoAcao:aoAcao, aoIni:function(){ pintaIni(); if(aberto && aba==="jogadores") atualizaJog(); }, aoMostrar:aoMostrar, aoEfeito:aoEfeito,
      aoFeito:function(m){ var t = m.op==="restaurar" ? (m.ok ? "Backup restaurado." : "Não foi possível restaurar o backup.") : (m.ok ? "Versão restaurada." : "Não foi possível voltar a versão."); if(root.__terramarAviso) root.__terramarAviso(t); else cliente.aviso(t); } });
    root.__terramarCliente = cliente;
    root.__terramarPintar = function(){ pintar(); };
    root.__terramarPodeAlvo = function(){ return cliente.estado==="online" && !!cliente.papel; };
    root.__terramarEnviarEfeito = function(o){ return cliente.enviarEfeito(o); };
    root.__terramarEscolherAlvo = escolherAlvo;
    var marca = function(){ cliente.digitou = Date.now(); };
    document.addEventListener("keydown", marca, true); document.addEventListener("input", marca, true);
    var cfg = await carregar(); cliente.cfg = cfg || {};
    try{ cliente.aplicaDeuses(Array.isArray(cfg.deusesCache) ? cfg.deusesCache : []); }catch(e){}
    try{ cliente.aplicaClasses(Array.isArray(cfg.classesCache) ? cfg.classesCache : []); }catch(e){}
    montar(); pintar(true);
    try{ var fa = ponte() && ponte().assetsFaltando ? await ponte().assetsFaltando() : []; if(fa && fa.length) faltaAssets(fa); }catch(e){}
    if(cfg.hospedando && ponte() && cfg.auto!==false){ hospedar(cfg.porta||8787, cfg.nome); }
    else if(cfg.url && cfg.codigo && cfg.auto!==false && !cfg.hospedando) cliente.conectar({});
  }
  iniciar().catch(function(){});
})(typeof window!=="undefined" ? window : globalThis);
