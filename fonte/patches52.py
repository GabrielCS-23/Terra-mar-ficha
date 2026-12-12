# v4.11: estante de heróis de verdade (cada herói guarda a própria ficha), limite de 10,
# herói apagado não volta, ficha nova sem retrato herdado, sessão carregada sem mesclar cópias velhas.

# ---------- 1) dados: vínculo da ficha atual com o herói da estante ----------
troca('  dadosFicha(){\n    const s = this.state;','  dadosFicha(sx){\n    const s = sx || this.state;')
troca('      nome:s.nome, raca:s.raca, classe:s.classe, origem:s.origem, divindade:s.divindade, engrama:s.engrama,',
      '      heroiAtual:s.heroiAtual||null,\n      nome:s.nome, raca:s.raca, classe:s.classe, origem:s.origem, divindade:s.divindade, engrama:s.engrama,')
troca('    portal:true,\n    heroes:[],','    portal:true,\n    heroiAtual:null,\n    heroes:[],')
troca('const __L=["heroes","night","tema","volMusica","uiZoom","mapaPriv"];','const __L=["heroes","heroiAtual","night","tema","volMusica","uiZoom","mapaPriv"];')
# Carregar outra ficha por arquivo/versão: antes de trocar, a ficha atual é guardada no herói dela (nada se perde)
_ancora = '''Object.keys(this.dadosFicha()).forEach(k=>{ if(__L.indexOf(k)<0 && k in this._branco) s[k]=JSON.parse(JSON.stringify(this._branco[k])); }); }\n'''
troca(_ancora, _ancora + '''    if(!window.__terramarExato && !window.__terramarSubstituir && !this._restaurando && this._pronto && (s.nome||"").trim()){ try{ s = {...s, heroes:this.guardarHeroi(s)}; }catch(e){} }\n''')
troca('''heroes: this.mesclarEstante(s.heroes, d.heroes, listaClasses, num, txt, window.__terramarExato ? null : {''',
      '''heroiAtual: (window.__terramarExato && !window.__terramarSubstituir && !window.__terramarTrocaHeroi) ? (s.heroiAtual||null) : ((typeof d.heroiAtual==="string" && /^h[a-z0-9]{4,14}$/.test(d.heroiAtual)) ? d.heroiAtual : null),
      heroes: this.mesclarEstante(s.heroes, d.heroes, listaClasses, num, txt, (window.__terramarExato || window.__terramarSubstituir) ? null : {''')
troca('''      },window.__terramarExato ? {} : {...s.portraits}) : s.portraits,''','''      },(window.__terramarExato || window.__terramarSubstituir) ? {} : {...s.portraits}) : s.portraits,''')

# ---------- 2) estante: ids, ficha guardada por herói, sem ressuscitar ----------
troca('''  mesclarEstante(atuais, vindos, listaClasses, num, txt, proprio){
    const base = Array.isArray(atuais) ? atuais.slice() : [];''','''  mesclarEstante(atuais, vindos, listaClasses, num, txt, proprio){
    // sessão carregada substitui a estante (não mescla com cópias antigas — era isso que fazia herói apagado voltar)
    const base = (Array.isArray(atuais) && !window.__terramarSubstituir) ? atuais.slice() : [];
    const lixo = this._lixeira || {};''')
troca('''      nacao: NACOES.some(n=>n.id===(h&&h.nacao))?h.nacao:"ferro-porto"
    });''','''      nacao: NACOES.some(n=>n.id===(h&&h.nacao))?h.nacao:"ferro-porto",
      id: (h && typeof h.id==="string" && /^h[a-z0-9]{4,14}$/.test(h.id)) ? h.id : null,
      ficha: (h && typeof h.ficha==="string" && h.ficha.charAt(0)==="{" && h.ficha.length < 30000000) ? h.ficha : null
    });
    const fecha = h=>{ const o = {...h}; if(!o.id) o.id = this.novoIdHeroi(); if(!o.ficha){ if(lixo[o.id]) o.ficha = lixo[o.id]; else delete o.ficha; } return o; };
    for(let x=0;x<base.length;x++) base[x] = fecha(limpo(base[x]));''')
troca('''      const h = limpo(bruto);
      const i = base.findIndex(x=>chave(x.nome)===chave(h.nome));
      if(i>=0) base[i] = h;
      else if(base.length < 24) base.push(h);''','''      const h = limpo(bruto);
      let i = h.id ? base.findIndex(x=>x.id===h.id) : -1;
      if(i<0) i = base.findIndex(x=>chave(x.nome)===chave(h.nome));
      // instantâneas do desfazer não carregam as fichas guardadas: mantém as que já estão na estante
      if(i>=0) base[i] = fecha({...h, id:h.id||base[i].id, ficha:h.ficha||base[i].ficha||null});
      else if(base.length < (window.__terramarSubstituir ? 24 : this.LIMITE_HEROIS)) base.push(fecha(h));''')
