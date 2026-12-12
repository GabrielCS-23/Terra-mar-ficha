/* Terra-Mar · v5.1 · pele "Céu de Granblue".
 * Vidro claro sobre o céu, placas escuras de recurso, menu com losangos de cristal e feixe de luz no
 * selecionado, barra de comandos embaixo e uma vitrine para a arte do herói — como os menus de
 * Granblue Fantasy Relink/Versus. Vale só na aparência Terra-Mar (dia e noite); Blood e Oblivion ficam
 * como estão. As peças são marcadas pelo patches60.py (classes gb-*). Movimento respeita "reduzir movimento". */
(function(root){
  "use strict";
  if(root.__terramarGB) return;
  var G = '.gb-palco[data-tema="terramar"]';
  var N = '.gb-palco[data-tema="terramar"][data-noite="1"]';
  // à noite o palco inteiro é invertido (invert+hue-rotate) para escurecer as superfícies claras;
  // as peças que já nascem escuras (placas, menu, rodapé) são "desinvertidas" para continuarem escuras
  var DESINV = "invert(1) hue-rotate(180deg)";
  var css = [
    // ---------- céu vivo ----------
    "@keyframes gbCeu{0%{transform:scale(1.06) translate3d(-1.2%,0,0)}100%{transform:scale(1.1) translate3d(1.2%,-1%,0)}}",
    "@keyframes gbRaios{0%,100%{opacity:.35;transform:translateX(-2%) skewX(-8deg)}50%{opacity:.7;transform:translateX(2%) skewX(-8deg)}}",
    "@keyframes gbFeixe{0%{background-position:-220px 0}100%{background-position:520px 0}}",
    "@keyframes gbVarre{0%{transform:translateX(-120%) skewX(-18deg);opacity:0}15%{opacity:1}100%{transform:translateX(260%) skewX(-18deg);opacity:0}}",
    "@keyframes gbSobe{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}",
    "@keyframes gbEntra{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}",
    "@keyframes gbPulso{0%{transform:scale(1)}35%{transform:scale(1.18);text-shadow:0 0 14px currentColor}100%{transform:scale(1)}}",
    "@keyframes gbCristal{0%,100%{box-shadow:0 0 0 1px rgba(255,255,255,.85),0 0 10px rgba(120,210,255,.55)}50%{box-shadow:0 0 0 1px #fff,0 0 22px rgba(150,225,255,.95)}}",
    "@keyframes gbHalo{0%,100%{opacity:.45;transform:scale(.96)}50%{opacity:.9;transform:scale(1.04)}}",
    "@keyframes gbFlutua{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}",
    "@keyframes gbFagulha{0%{transform:translate3d(0,0,0) scale(.4);opacity:0}15%{opacity:1}100%{transform:translate3d(var(--dx,20px),-240px,0) scale(1);opacity:0}}",

    G+" .gb-ceu{will-change:transform;transform-origin:50% 40%}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-ceu{animation:gbCeu 70s ease-in-out infinite alternate}}",
    // raios de sol diagonais por cima do céu, bem suaves
    G+" .gb-raios{position:absolute;inset:-10% -20%;pointer-events:none;z-index:1;mix-blend-mode:screen;background:repeating-linear-gradient(105deg,rgba(255,255,255,0) 0 90px,rgba(255,255,255,.16) 120px,rgba(255,255,255,0) 170px,rgba(255,255,255,0) 260px);mask-image:linear-gradient(180deg,#000,transparent 75%);-webkit-mask-image:linear-gradient(180deg,#000,transparent 75%)}",
    G+" .gb-raios{opacity:.55}",
    N+" .gb-raios{opacity:.18!important}",
    G+" .gb-fag{position:absolute;bottom:-12px;width:10px;height:10px;border-radius:50%;background:radial-gradient(circle,#fff 0,rgba(190,235,255,.9) 25%,rgba(170,230,255,0) 70%);pointer-events:none;z-index:2;opacity:0;will-change:transform,opacity}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-fag{animation:gbFagulha var(--t,14s) linear infinite var(--d,0s)}}",

    // ---------- barra superior: vidro claro com linha de luz ----------
    G+" .gb-topo{background:linear-gradient(180deg,rgba(255,255,255,.9),rgba(236,247,255,.72) 60%,rgba(214,236,252,.62))!important;border-bottom:1px solid rgba(255,255,255,.95)!important;box-shadow:0 1px 0 rgba(71,184,238,.55),0 2px 14px -2px rgba(71,184,238,.35),0 14px 30px -18px rgba(8,30,60,.5)!important;backdrop-filter:blur(14px) saturate(1.4)!important}",
    G+" .gb-topo h1{font-size:23px!important;color:#12314d!important;text-shadow:0 1px 0 #fff}",
    // placas de recurso escuras, como o contador de moedas do Relink
    G+" .gb-placa{position:relative;background:linear-gradient(100deg,rgba(8,26,48,.92),rgba(17,50,84,.82))!important;border:1px solid rgba(140,210,255,.35)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 6px 14px -8px rgba(4,16,32,.8)!important;transition:transform .2s ease,box-shadow .25s ease}",
    G+" .gb-placa:hover{transform:translateY(-1px);box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 0 0 1px rgba(140,210,255,.5),0 8px 18px -8px rgba(4,16,32,.9)!important}",
    G+" .gb-placa b{color:#fff!important;text-shadow:0 0 10px rgba(140,210,255,.45)}",
    G+" .gb-placa.gb-poder span{color:#f2d48c!important}"+G+" .gb-placa.gb-poder b{color:#ffe9b0!important;text-shadow:0 0 12px rgba(255,214,120,.5)}",
    G+" .gb-placa.gb-pv span,"+G+" .gb-placa.gb-pv svg{color:#7fe39a!important}"+G+" .gb-placa.gb-pv b{color:#e9fff0!important}",
    G+" .gb-placa.gb-pa span,"+G+" .gb-placa.gb-pa svg{color:#8fd8ff!important}"+G+" .gb-placa.gb-pa b{color:#eaf8ff!important}",
    G+" .gb-moeda{clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)}"+G+" .gb-moeda input{color:#fff!important;text-shadow:0 0 10px rgba(140,210,255,.4)}",
    G+" .gb-pulso{animation:gbPulso .55s cubic-bezier(.3,1.4,.4,1)}",
    N+" .gb-placa{filter:"+DESINV+"}",
    // botão dourado (Rolar d20): brilho que atravessa no hover
    G+" .gb-brilho{position:relative!important;overflow:hidden!important}",
    G+" .gb-brilho::after{content:'';position:absolute;top:0;bottom:0;left:0;width:38%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent);transform:translateX(-140%) skewX(-18deg);pointer-events:none}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-brilho:hover::after{animation:gbVarre .8s ease}}",
    G+" .gb-ouro{background:linear-gradient(180deg,#fff4d6,#f0cf86 55%,#d3a24c)!important;color:#3d2a0c!important;border-color:#b98f47!important;box-shadow:inset 0 1px 0 #fff,0 6px 16px -8px rgba(120,80,20,.7)}",

    // ---------- menu lateral: losangos de cristal e feixe de luz ----------
    G+" .gb-navcol{filter:drop-shadow(0 10px 18px rgba(6,24,48,.18))}",
    G+" .gb-nav{background:linear-gradient(90deg,rgba(8,30,56,.66),rgba(8,30,56,.34) 62%,rgba(8,30,56,0))!important;border:0!important;border-left:1px solid rgba(160,220,255,.35)!important;clip-path:none!important;color:#fff!important;font-size:15px!important;letter-spacing:.07em!important;padding:0 18px 0 17px!important;gap:22px!important;text-shadow:0 1px 2px rgba(4,18,36,.85),0 0 14px rgba(4,18,36,.45);transition:background .25s ease,padding .28s cubic-bezier(.3,1.3,.5,1),color .2s ease,letter-spacing .25s ease!important}",
    // o losango de cristal atrás do ícone
    G+" .gb-nav::before{content:'';position:absolute;left:12px;top:50%;width:28px;height:28px;margin-top:-14px;transform:rotate(45deg);background:linear-gradient(135deg,#f2fbff 0%,#a9dcf5 38%,#3d97cf 72%,#1d5d92 100%);box-shadow:0 0 0 1px rgba(255,255,255,.85),0 0 10px rgba(120,210,255,.45),inset 0 0 6px rgba(255,255,255,.7);transition:transform .3s cubic-bezier(.3,1.5,.5,1),box-shadow .3s ease,background .3s ease}",
    G+" .gb-nav svg{position:relative;z-index:1;width:17px!important;height:17px!important;margin-left:4px;filter:drop-shadow(0 1px 1px rgba(10,50,90,.6))!important}",
    G+" .gb-nav svg [fill]:not([fill=\"none\"]){fill:#fff!important}"+G+" .gb-nav svg [stroke]{stroke:#fff!important}"+G+" .gb-nav svg [stroke=\"#0e3350\"]{stroke:rgba(20,80,130,.6)!important}",
    G+" .gb-nav:hover{background:linear-gradient(90deg,rgba(14,52,92,.82),rgba(30,110,170,.45) 62%,rgba(30,110,170,0))!important;padding-left:21px!important}",
    G+" .gb-nav:hover::before{transform:rotate(45deg) scale(1.1)}",
    G+" .gb-nav[data-on=\"1\"]{background:transparent!important;letter-spacing:.09em!important;padding-left:23px!important;text-shadow:0 1px 2px rgba(4,30,60,.9),0 0 12px rgba(4,40,80,.55),0 0 22px rgba(190,240,255,.6)}",
    G+" .gb-nav[data-on=\"1\"]::before{background:linear-gradient(135deg,#fffbea 0%,#f6e6bd 30%,#d8b46a 62%,#9c7028 100%);transform:rotate(45deg) scale(1.16)}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-nav[data-on=\"1\"]::before{animation:gbCristal 2.4s ease-in-out infinite}}",
    G+" .gb-nav:focus-visible{outline:2px solid #bfeaff;outline-offset:2px}",
    // o feixe: luz que sai da borda esquerda e se apaga à direita (o seletor já desliza com mola)
    G+" .gb-feixe{background:linear-gradient(90deg,rgba(255,255,255,.95) 0%,rgba(200,240,255,.9) 6%,rgba(54,165,228,.92) 17%,rgba(30,120,196,.82) 45%,rgba(30,120,196,.35) 78%,rgba(30,120,196,0) 100%)!important;border:0!important;clip-path:none!important;box-shadow:0 0 22px rgba(90,200,255,.55),0 0 0 1px rgba(255,255,255,.25)!important}",
    G+" .gb-feixe::before{content:'';position:absolute;left:0;right:20%;top:50%;height:2px;margin-top:-1px;background:linear-gradient(90deg,#fff,rgba(255,255,255,0));opacity:.7;filter:blur(.5px)}",
    G+" .gb-feixe>div>div{width:60px!important;background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent)!important}",
    N+" .gb-navcol{filter:"+DESINV+" drop-shadow(0 10px 18px rgba(6,24,48,.18))}",

    // ---------- painel central: vidro claro ----------
    G+" .gb-painel{background:linear-gradient(180deg,rgba(255,255,255,.8) 0%,rgba(244,250,255,.72) 55%,rgba(236,246,255,.76) 100%)!important;border:1px solid rgba(255,255,255,.95)!important;box-shadow:0 0 0 1px rgba(127,195,232,.4),inset 0 1px 0 #fff,inset 0 0 70px rgba(150,210,245,.16),0 34px 70px -30px rgba(8,34,70,.55)!important;backdrop-filter:blur(18px) saturate(1.35)!important}",
    G+" .gb-painel::before{content:'';position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,transparent,rgba(71,184,238,.85) 20%,#fff 50%,rgba(216,180,106,.9) 80%,transparent);pointer-events:none;z-index:3}",
    G+" .gb-painel::after{content:'';position:absolute;right:-60px;bottom:-60px;width:420px;height:420px;background:url(\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200' fill='none' stroke='%232e8fbe' stroke-width='1'><circle cx='100' cy='100' r='92'/><circle cx='100' cy='100' r='84' stroke-dasharray='2 5'/><circle cx='100' cy='100' r='58'/><circle cx='100' cy='100' r='20'/><path d='M100 4 L112 88 L196 100 L112 112 L100 196 L88 112 L4 100 L88 88 Z' fill='%232e8fbe' fill-opacity='.18'/><path d='M100 30 L106 94 L170 100 L106 106 L100 170 L94 106 L30 100 L94 94 Z' stroke='%23b98f47'/><path d='M35 35 L92 92 M165 35 L108 92 M35 165 L92 108 M165 165 L108 108' stroke-dasharray='1 4'/><path d='M100 8 l4 8 h-8 z' fill='%23b98f47' stroke='none'/></svg>\") center/contain no-repeat;opacity:.13;pointer-events:none;z-index:0}",
    G+" .gb-corpo{position:relative;z-index:1}",
    G+" .gb-cab{background:linear-gradient(90deg,rgba(71,184,238,.13),rgba(71,184,238,.04) 55%,transparent)!important;border-bottom:1px solid rgba(71,184,238,.3)!important;overflow:hidden}",
    G+" .gb-cab::after{content:'';position:absolute;left:30px;right:30px;bottom:-1px;height:1px;background:linear-gradient(90deg,#d8b46a,rgba(216,180,106,.15) 70%,transparent);pointer-events:none}",
    G+" .gb-cab .gb-luz{position:absolute;top:0;bottom:0;left:0;width:30%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.95),rgba(170,230,255,.6),transparent);transform:translateX(-120%) skewX(-18deg);pointer-events:none;opacity:0}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-cab.gb-troca .gb-luz{animation:gbVarre .9s cubic-bezier(.3,.8,.3,1)}"+G+" .gb-cab.gb-troca .gb-titulo{animation:gbEntra .45s cubic-bezier(.2,.9,.3,1) both}}",
    G+" .gb-titulo{font-size:30px!important;letter-spacing:.12em!important;color:#12314d!important;text-shadow:0 1px 0 #fff,0 0 24px rgba(120,200,250,.35)}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-corpo>*{animation:gbSobe .42s cubic-bezier(.2,.9,.3,1) both}}",
    N+" .gb-titulo{text-shadow:none}",

    // ---------- vitrine do herói ----------
    G+" .gb-retrato img{filter:drop-shadow(0 18px 30px rgba(10,40,80,.45)) drop-shadow(0 0 30px rgba(200,235,255,.55))!important}",
    G+" .gb-retvazio{position:relative;background:radial-gradient(ellipse 46% 44% at 50% 48%,rgba(255,255,255,.55),rgba(214,238,255,.22) 55%,rgba(255,255,255,0) 100%)!important;border:0!important;backdrop-filter:none!important;transition:background .3s ease}",
    G+" .gb-retvazio::before{content:'';position:absolute;inset:10% 18%;border:1px solid rgba(255,255,255,.75);transform:rotate(45deg);box-shadow:0 0 30px rgba(150,220,255,.5),inset 0 0 30px rgba(255,255,255,.35)}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-retvazio::before{animation:gbHalo 6s ease-in-out infinite}}",
    G+" .gb-retvazio::after{content:'';position:absolute;inset:24% 30%;border:1px solid rgba(216,180,106,.8);transform:rotate(45deg)}",
    G+" .gb-retvazio svg{position:relative;z-index:1;width:64px!important;height:64px!important;filter:drop-shadow(0 4px 10px rgba(30,90,150,.5))}",
    G+" .gb-retrato:hover .gb-retvazio{background:radial-gradient(ellipse 50% 48% at 50% 48%,rgba(255,255,255,.78),rgba(214,238,255,.34) 55%,rgba(255,255,255,0) 100%)!important}",
    G+" .gb-retdica{position:relative;z-index:1;font-family:'Saira',sans-serif!important;font-size:12px!important;letter-spacing:.08em!important;color:#12314d!important;text-shadow:0 1px 0 rgba(255,255,255,.9)!important}",
    G+" .gb-retdica b{display:inline-block;margin-bottom:2px;font-family:'Cinzel',serif;font-size:16px;letter-spacing:.14em;text-transform:uppercase}",
    // placa do nome: como a placa de personagem do Relink (escura, inclinada, letras claras)
    G+" .gb-nome{background:linear-gradient(100deg,rgba(8,26,48,.9),rgba(14,44,76,.78) 65%,rgba(14,44,76,.55))!important;border:0!important;border-top:1px solid rgba(160,220,255,.45)!important;clip-path:polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,18px 100%,0 calc(100% - 18px));box-shadow:none!important;backdrop-filter:blur(8px)!important}",
    G+" .gb-nome input{color:#fff!important;border-bottom-color:rgba(160,220,255,.3)!important;font-size:24px!important;text-shadow:0 0 14px rgba(140,210,255,.45)}",
    G+" .gb-nome input::placeholder{color:rgba(220,236,250,.55)}",
    G+" .gb-nome input+div{color:#9fd3f5!important}",
    G+" .gb-nome>div:last-child>div:first-child>span{color:#8ff0a8!important}"+G+" .gb-nome>div:last-child>div:last-child>span{color:#8fd8ff!important}",
    G+" .gb-nome>div:last-child>div>div{background:rgba(255,255,255,.08)!important;border-color:rgba(255,255,255,.18)!important;height:9px!important}",
    N+" .gb-nome{filter:"+DESINV+"}",

    // ---------- rodapé: barra de comandos ----------
    G+" .gb-rodape{background:linear-gradient(180deg,rgba(6,22,42,.66),rgba(6,22,42,.86))!important;border-top:1px solid rgba(150,215,255,.28)!important;box-shadow:0 -10px 24px -16px rgba(4,16,32,.8)}",
    G+" .gb-rodape>span{color:#dbeaf7!important}"+G+" .gb-rodape>span:first-child{color:#f6e6bd!important}",
    G+" .gb-rodape b{display:inline-flex;align-items:center;justify-content:center;min-width:14px;background:rgba(255,255,255,.08)!important;border:1px solid rgba(255,255,255,.7)!important;border-radius:5px;color:#fff!important;font-family:'Saira',sans-serif!important;font-weight:700;font-size:10.5px}",
    G+" .gb-rodape button{background:linear-gradient(180deg,rgba(40,90,140,.55),rgba(14,40,70,.75))!important;border:1px solid rgba(150,215,255,.4)!important;color:#eaf6ff!important;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);padding:5px 18px!important}",
    G+" .gb-rodape button:hover{background:linear-gradient(180deg,rgba(70,150,210,.7),rgba(20,60,100,.85))!important}",
    N+" .gb-rodape{filter:"+DESINV+"}",
    "html.gb-leve "+G+" .gb-ceu,html.gb-leve "+G+" .gb-nav::before,html.gb-leve "+G+" .gb-retvazio::before{animation:none!important}html.gb-leve "+G+" .gb-fag,html.gb-leve "+G+" .gb-raios{display:none!important}html.gb-leve "+G+" .gb-navcol{filter:none!important}html.gb-leve "+G+" .gb-painel,html.gb-leve "+G+" .gb-topo{backdrop-filter:blur(6px)!important}",

    // ---------- estante de heróis ----------
    G+" .gb-heroi{background:linear-gradient(180deg,rgba(255,255,255,.82),rgba(232,245,255,.72))!important;border:1px solid rgba(255,255,255,.95)!important;box-shadow:0 0 0 1px rgba(127,195,232,.45),0 22px 40px -22px rgba(8,34,70,.6)!important;backdrop-filter:blur(12px) saturate(1.3);transition:transform .3s cubic-bezier(.3,1.4,.5,1),box-shadow .3s ease!important}",
    G+" .gb-heroi:hover{transform:translateY(-6px)!important;box-shadow:0 0 0 1px rgba(127,215,255,.9),0 0 26px rgba(120,210,255,.45),0 30px 50px -24px rgba(8,34,70,.7)!important}",
    G+" .gb-vaga{background:radial-gradient(ellipse at 50% 40%,rgba(255,255,255,.42),rgba(200,232,255,.16) 60%,rgba(255,255,255,.06))!important;border:1px dashed rgba(255,255,255,.75)!important;backdrop-filter:blur(6px);transition:transform .3s cubic-bezier(.3,1.4,.5,1),background .3s ease,box-shadow .3s ease}",
    G+" .gb-novo:hover{transform:translateY(-4px);background:radial-gradient(ellipse at 50% 40%,rgba(255,255,255,.6),rgba(200,232,255,.26) 60%,rgba(255,255,255,.1))!important;box-shadow:0 0 30px rgba(150,220,255,.5)}",
    G+" .gb-nacao{transition:transform .3s cubic-bezier(.3,1.4,.5,1),box-shadow .3s ease,border-color .25s!important}",
    G+" .gb-nacao>span:first-child{transition:transform .8s cubic-bezier(.2,.8,.2,1)}",
    G+" .gb-nacao:hover{transform:translateY(-4px)}"+G+" .gb-nacao:hover>span:first-child{transform:scale(1.08)}"
  ].join("\n");
  // Painel do Mestre (mesa online): o mesmo menu de losangos e feixe, na versão escura
  var M='html:not([data-tm="blood"]):not([data-tm="oblivion"]) #tmo-p.grande';
  var R='html:not([data-tm="blood"]):not([data-tm="oblivion"]) .tmo-roll';
  css += "\n"+[
    M+" .tmo-tab{position:relative;background:linear-gradient(90deg,rgba(23,57,90,.7),rgba(13,33,54,.25) 70%,rgba(13,33,54,0))!important;border:0!important;border-left:1px solid rgba(160,220,255,.28)!important;clip-path:none!important;color:#e6f1fb!important;gap:20px!important;padding:11px 14px 11px 16px!important;text-shadow:0 1px 2px rgba(0,0,0,.6);transition:background .25s ease,padding .28s cubic-bezier(.3,1.3,.5,1),color .2s ease!important}",
    M+" .tmo-tab::before{content:'';position:absolute;left:10px;top:50%;width:24px;height:24px;margin-top:-12px;transform:rotate(45deg);background:linear-gradient(135deg,#eaf8ff 0%,#9fd6f3 38%,#3d97cf 72%,#1d5d92 100%);box-shadow:0 0 0 1px rgba(255,255,255,.75),0 0 8px rgba(120,210,255,.4);transition:transform .3s cubic-bezier(.3,1.5,.5,1),background .3s ease}",
    M+" .tmo-tab svg{position:relative;z-index:1;color:#fff!important;width:14px!important;height:14px!important;margin-left:3px;filter:drop-shadow(0 1px 1px rgba(10,50,90,.7))}",
    M+" .tmo-tab:hover{transform:none!important;padding-left:19px!important;background:linear-gradient(90deg,rgba(33,84,127,.9),rgba(30,110,170,.35) 70%,rgba(30,110,170,0))!important}",
    M+" .tmo-tab:hover::before{transform:rotate(45deg) scale(1.1)}",
    M+" .tmo-tab.on{color:#fff!important;padding-left:21px!important;background:linear-gradient(90deg,rgba(255,255,255,.9) 0%,rgba(200,240,255,.85) 5%,rgba(54,165,228,.9) 16%,rgba(30,120,196,.75) 50%,rgba(30,120,196,0) 100%)!important;box-shadow:0 0 18px rgba(90,200,255,.35);text-shadow:0 1px 2px rgba(4,30,60,.9),0 0 12px rgba(4,40,80,.5)}",
    M+" .tmo-tab.on::before{background:linear-gradient(135deg,#fffbea 0%,#f6e6bd 30%,#d8b46a 62%,#9c7028 100%);transform:rotate(45deg) scale(1.14)}",
    M+" .tmo-tab.on svg{color:#5a3d0c!important;filter:none}",
    M+" .tmo-tab .eb{background:rgba(255,255,255,.12)!important;color:#cfe9fb!important}",
    M+" .tmo-gr{color:#8fd0f5!important;letter-spacing:.3em!important}",
    // cartão de rolagem no chat e nos avisos, no jeito do Foundry: cabeçalho, total em caixa, veredito
    R+"{display:flex!important;flex-direction:column;flex-shrink:0;align-self:stretch;align-items:stretch!important;gap:0!important;padding:0!important;overflow:hidden;background:linear-gradient(180deg,rgba(26,64,100,.82),rgba(8,22,38,.9))!important;border:1px solid rgba(160,220,255,.3)!important;border-left:0!important;border-radius:2px 14px 2px 14px;box-shadow:inset 0 3px 0 var(--c,#d8b46a),0 10px 22px -14px rgba(0,0,0,.8)}",
    R+" .q{padding:7px 12px 6px!important;background:linear-gradient(90deg,rgba(255,255,255,.1),rgba(255,255,255,0));border-bottom:1px solid rgba(160,220,255,.18);display:flex;align-items:center;gap:6px}",
    R+" .l{padding:8px 12px 0;font:700 10.5px Cinzel,Georgia,serif!important;letter-spacing:.16em;text-transform:uppercase;color:#cfe3f3!important}",
    R+" .n{grid-row:auto!important;grid-column:auto!important;margin:6px 12px 4px;padding:5px 0 7px;text-align:center!important;font-size:32px!important;background:rgba(2,10,20,.45);border:1px solid rgba(255,255,255,.16);box-shadow:inset 0 0 18px rgba(0,0,0,.35)}",
    R+".ex .n{font-size:38px!important}",
    R+" .dt{padding:0 12px 6px;text-align:center;grid-column:auto!important}",
    R+" .v{align-self:center;margin:0 12px 9px!important;padding:2px 10px;border:1px solid var(--c,#d8b46a);border-radius:2px 8px 2px 8px;color:var(--c,#f6e6bd)!important;background:rgba(0,0,0,.2)}",
    R+" .pr{justify-content:center;padding:0 12px 10px;margin:0!important}",
    "@media (prefers-reduced-motion:no-preference){"+R+"{animation:gbRolagem .45s cubic-bezier(.2,1.2,.4,1) both}}",
    "@keyframes gbRolagem{from{opacity:0;transform:translateY(10px) scale(.96)}to{opacity:1;transform:none}}"
  ].join("\n");

  function poeCss(){
    if(document.getElementById("gb-css")) return;
    var s=document.createElement("style"); s.id="gb-css"; s.textContent=css; (document.head||document.documentElement).appendChild(s);
  }

  // ---------- vida: raios, fagulhas, varredura de luz ao trocar de aba, pulso nos números ----------
  var palco=null, ultAba=null, obsPalco=null, obsNum=null;
  function reduzido(){ try{ return matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){ return false; } }
  function enfeitar(){
    var p=document.querySelector(".gb-palco"); if(!p) return;
    if(p!==palco){
      palco=p; ultAba=p.getAttribute("data-aba");
      if(obsPalco) obsPalco.disconnect();
      obsPalco=new MutationObserver(function(){ var a=palco.getAttribute("data-aba"); if(a!==ultAba){ ultAba=a; varrer(); } });
      obsPalco.observe(palco,{ attributes:true, attributeFilter:["data-aba"] });
    }
    var ceu=p.querySelector(".gb-ceu");
    if(ceu && !p.querySelector(".gb-raios")){
      var ceus=p.querySelectorAll(".gb-ceu"), ult=ceus[ceus.length-1];
      var r=document.createElement("div"); r.className="gb-raios"; r.setAttribute("aria-hidden","true"); ult.parentNode.insertBefore(r, ult.nextSibling);
      // fagulhas de luz subindo pelas bordas (não atrapalham a leitura no meio)
      for(var i=0;i<8;i++){ var f=document.createElement("span"); f.className="gb-fag"; f.setAttribute("aria-hidden","true");
        var lado=i%2 ? 2+Math.random()*16 : 82+Math.random()*16;
        f.style.left=lado+"%"; f.style.setProperty("--t",(11+Math.random()*10).toFixed(1)+"s"); f.style.setProperty("--d",(-Math.random()*20).toFixed(1)+"s"); f.style.setProperty("--dx",((Math.random()-.5)*80).toFixed(0)+"px");
        var sz=(6+Math.random()*7).toFixed(1); f.style.width=f.style.height=sz+"px"; r.parentNode.insertBefore(f, r.nextSibling); }
    }
    var cab=p.querySelector(".gb-cab");
    if(cab && !cab.querySelector(".gb-luz")){ var l=document.createElement("span"); l.className="gb-luz"; l.setAttribute("aria-hidden","true"); cab.insertBefore(l, cab.firstChild); }
    vigiarNumeros(p);
    if(!medido) setTimeout(medir, 5000);
  }
  function varrer(){
    var cab=palco && palco.querySelector(".gb-cab"); if(!cab || reduzido()) return;
    cab.classList.remove("gb-troca"); void cab.offsetWidth; cab.classList.add("gb-troca");
    clearTimeout(varrer._t); varrer._t=setTimeout(function(){ cab.classList.remove("gb-troca"); },1000);
  }
  var numAnt={};
  function vigiarNumeros(p){
    if(obsNum) return;
    var alvo=p.querySelector(".gb-topo"); if(!alvo) return;
    obsNum=new MutationObserver(function(){
      [].forEach.call(alvo.querySelectorAll(".gb-placa b"),function(b,i){
        var v=b.textContent; if(numAnt[i]!==undefined && numAnt[i]!==v && !reduzido()){ b.classList.remove("gb-pulso"); void b.offsetWidth; b.classList.add("gb-pulso"); }
        numAnt[i]=v;
      });
    });
    obsNum.observe(alvo,{ subtree:true, characterData:true, childList:true });
  }
  // céu acompanha o mouse de leve (paralaxe), suavizado
  var mx=0,my=0,cx=0,cy=0,rodando=false;
  function paralaxe(){
    rodando=true; cx+=(mx-cx)*.06; cy+=(my-cy)*.06;
    var r=palco && palco.querySelector(".gb-raios"); if(r) r.style.translate=(cx*-14).toFixed(2)+"px "+(cy*-8).toFixed(2)+"px";
    [].forEach.call(palco ? palco.querySelectorAll(".gb-ceu") : [],function(c){ c.style.translate=(cx*-10).toFixed(2)+"px "+(cy*-6).toFixed(2)+"px"; });
    if(Math.abs(mx-cx)>.002 || Math.abs(my-cy)>.002) requestAnimationFrame(paralaxe); else rodando=false;
  }
  document.addEventListener("mousemove",function(e){
    if(reduzido() || !palco) return;
    mx=e.clientX/innerWidth-.5; my=e.clientY/innerHeight-.5; if(!rodando) requestAnimationFrame(paralaxe);
  },{ passive:true });

  // mede o ritmo da tela por 2,5 s depois de abrir a ficha; abaixo de 32 quadros/s entra no modo leve
  var medido=false;
  function medir(){
    if(medido || document.hidden) return; medido=true;
    var n=0, t0=performance.now();
    (function q(){ n++; if(performance.now()-t0<2500) requestAnimationFrame(q); else { var fps=n/((performance.now()-t0)/1000); root.__terramarGB.fps=Math.round(fps); if(fps<30) document.documentElement.classList.add("gb-leve"); } })();
  }
  poeCss();
  var agendado=false;
  function confere(){ agendado=false; if(!palco || !palco.isConnected || !palco.querySelector(".gb-raios") || (palco.querySelector(".gb-cab") && !palco.querySelector(".gb-luz"))) enfeitar(); }
  var obsDoc=new MutationObserver(function(){ if(!agendado){ agendado=true; requestAnimationFrame(confere); } });
  function iniciar(){ poeCss(); enfeitar(); obsDoc.observe(document.body,{ childList:true, subtree:true }); }
  if(document.body) iniciar(); else document.addEventListener("DOMContentLoaded", iniciar);
  root.__terramarGB={ enfeitar:enfeitar, varrer:varrer, css:function(){ return css; } };
})(typeof window!=="undefined"?window:this);
