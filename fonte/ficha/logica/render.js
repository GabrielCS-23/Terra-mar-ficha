  renderVals(){
    const s = this.state;
    const P = this.poderParts();
    const N = this.nivelDe(P.total);
    const pct = (a,b)=> Math.max(0,Math.min(100,Math.round(a/Math.max(1,b)*100)))+"%";
    const meta = TAB_META[s.tab];
    const bonusSt = this.bonusStatus();
    const bonusIn = this.bonusIntrinseco();
    const blood = s.tema==="blood";
    const obliv = s.tema==="oblivion";
    // Blood não passa pela inversão de luminância: sua paleta já nasce escura
    // (definida por variáveis no helmet), e é isso que mantém as fotos intactas.
    const inv = s.night && !blood && !obliv;
    const paEq = this.bonusPaEquip();
    const bonusAt = this.bonusAtEquip();
    // De onde veio cada reforço, para a dica do selo.
    const bonusAtDe = {};
    (s.equip||[]).forEach(e=>{
      if(!e.atAlvo || e.atAlvo==="—" || !(e.atBonus>0)) return;
      (bonusAtDe[e.atAlvo] = bonusAtDe[e.atAlvo] || []).push((e.nome||e.rotulo||"peça")+" +"+e.atBonus);
    });
    const chaveLinha = Object.keys(CLASSE_LINHAS).find(k=>CLASSE_LINHAS[k].includes(s.classe));
    const unica = !chaveLinha;
    const linha = unica ? [s.classe] : CLASSE_LINHAS[chaveLinha||"Guerreiro"];
    const meuRank = unica ? 1 : linha.indexOf(s.classe)+1;
    const maxPoderBar = Math.max(P.attrSum*3, P.equip*2, P.habs, P.treino, 1);
    const capBase = 3 + Math.max(0, Math.floor((s.attrs["Força"]-10)/10));
    const capTotal = capBase + s.equip.reduce((a,e)=>a+e.slots,0);
    const capUsados = s.itens.reduce((a,i)=>a+PESO_SLOTS[i.peso]*Math.max(1,i.qtd||1),0);
    const sobrecarga = Math.max(0, capUsados-capTotal);

    const set = {
      raca:e=>{
        const r = e.target.value;
        if(!RACAS[r]) return;
        if(this.fichaEditada()){ this.setState({confirmRaca:r}); this.syncFields(); return; }
        this.aplicarRaca(r);
      },
      classe:e=>{ this.setState({classe:e.target.value}); this.say("Classe: "+e.target.value); },
      origem:e=>{
        const v = e.target.value;
        if(!ORIGENS[v]) return;
        if(this.fichaEditada()){ this.setState({confirmOrigem:v}); this.syncFields(); return; }
        this.aplicarOrigem(v);
      },
      divindade:e=>this.setState({divindade:e.target.value}),
      engrama:e=>this.setState({engrama:e.target.value}),
      nome:e=>this.setState({nome:e.target.value}),
      formula:e=>this.setState({formula:e.target.value}),
      dmg:e=>this.setState({dmg: Math.max(0, Math.min(999, parseInt(e.target.value)||0))}),
      dmgAlvo:e=>this.setState({dmgAlvo:e.target.value})
    };
    const pick = {};
    TABS.forEach(t=> pick[t] = ()=> this.setState({tab:t}));

    const mkRef = (k)=>(el)=>{ this._f[k]=el; if(el) requestAnimationFrame(()=>this.syncFields()); };
    return {
      fit: s.fit, zero: 0,
      palcoW: (s.palcoW||1920)+"px", palcoH: (s.palcoH||1080)+"px",
      fRaca:mkRef("fRaca"), fClasse:mkRef("fClasse"), fOrigem:mkRef("fOrigem"), fDivindade:mkRef("fDivindade"),
      fEngrama:mkRef("fEngrama"), fDmgAlvo:mkRef("fDmgAlvo"), fNome:mkRef("fNome"), fDmg:mkRef("fDmg"), fFormula:mkRef("fFormula"),
      portraitEl: s.portrait ? React.createElement("img",{src:s.portrait,alt:"Retrato do herói",style:{maxHeight:"100%",maxWidth:"100%",objectFit:"contain",animation:"tmFloat 7.5s ease-in-out infinite",filter:"drop-shadow(0 14px 26px rgba(16,40,64,.45)) "+(inv?"invert(1) hue-rotate(180deg) saturate(.85) brightness(.95)":"")}}) : null,
      // Dia usa filtro identidade em vez de "none": a transição não interpola com
      // a palavra-chave e o modo noturno ficava preso ao voltar para o dia.
      // No Terra-Mar noturno o palco é invertido, e cada imagem desfaz a inversão
      // para voltar ao natural. Em Blood o palco não é invertido (a paleta já nasce
      // escura), então as imagens não levam filtro nenhum.
      fotoFilter: inv
        ? "invert(1) hue-rotate(180deg) saturate(.85) brightness(.95)"
        : "invert(0) hue-rotate(0deg) saturate(1) brightness(1)",
      temaAttr: TEMAS[s.tema] ? s.tema : "terramar",
      noiteAttr: s.night ? "1" : "0",
      abaAttr: s.tab || "",
      // A arte da tela de título é única: em vez de trocar de imagem, ela é
      // graduada para a cor da pele — carmesim no Blood, índigo no Oblivion.
      tituloFiltro: obliv
        ? "brightness(.34) saturate(.55) sepia(.5) hue-rotate(205deg) contrast(1.24)"
        : blood
          ? "brightness(.4) saturate(1.4) sepia(.5) hue-rotate(-32deg) contrast(1.28)"
          : "brightness(1) saturate(1)",
      // Em Blood o céu vira um fundo quase preto e dessaturado; a cor vem da
      // vinheta carmesim por cima dele, não de um véu sépia sobre tudo.
      skyFilter: obliv
        ? "invert(0) hue-rotate(0deg) saturate(1) brightness(1)"
        : blood
        ? "brightness(.42) saturate(1.5) sepia(.55) hue-rotate(-32deg) contrast(1.3)"
        : inv
          ? "invert(1) hue-rotate(180deg) saturate(.85) brightness(.95)"
          : "invert(0) hue-rotate(0deg) saturate(1) brightness(1)",
      // themeFilter veste o palco inteiro. Em Blood ele é identidade: a paleta já
      // nasce escura nas variáveis, e um filtro aqui velaria a ficha e as fotos.
      // Quem escurece o céu é o skyFilter.
      themeFilter: (blood || obliv)
        ? "invert(0) hue-rotate(0deg) saturate(1) brightness(1)"
        : s.night
          ? "invert(1) hue-rotate(180deg) saturate(.85) brightness(.95)"
          : "invert(0) hue-rotate(0deg) saturate(1) brightness(1)",
      // superfícies escuras: no modo noturno recebem o valor pré-invertido, para
      // atravessarem a passagem de iluminação e continuarem escuras.
      dkA: obliv?"rgba(7,5,18,.62)":blood?"rgba(18,5,8,.62)":inv?"rgba(213,232,255,.62)":"rgba(10,26,44,.62)",
      dkB: obliv?"rgba(7,5,18,.82)":blood?"rgba(18,5,8,.82)":inv?"rgba(213,232,255,.82)":"rgba(10,26,44,.82)",
      dkR1: obliv?"rgba(5,4,14,.45)":blood?"rgba(14,4,7,.45)":inv?"rgba(219,236,255,.45)":"rgba(8,22,38,.45)",
      dkR2: obliv?"rgba(5,4,14,.72)":blood?"rgba(14,4,7,.72)":inv?"rgba(219,236,255,.72)":"rgba(8,22,38,.72)",
      dkBadge: obliv?"rgba(24,18,52,.55)":blood?"rgba(34,10,14,.55)":inv?"rgba(235,215,195,.55)":"rgba(20,40,60,.55)",
      tileScrim1: obliv?"rgba(4,3,12,.05)":blood?"rgba(10,3,5,.05)":inv?"rgba(249,239,227,.05)":"rgba(6,16,28,.05)",
      tileScrim2: obliv?"rgba(4,3,12,.86)":blood?"rgba(10,3,5,.86)":inv?"rgba(249,239,227,.86)":"rgba(6,16,28,.86)",
      inkIvory: obliv?"#eae4ff":blood?"#f7ead6":inv?"#02030b":"var(--c27)",
      inkIvory78: obliv?"rgba(234,228,255,.78)":blood?"rgba(247,234,214,.78)":inv?"rgba(2,3,11,.78)":"rgba(255,253,244,.78)",
      inkIvory72: obliv?"rgba(234,228,255,.72)":blood?"rgba(247,234,214,.72)":inv?"rgba(2,3,11,.72)":"rgba(255,253,244,.72)",
      inkIvory70: obliv?"rgba(234,228,255,.7)":blood?"rgba(247,234,214,.7)":inv?"rgba(2,3,11,.7)":"rgba(255,255,255,.7)",
      inkIvory55: obliv?"rgba(234,228,255,.55)":blood?"rgba(247,234,214,.55)":inv?"rgba(2,3,11,.55)":"rgba(255,253,244,.55)",
      inkGold: obliv?"#c9a9ff":blood?"#e0b061":inv?"#172957":"#e8d6a8",
      inkGold2: obliv?"#ddc6ff":blood?"#eec583":inv?"#0f1d42":"#f0e2bd",
      lnGold: obliv?"rgba(201,169,255,.7)":blood?"rgba(224,176,97,.7)":inv?"rgba(23,41,87,.7)":"rgba(232,214,168,.7)",
      lnGold2: obliv?"rgba(201,169,255,.55)":blood?"rgba(224,176,97,.55)":inv?"rgba(23,41,87,.55)":"rgba(232,214,168,.55)",
      lnGold3: obliv?"rgba(201,169,255,.75)":blood?"rgba(224,176,97,.75)":inv?"rgba(23,41,87,.75)":"rgba(232,214,168,.75)",
      slotHover: obliv?"rgba(206,184,255,.16)":blood?"rgba(255,228,196,.16)":inv?"rgba(0,5,23,.22)":"rgba(255,250,232,.22)",
      slotS1: (obliv||blood)?"rgba(255,255,255,.1)":inv?"rgba(0,0,0,.14)":"rgba(255,255,255,.14)",
      slotS2: (obliv||blood)?"rgba(255,255,255,.04)":inv?"rgba(0,0,0,.05)":"rgba(255,255,255,.05)",
      nightOpacity: (inv||blood)?1:0,
      oblivOpacity: obliv?1:0,
      dustOpacity: (this.props.showParticles===false)?0:(obliv?0.62:1),
      // Trilho desligado: escuro nas peles escuras, claro no Terra-Mar.
      trackOff: (blood||obliv)
        ? "linear-gradient(90deg,rgba(9,8,20,.9),rgba(17,15,33,.85))"
        : "linear-gradient(90deg,#e9f3fa,#cfe6f4)",
      nightTrack: s.night?"linear-gradient(90deg,#26456b,#4d7ba8)":((blood||obliv)?"linear-gradient(90deg,rgba(9,8,20,.9),rgba(17,15,33,.85))":"linear-gradient(90deg,#e9f3fa,#cfe6f4)"),
      nightKnob: s.night?"38px":"3px",
      bonusTrack: s.bonusTipo?"linear-gradient(90deg,#e8d3a4,#f6e6bd)":"linear-gradient(90deg,var(--c273),var(--c274))",
      bonusKnob: s.bonusTipo?"34px":"3px",
      aparPrevias: [
        {k:"dia", nome:"Terra-Mar", sub:"Céu de dia"},
        {k:"noite", nome:"Terra-Mar", sub:"Céu estrelado"},
        {k:"blood", nome:"Blood", sub:"Preto, carmesim e ouro"},
        {k:"oblivion", nome:"Oblivion", sub:"Violeta e o horizonte"}
      ].map(a=>{ const on = a.k==="blood" ? s.tema==="blood" : a.k==="oblivion" ? s.tema==="oblivion" : (s.tema==="terramar" && (a.k==="noite") === !!s.night);
        return {...a, on: on?"1":"0", marcado: on?"true":"false", rotulo:"Aparência "+a.nome+" — "+a.sub+(on?" (em uso)":""), escolher: ()=>this.escolherAparencia(a.k)}; }),
      // As aparências são exclusivas: ligar uma desliga a outra.
      toggleNight: ()=>{
        const ligando = !s.night;
        this.setState({night:ligando, tema: ligando ? "terramar" : s.tema});
        this.say(ligando ? "Céu noturno" : "Céu diurno");
      },
      blood: blood, obliv: obliv,
      bloodTrack: blood?"linear-gradient(90deg,#4a0d16,#a3182c)":((blood||obliv)?"linear-gradient(90deg,rgba(9,8,20,.9),rgba(17,15,33,.85))":"linear-gradient(90deg,#e9f3fa,#cfe6f4)"),
      bloodKnob: blood?"38px":"3px",
      oblivTrack: obliv?"linear-gradient(90deg,#140d2e,#6d4bb5)":((blood||obliv)?"linear-gradient(90deg,rgba(9,8,20,.9),rgba(17,15,33,.85))":"linear-gradient(90deg,#e9f3fa,#cfe6f4)"),
      oblivKnob: obliv?"38px":"3px",
      bloodRotulo: (TEMAS[s.tema]||TEMAS.terramar).nome,
      nightAria: s.night ? "true" : "false", bloodAria: blood ? "true" : "false", oblivAria: obliv ? "true" : "false",
      bloodEstado: blood ? "Ativa agora" : "Desligada",
      oblivEstado: obliv ? "Ativa agora" : "Desligada",
      moedas: MOEDAS.map(mo=>{
        const cor = obliv ? mo.corObliv : blood ? mo.corBlood : mo.cor;
        return {
        nome:mo.nome, glifo:mo.glifo, cor: cor,
        borda: cor+((obliv||blood)?"55":"66"), fld:"moeda-"+mo.key,
        dica: mo.nome+" — "+(mo.key==="pristina"?"a cunhagem mais valiosa":mo.key==="septins"?"valor intermediário":"a moeda de todo dia")+" · até 9999",
        set: e=>{
          const v = Math.max(0, Math.min(9999, parseInt(String(e.target.value).replace(/[^\d]/g,""))||0));
          this.setState(st=>({bolsa:{...st.bolsa,[mo.key]:v}}));
        }
      };}),
      temBackupHerois: !!(typeof window!=="undefined" && window.terramarDesktop && window.terramarDesktop.listarHerois),
      abrirBackupHerois: ()=>{ try{ window.__terramarHerois && window.__terramarHerois.abrir(); }catch(err){} },
      temDesktopAds: !!(typeof window!=="undefined" && window.terramarDesktop && window.terramarDesktop.anuncios),
      anunciosOn: s.anuncios===false?"false":"true",
      anunciosRot: s.anuncios===false?"Desligado":"Ligado",
      anunciosCor: s.anuncios===false?"var(--c67)":"#0d2136",
      anunciosBg: s.anuncios===false?"linear-gradient(180deg,var(--c91),var(--c92))":"linear-gradient(180deg,#f6e6bd,#d8b46a)",
      anunciosTxt: s.anunciosN>0 ? ("Nesta sessão: "+s.anunciosN+" bloqueado"+(s.anunciosN===1?"":"s")+".") : "",
      toggleAnuncios: ()=>{ const v = this.state.anuncios===false; this.setState({anuncios:v}); try{ window.terramarDesktop.anuncios(v); }catch(err){} this.say(v?"Bloqueador de anúncios ligado.":"Bloqueador de anúncios desligado."); },
      volEfeitos: s.volEfeitos==null?70:s.volEfeitos,
      volEfeitosTxt: (s.volEfeitos==null?70:s.volEfeitos)+"%",
      setVolEfeitos: e=>{ const v=Math.max(0,Math.min(100,parseInt(e.target.value)||0)); this.setState({volEfeitos:v}); try{ localStorage.setItem("tmo:volEf",String(v)); }catch(err){} try{ window.__terramarClima && window.__terramarClima.volumes(); }catch(err){} },
      testarEfeito: ()=>{ try{ window.__terramarClima && window.__terramarClima.tocarLocal("sino"); }catch(err){} },
      volAmbiente: s.volAmbiente==null?45:s.volAmbiente,
      volAmbienteTxt: (s.volAmbiente==null?45:s.volAmbiente)+"%",
      setVolAmbiente: e=>{ const v=Math.max(0,Math.min(100,parseInt(e.target.value)||0)); this.setState({volAmbiente:v}); try{ localStorage.setItem("tmo:volAmb",String(v)); }catch(err){} try{ window.__terramarClima && window.__terramarClima.volumes(); }catch(err){} },
      animOpcoes: [["auto","Automático"],["completas","Completas"],["leves","Leves"]].map(([k,tx])=>{ const atual=(function(){ try{ const v=localStorage.getItem("tmo:anim"); return ["auto","completas","leves"].includes(v)?v:"auto"; }catch(e){ return "auto"; } })(); const on=(s.animModo||atual)===k; return { t:tx, on:on?"true":"false", cor:on?"#0d2136":"var(--c67)", bg:on?"linear-gradient(180deg,#f6e6bd,#d8b46a)":"linear-gradient(180deg,var(--c91),var(--c92))", set:()=>{ this.setState({animModo:k}); try{ window.__terramarGB && window.__terramarGB.modo(k); }catch(err){} } }; }),
      dadosOpcoes: [["normal","Ligado"],["rapido","Rápido"],["off","Desligado"]].map(([k,tx])=>{ const on=(s.dadosAnim||"normal")===k; return { t:tx, on:on?"true":"false", cor:on?"#0d2136":"var(--c67)", bg:on?"linear-gradient(180deg,#f6e6bd,#d8b46a)":"linear-gradient(180deg,var(--c91),var(--c92))", set:()=>{ this.setState({dadosAnim:k}); try{ localStorage.setItem("tmo:dados",k); }catch(err){} } }; }),
      volMusica: s.volMusica===undefined?34:s.volMusica,
      volMusicaTxt: (s.volMusica===undefined?34:s.volMusica)+"%",
      // O ajuste é imediato e sem rampa: o usuário está ouvindo enquanto arrasta.
      setVolMusica: e=>{
        const v = Math.max(0, Math.min(100, parseInt(e.target.value)||0));
        this.setState({volMusica:v});
        const a = this._audio;
        if(a && this.state.musicaLigada && !a.paused){
          clearInterval(this._fadeIn); clearInterval(this._fadeOut);
          this._rampando = false; this._volAlvo = v/100;
          try{ a.volume = v/100; }catch(err){}
        }
      },
      musicaDica: s.musicaLigada ? "Silenciar a trilha" : "Retomar a trilha",
      musicaFundo: s.musicaLigada ? "linear-gradient(180deg,var(--c40),var(--c70))" : "linear-gradient(180deg,var(--c65),var(--c66))",
      musicaCor: s.musicaLigada ? "var(--c71)" : "var(--c67)",
      // A trilha é função do tema, não um efeito colateral da troca: assim ela
      // está certa já na primeira pintura, inclusive quando a ficha foi
      // restaurada noutra aparência.
      notaAberta: !!s.notaAberta,
      ajudaAberta: !!s.ajudaAberta,
      // O campo da anotação rápida é não-controlado: o foco cai nele ao abrir e o
      // texto só vai para o estado quando muda.
      notaRef: (el)=>{ if(el && this._notaEl!==el){ this._notaEl = el; el.value = this.state.notaRapida||""; setTimeout(()=>{ try{ el.focus(); }catch(e){} }, 40); } },
      setNotaRapida: e=>this.setState({notaRapida:String(e.target.value).slice(0,4000)}),
      abrirNotaRapida: ()=>{ this._notaEl = null; this.setState({notaAberta:true}); },
      fecharNotaRapida: ()=>{ this._notaEl = null; this.setState({notaAberta:false, notaRapida:""}); },
      salvarNota: ()=>{ this._notaEl = null; this.salvarNotaRapida(); },
      abrirAjuda: ()=>this.setState({ajudaAberta:true}),
      fecharAjuda: ()=>this.setState({ajudaAberta:false}),
      desfazerBtn: ()=>this.desfazer(),
      refazerBtn: ()=>this.refazer(),
      inativoCor: (blood||obliv) ? "rgba(233,222,205,.34)" : "rgba(40,69,92,.38)",
      desfazerCor: (s.passosDesfazer>0) ? "var(--c71)" : ((blood||obliv) ? "rgba(233,222,205,.34)" : "rgba(40,69,92,.38)"),
      refazerCor: (s.passosRefazer>0) ? "var(--c71)" : ((blood||obliv) ? "rgba(233,222,205,.34)" : "rgba(40,69,92,.38)"),
      atalhos: [
        {tecla:"1 – 9, 0", acao:"Ir direto para uma aba"},
        {tecla:"Alt + ← →", acao:"Aba anterior / próxima"},
        {tecla:"D", acao:"Rolar 1d20"},
        {tecla:"T", acao:"Passar um turno (recarga das habilidades)"},
        {tecla:"Ctrl + Z", acao:"Desfazer"},
        {tecla:"Ctrl + Shift + Z", acao:"Refazer"},
        {tecla:"Ctrl + K", acao:"Anotação rápida de qualquer aba"},
        {tecla:"/  ou  Ctrl + Shift + F", acao:"Busca geral: habilidade, item, lugar ou regra"},
        {tecla:"Ctrl + Shift + B", acao:"Backups e versões da ficha"},
        {tecla:"Ctrl + S", acao:"Exportar a ficha em .json"},
        {tecla:"Esc", acao:"Fechar o que estiver aberto"},
        {tecla:"?", acao:"Mostrar esta lista"}
      ],
      trocandoTema: !!s.trocaTema,
      // O véu veste a cor do destino: sangue no Blood, evento no Oblivion (onde o
      // aro é um círculo — o horizonte — em vez de losango), maresia no Terra-Mar.
      veuFundo: s.temaVeu==="oblivion" ? "radial-gradient(ellipse at 50% 46%,rgba(78,44,150,.9),rgba(3,2,9,.99) 70%)"
        : s.temaVeu==="blood" ? "radial-gradient(ellipse at 50% 46%,rgba(150,16,34,.92),rgba(6,1,3,.99) 74%)"
        : "radial-gradient(ellipse at 50% 46%,rgba(60,96,128,.9),rgba(8,20,32,.98) 74%)",
      veuAro: s.temaVeu==="oblivion" ? "rgba(214,188,255,.9)" : "rgba(232,193,104,.85)",
      veuRaio: s.temaVeu==="oblivion" ? "50%" : "0",
      veuBrilho: s.temaVeu==="oblivion"
        ? "0 0 90px rgba(150,96,255,.85),inset 0 0 70px rgba(10,4,26,.95)"
        : s.temaVeu==="blood" ? "0 0 70px rgba(200,30,52,.9),inset 0 0 50px rgba(150,16,34,.7)"
        : "0 0 70px rgba(122,196,230,.8),inset 0 0 50px rgba(30,70,110,.6)",
      // A troca de paleta é instantânea (são variáveis CSS), então o corte ficava
      // seco. Um véu carmesim cobre o instante exato da virada: entra, troca por
      // baixo, sai.
      toggleBlood: ()=>this.alternarTema("blood"),
      toggleOblivion: ()=>this.alternarTema("oblivion"),
      pick, set,
      navY: TABS.indexOf(s.tab)*54,
      navOn: TABS.reduce((o,k)=>{ o[k] = s.tab===k ? "1" : "0"; return o; },{}),
      tabTitle: meta.t, tabSub: meta.s, tabGlyph: meta.g,
      isIdentidade:s.tab==="identidade", isAtributos:s.tab==="atributos", isStatus:s.tab==="status",
      isCombate:s.tab==="combate", isHabilidades:s.tab==="habilidades", isInventario:s.tab==="inventario",
      isHistoria:s.tab==="historia", isMesa:s.tab==="mesa", isSistema:s.tab==="sistema",

      nome:s.nome, subname: s.raca+" · "+s.classe+" · Rank "+meuRank,
      // Miniatura de perfil: a mesma arte do retrato, enquadrada no alto — é
      // onde o rosto costuma estar numa figura de corpo inteiro.
      avatarEl: s.portrait ? React.createElement("img",{src:s.portrait,alt:"",draggable:false,style:{
        width:"100%",height:"100%",objectFit:"contain",objectPosition:"center",display:"block",
        filter:(s.night && s.tema!=="blood" && s.tema!=="oblivion") ? "invert(1) hue-rotate(180deg) saturate(.85) brightness(.95)" : "none"
      }}) : null,
      nomeHeroi: (s.nome||"").trim() || "Herói sem nome",
      inicialHeroi: ((s.nome||"").trim().charAt(0) || "?").toUpperCase(),
      resumoHeroi: [s.raca, s.classe, s.origem, s.divindade && s.divindade!=="—" ? ("devoto de "+s.divindade) : null]
        .filter(Boolean).join("  ·  "),
      // Os quatro números que o jogador procura primeiro ao abrir a ficha.
      vitais: [
        {rotulo:"Nível", valor:String(N.nivel), cor:"var(--c53)", dica:"Nível atual, calculado pelo poder total"},
        {rotulo:"PV", valor:s.pv+"/"+s.pvMax, cor:"#a3283c", dica:"Pontos de vida"},
        {rotulo:"PA", valor:s.pa+"/"+(s.paMax+this.bonusPaEquip()), cor:"#1f6a92", dica:"Pontos de ação, com o bônus do equipamento"},
        {rotulo:"Rank", valor:String(meuRank), cor:"var(--c53)", dica:"Posição na linha de evolução"}
      ],
      nivel: N.nivel, nivelPct: N.pct, nivelFalta: N.falta.toLocaleString("pt-BR"),
      nivelAtualTxt: (N.base+150).toLocaleString("pt-BR"), nivelAlvoTxt: (N.alvo+150).toLocaleString("pt-BR"),
      nivelNoTeto: N.nivel>=60, nivelSubindo: N.nivel<60, nivelProx: Math.min(60, N.nivel+1),
      tabelaNivel: [5,10,20,30,45,60].map(n=>{
        let soma=150; for(let k=1;k<n;k++) soma+=this.custoNivel(k);
        return {n, poder: soma.toLocaleString("pt-BR")};
      }),
      poder: P.total.toLocaleString("pt-BR"),
      poderBreak: [
        {label:"Atributos ×3", val:P.attrSum*3, pct: Math.round(P.attrSum*3/maxPoderBar*100)+"%"},
        {label:"Equipamento ×2", val:P.equip*2, pct: Math.round(P.equip*2/maxPoderBar*100)+"%"},
        {label:"Habilidades", val:P.habs, pct: Math.round(P.habs/maxPoderBar*100)+"%"},
        {label:"Treino", val:P.treino, pct: Math.round(P.treino/maxPoderBar*100)+"%"}
      ],
      raca:s.raca, classe:s.classe, origem:s.origem, divindade:s.divindade, engrama:s.engrama,
      racas:Object.keys(RACAS),
      classes:[...Object.keys(CLASSE_LINHAS).flatMap(k=>CLASSE_LINHAS[k]), ...CLASSES_UNICAS],
      origens:Object.keys(ORIGENS), divindades:Object.keys(DIVINDADES), engramas:Object.keys(ENGRAMAS),
      desvio: s.desvioManual || s.desvioSorteado || (RACAS[s.raca]||{}).desv || "1d8",
      temSorteio: !!s.racaSorteada, sorteioTxt: "molde: "+(s.racaSorteada||""),
      forjaAberta: !!s.forja,
      forjaCorpo: (el)=>{ this._forjaSc = el; },
      ehInanimado: s.raca==="Ibins",
      abrirForja: ()=>this.aplicarRaca("Ibins"),
      forjaSlots: (()=>{
        const fr = s.forja || {};
        const outras = Object.keys(RACAS).filter(k=>k!=="Ibins");
        const defs = [
          {k:"pv", rot:"Pontos de Vida", glifo:"♥", cor:"#a3283c",
           valor:(r)=>"PV "+(ST_BASE+RACAS[r].pv), nota:"Também define a passiva e a habilidade racial."},
          {k:"pa", rot:"Pontos de Armadura", glifo:"⛨", cor:"#1f5f80",
           valor:(r)=>"PA "+(10+RACAS[r].pa+(RACAS[r].paExtra||0)), nota:"A carcaça que protege o corpo forjado."},
          {k:"desv", rot:"Desvio racial", glifo:"✦", cor:"#8a6a1f",
           valor:(r)=>"Desvio "+RACAS[r].desv, nota:"O reflexo que sobrou da forma original."}
        ];
        return defs.map((d,i)=>{
          const atual = fr[d.k] || outras[0];
          return {
            chave:d.k, rot:d.rot, glifo:d.glifo, cor:d.cor, nota:d.nota,
            ordem:"Molde "+(i+1), primeiro:i===0,
            raca:atual, valor:d.valor(atual),
            drop: this.montarDrop("forja-"+d.k, atual,
              outras.reduce((acc,n)=>{ acc[n]={glifo:"❖", tag:d.valor(n), desc:RACAS[n].racial ? String(RACAS[n].racial).slice(0,84) : ""}; return acc; },{}),
              outras.reduce((acc,n)=>{ acc[n]=d.cor; return acc; },{}),
              v=>this.setState(st=>({forja:{...st.forja,[d.k]:v}})),
              // Ao abrir, rola o corpo da Forja para trazer a lista à vista.
              // Mede o painel REAL depois de pintado (duas frames) e rola só o
              // excedente — medir o cartão antes do render deixava a lista cortada.
              ()=>{
                const ajusta = (tentativa)=>{
                  const sc = this._forjaSc; if(!sc) return;
                  const box = sc.querySelector('[data-dropdown="forja-'+d.k+'"]');
                  const lista = box && box.children[1];
                  if(!lista){ if(tentativa < 4) requestAnimationFrame(()=>ajusta(tentativa+1)); return; }
                  const rl = lista.getBoundingClientRect(), rs = sc.getBoundingClientRect();
                  const excede = Math.round(rl.bottom - rs.bottom);
                  if(excede > 0) sc.scrollTop = sc.scrollTop + excede + 12;
                  if(tentativa < 3) requestAnimationFrame(()=>ajusta(tentativa+1));
                };
                requestAnimationFrame(()=>ajusta(0));
              }),
            rolar: ()=>{
              const v = outras[this.rnd(outras.length)-1];
              this.setState(st=>({forja:{...st.forja,[d.k]:v}}));
            }
          };
        });
      })(),
      forjaRolarTudo: ()=>{
        const outras = Object.keys(RACAS).filter(k=>k!=="Ibins");
        const s1 = ()=> outras[this.rnd(outras.length)-1];
        this.setState({forja:{pv:s1(), pa:s1(), desv:s1()}});
      },
      forjaConfirmar: ()=>{ const f = this.state.forja; if(f) this.aplicarRaca("Ibins", f); },
      forjaCancelar: ()=>this.setState({forja:null}),
      setHistoria:e=>this.setState({historia:String(e.target.value).slice(0,4000)}),
      setDesvio:e=>this.setState({desvioManual:String(e.target.value).slice(0,12)}),
      linhaRanks: linha.map((n,i)=>({
        nome:n, rank:"R"+(i+1), dica:(((window.__terramarClassesMesa||{}).porClasse||{})[n]||{}).desc||("Rank "+(i+1)+" da linha"),
        op: i+1<=meuRank?1:.42,
        bg: i+1===meuRank
          ? (obliv?"linear-gradient(135deg,#6a4ec0,#3a2a78)":blood?"linear-gradient(135deg,#c08a3a,#8a5a18)":"linear-gradient(135deg,var(--c27),#e6d2a4)")
          : (i+1<meuRank
            ? (obliv?"linear-gradient(135deg,#1a1436,#120e28)":blood?"linear-gradient(135deg,#2a1216,#1c0c10)":"linear-gradient(135deg,#fff,#e9f3fa)")
            : (obliv?"linear-gradient(135deg,rgba(26,20,54,.6),rgba(18,14,40,.5))":blood?"linear-gradient(135deg,rgba(42,18,22,.6),rgba(28,12,16,.5))":"linear-gradient(135deg,rgba(255,255,255,.6),rgba(230,240,248,.5))")),
        bd: i+1===meuRank?"var(--c3)":"var(--c135)",
        gl: i+1===meuRank?"0 0 20px var(--c137)":"none",
        fg: i+1===meuRank
          ? (obliv?"#f2ecff":blood?"#fff4e2":"var(--c53)")
          : (obliv?"#b9aee8":blood?"#e0c3a8":"#3f6480")
      })),

      // O campo continua sendo o valor do personagem; o equipamento entra por
      // fora, visível no selo e já contado no modificador e nos testes.
      attrRows: Object.keys(s.attrs).map(k=>{
        const eq = bonusAt[k]||0;
        const mod = Math.floor(s.attrs[k]/5) + eq;
        return {
        nome:k, val:s.attrs[k], d:ATTR_ICONS[k],
        temEq: eq>0, eqTxt: "+"+eq,
        eqTit: eq>0 ? ("Reforço do equipamento: +"+eq+" direto no modificador ("+(bonusAtDe[k]||[]).join(", ")+")") : "",
        mod:(mod>=0?"+":"")+mod,
        pct: Math.max(0.6, Math.min(100, s.attrs[k]/5000*100)).toFixed(2)+"%",
        inc:()=>this.setState(st=>({attrs:{...st.attrs,[k]:Math.min(5000,st.attrs[k]+1)}})),
        dec:()=>this.setState(st=>({attrs:{...st.attrs,[k]:Math.max(0,st.attrs[k]-1)}})),
        fld:"attr-"+k,
        set:e=>{ const v=Math.max(0,Math.min(5000,parseInt(e.target.value)||0)); this.setState(st=>({attrs:{...st.attrs,[k]:v}})); },
        roll:()=>this.rollNamed("Teste de "+k,20,mod)
      };}),
      attrTotal: Object.values(s.attrs).reduce((a,b)=>a+b,0),
      attrEqTotal: Object.values(bonusAt).reduce((a,b)=>a+b,0),
      temAttrEq: Object.values(bonusAt).reduce((a,b)=>a+b,0) > 0,
      attrEqTxt: Object.keys(bonusAt).filter(k=>bonusAt[k]>0).map(k=>k+" +"+bonusAt[k]).join("  ·  "),

      statusRows: STATUS_DEFS.map(d=>{
        const eqB = bonusSt[d.key]||0, inB = bonusIn[d.key]||0, eq = eqB+inB;
        // s.st já é o pool completo (o bônus do equipamento foi somado ao equipar),
        // então o valor exibido é o bruto — e o dano pode consumi-lo até zero.
        const total = Math.min(100, s.st[d.key]);
        // Teto é sempre 100: o bônus do equipamento já entrou no valor atual.
        const teto = 100;
        // Nível é o degrau já fechado (20, 40, 60…); a meta é o próximo.
        const nivel = Math.max(20, Math.min(100, (s.stMax?(s.stMax[d.key]||20):20)));
        const metaReal = nivel>=100 ? 100 : Math.min(100, nivel+20);
        const prog = Math.max(0, Math.min(20, s.treino[d.key]||0));
        // Piso de recuperação: o nível conquistado MAIS o bônus dos equipamentos.
        // Enquanto a peça estiver equipada o status volta até aqui, não só até o
        // degrau — perder pontos e descansar devolve a soma meta + bônus.
        const alvo = Math.min(teto, nivel + eq);
        return {
        label:d.label, color:d.color, d:d.d, fill:d.fill==="currentColor"?d.color:"none",
        val:total, max:metaReal, teto:teto, pct: pct(total,teto), metaPct: pct(metaReal,teto),
        bonusEq: eq?("+"+eq):"", temBonusEq: !!eq,
        bonusRot: (inB && eqB) ? "BÔNUS" : (eqB ? "EQ" : "ORIGEM"),
        bonusTit: "Adicional permanente: "
          + [inB?(inB+" de raça e origem"):null, eqB?(eqB+" de equipamento"):null].filter(Boolean).join(" · ")
          + " — o status se recupera até "+Math.min(teto,nivel+eq)+".",
        noTeto: total>=teto, faltam: Math.max(0, metaReal-total),
        grad:"linear-gradient(180deg,"+d.g1+","+d.g2+")",
        treino: nivel>=100 ? "máx" : (prog+"/20"),
        nivel: nivel, alvo: alvo, nivelPct: pct(alvo,teto),
        alvoTxt: eq ? (nivel+" + "+eq+" = "+alvo) : String(nivel),

        arrastar:(ev)=>{
          const trilha = ev.currentTarget;
          const aplicar = (clientX)=>{
            const r = trilha.getBoundingClientRect();
            const frac = Math.max(0, Math.min(1, (clientX - r.left) / Math.max(1, r.width)));
            const v = Math.max(0, Math.min(teto, Math.round(frac*teto)));
            this.setState(st=>({st:{...st.st,[d.key]:v}}));
          };
          aplicar(ev.clientX);
          const mover = e=>{ e.preventDefault(); aplicar(e.clientX); };
          const soltar = ()=>{ window.removeEventListener("pointermove",mover); window.removeEventListener("pointerup",soltar); };
          window.addEventListener("pointermove",mover);
          window.addEventListener("pointerup",soltar);
        },
        cheio:()=>this.setState(st=>({st:{...st.st,[d.key]: alvo}})),
        // Desfaz um degrau inteiro: desce o nível 20, devolve a meta ao passo
        // anterior e zera o treino acumulado — senão o progresso ficava guardado
        // e o próximo clique reconquistava a meta na hora.
        voltarMeta:()=>{
          if(nivel<=20 && !(this.state.treino[d.key]>0)){ this.say(d.label+" já está no primeiro degrau (20)."); return; }
          const novoNivel = Math.max(20, nivel-20);
          this.setState(st=>({
            stMax:{...st.stMax,[d.key]:novoNivel},
            stMeta:{...st.stMeta,[d.key]:Math.min(100,novoNivel+20)},
            st:{...st.st,[d.key]: Math.min(st.st[d.key], Math.min(teto, novoNivel+eq))},
            treino:{...st.treino,[d.key]:0}
          }));
          this.say(d.label+": nível "+nivel+" → "+novoNivel+" · meta "+Math.min(100,novoNivel+20)+" · treino zerado.");
        },
        inc:()=>this.setState(st=>({st:{...st.st,[d.key]:Math.min(teto,st.st[d.key]+1)}})),
        dec:()=>this.setState(st=>({st:{...st.st,[d.key]:Math.max(0,st.st[d.key]-1)}})),
        // O treino não mexe no status: acumula progresso rumo à meta. Só quando a
        // meta fecha o status sobe o degrau inteiro (20 → 40) e a meta avança.
        treinar:()=>{
          if(nivel>=teto){ this.say(d.label+" já está no teto de "+teto+"."); return; }
          const bon = this.state.bonusTreino||0;
          const dado = this.rndV(20);
          const ganho = dado+bon;
          const acum = Math.min(20, prog+ganho);
          const chegou = acum>=20;
          const novoNivel = chegou ? Math.min(teto, nivel+20) : nivel;
          this.setState(st=>({
            treino:{...st.treino,[d.key]: chegou?0:acum},
            stMax: chegou ? {...st.stMax,[d.key]:novoNivel} : st.stMax,
            stMeta: chegou ? {...st.stMeta,[d.key]: Math.min(teto, novoNivel+20)} : st.stMeta,
            // Subir de degrau também levanta o valor atual até o novo nível.
            st: chegou ? {...st.st,[d.key]: Math.max(st.st[d.key], Math.min(teto, novoNivel+eq))} : st.st
          }));
          this.showRoll({label:"Treino de "+d.label, total:ganho,
            detail:"1d20 "+dado+(bon?(" + "+bon+" b\u00f4nus"):"")+" \u00b7 progresso "+prog+" \u2192 "+acum+" / 20"
              + (chegou ? (" \u00b7 "+nivel+" \u2192 "+novoNivel) : ""),
            veredito: chegou ? (novoNivel>=100?"Teto de 100 alcan\u00e7ado":("Meta "+metaReal+" conclu\u00edda \u2014 status "+novoNivel)) : "Treino conclu\u00eddo",
            cor: chegou ? "#1f7a33" : "#256b33"});
        }
        };
      }),
      bonusTreino: s.bonusTreino||0,
      setBonusTreino: e=>this.setState({bonusTreino: Math.max(0, Math.min(99, parseInt(e.target.value)||0))}),
      // Descanso devolve cada status ao nível já conquistado (o degrau fechado),
      // nunca além dele — o que passa do nível é conquista de treino, não repouso.
      descanso:()=>{
        this.setState(st=>{
          const novo = {...st.st}, eqB = this.bonusStatus(), inB = this.bonusIntrinseco();
          const bon = {}; STATUS_DEFS.forEach(d=>{ bon[d.key] = (eqB[d.key]||0)+(inB[d.key]||0); });
          STATUS_DEFS.forEach(d=>{
            const n = Math.max(20, Math.min(100, (st.stMax&&st.stMax[d.key])||20));
            // Devolve até o nível conquistado somado aos bônus (raça, origem, equipamento).
            novo[d.key] = Math.max(novo[d.key], Math.min(100, n + (bon[d.key]||0)));
          });
          return {pv:st.pvMax, pa:st.paMax + this.bonusPaEquip(), st:novo};
        });
        this.say("Descanso completo — PV, PA e status de volta ao nível conquistado.");
      },

      pvTxt:s.pv+" / "+s.pvMax, paTxt:s.pa+" / "+(s.paMax+paEq),
      pvPct:pct(s.pv,s.pvMax), paPct:pct(s.pa, s.paMax+paEq),
      paEqTxt:"+"+paEq+" do equipamento", temPaEq: paEq>0,
      setPv:e=>{ const v=Math.max(0,Math.min(9999,parseInt(e.target.value)||0)); this.setState({pv:v}); },
      setPvMax:e=>{ const v=Math.max(1,Math.min(9999,parseInt(e.target.value)||1)); this.setState(st=>({pvMax:v, pv:Math.min(st.pv,v)})); },
      setPa:e=>{ const v=Math.max(0,Math.min(9999,parseInt(e.target.value)||0)); this.setState({pa:v}); },
      // s.pa é o pool completo, então o teto do clamp inclui o PA do equipamento —
      // sem isso, aumentar o máximo destruía os pontos concedidos pelas peças.
      // O campo mostra o TOTAL (base + equipamento); ao gravar, desconta o bônus
      // para que a base continue sendo o valor do personagem.
      setPaMax:e=>{
        const eq = this.bonusPaEquip();
        const total = Math.max(1, Math.min(9999, parseInt(e.target.value)||1));
        const base = Math.max(1, total - eq);
        this.setState(st=>({paMax:base, pa:Math.min(st.pa, base + eq)}));
      },
      setParryMax:e=>{ const v=Math.max(0,Math.min(9,parseInt(e.target.value)||0)); this.setState(st=>({parryMax:v, parryUsed:Math.min(st.parryUsed,v)})); },
      pvUp:()=>this.setState(st=>({pv:Math.min(st.pvMax,st.pv+1)})),
      pvDown:()=>this.setState(st=>({pv:Math.max(0,st.pv-1)})),
      paUp:()=>this.setState(st=>({pa:Math.min(st.paMax + this.bonusPaEquip(), st.pa+1)})),
      setPaPool:e=>{ const v=Math.max(0,Math.min(9999,parseInt(e.target.value)||0)); this.setState({pa:v}); },
      paDown:()=>this.setState(st=>({pa:Math.max(0,st.pa-1)})),
      dmg:s.dmg, dmgAlvo:s.dmgAlvo,
      aplicarDano:()=>{
        this.setState(st=>{
          const v = Math.max(0, st.dmg);
          if(!v) return null;
          return st.dmgAlvo==="pa" ? {pa:Math.max(0,st.pa-v)} : {pv:Math.max(0,st.pv-v)};
        });
        const v = Math.max(0, this.state.dmg);
        this.say(v ? ("−"+v+" em "+(this.state.dmgAlvo==="pa"?"PA":"PV")) : "Informe o dano a aplicar.");
      },
      fimCombate:()=>{ this.setState(st=>({pa:st.paMax + this.bonusPaEquip(), parryUsed:0})); this.say("Fim de combate — PA e parry restaurados."); },
      maiorDano: Math.max(...DANO_TIPOS.map(t=>this.danoTotal(t))),
      danoRows: DANO_TIPOS.map(t=>({
        label:t.label, multTxt:t.multTxt, hint:t.hint,
        multLabel: (t.mult===1) ? "sem multiplicador" : (s.bonusTipo ? t.multTxt : (t.multTxt+" desativado")),
        multCor: (t.mult===1) ? "var(--c99)" : (s.bonusTipo ? "var(--c67)" : "#8a2334"),
        multFundo: (t.mult===1) ? "rgba(126,182,214,.12)" : (s.bonusTipo ? "rgba(216,180,106,.2)" : "rgba(192,69,90,.12)"),
        multBorda: (t.mult===1) ? "rgba(126,182,214,.5)" : (s.bonusTipo ? "var(--c49)" : "rgba(192,69,90,.5)"),
        total:this.danoTotal(t), dado:s.dano[t.key].dado, base:s.dano[t.key].base,
        temEq: !!(this.bonusDanoEquip()[t.key]),
        eqTxt: "+"+(this.bonusDanoEquip()[t.key]||0)+" do equipamento",
        fldBase:"dano-base-"+t.key, fldDado:"dano-dado-"+t.key,
        setBase:e=>{ const v=Math.max(0,Math.min(999,parseInt(e.target.value)||0)); this.setState(st=>({dano:{...st.dano,[t.key]:{...st.dano[t.key],base:v}}})); },
        setDado:e=>{ const v=String(e.target.value).slice(0,12); this.setState(st=>({dano:{...st.dano,[t.key]:{...st.dano[t.key],dado:v}}})); },
        atacar:()=>{
          // O ataque usa o próprio dado da arma (campo Dado): rolar 1 em todos os
          // dados é fracasso; tirar o máximo em todos é crítico e dobra o dano.
          const f = s.dano[t.key].dado.match(/^\s*(\d{0,2})d(\d{1,4})\s*([+-]\s*\d{1,4})?\s*$/i);
          if(!f){ this.say("Defina o dado deste tipo (ex.: 2d8+4) para atacar."); return; }
          const n=Math.min(20,Math.max(1,parseInt(f[1]||"1")));
          const faces=Math.min(1000,Math.max(2,parseInt(f[2])));
          const bonus=Math.max(-999,Math.min(999,parseInt((f[3]||"0").replace(/\s/g,""))||0));
          const partes=[];
          let soma=0;
          for(let k=0;k<n;k++){ const v=this.rndV(faces); soma+=v; partes.push(v); }
          const fracasso = !this.state.semFalhaCrit && partes.every(v=>v===1);
          const critico = !this.state.semCrit && partes.every(v=>v===faces);
          const detalhe = s.dano[t.key].dado+" ("+partes.join(" + ")+(bonus?(bonus>0?" +"+bonus:" "+bonus):"")+")";
          const base=this.danoTotal(t);
          // Rolar 1 em todos os dados não erra: o golpe pega de raspão e causa
          // metade do dano. O máximo em todos continua dobrando.
          const mult = critico ? 2 : (fracasso ? 0.5 : 1);
          const total=Math.round((base+soma+bonus)*mult);
          this.showRoll({label:t.label, total,
            detail:base+" + "+detalhe+(critico?" · dobrado":(fracasso?" · metade":"")),
            veredito: critico?"Crítico — dano dobrado":(fracasso?"De raspão — metade do dano":"Acerto"),
            cor: critico?"#1f7a33":(fracasso?"#a34a15":"var(--c53)"), faces, dados:partes, crit:critico, falha:fracasso});
        }
      })),
      parryPips: Array.from({length:s.parryMax},(_,i)=>({
        bg: i<s.parryMax-s.parryUsed?"linear-gradient(135deg,var(--c27),#dcbe80)":"rgba(20,50,75,.08)",
        gl: i<s.parryMax-s.parryUsed?"0 0 12px var(--c137)":"none",
        click:()=>this.setState(st=>({parryUsed: i<st.parryMax-st.parryUsed ? Math.min(st.parryMax,st.parryUsed+1) : Math.max(0,st.parryUsed-1)}))
      })),
      toggleBonus:()=>{ this.setState({bonusTipo:!s.bonusTipo}); this.say(s.bonusTipo?"Bônus de tipo desativado":"Bônus de tipo ativado"); },

      subAtivas: (s.habAba||"ativas")==="ativas", subPassivas: s.habAba==="passivas",
      abaAtivas: ()=>this.setState({habAba:"ativas"}),
      abaPassivas: ()=>this.setState({habAba:"passivas"}),
      estiloAtivas: (s.habAba||"ativas")==="ativas" ? "linear-gradient(180deg,var(--c91),var(--c92))" : "linear-gradient(180deg,var(--c273),var(--c274))",
      estiloPassivas: s.habAba==="passivas" ? "linear-gradient(180deg,var(--c91),var(--c92))" : "linear-gradient(180deg,var(--c273),var(--c274))",
      contAtivas: s.habs.filter(h=>!h.passiva).length,
      contPassivas: s.habs.filter(h=>h.passiva).length,
      addLabel: s.habAba==="passivas" ? "Nova passiva" : "Nova habilidade",
      favHabs: !!s.favHabs,
      temFavs: s.habs.some(h=>h.fav),
      filtroFavTxt: s.favHabs ? "Só favoritas" : "Todas",
      filtroFavBg: s.favHabs ? "linear-gradient(180deg,var(--c91),var(--c92))" : "linear-gradient(180deg,var(--c174),var(--c180))",
      alternarFavFiltro: ()=>this.setState({favHabs:!s.favHabs}),
      // Favoritas sobem ao topo da lista, sem alterar a ordem real da ficha.
      habRows: s.habs.map((h,i)=>({h,i})).sort((a,b)=>((b.h.fav?1:0)-(a.h.fav?1:0)) || (a.i-b.i)).map(({h,i})=>({idx:i, ...h,
        visivel: (s.habAba==="passivas" ? !!h.passiva : !h.passiva) && (!s.favHabs || !!h.fav),
        ehPassiva: !!h.passiva, ehAtiva: !h.passiva,
        rotuloTipo: h.passiva ? "Passiva" : "Ativa",
        alternarTipo: ()=>this.editHab(i,"passiva",!h.passiva),
        temFoto: !!h.img, semFoto: !h.img,
        fotoEl: this.fotoEl(h.img, h.imgZoom, null, h.imgRot, h.imgX, h.imgY),
        fotoSize: (h.imgZoom||100)+"%",
        fldZoom:"hab-zoom-"+i,
        setZoom:e=>this.editHab(i,"imgZoom",Math.max(40,Math.min(300,parseInt(e.target.value)||100))),
        escolherFoto:()=>this.pedirFoto("hab",i),
        ajustar:()=>this.abrirEditor("hab",i,h.img,h),
        limparFoto:()=>{ this.editHab(i,"img",null); this.say("Foto removida."); },
        fldNome:"hab-nome-"+i, fldRange:"hab-range-"+i, fldDano:"hab-dano-"+i,
        fldTurno:"hab-turno-"+i, fldLv:"hab-lv-"+i, fldDesc:"hab-desc-"+i,
        setNome:e=>this.editHab(i,"nome",String(e.target.value).slice(0,60)),
        setRange:e=>this.editHab(i,"range",String(e.target.value).slice(0,20)),
        setDano:e=>this.editHab(i,"dano",String(e.target.value).slice(0,14)),
        setTurno:e=>this.editHab(i,"turno",normRecarga(e.target.value)),
        setLv:e=>this.editHab(i,"lv",Math.max(1,Math.min(5,parseInt(e.target.value)||1))),
        ehCura: h.danoTipo==="PV" || h.danoTipo==="PA",
        mostraDreno: !(h.danoTipo==="PV" || h.danoTipo==="PA") && !h.passiva,
        mostraAlvo: (h.danoTipo==="PV" || h.danoTipo==="PA") || !!(h.dreno && h.dreno!=="—"),
        drenoRotulo: (h.dreno && h.dreno!=="—") ? (h.dreno.replace("+"," e ")+" · "+(h.drenoPct||100)+"%") : "nada",
        dropDreno: this.montarGrade("habdreno-"+i, [
          {nome:"Recupera ao causar dano (a mesma rolagem, sem rolar de novo)", itens:[["—","Nada"],["PV","PV"],["PA","PA"],["PV+PA","PV e PA"]].map(([v,r])=>({txt:r, rotulo:r, ativo:(h.dreno||"—")===v, aplicar:()=>this.editHab(i,"dreno",v)}))},
          {nome:"Quanto do dano causado volta", itens:[25,50,75,100].map(p=>({txt:p+"%", rotulo:p+"%", ativo:(h.drenoPct||100)===p, aplicar:()=>this.editHab(i,"drenoPct",p)}))}]),
        alvoRotulo: (h.alvo||"si")==="si" ? "Em si" : (h.alvo+(h.alvo==="1"?" aliado":" aliados")),
        dropAlvo: this.montarGrade("habalvo-"+i, [{nome:"Quem recebe a "+(h.danoTipo==="PA"?"recuperação de PA":(h.danoTipo==="PV"?"cura":"recuperação do dreno")), itens:[{txt:"Em si", rotulo:"Em si", ativo:(h.alvo||"si")==="si", aplicar:()=>this.editHab(i,"alvo","si")}]},
          {nome:"Aliados da mesa (escolha quais ao conjurar)", itens:[1,2,3,4,5].map(n=>({txt:String(n), rotulo:n+(n>1?" aliados":" aliado"), ativo:(h.alvo||"si")===String(n), aplicar:()=>this.editHab(i,"alvo",String(n))}))}]),
        recRotulo: h.passiva ? "Sempre" : rotuloRecarga(h.turno),
        lvRotulo: "Lv. "+Math.max(1,Math.min(5,h.lv||1)),
        dropRec: this.montarGrade("habrec-"+i, (()=>{
          const atual = recargaDe(h.turno), esc = t=>()=>this.setState(st=>({habs:st.habs.map((v,x)=> x===i ? {...v, turno:t, cd:Math.min(v.cd||0, recargaDe(t).n||0)} : v)}));
          const faixa = (tipo,max,nome1,nomeN)=>Array.from({length:max},(_,k)=>({txt:String(k+1), rotulo:(k+1)+" "+(k?nomeN:nome1),
            ativo: atual.tipo===tipo && Math.min(max,atual.n)===k+1, aplicar: esc((k+1)+" "+(k?nomeN:nome1).toUpperCase())}));
          return [
            {nome:"Sem recarga", itens:[{txt:"Sempre disponível", ativo: atual.tipo==="livre", aplicar: esc("SEMPRE")}]},
            {nome:"A cada N turnos (1–12)", itens:faixa("turno",12,"turno","turnos")},
            {nome:"Diária — a cada N dias (1–7)", itens:faixa("dia",7,"dia","dias")},
            {nome:"Semanal — a cada N semanas (1–12)", itens:faixa("semana",12,"semana","semanas")}
          ];
        })()),
        dropLv: this.montarGrade("hablv-"+i, [{nome:"Nível da habilidade (máx. 5)", itens:[1,2,3,4,5].map(n=>({txt:String(n), rotulo:"Nível "+n,
          ativo: Math.max(1,Math.min(5,h.lv||1))===n, aplicar:()=>this.editHab(i,"lv",n)}))}]),
        setDesc:e=>this.editHab(i,"desc",String(e.target.value).slice(0,600)),
        favorita: !!h.fav,
        favTit: h.fav ? "Tirar dos favoritos" : "Marcar como favorita",
        favFundo: h.fav ? "linear-gradient(180deg,var(--c91),var(--c92))" : "linear-gradient(180deg,var(--c174),var(--c180))",
        favCor: h.fav ? "var(--c67)" : "var(--c99)",
        favGlifo: h.fav ? "★" : "☆",
        alternarFav: ()=>this.setState(st=>({habs: st.habs.map((v,x)=> x===i ? {...v, fav:!v.fav} : v)})),
        remover:()=>{ this.setState(st=>({habs:st.habs.filter((_,x)=>x!==i)})); this.say("Habilidade removida — Ctrl+Z desfaz."); },
        duplicar:()=>{ this.setState(st=>{ const c={...st.habs[i], nome:st.habs[i].nome+" (cópia)"}; const a=[...st.habs]; a.splice(i+1,0,c); return {habs:a}; }); this.say("Habilidade duplicada."); },
        ...(()=>{
          const rec = recargaDe(h.turno);
          const resta = h.passiva ? 0 : Math.max(0, h.cd||0);
          const bloq = resta > 0;
          const r = RELOGIO[rec.tipo] || RELOGIO.turno;
          // Na semanal a conta é em dias corridos: sete por semana, menos os já
          // vividos. Abaixo de uma semana o selo passa a contar só os dias.
          let cdTxt = resta+" "+(resta===1?r.um:r.muitos);
          if(rec.tipo === "semana"){
            const dias = resta*7 - (h.cdd||0);
            const sem = Math.floor(dias/7), rd = dias%7;
            cdTxt = sem
              ? (sem+" "+(sem===1?"semana":"semanas")+(rd?(" e "+rd+(rd===1?" dia":" dias")):""))
              : (rd+(rd===1?" dia":" dias"));
          }
          // anel: quanto da recarga já passou (semanas contam em dias corridos, como o selo)
          const total = rec.tipo==="semana" ? Math.max(1,(rec.n||1)*7) : Math.max(1, rec.n||1);
          const falta = rec.tipo==="semana" ? Math.max(0, resta*7-(h.cdd||0)) : resta;
          const anelFeito = Math.max(0, Math.min(1, 1 - falta/total));
          const anelNum = rec.tipo==="semana" ? (falta>=7 && falta%7===0 ? falta/7 : falta) : falta;
          const anelUn = rec.tipo==="semana" ? (falta>=7 && falta%7===0 ? (falta/7===1?"semana":"semanas") : (falta===1?"dia":"dias")) : (falta===1 ? r.um : r.muitos);
          return {
            anelDeg: Math.round(anelFeito*360)+"deg",
            anelNum: String(anelNum), anelUn: anelUn,
            anelRot: "Recarga: falta"+(anelNum===1?" ":"m ")+anelNum+" "+anelUn+" ("+Math.round(anelFeito*100)+"% recarregada)",
            bloqueada: bloq, pronta: !bloq,
            cdTxt: bloq ? cdTxt : "",
            cdOp: bloq ? .58 : 1,
            usarBg: bloq ? "linear-gradient(180deg,var(--c172),var(--c173))" : "linear-gradient(180deg,var(--c91),var(--c92))",
            usarInk: bloq ? "var(--c94)" : "var(--c67)",
            usarRotulo: bloq ? "Recarregando" : (h.passiva ? "Aplicar" : "Conjurar"),
            // Devolver uma habilidade à mão, quando a mesa decidir.
            recarregar: ()=>{ this.setState(st=>({habs: st.habs.map((v,x)=> x===i ? {...v, cd:0, cdd:0} : v)})); this.say((h.nome||"Habilidade")+" está pronta de novo."); }
          };
        })(),
        danoTipo: h.danoTipo || "—",
        dropTipo: this.montarDrop("habdano-"+i, h.danoTipo||"—", HAB_TIPO_INFO, HAB_TIPO_COR, v=>this.editHab(i,"danoTipo", HAB_TIPO_INFO[v]?v:"—")),
        bonusTxt: DANO_KEY[h.danoTipo]
          ? ("+"+this.danoTotal(DANO_TIPOS.find(x=>x.key===DANO_KEY[h.danoTipo]))+" do seu dano "+h.danoTipo.toLowerCase())
          : "sem tipo — rola só o dado",
        camada: (s.aberto==="habdano-"+i) ? 70 : 1,
        rotuloUsar: h.passiva ? "Aplicar" : "Conjurar",
        usar:()=>this.conjurarHab(this.state.habs[i]||h, i)
      })),
      passarTurno: ()=>this.passarTempo("turno"),
      passarDia: ()=>this.passarTempo("dia"),
      passarSemana: ()=>this.passarTempo("semana"),
      emRecarga: s.habs.filter(h=>!h.passiva && (h.cd>0)).length,
      temRecarga: s.habs.some(h=>!h.passiva && (h.cd>0)),
      addHab:()=>{
        const p = s.habAba==="passivas";
        this.setState(st=>({habs:[...st.habs, p
          ? {nome:"Nova passiva",range:"PASSIVA",dano:"—",turno:"SEMPRE",lv:1,desc:"Descreva o efeito permanente desta passiva.",passiva:true,danoTipo:"—",img:null,imgZoom:100}
          : {nome:"Nova habilidade",range:"MÉDIO",dano:"1d10",turno:"1 TURNO",lv:1,alvo:"si",desc:"Descreva o dano e o efeito desta habilidade.",passiva:false,danoTipo:"—",img:null,imgZoom:100}]}));
        this.say(p?"Passiva adicionada.":"Habilidade adicionada.");
      },

      equipSlots: s.equip.map((e,x)=>{
        const bits = [];
        if(e.dano) bits.push("+"+e.dano+" dano");
        if(e.pa) bits.push("+"+e.pa+" PA");
        if(e.slots) bits.push("+"+e.slots+" slots");
        if(DANO_KEY[e.danoTipo] && e.dano) bits.push(e.danoTipo);
        if(STATUS_KEY[e.stAlvo] && e.stBonus) bits.push("+"+e.stBonus+" "+e.stAlvo);
        const vazio = e.raridade==="—";
        return {...e, stats: vazio?"sem equipamento":bits.join(" · "),
          rarCor: RARIDADE_COR[e.raridade]||"#5f7d93", op: vazio?.72:1,
          pontos: vazio?"—":(e.dano+e.pa+e.slots*3+(STATUS_KEY[e.stAlvo]?(e.stBonus||0):0))+" pts",
          dropDano: this.montarDrop("eqdano-"+x, e.danoTipo||"—", DANO_INFO, DANO_COR, v=>this.editEquip(x,"danoTipo", DANO_INFO[v]?v:"—")),
          ehArmadura: e.id==="armadura",
          dropArm: this.montarDrop("eqarm-"+x, e.armaduraTipo||"—", ARMADURA_INFO, ARMADURA_COR, v=>this.editEquip(x,"armaduraTipo", ARMADURA_INFO[v]?v:"—")),
          statusOpts: STATUS_OPTS,
          fldSt:"eq-st-"+x, fldStB:"eq-stb-"+x,
          setSt:ev=>this.editEquip(x,"stAlvo", STATUS_OPTS.includes(ev.target.value)?ev.target.value:"—"),
          setStB:ev=>this.editEquip(x,"stBonus",Math.max(0,Math.min(99,parseInt(ev.target.value)||0))),
          temFoto: !!e.img, semFoto: !e.img,
          fotoEl: this.fotoEl(e.img, e.imgZoom, null, e.imgRot, e.imgX, e.imgY),
          fotoSize: (e.imgZoom||100)+"%",
          zoom: e.imgZoom||100, fldZoom:"eq-zoom-"+x,
          setZoom:ev=>this.editEquip(x,"imgZoom",Math.max(40,Math.min(300,parseInt(ev.target.value)||100))),
          escolherFoto:ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation(); this.pedirFoto("equip",x); },
          ajustar:ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation(); this.abrirEditor("equip",x,e.img,e); },
          limparFoto:ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation(); this.editEquip(x,"img",null); this.say("Foto removida."); },
          raridades: Object.keys(RARIDADE_COR),
          dropSt: this.montarDrop("eqst-"+x, e.stAlvo||"—", ST_INFO, ST_COR, v=>this.editEquip(x,"stAlvo", ST_INFO[v]?v:"—")),
          dropAt: this.montarDrop("eqat-"+x, e.atAlvo||"—", AT_INFO, AT_COR, v=>this.editEquip(x,"atAlvo", AT_INFO[v]?v:"—")),
          fldAtB:"eq-atb-"+x,
          setAtB:ev=>this.editEquip(x,"atBonus",Math.max(0,Math.min(9999,parseInt(ev.target.value)||0))),
          camadaCartao: (s.aberto==="rar-"+x || s.aberto==="eqst-"+x || s.aberto==="eqat-"+x || s.aberto==="eqdano-"+x || s.aberto==="eqarm-"+x) ? 70 : 1,
          crescer: ev=>this.ajustarAltura(ev.target),
          // dano sem tipo conta no Poder mas não entra em nenhuma linha do Combate
          alertaDano: !!(e.dano && !DANO_KEY[e.danoTipo]),
          drop: this.montarDrop("rar-"+x, e.raridade, RAR_INFO, RARIDADE_COR, v=>this.editEquip(x,"raridade", RARIDADE_COR[v]?v:"—")),
          fldNome:"eq-nome-"+x, fldRar:"eq-rar-"+x, fldDano:"eq-dano-"+x, fldPa:"eq-pa-"+x, fldSlots:"eq-slots-"+x,
          fldDesc:"eq-desc-"+x,
          setNome:ev=>this.editEquip(x,"nome",String(ev.target.value).slice(0,140)),
          setDesc:ev=>this.editEquip(x,"desc",String(ev.target.value).slice(0,600)),
          setRar:ev=>this.editEquip(x,"raridade", RARIDADE_COR[ev.target.value]?ev.target.value:"—"),
          setDano:ev=>this.editEquip(x,"dano",Math.max(0,Math.min(999,parseInt(ev.target.value)||0))),
          setPa:ev=>this.editEquip(x,"pa",Math.max(0,Math.min(999,parseInt(ev.target.value)||0))),
          setSlots:ev=>this.editEquip(x,"slots",Math.max(0,Math.min(20,parseInt(ev.target.value)||0)))};
      }),
      pesos: Object.keys(PESO_SLOTS),
      itemRows: s.itens.map((i,x)=>({
        nome:i.nome, desc:i.desc, peso:i.peso, cd:i.cd, qtd:i.qtd,
        slots:PESO_SLOTS[i.peso]*Math.max(1,i.qtd||1), cor:PESO_COR[i.peso],
        ini:(i.nome||"?").charAt(0).toUpperCase(),
        fldNome:"item-nome-"+x, fldDesc:"item-desc-"+x, fldPeso:"item-peso-"+x, fldCd:"item-cd-"+x, fldQtd:"item-qtd-"+x,
        setNome:e=>this.editItem(x,"nome",String(e.target.value).slice(0,60)),
        setDesc:e=>this.editItem(x,"desc",String(e.target.value).slice(0,160)),
        setPeso:e=>this.editItem(x,"peso", PESO_SLOTS[e.target.value]!==undefined?e.target.value:"P"),
        setCd:e=>this.editItem(x,"cd",Math.max(-99,Math.min(99,parseInt(e.target.value)||0))),
        setQtd:e=>this.editItem(x,"qtd",Math.max(1,Math.min(99,parseInt(e.target.value)||1))),
        temFoto: !!i.img, semFoto: !i.img,
        fotoEl: this.fotoEl(i.img, i.imgZoom, null, i.imgRot, i.imgX, i.imgY),
        fotoSize: (i.imgZoom||100)+"%",
        fldZoom:"item-zoom-"+x,
        setZoom:e=>this.editItem(x,"imgZoom",Math.max(40,Math.min(300,parseInt(e.target.value)||100))),
        escolherFoto:()=>this.pedirFoto("item",x),
        ajustar:()=>this.abrirEditor("item",x,i.img,i),
        limparFoto:()=>{ this.editItem(x,"img",null); this.say("Foto removida."); },
        duplicar:()=>{ this.setState(st=>{ const c={...st.itens[x], nome:st.itens[x].nome+" (cópia)"}; const a=[...st.itens]; a.splice(x+1,0,c); return {itens:a}; }); this.say("Item duplicado."); },
        remover:()=>{ this.setState(st=>({itens:st.itens.filter((_,k)=>k!==x)})); this.say("Item removido da mochila."); }
      })),
      addItem:()=>{ this.setState(st=>({itens:[...st.itens,{nome:"Novo item",desc:"",peso:"P",cd:0,qtd:1,img:null,imgZoom:100}]})); this.say("Item adicionado."); },
      capUsados, capTotal,
      capLivres: sobrecarga>0 ? ("−"+sobrecarga) : (capTotal-capUsados),
      capCor: sobrecarga>0 ? "#c0455a" : "var(--c53)",
      capBorda: sobrecarga>0 ? "rgba(192,69,90,.7)" : "var(--c49)",
      capLabel: sobrecarga>0 ? "Sobrecarregado" : "Livres",
      capNota: sobrecarga>0
        ? ("Você excede a capacidade em "+sobrecarga+" slot(s): desvantagem em Destreza e metade do deslocamento até largar peso.")
        : ("Capacidade = 3 + 1 por cada 10 de Força acima de 10 ("+capBase+") + bônus de equipamento. Cada tamanho de item ocupa slots: P 1 · M 2 · G 3 · GG 4 · XGG 5."),
      capOver: sobrecarga>0,
      capSegs: (()=>{
        const total = Math.max(capTotal, capUsados, 1);
        const n = Math.min(24, total);
        return Array.from({length:n},(_,i)=>{
          const ate = (i+1)/n*total;
          const sobra = ate > capTotal + 0.001;
          const usado = ate <= capUsados + 0.001;
          return {
            bg: sobra ? "linear-gradient(180deg,var(--c168),var(--c169))"
               : (usado ? "linear-gradient(180deg,var(--c163),var(--c164))" : "var(--c247)"),
            bd: sobra ? "rgba(192,69,90,.8)" : "var(--c49)"
          };
        });
      })(),

      loreCards: [
        {kind:"Origem", nome:s.origem, bonus:(ORIGENS[s.origem]||{}).bonus||"—", desc:(ORIGENS[s.origem]||{}).desc||""},
        {kind:"Divindade", nome:s.divindade, bonus:"Fé", desc:DIVINDADES[s.divindade]||""},
        {kind:"Engrama", nome:s.engrama, bonus:"Destino", desc:ENGRAMAS[s.engrama]||""}
      ],

      diceBtns: [2,4,6,8,10,12,16,20].map(f=>({label:"d"+f, forma:DADO_FORMA[f], click:()=>this.rollNamed("d"+f,f,0)})),
      // Vantagem e desvantagem: dois d20, fica o maior ou o menor. O modo vale
      // para o d20 do cabeçalho, o da Mesa e os testes de atributo.
      modoD20: s.modoD20||"normal",
      critChips: [
        {nome:"Falha crítica", on:!s.semFalhaCrit, tip:"Desligue se um item anula a falha crítica: o 1 no d20 vira só 'Falha' e dados todos em 1 não cortam o dano", set:()=>{ const v=!this.state.semFalhaCrit; this.setState({semFalhaCrit:v}); this.say("Falha crítica "+(v?"desligada":"ligada")); }},
        {nome:"Crítico", on:!s.semCrit, tip:"Desligue se um item anula o crítico: o 20 no d20 vira só 'Sucesso' e dados todos no máximo não dobram o dano", set:()=>{ const v=!this.state.semCrit; this.setState({semCrit:v}); this.say("Crítico "+(v?"desligado":"ligado")); }}
      ].map(c=>({nome:c.nome+(c.on?" · ligada":" · desligada").replace("ligada",c.nome==="Crítico"?"ligado":"ligada").replace("desligada",c.nome==="Crítico"?"desligado":"desligada"), tip:c.tip, usar:c.set,
        fundo:c.on?"linear-gradient(180deg,var(--c91),var(--c92))":"linear-gradient(180deg,rgba(192,69,90,.22),rgba(192,69,90,.1))",
        cor:c.on?"var(--c67)":"#8a2334"})),
      modosD20: [["normal","Normal"],["vantagem","Vantagem"],["desvantagem","Desvantagem"]].map(([k,nome])=>({
        nome, usar:()=>this.setState({modoD20:k}),
        fundo: (s.modoD20||"normal")===k ? "linear-gradient(180deg,var(--c91),var(--c92))" : "linear-gradient(180deg,var(--c174),var(--c180))",
        cor: (s.modoD20||"normal")===k ? "var(--c67)" : "var(--c99)"
      })),
      logResumo: s.log.length ? (s.log.length+(s.log.length===1?" rolagem":" rolagens")) : "",
      limparLog: ()=>{ this.setState({log:[]}); this.say("Histórico de rolagens limpo."); },
      formula:s.formula, rollFormula:()=>this.rollFormulaStr(s.formula), log:s.log,
      rollD20:()=>this.rollNamed("Teste d20",20,0),
      rollD100:()=>this.rollNamed("Sorte d100",100,0),
      rollIniciativa:()=>this.rollNamed("Iniciativa",20,Math.floor(s.attrs["Destreza"]/5)),
      // Teste de desvio: rola o dado da raça (ou o molde forjado). 1 a 4 falham;
      // 5 ou mais esquivam, e o valor máximo do dado é uma esquiva perfeita.
      rollDesvio:()=>{
        const txt = s.desvioManual || s.desvioSorteado || (RACAS[s.raca]||{}).desv || "1d8";
        const m = String(txt).match(/(\d*)d(\d+)/i);
        const faces = m ? Math.max(2, parseInt(m[2])) : 8;
        const v = this.rndV(faces);
        const falhou = v <= 4;
        const perfeito = v === faces;
        this.showRoll({
          label:"Teste de desvio", total:v,
          detail: txt+" · "+(falhou ? "4 ou menos não escapa" : "5 ou mais escapa"),
          veredito: falhou ? "Falhou — o golpe acerta" : (perfeito ? "Esquiva perfeita" : "Desviou"),
          cor: falhou ? "#8a2334" : (perfeito ? "#1f7a33" : "#256b33"), faces, nat:v, crit:perfeito
        });
      },

      hasRoll:!!s.roll, closeRoll:()=>this.setState({roll:null}),
      rollLabel:s.roll?s.roll.label:"", rollTotal:s.roll?s.roll.total:"",
      rollRes: !s.roll ? "" : ((s.roll.crit || /Sucesso extremo|Crítico/.test(s.roll.veredito||"")) ? "crit" : ((s.roll.falha || /Falha extrema/.test(s.roll.veredito||"")) ? "falha" : "")),
      rollPar: (s.roll && s.roll.par) ? s.roll.par.map((p,_i,_a)=>({
        valor: p.valor, tam: _a.length>6?46:(_a.length>2?58:74), fonte: _a.length>6?17:(_a.length>2?21:27),
        // O descartado recua e ganha traço; o escolhido fica cheio e brilha.
        borda: p.escolhido ? "var(--c71)" : "var(--c115)",
        fundo: p.escolhido ? "linear-gradient(135deg,var(--c27),var(--c269) 55%,var(--c270))" : "linear-gradient(135deg,var(--c174),var(--c180))",
        cor: p.escolhido ? "var(--c242)" : "var(--c99)",
        op: p.escolhido ? 1 : .5,
        brilho: p.escolhido ? "0 0 26px var(--c68)" : "none",
        risco: p.escolhido ? "none" : "line-through",
        selo: p.escolhido ? (p.modo==="vantagem" ? "fica o maior" : "fica o menor") : "descartado"
      })) : [],
      temPar: !!(s.roll && s.roll.par),
      rollDetail:s.roll?s.roll.detail:"", rollVeredito:s.roll?s.roll.veredito:"", rollCor:s.roll?s.roll.cor:"var(--c53)",
      hasToast:!!s.toast, toast:s.toast,
      // Sem translateX: a animação tmToast usa transform e sobrescreveria a centralização.
      toastPos: s.toastForte ? "left:0;right:0;bottom:38%;margin:0 auto;width:fit-content;max-width:70%" : "right:28px;bottom:56px",
      toastFonte: s.toastForte ? "17px" : "13.5px",
      toastPad: s.toastForte ? "18px 32px" : "13px 20px",
      toastSombra: s.toastForte
        ? "0 0 34px rgba(216,180,106,.75),0 20px 46px -16px rgba(16,40,64,.7)"
        : "0 16px 40px -14px rgba(16,40,64,.6)",
      toastMarca: s.toastForte ? "13px" : "8px",

      hasPortrait:!!s.portrait, noPortrait:!s.portrait, portrait:s.portrait,
      fileRef:(el)=>{ this._file=el; },
      fotoRef:(el)=>{ this._foto=el; },
      onFoto:(ev)=>this.receberFoto(ev),
      pickPortrait:()=>{ if(this._file) this._file.click(); },
      onPortrait:(e)=>{
        const file = e.target.files && e.target.files[0];
        e.target.value = "";
        if(!file) return;
        if(!/^image\//.test(file.type)){ this.say("Arquivo inválido: envie uma imagem (PNG, JPG ou WEBP)."); return; }
        if(file.size > 8*1024*1024){ this.say("Imagem muito grande — o limite é 8 MB."); return; }
        const rd = new FileReader();
        rd.onerror = ()=> this.say("Não foi possível ler a imagem.");
        rd.onload = ()=>{ this.comprimir(rd.result, 1800, (url)=>{
          this.setState(st=>({portrait:url, portraits:{...st.portraits,[st.nome]:url}}));
          this.say("Retrato de "+this.state.nome+" atualizado.");
        }); };
        rd.readAsDataURL(file);
      },

      tituloAberto: s.titulo,
      tituloOpacidade: s.tituloSaindo ? 0 : 1,
      tituloEscala: s.tituloSaindo ? 1.06 : 1,
      animTela: s.tituloVoltando ? "tmTituloIn 1.15s cubic-bezier(.22,.75,.28,1) both" : "none",
      animConteudo: s.tituloVoltando ? "tmTituloSobe 1.05s cubic-bezier(.2,.8,.3,1) .12s both" : "none",
      tituloVeu: s.tituloVoltando ? 1 : 0,
      musicaLigada: s.musicaLigada, musicaMuda: !s.musicaLigada,
      audioBloqueado: !!s.audioBloqueado && s.musicaLigada,
      audioRef: (el)=>{
        if(!el || this._audio===el) return;
        // Só uma faixa existe na vida do app. Um remount cria um <audio> novo
        // enquanto o antigo ainda toca, e duas cópias da mesma trilha fora de fase
        // somam amplitude — é isso que soa como estouro. Em vez de trocar de
        // elemento (e correr atrás do antigo), mantemos SEMPRE o primeiro: o
        // recém-criado é desarmado e nunca chega a tocar.
        if(this._audio && this._audio.isConnected){
          try{ el.pause(); el.removeAttribute("src"); el.muted = true; el.load(); }catch(e){}
          return;
        }
        const velho = this._audio;
        if(this._destravar){
          window.removeEventListener("pointerdown", this._destravar);
          window.removeEventListener("keydown", this._destravar);
          this._destravar = null;
        }
        clearInterval(this._fadeIn); clearInterval(this._fadeOut);
        if(velho){ try{ velho.volume = 0; velho.pause(); velho.removeAttribute("src"); velho.load(); }catch(e){} }
        try{
          document.querySelectorAll("audio").forEach(a=>{ if(a!==el){ try{ a.volume = 0; a.pause(); }catch(e){} } });
        }catch(e){}
        this._audio = el;
        this._trilhaPendente = null;
        el.volume = 0; el.loop = true;
        // A faixa do tema corrente já na montagem: a ficha pode ter sido
        // restaurada noutra aparência.
        try{ el.src = this.trilhaDe(this.state.tema); el.load(); }catch(e){}
        // Costura do loop: o MP3 carrega um silêncio de codificação nas pontas, e o
        // salto do fim para o começo estala. Uma janela curta de ganho nas bordas
        // esconde a emenda sem encurtar a faixa de forma perceptível.
        clearInterval(this._envT);
        this._envT = setInterval(()=>{
          const a = this._audio;
          if(!a || a.paused || this._rampando || !this.state.musicaLigada) return;
          const d = a.duration, t = a.currentTime;
          if(!isFinite(d) || d < 3) return;
          const borda = 0.6;
          const g = Math.max(0, Math.min(1, Math.min(t, d-t)/borda));
          const alvo = (this._volAlvo === undefined ? this.volAlvo() : this._volAlvo) * g;
          if(Math.abs(a.volume - alvo) > 0.004) a.volume = Math.max(0, Math.min(1, alvo));
        }, 60);
        const subir = ()=>{
          if(!this.state.musicaLigada) return;
          this.rampaVolume(this.volAlvo(), 1100);
        };
        // No app de desktop o áudio embutido como data URI às vezes não decodifica.
        // Prefere o arquivo real ao lado do executável e só cai no embutido se falhar.
        const embutido = el.getAttribute("src") || "";
        const tocar = ()=>{
          el.loop = true;
          // Nunca empilha um play sobre uma faixa que já está tocando.
          if(!el.paused && !el.ended) return;
          const p = el.play();
          if(p && p.then) p.then(()=>{ if(this.state.audioBloqueado) this.setState({audioBloqueado:false}); subir(); }).catch(()=>{
            // No navegador o autoplay é barrado até haver um clique: avisa em vez
            // de ficar em silêncio sem explicação.
            if(!this.state.audioBloqueado) this.setState({audioBloqueado:true});
            if(el.dataset.tentouArquivo) return;
            el.dataset.tentouArquivo = "1";
            try{
              el.src = "assets/tema-menu.mp3";
              el.load();
              el.play().then(subir).catch(()=>{ el.src = embutido; el.load(); });
            }catch(err){}
          });
        };
        el.addEventListener("error", ()=>{
          if(el.dataset.tentouArquivo) return;
          el.dataset.tentouArquivo = "1";
          try{ el.src = "assets/tema-menu.mp3"; el.load(); tocar(); }catch(err){}
        });
        tocar();
        // Rede de segurança: se o loop falhar (acontece com faixas longas
        // embutidas), reinicia a faixa no fim em vez de deixar cair no silêncio.
        el.addEventListener("ended", ()=>{
          if(!this.state.musicaLigada) return;
          if(!this.state.titulo && !this.state.musicaSempre) return;
          // Com loop ativo o navegador já reinicia sozinho; reiniciar de novo
          // sobrepõe o começo da faixa e produz o estouro.
          if(el.loop) return;
          try{ el.volume = 0; el.currentTime = 0; el.play().then(()=>this.rampaVolume(this.volAlvo(), 700)).catch(()=>{}); }catch(err){}
        });
        // Se o sistema pausar por conta própria (troca de janela, foco),
        // retoma quando a música deveria estar tocando.
        el.addEventListener("pause", ()=>{
          if(this._pausaProposital) return;
          if(!this.state.musicaLigada) return;
          if(!this.state.titulo && !this.state.musicaSempre) return;
          setTimeout(()=>{ if(el.paused) el.play().catch(()=>{}); }, 220);
        });
        // Se o navegador barrar o autoplay, começa no primeiro toque.
        // Segue ouvindo cliques enquanto o áudio estiver barrado — um só toque
        // em qualquer canto da tela de título libera a trilha.
        const destravar = ()=>{
          if(this._audio!==el) return;
          if(!this.state.musicaLigada) return;
          if(this._pausaProposital) return;
          if(!el.paused) return;
          tocar();
        };
        window.addEventListener("pointerdown", destravar);
        window.addEventListener("keydown", destravar);
        this._destravar = destravar;
      },
      alternarMusica: (ev)=>{
        if(ev && ev.stopPropagation) ev.stopPropagation();
        const lig = !this.state.musicaLigada;
        this.setState({musicaLigada:lig});
        const a = this._audio;
        if(a){
          // Cancela também um fade-out em curso: sem isso o volume voltava a cair
          // e a faixa era pausada logo depois de religar.
          clearInterval(this._fadeIn); clearInterval(this._fadeOut);
          if(lig){
            this._pausaProposital = false; a.loop = true;
            a.volume = 0;
            if(a.paused) a.play().catch(()=>{});
            this.rampaVolume(this.volAlvo(), 900);
          } else {
            this.rampaVolume(0, 500, ()=>{ this._pausaProposital = true; try{ a.pause(); }catch(e){} });
          }
        }
      },
      musicaSempre: s.musicaSempre, somenteNoMenu: !s.musicaSempre,
      alternarMusicaSempre: (ev)=>{
        if(ev && ev.stopPropagation) ev.stopPropagation();
        const sempre = !this.state.musicaSempre;
        this.setState({musicaSempre:sempre});
        this.say(sempre ? "A música continuará tocando na ficha." : "A música ficará só no menu.");
      },
      continuarDoTitulo: ()=>{ try{ this._iniciar(); }catch(e){} setTimeout(()=>{ try{ this.sairDaFichaAlheia(); this.setState({portal:false}); this.say("Sessão anterior retomada."); }catch(e){} }, 1250); },
      abrirMesaTitulo: ()=>{ setTimeout(()=>{ try{ const b=document.getElementById("tmo-b"); if(b) b.click(); }catch(e){} }, 40); },
      abrirMapaTitulo: ()=>{ try{ this._iniciar(); }catch(e){} setTimeout(()=>{ try{ this.setState({portal:false}); window.__terramarMapa && window.__terramarMapa.abrir(); }catch(e){} }, 1250); },
      iniciarAventura: this._iniciar = ()=>{
        if(this.state.tituloSaindo || !this.state.titulo) return;
        this.setState({tituloSaindo:true});
        // Se a trilha deve seguir na ficha, mantém tocando; senão desce suave.
        const a = this._audio;
        if(a && !(this.state.musicaSempre && this.state.musicaLigada)){
          clearInterval(this._fadeIn);
          this.rampaVolume(0, 1000, ()=>{ this._pausaProposital = true; try{ a.pause(); }catch(e){} });
        }
        clearTimeout(this._tituloT);
        this._tituloT = setTimeout(()=>this.setState({titulo:false, tituloSaindo:false}), 1150);
      },
      voltarAoTitulo: ()=>{
        // A entrada é uma animação CSS própria (mais confiável que alternar
        // opacidade entre quadros) e se desarma sozinha ao terminar.
        clearTimeout(this._tituloT);
        this.setState({titulo:true, tituloSaindo:false, tituloVoltando:true, portal:true});
        this._tituloT = setTimeout(()=>this.setState({tituloVoltando:false}), 1500);
        const a = this._audio;
        if(a && this.state.musicaLigada){
          clearInterval(this._fadeOut);
          this._pausaProposital = false;
          a.loop = true;
          if(a.paused) a.play().catch(()=>{});
          this.rampaVolume(this.volAlvo(), 1000);
        }
      },
      portalOpen: s.portal, portalHidden: !s.portal,
      abrirPortal: ()=>{ this.sairDaFichaAlheia(); this.setState({portal:true}); },
      nacoes: NACOES.map(n=>({...n, bg:this.cssUrl(n.img), sel:()=>this.setState({nacaoAberta:n.id})})),
      nacaoAberta: !!s.nacaoAberta,
      fecharNacao: ()=>this.setState({nacaoAberta:null}),
      nac: (()=>{
        const n = NACOES.find(x=>x.id===s.nacaoAberta);
        if(!n) return {nome:"",lema:"",governo:"",resumo:"",detalhe:"",bg:"none",vantagens:[],relacoes:[]};
        return {...n, bg:this.cssUrl(n.img),
          vantagens:n.vantagens.map(v=>({txt:v})),
          relacoes:n.relacoes.map(p=>({alvo:p[0], st:p[1], cor:REL_COR[p[1]]||"#455f73"}))};
      })(),
      temConfirmOrigem: !!s.confirmOrigem,
      origemPendente: s.confirmOrigem||"",
      origemPendenteBonus: s.confirmOrigem ? (ORIGENS[s.confirmOrigem]||{}).bonus : "",
      origemPendenteDesc: s.confirmOrigem ? (ORIGENS[s.confirmOrigem]||{}).desc : "",
      confirmarOrigem: ()=>this.aplicarOrigem(s.confirmOrigem),
      cancelarOrigem: ()=>{ this.setState({confirmOrigem:null}); requestAnimationFrame(()=>this.syncFields()); },
      origemBonus: (ORIGENS[s.origem]||{}).bonus||"",
      origemDesc: (ORIGENS[s.origem]||{}).desc||"",
      rollPoder: ()=>{
        this.rollNamed("Teste de Poder", 20, P.total);
      },
      poderMod: "+"+P.total.toLocaleString("pt-BR"),
      temConfirmRaca: !!s.confirmRaca,
      racaPendente: s.confirmRaca||"",
      racaPendenteInfo: s.confirmRaca ? (RACAS[s.confirmRaca]||{}).racial : "",
      racaPendentePv: s.confirmRaca ? (ST_BASE+(RACAS[s.confirmRaca]||{}).pv) : "",
      racaPendentePa: s.confirmRaca ? (10+(RACAS[s.confirmRaca]||{}).pa+((RACAS[s.confirmRaca]||{}).paExtra||0)) : "",
      racaPendenteDesv: s.confirmRaca ? (RACAS[s.confirmRaca]||{}).desv : "",
      confirmarRaca: ()=>this.aplicarRaca(s.confirmRaca),
      cancelarRaca: ()=>{ this.setState({confirmRaca:null}); requestAnimationFrame(()=>this.syncFields()); },
      // Com corpo forjado a racial vem do molde de PV — não do texto da raça Ibins.
      racialAtual: (s.raca==="Ibins" && s.formaIbins && RACAS[s.formaIbins.pv])
        ? RACAS[s.formaIbins.pv].racial
        : ((RACAS[s.raca]||{}).racial||""),
      racialTitulo: (s.raca==="Ibins" && s.formaIbins && RACAS[s.formaIbins.pv])
        ? ("Racial de Ibins · molde "+s.formaIbins.pv)
        : ("Racial de "+s.raca),
      isAnotacoes: s.tab==="anotacoes", isAliados: s.tab==="aliados",

      semNotas: s.notas.length===0,
      catNotas: Object.keys(CAT_NOTA),
      filtros: [{nome:"Todas", ativo:!s.filtroNota, cor:"var(--c46)", glifo:"◇",
          fundo: !s.filtroNota ? "linear-gradient(180deg,var(--c91),var(--c92))" : "linear-gradient(180deg,var(--c273),var(--c274))",
          usar:()=>this.setState({filtroNota:null}), n:s.notas.length},
        ...Object.keys(CAT_NOTA).map(k=>({
          nome:k, ativo:s.filtroNota===k, cor:CAT_NOTA[k].cor, glifo:CAT_NOTA[k].glifo,
          fundo: s.filtroNota===k ? "linear-gradient(180deg,var(--c91),var(--c92))" : "linear-gradient(180deg,var(--c273),var(--c274))",
          usar:()=>this.setState({filtroNota: s.filtroNota===k?null:k}),
          n:s.notas.filter(v=>v.cat===k).length
        }))],
      notas: s.notas.map((n,i)=>({n,i})).sort((a,b)=>{
        // Fixadas sempre no topo; dentro disso vale a ordem escolhida.
        if(!!b.n.fixa !== !!a.n.fixa) return (b.n.fixa?1:0)-(a.n.fixa?1:0);
        const o = s.ordemNota||"recentes";
        if(o==="titulo") return String(a.n.titulo||"").localeCompare(String(b.n.titulo||""),"pt");
        if(o==="categoria") return String(a.n.cat||"").localeCompare(String(b.n.cat||""),"pt") || a.i-b.i;
        if(o==="antigas") return a.i-b.i;
        return b.i-a.i;
      }).map(({n,i})=>{
        const c = CAT_NOTA[n.cat] || CAT_NOTA["Sessão"];
        const busca = (s.buscaNota||"").trim().toLowerCase();
        const casa = !busca || ((n.titulo||"")+" "+(n.corpo||"")).toLowerCase().indexOf(busca)>=0;
        return {
        titulo:n.titulo, corpo:n.corpo, cat:n.cat, catCor:c.cor, glifo:c.glifo,
        visivel: (!s.filtroNota || n.cat===s.filtroNota) && casa,
        data: n.quando || "sem data",
        palavras: this.contarPalavras(n.corpo)+(this.contarPalavras(n.corpo)===1?" palavra":" palavras"),
        fixarTit: n.fixa ? "Desafixar" : "Fixar no topo",
        fixarFundo: n.fixa ? "linear-gradient(180deg,var(--c91),var(--c92))" : "linear-gradient(180deg,var(--c273),var(--c274))",
        fixar:()=>this.setState(st=>({notas:st.notas.map((v,x)=> x===i?{...v,fixa:!v.fixa}:v)})),
        temFoto: !!n.img, semFoto: !n.img,
        fotoEl: this.fotoEl(n.img, n.imgZoom, null, n.imgRot, n.imgX, n.imgY),
        dropCat: this.montarDrop("ncat-"+i, n.cat||"Sessão", CAT_NOTA_INFO, CAT_NOTA_COR, v=>this.setState(st=>({notas:st.notas.map((n2,x)=> x===i?{...n2,cat:CAT_NOTA_INFO[v]?v:"Sessão"}:n2)}))),
        fldTitulo:"nota-t-"+i, fldCorpo:"nota-c-"+i, fldCat:"nota-cat-"+i,
        setTitulo:e=>this.setState(st=>({notas:st.notas.map((v,x)=> x===i?{...v,titulo:String(e.target.value).slice(0,80)}:v)})),
        setCorpo:e=>this.setState(st=>({notas:st.notas.map((v,x)=> x===i?{...v,corpo:String(e.target.value).slice(0,4000)}:v)})),
        setCat:e=>{ const v=CAT_NOTA[e.target.value]?e.target.value:"Sessão"; this.setState(st=>({notas:st.notas.map((n2,x)=> x===i?{...n2,cat:v}:n2)})); },
        escolherFoto:()=>this.pedirFoto("nota",i),
        ajustar:()=>this.abrirEditor("nota",i,n.img,n),
        limparFoto:()=>{ this.setState(st=>({notas:st.notas.map((v,x)=> x===i?{...v,img:null}:v)})); this.say("Foto removida."); },
        duplicar:()=>this.setState(st=>{const c2={...st.notas[i],titulo:st.notas[i].titulo+" (cópia)",fixa:false,quando:this.carimbo()};const a=[...st.notas];a.splice(i+1,0,c2);return {notas:a};}),
        remover:()=>{ this.setState(st=>({notas:st.notas.filter((_,x)=>x!==i)})); this.say("Anotação removida."); }
        };
      }),
      addNota:()=>{ this.setState(st=>({notas:[...st.notas,{titulo:"Nova anotação",corpo:"",cat:st.filtroNota||"Sessão",fixa:false,quando:this.carimbo(),img:null,imgZoom:100,imgRot:0,imgX:50,imgY:50}]})); this.say("Anotação criada."); },
      setBusca:e=>this.setState({buscaNota:String(e.target.value).slice(0,80)}),
      ordens: [["recentes","Recentes"],["antigas","Antigas"],["titulo","Título"],["categoria","Categoria"]].map(([k,nome])=>({
        nome, usar:()=>this.setState({ordemNota:k}),
        fundo: (s.ordemNota||"recentes")===k ? "linear-gradient(180deg,var(--c91),var(--c92))" : "linear-gradient(180deg,var(--c273),var(--c274))"
      })),
      resumoNotas: s.notas.length + (s.notas.length===1?" anotação · ":" anotações · ")
        + s.notas.reduce((a,n)=>a+this.contarPalavras(n.corpo),0) + " palavras",
      exportAberto: !!s.exportTxt, exportTxt: s.exportTxt||"",
      abrirExport:()=>this.exportarNotas(),
      pararClique:(ev)=>{ if(ev&&ev.stopPropagation) ev.stopPropagation(); },
      fecharExport:()=>this.setState({exportTxt:null}),
      copiarExport:()=>{
        const txt = this.state.exportTxt||"";
        const ok = ()=>this.say("Diário copiado — cole no Discord.");
        if(navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(txt).then(ok, ()=>this.copiarNaMarra(txt, ok));
        } else this.copiarNaMarra(txt, ok);
      },
      baixarExport:()=>{
        const nome = ((this.state.nome||"").trim() || "heroi").replace(/[^\w\-]+/g,"-").toLowerCase();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([this.state.exportTxt||""], {type:"text/plain;charset=utf-8"}));
        a.download = "diario-"+nome+".txt";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
        this.say("Arquivo do diário baixado.");
      },

      mmNos: s.mmNos.map((n,i)=>({
        texto:n.texto, cor:n.cor, esq:n.x+"%", topo:n.y+"%",
        temFoto: !!n.img, semFoto: !n.img,
        fotoEl: this.fotoEl(n.img, n.imgZoom, null, n.imgRot, n.imgX, n.imgY),
        escolherFoto:ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation(); this.pedirFoto("no",i); },
        ajustar:ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation(); this.abrirEditor("no",i,n.img,n); },
        limparFoto:ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation(); this.setState(st=>({mmNos:st.mmNos.map((v,x)=> x===i?{...v,img:null}:v)})); },
        fld:"mmno-"+i,
        selecionado: s.mmLigar===i,
        anel: s.mmLigar===i ? "0 0 0 2px var(--c3),0 0 18px var(--c137)" : "0 6px 16px -6px rgba(16,40,64,.55)",
        setTexto:e=>{ this.crescerNo(e.target); this.setState(st=>({mmNos:st.mmNos.map((v,x)=> x===i?{...v,texto:String(e.target.value).slice(0,500)}:v)})); },
        crescer:e=>this.crescerNo(e.target),
        largura:(n.larg||186)+"px",
        temTag: !!(n.tag||"").trim(), fldTag:"mmtag-"+i,
        setTag:e=>{ const v=String(e.target.value).slice(0,24); this.setState(st=>({mmNos:st.mmNos.map((k,x)=> x===i?{...k,tag:v}:k)})); },
        redimensionar:(ev)=>{
          if(ev&&ev.stopPropagation) ev.stopPropagation();
          if(ev&&ev.nativeEvent&&ev.nativeEvent.stopImmediatePropagation) ev.nativeEvent.stopImmediatePropagation();
          ev.preventDefault();
          const larg0 = n.larg||186, x0 = ev.clientX, px0 = n.x;
          const esc = this.state.fit || 1;
          // O nó é centrado (translate -50%), então crescer desloca o canto em Δ/2.
          // Compensamos em x para que a borda esquerda fique parada.
          const caixa = ev.currentTarget.parentElement.parentElement;
          const larguraCaixa = Math.max(1, caixa.getBoundingClientRect().width/esc);
          const mover = e=>{
            e.preventDefault();
            const v = Math.max(110, Math.min(520, Math.round(larg0 + (e.clientX-x0)/esc)));
            const compensa = ((v - larg0)/2) / larguraCaixa * 100;
            const nx = Math.max(2, Math.min(94, px0 + compensa));
            this.setState(st=>({mmNos:st.mmNos.map((k,x)=> x===i?{...k,larg:v,x:nx}:k)}));
          };
          const soltar = ()=>{ window.removeEventListener("pointermove",mover); window.removeEventListener("pointerup",soltar); };
          window.addEventListener("pointermove",mover); window.addEventListener("pointerup",soltar);
        },
        pintar:ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation(); this.setState(st=>({mmNos:st.mmNos.map((v,x)=> x===i?{...v,cor:CORES_NO[(CORES_NO.indexOf(v.cor)+1)%CORES_NO.length]}:v)})); },
        ligar:ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation();
          const a = this.state.mmLigar;
          if(a===null || a===undefined){ this.setState({mmLigar:i}); this.say("Agora clique no outro nó (ou no botão de corrente dele)."); return; }
          if(a===i){ this.setState({mmLigar:null}); this.say("Ligação cancelada."); return; }
          this.setState(st=>{
            const existe = st.mmLinks.some(l=>(l.a===a&&l.b===i)||(l.a===i&&l.b===a));
            return {mmLigar:null, mmLinks: existe ? st.mmLinks.filter(l=>!((l.a===a&&l.b===i)||(l.a===i&&l.b===a))) : [...st.mmLinks,{a,b:i}]};
          });
          this.say("Ligação atualizada.");
        },
        remover:ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation();
          this.setState(st=>({mmLigar:null, mmNos:st.mmNos.filter((_,x)=>x!==i),
            mmLinks:st.mmLinks.filter(l=>l.a!==i&&l.b!==i).map(l=>({a:l.a>i?l.a-1:l.a, b:l.b>i?l.b-1:l.b}))}));
        },
        arrastar:(ev)=>{
          // Não arrasta o nó quando o toque começa num campo, botão ou na alça de
          // redimensionar — era isso que movia o nó ao esticar a caixa de texto.
          const t = ev.target;
          if(t && (/INPUT|BUTTON|TEXTAREA|SELECT|OPTION/.test(t.tagName) || t.getAttribute("role")==="separator")) return;
          // Em modo de ligação, clicar no corpo do nó fecha a ligação.
          if(this.state.mmLigar!==null && this.state.mmLigar!==undefined){
            const a = this.state.mmLigar;
            if(a!==i){
              this.setState(st=>{
                const existe = st.mmLinks.some(l=>(l.a===a&&l.b===i)||(l.a===i&&l.b===a));
                return {mmLigar:null, mmLinks: existe ? st.mmLinks.filter(l=>!((l.a===a&&l.b===i)||(l.a===i&&l.b===a))) : [...st.mmLinks,{a,b:i}]};
              });
              this.say("Ligação atualizada.");
            } else this.setState({mmLigar:null});
            return;
          }
          const caixa = ev.currentTarget.parentElement;
          const mover = e=>{
            e.preventDefault();
            const r = caixa.getBoundingClientRect();
            const px = Math.max(2, Math.min(94, Math.round((e.clientX-r.left)/Math.max(1,r.width)*100)));
            const py = Math.max(3, Math.min(92, Math.round((e.clientY-r.top)/Math.max(1,r.height)*100)));
            this.setState(st=>({mmNos:st.mmNos.map((v,x)=> x===i?{...v,x:px,y:py}:v)}));
          };
          const soltar = ()=>{ window.removeEventListener("pointermove",mover); window.removeEventListener("pointerup",soltar); };
          window.addEventListener("pointermove",mover); window.addEventListener("pointerup",soltar);
        }
      })),
      mmLinhas: s.mmLinks.map(l=>{
        const a=s.mmNos[l.a], b=s.mmNos[l.b];
        if(!a||!b) return {x1:"0%",y1:"0%",x2:"0%",y2:"0%"};
        return {x1:a.x+"%", y1:a.y+"%", x2:b.x+"%", y2:b.y+"%"};
      }),
      semNos: s.mmNos.length===0,
      quadros: s.quadros.map((qd,qi)=>({
        nome:qd.nome, cor:qd.cor, ativo:qd.id===s.quadroAtivo,
        fld:"quadro-"+qi,
        fundo: qd.id===s.quadroAtivo ? "linear-gradient(180deg,var(--c91),var(--c92))" : "linear-gradient(180deg,var(--c273),var(--c274))",
        n: qd.id===s.quadroAtivo ? s.mmNos.length : ((qd.nos||[]).length),
        abrir: (ev)=>{
          if(ev&&ev.stopPropagation) ev.stopPropagation();
          if(qd.id===s.quadroAtivo) return;
          this.setState(st=>{
            const qs = st.quadros.map(v=> v.id===st.quadroAtivo ? {...v, nos:st.mmNos, links:st.mmLinks, desenho:st.mmDesenho} : v);
            const alvo = qs.find(v=>v.id===qd.id) || {};
            return {quadros:qs, quadroAtivo:qd.id, mmNos:alvo.nos||[], mmLinks:alvo.links||[], mmDesenho:alvo.desenho||null, mmLigar:null};
          });
          this.say("Quadro: "+qd.nome);
        },
        renomear: e=>{ const v=String(e.target.value).slice(0,40); this.setState(st=>({quadros:st.quadros.map((k,x)=> x===qi?{...k,nome:v}:k)})); },
        pintar: ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation();
          this.setState(st=>({quadros:st.quadros.map((k,x)=> x===qi?{...k,cor:CORES_NO[(CORES_NO.indexOf(k.cor)+1)%CORES_NO.length]}:k)})); },
        remover: ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation();
          if(this.state.quadros.length<=1){ this.say("É preciso ao menos um quadro."); return; }
          this.setState(st=>{
            const qs = st.quadros.filter((_,x)=>x!==qi);
            const eraAtivo = qd.id===st.quadroAtivo;
            const alvo = eraAtivo ? qs[0] : qs.find(v=>v.id===st.quadroAtivo);
            return {quadros:qs, quadroAtivo:alvo.id,
              mmNos: eraAtivo ? (alvo.nos||[]) : st.mmNos,
              mmLinks: eraAtivo ? (alvo.links||[]) : st.mmLinks,
              mmDesenho: eraAtivo ? (alvo.desenho||null) : st.mmDesenho, mmLigar:null};
          });
          this.say("Quadro removido.");
        }
      })),
      addQuadro: ()=>{
        this.setState(st=>{
          const id = Math.max(0,...st.quadros.map(q=>q.id))+1;
          const qs = st.quadros.map(v=> v.id===st.quadroAtivo ? {...v, nos:st.mmNos, links:st.mmLinks, desenho:st.mmDesenho} : v);
          return {quadros:[...qs,{id, nome:"Quadro "+id, cor:CORES_NO[qs.length%CORES_NO.length], nos:[], links:[], desenho:null}],
            quadroAtivo:id, mmNos:[], mmLinks:[], mmDesenho:null, mmLigar:null};
        });
        this.say("Novo quadro criado.");
      },
      addNo:()=>{ this.setState(st=>({mmNos:[...st.mmNos,{texto:"Ideia "+(st.mmNos.length+1), tag:"", larg:186, alt:0, x:20+((st.mmNos.length*13)%60), y:20+((st.mmNos.length*17)%58), cor:CORES_NO[st.mmNos.length%CORES_NO.length], img:null, imgZoom:100, imgRot:0, imgX:50, imgY:50}]})); },

      canvasRef:(el)=>{ if(el && this._cv!==el){ this._cv=el;
        requestAnimationFrame(()=>{ this.ajustarCanvas(); this.restaurarDesenho(); }); } },
      mmDown:(ev)=>{ const ctx=this.ctxDesenho(); if(!ctx) return; ev.preventDefault();
        this._traco=true; const p=this.posCanvas(ev,true); ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p.x+0.01,p.y); ctx.stroke(); },
      mmMove:(ev)=>{ if(!this._traco) return; const ctx=this.ctxDesenho(); if(!ctx) return;
        const p=this.posCanvas(ev); ctx.lineTo(p.x,p.y); ctx.stroke(); },
      mmUp:()=>{ if(!this._traco) return; this._traco=false;
        // O canvas já contém o desenho anterior repintado por restaurarDesenho,
        // então basta gravar o estado atual dele.
        try{
          const c = (this._cv && this._cv.isConnected) ? this._cv : document.querySelector('[aria-label="Área de desenho livre"]');
          if(c) this.setState({mmDesenho: c.toDataURL("image/png")});
        }catch(e){} },
      mmCorAtual: s.mmCor,
      mmPaleta: ["#28455c","#a3283c","#1c7530","#1f6a92","#8a6a1f","#68479b"].map(c=>({
        cor:c, ativo: c===s.mmCor && !s.mmBorracha,
        anel: (c===s.mmCor && !s.mmBorracha) ? "0 0 0 2px var(--c3)" : "0 0 0 1px var(--c127)",
        usar:()=>this.setState({mmCor:c, mmBorracha:false})
      })),
      mmEspessuras: [2,4,8].map(g=>({
        n:g, alt:g+"px", ativo: g===s.mmGrossura,
        fundo: g===s.mmGrossura ? "linear-gradient(180deg,var(--c91),var(--c92))" : "linear-gradient(180deg,var(--c273),var(--c274))",
        usar:()=>this.setState({mmGrossura:g})
      })),
      mmBorracha: s.mmBorracha,
      fundoBorracha: s.mmBorracha ? "linear-gradient(180deg,var(--c91),var(--c92))" : "linear-gradient(180deg,var(--c273),var(--c274))",
      alternarBorracha:()=>this.setState(st=>({mmBorracha:!st.mmBorracha})),
      limparDesenho:()=>{
        const c=(this._cv && this._cv.isConnected) ? this._cv : document.querySelector('[aria-label="Área de desenho livre"]');
        if(c){ const ctx=c.getContext("2d"); ctx.save(); ctx.setTransform(1,0,0,1,0,0);
          ctx.globalCompositeOperation="source-over"; ctx.clearRect(0,0,c.width,c.height); ctx.restore(); }
        this.setState({mmDesenho:null}); this.say("Desenho apagado.");
      },
      limparMapa2:()=>{ this.setState({mmNos:[], mmLinks:[], mmLigar:null}); this.say("Mapa mental limpo."); },

      semAliados: s.aliados.length===0,
      categorias: Object.keys(CATEGORIAS),
      aliados: s.aliados.map((a,i)=>{
        const cat = CATEGORIAS[a.categoria] || CATEGORIAS["Comum"];
        return {
          nome:a.nome, desc:a.desc, categoria:a.categoria,
          passivaNome:a.passivaNome, passivaDesc:a.passivaDesc,
          habNome:a.habNome, habDesc:a.habDesc,
          catCor:cat.cor, catFundo:cat.fundo, catAura:cat.aura,
          temFoto: !!a.img, semFoto: !a.img,
          fotoEl: this.fotoEl(a.img, a.imgZoom, null, a.imgRot, a.imgX, a.imgY),
          inicial:(a.nome||"?").charAt(0).toUpperCase(),
          drop: this.montarDrop("catal-"+i, a.categoria, CAT_ALIADO, CAT_ALIADO_COR, v=>this.editAliado(i,"categoria", CATEGORIAS[v]?v:"Comum")),
          fldNome:"al-nome-"+i, fldDesc:"al-desc-"+i, fldCat:"al-cat-"+i,
          fldPn:"al-pn-"+i, fldPd:"al-pd-"+i, fldHn:"al-hn-"+i, fldHd:"al-hd-"+i,
          setNome:e=>this.editAliado(i,"nome",String(e.target.value).slice(0,60)),
          setDesc:e=>this.editAliado(i,"desc",String(e.target.value).slice(0,600)),
          setCat:e=>this.editAliado(i,"categoria", CATEGORIAS[e.target.value]?e.target.value:"Comum"),
          setPn:e=>this.editAliado(i,"passivaNome",String(e.target.value).slice(0,60)),
          setPd:e=>this.editAliado(i,"passivaDesc",String(e.target.value).slice(0,400)),
          setHn:e=>this.editAliado(i,"habNome",String(e.target.value).slice(0,60)),
          setHd:e=>this.editAliado(i,"habDesc",String(e.target.value).slice(0,400)),
          escolherFoto:()=>this.pedirFoto("aliado",i),
          ajustar:()=>this.abrirEditor("aliado",i,a.img,a),
          limparFoto:()=>{ this.editAliado(i,"img",null); this.say("Foto removida."); },
          duplicar:()=>this.setState(st=>{const c={...st.aliados[i],nome:st.aliados[i].nome+" (cópia)"};const arr=[...st.aliados];arr.splice(i+1,0,c);return {aliados:arr};}),
          remover:()=>{ this.setState(st=>({aliados:st.aliados.filter((_,x)=>x!==i)})); this.say("Aliado dispensado."); }
        };
      }),
      addAliado:()=>{ this.setState(st=>({aliados:[...st.aliados,{nome:"Novo aliado",desc:"",categoria:"Comum",
        passivaNome:"Passiva",passivaDesc:"",habNome:"Habilidade",habDesc:"",img:null,imgZoom:100,imgRot:0,imgX:50,imgY:50}]})); this.say("Aliado adicionado."); },
      campos: (()=>{
        const abrir = id => () => this.setState(st=>({aberto: st.aberto===id ? null : id}));
        const linhaDe = c => Object.keys(CLASSE_LINHAS).find(k=>CLASSE_LINHAS[k].includes(c));
        const defs = [
          {id:"raca", label:"Raça", glifo:"✦",
           ajuda:"Define PV, PA, dado de desvio e a passiva racial. Trocar renova status e atributos pelos valores da nova raça.",
           valor:s.raca,
           lista:Object.keys(RACAS).map(n=>{ const r=RACAS[n];
             return {nome:n, tag:"PV "+(ST_BASE+r.pv)+" · PA "+(10+r.pa+(r.paExtra||0))+" · "+r.desv, desc:r.racial}; }),
           aplicar:n=>{
             // Ibins abre a Forja direto: escolher a forma não destrói a ficha,
             // então não faz sentido pedir confirmação antes de o corpo existir.
             if(n==="Ibins"){ this.aplicarRaca(n); return; }
             if(this.fichaEditada()) this.setState({confirmRaca:n}); else this.aplicarRaca(n);
           }},
          {id:"classe", label:"Classe", glifo:"⚔",
           ajuda:"Define sua linha de evolução (Rank 1 → 4) e as habilidades que o mestre libera por rank.",
           valor:s.classe,
           lista:(()=>{
             const info = (window.__terramarClassesMesa||{}).porClasse||{};
             const todas = [...Object.keys(CLASSE_LINHAS).flatMap(k=>CLASSE_LINHAS[k]), ...CLASSES_UNICAS];
             return todas.filter(n=>info[n]).concat(todas.filter(n=>!info[n])).map(n=>{
               const k = linhaDe(n), m = info[n];
               if(m){
                 const evo = CLASSE_LINHAS[k].length>1 ? ("Evolução: "+CLASSE_LINHAS[k].join(" → ")) : "Classe única da mesa";
                 return {nome:n, tag: CLASSE_LINHAS[k].length>1 ? ("Mesa · Rank "+m.rank) : "Mesa · Única",
                   desc: "Linha "+m.linha+(m.desc?" — "+m.desc:"")+" · "+evo};
               }
               return {nome:n, tag: k ? ("Linha "+k+" · Rank "+(CLASSE_LINHAS[k].indexOf(n)+1)) : "Classe única",
                 desc: k ? ("Evolução: "+CLASSE_LINHAS[k].join(" → ")) : "Não pertence a nenhuma linha — avança por conta própria."}; });
           })(),
           aplicar:n=>{ this.setState({classe:n}); this.say("Classe: "+n); }},
          {id:"origem", label:"Origem", glifo:"❖",
           ajuda:"Concede um bônus fixo de atributo ou status, mais uma perícia narrativa. Trocar recalcula atributos e status.",
           valor:s.origem,
           lista:Object.keys(ORIGENS).map(n=>({nome:n, tag:ORIGENS[n].bonus, desc:ORIGENS[n].desc})),
           aplicar:n=>{ if(this.fichaEditada()) this.setState({confirmOrigem:n}); else this.aplicarOrigem(n); }},
          {id:"divindade", label:"Divindade", glifo:"☩",
           ajuda:"A quem seu herói jura fé — abre bênçãos, orações e ganchos de história com o mestre.",
           valor:s.divindade,
           lista:(()=>{ const ks=Object.keys(DIVINDADES), mesa=window.__terramarDeusesMesa||[]; return ks.filter(n=>mesa.includes(n)).concat(ks.filter(n=>!mesa.includes(n))).map(n=>({nome:n, tag:mesa.includes(n)?"Mesa":"Fé", desc:DIVINDADES[n]})); })(),
           aplicar:n=>{ this.setState({divindade:n}); this.say("Divindade: "+n); }},
          {id:"engrama", label:"Engrama", glifo:"✧",
           ajuda:"Seu destino gravado: concede um benefício único, quase sempre uma vez por sessão.",
           valor:s.engrama,
           lista:Object.keys(ENGRAMAS).map(n=>({nome:n, tag:"Destino", desc:ENGRAMAS[n]}))
           , aplicar:n=>{ this.setState({engrama:n}); this.say("Engrama: "+n); }}
        ];
        return defs.map(c=>{
          let atual = c.lista.find(o=>o.nome===c.valor) || {tag:"",desc:""};
          // Ibins forjado: o gatilho mostra os moldes reais, não o catálogo.
          if(c.id==="raca" && c.valor==="Ibins" && s.formaIbins){
            const F = s.formaIbins, mv = RACAS[F.pv], ma = RACAS[F.pa], md = RACAS[F.desv];
            if(mv && ma && md) atual = {
              tag: "PV "+(ST_BASE+mv.pv)+" · PA "+(10+ma.pa+(ma.paExtra||0))+" · "+md.desv,
              desc: "Moldes: PV "+F.pv+" · PA "+F.pa+" · desvio "+F.desv+". "+(mv.racial||"")
            };
          }
          return {
            id:c.id, label:c.label, glifo:c.glifo, ajuda:c.ajuda, valor:c.valor,
            tagAtual:atual.tag, descAtual:atual.desc,
            aberto: s.aberto===c.id, fechado: s.aberto!==c.id,
            girar: s.aberto===c.id ? "rotate(180deg)" : "rotate(0deg)",
            borda: s.aberto===c.id ? "var(--c3)" : "rgba(126,182,214,.75)",
            brilho: s.aberto===c.id ? "0 0 18px rgba(216,180,106,.55)" : "inset 0 1px 0 #fff",
            alternar: abrir(c.id),
            opcoes: c.lista.map(o=>({
              nome:o.nome, tag:o.tag, desc:o.desc,
              ativo: o.nome===c.valor,
              fundo: o.nome===c.valor ? "linear-gradient(100deg,var(--c91),var(--c92))" : "transparent",
              cor: o.nome===c.valor ? "var(--c67)" : "var(--c16)",
              marca: o.nome===c.valor ? 1 : 0,
              escolher: ()=>{ this.setState({aberto:null}); c.aplicar(o.nome); }
            }))
          };
        });
      })(),
      uiZoom: (s.uiZoom||100)/100,
      uiZoomTxt: (s.uiZoom||100)+"%",
      fonteMenor: ()=>this.setState(st=>({uiZoom:Math.max(85,(st.uiZoom||100)-10)})),
      fonteMaior: ()=>this.setState(st=>({uiZoom:Math.min(145,(st.uiZoom||100)+10)})),
      fonteReset: ()=>this.setState({uiZoom:100}),
      setUiZoom: e=>this.setState({uiZoom:Math.max(85,Math.min(145,parseInt(e.target.value)||100))}),
      bonusEstado: s.bonusTipo ? "Ativo" : "Desativado",
      bonusCor: s.bonusTipo ? "#256b33" : "#8a2334",
      bonusFundo: s.bonusTipo ? "rgba(47,158,68,.14)" : "rgba(192,69,90,.14)",
      bonusBorda: s.bonusTipo ? "rgba(47,158,68,.55)" : "rgba(192,69,90,.55)",
      temEditor: !!s.editor,
      edUrl: s.editor?s.editor.url:null,
      edEl: s.editor ? this.fotoEl(s.editor.url, s.editor.zoom, null, s.editor.rot, s.editor.x, s.editor.y) : null,
      edZoom: s.editor?s.editor.zoom:100,
      edRot: s.editor?s.editor.rot:0,
      edLargo: s.editor && s.editor.tipo==="mapa",
      edQuadro: (s.editor && s.editor.tipo==="mapa") ? "460px" : "260px",
      edAlvo: s.editor ? ({equip:"Equipamento",item:"Item",hab:"Habilidade",aliado:"Aliado",token:"Token do mapa",nota:"Anotação",no:"Nó do mapa mental",mapa:"Mapa da batalha"})[s.editor.tipo] : "",
      edSetZoom: e=>{ const v=Math.max(40,Math.min(400,parseInt(e.target.value)||100)); this.setState(st=>({editor:{...st.editor,zoom:v}})); },
      edSetRot: e=>{ const v=Math.max(-180,Math.min(180,parseInt(e.target.value)||0)); this.setState(st=>({editor:{...st.editor,rot:v}})); },
      edGirar: ()=>this.setState(st=>({editor:{...st.editor,rot:(((st.editor.rot||0)+90+180)%360)-180}})),
      edCentralizar: ()=>this.setState(st=>({editor:{...st.editor,x:50,y:50,zoom:100,rot:0}})),
      edCancelar: ()=>this.setState({editor:null}),
      edAplicar: ()=>this.aplicarEditor(),
      edPos: s.editor ? ((s.editor.x||50)-50)+"% / "+((s.editor.y||50)-50)+"%" : "",
      // Arraste relativo: a imagem acompanha o cursor nos dois eixos, em vez de
      // saltar para o ponto clicado como antes.
      edArrastar: (ev)=>{
        if(ev.button!==undefined && ev.button!==0) return;
        const box = ev.currentTarget;
        const r = box.getBoundingClientRect();
        const ini = this.state.editor || {};
        const x0 = ev.clientX, y0 = ev.clientY, ax = ini.x||50, ay = ini.y||50;
        const mover = (cx,cy)=>{
          const dx = (cx-x0)/Math.max(1,r.width)*100, dy = (cy-y0)/Math.max(1,r.height)*100;
          this.setState(st=> st.editor ? ({editor:{...st.editor,
            x: Math.max(0, Math.min(100, Math.round(ax+dx))),
            y: Math.max(0, Math.min(100, Math.round(ay+dy)))}}) : null);
        };
        const mv = e=>{ e.preventDefault(); mover(e.clientX,e.clientY); };
        const up = ()=>{ window.removeEventListener("pointermove",mv); window.removeEventListener("pointerup",up); };
        window.addEventListener("pointermove",mv); window.addEventListener("pointerup",up);
      },
      edRoda: (ev)=>{
        ev.preventDefault();
        const passo = ev.deltaY<0 ? 8 : -8;
        this.setState(st=> st.editor ? ({editor:{...st.editor, zoom: Math.max(40, Math.min(400, (st.editor.zoom||100)+passo))}}) : null);
      },
      edTeclas: (ev)=>{
        const mapa = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]};
        const d = mapa[ev.key]; if(!d) return;
        ev.preventDefault();
        const p = ev.shiftKey ? 5 : 1;
        this.setState(st=> st.editor ? ({editor:{...st.editor,
          x: Math.max(0, Math.min(100, (st.editor.x||50)+d[0]*p)),
          y: Math.max(0, Math.min(100, (st.editor.y||50)+d[1]*p))}}) : null);
      },
      estanteVazia: s.heroes.length===0,
      temAuto: !!this._salvoInicial,
      continuarSessao: ()=>{ this.sairDaFichaAlheia(); this.setState({portal:false}); this.say("Sessão anterior retomada."); },
      semHabs: s.habs.filter(h=> ((s.habAba==="passivas") ? h.passiva : !h.passiva) && (!s.favHabs || h.fav)).length===0,
      vazioHabTxt: (s.favHabs && s.habs.some(h=> (s.habAba==="passivas") ? h.passiva : !h.passiva))
        ? ("Nenhuma favorita entre as "+(s.habAba==="passivas"?"passivas":"habilidades")+" — marque com ★ ou volte para “Todas”.")
        : (s.habAba==="passivas" ? "Nenhuma passiva registrada — use “Nova passiva” para começar." : "Nenhuma habilidade registrada — use “Nova habilidade” para começar."),
      semItens: s.itens.length===0,
      semTokens: s.tokens.length===0,
      semLog: s.log.length===0,
      temLog: s.log.length>0,
      editHeroes: !!s.editHeroes, verHeroes: !s.editHeroes,
      editLabel: s.editHeroes ? "Concluir" : "Editar heróis",
      toggleEditHeroes: ()=>this.setState({editHeroes:!s.editHeroes}),
      contHerois: s.heroes.length+" / "+this.LIMITE_HEROIS+" heróis",
      addHero: ()=>{
        this.sairDaFichaAlheia();
        if(this.state.heroes.length >= this.LIMITE_HEROIS){ this.say("A estante já tem "+this.LIMITE_HEROIS+" heróis — apague um para criar outro.", true); return; }
        this.setState(st=>{
          if(st.heroes.length >= this.LIMITE_HEROIS) return null;
          const retratos = st.portraits || {}; let nome = "Novo herói"; { let n=2; const usados = new Set(st.heroes.map(h=>h.nome)); usados.add(st.nome); while(usados.has(nome) || retratos[nome]) nome = "Novo herói "+(n++); }
          return {editHeroes:true, heroes:[...st.heroes,{id:this.novoIdHeroi(), nome, raca:"Humano",classe:"Guerreiro",nivel:1,poder:0,glyph:"N",cor:"var(--c3)",nacao:"ferro-porto"}]};
        });
        this.say("Herói adicionado à estante.");
      },
      nacaoOpts: NACOES.map(n=>n.nome),
      heroCards: s.heroes.map((h,i)=>({
        ...h, poderTxt: h.poder.toLocaleString("pt-BR"),
        nacaoNome: (NACOES.find(n=>n.id===h.nacao)||{}).nome||"",
        nacaoBg: this.cssUrl((NACOES.find(n=>n.id===h.nacao)||{}).img||""),
        ativo: h.nome===s.nome,
        bd: h.nome===s.nome?"var(--c3)":"rgba(126,182,214,.55)",
        gl: h.nome===s.nome?"0 0 34px -6px rgba(216,180,106,.9)":"0 14px 34px -18px rgba(16,40,64,.6)",
        temArte: !!s.portraits[h.nome], semArte: !s.portraits[h.nome],
        // herói com ficha: o nível sai do poder dela (não se edita aqui); herói só de estante: livre
        nivelLivre: !(h.ficha || (s.heroiAtual && h.id===s.heroiAtual)), nivelFixo: !!(h.ficha || (s.heroiAtual && h.id===s.heroiAtual)),
        fldNome:"hero-nome-"+i, fldRaca:"hero-raca-"+i, fldClasse:"hero-classe-"+i, fldNivel:"hero-nivel-"+i, fldNacao:"hero-nacao-"+i,
        setNome:e=>this.editHero(i,"nome",String(e.target.value).slice(0,40)),
        setRaca:e=>this.editHero(i,"raca", RACAS[e.target.value]?e.target.value:h.raca),
        setClasse:e=>this.editHero(i,"classe", e.target.value),
        setNivel:e=>this.editHero(i,"nivel", Math.max(1,Math.min(99,parseInt(e.target.value)||1))),
        setNacao:e=>{ const n=NACOES.find(x=>x.nome===e.target.value); if(n) this.editHero(i,"nacao",n.id); },
        nacaoSel:(NACOES.find(n=>n.id===h.nacao)||{}).nome||"",
        // Remover é a única ação da estante que não tem volta pelo próprio
        // portal: pede confirmação e se desarma sozinha em cinco segundos.
        confirmando: s.confirmHero===i,
        remRotulo: s.confirmHero===i ? "Confirmar?" : "×",
        remTit: s.confirmHero===i ? "Clique de novo para remover "+(h.nome||"este herói") : "Remover herói",
        remLarg: s.confirmHero===i ? "86px" : "26px",
        remFonte: s.confirmHero===i ? "10px" : "15px",
        remBg: s.confirmHero===i ? "linear-gradient(180deg,#c22740,#8d1329)" : "linear-gradient(180deg,var(--c177),var(--c178))",
        remInk: s.confirmHero===i ? "#fff1f2" : "var(--c170)",
        remover:()=>{
          if(s.confirmHero!==i){
            clearTimeout(this._confHero);
            this.setState({confirmHero:i});
            this._confHero = setTimeout(()=>this.setState({confirmHero:null}), 5000);
            return;
          }
          clearTimeout(this._confHero);
          this.fixarHistorico();
          this.setState(st=>{
            const alvo = st.heroes[i]; if(!alvo) return {confirmHero:null};
            if(alvo.id && alvo.ficha){ (this._lixeira = this._lixeira || {})[alvo.id] = alvo.ficha; }
            const patch = { heroes:st.heroes.filter((_,x)=>x!==i), confirmHero:null };
            const outro = st.heroes.some((x,k)=>k!==i && x.nome===alvo.nome);
            if(st.portraits && st.portraits[alvo.nome] && !outro){ const p = {...st.portraits}; delete p[alvo.nome]; patch.portraits = p; }
            // apagou o herói que estava aberto: a ficha aberta some junto (senão ele voltaria ao reabrir o app)
            if((alvo.id && alvo.id===st.heroiAtual) || (!st.heroiAtual && alvo.nome===st.nome)){
              Object.assign(patch, this.fichaZerada("", "Humano", "Guerreiro"), { portal:true, heroiAtual:null, portrait:null });
            }
            return patch;
          }, ()=>this.fixarHistorico());
          this.say((h.nome||"Herói")+" saiu da estante — Ctrl+Z desfaz.");
        },
        arteEl: this.fotoEl(s.portraits[h.nome],100,"center 22%"),
        entrar: (ev)=>{
          if(this.state.editHeroes){ if(ev&&ev.stopPropagation) ev.stopPropagation(); return; }
          if((h.id && h.id===this.state.heroiAtual && !window.__terramarAlheio) || (!this.state.heroiAtual && h.nome===this.state.nome && !window.__terramarAlheio)){ this.setState({portal:false, tab:"identidade"}); return; }
          this.abrirHeroi(h);
        }
      })),
      novaFicha: ()=>this.criarFichaNova(),
      _novaFichaAntiga: ()=>{
        this.sairDaFichaAlheia(true);
        let nome = "Novo aventureiro"; { let n=2; const usados=new Set(this.state.heroes.map(h=>h.nome)); usados.add(this.state.nome); while(usados.has(nome) || (this.state.portraits && this.state.portraits[nome])) nome = "Novo aventureiro "+(n++); }
        // Com a hidratação no mount, a ficha em memória é a sessão salva —
        // então "Nova ficha" precisa zerar explicitamente o personagem.
        this.setState(st=>({
          portal:false, tab:"identidade", nome,
          raca:"Humano", classe:"Guerreiro", origem:"Fazendeiro", divindade:"O Criador", engrama:"Mestre",
          attrs:{"Força":0,"Destreza":0,"Inteligência":0,"Percepção":0,"Carisma":0},
          bolsa:{pristina:0, septins:0, pratania:0},
          st:statusIniciais("Humano","Fazendeiro"), stMeta:metasDe(statusIniciais("Humano","Fazendeiro")),
          stMax:niveisDe(statusIniciais("Humano","Fazendeiro")),
          treino:{vida:0,fadiga:0,sede:0,fome:0,sanidade:0,calor:0,frio:0,doencas:0},
          pv:30, pvMax:30, pa:20, paMax:20, parryMax:1, parryUsed:0, xpPend:0,
          dano:{cortante:{base:0,dado:"1d6"},perfurante:{base:0,dado:"1d6"},impacto:{base:0,dado:"1d6"},magico:{base:0,dado:"1d6"}},
          equip: EQUIP_DEF.map(e=>({...e, nome:"", desc:"", raridade:"—", dano:0, pa:0, slots:0, danoTipo:"—", armaduraTipo:"—", stAlvo:"—", stBonus:0, atAlvo:"—", atBonus:0, img:null, imgZoom:100})),
          habs:[], itens:[], historia:"", desvioManual:"", portrait:null, log:[],
          mapaImg:null, mapaZoom:100, mapaGrade:55, mapaRot:0, mapaX:50, mapaY:50, mapaPriv:[], fog:[], fogOn:false, tReg:{mover:false,soNaVez:false}, bonusTreino:0, bonusTipo:true, racaSorteada:null, desvioSorteado:"", forja:null, formaIbins:null,
          notas:[], quadros:[{id:1,nome:"Quadro principal",cor:"#2f83bd"}], quadroAtivo:1,
          mmNos:[], mmLinks:[], mmDesenho:null, aliados:[], tokens:[], selToken:null,
          heroes: st.heroes.some(h=>h.nome===nome) ? st.heroes
            : [...st.heroes,{nome, raca:st.raca, classe:st.classe, nivel:1, poder:0, glyph:"N", cor:"var(--c3)", nacao:"ferro-porto"}]
        }));
        this.say("Ficha em branco — comece pela Identidade.");
      },

      mapCells: Array.from({length:96},(_,i)=>{
        const x = i%12, y = Math.floor(i/12);
        const tk = s.tokens.find(t=>t.x===x && t.y===y);
        const claro = (x+y)%2===0;
        const arteUrl = tk ? this.arteToken(tk) : null;
        return {
          key:i, tem:!!tk, vazio:!tk,
          comArte: !!arteUrl, semArte: !arteUrl,
          arteEl: this.fotoEl(arteUrl,100,"center 20%"),
          nome: tk?tk.nome:"", ini: tk?tk.nome.charAt(0):"",
          cor: tk?tk.cor:"transparent",
          sel: tk && tk.id===s.selToken,
          ring: (tk && tk.id===s.selToken)?"0 0 16px rgba(216,180,106,.95)":"none",
          aria: tk ? ("Selecionar "+tk.nome) : ("Mover para a coluna "+(x+1)+", linha "+(y+1)),
          aro: (tk && tk.id===s.selToken)
            ? "0 0 18px rgba(216,180,106,.95),0 3px 8px rgba(16,40,64,.55)"
            : "0 2px 7px rgba(16,40,64,.45)",
          bg: (s.tema==="blood"||s.tema==="oblivion")
            ? (s.mapaImg ? (claro?("rgba(255,255,255,"+(((s.mapaGrade||55)/100)*0.14).toFixed(2)+")"):("rgba(0,0,0,"+(((s.mapaGrade||55)/100)*0.22).toFixed(2)+")"))
                         : (claro?"rgba(255,255,255,.06)":"rgba(0,0,0,.26)"))
            : s.mapaImg
            ? (claro?("rgba(255,255,255,"+(((s.mapaGrade||55)/100)*0.30).toFixed(2)+")"):("rgba(214,232,244,"+(((s.mapaGrade||55)/100)*0.26).toFixed(2)+")"))
            : (claro?"rgba(255,255,255,.34)":"rgba(214,232,244,.3)"),
          borda: (s.tema==="blood" ? "rgba(229,185,93," : s.tema==="oblivion" ? "rgba(240,185,120," : "rgba(126,182,214,")+((s.mapaImg?((s.mapaGrade||55)/100):1)*((s.tema==="blood"||s.tema==="oblivion")?0.22:0.4)+0.05).toFixed(2)+")",
          click: ()=>{
            if(tk){ this.setState({selToken:tk.id}); this.say(tk.nome+" selecionado"); return; }
            this.setState(st=>({tokens: st.tokens.map(t=> t.id===st.selToken?{...t,x,y}:t)}));
          }
        };
      }),
      mapTokens: s.tokens.map((t,i)=>({
        ...t, sel:t.id===s.selToken, ini:t.nome.charAt(0),
        temArte: !!this.arteToken(t), semArte: !this.arteToken(t),
        temFotoPropria: !!t.img, semFotoPropria: !t.img,
        arteEl: this.fotoEl(this.arteToken(t), t.img?(t.imgZoom||100):100, "center 20%", t.img?(t.imgRot||0):0, t.img?(t.imgX||50):50, t.img?(t.imgY||50):50),
        escolherFoto:ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation(); this.pedirFoto("token",i); },
        ajustarFoto:ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation(); this.abrirEditor("token",i,t.img,t); },
        limparFoto:ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation(); this.setState(st=>({tokens:st.tokens.map((k,x)=> x===i?{...k,img:null}:k)})); this.say("Foto do token removida."); },
        lado: t.aliado?"Aliado":"Inimigo",
        bd: t.id===s.selToken?"var(--c3)":"rgba(126,182,214,.5)",
        sel_bg: t.id===s.selToken?"linear-gradient(100deg,var(--c91),var(--c92))":"linear-gradient(100deg,var(--c273),var(--c274))",
        pos:"("+(t.x+1)+", "+(t.y+1)+")",
        click: ()=>this.setState({selToken:t.id}),
        fldNome:"tk-nome-"+i, fldLado:"tk-lado-"+i,
        setNome:e=>{ const v=String(e.target.value).slice(0,18); this.setState(st=>({tokens:st.tokens.map((k,x)=> x===i?{...k,nome:v}:k)})); },
        setLado:e=>{ const v=e.target.value==="Aliado"; this.setState(st=>({tokens:st.tokens.map((k,x)=> x===i?{...k,aliado:v,cor:v?"#2f83bd":"#c0455a"}:k)})); },
        remover:()=>{ this.setState(st=>{ const tk=st.tokens.filter((_,x)=>x!==i); return {tokens:tk, selToken: tk.length?tk[0].id:null}; }); this.say("Token removido do mapa."); }
      })),
      ladoOpts:["Aliado","Inimigo"],
      addToken:()=>{
        this.setState(st=>{
          const id = Math.max(0,...st.tokens.map(t=>t.id))+1;
          const livre = {x:6,y:4};
          for(let y=0;y<8&&st.tokens.some(t=>t.x===livre.x&&t.y===livre.y);y++){ for(let x=0;x<12;x++){ if(!st.tokens.some(t=>t.x===x&&t.y===y)){ livre.x=x; livre.y=y; break; } } }
          return {tokens:[...st.tokens,{id,nome:"Token "+id,x:livre.x,y:livre.y,cor:"#c0455a",aliado:false,img:null,imgZoom:100,imgRot:0,imgX:50,imgY:50}], selToken:id};
        });
        this.say("Token adicionado — clique numa célula para posicioná-lo.");
      },
      resetMapa: ()=>{ this.setState({tokens:[], selToken:null}); this.say("Mapa limpo."); },
      mapaEl: this.fotoEl(s.mapaImg, s.mapaZoom, null, s.mapaRot, s.mapaX, s.mapaY),
      mapaSize: (s.mapaZoom||100)+"%",
      temMapa: !!s.mapaImg, semMapa: !s.mapaImg,
      mapaZoom: s.mapaZoom||100, mapaGrade: s.mapaGrade,
      gradeAlpha: ((s.mapaGrade||55)/100).toFixed(2),
      gradeLinha: "rgba(126,182,214,"+(((s.mapaGrade||55)/100)*0.75).toFixed(2)+")",
      setMapaZoom: e=>this.setState({mapaZoom:Math.max(60,Math.min(400,parseInt(e.target.value)||100))}),
      setMapaGrade: e=>this.setState({mapaGrade:Math.max(0,Math.min(100,parseInt(e.target.value)||55))}),
      escolherMapa: ()=>this.pedirFoto("mapa",0),
      ajustarMapa: ()=>this.abrirEditor("mapa",0,s.mapaImg,{imgZoom:s.mapaZoom,imgRot:s.mapaRot,imgX:s.mapaX,imgY:s.mapaY}),
      limparMapa: ()=>{ this.setState({mapaImg:null}); this.say("Foto do mapa removida."); },
      colunas: ["A","B","C","D","E","F","G","H","I","J","K","L"],
      linhas: [1,2,3,4,5,6,7,8],

      salvar:()=>this.exportarFicha(),
      salvoEm: s.salvoEm||"", jaSalvou: !!s.salvoEm,
      // Carregar substitui a ficha em memória. Com conteúdo escrito, avisa antes.
      carregarRotulo: s.confirmCarregar ? "Carregar por cima?" : "Carregar ficha",
      carregarBg: s.confirmCarregar ? "linear-gradient(180deg,#c22740,#8d1329)" : "linear-gradient(180deg,var(--c91),var(--c92))",
      carregarInk: s.confirmCarregar ? "#fff1f2" : "var(--c67)",
      carregar:()=>{
        if(!s.confirmCarregar && this.fichaEditada()){
          clearTimeout(this._confCar);
          this.setState({confirmCarregar:true});
          this._confCar = setTimeout(()=>this.setState({confirmCarregar:false}), 5000);
          this.say("A ficha aberta será substituída. Clique de novo para confirmar.");
          return;
        }
        clearTimeout(this._confCar);
        this.setState({confirmCarregar:false});
        if(this._json) this._json.click();
      },
      jsonRef:(el)=>{ this._json = el; },
      onJson:(e)=>{
        const file = e.target.files && e.target.files[0];
        e.target.value = "";
        if(!file) return;
        if(file.size > 12*1024*1024){ this.say("Arquivo muito grande."); return; }
        const rd = new FileReader();
        rd.onerror = ()=> this.say("Não foi possível ler o arquivo.");
        rd.onload = ()=>{
          let d;
          try{ d = JSON.parse(String(rd.result)); }
          catch(err){ this.say("JSON inválido — o arquivo está corrompido."); return; }
          const ok = this.aplicarFicha(d);
          this.say(ok ? ("Ficha carregada: "+(d.nome||"sem nome")) : "Este arquivo não é uma ficha Terra-Mar.");
        };
        rd.readAsText(file);
      },
      confirmReset: s.confirmReset,
      resetar:()=>{
        if(!s.confirmReset){
          this.setState({confirmReset:true});
          this.say("Tem certeza? Clique de novo para apagar a ficha.");
          clearTimeout(this._cr);
          this._cr = setTimeout(()=>this.setState({confirmReset:false}), 5000);
          return;
        }
        clearTimeout(this._cr);
        this.setState({
          confirmReset:false, nome:"Novo aventureiro", raca:"Humano", classe:"Guerreiro",
          origem:"Fazendeiro", divindade:"O Criador", engrama:"Mestre",
          attrs:{"Força":0,"Destreza":0,"Inteligência":0,"Percepção":0,"Carisma":0},
          st:statusIniciais("Humano","Fazendeiro"),
          stMeta:metasDe(statusIniciais("Humano","Fazendeiro")),
          stMax:niveisDe(statusIniciais("Humano","Fazendeiro")),
          treino:{vida:0,fadiga:0,sede:0,fome:0,sanidade:0,calor:0,frio:0,doencas:0},
          pv:30, pvMax:30, pa:20, paMax:20, parryMax:1, parryUsed:0, xpPend:0, log:[], portrait:null, tab:"identidade",
          notas:[], quadros:[{id:1,nome:"Quadro principal",cor:"#2f83bd"}], quadroAtivo:1,
          mmNos:[], mmLinks:[], mmDesenho:null, aliados:[],
          // Faltava zerar o resto: equipamento, mochila, habilidades, história,
          // moldes de Ibins e o tabuleiro — sobravam da ficha anterior.
          equip: EQUIP_DEF.map(e=>({...e, nome:"", desc:"", raridade:"—", dano:0, pa:0, slots:0,
            danoTipo:"—", armaduraTipo:"—", stAlvo:"—", stBonus:0, atAlvo:"—", atBonus:0, stDado:0, img:null, imgZoom:100, imgRot:0, imgX:50, imgY:50})),
          habs:[], itens:[], historia:"", desvioManual:"",
          racaSorteada:null, desvioSorteado:"", forja:null, formaIbins:null,
          dano:{cortante:{base:0,dado:"1d6"},perfurante:{base:0,dado:"1d6"},impacto:{base:0,dado:"1d6"},magico:{base:0,dado:"1d6"}},
          tokens:[], selToken:null, mapaImg:null, mapaZoom:100, mapaGrade:55, mapaRot:0, mapaX:50, mapaY:50,
          dmg:0, dmgAlvo:"pa", bonusTreino:0, filtroNota:null, habAba:"ativas", aberto:null
        });
        this.say("Ficha zerada.");
      },
      resetLabel: s.confirmReset ? "Confirmar reset" : "Resetar ficha",
      resetBg: s.confirmReset
        ? "linear-gradient(180deg,#c22740,#8d1329)"
        : "linear-gradient(180deg,var(--c250),var(--c251))",
      resetInk: s.confirmReset ? "#fff1f2" : "var(--c170)",
      resetBorda: s.confirmReset ? "#e0566e" : "var(--c179)"
    };
  }
}