troca('''      base.push(limpo(proprio));
    }''','''      base.push(fecha(limpo(proprio)));
    }''')

_ini = 'this.setState(st=>({\n          portal:false, tab:"identidade", nome,'
_fim = '          heroes: st.heroes.some(h=>h.nome===nome) ? st.heroes\n'
_i = t.find(_ini); _j = t.find(_fim, _i)
assert _i > 0 and _j > _i
_reset = t[_i+len('this.setState(st=>({\n'):_j]
_reset = _reset.replace('raca:"Humano", classe:"Guerreiro",', 'raca, classe,').replace('statusIniciais("Humano","Fazendeiro")', 'statusIniciais(raca,"Fazendeiro")')
assert 'raca, classe,' in _reset

metodos = '''  LIMITE_HEROIS = 10;
  novoIdHeroi(){ return "h" + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2,7); }
  // Ficha em branco (mesmo conteúdo de "Nova ficha"), já com nome, raça e classe.
  fichaZerada(nome, raca, classe){
    if(!RACAS[raca]) raca = "Humano";
    return {
''' + _reset + '''    };
  }
  // Guarda a ficha aberta dentro do herói dela na estante (cria o herói se ainda não existir).
  guardarHeroi(st){
    const herois = Array.isArray(st.heroes) ? st.heroes : [];
    const nome = String(st.nome||"").trim();
    if(!nome || window.__terramarAlheio) return herois;
    const d = this.dadosFicha(st);
    delete d.heroes; delete d.portraits; delete d.night; delete d.tema; delete d.volMusica; delete d.uiZoom;
    let i = st.heroiAtual ? herois.findIndex(h=>h.id===st.heroiAtual) : -1;
    if(i<0) i = herois.findIndex(h=>h.nome===st.nome);
    const id = i>=0 ? (herois[i].id || this.novoIdHeroi()) : (st.heroiAtual || this.novoIdHeroi());
    d.heroiAtual = id;
    const casca = { id, nome:st.nome, raca:st.raca, classe:st.classe, glyph:(nome.charAt(0)||"H").toUpperCase(), ficha:JSON.stringify(d) };
    if(i>=0) return herois.map((h,x)=> x===i ? {...h, ...casca} : h);
    if(herois.length >= this.LIMITE_HEROIS) return herois;
    return [...herois, {nivel:1, poder:0, cor:"var(--c3)", nacao:"ferro-porto", ...casca}];
  }
  // Abre um herói da estante: guarda o atual e carrega a ficha guardada do escolhido.
  abrirHeroi(h){
    const vai = ()=>{
      this.setState(st=>({ heroes:this.guardarHeroi(st) }), ()=>{
        const st = this.state;
        const alvo = (h.id && st.heroes.find(x=>x.id===h.id)) || st.heroes.find(x=>x.nome===h.nome);
        if(!alvo) return;
        const herois = st.heroes, retratos = st.portraits || {};
        let d = null; try{ d = alvo.ficha ? JSON.parse(alvo.ficha) : null; }catch(e){ d = null; }
        if(d && d._sistema==="fabulas-terra-mar"){
          d.heroiAtual = alvo.id; d.nome = alvo.nome;
          window.__terramarExato = true; window.__terramarTrocaHeroi = true;
          try{ this.aplicarFicha(d, true); }catch(e){}
          window.__terramarExato = false; window.__terramarTrocaHeroi = false;
          this.setState({ portal:false, tab:"identidade", heroiAtual:alvo.id, heroes:herois, portraits:retratos, portrait:retratos[alvo.nome]||null, log:[] });
        } else {
          this.setState({ ...this.fichaZerada(alvo.nome, alvo.raca, alvo.classe), heroiAtual:alvo.id, heroes:herois, portraits:retratos, portrait:retratos[alvo.nome]||null });
        }
        this._hist = []; this._refazer = [];
        requestAnimationFrame(()=>this.syncFields());
        this.say("Herói carregado: "+alvo.nome);
      });
    };
    const alheio = !!window.__terramarAlheio;
    this.sairDaFichaAlheia();
    if(alheio) setTimeout(vai, 520); else vai();
  }
  criarFichaNova(){
    const vai = ()=>{
      let cheia = false;
      this.setState(st=>{
        const herois = this.guardarHeroi(st);
        if(herois.length >= this.LIMITE_HEROIS){ cheia = true; return { heroes:herois, portal:true }; }
        const retratos = st.portraits || {};
        let nome = "Novo aventureiro"; { let n=2; const usados = new Set(herois.map(h=>h.nome)); while(usados.has(nome) || retratos[nome]) nome = "Novo aventureiro "+(n++); }
        const id = this.novoIdHeroi();
        return { ...this.fichaZerada(nome, "Humano", "Guerreiro"), heroiAtual:id,
          heroes:[...herois, {id, nome, raca:"Humano", classe:"Guerreiro", nivel:1, poder:0, glyph:"N", cor:"var(--c3)", nacao:"ferro-porto"}] };
      }, ()=>{
        if(!cheia){ this._hist = []; this._refazer = []; }
        requestAnimationFrame(()=>this.syncFields());
        this.say(cheia ? "A estante já tem "+this.LIMITE_HEROIS+" heróis — apague um para criar outro." : "Ficha em branco — comece pela Identidade.", cheia);
      });
    };
    const alheio = !!window.__terramarAlheio;
    this.sairDaFichaAlheia(true);
    if(alheio) setTimeout(vai, 520); else vai();
  }
  // Mantém o cartão da estante igual à ficha aberta (nome/raça/classe) e o retrato no nome certo.
  sincronizaHeroi(){
    const s = this.state;
    // componentDidUpdate às vezes é chamado sem "prev": guarda o último estado visto
    const prev = this._vistoHeroi; this._vistoHeroi = { nome:s.nome, raca:s.raca, classe:s.classe, heroiAtual:s.heroiAtual };
    if(!prev || !this._pronto || this._restaurando || window.__terramarAlheio || window.__terramarExato) return;
    if(!s.heroiAtual){
      const nome = String(s.nome||"").trim();
      if(nome && prev.nome===s.nome){ const h = s.heroes.find(x=>x.nome===s.nome); if(h && h.id) this.setState({heroiAtual:h.id}); }
      return;
    }
    if(prev.heroiAtual!==s.heroiAtual) return;
    if(prev.nome===s.nome && prev.raca===s.raca && prev.classe===s.classe) return;
    const i = s.heroes.findIndex(h=>h.id===s.heroiAtual); if(i<0) return;
    const h = s.heroes[i]; const nome = String(s.nome||"").trim();
    if(!nome || (h.nome===s.nome && h.raca===s.raca && h.classe===s.classe)) return;
    const patch = { heroes: s.heroes.map((x,k)=> k===i ? {...x, nome:s.nome, raca:s.raca, classe:s.classe, glyph:nome.charAt(0).toUpperCase()} : x) };
    if(h.nome!==s.nome && s.portraits && s.portraits[h.nome] && !s.portraits[s.nome]){ const p = {...s.portraits}; p[s.nome] = p[h.nome]; delete p[h.nome]; patch.portraits = p; }
    this.setState(patch);
  }
  // Versões leves para o desfazer (as fichas guardadas na estante não mudam a cada tecla)
  brutoLeve(){
    const s = this.state;
    if(this._blS !== s){ const d = this.dadosFicha(); d.heroes = (d.heroes||[]).map(h=>{ const o = {...h}; delete o.ficha; return o; }); this._blV = JSON.stringify(d); this._blS = s; }
    return this._blV;
  }
  dadosExport(){ const d = this.dadosFicha(); d.heroes = (d.heroes||[]).map(h=>{ const o = {...h}; delete o.ficha; return o; }); return d; }
'''
troca('  mesclarEstante(atuais, vindos, listaClasses, num, txt, proprio){', metodos + '  mesclarEstante(atuais, vindos, listaClasses, num, txt, proprio){')

