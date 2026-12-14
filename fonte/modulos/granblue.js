/* Terra-Mar · v5.1 · pele "Céu de Granblue".
 * Vidro claro sobre o céu, placas escuras de recurso, menu com losangos de cristal e feixe de luz no
 * selecionado, barra de comandos embaixo e uma vitrine para a arte do herói — como os menus de
 * Granblue Fantasy Relink/Versus. Vale só na aparência Terra-Mar (dia e noite); Blood e Oblivion ficam
 * como estão. As peças são marcadas pelo patches60.py (classes gb-*). Movimento respeita "reduzir movimento". */
(function(root){
  "use strict";
  if(root.__terramarGB) return;
  // ===== paletas (tokens --gb-*) — uma estrutura, várias peles =====
  // Terra-Mar dia é a base; à noite o palco é invertido por filtro e as peças que já nascem escuras
  // (placas, menu, rodapé, partículas) são "desinvertidas" para manter a cor exata. Blood e Oblivion
  // trocam só os tokens: as formas são as mesmas.
  function brasao(tipo, c1, c2){
    // as cores chegam como "%23rrggbb"; o SVG inteiro passa por encodeURIComponent abaixo, então voltam a "#"
    c1=String(c1).replace(/^%23/,"#"); c2=String(c2).replace(/^%23/,"#");
    var s = tipo==="rosa"
      ? "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200' fill='none' stroke='"+c1+"' stroke-width='1'><circle cx='100' cy='100' r='92'/><circle cx='100' cy='100' r='84' stroke-dasharray='1 6'/>"
        +"<path d='M100 40c16 14 24 30 0 52c-24-22-16-38 0-52z M100 160c16-14 24-30 0-52c-24 22-16 38 0 52z M40 100c14-16 30-24 52 0c-22 24-38 16-52 0z M160 100c-14-16-30-24-52 0c22 24 38 16 52 0z' fill='"+c1+"' fill-opacity='.16'/>"
        +"<path d='M58 58c18 2 30 14 32 32c-18-2-30-14-32-32z M142 58c-18 2-30 14-32 32c18-2 30-14 32-32z M58 142c18-2 30-14 32-32c-18 2-30 14-32 32z M142 142c-18-2-30-14-32-32c18 2 30 14 32 32z' stroke='"+c2+"'/>"
        +"<circle cx='100' cy='100' r='12' stroke='"+c2+"'/><path d='M100 8l3 10h-6z M100 192l3-10h-6z M8 100l10 3v-6z M192 100l-10 3v-6z M35 35l8 5-5 3z M165 35l-8 5 5 3z M35 165l8-5-5-3z M165 165l-8-5 5-3z' fill='"+c2+"' stroke='none'/></svg>"
      : tipo==="olho"
      ? "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200' fill='none' stroke='"+c1+"' stroke-width='1'><circle cx='100' cy='100' r='92'/><ellipse cx='100' cy='100' rx='92' ry='30' stroke-dasharray='2 5'/><ellipse cx='100' cy='100' rx='70' ry='70' transform='rotate(30 100 100)' stroke-dasharray='1 6'/>"
        +"<path d='M24 100c22-30 50-44 76-44s54 14 76 44c-22 30-50 44-76 44s-54-14-76-44z' fill='"+c1+"' fill-opacity='.14'/>"
        +"<circle cx='100' cy='100' r='26' stroke='"+c2+"'/><circle cx='100' cy='100' r='12' fill='"+c2+"' fill-opacity='.5' stroke='none'/><path d='M100 4v20 M100 176v20 M4 100h14 M182 100h14' stroke='"+c2+"'/></svg>"
      : "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200' fill='none' stroke='"+c1+"' stroke-width='1'><circle cx='100' cy='100' r='92'/><circle cx='100' cy='100' r='84' stroke-dasharray='2 5'/><circle cx='100' cy='100' r='58'/><circle cx='100' cy='100' r='20'/>"
        +"<path d='M100 4 L112 88 L196 100 L112 112 L100 196 L88 112 L4 100 L88 88 Z' fill='"+c1+"' fill-opacity='.18'/><path d='M100 30 L106 94 L170 100 L106 106 L100 170 L94 106 L30 100 L94 94 Z' stroke='"+c2+"'/>"
        +"<path d='M35 35 L92 92 M165 35 L108 92 M35 165 L92 108 M165 165 L108 108' stroke-dasharray='1 4'/><path d='M100 8 l4 8 h-8 z' fill='"+c2+"' stroke='none'/></svg>";
    return 'url("data:image/svg+xml,'+encodeURIComponent(s)+'")';
  }
  function tokens(o){ return Object.keys(o).map(function(k){ return "--gb-"+k+":"+o[k]; }).join(";"); }
  var PALETAS = {
    terramar: {
      "vidro":"linear-gradient(180deg,rgba(255,255,255,.8) 0%,rgba(244,250,255,.72) 55%,rgba(236,246,255,.76) 100%)",
      "vidro-borda":"rgba(255,255,255,.95)", "vidro-anel":"rgba(127,195,232,.4)", "vidro-dentro":"rgba(150,210,245,.16)", "vidro-sombra":"rgba(8,34,70,.55)",
      "fio":"linear-gradient(90deg,transparent,rgba(71,184,238,.85) 20%,#fff 50%,rgba(216,180,106,.9) 80%,transparent)",
      "topo":"linear-gradient(180deg,rgba(255,255,255,.9),rgba(236,247,255,.72) 60%,rgba(214,236,252,.62))", "topo-borda":"rgba(255,255,255,.95)",
      "acento":"71,184,238", "tinta":"#12314d", "tinta-luz":"#fff", "tinta-sombra":"rgba(120,200,250,.35)",
      "cab":"linear-gradient(90deg,rgba(71,184,238,.13),rgba(71,184,238,.04) 55%,transparent)", "cab-linha":"rgba(71,184,238,.3)", "metal-linha":"#d8b46a",
      "placa":"linear-gradient(100deg,rgba(8,26,48,.92),rgba(17,50,84,.82))", "placa-borda":"rgba(140,210,255,.35)", "placa-brilho":"rgba(140,210,255,.45)",
      "cristal":"linear-gradient(135deg,#f2fbff 0%,#a9dcf5 38%,#3d97cf 72%,#1d5d92 100%)", "cristal-brilho":"rgba(120,210,255,.45)",
      "metal":"linear-gradient(135deg,#fffbea 0%,#f6e6bd 30%,#d8b46a 62%,#9c7028 100%)", "metal-txt":"#5a3d0c",
      "ouro":"linear-gradient(180deg,#fff4d6,#f0cf86 55%,#d3a24c)", "ouro-txt":"#3d2a0c", "ouro-borda":"#b98f47",
      "feixe":"linear-gradient(90deg,rgba(255,255,255,.95) 0%,rgba(200,240,255,.9) 6%,rgba(54,165,228,.92) 17%,rgba(30,120,196,.82) 45%,rgba(30,120,196,.35) 78%,rgba(30,120,196,0) 100%)",
      "feixe-brilho":"rgba(90,200,255,.55)",
      "nav":"linear-gradient(90deg,rgba(8,30,56,.66),rgba(8,30,56,.34) 62%,rgba(8,30,56,0))", "nav-hover":"linear-gradient(90deg,rgba(14,52,92,.82),rgba(30,110,170,.45) 62%,rgba(30,110,170,0))", "nav-borda":"rgba(160,220,255,.35)", "nav-sombra":"rgba(4,18,36,.85)",
      "rodape":"linear-gradient(180deg,rgba(6,22,42,.66),rgba(6,22,42,.86))", "rodape-borda":"rgba(150,215,255,.28)", "rodape-txt":"#dbeaf7", "rodape-bt":"linear-gradient(180deg,rgba(40,90,140,.55),rgba(14,40,70,.75))", "rodape-bt-hover":"linear-gradient(180deg,rgba(70,150,210,.7),rgba(20,60,100,.85))",
      "nome":"linear-gradient(100deg,rgba(8,26,48,.9),rgba(14,44,76,.78) 65%,rgba(14,44,76,.55))", "nome-sub":"#9fd3f5",
      "pv":"#8ff0a8", "pa":"#8fd8ff", "poder":"#f2d48c",
      "aura":"rgba(200,235,255,.55)", "vazio":"radial-gradient(ellipse 46% 44% at 50% 48%,rgba(255,255,255,.55),rgba(214,238,255,.22) 55%,rgba(255,255,255,0) 100%)",
      "carta":"linear-gradient(180deg,rgba(255,255,255,.82),rgba(232,245,255,.72))", "carta-borda":"rgba(255,255,255,.95)",
      "vaga":"radial-gradient(ellipse at 50% 40%,rgba(255,255,255,.42),rgba(200,232,255,.16) 60%,rgba(255,255,255,.06))", "vaga-borda":"rgba(255,255,255,.75)",
      "fag":"radial-gradient(circle,#fff 0,rgba(190,235,255,.9) 25%,rgba(170,230,255,0) 70%)",
      "raios":"rgba(255,255,255,.16)", "brasao":brasao("bussola","%232e8fbe","%23b98f47"), "brasao-op":".13",
      // mesa (painel escuro)
      "m-tab":"linear-gradient(90deg,rgba(23,57,90,.7),rgba(13,33,54,.25) 70%,rgba(13,33,54,0))", "m-tab-hover":"linear-gradient(90deg,rgba(33,84,127,.9),rgba(30,110,170,.35) 70%,rgba(30,110,170,0))",
      "m-feixe":"linear-gradient(90deg,rgba(255,255,255,.9) 0%,rgba(200,240,255,.85) 5%,rgba(54,165,228,.9) 16%,rgba(30,120,196,.75) 50%,rgba(30,120,196,0) 100%)", "m-gr":"#8fd0f5", "m-chip":"rgba(30,120,196,.9)",
      "rol":"linear-gradient(180deg,rgba(26,64,100,.82),rgba(8,22,38,.9))", "rol-borda":"rgba(160,220,255,.3)", "m-txt":"#eef3fb", "m-luz":"rgba(56,140,210,.32)", "m-fundo":"linear-gradient(180deg,#0e2740,#071322)", "rol-txt":"#cfe3f3",
      "campo":"linear-gradient(180deg,rgba(255,255,255,.95),rgba(240,248,255,.88))", "campo-borda":"rgba(110,170,215,.55)", "campo-txt":"#12314d",
      "bt2":"linear-gradient(180deg,rgba(255,255,255,.95),rgba(225,239,250,.9))", "bt2-borda":"rgba(110,170,215,.6)", "bt2-hover":"linear-gradient(180deg,#fff,rgba(205,232,252,.95))",
      "cartao-sombra":"0 12px 26px -20px rgba(8,34,70,.55)", "cartao":"linear-gradient(180deg,rgba(255,255,255,.82),rgba(236,246,255,.66))", "cartao-borda":"rgba(150,200,235,.7)", "cartao-hover":"rgba(71,184,238,.75)",
      "suave":"linear-gradient(135deg,#ffffff 0%,#e4f3fd 45%,#a8d5f1 100%)", "suave-borda":"rgba(90,160,210,.8)", "placa-rot":"#9fd3f5", "sub-txt":"#12314d", "sub-linha":"linear-gradient(90deg,rgba(216,180,106,.9),rgba(71,184,238,.35) 45%,rgba(71,184,238,0))"
    },
    blood: {
      "vidro":"linear-gradient(180deg,rgba(34,12,16,.86) 0%,rgba(22,8,11,.82) 55%,rgba(16,6,8,.86) 100%)",
      "vidro-borda":"rgba(229,185,93,.45)", "vidro-anel":"rgba(200,40,60,.42)", "vidro-dentro":"rgba(200,40,60,.1)", "vidro-sombra":"rgba(0,0,0,.75)",
      "fio":"linear-gradient(90deg,transparent,rgba(200,40,60,.9) 20%,#ffd9b0 50%,rgba(229,185,93,.9) 80%,transparent)",
      "topo":"linear-gradient(180deg,rgba(30,10,13,.94),rgba(22,7,10,.86) 60%,rgba(14,5,7,.8))", "topo-borda":"rgba(229,185,93,.35)",
      "acento":"200,40,60", "tinta":"#f6e7c3", "tinta-luz":"rgba(0,0,0,.6)", "tinta-sombra":"rgba(200,40,60,.45)",
      "cab":"linear-gradient(90deg,rgba(200,40,60,.2),rgba(200,40,60,.05) 55%,transparent)", "cab-linha":"rgba(200,40,60,.4)", "metal-linha":"#e5b95d",
      "placa":"linear-gradient(100deg,rgba(6,2,3,.95),rgba(46,12,18,.88))", "placa-borda":"rgba(200,40,60,.55)", "placa-brilho":"rgba(255,120,130,.4)",
      "cristal":"linear-gradient(135deg,#ffe3e7 0%,#f07a8c 36%,#b31d36 70%,#4a0712 100%)", "cristal-brilho":"rgba(255,80,100,.45)",
      "metal":"linear-gradient(135deg,#fff3da 0%,#f6e7c3 30%,#e5b95d 62%,#8a5d1d 100%)", "metal-txt":"#4a2a08",
      "ouro":"linear-gradient(180deg,#fff0d0,#e9c172 55%,#b4842e)", "ouro-txt":"#2e1606", "ouro-borda":"#cb9435",
      "feixe":"linear-gradient(90deg,rgba(255,255,255,.92) 0%,rgba(255,200,208,.88) 6%,rgba(214,46,70,.92) 17%,rgba(150,18,40,.82) 45%,rgba(150,18,40,.35) 78%,rgba(150,18,40,0) 100%)",
      "feixe-brilho":"rgba(255,70,90,.5)",
      "nav":"linear-gradient(90deg,rgba(40,8,14,.78),rgba(40,8,14,.38) 62%,rgba(40,8,14,0))", "nav-hover":"linear-gradient(90deg,rgba(90,16,28,.9),rgba(160,26,46,.45) 62%,rgba(160,26,46,0))", "nav-borda":"rgba(229,185,93,.3)", "nav-sombra":"rgba(0,0,0,.9)",
      "rodape":"linear-gradient(180deg,rgba(14,4,6,.8),rgba(8,2,3,.94))", "rodape-borda":"rgba(200,40,60,.35)", "rodape-txt":"#ead7c0", "rodape-bt":"linear-gradient(180deg,rgba(90,18,30,.6),rgba(30,6,10,.85))", "rodape-bt-hover":"linear-gradient(180deg,rgba(160,30,50,.75),rgba(60,10,18,.9))",
      "nome":"linear-gradient(100deg,rgba(8,2,3,.94),rgba(40,10,15,.86) 65%,rgba(40,10,15,.6))", "nome-sub":"#f0a0aa",
      "pv":"#ff8f9e", "pa":"#f2c98a", "poder":"#ffd27a",
      "aura":"rgba(255,90,110,.45)", "vazio":"radial-gradient(ellipse 46% 44% at 50% 48%,rgba(200,40,60,.35),rgba(120,16,30,.18) 55%,rgba(0,0,0,0) 100%)",
      "carta":"linear-gradient(180deg,rgba(40,12,16,.88),rgba(20,6,9,.86))", "carta-borda":"rgba(229,185,93,.5)",
      "vaga":"radial-gradient(ellipse at 50% 40%,rgba(200,40,60,.28),rgba(80,10,20,.16) 60%,rgba(0,0,0,.1))", "vaga-borda":"rgba(229,185,93,.55)",
      "fag":"radial-gradient(circle,#ffe2b0 0,rgba(255,120,60,.9) 30%,rgba(200,40,20,0) 72%)",
      "raios":"rgba(255,60,80,.07)", "brasao":brasao("rosa","%23c8283c","%23e5b95d"), "brasao-op":".16",
      "m-tab":"linear-gradient(90deg,rgba(58,22,29,.75),rgba(28,15,17,.3) 70%,rgba(28,15,17,0))", "m-tab-hover":"linear-gradient(90deg,rgba(90,20,32,.9),rgba(160,26,46,.35) 70%,rgba(160,26,46,0))",
      "m-feixe":"linear-gradient(90deg,rgba(255,255,255,.9) 0%,rgba(255,200,208,.85) 5%,rgba(214,46,70,.9) 16%,rgba(150,18,40,.75) 50%,rgba(150,18,40,0) 100%)", "m-gr":"#f0a0aa", "m-chip":"rgba(150,18,40,.9)",
      "rol":"linear-gradient(180deg,rgba(58,22,29,.85),rgba(12,5,6,.92))", "rol-borda":"rgba(229,185,93,.3)", "m-txt":"#f6ebe0", "m-luz":"rgba(200,40,60,.2)", "m-fundo":"linear-gradient(180deg,#200b0f,#0b0405)", "rol-txt":"#ead7c0",
      "campo":"linear-gradient(180deg,rgba(10,4,5,.9),rgba(30,10,14,.85))", "campo-borda":"rgba(200,40,60,.45)", "campo-txt":"#f3ede2",
      "bt2":"linear-gradient(180deg,rgba(58,20,27,.9),rgba(24,8,11,.92))", "bt2-borda":"rgba(229,185,93,.4)", "bt2-hover":"linear-gradient(180deg,rgba(110,24,38,.95),rgba(40,10,15,.95))",
      "cartao-sombra":"0 12px 26px -18px rgba(0,0,0,.8)", "cartao":"linear-gradient(180deg,rgba(40,14,19,.82),rgba(20,7,10,.8))", "cartao-borda":"rgba(229,185,93,.32)", "cartao-hover":"rgba(214,46,70,.75)",
      "suave":"linear-gradient(135deg,#5a2029 0%,#2c0d13 55%,#140508 100%)", "suave-borda":"rgba(229,185,93,.6)", "placa-rot":"#f0a0aa", "sub-txt":"#f6e7c3", "sub-linha":"linear-gradient(90deg,rgba(229,185,93,.9),rgba(200,40,60,.4) 45%,rgba(200,40,60,0))"
    },
    oblivion: {
      "vidro":"linear-gradient(180deg,rgba(30,24,66,.84) 0%,rgba(20,16,46,.8) 55%,rgba(14,11,34,.86) 100%)",
      "vidro-borda":"rgba(240,185,120,.42)", "vidro-anel":"rgba(143,107,255,.42)", "vidro-dentro":"rgba(143,107,255,.12)", "vidro-sombra":"rgba(2,0,10,.75)",
      "fio":"linear-gradient(90deg,transparent,rgba(143,107,255,.9) 20%,#ffe5c6 50%,rgba(234,158,83,.9) 80%,transparent)",
      "topo":"linear-gradient(180deg,rgba(26,20,58,.94),rgba(18,14,42,.86) 60%,rgba(11,9,28,.8))", "topo-borda":"rgba(240,185,120,.32)",
      "acento":"143,107,255", "tinta":"#f1e6ff", "tinta-luz":"rgba(0,0,0,.6)", "tinta-sombra":"rgba(143,107,255,.5)",
      "cab":"linear-gradient(90deg,rgba(143,107,255,.2),rgba(143,107,255,.05) 55%,transparent)", "cab-linha":"rgba(143,107,255,.4)", "metal-linha":"#f0b978",
      "placa":"linear-gradient(100deg,rgba(9,7,24,.95),rgba(42,35,88,.86))", "placa-borda":"rgba(234,158,83,.5)", "placa-brilho":"rgba(190,160,255,.45)",
      "cristal":"linear-gradient(135deg,#f6efff 0%,#c4abff 36%,#7a52e6 70%,#2a1670 100%)", "cristal-brilho":"rgba(170,130,255,.5)",
      "metal":"linear-gradient(135deg,#fff5e8 0%,#ffe5c6 30%,#f0b978 62%,#b8682a 100%)", "metal-txt":"#4a2508",
      "ouro":"linear-gradient(180deg,#fff2e0,#f3c38c 55%,#d08441)", "ouro-txt":"#2e1606", "ouro-borda":"#ea9e53",
      "feixe":"linear-gradient(90deg,rgba(255,255,255,.92) 0%,rgba(226,212,255,.9) 6%,rgba(132,94,240,.92) 17%,rgba(84,52,190,.82) 45%,rgba(84,52,190,.35) 78%,rgba(84,52,190,0) 100%)",
      "feixe-brilho":"rgba(234,158,83,.45)",
      "nav":"linear-gradient(90deg,rgba(26,20,64,.78),rgba(26,20,64,.38) 62%,rgba(26,20,64,0))", "nav-hover":"linear-gradient(90deg,rgba(52,40,120,.9),rgba(110,80,220,.45) 62%,rgba(110,80,220,0))", "nav-borda":"rgba(240,185,120,.3)", "nav-sombra":"rgba(2,0,12,.9)",
      "rodape":"linear-gradient(180deg,rgba(11,9,28,.8),rgba(7,6,18,.94))", "rodape-borda":"rgba(143,107,255,.35)", "rodape-txt":"#e2d9fb", "rodape-bt":"linear-gradient(180deg,rgba(60,48,130,.6),rgba(20,16,46,.85))", "rodape-bt-hover":"linear-gradient(180deg,rgba(110,80,220,.75),rgba(40,30,90,.9))",
      "nome":"linear-gradient(100deg,rgba(9,7,24,.94),rgba(36,28,80,.86) 65%,rgba(36,28,80,.6))", "nome-sub":"#c9b6ff",
      "pv":"#9df2c4", "pa":"#c4abff", "poder":"#ffcf96",
      "aura":"rgba(170,130,255,.5)", "vazio":"radial-gradient(ellipse 46% 44% at 50% 48%,rgba(143,107,255,.35),rgba(60,40,140,.18) 55%,rgba(0,0,0,0) 100%)",
      "carta":"linear-gradient(180deg,rgba(36,28,80,.88),rgba(16,13,38,.86))", "carta-borda":"rgba(240,185,120,.5)",
      "vaga":"radial-gradient(ellipse at 50% 40%,rgba(143,107,255,.3),rgba(60,40,140,.16) 60%,rgba(0,0,0,.1))", "vaga-borda":"rgba(240,185,120,.55)",
      "fag":"radial-gradient(circle,#fff 0,rgba(200,170,255,.85) 28%,rgba(143,107,255,0) 72%)",
      "raios":"rgba(170,130,255,.08)", "brasao":brasao("olho","%238f6bff","%23f0b978"), "brasao-op":".18",
      "m-tab":"linear-gradient(90deg,rgba(42,35,88,.78),rgba(17,15,33,.3) 70%,rgba(17,15,33,0))", "m-tab-hover":"linear-gradient(90deg,rgba(60,48,130,.9),rgba(110,80,220,.35) 70%,rgba(110,80,220,0))",
      "m-feixe":"linear-gradient(90deg,rgba(255,255,255,.9) 0%,rgba(226,212,255,.85) 5%,rgba(132,94,240,.9) 16%,rgba(84,52,190,.75) 50%,rgba(84,52,190,0) 100%)", "m-gr":"#c9b6ff", "m-chip":"rgba(84,52,190,.9)",
      "rol":"linear-gradient(180deg,rgba(42,35,88,.86),rgba(9,7,22,.92))", "rol-borda":"rgba(240,185,120,.3)", "m-txt":"#efeaff", "m-luz":"rgba(143,107,255,.24)", "m-fundo":"linear-gradient(180deg,#191339,#07061a)", "rol-txt":"#e2d9fb",
      "campo":"linear-gradient(180deg,rgba(8,6,20,.9),rgba(26,20,58,.85))", "campo-borda":"rgba(143,107,255,.5)", "campo-txt":"#efe9ff",
      "bt2":"linear-gradient(180deg,rgba(46,38,96,.9),rgba(18,14,42,.92))", "bt2-borda":"rgba(240,185,120,.4)", "bt2-hover":"linear-gradient(180deg,rgba(84,62,170,.95),rgba(30,24,70,.95))",
      "cartao-sombra":"0 12px 26px -18px rgba(0,0,0,.8)", "cartao":"linear-gradient(180deg,rgba(36,29,82,.82),rgba(16,13,38,.8))", "cartao-borda":"rgba(240,185,120,.3)", "cartao-hover":"rgba(143,107,255,.8)",
      "suave":"linear-gradient(135deg,#4a3a9a 0%,#221a52 55%,#0e0b26 100%)", "suave-borda":"rgba(240,185,120,.6)", "placa-rot":"#c9b6ff", "sub-txt":"#f1e6ff", "sub-linha":"linear-gradient(90deg,rgba(240,185,120,.9),rgba(143,107,255,.4) 45%,rgba(143,107,255,0))"
    }
  };
  var G = '.gb-palco';
  var N = '.gb-palco[data-tema="terramar"][data-noite="1"]';
  var CL = '.gb-palco[data-tema="terramar"]';   // peças que só existem no claro (dia)
  var DESINV = "invert(1) hue-rotate(180deg)";
  var css = [
    "html,html[data-tm=\"terramar\"]{"+tokens(PALETAS.terramar)+"}",
    "html[data-tm=\"blood\"]{"+tokens(PALETAS.blood)+"}",
    "html[data-tm=\"oblivion\"]{"+tokens(PALETAS.oblivion)+"}",
    // ---------- movimentos ----------
    "@keyframes gbCeu{0%{transform:scale(1.06) translate3d(-1.2%,0,0)}100%{transform:scale(1.1) translate3d(1.2%,-1%,0)}}",
    "@keyframes gbVarre{0%{transform:translateX(-120%) skewX(-18deg);opacity:0}15%{opacity:1}100%{transform:translateX(260%) skewX(-18deg);opacity:0}}",
    "@keyframes gbSobe{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}",
    "@keyframes gbEntra{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}",
    "@keyframes gbPulso{0%{transform:scale(1)}35%{transform:scale(1.18);text-shadow:0 0 14px currentColor}100%{transform:scale(1)}}",
    "@keyframes gbCristal{0%,100%{box-shadow:0 0 0 1px rgba(255,255,255,.85),0 0 10px var(--gb-cristal-brilho)}50%{box-shadow:0 0 0 1px #fff,0 0 22px var(--gb-cristal-brilho)}}",
    "@keyframes gbHalo{0%,100%{opacity:.45;transform:rotate(45deg) scale(.96)}50%{opacity:.9;transform:rotate(45deg) scale(1.04)}}",
    "@keyframes gbFagulha{0%{transform:translate3d(0,0,0) scale(.4);opacity:0}15%{opacity:1}100%{transform:translate3d(var(--dx,20px),-240px,0) scale(1);opacity:0}}",
    "@keyframes gbBrasa{0%{transform:translate3d(0,0,0) scale(.5);opacity:0}10%{opacity:1}70%{opacity:.8}100%{transform:translate3d(calc(var(--dx,20px)*1.6),-320px,0) scale(.2);opacity:0}}",
    "@keyframes gbVazio{0%{transform:translate3d(0,0,0) scale(.6);opacity:0}25%{opacity:.9}100%{transform:translate3d(calc(var(--dx,20px)*2.5),-120px,0) scale(1.3);opacity:0}}",
    "@keyframes gbEstrela{0%,100%{opacity:.15;transform:scale(.6)}50%{opacity:1;transform:scale(1)}}",

    // ---------- céu e partículas ----------
    G+" .gb-ceu{will-change:transform;transform-origin:50% 40%}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-ceu{animation:gbCeu 70s ease-in-out infinite alternate}}",
    G+" .gb-raios{position:absolute;inset:-10% -20%;pointer-events:none;z-index:1;opacity:.55;background:repeating-linear-gradient(105deg,transparent 0 90px,var(--gb-raios) 120px,transparent 170px,transparent 260px);mask-image:linear-gradient(180deg,#000,transparent 75%);-webkit-mask-image:linear-gradient(180deg,#000,transparent 75%)}",
    CL+" .gb-raios{mix-blend-mode:screen}"+N+" .gb-raios{display:none}",
    G+" .gb-fag{position:absolute;bottom:-12px;width:10px;height:10px;border-radius:50%;background:var(--gb-fag);pointer-events:none;z-index:2;opacity:0;will-change:transform,opacity}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-fag{animation:gbFagulha var(--t,14s) linear infinite var(--d,0s)}"
      +G+"[data-tema=\"blood\"] .gb-fag{animation-name:gbBrasa;animation-duration:calc(var(--t,14s)*.8)}"
      +G+"[data-tema=\"oblivion\"] .gb-fag{animation-name:gbVazio;animation-duration:calc(var(--t,14s)*1.4)}"
      +N+" .gb-fag{animation-name:gbEstrela;animation-timing-function:ease-in-out;animation-duration:calc(var(--t,14s)*.35)}}",
    N+" .gb-fag{filter:"+DESINV+";bottom:auto;top:var(--y,20%)}",

    // ---------- barra superior ----------
    G+" .gb-topo{background:var(--gb-topo)!important;border-bottom:1px solid var(--gb-topo-borda)!important;box-shadow:0 1px 0 rgba(var(--gb-acento),.55),0 2px 14px -2px rgba(var(--gb-acento),.35),0 14px 30px -18px var(--gb-vidro-sombra)!important;backdrop-filter:blur(14px) saturate(1.4)!important}",
    G+" .gb-topo h1{font-size:23px!important;color:var(--gb-tinta)!important;text-shadow:0 1px 0 var(--gb-tinta-luz)}",
    G+" .gb-placa{position:relative;background:var(--gb-placa)!important;border:1px solid var(--gb-placa-borda)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 6px 14px -8px rgba(0,0,0,.8)!important;transition:transform .2s ease,box-shadow .25s ease}",
    G+" .gb-placa:hover{transform:translateY(-1px);box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 0 0 1px var(--gb-placa-brilho),0 8px 18px -8px rgba(0,0,0,.9)!important}",
    G+" .gb-placa b{color:#fff!important;text-shadow:0 0 10px var(--gb-placa-brilho)}",
    G+" .gb-placa.gb-poder span{color:var(--gb-poder)!important}"+G+" .gb-placa.gb-poder b{color:#ffe9b0!important}",
    G+" .gb-placa.gb-pv span,"+G+" .gb-placa.gb-pv svg{color:var(--gb-pv)!important}",
    G+" .gb-placa.gb-pa span,"+G+" .gb-placa.gb-pa svg{color:var(--gb-pa)!important}",
    G+" .gb-moeda{clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)}"+G+" .gb-moeda input{color:#fff!important;text-shadow:0 0 10px var(--gb-placa-brilho)}",
    G+" .gb-pulso{animation:gbPulso .55s cubic-bezier(.3,1.4,.4,1)}",
    N+" .gb-placa{filter:"+DESINV+"}",
    G+" .gb-brilho{position:relative!important;overflow:hidden!important}",
    G+" .gb-brilho::after{content:'';position:absolute;top:0;bottom:0;left:0;width:38%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent);transform:translateX(-140%) skewX(-18deg);pointer-events:none}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-brilho:hover::after{animation:gbVarre .8s ease}}",
    G+" .gb-ouro{background:var(--gb-ouro)!important;color:var(--gb-ouro-txt)!important;border-color:var(--gb-ouro-borda)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 6px 16px -8px rgba(0,0,0,.7)}",

    // ---------- menu lateral ----------
    G+" .gb-navcol{filter:drop-shadow(0 10px 18px rgba(0,0,0,.18))}",
    G+" .gb-nav{background:var(--gb-nav)!important;border:0!important;border-left:1px solid var(--gb-nav-borda)!important;clip-path:none!important;color:#fff!important;font-size:15px!important;letter-spacing:.07em!important;padding:0 18px 0 17px!important;gap:22px!important;text-shadow:0 1px 2px var(--gb-nav-sombra),0 0 14px var(--gb-nav-sombra);transition:background .25s ease,padding .28s cubic-bezier(.3,1.3,.5,1),color .2s ease,letter-spacing .25s ease!important}",
    G+" .gb-nav::before{content:'';position:absolute;left:12px;top:50%;width:28px;height:28px;margin-top:-14px;transform:rotate(45deg);background:var(--gb-cristal);box-shadow:0 0 0 1px rgba(255,255,255,.85),0 0 10px var(--gb-cristal-brilho),inset 0 0 6px rgba(255,255,255,.7);transition:transform .3s cubic-bezier(.3,1.5,.5,1),box-shadow .3s ease}",
    G+" .gb-nav svg{position:relative;z-index:1;width:17px!important;height:17px!important;margin-left:4px;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6))!important}",
    G+" .gb-nav svg [fill]:not([fill=\"none\"]){fill:#fff!important}"+G+" .gb-nav svg [stroke]{stroke:#fff!important}"+G+" .gb-nav svg [stroke=\"#0e3350\"]{stroke:rgba(0,0,0,.35)!important}",
    G+" .gb-nav:hover{background:var(--gb-nav-hover)!important;padding-left:21px!important}",
    G+" .gb-nav:hover::before{transform:rotate(45deg) scale(1.1)}",
    G+" .gb-nav[data-on=\"1\"]{background:transparent!important;letter-spacing:.09em!important;padding-left:23px!important;text-shadow:0 1px 2px var(--gb-nav-sombra),0 0 12px var(--gb-nav-sombra),0 0 22px rgba(255,255,255,.4)}",
    G+" .gb-nav[data-on=\"1\"]::before{background:var(--gb-metal);transform:rotate(45deg) scale(1.16)}",
    G+" .gb-nav[data-on=\"1\"] svg [fill]:not([fill=\"none\"]){fill:var(--gb-metal-txt)!important}"+G+" .gb-nav[data-on=\"1\"] svg [stroke]{stroke:var(--gb-metal-txt)!important}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-nav[data-on=\"1\"]::before{animation:gbCristal 2.4s ease-in-out infinite}}",
    G+" .gb-nav:focus-visible{outline:2px solid rgba(var(--gb-acento),1);outline-offset:2px}",
    G+" .gb-feixe{background:var(--gb-feixe)!important;border:0!important;clip-path:none!important;box-shadow:0 0 22px var(--gb-feixe-brilho),0 0 0 1px rgba(255,255,255,.22)!important}",
    G+" .gb-feixe::before{content:'';position:absolute;left:0;right:20%;top:50%;height:2px;margin-top:-1px;background:linear-gradient(90deg,#fff,rgba(255,255,255,0));opacity:.7}",
    G+" .gb-feixe>div>div{width:60px!important;background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent)!important}",
    N+" .gb-navcol{filter:"+DESINV+" drop-shadow(0 10px 18px rgba(0,0,0,.18))}",

    // ---------- painel central ----------
    G+" .gb-painel{background:var(--gb-vidro)!important;border:1px solid var(--gb-vidro-borda)!important;box-shadow:0 0 0 1px var(--gb-vidro-anel),inset 0 1px 0 rgba(255,255,255,.5),inset 0 0 70px var(--gb-vidro-dentro),0 34px 70px -30px var(--gb-vidro-sombra)!important;backdrop-filter:blur(18px) saturate(1.35)!important}",
    G+" .gb-painel::before{content:'';position:absolute;left:0;right:0;top:0;height:3px;background:var(--gb-fio);pointer-events:none;z-index:3}",
    G+" .gb-painel::after{content:'';position:absolute;right:-60px;bottom:-60px;width:420px;height:420px;background:var(--gb-brasao) center/contain no-repeat;opacity:var(--gb-brasao-op);pointer-events:none;z-index:0}",
    G+" .gb-corpo{position:relative;z-index:1}",
    G+" .gb-cab{background:var(--gb-cab)!important;border-bottom:1px solid var(--gb-cab-linha)!important;overflow:hidden}",
    G+" .gb-cab::after{content:'';position:absolute;left:30px;right:30px;bottom:-1px;height:1px;background:linear-gradient(90deg,var(--gb-metal-linha),transparent 70%);pointer-events:none}",
    G+" .gb-cab .gb-luz{position:absolute;top:0;bottom:0;left:0;width:30%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.85),rgba(var(--gb-acento),.5),transparent);transform:translateX(-120%) skewX(-18deg);pointer-events:none;opacity:0}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-cab.gb-troca .gb-luz{animation:gbVarre .9s cubic-bezier(.3,.8,.3,1)}"+G+" .gb-cab.gb-troca .gb-titulo{animation:gbEntra .45s cubic-bezier(.2,.9,.3,1) both}}",
    G+" .gb-titulo{font-size:30px!important;letter-spacing:.12em!important;color:var(--gb-tinta)!important;text-shadow:0 1px 0 var(--gb-tinta-luz),0 0 24px var(--gb-tinta-sombra)}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-corpo>*{animation:gbSobe .42s cubic-bezier(.2,.9,.3,1) both}}",
    N+" .gb-titulo{text-shadow:none}",

    // ---------- vitrine do herói ----------
    // a sombra vai na moldura da foto, nunca na <img>: a <img> carrega no style o filtro que a desinverte à noite
    G+" .gb-retrato div:has(>img[aria-hidden]){filter:drop-shadow(0 18px 30px rgba(0,0,0,.45)) drop-shadow(0 0 30px var(--gb-aura))}",
    G+" .gb-retvazio{position:relative;background:var(--gb-vazio)!important;border:0!important;backdrop-filter:none!important;transition:background .3s ease}",
    G+" .gb-retvazio::before{content:'';position:absolute;left:50%;top:50%;width:210px;height:210px;margin:-105px 0 0 -105px;border:1px solid rgba(255,255,255,.75);transform:rotate(45deg);box-shadow:0 0 30px var(--gb-aura),inset 0 0 30px rgba(255,255,255,.2)}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-retvazio::before{animation:gbHalo 6s ease-in-out infinite}}",
    G+" .gb-retvazio::after{content:'';position:absolute;left:50%;top:50%;width:130px;height:130px;margin:-65px 0 0 -65px;border:1px solid var(--gb-metal-linha);transform:rotate(45deg)}",
    G+" .gb-retvazio svg{position:relative;z-index:1;width:64px!important;height:64px!important;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))}",
    G+" .gb-retrato:hover .gb-retvazio{filter:brightness(1.15)}",
    G+" .gb-retdica{position:relative;z-index:1;font-family:'Saira',sans-serif!important;font-size:12px!important;letter-spacing:.08em!important;color:var(--gb-tinta)!important;text-shadow:0 1px 0 var(--gb-tinta-luz)!important}",
    G+" .gb-retdica b{display:inline-block;margin-bottom:2px;font-family:'Cinzel',serif;font-size:16px;letter-spacing:.14em;text-transform:uppercase}",
    G+" .gb-nome{background:var(--gb-nome)!important;border:0!important;border-top:1px solid var(--gb-placa-borda)!important;clip-path:polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,18px 100%,0 calc(100% - 18px));box-shadow:none!important;backdrop-filter:blur(8px)!important}",
    G+" .gb-nome input{color:#fff!important;border-bottom-color:rgba(255,255,255,.2)!important;font-size:24px!important;text-shadow:0 0 14px var(--gb-placa-brilho)}",
    G+" .gb-nome input::placeholder{color:rgba(230,236,250,.55)}",
    G+" .gb-nome input+div{color:var(--gb-nome-sub)!important}",
    G+" .gb-nome>div:last-child>div:first-child>span{color:var(--gb-pv)!important}"+G+" .gb-nome>div:last-child>div:last-child>span{color:var(--gb-pa)!important}",
    G+" .gb-nome>div:last-child>div>div{background:rgba(255,255,255,.08)!important;border-color:rgba(255,255,255,.18)!important;height:9px!important}",
    N+" .gb-nome{filter:"+DESINV+"}",

    // ---------- rodapé ----------
    G+" .gb-rodape{background:var(--gb-rodape)!important;border-top:1px solid var(--gb-rodape-borda)!important;box-shadow:0 -10px 24px -16px rgba(0,0,0,.8)}",
    G+" .gb-rodape>span{color:var(--gb-rodape-txt)!important}"+G+" .gb-rodape>span:first-child{color:var(--gb-poder)!important}",
    G+" .gb-rodape b{display:inline-flex;align-items:center;justify-content:center;min-width:14px;background:rgba(255,255,255,.08)!important;border:1px solid rgba(255,255,255,.7)!important;border-radius:5px;color:#fff!important;font-family:'Saira',sans-serif!important;font-weight:700;font-size:10.5px}",
    G+" .gb-rodape button{background:var(--gb-rodape-bt)!important;border:1px solid var(--gb-rodape-borda)!important;color:#fff!important;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);padding:5px 18px!important}",
    G+" .gb-rodape button:hover{background:var(--gb-rodape-bt-hover)!important}",
    N+" .gb-rodape{filter:"+DESINV+"}",

    // ---------- estante ----------
    G+" .gb-heroi{background:var(--gb-carta)!important;border:1px solid var(--gb-carta-borda)!important;box-shadow:0 0 0 1px var(--gb-vidro-anel),0 22px 40px -22px rgba(0,0,0,.6)!important;backdrop-filter:blur(12px) saturate(1.3);transition:transform .3s cubic-bezier(.3,1.4,.5,1),box-shadow .3s ease!important}",
    G+" .gb-heroi:hover{transform:translateY(-6px)!important;box-shadow:0 0 0 1px rgba(var(--gb-acento),.9),0 0 26px rgba(var(--gb-acento),.45),0 30px 50px -24px rgba(0,0,0,.7)!important}",
    G+" .gb-vaga{background:var(--gb-vaga)!important;border:1px dashed var(--gb-vaga-borda)!important;backdrop-filter:blur(6px);transition:transform .3s cubic-bezier(.3,1.4,.5,1),box-shadow .3s ease,filter .3s ease}",
    G+" .gb-novo:hover{transform:translateY(-4px);filter:brightness(1.25);box-shadow:0 0 30px rgba(var(--gb-acento),.5)}",
    G+" .gb-nacao{transition:transform .3s cubic-bezier(.3,1.4,.5,1),box-shadow .3s ease,border-color .25s!important}",
    G+" .gb-nacao>span:first-child{transition:transform .8s cubic-bezier(.2,.8,.2,1)}",
    G+" .gb-nacao:hover{transform:translateY(-4px);box-shadow:0 0 22px rgba(var(--gb-acento),.4)!important}"+G+" .gb-nacao:hover>span:first-child{transform:scale(1.08)}",

    // ---------- modo leve ----------
    "html.gb-leve "+G+" .gb-ceu,html.gb-leve "+G+" .gb-nav::before,html.gb-leve "+G+" .gb-retvazio::before{animation:none!important}html.gb-leve "+G+" .gb-fag,html.gb-leve "+G+" .gb-raios{display:none!important}html.gb-leve "+G+" .gb-navcol{filter:none!important}html.gb-leve "+G+" .gb-painel,html.gb-leve "+G+" .gb-topo{backdrop-filter:blur(6px)!important}"
  ].join("\n");
  // ===== conteúdo das abas e janelas da ficha (fase 2) =====
  // A ficha escreve as cores direto em cada elemento por variáveis (--cN). Aqui: o Terra-Mar de dia troca o
  // marfim por branco-gelo (vidro), e as peças são reconhecidas pela variável que usam no estilo — assim os
  // estados (selecionado, ligado) que a ficha pinta com outras cores continuam valendo.
  var C = '.gb-palco .gb-corpo', T = '.gb-palco[data-tema="terramar"]', MOD = '.gb-palco [style*="tmModalIn"]';
  var par = function(a,b){ return C+' div[style*="var(--'+a+'),var(--'+b+')"]'; };
  var CARTOES = [par("c40","c141"),par("c40","c128"),par("c111","c112"),par("c138","c139"),par("c138","c162"),par("c164","c139"),par("c44","c116"),par("c111","c118"),par("c148","c149"),par("c155","c156"),par("c172","c173"),par("c196","c197"),par("c205","c206"),par("c40","c204"),par("c125","c238")];
  var PLACAS = [par("c95","c96"),par("c50","c136"),par("c230","c128")];
  // botões de alternância (Recentes/Antigas, Normal/Vantagem, filtros): o escolhido é pintado pela ficha com c91/c92
  // e os outros com c273/c274 ou c174/c180 — o escolhido ganha o feixe, os outros ficam vidro apagado
  var APAG = [C+' button[style*="var(--c273),var(--c274)"]', C+' button[style*="var(--c174),var(--c180)"]'];
  // (o botão de foto fica ao lado do "fixar" desligado e não é um grupo de escolha: fica fora)
  var ESCOLHIDO = [C+' *:has(> button[style*="var(--c273),var(--c274)"]) > button[style*="var(--c91),var(--c92)"]:not([aria-label*="foto"])', C+' *:has(> button[style*="var(--c174),var(--c180)"]) > button[style*="var(--c91),var(--c92)"]:not([aria-label*="foto"])'];
  css += "\n"+[
    T+"{--c91:#ffffff;--c92:#dfeaf3;--c111:rgba(255,255,255,.8);--c138:rgba(255,255,255,.86);--c95:rgba(255,255,255,.88);--c96:rgba(226,238,248,.7);--c103:#ffffff;--c198:rgba(255,255,255,.95);--c230:rgba(255,255,255,.9);--c273:rgba(255,255,255,.95);--c274:rgba(232,243,252,.9);--c320:rgba(255,255,255,.97);--c27:#ffffff;--c79:rgba(255,255,255,.8);--c50:rgba(255,255,255,.95);--c51:rgba(226,238,248,.9);--c201:rgba(255,255,255,.8);--c194:rgba(236,246,255,.6)}",
    // subtítulos: losango de cristal, rótulo em Cinzel na cor da tinta e filete de metal que some
    MOD+" span[style*=\"Cinzel\"][style*=\"uppercase\"]{color:var(--gb-sub-txt)!important}",
    MOD+" div[style*=\"width: 9px; height: 9px; transform: rotate(45deg)\"]{background:var(--gb-cristal)!important;box-shadow:0 0 0 1px rgba(255,255,255,.8),0 0 10px var(--gb-cristal-brilho)!important}",
    MOD+" div[style*=\"var(--c97),var(--c98)\"]{background:var(--gb-sub-linha)!important}",
    C+" span[style*=\"letter-spacing: 0.24em\"][style*=\"Cinzel\"]{color:var(--gb-sub-txt)!important;font-size:15px!important;letter-spacing:.2em!important;text-shadow:0 1px 0 var(--gb-tinta-luz)}",
    C+" div[style*=\"width: 9px; height: 9px; transform: rotate(45deg)\"],"+C+" span[style*=\"width: 9px; height: 9px; transform: rotate(45deg)\"]{width:12px!important;height:12px!important;background:var(--gb-cristal)!important;box-shadow:0 0 0 1px rgba(255,255,255,.8),0 0 10px var(--gb-cristal-brilho)!important}",
    C+" div[style*=\"var(--c97),var(--c98)\"]{background:var(--gb-sub-linha)!important;height:2px!important}",
    // cartões: sombra suave e brilho na aresta de cima (só nos que ainda não têm sombra própria)
    C+" div[style*=\"background: linear-gradient\"][style*=\"border: 1px solid\"]:not([style*=\"box-shadow\"]):not([style*=\"rotate(45deg)\"]){box-shadow:var(--gb-cartao-sombra),inset 0 1px 0 rgba(255,255,255,.35)}",
    // botões comuns viram vidro; os dourados viram metal com brilho; os estados pintados pela ficha ficam
    C+" button[style*=\"var(--c91),var(--c92)\"],"+MOD+" button[style*=\"var(--c91),var(--c92)\"]{background:var(--gb-bt2)!important;border-color:var(--gb-bt2-borda)!important;transition:transform .18s ease,box-shadow .22s ease,background .22s ease!important}",
    C+" button[style*=\"var(--c91),var(--c92)\"]:hover,"+MOD+" button[style*=\"var(--c91),var(--c92)\"]:hover{background:var(--gb-bt2-hover)!important;transform:translateY(-1px);box-shadow:0 6px 14px -8px rgba(var(--gb-acento),.6),0 0 0 1px rgba(var(--gb-acento),.35)}",
    C+" button[style*=\"var(--c65),var(--c66)\"],"+MOD+" button[style*=\"var(--c65),var(--c66)\"]{background:var(--gb-ouro)!important;color:var(--gb-ouro-txt)!important;border-color:var(--gb-ouro-borda)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 6px 14px -8px rgba(0,0,0,.6)!important;position:relative;overflow:hidden!important}",
    C+" button[style*=\"var(--c65),var(--c66)\"]::after,"+MOD+" button[style*=\"var(--c65),var(--c66)\"]::after{content:'';position:absolute;top:0;bottom:0;left:0;width:38%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent);transform:translateX(-140%) skewX(-18deg);pointer-events:none}",
    "@media (prefers-reduced-motion:no-preference){"+C+" button[style*=\"var(--c65),var(--c66)\"]:hover::after,"+MOD+" button[style*=\"var(--c65),var(--c66)\"]:hover::after{animation:gbVarre .8s ease}}",
    // campos: vidro fundo, filete de metal à esquerda, halo da aparência no foco
    C+" input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file]):not([style*=\"background: transparent\"]),"+C+" textarea:not([style*=\"background: transparent\"]),"+MOD+" textarea,"+MOD+" input[type=text]{background:var(--gb-campo)!important;border-color:var(--gb-campo-borda)!important;color:var(--gb-campo-txt)!important;border-left-color:var(--gb-metal-linha)!important;transition:box-shadow .2s ease,border-color .2s ease!important}",
    C+" input:focus,"+C+" textarea:focus,"+MOD+" textarea:focus,"+MOD+" input:focus{box-shadow:0 0 0 3px rgba(var(--gb-acento),.28)!important;border-color:rgba(var(--gb-acento),.85)!important;outline:none!important}",
    // losangos grandes (ícones de cartão, ranks, slots): brilho de cristal
    C+" div[style*=\"rotate(45deg)\"][style*=\"var(--c91),var(--c92)\"]{box-shadow:inset 0 0 14px rgba(255,255,255,.45),0 0 14px var(--gb-cristal-brilho)!important}",
    // janelas da ficha (nota rápida, atalhos, exportar, nações, forja, confirmações): vidro com o fio de luz
    MOD+"{backdrop-filter:blur(16px) saturate(1.3);box-shadow:0 0 0 1px var(--gb-vidro-anel),0 40px 80px -30px rgba(0,0,0,.7)!important}",
    MOD+"::before{content:'';position:absolute;left:0;right:0;top:0;height:3px;background:var(--gb-fio);pointer-events:none;z-index:5}",
    "html.gb-leve "+MOD+"{backdrop-filter:none}",
    // cartões (blocos e linhas de lista das abas): vidro com a borda da aparência, sobe de leve no mouse
    CARTOES.join(",")+"{background:var(--gb-cartao)!important;border-color:var(--gb-cartao-borda)!important;transition:transform .22s cubic-bezier(.3,1.3,.5,1),box-shadow .25s ease,border-color .25s ease!important}",
    CARTOES.map(function(s){ return s+":hover"; }).join(",")+"{border-color:var(--gb-cartao-hover)!important;box-shadow:0 0 0 1px var(--gb-cartao-hover),var(--gb-cartao-sombra)!important;transform:translateY(-1px)}",
    // placas de número (Nível, PV, PA, Rank, MOD, contadores): escuras, número claro
    PLACAS.join(",")+"{background:var(--gb-placa)!important;border-color:var(--gb-placa-borda)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 6px 12px -8px rgba(0,0,0,.7)!important}",
    PLACAS.map(function(s){ return s+">span"; }).join(",")+"{color:var(--gb-placa-rot)!important}",
    PLACAS.map(function(s){ return s+" b,"+s+" b *,"+s+" input"; }).join(",")+"{color:#fff!important;text-shadow:0 0 10px var(--gb-placa-brilho)}",
    // o valor de PV e PA nas placas mantém a cor da barra
    C+" div[title=\"Pontos de vida\"] b,"+C+" div[title=\"Pontos de vida\"] b *{color:var(--gb-pv)!important}"+C+" div[title=\"Pontos de armadura\"] b,"+C+" div[title=\"Pontos de armadura\"] b *{color:var(--gb-pa)!important}",
    PLACAS.map(function(s){ return s.replace(".gb-palco ", N+" "); }).join(",")+"{filter:"+DESINV+"}",
    // seletores da ficha (Raça, Classe, Origem…): campo de vidro com o filete de metal
    C+" button[style*=\"var(--c100)\"][style*=\"border-left: 3px\"]{background:var(--gb-campo)!important;border-color:var(--gb-campo-borda)!important;border-left-color:var(--gb-metal-linha)!important;color:var(--gb-campo-txt)!important}",
    C+" button[style*=\"var(--c100)\"][style*=\"border-left: 3px\"]:hover{box-shadow:0 0 0 3px rgba(var(--gb-acento),.22)}",
    // losangos de ícone (atributos, status, cartões): cristal suave
    C+" div[style*=\"rotate(45deg)\"][style*=\"var(--c91),var(--c131)\"],"+C+" div[style*=\"rotate(45deg)\"][style*=\"var(--c91),var(--c100)\"],"+C+" div[style*=\"rotate(45deg)\"][style*=\"var(--c91),var(--c92)\"]{background:var(--gb-suave)!important;border-color:var(--gb-suave-borda)!important}",
    APAG.join(",")+"{background:var(--gb-cartao)!important;border-color:var(--gb-cartao-borda)!important;opacity:.86!important;transition:opacity .2s ease,background .2s ease!important}",
    APAG.map(function(s){ return s+":hover"; }).join(",")+"{opacity:1!important;background:var(--gb-bt2-hover)!important}",
    // 5.6.3: o feixe some para a direita; num botão curto o texto ficava em cima da parte apagada (Normal, Recentes, Todas...)
    ESCOLHIDO.join(",")+"{background:var(--gb-m-feixe),linear-gradient(var(--gb-m-chip),var(--gb-m-chip))!important;border-color:rgba(255,255,255,.7)!important;color:#fff!important;text-shadow:0 1px 2px rgba(0,0,0,.6);box-shadow:0 0 14px var(--gb-feixe-brilho)!important}",
    ESCOLHIDO.map(function(s){ return s+" *"; }).join(",")+"{color:#fff!important}",
    // dados da aba Mesa: peças de vidro com o cristal no hover
    C+" button[style*=\"var(--c174),var(--c237)\"]{background:var(--gb-cartao)!important;border-color:var(--gb-cartao-borda)!important;transition:transform .22s cubic-bezier(.3,1.4,.5,1),box-shadow .25s ease!important}",
    C+" button[style*=\"var(--c174),var(--c237)\"]:hover{transform:translateY(-3px) scale(1.03);box-shadow:0 0 0 1px var(--gb-cartao-hover),0 10px 22px -10px rgba(var(--gb-acento),.7)!important}",
    // losango grande do slot de equipamento: cristal suave
    C+" div[style*=\"rotate(45deg)\"][style*=\"var(--c198),var(--c199)\"]{background:var(--gb-suave)!important;border-color:var(--gb-suave-borda)!important;box-shadow:inset 0 0 14px rgba(255,255,255,.4),0 0 16px var(--gb-cristal-brilho)!important}",
    // rank atual na linha de evolução: metal
    C+" div[style*=\"rotate(45deg)\"][style*=\"var(--c27)\"]{background:var(--gb-metal)!important;box-shadow:0 0 18px var(--gb-cristal-brilho),0 0 0 1px #fff!important}"
  ].join("\n");

  // ===== fase 3: telas de entrada =====
  css += "\n"+[
    // menu do título, como o do Versus: itens de vidro escuro com losango, o focado ganha o feixe e a tecla Enter
    G+" .gb-tmenu{display:flex;flex-direction:column;align-items:stretch;gap:10px;margin-top:40px;width:min(460px,80vw)}",
    G+" .gb-titem{all:unset;box-sizing:border-box!important;cursor:pointer;position:relative!important;display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:20px!important;min-width:0!important;margin:0!important;padding:13px 70px 13px 58px!important;font:600 16px 'Cinzel',serif!important;letter-spacing:.2em!important;text-transform:uppercase;color:#fff!important;background:linear-gradient(90deg,rgba(6,16,32,.72),rgba(6,16,32,.42) 70%,rgba(6,16,32,.1))!important;border:0!important;border-left:1px solid rgba(255,255,255,.35)!important;clip-path:polygon(0 0,100% 0,calc(100% - 18px) 100%,0 100%)!important;text-shadow:0 1px 3px rgba(0,0,0,.8);animation:none!important;box-shadow:none!important;transition:background .25s ease,padding .3s cubic-bezier(.3,1.3,.5,1),letter-spacing .25s ease!important}",
    G+" .gb-titem>span:first-child{display:none!important}",
    G+" .gb-titem::before{content:'';position:absolute;left:16px;top:50%;width:24px;height:24px;margin-top:-12px;transform:rotate(45deg);background:var(--gb-cristal);box-shadow:0 0 0 1px rgba(255,255,255,.85),0 0 10px var(--gb-cristal-brilho);transition:transform .3s cubic-bezier(.3,1.5,.5,1)}",
    G+" .gb-titem svg{position:absolute!important;left:22px;width:12px!important;height:12px!important;z-index:1;color:#fff}",
    G+" .gb-titem::after{content:'Enter';position:absolute;right:28px;top:50%;margin-top:-10px;height:20px;padding:0 8px;display:flex;align-items:center;border:1px solid rgba(255,255,255,.8);border-radius:5px;font:700 10px Saira,sans-serif;letter-spacing:.08em;color:#fff;opacity:0;transform:translateX(-6px);transition:opacity .2s ease,transform .25s ease}",
    G+" .gb-titem:hover,"+G+" .gb-titem:focus-visible{background:var(--gb-feixe)!important;padding-left:66px!important;letter-spacing:.24em!important;outline:none}",
    G+" .gb-titem:hover::before,"+G+" .gb-titem:focus-visible::before{background:var(--gb-metal);transform:rotate(45deg) scale(1.15)}",
    G+" .gb-titem:hover::after,"+G+" .gb-titem:focus-visible::after{opacity:1;transform:none}",
    G+" .gb-titem:hover svg,"+G+" .gb-titem:focus-visible svg{left:30px;color:var(--gb-metal-txt)}",
    G+" .gb-tprim{font-size:19px!important;padding-top:16px!important;padding-bottom:16px!important}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-tmenu>.gb-titem{animation:gbEntra .5s cubic-bezier(.2,.9,.3,1) both!important}"+G+" .gb-tmenu>.gb-titem:nth-child(2){animation-delay:.08s!important}"+G+" .gb-tmenu>.gb-titem:nth-child(3){animation-delay:.16s!important}"+G+" .gb-tmenu>.gb-titem:nth-child(4){animation-delay:.24s!important}}",
    // comandos do título (música): teclas da barra de comandos
    G+" .gb-tcmd{background:rgba(6,16,32,.6)!important;border:1px solid rgba(255,255,255,.55)!important;border-radius:6px;color:#fff!important;backdrop-filter:blur(6px);transition:background .2s ease,transform .2s ease!important}",
    G+" .gb-tcmd:hover{background:rgba(var(--gb-acento),.5)!important;transform:translateY(-1px)}",
    // estante: título com brilho e a barra de botões em vidro
    G+" .gb-etit{text-shadow:0 2px 22px rgba(var(--gb-acento),.55),0 0 2px rgba(255,255,255,.6)!important;letter-spacing:.18em!important}",
    G+" .gb-ebtns button{background:var(--gb-rodape-bt)!important;border:1px solid var(--gb-rodape-borda)!important;color:#fff!important;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);padding:8px 20px!important;transition:background .2s ease,transform .2s ease!important}",
    G+" .gb-ebtns button:hover{background:var(--gb-rodape-bt-hover)!important;transform:translateY(-1px)}",
    // cartas de herói: nome em Cinzel, rodapé de Nível/Poder em placa escura
    G+" .gb-heroi>span[style*=\"Marcellus\"]{font-family:'Cinzel',serif!important;font-size:20px!important;letter-spacing:.06em;color:var(--gb-tinta)!important}",
    G+" .gb-heroi>div:last-child{background:var(--gb-placa);border-top:1px solid var(--gb-placa-borda);margin:4px -18px -18px;padding:8px 0 10px;width:calc(100% + 36px)!important}",
    G+" .gb-heroi>div:last-child span{color:var(--gb-placa-rot)!important}"+G+" .gb-heroi>div:last-child b{color:#fff!important;text-shadow:0 0 10px var(--gb-placa-brilho)}",
    // janelas grandes (forja, história da nação, confirmações): vidro com fio de luz
    G+" .gb-janela{backdrop-filter:blur(18px) saturate(1.3);box-shadow:0 0 0 1px var(--gb-vidro-anel),0 40px 90px -30px rgba(0,0,0,.75)!important}",
    G+" .gb-janela::before{content:'';position:absolute;left:0;right:0;top:0;height:3px;background:var(--gb-fio);pointer-events:none;z-index:6}",
    "html.gb-leve "+G+" .gb-janela{backdrop-filter:none}"
  ].join("\n");
  // as janelas grandes ganham as mesmas peças do conteúdo (botões, campos, subtítulos, cartões, placas)
  (function(){
    var J='.gb-palco .gb-janela';
    css += "\n"+[
      J+" button[style*=\"var(--c91),var(--c92)\"]{background:var(--gb-bt2)!important;border-color:var(--gb-bt2-borda)!important}",
      J+" button[style*=\"var(--c91),var(--c92)\"]:hover{background:var(--gb-bt2-hover)!important;box-shadow:0 0 0 1px rgba(var(--gb-acento),.35)}",
      J+" button[style*=\"var(--c65),var(--c66)\"],"+J+" button[style*=\"var(--c227),var(--c291)\"]{background:var(--gb-ouro)!important;color:var(--gb-ouro-txt)!important;border-color:var(--gb-ouro-borda)!important}",
      J+" input:not([type=range]):not([type=checkbox]):not([style*=\"background: transparent\"]),"+J+" textarea{background:var(--gb-campo)!important;border-color:var(--gb-campo-borda)!important;color:var(--gb-campo-txt)!important}",
      J+" span[style*=\"Cinzel\"][style*=\"uppercase\"]{color:var(--gb-sub-txt)!important}",
      J+" div[style*=\"width: 9px; height: 9px; transform: rotate(45deg)\"]{background:var(--gb-cristal)!important;box-shadow:0 0 0 1px rgba(255,255,255,.8),0 0 10px var(--gb-cristal-brilho)!important}",
      J+" div[style*=\"var(--c97),var(--c98)\"]{background:var(--gb-sub-linha)!important}",
      J+" div[style*=\"background: linear-gradient\"][style*=\"border: 1px solid\"]:not([style*=\"rotate(45deg)\"]):not([style*=\"position: absolute\"]){background:var(--gb-cartao)!important;border-color:var(--gb-cartao-borda)!important}"
    ].join("\n");
  })();

  // heróis guardados e aviso de atualização (janelas do app): vidro escuro da aparência com o fio de luz
  css += "\n"+[
    ".tmo-hb{backdrop-filter:blur(6px)}",
    ".tmo-hb .cx,#tmo-upd{background:var(--gb-rol)!important;border:1px solid var(--gb-rol-borda)!important;box-shadow:0 0 0 1px var(--gb-vidro-anel),0 30px 70px -20px rgba(0,0,0,.85)!important;backdrop-filter:blur(14px)}",
    ".tmo-hb .cx::before,#tmo-upd::before{content:'';position:absolute;left:0;right:0;top:0;height:3px;background:var(--gb-fio);pointer-events:none}",
    "#tmo-upd{position:fixed}",
    ".tmo-hb .h{background:var(--gb-m-tab)!important;border-color:var(--gb-rol-borda)!important;transition:background .2s ease,transform .2s ease}.tmo-hb .h:hover{background:var(--gb-m-feixe)!important;transform:translateX(3px)}",
    ".tmo-hb button:not(.fx),#tmo-upd button:not(.x){background:var(--gb-ouro)!important;color:var(--gb-ouro-txt)!important;border-color:var(--gb-ouro-borda)!important}",
    "#tmo-upd .br i{background:linear-gradient(90deg,#1e78bd,#7fd3ff 70%,#fff)!important}",
    ".tmo-hb h4{text-shadow:0 0 18px rgba(var(--gb-acento),.5)}"
  ].join("\n");

  // Mapa (tela cheia): barra e painel lateral no vidro escuro da aparência, abas com feixe, ferramenta ativa em metal
  css += "\n"+[
    "#tmm .tmm-top{background:var(--gb-rodape)!important;border-bottom:1px solid var(--gb-rodape-borda)!important;box-shadow:0 1px 0 rgba(var(--gb-acento),.4),0 10px 26px -14px rgba(0,0,0,.8);backdrop-filter:blur(10px)}",
    "#tmm .tmm-top h2{letter-spacing:.2em;text-shadow:0 0 14px rgba(var(--gb-acento),.5)}",
    "#tmm .tmm-side{background:var(--gb-rol)!important;border-left:1px solid var(--gb-rol-borda)!important}",
    "#tmm .tmm-tab{transition:background .25s ease,color .2s ease}#tmm .tmm-tab.on{background:var(--gb-m-feixe)!important;color:#fff!important;border-color:transparent!important;text-shadow:0 1px 2px rgba(0,0,0,.7)}",
    "#tmm .tmm-tools{background:var(--gb-rol)!important;border-color:var(--gb-rol-borda)!important}",
    "#tmm .tmm-tl.on{background:var(--gb-metal)!important;color:var(--gb-metal-txt)!important;box-shadow:0 0 14px var(--gb-cristal-brilho)}",
    "#tmm .tmm-tl:not(.on):hover{background:var(--gb-m-tab-hover)!important;color:#fff!important}",
    "#tmm .tmm-bt{background:var(--gb-ouro)!important;color:var(--gb-ouro-txt)!important}"
  ].join("\n");

  // Painel do Mestre (mesa online): o mesmo menu de losangos e feixe, com a paleta da aparência
  var M='#tmo-p.grande';
  var R='.tmo-roll';
  css += "\n"+[
    M+" .tmo-tab{position:relative;background:var(--gb-m-tab)!important;border:0!important;border-left:1px solid var(--gb-nav-borda)!important;clip-path:none!important;color:var(--gb-m-txt)!important;gap:20px!important;padding:11px 14px 11px 16px!important;text-shadow:0 1px 2px rgba(0,0,0,.6);transition:background .25s ease,padding .28s cubic-bezier(.3,1.3,.5,1),color .2s ease!important}",
    M+" .tmo-tab::before{content:'';position:absolute;left:10px;top:50%;width:24px;height:24px;margin-top:-12px;transform:rotate(45deg);background:var(--gb-cristal);box-shadow:0 0 0 1px rgba(255,255,255,.75),0 0 8px var(--gb-cristal-brilho);transition:transform .3s cubic-bezier(.3,1.5,.5,1)}",
    M+" .tmo-tab svg{position:relative;z-index:1;color:#fff!important;width:14px!important;height:14px!important;margin-left:3px;filter:drop-shadow(0 1px 1px rgba(0,0,0,.7))}",
    M+" .tmo-tab:hover{transform:none!important;padding-left:19px!important;background:var(--gb-m-tab-hover)!important}",
    M+" .tmo-tab:hover::before{transform:rotate(45deg) scale(1.1)}",
    M+" .tmo-tab.on{color:#fff!important;padding-left:21px!important;background:var(--gb-m-feixe)!important;box-shadow:0 0 18px var(--gb-feixe-brilho);text-shadow:0 1px 2px rgba(0,0,0,.9),0 0 12px rgba(0,0,0,.5)}",
    M+" .tmo-tab.on::before{background:var(--gb-metal);transform:rotate(45deg) scale(1.14)}",
    M+" .tmo-tab.on svg{color:var(--gb-metal-txt)!important;filter:none}",
    M+" .tmo-tab .eb{background:rgba(255,255,255,.12)!important;color:#e6eefb!important}",
    M+" .tmo-gr{color:var(--gb-m-gr)!important;letter-spacing:.3em!important}",
    R+"{display:flex!important;flex-direction:column;flex-shrink:0;align-self:stretch;align-items:stretch!important;gap:0!important;padding:0!important;overflow:hidden;background:var(--gb-rol)!important;border:1px solid var(--gb-rol-borda)!important;border-left:0!important;border-radius:2px 14px 2px 14px;box-shadow:inset 0 3px 0 var(--c,#d8b46a),0 10px 22px -14px rgba(0,0,0,.8)}",
    R+" .q{padding:7px 12px 6px!important;background:linear-gradient(90deg,rgba(255,255,255,.1),rgba(255,255,255,0));border-bottom:1px solid var(--gb-rol-borda);display:flex;align-items:center;gap:6px}",
    R+" .l{padding:8px 12px 0;font:700 10.5px Cinzel,Georgia,serif!important;letter-spacing:.16em;text-transform:uppercase;color:var(--gb-rol-txt)!important}",
    R+" .n{grid-row:auto!important;grid-column:auto!important;margin:6px 12px 4px;padding:5px 0 7px;text-align:center!important;font-size:32px!important;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.16);box-shadow:inset 0 0 18px rgba(0,0,0,.35)}",
    R+".ex .n{font-size:38px!important}",
    R+" .dt{padding:0 12px 6px;text-align:center;grid-column:auto!important}",
    R+" .v{align-self:center;margin:0 12px 9px!important;padding:2px 10px;border:1px solid var(--c,#d8b46a);border-radius:2px 8px 2px 8px;color:var(--c,#f6e6bd)!important;background:rgba(0,0,0,.2)}",
    R+" .pr{justify-content:center;padding:0 12px 10px;margin:0!important}",
    "@media (prefers-reduced-motion:no-preference){"+R+"{animation:gbRolagem .45s cubic-bezier(.2,1.2,.4,1) both}}",
    "@keyframes gbRolagem{from{opacity:0;transform:translateY(10px) scale(.96)}to{opacity:1;transform:none}}"
  ].join("\n");

  // Painel do Mestre, fase 4: céu da aparência, brasão ao fundo, cabeçalhos com fio e varredura, blocos de vidro
  var HDS=[M+" .tmo-body .gph",M+" .tmo-body .cbh",M+" .tmo-body .tmo-cl2 .hd"], BLS=[M+" .tmo-body .sec",M+" .tmo-body .tmo-sec",M+" .tmo-body section.cd",M+" .tmo-body .cx"];
  function cada(l,suf){ return l.map(function(s){ return s+suf; }).join(","); }
  css += "\n"+[
    M+"{background:radial-gradient(110% 80% at 78% -12%,var(--gb-m-luz),transparent 62%),var(--gb-m-fundo)!important}",
    // brasão no painel (fixo), não no corpo: dentro do corpo rolável ele criava rolagem horizontal
    M+"::after{content:'';position:absolute;right:0;bottom:0;width:430px;height:430px;background:var(--gb-brasao) left 0 top 0/520px 520px no-repeat;opacity:var(--gb-brasao-op);pointer-events:none;z-index:-1}",
    M+" .tmo-hd{background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,0))!important;border-bottom-color:transparent!important;box-shadow:0 1px 0 rgba(255,255,255,.06)}",
    M+" .tmo-hd::after{content:'';position:absolute;left:0;right:0;bottom:0;height:1px;background:var(--gb-fio);opacity:.55;pointer-events:none}",
    M+" .tmo-hd{position:relative}",
    cada(HDS,"")+"{position:relative;overflow:hidden;flex-shrink:0;background:var(--gb-rol)!important;box-shadow:0 0 0 1px var(--gb-vidro-anel),0 18px 40px -22px rgba(0,0,0,.9)!important}",
    cada(HDS,"::before")+"{content:'';position:absolute;left:0;right:0;top:0;height:2px;background:var(--gb-fio);pointer-events:none}",
    cada(HDS,"::after")+"{content:'';position:absolute;top:0;bottom:0;left:0;width:34%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.16),transparent);transform:translateX(-120%) skewX(-18deg);opacity:0;pointer-events:none}",
    cada(HDS," h5")+","+M+" .tmo-cl2 .hd b,"+M+" .tmo-body .gph .tt b{text-shadow:0 0 18px var(--gb-feixe-brilho)}",
    cada(BLS,"")+"{position:relative;box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 14px 30px -20px rgba(0,0,0,.85)}",
    cada(BLS,"::before")+"{content:'';position:absolute;left:16px;right:16px;top:-1px;height:1px;background:var(--gb-fio);opacity:.5;pointer-events:none}",
    // entrada: só os elementos marcados na troca de seção (o que a seção redesenhar depois já entra pronto)
    "@media (prefers-reduced-motion:no-preference){"+M+" .gb-varre::after{animation:gbVarre 1.1s .15s cubic-bezier(.3,.8,.3,1)}"+M+" .gb-sobe{animation:gbSobeMesa .4s cubic-bezier(.2,.9,.3,1) both}}",
    // começa já meio visível: numa máquina lenta a seção nunca aparece vazia
    "@keyframes gbSobeMesa{from{opacity:.3;transform:translateY(10px)}to{opacity:1;transform:none}}",
    "html.gb-leve "+M+" .gb-sobe,html.gb-leve "+M+" .gb-varre::after{animation:none!important}"
  ].join("\n");

  // janelas da mesa (XP, loja, catálogo, exportar diário, mostrar, alvo, busca, backup) e o painel pequeno:
  // o vidro das janelas da ficha, com o fio de luz no topo
  var WIN=["#tmo-p:not(.grande)","#tmo-o .cx","#tmo-dgx .cx",".tmo-alvo .cx",".tmo-rcm .cx","#tmx-bk .c","#tmx-bs .c","#tmx-gd .c"];
  css += "\n"+[
    WIN.slice(1).join(",")+"{position:relative}",
    // vidro por cima de um fundo sólido da aparência: legível mesmo sem desfoque (modo leve, celular)
    WIN.join(",")+"{background:var(--gb-rol),var(--gb-m-fundo)!important;border-color:var(--gb-rol-borda)!important;box-shadow:0 0 0 1px var(--gb-vidro-anel),0 30px 70px -20px rgba(0,0,0,.85)!important;backdrop-filter:blur(14px)}",
    cada(WIN,"::before")+"{content:'';position:absolute;left:0;right:0;top:0;height:3px;background:var(--gb-fio);pointer-events:none;z-index:2}",
    "#tmo-p:not(.grande) .tmo-hd{background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,0))!important}",
    "#tmo-p:not(.grande) .tmo-tab.on{text-shadow:0 0 12px var(--gb-feixe-brilho)}",
    "html.gb-leve #tmo-p:not(.grande),html.gb-leve #tmo-o .cx,html.gb-leve #tmo-dgx .cx,html.gb-leve .tmo-rcm .cx{backdrop-filter:none}"
  ].join("\n");

  function poeCss(){
    if(document.getElementById("gb-css")) return;
    var s=document.createElement("style"); s.id="gb-css"; s.textContent=css; (document.head||document.documentElement).appendChild(s);
  }

  // ---------- Opções: cartões de prévia das aparências (5.6) ----------
  // a miniatura mostra a OUTRA paleta, então usa cores fixas; o cartão em volta segue a aparência atual
  var AP={
    dia:     {ceu:"radial-gradient(60% 40% at 30% 70%,rgba(255,255,255,.85),transparent 70%),radial-gradient(50% 35% at 80% 40%,rgba(255,255,255,.7),transparent 70%),linear-gradient(180deg,#3f97dc,#a9d8f7)", topo:"rgba(255,255,255,.8)", cr:"linear-gradient(135deg,#bfeaff,#2c8fd6)", vidro:"rgba(255,255,255,.78)", vb:"rgba(255,255,255,.95)", tx:"#2a4a6b", pl:"#0f2a46", plb:"#d8b46a"},
    noite:   {ceu:"radial-gradient(1px 1px at 20% 30%,#fff,transparent),radial-gradient(1px 1px at 70% 20%,#fff,transparent),radial-gradient(1.5px 1.5px at 85% 60%,#fff,transparent),radial-gradient(1px 1px at 40% 75%,#cfe6ff,transparent),radial-gradient(40% 30% at 80% 15%,rgba(180,210,255,.35),transparent),linear-gradient(180deg,#071528,#173a63)", topo:"rgba(8,22,40,.88)", cr:"linear-gradient(135deg,#dff3ff,#3d7fb8)", vidro:"rgba(12,32,56,.82)", vb:"rgba(140,190,240,.45)", tx:"#cfe3f3", pl:"#06121f", plb:"#e6d3a0"},
    blood:   {ceu:"radial-gradient(3px 3px at 25% 80%,rgba(255,120,60,.9),transparent),radial-gradient(2px 2px at 65% 65%,rgba(255,90,50,.8),transparent),radial-gradient(70% 50% at 50% 110%,rgba(200,40,60,.55),transparent),linear-gradient(180deg,#1a0609,#3a0d16)", topo:"rgba(18,6,8,.92)", cr:"linear-gradient(135deg,#ff8a96,#8a1022)", vidro:"rgba(30,10,14,.88)", vb:"rgba(229,185,93,.5)", tx:"#ead7c0", pl:"#0b0304", plb:"#c8283c"},
    oblivion:{ceu:"radial-gradient(30% 30% at 70% 40%,transparent 55%,rgba(240,185,120,.55) 60%,transparent 66%),radial-gradient(70% 60% at 70% 40%,rgba(143,107,255,.45),transparent 70%),linear-gradient(180deg,#05040f,#1a1440)", topo:"rgba(18,14,40,.92)", cr:"linear-gradient(135deg,#e2d4ff,#5b3fc4)", vidro:"rgba(28,22,62,.84)", vb:"rgba(240,185,120,.45)", tx:"#e2d9fb", pl:"#0a0820", plb:"#f0b978"}
  };
  css += "\n"+[
    G+" .gb-aps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:0 0 16px}",
    "@media (max-width:900px){"+G+" .gb-aps{grid-template-columns:repeat(2,minmax(0,1fr))}}",
    G+" .gb-ap{position:relative!important;display:flex!important;flex-direction:column!important;gap:8px!important;padding:8px 8px 10px!important;box-sizing:border-box!important;min-width:0;background:var(--gb-cartao)!important;border:1px solid var(--gb-cartao-borda)!important;box-shadow:0 10px 24px -16px var(--gb-cartao-sombra);transition:transform .25s cubic-bezier(.3,1.4,.5,1),box-shadow .25s ease,border-color .2s ease}",
    G+" .gb-ap:hover{transform:translateY(-4px);border-color:var(--gb-metal-linha)!important;box-shadow:0 16px 30px -16px var(--gb-cartao-sombra),0 0 0 1px var(--gb-metal-linha)}",
    G+" .gb-ap:focus-visible{outline:2px solid var(--gb-metal-linha);outline-offset:2px}",
    G+" .gb-ap[data-on=\"1\"]{border-color:transparent!important;box-shadow:0 0 0 2px var(--gb-metal-linha),0 0 22px var(--gb-feixe-brilho),0 14px 28px -16px var(--gb-cartao-sombra)}",
    G+" .gb-ap-mini{position:relative;display:block;height:96px;overflow:hidden;border-radius:2px 12px 2px 12px}",
    G+" .gb-ap-mini i{position:absolute;display:block}",
    G+" .gb-ap-ceu{inset:0}",
    G+" .gb-ap-topo{left:0;right:0;top:0;height:13px}",
    G+" .gb-ap-menu{left:8px;top:22px;width:10px;bottom:14px}",
    G+" .gb-ap-menu i{position:relative!important;width:9px;height:9px;margin:0 0 8px;transform:rotate(45deg);box-shadow:0 0 0 1px rgba(255,255,255,.7)}",
    G+" .gb-ap-vidro{left:28px;right:10px;top:22px;bottom:10px;border:1px solid;padding:7px 8px}",
    G+" .gb-ap-vidro i{position:relative!important;height:3px;margin:0 0 6px;border-radius:2px;opacity:.75}",
    G+" .gb-ap-vidro i:nth-child(1){width:55%;height:5px}"+G+" .gb-ap-vidro i:nth-child(2){width:80%}"+G+" .gb-ap-vidro i:nth-child(3){width:62%}",
    G+" .gb-ap-placa{right:16px;bottom:16px;width:44px;height:12px;transform:skewX(-14deg)}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-ap[data-on=\"1\"] .gb-ap-mini::after{content:'';position:absolute;top:0;bottom:0;width:40%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);animation:gbVarre 2.6s 0s ease-in-out infinite}}",
    "html.gb-leve "+G+" .gb-ap .gb-ap-mini::after{animation:none!important;display:none}",
    G+" .gb-ap-nome{display:flex;flex-direction:column;gap:1px;padding:0 4px}",
    G+" .gb-ap-nome b{font:700 13px Cinzel,Georgia,serif;letter-spacing:.12em;text-transform:uppercase;color:var(--gb-tinta)}",
    G+" .gb-ap-nome small{font-size:11.5px;color:var(--gb-sub-txt)}",
    G+" .gb-ap-uso{position:absolute;right:12px;top:12px;padding:2px 8px;font:700 10px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;background:var(--gb-metal);color:var(--gb-metal-txt);box-shadow:0 2px 8px rgba(0,0,0,.35);opacity:0;transform:translateY(-4px);transition:opacity .25s ease,transform .25s ease}",
    G+" .gb-ap[data-on=\"1\"] .gb-ap-uso{opacity:1;transform:none}",
    // noite do Terra-Mar: a tela é invertida por filtro, então a miniatura desfaz a inversão para mostrar as cores reais
    N+" .gb-ap-mini,"+N+" .gb-ap-uso{filter:"+DESINV+"}"
  ].concat(Object.keys(AP).map(function(k){ var c=AP[k], s=G+' .gb-ap[data-ap="'+k+'"]';
    return s+" .gb-ap-ceu{background:"+c.ceu+"}"+s+" .gb-ap-topo{background:"+c.topo+"}"+s+" .gb-ap-menu i{background:"+c.cr+"}"+
      s+" .gb-ap-vidro{background:"+c.vidro+";border-color:"+c.vb+"}"+s+" .gb-ap-vidro i{background:"+c.tx+"}"+s+" .gb-ap-placa{background:"+c.pl+";border-left:3px solid "+c.plb+"}"; })).join("\n");

  // ---------- Habilidades: anel de recarga (5.6) ----------
  css += "\n"+[
    G+"{--gb-anel-cor:#3fb4f0;--gb-anel-trilho:rgba(6,18,31,.55)}",
    // 5.6.3: o palco corta o que passa da borda, mas com "hidden" ainda podia ser rolado por código
    // (rolar a faixa de abas no celular empurrava a ficha inteira para o lado). "clip" não rola nunca.
    G+"{overflow:clip!important}",
    // 5.6.5: cada linha de habilidade/item é uma camada própria (position:relative; z-index:1): um menu aberto
    // (Recarga, Recupera, Alvos, Lv...) ficava por baixo da linha seguinte. A linha com menu aberto sobe.
    G+" [style*='z-index: 1;']:has([style*='z-index: 40']){z-index:45!important}",
    G+'[data-tema="blood"]{--gb-anel-cor:#e0384f;--gb-anel-trilho:rgba(20,4,7,.6)}',
    G+'[data-tema="oblivion"]{--gb-anel-cor:#a184ff;--gb-anel-trilho:rgba(10,8,26,.6)}',
    G+" .gb-anel{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;width:52px;height:52px;border-radius:50%;box-shadow:0 0 12px rgba(0,0,0,.25),0 0 14px color-mix(in srgb,var(--gb-anel-cor) 45%,transparent)}",
    G+" .gb-anel::before{content:'';position:absolute;inset:5px;border-radius:50%;background:radial-gradient(circle at 50% 30%,#1b3350,#071423);box-shadow:inset 0 1px 0 rgba(255,255,255,.15)}",
    G+'[data-tema="blood"] .gb-anel::before{background:radial-gradient(circle at 50% 30%,#3a121a,#0c0405)}',
    G+'[data-tema="oblivion"] .gb-anel::before{background:radial-gradient(circle at 50% 30%,#2a2160,#09071c)}',
    G+" .gb-anel b,"+G+" .gb-anel small{position:relative;z-index:1;color:#fff;line-height:1}",
    G+" .gb-anel b{font:700 18px Cinzel,Georgia,serif}",
    G+" .gb-anel small{font-size:8.5px;letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.75);margin-top:1px}",
    "@media (prefers-reduced-motion:no-preference){"+G+" .gb-anel{animation:gbAnelEntra .5s cubic-bezier(.3,1.4,.5,1) both}}",
    "@keyframes gbAnelEntra{from{transform:scale(.6) rotate(-90deg);opacity:0}to{transform:none;opacity:1}}",
    // nasce escuro: à noite (tela invertida por filtro) desfaz a inversão
    N+" .gb-anel{filter:"+DESINV+"}"
  ].join("\n");

  // ---------- animações prometidas no plano (5.6): dados, números, convite do título ----------
  css += "\n"+[
    // rolagem: raios no crítico, tremor e brasa vermelha na falha extrema
    G+" .gb-roldiam::before{content:'';position:absolute;inset:-70px;border-radius:50%;pointer-events:none;opacity:0;background:repeating-conic-gradient(from 0deg,rgba(255,226,150,0) 0deg 7deg,rgba(255,226,150,.6) 8.5deg 9.5deg,rgba(255,226,150,0) 11deg 18deg);-webkit-mask:radial-gradient(circle,#000 28%,transparent 70%);mask:radial-gradient(circle,#000 28%,transparent 70%)}",
    G+' .gb-rolagem[data-res="crit"] .gb-roldiam::before{opacity:1}',
    G+' .gb-rolagem[data-res="falha"] .gb-roldiam::before{opacity:1;background:radial-gradient(circle,rgba(200,40,40,.5),transparent 62%)}',
    "@media (prefers-reduced-motion:no-preference){"+
      G+' .gb-rolagem[data-res="crit"] .gb-roldiam::before{animation:gbRaios 1.1s cubic-bezier(.2,.9,.3,1) both,gbGira 24s 1.1s linear infinite}'+
      G+' .gb-rolagem[data-res="falha"] .gb-roldiam{animation:gbTremor .55s .5s cubic-bezier(.36,.07,.19,.97) both}'+
    "}",
    "@keyframes gbRaios{from{transform:scale(.5) rotate(-40deg);opacity:0}45%{opacity:1}to{transform:scale(1) rotate(0);opacity:1}}",
    "@keyframes gbGira{to{transform:rotate(360deg)}}",
    "@keyframes gbTremor{10%,90%{transform:translateX(-2px)}20%,80%{transform:translateX(4px)}30%,50%,70%{transform:translateX(-7px)}40%,60%{transform:translateX(7px)}}",
    "html.gb-leve "+G+" .gb-roldiam,html.gb-leve "+G+" .gb-roldiam::before{animation:none!important}",
    N+" .gb-roldiam::before{filter:"+DESINV+"}",
    // número contando: a cópia por cima conta, o original fica invisível até o fim
    G+" .gb-rolnum.gb-contando{color:transparent!important;text-shadow:none!important}",
    G+" .gb-conta{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:'Cinzel',serif;font-size:68px;line-height:1;pointer-events:none;font-variant-numeric:tabular-nums}",
    // números do topo: dano em vermelho, cura em verde, por um instante
    G+" .gb-placa b.gb-perda{animation:gbPerda .9s ease-out}"+G+" .gb-placa b.gb-ganho{animation:gbGanho .9s ease-out}",
    "@keyframes gbPerda{0%{color:#ff5a6e;text-shadow:0 0 14px rgba(255,60,80,.9);transform:scale(1.18)}100%{transform:none}}",
    "@keyframes gbGanho{0%{color:#5df59a;text-shadow:0 0 14px rgba(60,230,140,.9);transform:scale(1.18)}100%{transform:none}}",
    // título: convite da trilha pulsa devagar enquanto a trilha não tocou
    "@media (prefers-reduced-motion:no-preference){.gb-convite{animation:gbConvite 2.6s ease-in-out infinite}}",
    "@keyframes gbConvite{0%,100%{opacity:.72;box-shadow:0 0 0 rgba(255,255,255,0)}50%{opacity:1;box-shadow:0 0 22px rgba(255,255,255,.28)}}",
    "html.gb-leve .gb-convite{animation:none!important}"
  ].join("\n");

  // ---------- subida de nível: medalha girando, feixe e fagulhas (5.6) ----------
  css += "\n"+[
    ".gb-medalha{position:fixed;inset:0;z-index:2147480000;display:flex;align-items:center;justify-content:center;pointer-events:none;background:radial-gradient(circle at 50% 50%,rgba(4,10,22,.55),rgba(4,10,22,.25) 34%,transparent 62%)}",
    ".gb-medalha .md-raios{position:absolute;width:520px;height:520px;border-radius:50%;background:repeating-conic-gradient(from 0deg,transparent 0deg 8deg,rgba(255,236,180,.45) 10deg 11deg,transparent 13deg 22deg);-webkit-mask:radial-gradient(circle,#000 22%,transparent 68%);mask:radial-gradient(circle,#000 22%,transparent 68%)}",
    ".gb-medalha .md-feixe{position:absolute;width:760px;height:120px;background:radial-gradient(50% 50% at 50% 50%,rgba(255,255,255,.75),rgba(var(--gb-acento),.35) 40%,transparent 72%);filter:blur(6px)}",
    ".gb-medalha .md-disco{position:relative;width:150px;height:150px;display:flex;flex-direction:column;align-items:center;justify-content:center}",
    ".gb-medalha .md-disco::before{content:'';position:absolute;inset:0;transform:rotate(45deg);background:var(--gb-metal);border:3px solid rgba(255,255,255,.85);box-shadow:0 0 40px rgba(255,226,150,.8),inset 0 0 26px rgba(0,0,0,.25)}",
    ".gb-medalha .md-disco::after{content:'';position:absolute;inset:16px;transform:rotate(45deg);border:1px solid rgba(0,0,0,.25)}",
    ".gb-medalha small,.gb-medalha b{position:relative;z-index:1;color:var(--gb-metal-txt);line-height:1}",
    ".gb-medalha small{font:700 11px Cinzel,Georgia,serif;letter-spacing:.24em}",
    ".gb-medalha b{font:700 52px Cinzel,Georgia,serif}",
    ".gb-medalha .md-txt{position:absolute;top:calc(50% + 128px);padding:8px 26px;font:700 16px Cinzel,Georgia,serif;letter-spacing:.22em;text-transform:uppercase;color:#fff;background:linear-gradient(90deg,transparent,rgba(0,0,0,.55) 20%,rgba(0,0,0,.55) 80%,transparent);text-shadow:0 0 14px rgba(var(--gb-acento),.9)}",
    ".gb-medalha .md-fag{position:absolute;width:8px;height:8px;transform:rotate(45deg);background:#fff;box-shadow:0 0 10px 2px rgba(255,226,150,.9)}",
    "@media (prefers-reduced-motion:no-preference){",
    "  .gb-medalha{animation:mdSai .5s 2.3s ease-in both}",
    "  .gb-medalha .md-disco{animation:mdGira .9s cubic-bezier(.2,1.3,.4,1) both}",
    "  .gb-medalha .md-raios{animation:mdRaios 1s ease-out both,gbGira 16s 1s linear infinite}",
    "  .gb-medalha .md-feixe{animation:mdFeixe .9s ease-out both}",
    "  .gb-medalha .md-txt{animation:mdTxt .6s .35s cubic-bezier(.2,1.2,.4,1) both}",
    "  .gb-medalha .md-fag{animation:mdFag 1.3s cubic-bezier(.15,.7,.3,1) both}",
    "}",
    "@media (prefers-reduced-motion:reduce){.gb-medalha{animation:mdSai .4s 1.8s ease-in both}}",
    "@keyframes mdGira{from{transform:scale(.3) rotateY(540deg);opacity:0}70%{transform:scale(1.08) rotateY(0)}to{transform:none;opacity:1}}",
    "@keyframes mdRaios{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}",
    "@keyframes mdFeixe{from{transform:scaleX(.1);opacity:0}40%{opacity:1}to{transform:none;opacity:.8}}",
    "@keyframes mdTxt{from{transform:translateY(14px);opacity:0}to{transform:none;opacity:1}}",
    "@keyframes mdFag{from{transform:translate(0,0) rotate(45deg) scale(1);opacity:1}to{transform:translate(var(--fx),var(--fy)) rotate(45deg) scale(.2);opacity:0}}",
    "@keyframes mdSai{to{opacity:0}}",
    "html.gb-leve .gb-medalha .md-fag{display:none}html.gb-leve .gb-medalha .md-raios{animation:none}"
  ].join("\n");
  var nvlChave=null, nvlAnt=null;
  function medalha(n){
    var v=document.querySelector(".gb-medalha"); if(v) v.remove();
    var m=document.createElement("div"); m.className="gb-medalha"; m.setAttribute("role","status"); m.setAttribute("aria-live","polite");
    m.innerHTML='<i class="md-raios"></i><i class="md-feixe"></i><span class="md-disco"><small>Nível</small><b></b></span><span class="md-txt">Subiu de nível!</span>';
    m.querySelector("b").textContent=String(n);
    if(!document.documentElement.classList.contains("gb-leve")) for(var i=0;i<12;i++){ var f=document.createElement("i"); f.className="md-fag"; var a=i/12*Math.PI*2+Math.random()*.4, d=150+Math.random()*120;
      f.style.setProperty("--fx",Math.round(Math.cos(a)*d)+"px"); f.style.setProperty("--fy",Math.round(Math.sin(a)*d)+"px"); f.style.animationDelay=(Math.random()*.15).toFixed(2)+"s"; m.appendChild(f); }
    document.body.appendChild(m); setTimeout(function(){ if(m.parentNode) m.remove(); }, 2900);
  }
  function vigiarNivel(){
    var b=palco && palco.querySelector(".gb-nvl"), I=root.__terramarInst; if(!b || !I || !I.state) return;
    var chave=(I.state.heroiAtual||"")+"|"+(I.state.nome||""), n=parseInt(b.textContent,10); if(isNaN(n)) return;
    // outro herói, ficha recém-carregada ou alheia (mestre abrindo ficha de jogador): só memoriza
    if(chave!==nvlChave || root.__terramarAlheio){ nvlChave=chave; nvlAnt=n; return; }
    if(nvlAnt!==null && n>nvlAnt) medalha(n);
    nvlAnt=n;
  }

  // ---------- verificação 5.6: contraste medido nas telas (texto x fundo) ----------
  css += "\n"+[
    // moedas do topo: rótulo e glifo na cor da moeda, mais claros sobre a placa escura
    G+" .gb-moeda > span:first-child,"+G+" .gb-moeda > span > span{filter:brightness(1.75) saturate(.85)}",
    // "Lv." das habilidades: cor de rótulo
    G+" .gb-lvrot{color:var(--gb-sub-txt)!important;font-weight:700}",
    // convite do retrato sobre as nuvens do dia: placa de vidro por trás
    CL+":not([data-noite=\"1\"]) .gb-retdica{background:rgba(255,255,255,.6);padding:7px 14px;border-radius:2px 10px 2px 10px;box-shadow:0 0 0 1px rgba(255,255,255,.8);backdrop-filter:blur(4px)}",
    // contador dentro de um chip escolhido (Todas · 1): pastilha escura para o número branco
    ESCOLHIDO.map(function(s){ return s+' span[style*="min-width: 18px"]'; }).join(",")+"{background:rgba(6,20,40,.55)!important;border-color:rgba(255,255,255,.45)!important}",
    // à noite o losango do retrato vazio brilha claro: o convite usa letra clara com sombra escura
    N+" .gb-retdica,"+N+" .gb-retdica b{color:#eef5ff!important;text-shadow:0 1px 3px rgba(0,10,25,.95),0 0 14px rgba(0,10,25,.7)!important}",
    // escolhido no dia: o feixe é claro, então a letra branca ganha sombra mais firme
    ESCOLHIDO.map(function(s){ return s.replace(".gb-palco ",CL+" "); }).join(",")+"{text-shadow:0 1px 2px rgba(6,30,60,.9),0 0 8px rgba(6,30,60,.5)!important}",
    // categorias das anotações: as cores nasceram para o fundo claro; em Blood e Oblivion o texto usa a versão clara
  ].concat([["31, 95, 128","#6cc0ea"],["138, 106, 31","#e6bd5c"],["104, 71, 155","#b89cf0"],["28, 117, 48","#64d681"],["163, 40, 60","#ff7186"],["163, 74, 21","#ff9d62"]].map(function(c){
    // só na aba Anotações: as mesmas cores aparecem em outros lugares (o rótulo de PV no Blood é o mesmo carmesim do "Segredo")
    return ['blood','oblivion'].map(function(tm){ return G+'[data-tema="'+tm+'"][data-aba="anotacoes"] .gb-corpo [style*="color: rgb('+c[0]+')"]:not([style*="background: rgb('+c[0]+')"])'; }).join(",")+"{color:"+c[1]+"!important}"; })).concat([
    // anel de recarga: unidade mais legível
    G+" .gb-anel small{color:rgba(255,255,255,.92)!important;font-size:9px!important;font-weight:700}"
  ]).join("\n");

  // ---------- tons da mesa: a mesa online nasceu azul-marinho; em Blood e Oblivion ----------
  // lemos as regras da mesa e regravamos só as cores de estrutura (superfícies azul-escuras e
  // textos azul-claros) girando o matiz para a aparência. Cores com sentido de jogo ficam:
  // PA azul, vida verde, dano vermelho, ouro. Prefixo :where() = mesma especificidade do
  // original; a folha entra depois dos originais e o gb-css vai para o fim, por cima de tudo.
  var MESA_SEL=/(?:[#.])(?:tmo|tmx|tmt|tmm|tmr|tmu|tmf)(?:-|\b)|\.tm-/;
  var SEMANTICA=/\.pa\b|\bpa i\b|\.mana|\.k-pa|\.tmo-bar\.pa/;
  var PROPS=/^(color|background-color|background-image|border-(top|right|bottom|left)-color|outline-color|box-shadow|text-shadow|fill|stroke|caret-color|accent-color|text-decoration-color|column-rule-color)$/;
  var GIRO={
    blood:   { escuro:{h:350,s:.8,l:.72,smax:.6}, claro:{h:33,s:.55,l:1}, vivo:{h:352,s:.95,l:.9} },
    oblivion:{ escuro:{h:250,s:.8,l:.98,smax:.6}, claro:{h:258,s:.9,l:1},  vivo:{h:258,s:.95,l:1} }
  };
  function hsl(r,g,b){ r/=255; g/=255; b/=255; var mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2, h=0, s=0, d=mx-mn;
    if(d){ s=l>.5? d/(2-mx-mn) : d/(mx+mn); h= mx===r? (g-b)/d+(g<b?6:0) : mx===g? (b-r)/d+2 : (r-g)/d+4; h*=60; } return [h,s,l]; }
  function rgb(h,s,l){ h=((h%360)+360)%360/360; function f(p,q,t){ if(t<0)t+=1; if(t>1)t-=1; return t<1/6? p+(q-p)*6*t : t<1/2? q : t<2/3? p+(q-p)*(2/3-t)*6 : p; }
    if(!s){ var v=Math.round(l*255); return [v,v,v]; } var q=l<.5? l*(1+s) : l+s-l*s, p=2*l-q; return [f(p,q,h+1/3),f(p,q,h),f(p,q,h-1/3)].map(function(x){ return Math.round(x*255); }); }
  function girarCor(r,g,b,a,giro){
    var c=hsl(r,g,b), h=c[0], s=c[1], l=c[2];
    if(h<195 || h>235 || s<.12) return null;
    var k = l<.5 ? giro.escuro : (s<.75 && l>=.6 ? giro.claro : giro.vivo);
    var ns=s*k.s; if(k.smax) ns=Math.min(ns,k.smax);
    var o=rgb(k.h, ns, Math.min(1,l*k.l));
    return a===1 ? "rgb("+o.join(", ")+")" : "rgba("+o.join(", ")+", "+a+")";
  }
  function girarValor(v,giro){
    if(!v) return null; var mudou=false;
    var n=v.replace(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:\s*[,\/]\s*([\d.]+%?))?\s*\)|#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g, function(m,r,g,b,a,hx){
      var R,G,B,A=1;
      if(hx){ if(hx.length===3) hx=hx.replace(/./g,"$&$&"); R=parseInt(hx.slice(0,2),16); G=parseInt(hx.slice(2,4),16); B=parseInt(hx.slice(4,6),16); }
      else { R=+r; G=+g; B=+b; if(a!==undefined) A= /%$/.test(a)? parseFloat(a)/100 : +a; }
      var x=girarCor(R,G,B,A,giro); if(x){ mudou=true; return x; } return m; });
    return mudou ? n : null;
  }
  var PROPS_CURTAS=/^(background|border|border-(top|right|bottom|left)|border-color|outline|column-rule|text-decoration)$/;
  function partirDecl(s){ var out=[], dentro=0, aspa="", ini=0; for(var i=0;i<s.length;i++){ var ch=s[i];
      if(aspa){ if(ch===aspa) aspa=""; continue; } if(ch==='"'||ch==="'"){ aspa=ch; continue; }
      if(ch==="(") dentro++; else if(ch===")") dentro--; else if(ch===";"&&!dentro){ out.push(s.slice(ini,i)); ini=i+1; } }
    out.push(s.slice(ini)); return out.filter(function(x){ return x.trim(); }); }
  function partirSel(s){ var out=[], dentro=0, ini=0; for(var i=0;i<s.length;i++){ var ch=s[i]; if(ch==="(") dentro++; else if(ch===")") dentro--; else if(ch===","&&!dentro){ out.push(s.slice(ini,i).trim()); ini=i+1; } } out.push(s.slice(ini).trim()); return out; }
  function regrasDe(lista, tema, giro, saida){
    for(var i=0;i<lista.length;i++){ var r=lista[i];
      if(r.cssRules && r.media){ var dentro=[]; regrasDe(r.cssRules, tema, giro, dentro); if(dentro.length) saida.push("@media "+r.media.mediaText+"{"+dentro.join("\n")+"}"); continue; }
      if(!r.selectorText || !r.style || !MESA_SEL.test(r.selectorText) || r.selectorText.indexOf(".gb-")>=0) continue;
      var sels=partirSel(r.selectorText).filter(function(x){ return !SEMANTICA.test(x); }); if(!sels.length) continue;
      // lido do texto da regra: com "all:unset" o Chromium não devolve as longhands pelo CSSOM
      var dec=[];
      partirDecl(r.style.cssText).forEach(function(d){ var k=d.indexOf(":"); if(k<1) return;
        var pr=d.slice(0,k).trim().toLowerCase(), v=d.slice(k+1).trim(), imp=/!\s*important\s*$/i.test(v);
        if(!PROPS.test(pr) && !PROPS_CURTAS.test(pr)) return;
        if(imp) v=v.replace(/!\s*important\s*$/i,"").trim();
        var nv=girarValor(v, giro); if(nv) dec.push(pr+":"+nv+(imp?"!important":"")); });
      if(dec.length) saida.push(sels.map(function(x){ return ':where(html[data-tm="'+tema+'"]) '+x; }).join(",")+"{"+dec.join(";")+"}");
    }
  }
  var assinaturaTons="";
  function tonsDaMesa(){
    var folhas=[].slice.call(document.querySelectorAll("style")).filter(function(s){ return s.id!=="gb-css" && s.id!=="gb-mesa-tons" && s.id!=="tm-tema"; });
    var ass=folhas.map(function(s){ return (s.id||"")+":"+s.textContent.length; }).join("|"); if(ass===assinaturaTons) return; assinaturaTons=ass;
    var saida=[];
    Object.keys(GIRO).forEach(function(tema){ folhas.forEach(function(s){ try{ if(s.sheet) regrasDe(s.sheet.cssRules, tema, GIRO[tema], saida); }catch(e){} }); });
    var el=document.getElementById("gb-mesa-tons"); if(!el){ el=document.createElement("style"); el.id="gb-mesa-tons"; }
    el.textContent=saida.join("\n");
    var cab=document.head||document.documentElement; cab.appendChild(el);
    var gb=document.getElementById("gb-css"); if(gb) cab.appendChild(gb);
  }
  // troca de seção no Painel do Mestre: liga .gb-entra no corpo por um instante (entrada e varredura de luz)
  var secAtual=null, entraT=null;
  // o observador do corpo roda como microtarefa: a classe entra antes da pintura, sem piscar
  var corpoVisto=null;
  function prenderCorpo(){ var c=document.getElementById("tmo-body"); if(!c || c===corpoVisto) return; corpoVisto=c;
    try{ new MutationObserver(vigiarSecao).observe(c,{childList:true}); }catch(e){} }
  function vigiarSecao(){
    var p=document.getElementById("tmo-p"), corpo=document.getElementById("tmo-body"); if(!p || !corpo || !p.classList.contains("grande")) { secAtual=null; return; }
    // sem aba ligada (meio de um redesenho) não é troca de seção
    var on=p.querySelector("#tmo-tabs .tmo-tab.on"), nome=on? on.textContent.trim() : ""; if(!nome || nome===secAtual) return; secAtual=nome;
    root.__terramarGB && (root.__terramarGB.entradas=(root.__terramarGB.entradas||0)+1);
    if(document.documentElement.classList.contains("gb-leve") || reduzido()) return;
    // marca os blocos presentes agora; cada um some da animação ao terminar
    var alvos=[], n=0;
    [].forEach.call(corpo.children, function(f){ if(f.classList.contains("gph")) alvos.push(f); else [].forEach.call(f.children, function(g){ alvos.push(g); }); });
    alvos.slice(0,14).forEach(function(el){ el.style.animationDelay=Math.min(n++,5)*45+"ms"; el.classList.add("gb-sobe");
      el.addEventListener("animationend", function fim(ev){ if(ev.target!==el) return; el.classList.remove("gb-sobe"); el.style.animationDelay=""; el.removeEventListener("animationend", fim); }); });
    [].forEach.call(corpo.querySelectorAll(".gph,.cbh,.tmo-cl2 .hd"), function(h){ h.classList.remove("gb-varre"); void h.offsetWidth; h.classList.add("gb-varre"); });
    clearTimeout(entraT); entraT=setTimeout(function(){ [].forEach.call(document.querySelectorAll("#tmo-body .gb-sobe,#tmo-body .gb-varre"), function(el){ el.classList.remove("gb-sobe","gb-varre"); el.style.animationDelay=""; }); }, 1600);
  }
  var tonsAg=null;
  // microtarefa: o CSS recolorido entra antes da próxima pintura, sem lampejo azul ao abrir uma seção pela primeira vez
  function agendarTons(){ if(tonsAg) return; tonsAg=true; Promise.resolve().then(function(){ tonsAg=null; try{ tonsDaMesa(); }catch(e){} }); }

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
        f.style.left=lado+"%"; f.style.setProperty("--t",(11+Math.random()*10).toFixed(1)+"s"); f.style.setProperty("--d",(-Math.random()*20).toFixed(1)+"s"); f.style.setProperty("--dx",((Math.random()-.5)*80).toFixed(0)+"px"); f.style.setProperty("--y",(4+Math.random()*60).toFixed(1)+"%");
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
  var numAnt={}, topoVisto=null;
  function vigiarNumeros(p){
    // a ficha pode ser recriada (título → ficha, estante → ficha): religa no topo novo, senão o pulso some
    var alvo=p.querySelector(".gb-topo"); if(!alvo || alvo===topoVisto) return;
    if(obsNum) obsNum.disconnect(); topoVisto=alvo; numAnt={};
    [].forEach.call(alvo.querySelectorAll(".gb-placa b"),function(b,i){ numAnt[i]=b.textContent; });
    obsNum=new MutationObserver(function(){
      [].forEach.call(alvo.querySelectorAll(".gb-placa b"),function(b,i){
        var v=b.textContent; if(numAnt[i]!==undefined && numAnt[i]!==v && !reduzido()){ b.classList.remove("gb-pulso","gb-perda","gb-ganho"); void b.offsetWidth; b.classList.add("gb-pulso");
          var na=parseFloat((numAnt[i].match(/-?\d+(?:[.,]\d+)?/)||[])[0]), nv=parseFloat((v.match(/-?\d+(?:[.,]\d+)?/)||[])[0]);
          if(!isNaN(na) && !isNaN(nv) && na!==nv){ var cl = nv<na ? "gb-perda" : "gb-ganho"; b.classList.add(cl); setTimeout(function(){ b.classList.remove(cl); }, 950); } }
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
  // Opções ▸ Animações: "completas" nunca alivia, "leves" sempre leve, "auto" mede
  function modoSalvo(){ try{ var v=localStorage.getItem("tmo:anim"); return v==="completas"||v==="leves" ? v : "auto"; }catch(e){ return "auto"; } }
  function aplicaModo(m){
    var de=document.documentElement;
    if(m==="leves") de.classList.add("gb-leve");
    else if(m==="completas") de.classList.remove("gb-leve");
    else if(!(root.__terramarGB && root.__terramarGB.fps<30)) de.classList.remove("gb-leve");
  }
  function modo(m){ try{ localStorage.setItem("tmo:anim", m); }catch(e){} aplicaModo(m); if(m==="auto" && !medido) setTimeout(medir, 400); }
  function medir(){
    if(medido || document.hidden) return;
    if(modoSalvo()!=="auto"){ aplicaModo(modoSalvo()); return; }
    medido=true;
    var n=0, t0=performance.now();
    (function q(){ n++; if(performance.now()-t0<2500) requestAnimationFrame(q); else { var fps=n/((performance.now()-t0)/1000); root.__terramarGB.fps=Math.round(fps); if(fps<30 && modoSalvo()==="auto") document.documentElement.classList.add("gb-leve"); } })();
  }
  window.addEventListener("keydown",function(e){
    var m=document.querySelector(".gb-tmenu"); if(!m || !m.offsetParent) return;
    if(e.key==="Enter" && document.activeElement && m.contains(document.activeElement)){ e.preventDefault(); e.stopImmediatePropagation(); document.activeElement.click(); return; }
    if(e.key!=="ArrowDown" && e.key!=="ArrowUp") return;
    var it=[].slice.call(m.querySelectorAll(".gb-titem")); if(!it.length) return;
    var i=it.indexOf(document.activeElement); i = e.key==="ArrowDown" ? (i+1)%it.length : (i<=0 ? it.length-1 : i-1);
    it[i].focus(); e.preventDefault();
  }, true);
  poeCss();
  var agendado=false;
  function contarRolagem(){
    // o mesmo elemento é reaproveitado quando outra rolagem chega com o cartão aberto: conta de novo se o total mudou
    var n=document.querySelector(".gb-rolagem .gb-rolnum"); if(!n) return;
    var alvo=n.textContent.trim(); if(n.getAttribute("data-gb-contou")===alvo || n.classList.contains("gb-contando")) return;
    n.setAttribute("data-gb-contou",alvo); if(!/^-?\d{1,4}$/.test(alvo) || reduzido() || document.documentElement.classList.contains("gb-leve")) return;
    var fim=parseInt(alvo,10); if(Math.abs(fim)<2) return;
    var c=document.createElement("span"); c.className="gb-conta"; c.setAttribute("aria-hidden","true");
    var cs=getComputedStyle(n); c.style.color=cs.color; c.style.textShadow=cs.textShadow;
    n.parentNode.appendChild(c); n.classList.add("gb-contando");
    var t0=performance.now(), dur=Math.min(700, 260+Math.abs(fim)*18);
    (function passo(t){ var k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3); c.textContent=String(Math.round(fim*e));
      if(k<1 && c.isConnected) requestAnimationFrame(passo); else { if(c.parentNode) c.parentNode.removeChild(c); n.classList.remove("gb-contando"); } })(t0);
  }
  function confere(){ agendado=false; prenderCorpo(); vigiarSecao(); try{ contarRolagem(); }catch(e){} if(palco && palco.isConnected){ vigiarNumeros(palco); try{ vigiarNivel(); }catch(e){} } if(!palco || !palco.isConnected || !palco.querySelector(".gb-raios") || (palco.querySelector(".gb-cab") && !palco.querySelector(".gb-luz"))) enfeitar(); }
  var obsDoc=new MutationObserver(function(){ if(!agendado){ agendado=true; requestAnimationFrame(confere); } });
  function iniciar(){ poeCss(); enfeitar(); obsDoc.observe(document.body,{ childList:true, subtree:true });
    agendarTons(); try{ new MutationObserver(function(ms){ for(var i=0;i<ms.length;i++){ var m=ms[i], alvo=m.target.nodeType===1? m.target : m.target.parentNode;
        if(alvo && alvo.tagName==="STYLE"){ if(alvo.id!=="gb-mesa-tons" && alvo.id!=="gb-css"){ agendarTons(); return; } continue; }
        for(var j=0;j<m.addedNodes.length;j++){ var n=m.addedNodes[j]; if(n.tagName==="STYLE" && n.id!=="gb-mesa-tons" && n.id!=="gb-css"){ agendarTons(); return; } } } })
      .observe(document.head||document.documentElement,{childList:true,subtree:true,characterData:true}); }catch(e){} }
  if(document.body) iniciar(); else document.addEventListener("DOMContentLoaded", iniciar);
  aplicaModo(modoSalvo());
  root.__terramarGB={ medalha:medalha, tons:tonsDaMesa, enfeitar:enfeitar, varrer:varrer, modo:modo, modoAtual:modoSalvo, css:function(){ return css; } };
})(typeof window!=="undefined"?window:this);
