# v5.1: visual "Céu de Granblue" — marca as peças principais da ficha com classes (gb-*)
# para a pele nova (granblue.js) restilizar sem mexer na estrutura nem nos testes.
# A pele vale para a aparência Terra-Mar (dia e noite); Blood e Oblivion ficam como estão.

# palco: tema e céu noturno como atributos (o CSS precisa saber da noite para manter as peças escuras escuras)
troca('''<div data-tema="{{ temaAttr }}" style="position:relative;width:{{ palcoW }};''','''<div data-tema="{{ temaAttr }}" data-noite="{{ noiteAttr }}" data-aba="{{ abaAttr }}" class="gb-palco" style="position:relative;width:{{ palcoW }};''')
troca('''      temaAttr: TEMAS[s.tema] ? s.tema : "terramar",''','''      temaAttr: TEMAS[s.tema] ? s.tema : "terramar",
      noiteAttr: s.night ? "1" : "0",
      abaAttr: s.tab || "",''')

# céu (dia e noite): camada que respira devagar
troca('''  <div style="position:absolute;inset:0;background-image:url(&quot;1939904d-8698-4161-ba7f-add6d5835a88&quot;);''','''  <div class="gb-ceu" style="position:absolute;inset:0;background-image:url(&quot;1939904d-8698-4161-ba7f-add6d5835a88&quot;);''')
troca('''  <div style="position:absolute;inset:0;background-image:url(&quot;a6dbc2bd-52a4-4e30-ac99-4ef2b26977e9&quot;);''','''  <div class="gb-ceu gb-ceun" style="position:absolute;inset:0;background-image:url(&quot;a6dbc2bd-52a4-4e30-ac99-4ef2b26977e9&quot;);''')

# barra superior e as placas de recursos
troca('''  <div style="position:relative;z-index:8;display:flex;align-items:stretch;height:66px;''','''  <div class="gb-topo" style="position:relative;z-index:8;display:flex;align-items:stretch;height:66px;''')
troca('''      <div style="display:flex;align-items:center;gap:10px;padding:7px 22px 7px 14px;background:linear-gradient(180deg,var(--c50),var(--c51));''','''      <div class="gb-placa gb-poder" style="display:flex;align-items:center;gap:10px;padding:7px 22px 7px 14px;background:linear-gradient(180deg,var(--c50),var(--c51));''')
troca('''      <div style="display:flex;align-items:center;gap:9px;padding:7px 20px 7px 13px;background:linear-gradient(180deg,var(--c54),var(--c55));''','''      <div class="gb-placa gb-pv" style="display:flex;align-items:center;gap:9px;padding:7px 20px 7px 13px;background:linear-gradient(180deg,var(--c54),var(--c55));''')
troca('''      <div style="display:flex;align-items:center;gap:9px;padding:7px 20px 7px 13px;background:linear-gradient(180deg,var(--c60),var(--c61));''','''      <div class="gb-placa gb-pa" style="display:flex;align-items:center;gap:9px;padding:7px 20px 7px 13px;background:linear-gradient(180deg,var(--c60),var(--c61));''')
troca('''          <div title="{{ mo.dica }}" style=''','''          <div class="gb-placa gb-moeda" title="{{ mo.dica }}" style=''')
troca('''      <button sc-camel-on-click="{{ rollD20 }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:9px;padding:8px 18px;''','''      <button class="gb-ouro gb-brilho" sc-camel-on-click="{{ rollD20 }}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:9px;padding:8px 18px;''')

# navegação lateral: coluna, feixe de luz do selecionado e os botões (com o estado "selecionado" no próprio botão)
troca('''    <div style="position:relative;padding:22px 0 22px 26px">
      <div style="position:absolute;box-sizing:border-box;left:26px;right:0;top:22px;height:46px;transform:translateY({{ navY }}px);''','''    <div class="gb-navcol" style="position:relative;padding:22px 0 22px 26px">
      <div class="gb-feixe" style="position:absolute;box-sizing:border-box;left:26px;right:0;top:22px;height:46px;transform:translateY({{ navY }}px);''')
for _aba in ["identidade","atributos","status","combate","habilidades","inventario","historia","anotacoes","aliados","mesa","sistema"]:
    troca('''        <button sc-camel-on-click="{{ pick.'''+_aba+''' }}" style="all:unset;''','''        <button class="gb-nav" data-on="{{ navOn.'''+_aba+''' }}" sc-camel-on-click="{{ pick.'''+_aba+''' }}" style="all:unset;''')