# ---------- 3) ações da estante ----------
troca('''      novaFicha: ()=>{
        this.sairDaFichaAlheia(true);''','''      novaFicha: ()=>this.criarFichaNova(),
      _novaFichaAntiga: ()=>{
        this.sairDaFichaAlheia(true);''')
troca('''          this.sairDaFichaAlheia();
          this.setState({portal:false, nome:h.nome, raca:h.raca, classe:h.classe, tab:"identidade", portrait:s.portraits[h.nome]||null});
          this.say("Herói carregado: "+h.nome);''','''          if((h.id && h.id===this.state.heroiAtual && !window.__terramarAlheio) || (!this.state.heroiAtual && h.nome===this.state.nome && !window.__terramarAlheio)){ this.setState({portal:false, tab:"identidade"}); return; }
          this.abrirHeroi(h);''')
troca('''          this.setState(st=>({heroes:st.heroes.filter((_,x)=>x!==i), confirmHero:null}));''','''          this.setState(st=>{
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
          });''')
troca('''        this.setState(st=>({editHeroes:true, heroes:[...st.heroes,{nome:"Novo herói",raca:"Humano",classe:"Guerreiro",nivel:1,poder:0,glyph:"N",cor:"var(--c3)",nacao:"ferro-porto"}]}));
        this.say("Herói adicionado à estante.");''','''        if(this.state.heroes.length >= this.LIMITE_HEROIS){ this.say("A estante já tem "+this.LIMITE_HEROIS+" heróis — apague um para criar outro.", true); return; }
        this.setState(st=>{
          if(st.heroes.length >= this.LIMITE_HEROIS) return null;
          const retratos = st.portraits || {}; let nome = "Novo herói"; { let n=2; const usados = new Set(st.heroes.map(h=>h.nome)); usados.add(st.nome); while(usados.has(nome) || retratos[nome]) nome = "Novo herói "+(n++); }
          return {editHeroes:true, heroes:[...st.heroes,{id:this.novoIdHeroi(), nome, raca:"Humano",classe:"Guerreiro",nivel:1,poder:0,glyph:"N",cor:"var(--c3)",nacao:"ferro-porto"}]};
        });
        this.say("Herói adicionado à estante.");''')
