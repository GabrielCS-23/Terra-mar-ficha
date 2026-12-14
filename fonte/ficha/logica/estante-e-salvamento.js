  exportarFicha(){
    try{
      const nome = this.state.nome || "ficha";
      const blob = new Blob([JSON.stringify(this.dadosExport(),null,2)],{type:"application/json"});
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = nome.replace(/[^\p{L}\p{N} _-]/gu,"").trim().replace(/\s+/g,"-").toLowerCase()+".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
      this.say("Ficha de "+nome+" exportada.");
    }catch(err){ this.say("Não foi possível exportar a ficha."); }
  }
  dadosFicha(sx){
    const s = sx || this.state;
    return {
      _sistema:"fabulas-terra-mar", _versao:7, _app:"5.6.5",
      heroiAtual:s.heroiAtual||null,
      nome:s.nome, raca:s.raca, classe:s.classe, origem:s.origem, divindade:s.divindade, engrama:s.engrama,
      semFalhaCrit:!!s.semFalhaCrit, semCrit:!!s.semCrit,
      attrs:s.attrs, st:s.st, stMax:s.stMax, stMeta:s.stMeta, treino:s.treino, bonusTreino:s.bonusTreino,
      pv:s.pv, pvMax:s.pvMax, pa:s.pa, paMax:s.paMax,
      parryMax:s.parryMax, parryUsed:s.parryUsed, bonusTipo:s.bonusTipo,
      dano:s.dano, habs:s.habs, itens:s.itens, night:s.night, tema:s.tema, bolsa:s.bolsa, volMusica:s.volMusica, xpPend:s.xpPend||0,
      historia:s.historia, desvioManual:s.desvioManual,
      racaSorteada:s.racaSorteada, desvioSorteado:s.desvioSorteado, formaIbins:s.formaIbins,
      heroes:s.heroes, tokens:s.tokens, portraits:s.portraits, equip:s.equip,
      mapaImg:s.mapaImg, mapaZoom:s.mapaZoom, mapaGrade:s.mapaGrade, uiZoom:s.uiZoom, mapaPriv:s.mapaPriv, fog:s.fog, fogOn:s.fogOn, tReg:s.tReg,
      notas:s.notas, mmNos:s.mmNos, mmLinks:s.mmLinks, mmDesenho:s.mmDesenho, aliados:s.aliados,
      quadros:s.quadros.map(q=> q.id===s.quadroAtivo ? {...q, nos:s.mmNos, links:s.mmLinks, desenho:s.mmDesenho} : q), quadroAtivo:s.quadroAtivo
    };
  }
  // Mescla a estante do arquivo com a que já está em memória, casando por nome
  // (sem diferenciar maiúsculas/acentos de espaço). Preserva heróis ausentes do
  // arquivo, atualiza homônimos e acrescenta os novos.
  LIMITE_HEROIS = 10;
  novoIdHeroi(){ return "h" + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2,7); }
  // Ficha em branco (mesmo conteúdo de "Nova ficha"), já com nome, raça e classe.
  fichaZerada(nome, raca, classe){
    if(!RACAS[raca]) raca = "Humano";
    return {
          portal:false, tab:"identidade", nome,
          raca, classe, origem:"Fazendeiro", divindade:"O Criador", engrama:"Mestre",
          attrs:{"Força":0,"Destreza":0,"Inteligência":0,"Percepção":0,"Carisma":0},
          bolsa:{pristina:0, septins:0, pratania:0},
          st:statusIniciais(raca,"Fazendeiro"), stMeta:metasDe(statusIniciais(raca,"Fazendeiro")),
          stMax:niveisDe(statusIniciais(raca,"Fazendeiro")),
          treino:{vida:0,fadiga:0,sede:0,fome:0,sanidade:0,calor:0,frio:0,doencas:0},
          pv:30, pvMax:30, pa:20, paMax:20, parryMax:1, parryUsed:0, xpPend:0,
          dano:{cortante:{base:0,dado:"1d6"},perfurante:{base:0,dado:"1d6"},impacto:{base:0,dado:"1d6"},magico:{base:0,dado:"1d6"}},
          equip: EQUIP_DEF.map(e=>({...e, nome:"", desc:"", raridade:"—", dano:0, pa:0, slots:0, danoTipo:"—", armaduraTipo:"—", stAlvo:"—", stBonus:0, atAlvo:"—", atBonus:0, img:null, imgZoom:100})),
          habs:[], itens:[], historia:"", desvioManual:"", portrait:null, log:[],
          mapaImg:null, mapaZoom:100, mapaGrade:55, mapaRot:0, mapaX:50, mapaY:50, mapaPriv:[], fog:[], fogOn:false, tReg:{mover:false,soNaVez:false}, bonusTreino:0, bonusTipo:true, racaSorteada:null, desvioSorteado:"", forja:null, formaIbins:null,
          notas:[], quadros:[{id:1,nome:"Quadro principal",cor:"#2f83bd"}], quadroAtivo:1,
          mmNos:[], mmLinks:[], mmDesenho:null, aliados:[], tokens:[], selToken:null,
    };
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
  mesclarEstante(atuais, vindos, listaClasses, num, txt, proprio){
    // sessão carregada substitui a estante (não mescla com cópias antigas — era isso que fazia herói apagado voltar)
    const base = (Array.isArray(atuais) && !window.__terramarSubstituir) ? atuais.slice() : [];
    const lixo = this._lixeira || {};
    const chave = n=>String(n||"").trim().toLowerCase();
    if(!Array.isArray(vindos) && !proprio) return base;
    const limpo = h=>({
      nome:txt(h&&h.nome,"Herói"), raca: RACAS[h&&h.raca]?h.raca:"Humano",
      classe: listaClasses.includes(h&&h.classe)?h.classe:"Guerreiro",
      nivel:num(h&&h.nivel,1,99), poder:num(h&&h.poder,0,999999),
      glyph:txt(h&&h.glyph,(txt(h&&h.nome,"H")).charAt(0)).slice(0,2),
      cor:/^#[0-9a-f]{6}$/i.test(h&&h.cor)?h.cor:"var(--c3)",
      nacao: NACOES.some(n=>n.id===(h&&h.nacao))?h.nacao:"ferro-porto",
      id: (h && typeof h.id==="string" && /^h[a-z0-9]{4,14}$/.test(h.id)) ? h.id : null,
      ficha: (h && typeof h.ficha==="string" && h.ficha.charAt(0)==="{" && h.ficha.length < 30000000) ? h.ficha : null
    });
    const fecha = h=>{ const o = {...h}; if(!o.id) o.id = this.novoIdHeroi(); if(!o.ficha){ if(lixo[o.id]) o.ficha = lixo[o.id]; else delete o.ficha; } return o; };
    for(let x=0;x<base.length;x++) base[x] = fecha(limpo(base[x]));
    for(const bruto of (Array.isArray(vindos) ? vindos.slice(0,24) : [])){
      const h = limpo(bruto);
      let i = h.id ? base.findIndex(x=>x.id===h.id) : -1;
      if(i<0) i = base.findIndex(x=>chave(x.nome)===chave(h.nome));
      // instantâneas do desfazer não carregam as fichas guardadas: mantém as que já estão na estante
      if(i>=0) base[i] = fecha({...h, id:h.id||base[i].id, ficha:h.ficha||base[i].ficha||null});
      else if(base.length < (window.__terramarSubstituir ? 24 : this.LIMITE_HEROIS)) base.push(fecha(h));
    }
    // A ficha carregada também pertence à estante: se o arquivo não trazia o
    // próprio personagem na lista, ele entraria invisível na campanha.
    if(proprio && chave(proprio.nome) && !base.some(x=>chave(x.nome)===chave(proprio.nome)) && base.length < 24){
      base.push(fecha(limpo(proprio)));
    }
    return base;
  }
  aplicarFicha(d, manterVista){
    if(!d || typeof d!=="object" || d._sistema!=="fabulas-terra-mar") return false;
    try{ if(window.__terramarMigrar) d = window.__terramarMigrar(d).d; }catch(err){}
    const num = (v,fb,max)=> Number.isFinite(+v) ? Math.max(0,Math.min(max, Math.round(+v))) : fb;
    const txt = (v,fb)=> (typeof v==="string" && v.trim()) ? v.trim().slice(0,80) : fb;
    const txtN = (v,fb,n)=> (typeof v==="string" && v.trim()) ? v.trim().slice(0,n) : fb;
    const mapa = (obj, base, max)=>{
      const out = {...base};
      if(obj && typeof obj==="object") for(const k in base) out[k] = num(obj[k], base[k], max);
      return out;
    };
    let s = this.state;
    if(window.__terramarExato && this._branco){ s = {...this.state}; const __L=["heroes","heroiAtual","night","tema","volMusica","uiZoom","mapaPriv","portraits"]; Object.keys(this.dadosFicha()).forEach(k=>{ if(__L.indexOf(k)<0 && k in this._branco) s[k]=JSON.parse(JSON.stringify(this._branco[k])); }); }
    if(!window.__terramarExato && !window.__terramarSubstituir && !this._restaurando && this._pronto && (s.nome||"").trim()){ try{ s = {...s, heroes:this.guardarHeroi(s)}; }catch(e){} }
    const raca = RACAS[d.raca] ? d.raca : s.raca;
    const listaClasses = [...Object.keys(CLASSE_LINHAS).flatMap(k=>CLASSE_LINHAS[k]), ...CLASSES_UNICAS];
    this.setState({
      nome: txt(d.nome, s.nome),
      raca,
      classe: listaClasses.includes(d.classe) ? d.classe : ((typeof d.classe==="string" && d.classe.trim() && d.classe.length<=60 && !/[<>]/.test(d.classe)) ? d.classe : s.classe),
      origem: ORIGENS[d.origem] ? d.origem : s.origem,
      divindade: DIVINDADES[d.divindade] ? d.divindade : ((typeof d.divindade==="string" && d.divindade.trim() && d.divindade.length<=60 && !/[<>]/.test(d.divindade)) ? d.divindade : s.divindade),
      engrama: ENGRAMAS[d.engrama] ? d.engrama : s.engrama,
      attrs: mapa(d.attrs, s.attrs, 5000),
      ...(()=>{
        const st = mapa(d.st, s.st, 100);
        const salvo = (d._versao>=3) ? mapa(d.stMax, s.stMax, 100) : niveisDe(st);
        const meta = (d.stMeta && typeof d.stMeta==="object") ? mapa(d.stMeta, s.stMeta, 100) : null;
        const stMax = {}, stMeta = {};
        STATUS_DEFS.forEach(dd=>{
          const k = dd.key, v = st[k]||0;
          // O nível é o degrau fechado do arquivo, nunca abaixo do que o valor
          // guardado já comprova ter sido conquistado.
          stMax[k] = Math.max(20, Math.min(100, Math.max(salvo[k]||20, Math.floor(v/20)*20)));
          const proximo = stMax[k]>=100 ? 100 : Math.min(100, stMax[k]+20);
          // A meta gravada só vale se ainda for alcançável e não deixar o valor
          // atual acima dela.
          stMeta[k] = (meta && meta[k]>=v && meta[k]>=stMax[k]) ? Math.min(100, meta[k]) : proximo;
        });
        return {st, stMax, stMeta};
      })(),
      treino: mapa(d.treino, s.treino, 100),
      bonusTreino: num(d.bonusTreino, s.bonusTreino, 99),
      pvMax: num(d.pvMax, s.pvMax, 9999), pv: num(d.pv, s.pv, 9999),
      paMax: num(d.paMax, s.paMax, 9999), pa: num(d.pa, s.pa, 9999),
      parryMax: num(d.parryMax, s.parryMax, 9), parryUsed: num(d.parryUsed, s.parryUsed, 9),
      bonusTipo: typeof d.bonusTipo==="boolean" ? d.bonusTipo : s.bonusTipo,
      night: typeof d.night==="boolean" ? d.night : s.night,
      tema: TEMAS[d.tema] ? d.tema : "terramar",
      volMusica: num(d.volMusica, s.volMusica, 100),
      xpPend: num(d.xpPend, 0, 9999),
      bolsa: (d.bolsa && typeof d.bolsa==="object")
        ? {pristina:num(d.bolsa.pristina,0,9999), septins:num(d.bolsa.septins,0,9999), pratania:num(d.bolsa.pratania,0,9999)}
        : s.bolsa,
      habs: Array.isArray(d.habs) ? d.habs.slice(0,40).map(h=>({
        nome:txt(h&&h.nome,"Habilidade"), range:txt(h&&h.range,"MÉDIO"), dano:txt(h&&h.dano,"—"),
        turno:normRecarga(txt(h&&h.turno,"1 TURNO")), lv:Math.max(1,num(h&&h.lv,1,5)), alvo:(h&&["si","1","2","3","4","5"].includes(String(h.alvo)))?String(h.alvo):"si", desc:txtN(h&&h.desc,"",600), fav: !!(h&&h.fav),
        cd: num(h&&h.cd,0,99), cdd: num(h&&h.cdd,0,6),
        passiva: !!(h&&h.passiva), racial: !!(h&&h.racial),
        danoTipo: HAB_TIPO_INFO[h&&h.danoTipo] ? h.danoTipo : "—",
        dreno: ["PV","PA","PV+PA"].includes(h&&h.dreno) ? h.dreno : "—", drenoPct: [25,50,75,100].includes(+(h&&h.drenoPct)) ? +h.drenoPct : 100,
        img: (h && typeof h.img==="string" && /^data:image\//.test(h.img)) ? h.img : null,
        imgZoom: num(h&&h.imgZoom,100,300)
      })) : s.habs,
      itens: Array.isArray(d.itens) ? d.itens.slice(0,60).map(i=>({
        nome:txt(i&&i.nome,"Item"), desc:txtN(i&&i.desc,"",600),
        peso: PESO_SLOTS[i&&i.peso]!==undefined ? i.peso : "P",
        cd:num(i&&i.cd,0,99), qtd:num(i&&i.qtd,1,99),
        img: (i && typeof i.img==="string" && /^data:image\//.test(i.img)) ? i.img : null,
        imgZoom: num(i&&i.imgZoom,100,300)
      })) : s.itens,
      historia: typeof d.historia==="string" ? d.historia.slice(0,4000) : s.historia,
      desvioManual: typeof d.desvioManual==="string" ? d.desvioManual.slice(0,12) : s.desvioManual,
      racaSorteada: RACAS[d.racaSorteada] ? d.racaSorteada : null,
      formaIbins: (d.formaIbins && RACAS[d.formaIbins.pv] && RACAS[d.formaIbins.pa] && RACAS[d.formaIbins.desv])
        ? {pv:d.formaIbins.pv, pa:d.formaIbins.pa, desv:d.formaIbins.desv} : null,
      desvioSorteado: typeof d.desvioSorteado==="string" ? d.desvioSorteado.slice(0,12) : "",
      dano: (d.dano && typeof d.dano==="object") ? Object.keys(s.dano).reduce((acc,k)=>{
        const v = d.dano[k] || {};
        acc[k] = { base: num(v.base, s.dano[k].base, 999), dado: txt(v.dado, s.dano[k].dado) };
        return acc;
      },{}) : s.dano,
      // A estante é a campanha inteira, não uma propriedade da ficha carregada:
      // um .json exportado leva apenas os heróis que existiam naquele momento, e
      // substituir a lista apagava todos os outros (o autosave em seguida gravava
      // a perda). Por isso a estante é mesclada por nome — o que já está fica,
      // homônimos são atualizados pelo arquivo e nomes novos entram no fim.
      heroiAtual: (window.__terramarExato && !window.__terramarSubstituir && !window.__terramarTrocaHeroi) ? (s.heroiAtual||null) : ((typeof d.heroiAtual==="string" && /^h[a-z0-9]{4,14}$/.test(d.heroiAtual)) ? d.heroiAtual : null),
      heroes: this.mesclarEstante(s.heroes, d.heroes, listaClasses, num, txt, (window.__terramarExato || window.__terramarSubstituir) ? null : {
        nome: txt(d.nome,""), raca, classe: listaClasses.includes(d.classe)?d.classe:s.classe,
        nivel:1, poder:0, glyph:(txt(d.nome,"H")).charAt(0), cor:"var(--c3)", nacao:"ferro-porto"
      }),
      tokens: Array.isArray(d.tokens) ? d.tokens.slice(0,24).map((t,x)=>({
        id:num(t&&t.id,x+1,999), nome:txt(t&&t.nome,"Token").slice(0,18),
        x:num(t&&t.x,0,11), y:num(t&&t.y,0,7),
        cor:/^#[0-9a-f]{6}$/i.test(t&&t.cor)?t.cor:"var(--c3)",
        img:(t && typeof t.img==="string" && /^data:image\//.test(t.img))?t.img:null,
        imgZoom:num(t&&t.imgZoom,100,400), imgRot:num(t&&t.imgRot,0,360), imgX:num(t&&t.imgX,50,100), imgY:num(t&&t.imgY,50,100),
        aliado: typeof (t&&t.aliado)==="boolean" ? t.aliado : true,
        dono: (t && typeof t.dono==="string" && t.dono) ? t.dono.slice(0,20) : null
      })) : s.tokens,
      equip: Array.isArray(d.equip) ? s.equip.map((base,x)=>{
        const v = d.equip[x] || {};
        return {...base, nome:(typeof v.nome==="string" && v.nome.trim()) ? v.nome.trim().slice(0,140) : base.nome,
          desc: typeof v.desc==="string" ? v.desc.slice(0,600) : (base.desc||""),
          armaduraTipo: ARMADURA_INFO[v&&v.armaduraTipo] ? v.armaduraTipo : "—",
          raridade: RARIDADE_COR[v.raridade]?v.raridade:base.raridade,
          dano:num(v.dano,base.dano,999), pa:num(v.pa,base.pa,999), slots:num(v.slots,base.slots,20),
          stAlvo: STATUS_OPTS.includes(v.stAlvo)?v.stAlvo:base.stAlvo, stBonus:num(v.stBonus,base.stBonus,99),
          atAlvo: AT_INFO[v.atAlvo]?v.atAlvo:"—", atBonus:num(v.atBonus,0,9999),
          danoTipo: DANO_INFO[v.danoTipo]?v.danoTipo:(base.danoTipo||"—"),
          stDado: num(v.stDado, 0, 100),
          img: (typeof v.img==="string" && /^data:image\//.test(v.img)) ? v.img : (window.__terramarExato ? null : base.img),
          imgZoom: num(v.imgZoom, base.imgZoom||100, 300)};
      }) : s.equip,
      // Idem para os retratos: são indexados por nome de herói, então mesclar
      // preserva as artes dos demais em vez de deixá-los sem imagem.
      portraits: (d.portraits && typeof d.portraits==="object") ? Object.keys(d.portraits).slice(0,24).reduce((acc,k)=>{
        const v = d.portraits[k];
        if(typeof v==="string" && /^data:image\/[a-z0-9.+-]+;base64,/i.test(v)) acc[k]=v;
        return acc;
      },(window.__terramarExato || window.__terramarSubstituir) ? {} : {...s.portraits}) : s.portraits,
      mapaImg: (typeof d.mapaImg==="string" && /^data:image\//.test(d.mapaImg)) ? d.mapaImg : (window.__terramarExato ? null : s.mapaImg),
      mapaZoom: num(d.mapaZoom, s.mapaZoom, 400),
      mapaGrade: num(d.mapaGrade, s.mapaGrade, 100),
      semFalhaCrit: typeof d.semFalhaCrit==="boolean" ? d.semFalhaCrit : s.semFalhaCrit,
      semCrit: typeof d.semCrit==="boolean" ? d.semCrit : s.semCrit,
      fog: Array.isArray(d.fog) ? [...new Set(d.fog.map(n=>Math.round(+n)).filter(n=>n>=0&&n<96))] : s.fog,
      fogOn: typeof d.fogOn==="boolean" ? d.fogOn : s.fogOn,
      tReg: (d.tReg && typeof d.tReg==="object") ? {mover:!!d.tReg.mover, soNaVez:!!d.tReg.soNaVez} : s.tReg,
      mapaPriv: Array.isArray(d.mapaPriv) ? d.mapaPriv.slice(0,300).filter(i=>i && typeof i==="object" && typeof i.id==="string" && ["pin","trilha","livre","area","texto"].includes(i.tipo)).map(i=>{
        const f=v=>Math.max(0,Math.min(1,+v||0)), tx=(v,m)=>typeof v==="string"?v.slice(0,m):"";
        const o={id:i.id.slice(0,24), mapa:(typeof i.mapa==="string"&&/^[a-z0-9-]{2,24}$/.test(i.mapa))?i.mapa:"terra-mar", tipo:i.tipo, nome:tx(i.nome,60), nota:tx(i.nota,600), cor:/^#[0-9a-f]{6}$/i.test(i.cor)?i.cor:"#d8b46a", vis:"priv", de:{id:"eu",nome:"Você"}, ts:num(i.ts,0,9e15)};
        if(i.tipo==="pin"||i.tipo==="texto"){ o.x=f(i.x); o.y=f(i.y); o.cat=["cidade","vila","porto","templo","perigo","missao","tesouro","grupo","nota"].includes(i.cat)?i.cat:"nota"; }
        else o.pts=(Array.isArray(i.pts)?i.pts:[]).slice(0,500).map(q=>[f(q&&q[0]),f(q&&q[1])]);
        return o; }).filter(o=>!o.pts||o.pts.length>=2) : s.mapaPriv,
      uiZoom: Math.max(85,Math.min(145,num(d.uiZoom, s.uiZoom, 145))),
      notas: Array.isArray(d.notas) ? d.notas.slice(0,80).map(n=>({
        titulo:txt(n&&n.titulo,"Anotação"),
        corpo:(typeof (n&&n.corpo)==="string"?n.corpo.slice(0,4000):""),
        cat: CAT_NOTA[n&&n.cat] ? n.cat : "Sessão",
        fixa: !!(n&&n.fixa), quando: (typeof (n&&n.quando)==="string") ? n.quando.slice(0,40) : "",
        img:(n && typeof n.img==="string" && /^data:image\//.test(n.img))?n.img:null,
        imgZoom:num(n&&n.imgZoom,100,400), imgRot:num(n&&n.imgRot,0,360), imgX:num(n&&n.imgX,50,100), imgY:num(n&&n.imgY,50,100)
      })) : s.notas,
      mmNos: Array.isArray(d.mmNos) ? d.mmNos.slice(0,60).map(n=>({
        texto:txt(n&&n.texto,"Ideia").slice(0,500), x:num(n&&n.x,20,100), y:num(n&&n.y,20,100),
        tag:(typeof (n&&n.tag)==="string"?n.tag.slice(0,24):""), larg:Math.max(140,Math.min(460,num(n&&n.larg,186,460))),
        cor:/^#[0-9a-f]{6}$/i.test(n&&n.cor)?n.cor:CORES_NO[0],
        img:(n && typeof n.img==="string" && /^data:image\//.test(n.img))?n.img:null,
        imgZoom:num(n&&n.imgZoom,100,400), imgRot:num(n&&n.imgRot,0,360), imgX:num(n&&n.imgX,50,100), imgY:num(n&&n.imgY,50,100)
      })) : s.mmNos,
      mmLinks: Array.isArray(d.mmLinks) ? d.mmLinks.slice(0,200).filter(l=>l&&Number.isFinite(+l.a)&&Number.isFinite(+l.b)).map(l=>({a:+l.a,b:+l.b})) : s.mmLinks,
      mmDesenho: (typeof d.mmDesenho==="string" && /^data:image\//.test(d.mmDesenho)) ? d.mmDesenho : (window.__terramarExato ? null : s.mmDesenho),
      quadros: Array.isArray(d.quadros) && d.quadros.length ? d.quadros.slice(0,12).map((q,i)=>({
        id:num(q&&q.id,i+1,999), nome:txt(q&&q.nome,"Quadro "+(i+1)).slice(0,40),
        cor:/^#[0-9a-f]{6}$/i.test(q&&q.cor)?q.cor:CORES_NO[i%CORES_NO.length],
        nos:Array.isArray(q&&q.nos)?q.nos:[], links:Array.isArray(q&&q.links)?q.links:[],
        desenho:(q && typeof q.desenho==="string" && /^data:image\//.test(q.desenho))?q.desenho:null
      })) : s.quadros,
      quadroAtivo: num(d.quadroAtivo, s.quadroAtivo, 999),
      aliados: Array.isArray(d.aliados) ? d.aliados.slice(0,40).map(a=>({
        nome:txt(a&&a.nome,"Aliado"), desc:txtN(a&&a.desc,"",600),
        categoria: CATEGORIAS[a&&a.categoria] ? a.categoria : "Comum",
        passivaNome:txt(a&&a.passivaNome,"Passiva"), passivaDesc:txtN(a&&a.passivaDesc,"",400),
        habNome:txt(a&&a.habNome,"Habilidade"), habDesc:txtN(a&&a.habDesc,"",400),
        img:(a && typeof a.img==="string" && /^data:image\//.test(a.img))?a.img:null,
        imgZoom:num(a&&a.imgZoom,100,400), imgRot:num(a&&a.imgRot,0,360), imgX:num(a&&a.imgX,50,100), imgY:num(a&&a.imgY,50,100)
      })) : s.aliados,
      tab: manterVista ? this.state.tab : "identidade"
    });
    // A ficha pode vir salva noutra aparência: a trilha acompanha o tema
    // restaurado, que não passa por trocarTema.
    this.cruzarTrilha(TEMAS[d.tema] ? d.tema : "terramar");
    if(!manterVista) requestAnimationFrame(()=>this.syncFields());
    return true;
  }
  // Curva de nível: cada nível custa mais que o anterior (28 · n^1,2 acumulado),
  // então os primeiros vêm rápido e os altos viram conquista.
  custoNivel(n){ return Math.round(28 * Math.pow(n, 1.2)); }
  nivelDe(poderBruto){
    // 150 é o poder de uma ficha em branco (5 atributos em 10, ×3) — descontado
    // para que um personagem novo comece de fato no nível 1.
    const poder = Math.max(0, poderBruto - 150);
    let n = 1, base = 0, prox = this.custoNivel(1);
    while(n < 60 && poder >= prox){ base = prox; n++; prox += this.custoNivel(n); }
    const faixa = Math.max(1, prox - base);
    return {nivel:n, base, alvo:prox, falta:Math.max(0, prox-poder),
      pct: n>=60 ? "100%" : Math.max(0, Math.min(100, Math.round((poder-base)/faixa*100)))+"%"};
  }
  // st: o estado da ficha aberta (padrão) ou uma ficha guardada na estante
  poderParts(st){
    const s = st || this.state, n = v => (+v || 0);
    const attrSum = Object.values(s.attrs||{}).reduce((a,b)=>a+n(b),0);
    const equip = (s.equip||[]).reduce((a,e)=> a + n(e.dano) + n(e.pa) + n(e.slots)*3 + (STATUS_KEY[e.stAlvo]?n(e.stBonus):0) + ((e.atAlvo && e.atAlvo!=="—")?n(e.atBonus):0), 0);
    const habs = (s.habs||[]).length*10;
    const treino = Object.values(s.treino||{}).reduce((a,b)=>a+n(b),0)*5;
    return {attrSum, equip, habs, treino, total: attrSum*3 + equip*2 + habs + treino};
  }
  // 5.6.5: nível e poder dos cartões da estante acompanham a ficha (antes ficavam no 1 / 0 da criação).
  // O herói aberto usa a ficha viva; os outros, a ficha guardada (lida uma vez por versão guardada).
  resumoEstante(){
    const s = this.state; if(!s.heroes || !s.heroes.length) return null;
    const mem = this._resumoMem || (this._resumoMem = new Map());
    let muda = null;
    s.heroes.forEach((h,i)=>{
      let poder;
      if(s.heroiAtual && h.id===s.heroiAtual) poder = this.poderParts().total;
      else if(h.ficha){
        if(!mem.has(h.ficha)){ let v = null; try{ v = this.poderParts(JSON.parse(h.ficha)).total; }catch(e){} if(mem.size>40) mem.clear(); mem.set(h.ficha, v); }
        poder = mem.get(h.ficha);
      }
      if(poder===null || poder===undefined) return;
      const nivel = this.nivelDe(poder).nivel;
      if(h.nivel!==nivel || h.poder!==poder){ if(!muda) muda = {}; muda[i] = {nivel, poder}; }
    });
    return muda;
  }
  danoTotal(t){
    const b = this.state.dano[t.key].base + (this.bonusDanoEquip()[t.key]||0);
    const mult = this.state.bonusTipo ? t.mult : 1;
    return Math.round(b*mult);
  }