troca('''      navY: TABS.indexOf(s.tab)*54,''','''      navY: TABS.indexOf(s.tab)*54,
      navOn: TABS.reduce((o,k)=>{ o[k] = s.tab===k ? "1" : "0"; return o; },{}),''')

# painel central (vidro) e o cabeçalho da aba
troca('''      <div style="position:relative;flex:1;min-height:0;display:flex;flex-direction:column;background:linear-gradient(180deg,var(--c83) 0%,var(--c84) 55%,var(--c85) 100%);''','''      <div class="gb-painel" style="position:relative;flex:1;min-height:0;display:flex;flex-direction:column;background:linear-gradient(180deg,var(--c83) 0%,var(--c84) 55%,var(--c85) 100%);''')
troca('''        <div style="position:relative;display:flex;align-items:flex-end;gap:16px;padding:20px 30px 14px;border-bottom:1px solid var(--c72)">''','''        <div class="gb-cab" style="position:relative;display:flex;align-items:flex-end;gap:16px;padding:20px 30px 14px;border-bottom:1px solid var(--c72)">''')
troca('''            <h2 style="margin:0;font-family:'Cinzel',serif;font-size:27px;font-weight:600;letter-spacing:.1em;color:var(--c47);text-transform:uppercase">{{ tabTitle }}</h2>''','''            <h2 class="gb-titulo" style="margin:0;font-family:'Cinzel',serif;font-size:27px;font-weight:600;letter-spacing:.1em;color:var(--c47);text-transform:uppercase">{{ tabTitle }}</h2>''')
troca('''        <div style="flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:6px 30px 30px;zoom:{{ uiZoom }}">''','''        <div class="gb-corpo" style="flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:6px 30px 30px;zoom:{{ uiZoom }}">''')

# coluna do retrato: vitrine do herói e a placa com nome, nível, PV e PA
troca('''    <div style="position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 26px 18px 6px;min-width:0">''','''    <div class="gb-vitrine" style="position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 26px 18px 6px;min-width:0">''')
troca('''      <div sc-camel-on-click="{{ pickPortrait }}" role="button" sc-camel-tab-index="{{ zero }}" aria-label="Escolher o retrato do herói"''','''      <div class="gb-retrato" sc-camel-on-click="{{ pickPortrait }}" role="button" sc-camel-tab-index="{{ zero }}" aria-label="Escolher o retrato do herói"''')
troca('''          <div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;border:1px solid var(--c172);''','''          <div class="gb-retvazio" style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;border:1px solid var(--c172);''')
troca('''            <span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;letter-spacing:.1em;color:{{ inkIvory }};text-align:center;line-height:1.7;text-shadow:0 1px 6px var(--c259)">retrato do herói<br>clique para enviar a arte</span>''','''            <span class="gb-retdica" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;letter-spacing:.1em;color:{{ inkIvory }};text-align:center;line-height:1.7;text-shadow:0 1px 6px var(--c259)"><b>Arte do herói</b><br>clique para enviar uma imagem</span>''')
troca('''      <div style="position:relative;box-sizing:border-box;z-index:2;width:100%;max-width:372px;padding:14px 18px;''','''      <div class="gb-nome" style="position:relative;box-sizing:border-box;z-index:2;width:100%;max-width:372px;padding:14px 18px;''')

# rodapé: barra de comandos
troca('''  <div style="position:relative;z-index:6;display:flex;align-items:center;gap:22px;height:40px;padding:0 30px;''','''  <div class="gb-rodape" style="position:relative;z-index:6;display:flex;align-items:center;gap:22px;height:40px;padding:0 30px;''')

# estante de heróis: cartas de herói, vaga vazia, "Nova ficha" e as nações
troca('''          <div role="button" sc-camel-tab-index="{{ zero }}" sc-camel-on-click="{{ h.entrar }}" aria-label="Abrir a ficha de {{ h.nome }}" style=''','''          <div class="gb-heroi" role="button" sc-camel-tab-index="{{ zero }}" sc-camel-on-click="{{ h.entrar }}" aria-label="Abrir a ficha de {{ h.nome }}" style=''')
troca('''          <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;width:420px;height:246px;padding:26px;background:repeating-linear-gradient(135deg,{{ slotS1 }} 0 10px,{{ slotS2 }} 10px 20px);''','''          <div class="gb-vaga" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;width:420px;height:246px;padding:26px;background:repeating-linear-gradient(135deg,{{ slotS1 }} 0 10px,{{ slotS2 }} 10px 20px);''')
troca('''        <button sc-camel-on-click="{{ novaFicha }}" style="all:unset;cursor:pointer;width:180px;''','''        <button class="gb-vaga gb-novo gb-brilho" sc-camel-on-click="{{ novaFicha }}" style="all:unset;cursor:pointer;width:180px;''')
troca('''            <button sc-camel-on-click="{{ n.sel }}" style="all:unset;cursor:pointer;position:relative;height:132px;''','''            <button class="gb-nacao" sc-camel-on-click="{{ n.sel }}" style="all:unset;cursor:pointer;position:relative;height:132px;''')

