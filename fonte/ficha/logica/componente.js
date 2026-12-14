class Component extends DCLogic {
  state = {
    tab:"identidade", night:false, tema:"terramar",
    nome:"", raca:"Humano", classe:"Guerreiro",
    origem:"Fazendeiro", divindade:"O Criador", engrama:"Mestre",
    attrs:{"Força":0,"Destreza":0,"Inteligência":0,"Percepção":0,"Carisma":0},
    st:statusIniciais("Humano","Fazendeiro"),
    stMeta:metasDe(statusIniciais("Humano","Fazendeiro")),
    stMax:niveisDe(statusIniciais("Humano","Fazendeiro")),
    bonusTreino:0,
    treino:{vida:0,fadiga:0,sede:0,fome:0,sanidade:0,calor:0,frio:0,doencas:0},
    pv:30, pvMax:30, pa:20, paMax:20,
    parryMax:1, parryUsed:0, bonusTipo:true, xpPend:0,
    dmg:0, dmgAlvo:"pa",
    dano:{cortante:{base:0,dado:"1d6"},perfurante:{base:0,dado:"1d6"},impacto:{base:0,dado:"1d6"},magico:{base:0,dado:"1d6"}},
    habs:[],
    itens:[],
    formula:"1d20", log:[], roll:null, toast:null, portrait:null, fit:1, portraits:{}, confirmReset:false,
    historia:"", desvioManual:"", racaSorteada:null, desvioSorteado:"", forja:null, formaIbins:null,
    equip: EQUIP_DEF.map(e=>({...e, nome:"", desc:"", raridade:"—", dano:0, pa:0, slots:0, danoTipo:"—", armaduraTipo:"—", stAlvo:"—", stBonus:0, atAlvo:"—", atBonus:0, img:null, imgZoom:100})),
    titulo:true, tituloSaindo:false, tituloVoltando:false, musicaLigada:true, musicaSempre:false, volMusica:34,
    volEfeitos:(function(){ try{ const v=localStorage.getItem("tmo:volEf"); return v==null?70:Math.max(0,Math.min(100,+v||0)); }catch(e){ return 70; } })(),
    volAmbiente:(function(){ try{ const v=localStorage.getItem("tmo:volAmb"); return v==null?45:Math.max(0,Math.min(100,+v||0)); }catch(e){ return 45; } })(),
    dadosAnim:(function(){ try{ const v=localStorage.getItem("tmo:dados"); return ["normal","rapido","off"].includes(v)?v:"normal"; }catch(e){ return "normal"; } })(),
    portal:true,
    heroiAtual:null,
    heroes:[],
    tokens:[],
    mapaImg:null, mapaZoom:100, mapaGrade:55, mapaRot:0, mapaX:50, mapaY:50, editor:null, mapaPriv:[], fog:[], fogOn:false, tReg:{mover:false,soNaVez:false},
    confirmRaca:null, confirmOrigem:null, uiZoom:100, aberto:null,
    notas:[], filtroNota:null, buscaNota:"", ordemNota:"recentes", exportTxt:null, trocaTema:false,
    bolsa:{pristina:0, septins:0, pratania:0}, temaVeu:"blood",
    notaAberta:false, notaRapida:"", passosDesfazer:0, passosRefazer:0, ajudaAberta:false, favHabs:false, modoD20:"normal", semFalhaCrit:false, semCrit:false,
    confirmHero:null, confirmCarregar:false, quadros:[{id:1,nome:"Quadro principal",cor:"#2f83bd"}], quadroAtivo:1,
    mmNos:[], mmLinks:[], mmDesenho:null, mmCor:"#28455c", mmGrossura:3, mmBorracha:false, mmLigar:null,
    aliados:[],
    selToken:null, mapMode:"mover"
  };
  _branco = (()=>{ try{ return JSON.parse(JSON.stringify(this.state)); }catch(e){ return null; } })();

  _f = {};
  syncFields(forcar){
    const s = this.state;
    const m = {raca:s.raca,classe:s.classe,origem:s.origem,divindade:s.divindade,engrama:s.engrama,dmgAlvo:s.dmgAlvo,nome:s.nome,dmg:s.dmg,formula:s.formula,
      pv:s.pv,pvMax:s.pvMax,pa:s.pa,paMax:s.paMax,paTotal:s.paMax+this.bonusPaEquip(),parryMax:s.parryMax,historia:s.historia||"",desvioManual:s.desvioManual||""};
    for(const k in s.attrs){ m["attr-"+k]=s.attrs[k]; }
    for(const k in s.dano){ m["dano-base-"+k]=s.dano[k].base; m["dano-dado-"+k]=s.dano[k].dado; }

    m["bonusTreino"]=s.bonusTreino||0;
    s.notas.forEach((n,i)=>{ m["nota-t-"+i]=n.titulo; m["nota-c-"+i]=n.corpo; m["nota-cat-"+i]=n.cat||"Sessão"; });
    m["buscaNota"]=s.buscaNota||"";
    MOEDAS.forEach(mo=>{ m["moeda-"+mo.key]=String((s.bolsa&&s.bolsa[mo.key])||0); });
    s.mmNos.forEach((n,i)=>{ m["mmno-"+i]=n.texto; m["mmtag-"+i]=n.tag||""; });
    s.quadros.forEach((q,i)=>{ m["quadro-"+i]=q.nome; });
    s.aliados.forEach((a,i)=>{ m["al-nome-"+i]=a.nome; m["al-desc-"+i]=a.desc; m["al-cat-"+i]=a.categoria;
      m["al-pn-"+i]=a.passivaNome; m["al-pd-"+i]=a.passivaDesc; m["al-hn-"+i]=a.habNome; m["al-hd-"+i]=a.habDesc; });
    s.heroes.forEach((h,i)=>{ m["hero-nome-"+i]=h.nome; m["hero-raca-"+i]=h.raca; m["hero-classe-"+i]=h.classe; m["hero-nivel-"+i]=h.nivel;
      m["hero-nacao-"+i]=(NACOES.find(n=>n.id===h.nacao)||{}).nome||""; });
    s.tokens.forEach((t,i)=>{ m["tk-nome-"+i]=t.nome; m["tk-lado-"+i]=t.aliado?"Aliado":"Inimigo"; });
    s.equip.forEach((e,i)=>{ m["eq-nome-"+i]=e.nome; m["eq-desc-"+i]=e.desc||""; m["eq-rar-"+i]=e.raridade; m["eq-dano-"+i]=e.dano; m["eq-pa-"+i]=e.pa; m["eq-slots-"+i]=e.slots; m["eq-st-"+i]=e.stAlvo||"—"; m["eq-dt-"+i]=e.danoTipo||"—"; m["eq-stb-"+i]=e.stBonus||0; m["eq-atb-"+i]=e.atBonus||0; m["eq-zoom-"+i]=e.imgZoom||100; });
    s.habs.forEach((h,i)=>{ m["hab-nome-"+i]=h.nome; m["hab-dt-"+i]=h.danoTipo||"—"; m["hab-range-"+i]=h.range; m["hab-dano-"+i]=h.dano; m["hab-turno-"+i]=h.turno; m["hab-lv-"+i]=h.lv; m["hab-desc-"+i]=h.desc; m["hab-zoom-"+i]=h.imgZoom||100; });
    s.itens.forEach((i,x)=>{ m["item-nome-"+x]=i.nome; m["item-desc-"+x]=i.desc; m["item-peso-"+x]=i.peso; m["item-cd-"+x]=i.cd; m["item-qtd-"+x]=i.qtd; m["item-zoom-"+x]=i.imgZoom||100; });
    m["mapaZoom"]=s.mapaZoom||100; m["mapaGrade"]=s.mapaGrade;
    document.querySelectorAll("[data-fld]").forEach(el=>{
      const k = el.getAttribute("data-fld");
      if(!(k in m) || (document.activeElement===el && !window.__terramarLiberar && el!==forcar)) return;
      const v = (m[k]===undefined || m[k]===null) ? "" : m[k];
      if(String(el.value)!==String(v)) el.value = v;
    });
  }
  componentDidUpdate(prev){
    this.syncFields();
    try{ const _s = this.state; if(!_s.portrait && _s.portraits && _s.nome){ const _p = _s.portraits[_s.nome]; if(_p) this.setState({portrait:_p}); } }catch(e){}
    try{ if(!window.__terramarAlheio && this._pronto){ const _m = this.resumoEstante();
      if(_m) this.setState(st=>({heroes: st.heroes.map((h,i)=> _m[i] ? {...h, ..._m[i]} : h)})); } }catch(e){}
    // Reconcilia a trilha contra o elemento real: se a faixa tocando não é a do
    // tema, troca e levanta. Sem alvo guardado, uma troca que falhe é apenas
    // tentada de novo na atualização seguinte.
    const aMus = this._audio;
    if(aMus && aMus.isConnected){
      const devida = this.trilhaDe(this.state.tema);
      const atual = aMus.getAttribute("src") || "";
      if(atual !== devida){
        try{ aMus.pause(); aMus.src = devida; aMus.load(); }catch(e){}
        clearTimeout(this._entraT);
        this._entraT = setTimeout(()=>this.entrarTrilha(), 60);
      }
    }
    // Repinta ao entrar na aba ou trocar de quadro. Não reage a mmDesenho, que é
    // gravado a cada traço — repintar ali causaria um ciclo.
    if(this.state.tab==="anotacoes" && prev && (prev.tab!=="anotacoes" || prev.quadroAtivo!==this.state.quadroAtivo)) requestAnimationFrame(()=>this.restaurarDesenho());
    // Fonte, zoom ou entrada na aba mudam o tamanho do canvas: realinha.
    if(this.state.tab==="anotacoes" && prev && (prev.tab!=="anotacoes" || prev.uiZoom!==this.state.uiZoom || prev.fit!==this.state.fit)){
      clearTimeout(this._reajustaT);
      this._reajustaT = setTimeout(()=>this.ajustarCanvas(), 140);
    }
    if(this.state.tab==="anotacoes") requestAnimationFrame(()=>this.crescerTodosNos());
    if(this.state.tab==="inventario"){
      requestAnimationFrame(()=>this.crescerEquip());
      clearTimeout(this._cresc);
      this._cresc = setTimeout(()=>this.crescerEquip(), 90);
    }
    try{ this.sincronizaHeroi(); }catch(e){}
    this.marcarHistorico();
    try{ var __c = window.__terramarCliente; if(__c && __c.mudou && this._pronto) __c.mudou(); }catch(e){}
    clearTimeout(this._auto);
    // Só grava depois do snapshot inicial: no boot o estado ainda é a ficha em
    // branco e o autosave apagaria a sessão salva antes de poder restaurá-la.
    // Com a estante o portal fica aberto, então não serve como guarda.
    if(!this._pronto || this._sessaoLida===false) return;
    this._auto = setTimeout(()=>{
      try{
        const bruto = this.brutoFicha();
        if(bruto === this._ultSalvo && !this._semEspaco && !window.__terramarAlheio) return;
        // No desktop grava também em arquivo, para a ficha sobreviver à limpeza
        // de dados do navegador embutido.
        if(typeof window!=="undefined" && window.terramarDesktop && window.terramarDesktop.gravarSessao && !window.__terramarAlheio){
          window.terramarDesktop.gravarSessao(bruto);
        }
        if(!window.__terramarAlheio){
          try{ localStorage.setItem("terramar:ficha", bruto); }
          catch(eL){ if(window.terramarDesktop && window.terramarDesktop.gravarSessao){ try{ localStorage.removeItem("terramar:ficha"); }catch(e2){} } else throw eL; }
        }
        this._ultSalvo = bruto; this._semEspaco = false;
        const agora = new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
        if(this.state.salvoEm !== agora) this.setState({salvoEm: agora});
      }catch(err){
        // Cota estourada: avisa uma vez em vez de falhar em silêncio.
        if(!this._semEspaco){
          this._semEspaco = true;
          this.say("Sem espaço para salvar automaticamente — exporte a ficha em Opções.");
        }
      }
    }, 900);
  }
  // Histórico de desfazer. Guarda instantâneas da ficha inteira em JSON — o
  // mesmo formato do salvamento, então qualquer edição é reversível sem que cada
  // ação precise saber disso. Marcos são registrados com atraso, para que uma
  // frase digitada vire um passo só, e não um por letra.
  // Serializa a ficha uma vez por estado: histórico e autosave compartilham o mesmo texto.
  brutoFicha(){
    const s = this.state;
    if(this._bfS !== s){ this._bfV = JSON.stringify(this.dadosFicha()); this._bfS = s; }
    return this._bfV;
  }
  fixarHistorico(){
    if(this._restaurando || !this._pronto) return;
    clearTimeout(this._histT);
    let bruto; try{ bruto = this.brutoLeve(); }catch(e){ return; }
    if(!this._hist) this._hist = [];
    if(this._hist[this._hist.length-1] === bruto) return;
    this._hist.push(bruto);
    if(this._hist.length > 40) this._hist.shift();
    this._refazer = [];
  }
  marcarHistorico(){
    if(this._restaurando || !this._pronto) return;
    clearTimeout(this._histT);
    this._histT = setTimeout(()=>{
      let bruto;
      try{ bruto = this.brutoLeve(); }catch(e){ return; }
      if(!this._hist) this._hist = [];
      if(this._hist[this._hist.length-1] === bruto) return;
      this._hist.push(bruto);
      if(this._hist.length > 40) this._hist.shift();
      this._refazer = [];
      const n = this._hist.length-1;
      if(this.state.passosDesfazer !== n) this.setState({passosDesfazer:n, passosRefazer:0});
    }, 650);
  }
  aplicarInstantanea(bruto, aviso){
    this._restaurando = true;
    try{ this.aplicarFicha(JSON.parse(bruto), true); }catch(e){}
    try{ const _s = this.state, _p = (_s.portraits && _s.portraits[_s.nome]) || null; if(_p !== _s.portrait) this.setState({portrait:_p}); }catch(e){}
    requestAnimationFrame(()=>{ this.syncFields(); this._restaurando = false; });
    this.setState({passosDesfazer: Math.max(0,(this._hist||[]).length-1), passosRefazer:(this._refazer||[]).length});
    this.say(aviso);
  }
  desfazer(){
    const h = this._hist || [];
    if(h.length < 2){ this.say("Nada para desfazer nesta sessão."); return; }
    const atual = h.pop();
    (this._refazer = this._refazer || []).push(atual);
    if(this._refazer.length > 40) this._refazer.shift();
    this.aplicarInstantanea(h[h.length-1], "Desfeito · "+(h.length-1)+" passo"+((h.length-1)===1?"":"s")+" restante"+((h.length-1)===1?"":"s"));
  }
  refazer(){
    const r = this._refazer || [];
    if(!r.length){ this.say("Nada para refazer."); return; }
    const bruto = r.pop();
    (this._hist = this._hist || []).push(bruto);
    this.aplicarInstantanea(bruto, "Refeito.");
  }
  // Anotação rápida: escreve de qualquer aba sem perder o lugar. Entra no diário
  // com a data do dia, como qualquer outra.
  salvarNotaRapida(){
    const txt = String(this.state.notaRapida||"").trim();
    if(!txt){ this.setState({notaAberta:false, notaRapida:""}); return; }
    const linhas = txt.split("\n");
    const titulo = linhas[0].slice(0,60) || "Anotação rápida";
    const corpo = linhas.length>1 ? linhas.slice(1).join("\n") : txt;
    this.setState(st=>({
      notas:[...st.notas, {titulo:titulo, corpo:corpo, cat:"Sessão", fixa:false, quando:this.carimbo(),
        img:null, imgZoom:100, imgRot:0, imgX:50, imgY:50}],
      notaAberta:false, notaRapida:""
    }));
    this.say("Anotação guardada no diário.");
  }
  fichaVazia(){
    const s = this.state;
    return !this.fichaEditada()
      && s.heroes.length===0 && s.notas.length===0 && s.mmNos.length===0
      && s.aliados.length===0 && s.tokens.length===0 && !s.mmDesenho
      && !(s.nome||"").trim() && !(s.historia||"").trim();
  }
  restaurarAuto(){
    try{
      const bruto = this._salvoInicial || localStorage.getItem("terramar:ficha");
      if(!bruto) return false;
      return this.aplicarFicha(JSON.parse(bruto));
    }catch(err){ return false; }
  }
  componentDidMount(){
    // Guarda o que já estava salvo antes de qualquer gravação, para que
    // "Continuar sessão" leia a sessão anterior e não o autosave do boot.
    try{ this._salvoInicial = localStorage.getItem("terramar:ficha"); }catch(err){ this._salvoInicial = null; }
    // No app de desktop o menu nativo fala com a ficha por estas três pontes.
    if(typeof window!=="undefined"){
      window.__terramarExportar = ()=>({nome:this.state.nome||"ficha", json:JSON.stringify(this.dadosExport(),null,2)});
      window.__terramarImportar = (texto)=>{
        try{
          const ok = this.aplicarFicha(JSON.parse(texto));
          this.setState({portal:false});
          this.say(ok ? "Ficha carregada do arquivo." : "Este arquivo não é uma ficha Terra-Mar.", true);
        }catch(err){ this.say("JSON inválido — o arquivo está corrompido.", true); }
      };
      window.__terramarInst = this;
      window.__terramarAviso = (msg)=>this.say(String(msg), true);
      // Sessão em arquivo: se houver uma mais recente que a do navegador, usa ela.
      if(window.terramarDesktop && window.terramarDesktop.lerSessao){
        this._sessaoLida = false;
        window.terramarDesktop.lerSessao().then(txt=>{
          this._sessaoLida = true;
          if(!txt || txt===this._salvoInicial) return;
          try{
            const d = JSON.parse(txt);
            if(d && d._sistema==="fabulas-terra-mar"){ this._salvoInicial = txt; window.__terramarSubstituir = true; try{ this.aplicarFicha(d); }catch(e1){} window.__terramarSubstituir = false; this.setState({portal:true}); try{ this._hist = [this.brutoLeve()]; this._refazer = []; }catch(e2){} }
          }catch(err){}
        }).catch(()=>{ this._sessaoLida = true; });
      }
    }
    // Hidrata a sessão salva já no mount: assim a ficha em memória nunca é um
    // branco obsoleto, e qualquer autosave (inclusive edições da estante com o
    // portal aberto) grava o conteúdo real em vez de apagá-lo.
    if(this._salvoInicial){
      window.__terramarSubstituir = true; try{ this.aplicarFicha(JSON.parse(this._salvoInicial)); this.setState({portal:true}); }catch(err){} window.__terramarSubstituir = false;
    }
    this._pronto = true;
    try{ this._hist = [this.brutoLeve()]; }catch(err){ this._hist = []; }
    this._refazer = [];
    this.syncFields();
    requestAnimationFrame(()=>this.syncFields());
    // O palco acompanha a janela: escala só pela altura (nunca acima de 1, para o
    // texto não perder nitidez) e o palco assume a largura real da janela — assim
    // preenche tudo, sem tarjas nas laterais.
    this._reajusta = ()=>{
      if(this.state.tab!=="anotacoes") return;
      clearTimeout(this._reajustaT);
      this._reajustaT = setTimeout(()=>this.ajustarCanvas(), 160);
    };
    window.addEventListener("resize", this._reajusta);
    this._fit = ()=>{
      const h = window.innerHeight||0, w = window.innerWidth||0;
      if(h < 80 || w < 80){ this._fitRaf = requestAnimationFrame(this._fit); return; }
      let esc = Math.max(0.2, Math.min(1, h/1080));
      try{ if(window.__terramarCelular && window.__terramarCelular()) esc = Math.max(0.5, Math.min(1, w/440)); }catch(e){}
      this.setState({fit: esc, palcoW: Math.round(w/esc), palcoH: Math.round(h/esc)});
    };
    this._fit();
    window.addEventListener("resize", this._fit);
    if(typeof ResizeObserver!=="undefined"){
      try{
        this._ro = new ResizeObserver(()=>this._fit());
        this._ro.observe(document.documentElement);
      }catch(err){}
    }
    this._key = (e)=>{
      const t = e.target;
      const digitando = t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable);
      if(e.key==="Escape"){ this.setState({roll:null, confirmReset:false, editor:null, confirmRaca:null, confirmOrigem:null, aberto:null, nacaoAberta:null, forja:null, notaAberta:false, ajudaAberta:false, exportTxt:null, confirmHero:null, confirmCarregar:null}); return; }
      // A anotação rápida é modal: enquanto está aberta, só ela responde.
      if(this.state.notaAberta){
        if((e.ctrlKey||e.metaKey) && e.key==="Enter"){ e.preventDefault(); this.salvarNotaRapida(); }
        return;
      }
      if(this.state.editor) return;
      // Na tela de título os atalhos da ficha não valem: Enter/Espaço iniciam.
      if(this.state.titulo){
        if(e.key==="Enter" || e.key===" "){ e.preventDefault(); this._iniciar && this._iniciar(); }
        return;
      }
      // Atalhos com modificador valem mesmo com o cursor num campo — são ações
      // da ficha, não do texto.
      if(e.ctrlKey || e.metaKey){
        const k = (e.key||"").toLowerCase();
        if(k==="z"){ e.preventDefault(); if(e.shiftKey) this.refazer(); else this.desfazer(); return; }
        if(k==="y"){ e.preventDefault(); this.refazer(); return; }
        if(k==="k"){ e.preventDefault(); this.setState({notaAberta:true}); return; }
        return;
      }
      if(e.altKey){
        // Alt + setas percorre as abas na ordem do livro.
        if(e.key==="ArrowLeft" || e.key==="ArrowRight"){
          e.preventDefault();
          const i = TABS.indexOf(this.state.tab);
          const j = (i + (e.key==="ArrowRight"?1:-1) + TABS.length) % TABS.length;
          this.setState({tab:TABS[j]});
        }
        return;
      }
      if(digitando) return;
      if(e.key==="?"){ e.preventDefault(); this.setState({ajudaAberta:!this.state.ajudaAberta}); return; }
      if(e.key==="d"||e.key==="D"){ e.preventDefault(); this.rollNamed("Teste d20",20,0); return; }
      if(e.key==="t"||e.key==="T"){ e.preventDefault(); this.passarTempo("turno"); return; }
      if(/^[1-9]$/.test(e.key)){ const t=TABS[parseInt(e.key)-1]; if(t){ e.preventDefault(); this.setState({tab:t}); } return; }
      if(e.key==="0"){ e.preventDefault(); this.setState({tab:TABS[9]}); }
    };
    this._salvar = (e)=>{
      if((e.ctrlKey||e.metaKey) && (e.key==="s"||e.key==="S")){ e.preventDefault(); this.exportarFicha(); }
    };
    window.addEventListener("keydown", this._key);
    window.addEventListener("keydown", this._salvar);
    this._fora = (e)=>{
      if(!this.state.aberto) return;
      if(e.target && e.target.closest && e.target.closest('[data-dropdown]')) return;
      this.setState({aberto:null});
    };
    window.addEventListener("pointerdown", this._fora, true);
  }
  componentWillUnmount(){
    window.removeEventListener("keydown", this._key);
    window.removeEventListener("keydown", this._salvar);
    window.removeEventListener("pointerdown", this._fora, true);
    window.removeEventListener("resize", this._fit);
    clearTimeout(this._t); clearTimeout(this._r); clearTimeout(this._auto); clearTimeout(this._cr); clearTimeout(this._cresc);
    clearTimeout(this._tituloT); clearInterval(this._fadeIn); clearInterval(this._fadeOut);
    clearTimeout(this._reajustaT); window.removeEventListener("resize", this._reajusta);
    cancelAnimationFrame(this._fitRaf);
    if(this._ro){ try{ this._ro.disconnect(); }catch(err){} this._ro = null; }
    clearTimeout(this._histT); clearTimeout(this._cruzT); clearTimeout(this._trocaT);
    clearTimeout(this._entraT); clearTimeout(this._confHero); clearTimeout(this._confCar);
    clearInterval(this._envT);
    if(this._destravar){
      window.removeEventListener("pointerdown", this._destravar);
      window.removeEventListener("keydown", this._destravar);
    }
  }