troca('''Escolha quem parte para os cinco mares nesta sessão.</p>''','''Escolha quem parte para os cinco mares nesta sessão · {{ contHerois }}</p>''')
troca('''      addHero: ()=>{''','''      contHerois: s.heroes.length+" / "+this.LIMITE_HEROIS+" heróis",
      addHero: ()=>{''')

# ---------- 4) sessão: um carregamento só, sem mesclar com a cópia velha do navegador ----------
troca('''try{ this.aplicarFicha(JSON.parse(this._salvoInicial)); this.setState({portal:true}); }catch(err){}''',
      '''window.__terramarSubstituir = true; try{ this.aplicarFicha(JSON.parse(this._salvoInicial)); this.setState({portal:true}); }catch(err){} window.__terramarSubstituir = false;''')
troca('''if(d && d._sistema==="fabulas-terra-mar"){ this._salvoInicial = txt; this.aplicarFicha(d); this.setState({portal:true}); }''',
      '''if(d && d._sistema==="fabulas-terra-mar"){ this._salvoInicial = txt; window.__terramarSubstituir = true; try{ this.aplicarFicha(d); }catch(e1){} window.__terramarSubstituir = false; this.setState({portal:true}); try{ this._hist = [this.brutoLeve()]; this._refazer = []; }catch(e2){} }''')
troca('''        window.terramarDesktop.lerSessao().then(txt=>{
          if(!txt || txt===this._salvoInicial) return;''','''        this._sessaoLida = false;
        window.terramarDesktop.lerSessao().then(txt=>{
          this._sessaoLida = true;
          if(!txt || txt===this._salvoInicial) return;''')
troca('''        }).catch(()=>{});
      }
    }
    // Hidrata''','''        }).catch(()=>{ this._sessaoLida = true; });
      }
    }
    // Hidrata''')
# até a sessão em arquivo chegar, nada é gravado (um autosave em branco apagaria a sessão)
troca('''    if(!this._pronto) return;\n    this._auto''','''    if(!this._pronto || this._sessaoLida===false) return;\n    this._auto''')
# no desktop o arquivo é a fonte: se o navegador embutido estourar a cota, apaga a cópia velha em vez de mantê-la
troca('''        if(!window.__terramarAlheio) localStorage.setItem("terramar:ficha", bruto);''','''        if(!window.__terramarAlheio){
          try{ localStorage.setItem("terramar:ficha", bruto); }
          catch(eL){ if(window.terramarDesktop && window.terramarDesktop.gravarSessao){ try{ localStorage.removeItem("terramar:ficha"); }catch(e2){} } else throw eL; }
        }''')

# ---------- 5) desfazer leve + exportação sem as fichas dos outros heróis ----------
troca('''      try{ bruto = this.brutoFicha(); }catch(e){ return; }''','''      try{ bruto = this.brutoLeve(); }catch(e){ return; }''')
troca('''try{ this._hist = [JSON.stringify(this.dadosFicha())]''','''try{ this._hist = [this.brutoLeve()]''')
t = t.replace('JSON.stringify(this.dadosFicha(),null,2)', 'JSON.stringify(this.dadosExport(),null,2)')
troca('''    this.marcarHistorico();\n    try{ var __c''','''    try{ this.sincronizaHeroi(); }catch(e){}\n    this.marcarHistorico();\n    try{ var __c''')