# correção: no Oblivion a noite invertia o palco inteiro (a ficha ficava clara e as imagens negativas).
# Blood e Oblivion já nascem escuros: a noite não inverte nada neles.
troca('''      themeFilter: blood
        ? "invert(0) hue-rotate(0deg) saturate(1) brightness(1)"''','''      themeFilter: (blood || obliv)
        ? "invert(0) hue-rotate(0deg) saturate(1) brightness(1)"''')
troca('''    const filtro = (this.state.night && this.state.tema!=="blood")?''','''    const filtro = (this.state.night && this.state.tema!=="blood" && this.state.tema!=="oblivion")?''')

# Opções ▸ Animações da ficha: Completas · Leves · Automático (o automático mede o computador)
_lin='''                <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;padding:16px 20px;background:linear-gradient(100deg,var(--c40),var(--c204));border:1px solid var(--c117)">
                  <div style="flex:1;min-width:220px">
                    <b style="font-size:15px;color:var(--c47)">Dados animados</b>'''
troca(_lin,'''                <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;padding:16px 20px;background:linear-gradient(100deg,var(--c40),var(--c204));border:1px solid var(--c117)">
                  <div style="flex:1;min-width:220px">
                    <b style="font-size:15px;color:var(--c47)">Animações da ficha</b>
                    <p style="margin:4px 0 0;font-size:13px;color:var(--c94);line-height:1.6;text-wrap:pretty">Céu em movimento, partículas e brilhos. Automático deixa tudo ligado e alivia sozinho se o computador não acompanhar.</p>
                  </div>
                  <div role="radiogroup" aria-label="Animações da ficha" style="display:flex;gap:6px">
                    <sc-for list="{{ animOpcoes }}" as="o" hint-placeholder-count="3">
                      <button sc-camel-on-click="{{ o.set }}" role="radio" aria-checked="{{ o.on }}" style="all:unset;cursor:pointer;padding:9px 16px;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:{{ o.cor }};border:1px solid var(--c117);background:{{ o.bg }};transition:background .2s">{{ o.t }}</button>
                    </sc-for>
                  </div>
                </div>
'''+_lin)
troca('''      dadosOpcoes: [''','''      animOpcoes: [["auto","Automático"],["completas","Completas"],["leves","Leves"]].map(([k,tx])=>{ const atual=(function(){ try{ const v=localStorage.getItem("tmo:anim"); return ["auto","completas","leves"].includes(v)?v:"auto"; }catch(e){ return "auto"; } })(); const on=(s.animModo||atual)===k; return { t:tx, on:on?"true":"false", cor:on?"#0d2136":"var(--c67)", bg:on?"linear-gradient(180deg,#f6e6bd,#d8b46a)":"linear-gradient(180deg,var(--c91),var(--c92))", set:()=>{ this.setState({animModo:k}); try{ window.__terramarGB && window.__terramarGB.modo(k); }catch(err){} } }; }),
      dadosOpcoes: [''')

# ===== fase 3 (5.4): telas de entrada =====
# título: menu vertical de losangos (Iniciar aventura, Continuar sessão, Mesa online, Mapa de Terra-Mar)
troca('''        <button sc-camel-on-click="{{ iniciarAventura }}" aria-label="Iniciar aventura" style="''','''        <div class="gb-tmenu" role="menu" aria-label="Menu principal">
        <button class="gb-titem gb-tprim" role="menuitem" sc-camel-on-click="{{ iniciarAventura }}" aria-label="Iniciar aventura" style="''')
