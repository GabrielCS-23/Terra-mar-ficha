
/* ===== Ficha no celular (v5.0): aberta pelo navegador, servida pela mesa do mestre via Radmin VPN ===== */
(function(root){
  "use strict";
  var $=function(id){ return document.getElementById(id); };
  function ehCelular(){
    try{
      if(!/^https?:$/.test(location.protocol)) return false;
      var w=Math.min(window.innerWidth||0, screen.width||9999);
      return w<=820 || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    }catch(e){ return false; }
  }
  root.__terramarCelular = ehCelular;
  if(!/^https?:$/.test(location.protocol)) return;

  // a mesa entrega a ficha pelo próprio endereço: já preenche o servidor (e o código, se veio no QR)
  function preencher(){
    var C=root.__terramarCliente; if(!C || !C.cfg) return false;
    var q=new URLSearchParams(location.search), cod=(q.get("codigo")||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,12);
    if(!C.cfg.url || C.cfg.url.indexOf(location.host)<0){ C.cfg.url=location.host; if(cod) C.cfg.codigo=cod; C.cfg.hospedando=false; }
    else if(cod && !C.cfg.codigo) C.cfg.codigo=cod;
    return true;
  }
  var tp=setInterval(function(){ if(preencher()) clearInterval(tp); }, 300);

  function css(){
    if($("tmo-cel-css")) return;
    var s=document.createElement("style"); s.id="tmo-cel-css";
    var G='[style*="grid-template-columns: 258px minmax(0px, 1fr) 480px"]', H="[style*='z-index: 8; display: flex; align-items: stretch; height: 66px']", R="[style*='z-index: 6; display: flex; align-items: center; gap: 22px; height: 40px']";
    s.textContent=[
      // 5.6.3: cabeçalho da estante cabia só no PC (título de 42px saía da tela)
      "body.tmo-cel .gb-etit{font-size:30px!important;letter-spacing:.1em!important;text-align:center;line-height:1.15}",
      "body.tmo-cel .gb-etit ~ p{text-align:center;padding:0 18px;box-sizing:border-box;max-width:100%}",
      "body.tmo-cel .gb-etit ~ div[style*='width:280px'],body.tmo-cel .gb-etit ~ div[style*='width: 280px']{max-width:70%}",
      "body.tmo-cel .gb-ebtns{flex-wrap:wrap;justify-content:center;padding:0 12px}",
      // atributos: no celular a linha vira duas (nome + MOD em cima, − valor + embaixo); antes o MOD cobria o "+"
      "body.tmo-cel [style*='56px minmax(120px, 1fr)']{grid-template-columns:44px minmax(0,1fr) auto!important;gap:8px 10px!important;padding:10px 12px!important}",
      "body.tmo-cel [style*='56px minmax(120px, 1fr)']>:nth-child(1){grid-row:1/3;transform:scale(.8);justify-self:center}",
      "body.tmo-cel [style*='56px minmax(120px, 1fr)']>:nth-child(3){grid-column:2/4;grid-row:2;justify-content:flex-start!important}",
      "body.tmo-cel [style*='56px minmax(120px, 1fr)']>:nth-child(4){grid-column:3;grid-row:1}",
      // cabeçalhos de seção com botões (Descanso, Exportar...) e fileiras de filtros: quebram linha em vez de sair da tela
      "body.tmo-cel .gb-corpo [style^='display: flex; align-items: center; gap: 12px; margin: 22px 0px']{flex-wrap:wrap;row-gap:8px}",
      "body.tmo-cel .gb-corpo [style^='display: flex; align-items: center; gap: 12px; margin: 22px 0px']>div[style*='flex: 1']{min-width:40px}",
      "body.tmo-cel .gb-corpo [style^='display: flex; align-items: center; gap: 6px;']{flex-wrap:wrap}",
      // itens da mochila: nome em cima, tamanho/CD/quantidade/slot embaixo; duplicar e remover ficam visíveis
      "body.tmo-cel [style*='52px minmax(140px, 1fr) minmax(64px, 76px)']{grid-template-columns:46px repeat(3,minmax(0,1fr)) 28px 28px!important;min-width:0!important;gap:6px 6px!important;padding-left:10px!important;padding-right:10px!important}",
      "body.tmo-cel [style*='52px minmax(140px, 1fr) minmax(64px, 76px)']>:nth-child(1){grid-column:1;grid-row:1/3}",
      "body.tmo-cel [style*='52px minmax(140px, 1fr) minmax(64px, 76px)']>:nth-child(2){grid-column:2/5;grid-row:1}",
      "body.tmo-cel [style*='52px minmax(140px, 1fr) minmax(64px, 76px)']>:nth-child(3){grid-column:2;grid-row:2;min-width:0;width:100%!important}",
      "body.tmo-cel [style*='52px minmax(140px, 1fr) minmax(64px, 76px)']>:nth-child(4){grid-column:3;grid-row:2}",
      "body.tmo-cel [style*='52px minmax(140px, 1fr) minmax(64px, 76px)']>:nth-child(5){grid-column:4;grid-row:2}",
      "body.tmo-cel [style*='52px minmax(140px, 1fr) minmax(64px, 76px)']>:nth-child(6){grid-column:5/7;grid-row:2}",
      "body.tmo-cel [style*='52px minmax(140px, 1fr) minmax(64px, 76px)']>:nth-child(7){grid-column:5;grid-row:1}",
      "body.tmo-cel [style*='52px minmax(140px, 1fr) minmax(64px, 76px)']>:nth-child(8){grid-column:6;grid-row:1}",
      "body.tmo-cel [style*='52px minmax(140px, 1fr) minmax(64px, 76px)'] input[type=number]{width:40px!important}",
      // cabeçalho: logo menor e os números em faixa que rola de lado
      "body.tmo-cel "+H+"{height:auto!important;flex-wrap:wrap!important;overflow:hidden}",
      "body.tmo-cel "+H+" > div:first-child{min-width:0!important;padding:8px 12px!important;flex:1 1 100%!important}",
      "body.tmo-cel "+H+" > div:first-child h1{font-size:17px!important}",
      "body.tmo-cel "+H+" > div:nth-child(n+2){flex:1 1 100%!important;overflow-x:auto!important;overflow-y:hidden!important;flex-wrap:nowrap!important;padding:4px 8px 8px!important;min-height:54px;scrollbar-width:none;border:none!important}",
      "body.tmo-cel "+H+" > div:nth-child(n+2) > *{flex:0 0 auto!important}",
      // corpo: menu vira uma faixa de abas no topo, a coluna do retrato some
      "body.tmo-cel "+G+"{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto minmax(0,1fr)!important}",
      "body.tmo-cel "+G+" > :nth-child(1){padding:8px 6px 6px!important;overflow-x:auto!important;overflow-y:hidden!important;scrollbar-width:none}",
      "body.tmo-cel "+G+" > :nth-child(1) > div:first-child{display:none!important}",
      "body.tmo-cel "+G+" > :nth-child(1) > div[style*='flex-direction: column']{flex-direction:row!important;gap:6px!important;width:max-content}",
      "body.tmo-cel "+G+" > :nth-child(1) button{height:40px!important;padding:0 14px 0 10px!important;font-size:13px!important;white-space:nowrap!important;clip-path:none!important;border-radius:2px 12px 2px 12px}",
      "body.tmo-cel "+G+" > :nth-child(1) button.tmo-ativo{background:linear-gradient(180deg,#f6e6bd,#d8b46a)!important;color:#0d2136!important;box-shadow:0 0 0 1px #b98f47 inset}",
      "body.tmo-cel "+G+" > :nth-child(2){padding:6px 6px 10px!important}",
      "body.tmo-cel "+G+" > :nth-child(3){display:none!important}",
      // cartão do herói (Identidade): retrato e nome em cima, números embaixo
      "body.tmo-cel [style*='display: flex; align-items: center; gap: 22px; margin-top: 20px; padding: 20px 26px']{flex-wrap:wrap!important;gap:14px!important;padding:16px!important}",
      "body.tmo-cel [style*='display: flex; align-items: center; gap: 22px; margin-top: 20px; padding: 20px 26px'] > div[style*='flex: 1 1 0%']{flex:1 1 200px!important}",
      "body.tmo-cel [style*='display: flex; align-items: center; gap: 22px; margin-top: 20px; padding: 20px 26px'] > :last-child{flex:1 1 100%!important}",
      // grades largas viram uma coluna
      "body.tmo-cel [style*='grid-template-columns: repeat(auto-fit, minmax(']{grid-template-columns:minmax(0,1fr)!important}",
      "body.tmo-cel [style*='grid-template-columns: repeat(auto-fit, minmax(84px'],body.tmo-cel [style*='grid-template-columns: repeat(auto-fit, minmax(132px'],body.tmo-cel [style*='grid-template-columns: repeat(auto-fit, minmax(160px'],body.tmo-cel [style*='grid-template-columns: repeat(auto-fit, minmax(178px']{grid-template-columns:repeat(2,minmax(0,1fr))!important}",
      "body.tmo-cel [style*='grid-template-columns: minmax(190px, 210px) minmax(0px, 1fr)'],body.tmo-cel [style*='grid-template-columns: minmax(0px, 1fr) minmax(268px, 300px)']{grid-template-columns:minmax(0,1fr)!important}",
      // linhas de tabela (atributos, mochila…) rolam de lado em vez de espremer
      "body.tmo-cel [style*='grid-template-columns: 56px minmax(120px, 1fr)']{grid-template-columns:44px minmax(0,1fr) auto 62px!important;gap:8px!important;padding:10px!important}",
      "body.tmo-cel [style*='grid-template-columns: 52px minmax(140px, 1fr)']{min-width:520px}",
      "body.tmo-cel :has(> [style*='grid-template-columns: 52px minmax(140px, 1fr)']){overflow-x:auto!important}",
      "body.tmo-cel "+G+" > :nth-child(2) [style*='overflow-y: auto'],body.tmo-cel "+G+" > :nth-child(2) [style*='overflow: auto']{overflow-x:auto!important}",
      // rodapé: só os botões
      "body.tmo-cel "+R+"{gap:8px!important;padding:0 8px!important;overflow-x:auto;scrollbar-width:none}",
      "body.tmo-cel "+R+" > :not(button){display:none!important}",
      // textos e campos não estouram a largura
      "body.tmo-cel input,body.tmo-cel select,body.tmo-cel textarea{max-width:100%}",
      // painel da mesa e janelas da mesa ocupam a tela
      "body.tmo-cel #tmo-p{left:6px!important;right:6px!important;width:auto!important;max-width:none!important;bottom:64px!important;top:8px!important;max-height:none!important;height:auto!important}",
      "body.tmo-cel #tmo-i{max-width:calc(100vw - 16px)!important;overflow-x:auto}",
      "body.tmo-cel #tmo-cs{max-width:calc(100vw - 16px)!important;bottom:118px!important}",
      "body.tmo-cel #tmo-xpb,body.tmo-cel #tmo-ljb{font-size:10.5px!important;padding:8px 12px!important}",
      "body.tmo-cel .tmo-rcm .rw{grid-template-columns:1fr auto auto auto!important}.tmo-rcm .rw .v{min-width:0}",
      "body.tmo-cel .tmo-rcm .rw .v{grid-column:1/-1;text-align:left!important;order:5}",
      // dados animados um pouco menores
      "body.tmo-cel #tmo-dd .d{width:96px;height:96px}"
    ].join("\n");
    document.head.appendChild(s);
  }
  // a aba aberta fica marcada na faixa de abas (no PC quem marca é o realce que desliza)
  var ORDEM=["identidade","atributos","status","combate","habilidades","inventario","historia","anotacoes","aliados","mesa","sistema","mapa"];
  function marcaAba(){
    var I=root.__terramarInst; if(!I || !I.state) return;
    var nav=document.querySelector('[style*="grid-template-columns: 258px minmax(0px, 1fr) 480px"] > :nth-child(1) > div[style*="flex-direction: column"]'); if(!nav) return;
    var bs=[].slice.call(nav.querySelectorAll(":scope > button")), i=ORDEM.indexOf(I.state.tab);
    bs.forEach(function(b,k){ var on=k===i; if(b.classList.contains("tmo-ativo")!==on){ b.classList.toggle("tmo-ativo",on); if(on){ try{ centraAba(b); }catch(e){} } } });
  }
  // rola só a própria faixa de abas (scrollIntoView rolava também a ficha e o palco)
  function centraAba(b){
    var sc=b.parentElement; while(sc && sc!==document.body){ var ox=getComputedStyle(sc).overflowX; if((ox==="auto"||ox==="scroll") && sc.scrollWidth>sc.clientWidth) break; sc=sc.parentElement; }
    if(!sc || sc===document.body) return;
    var rb=b.getBoundingClientRect(), rs=sc.getBoundingClientRect(), z=rs.width ? sc.clientWidth/rs.width : 1;
    var alvo=sc.scrollLeft + ((rb.left+rb.width/2)-(rs.left+rs.width/2))*z;
    try{ sc.scrollTo({left:Math.max(0,alvo), behavior:"smooth"}); }catch(e){ sc.scrollLeft=alvo; }
  }
  var ligado=null;
  function aplica(){
    var cel=ehCelular();
    if(cel!==ligado){ ligado=cel; document.body && document.body.classList.toggle("tmo-cel", cel); if(cel) css(); try{ window.dispatchEvent(new Event("resize")); }catch(e){} }
    if(cel) marcaAba();
  }
  setInterval(aplica, 400);
  window.addEventListener("resize", function(){ setTimeout(aplica, 50); });
  if(document.readyState!=="loading") aplica(); else document.addEventListener("DOMContentLoaded", aplica);
})(window);
