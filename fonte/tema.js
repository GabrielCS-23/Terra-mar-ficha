/* Terra-Mar · temas nas abas Online, Mapa, Mesa tática, Busca e Backups (v4.2).
 * As folhas de estilo desses módulos nasceram com a paleta azul-ouro. Aqui cada cor vira uma variável
 * (--tm-*) e o tema escolhido na ficha (Terra-Mar, Blood, Oblivion) passa a valer também nelas. */
(function(root){
  "use strict";
  var TEMAS = {
    terramar: {b0:"#06121f",b1:"#0d2136",b2:"#17395a",b2b:"#1b4468",b3:"#12304d",bd:"#2c4a6b",g1:"#b98f47",g2:"#d8b46a",g3:"#f6e6bd",m1:"#9db1c7",m2:"#8aa0b8",
      p1:"15,40,66",p2:"8,22,38",p3:"10,26,43",g2r:"216,180,106",g3r:"246,230,189"},
    blood: {b0:"#0c0506",b1:"#1c0f11",b2:"#3a161d",b2b:"#4a1a23",b3:"#2a1216",bd:"#5e2b33",g1:"#cb9435",g2:"#e5b95d",g3:"#f6e7c3",m1:"#c9a9a5",m2:"#ad8c88",
      p1:"40,16,20",p2:"22,9,12",p3:"28,12,15",g2r:"229,185,93",g3r:"246,231,195"},
    oblivion: {b0:"#070612",b1:"#110f21",b2:"#2a2358",b2b:"#342b6b",b3:"#1d1a40",bd:"#3f3779",g1:"#ea9e53",g2:"#f0b978",g3:"#ffe5c6",m1:"#b0a9de",m2:"#928bc4",
      p1:"26,22,58",p2:"13,11,32",p3:"18,16,40",g2r:"240,185,120",g3r:"255,229,198"}
  };
  function bloco(){
    var o = [];
    Object.keys(TEMAS).forEach(function(k){
      var t = TEMAS[k], v = Object.keys(t).map(function(n){ return "--tm-"+n+":"+t[n]; }).join(";");
      o.push((k==="terramar" ? ":root,html[data-tm=\"terramar\"]" : "html[data-tm=\""+k+"\"]")+"{"+v+"}");
    });
    return o.join("\n");
  }
  var MAPA = [["#f6e6bd","g3"],["#d8b46a","g2"],["#b98f47","g1"],["#b99350","g1"],["#9db1c7","m1"],["#8aa0b8","m2"],["#0d2136","b1"],["#06121f","b0"],
    ["#17395a","b2"],["#1b4468","b2b"],["#2c4a6b","bd"],["#243350","bd"],["#12304d","b3"],["#050e18","b0"],["#0f2842","b3"],["#08162a","b1"],["#0f1726","b0"],["#0a1220","b0"],["#141d30","b0"],["#0a1c2e","b1"],["#1a2438","b1"],["#18233a","b1"],["#1d2b3a","b1"],["#33466a","bd"],["#4a5f85","bd"],["#245580","b2b"],["#7f93ad","m2"],["#6f86a0","m2"]];
  var RGBA = [["rgba(216,180,106,","g2r"],["rgba(246,230,189,","g3r"],["rgba(10,26,43,","p3"],["rgba(8,22,38,","p2"],["rgba(15,40,66,","p1"],["rgba(18,48,77,","p1"],["rgba(6,10,18,","p2"],["rgba(3,10,18,","p2"],["rgba(10,18,32,","p2"]];
  function vestir(txt){
    MAPA.forEach(function(m){ txt = txt.replace(new RegExp(m[0],"gi"), "var(--tm-"+m[1]+")"); });
    RGBA.forEach(function(m){ txt = txt.split(m[0]).join("rgba(var(--tm-"+m[1]+"),"); });
    return txt;
  }
  root.__terramarTemaCss = vestir;
  var base = document.createElement("style"); base.id = "tm-tema"; base.textContent = bloco()+"\nhtml{transition:none}";

  var MOV = "@keyframes tmo-msg{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}"
   +"@keyframes tmo-rol{0%{opacity:0;transform:translateX(-14px) scale(.95)}60%{transform:translateX(3px)}100%{opacity:1;transform:none}}"
   +"@keyframes tmo-panel{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}"
   +"@keyframes tmo-lis{from{opacity:0;transform:translateX(10px)}to{opacity:1;transform:none}}"
   +"@media (prefers-reduced-motion:no-preference){"
   +"#tmo-p.on{animation:tmo-panel .26s cubic-bezier(.2,.9,.3,1.1) both}"
   +".tmo-m{animation:tmo-msg .26s ease both}.tmo-roll{animation:tmo-rol .4s cubic-bezier(.2,.9,.3,1.2) both}"
   +".tmo-card{animation:tmo-lis .3s ease both;transition:border-color .3s,transform .2s,background .3s}.tmo-card:hover{transform:translateY(-2px)}"
   +".tmo-tab{transition:color .2s,border-color .25s}#tmo-b{transition:transform .18s,border-color .2s,box-shadow .25s}#tmo-b:hover{transform:translateY(-2px)}"
   +".tmm-pn .tmm-li,.tmm-pn button{transition:background .18s,transform .18s}.tmm-pn .tmm-li:hover{transform:translateX(3px)}"
   +".tmm-tl{transition:background .18s,color .18s,transform .18s}.tmm-tl:hover{transform:scale(1.07)}"
   +".tmm-side{animation:tmo-lis .35s ease both}.tmm-tools{animation:tmo-panel .4s ease both}"
   +"}";
  base.textContent += "\n"+MOV;
  document.head.appendChild(base);
  // todo <style> novo dos módulos online passa pela troca de cores antes de pintar
  var ob = new MutationObserver(function(lista){
    lista.forEach(function(r){ [].forEach.call(r.addedNodes, function(n){
      if(n.nodeName==="STYLE" && n.id!=="tm-tema" && !n.__tmv){ n.__tmv = true; n.textContent = vestir(n.textContent); }
    }); });
  });
  ob.observe(document.head, {childList:true});
  function sincroniza(){
    try{
      var I = root.__terramarInst, t = I && I.state && I.state.tema; if(!TEMAS[t]) t = "terramar";
      if(document.documentElement.getAttribute("data-tm")!==t) document.documentElement.setAttribute("data-tm", t);
    }catch(e){}
  }
  setInterval(sincroniza, 300); sincroniza();
})(typeof window!=="undefined" ? window : this);