troca('''          Iniciar Aventura
        </button>
''','''          Iniciar Aventura
        </button>
        <sc-if value="{{ temAuto }}">
          <button class="gb-titem" role="menuitem" sc-camel-on-click="{{ continuarDoTitulo }}" aria-label="Continuar a sessão anterior" style="all:unset;cursor:pointer">
            <svg sc-camel-view-box="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="width:18px;height:18px"><path d="M4 12a8 8 0 108-8M4 12V6M4 12h6"></path></svg>
            Continuar sessão
          </button>
        </sc-if>
        <button class="gb-titem" role="menuitem" sc-camel-on-click="{{ abrirMesaTitulo }}" aria-label="Abrir a mesa online" style="all:unset;cursor:pointer">
          <svg sc-camel-view-box="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" style="width:18px;height:18px"><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="6" r="3"></circle><circle cx="18" cy="18" r="3"></circle><path d="M8.7 10.6l6.6-3.2M8.7 13.4l6.6 3.2"></path></svg>
          Mesa online
        </button>
        <button class="gb-titem" role="menuitem" sc-camel-on-click="{{ abrirMapaTitulo }}" aria-label="Abrir o mapa de Terra-Mar" style="all:unset;cursor:pointer">
          <svg sc-camel-view-box="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" style="width:18px;height:18px"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14"></path></svg>
          Mapa de Terra-Mar
        </button>
        </div>
''')
troca('''      iniciarAventura: this._iniciar = ()=>{''','''      continuarDoTitulo: ()=>{ try{ this._iniciar(); }catch(e){} setTimeout(()=>{ try{ this.sairDaFichaAlheia(); this.setState({portal:false}); this.say("Sessão anterior retomada."); }catch(e){} }, 1250); },
      abrirMesaTitulo: ()=>{ setTimeout(()=>{ try{ const b=document.getElementById("tmo-b"); if(b) b.click(); }catch(e){} }, 40); },
      abrirMapaTitulo: ()=>{ try{ this._iniciar(); }catch(e){} setTimeout(()=>{ try{ this.setState({portal:false}); window.__terramarMapa && window.__terramarMapa.abrir(); }catch(e){} }, 1250); },
      iniciarAventura: this._iniciar = ()=>{''')
troca('''      <button sc-camel-on-click="{{ alternarMusicaSempre }}" aria-label=''','''      <button class="gb-tcmd" sc-camel-on-click="{{ alternarMusicaSempre }}" aria-label=''')
troca('''      <button sc-camel-on-click="{{ alternarMusica }}" aria-label="Ligar ou desligar a música" title="Música do menu" style=''','''      <button class="gb-tcmd" sc-camel-on-click="{{ alternarMusica }}" aria-label="Ligar ou desligar a música" title="Música do menu" style=''')
# estante: título e barra de botões
troca('''        <h2 style="margin:0;font-family:'Cinzel',serif;font-size:42px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:{{ inkIvory }};text-shadow:0 2px 22px var(--c192)">Estante de Heróis</h2>''','''        <h2 class="gb-etit" style="margin:0;font-family:'Cinzel',serif;font-size:42px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:{{ inkIvory }};text-shadow:0 2px 22px var(--c192)">Estante de Heróis</h2>''')
troca('''        <div style="display:flex;gap:10px;margin-top:4px">
          <button sc-camel-on-click="{{ toggleEditHeroes }}"''','''        <div class="gb-ebtns" style="display:flex;gap:10px;margin-top:4px">
          <button sc-camel-on-click="{{ toggleEditHeroes }}"''')
# janelas: forja, nação, confirmações
troca('''      <div style="position:relative;width:820px;height:92vh;max-height:92vh;''','''      <div class="gb-janela" style="position:relative;width:820px;height:92vh;max-height:92vh;''')
troca('''      <div style="position:relative;width:900px;max-height:82vh;''','''      <div class="gb-janela" style="position:relative;width:900px;max-height:82vh;''')
troca('''      <div style="position:relative;width:560px;box-sizing:border-box;display:flex;flex-direction:column;gap:15px;padding:28px 32px 26px;background:linear-gradient(180deg,var(--c320),var(--c323));''','''      <div class="gb-janela" style="position:relative;width:560px;box-sizing:border-box;display:flex;flex-direction:column;gap:15px;padding:28px 32px 26px;background:linear-gradient(180deg,var(--c320),var(--c323));''')
troca('''      <div style="position:relative;width:540px;box-sizing:border-box;display:flex;flex-direction:column;gap:15px;padding:28px 32px 26px;background:linear-gradient(180deg,var(--c320),var(--c323));''','''      <div class="gb-janela" style="position:relative;width:540px;box-sizing:border-box;display:flex;flex-direction:column;gap:15px;padding:28px 32px 26px;background:linear-gradient(180deg,var(--c320),var(--c323));''')

# 5.4.1: o fundo desfocado das fotos também é desinvertido no modo noite (antes só a foto da frente)
troca('''objectFit:"cover",filter:"blur(14px) brightness(.72)",opacity:.9,pointerEvents:"none"}}),''','''objectFit:"cover",filter:"blur(14px) brightness(.72)"+(filtro==="none"?"":" "+filtro),opacity:.9,pointerEvents:"none"}}),''')
