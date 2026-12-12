# v4.6: bugs da mesa/estante, imagens inteiras, textos longos, métodos de combate rápido
# --- ver a ficha de outra pessoa NÃO acrescenta esse personagem à estante local
troca('''      heroes: this.mesclarEstante(s.heroes, d.heroes, listaClasses, num, txt, {
        nome: txt(d.nome,""), raca, classe: listaClasses.includes(d.classe)?d.classe:s.classe,
        nivel:1, poder:0, glyph:(txt(d.nome,"H")).charAt(0), cor:"var(--c3)", nacao:"ferro-porto"
      }),''','''      heroes: this.mesclarEstante(s.heroes, d.heroes, listaClasses, num, txt, window.__terramarExato ? null : {
        nome: txt(d.nome,""), raca, classe: listaClasses.includes(d.classe)?d.classe:s.classe,
        nivel:1, poder:0, glyph:(txt(d.nome,"H")).charAt(0), cor:"var(--c3)", nacao:"ferro-porto"
      }),''')
# --- textos: o saneador cortava descrições em 80 caracteres (txt) — agora cada campo tem o seu limite real
troca('    const txt = (v,fb)=> (typeof v==="string" && v.trim()) ? v.trim().slice(0,80) : fb;\n    const mapa = (obj, base, max)=>{',
      '    const txt = (v,fb)=> (typeof v==="string" && v.trim()) ? v.trim().slice(0,80) : fb;\n    const txtN = (v,fb,n)=> (typeof v==="string" && v.trim()) ? v.trim().slice(0,n) : fb;\n    const mapa = (obj, base, max)=>{')
troca('desc:txt(h&&h.desc,""), fav: !!(h&&h.fav),','desc:txtN(h&&h.desc,"",600), fav: !!(h&&h.fav),')
troca('nome:txt(i&&i.nome,"Item"), desc:txt(i&&i.desc,""),','nome:txt(i&&i.nome,"Item"), desc:txtN(i&&i.desc,"",600),')
troca('nome:txt(a&&a.nome,"Aliado"), desc:txt(a&&a.desc,"").slice(0,600),','nome:txt(a&&a.nome,"Aliado"), desc:txtN(a&&a.desc,"",600),')
troca('passivaDesc:txt(a&&a.passivaDesc,"").slice(0,400),','passivaDesc:txtN(a&&a.passivaDesc,"",400),')
troca('habDesc:txt(a&&a.habDesc,"").slice(0,400),','habDesc:txtN(a&&a.habDesc,"",400),')
# --- imagens inteiras (sem corte): a foto aparece completa e um fundo desfocado preenche as sobras; o zoom do editor continua aproximando
troca('''    return React.createElement("img",{src:url,alt:"",draggable:false,style:{
      position:"absolute",left:0,top:0,width:"100%",height:"100%",
      objectFit:"cover",objectPosition: pos || "center",
      transform: mover+"rotate("+(rot||0)+"deg) scale("+((zoom||100)/100)+")",transformOrigin:"center",
      filter:(this.state.night && this.state.tema!=="blood")?"invert(1) hue-rotate(180deg) saturate(.85) brightness(.95)":"none"
    }});''','''    const filtro = (this.state.night && this.state.tema!=="blood")?"invert(1) hue-rotate(180deg) saturate(.85) brightness(.95)":"none";
    const z = (zoom||100)/100;
    return React.createElement("div",{style:{position:"absolute",left:0,top:0,width:"100%",height:"100%",overflow:"hidden"}},
      React.createElement("img",{src:url,alt:"",draggable:false,"aria-hidden":"true",style:{
        position:"absolute",left:"-8%",top:"-8%",width:"116%",height:"116%",objectFit:"cover",filter:"blur(14px) brightness(.72)",opacity:.9,pointerEvents:"none"}}),
      React.createElement("img",{src:url,alt:"",draggable:false,style:{
        position:"absolute",left:0,top:0,width:"100%",height:"100%",
        objectFit:"contain",objectPosition:"center",
        transform: mover+"rotate("+(rot||0)+"deg) scale("+z+")",transformOrigin:"center",
        filter:filtro
      }}));''')
troca('''        width:"100%",height:"100%",objectFit:"cover",objectPosition:"50% 16%",display:"block",''','''        width:"100%",height:"100%",objectFit:"contain",objectPosition:"center",display:"block",''')
# --- estante com barra de rolagem: os cards quebram linha e a área rola
troca('''      <div style="display:flex;gap:20px;align-items:stretch">
        <sc-for list="{{ heroCards }}" as="h" hint-placeholder-count="3">''','''      <div id="tm-estante" style="display:flex;flex-wrap:wrap;justify-content:center;gap:20px;align-items:stretch;box-sizing:border-box;width:min(1260px,94vw);max-height:max(240px,calc(100vh - 440px));overflow-y:auto;overflow-x:hidden;padding:14px 16px;scrollbar-width:thin;scrollbar-color:#b98f47 rgba(10,28,45,.45)">
        <sc-for list="{{ heroCards }}" as="h" hint-placeholder-count="3">''')
# --- sair de uma ficha alheia (mestre) / guardar versão (jogador) antes de mexer na estante
troca('''      addHero: ()=>{''','''      addHero: ()=>{
        this.sairDaFichaAlheia();''')
troca('''      continuarSessao: ()=>{ this.setState({portal:false});''','''      continuarSessao: ()=>{ this.sairDaFichaAlheia(); this.setState({portal:false});''')
troca('''      abrirPortal: ()=>this.setState({portal:true}),''','''      abrirPortal: ()=>{ this.sairDaFichaAlheia(); this.setState({portal:true}); },''')
troca('''          if(this.state.editHeroes){ if(ev&&ev.stopPropagation) ev.stopPropagation(); return; }
          this.setState({portal:false, nome:h.nome,''','''          if(this.state.editHeroes){ if(ev&&ev.stopPropagation) ev.stopPropagation(); return; }
          this.sairDaFichaAlheia();
          this.setState({portal:false, nome:h.nome,''')
troca('''      novaFicha: ()=>{
        let nome =''','''      novaFicha: ()=>{
        this.sairDaFichaAlheia(true);
        let nome =''')
troca('''  rollFormulaStr(str){''','''  // Mestre vendo a ficha de um jogador volta à própria antes de criar/abrir heróis da estante; jogador online guarda uma versão antes de recomeçar.
  sairDaFichaAlheia(guardar){
    try{
      const C = window.__terramarCliente; if(!C) return;
      if(C.alvo && C.voltar) C.voltar();
      else if(guardar && C.papel==="jogador" && C.snap) C.snap();
    }catch(e){}
  }
  // Ataque do tipo de dano (usado pela aba Combate e pelo mini menu da mesa)
  atacarTipo(key){
    const s = this.state, t = DANO_TIPOS.find(x=>x.key===key); if(!t) return;
    const f = s.dano[t.key].dado.match(/^\\s*(\\d{0,2})d(\\d{1,4})\\s*([+-]\\s*\\d{1,4})?\\s*$/i);
    if(!f){ this.say("Defina o dado deste tipo (ex.: 2d8+4) para atacar."); return; }
    const n=Math.min(20,Math.max(1,parseInt(f[1]||"1")));
    const faces=Math.min(1000,Math.max(2,parseInt(f[2])));
    const bonus=Math.max(-999,Math.min(999,parseInt((f[3]||"0").replace(/\\s/g,""))||0));
    const partes=[]; let soma=0;
    for(let k=0;k<n;k++){ const v=this.rnd(faces); soma+=v; partes.push(v); }
    const fracasso = partes.every(v=>v===1), critico = partes.every(v=>v===faces);
    const detalhe = s.dano[t.key].dado+" ("+partes.join(" + ")+(bonus?(bonus>0?" +"+bonus:" "+bonus):"")+")";
    const base=this.danoTotal(t);
    const mult = critico ? 2 : (fracasso ? 0.5 : 1);
    const total=Math.round((base+soma+bonus)*mult);
    this.showRoll({label:t.label, total,
      detail:base+" + "+detalhe+(critico?" · dobrado":(fracasso?" · metade":"")),
      veredito: critico?"Crítico — dano dobrado":(fracasso?"De raspão — metade do dano":"Acerto"),
      cor: critico?"#1f7a33":(fracasso?"#a34a15":"var(--c53)")});
  }
  rolarDesvioRapido(){
    const s = this.state;
    const txt = s.desvioManual || s.desvioSorteado || (RACAS[s.raca]||{}).desv || "1d8";
    const m = String(txt).match(/(\\d*)d(\\d+)/i);
    const faces = m ? Math.max(2, parseInt(m[2])) : 8;
    const v = this.rnd(faces), falhou = v <= 4, perfeito = v === faces;
    this.showRoll({ label:"Teste de desvio", total:v,
      detail: txt+" · "+(falhou ? "4 ou menos não escapa" : "5 ou mais escapa"),
      veredito: falhou ? "Falhou — o golpe acerta" : (perfeito ? "Esquiva perfeita" : "Desviou"),
      cor: falhou ? "#8a2334" : (perfeito ? "#1f7a33" : "#256b33") });
  }
  rollFormulaStr(str){''')
# versão
troca('_versao:7, _app:"4.5.0",','_versao:7, _app:"4.6.0",')
troca('Versão 4.5 · Edição Áurea','Versão 4.6 · Edição Áurea')

# --- números aplicam o limite ao digitar: syncFields(forcar) atualiza também o campo em foco
troca('  syncFields(){\n    const s = this.state;','  syncFields(forcar){\n    const s = this.state;')
troca('if(!(k in m) || (document.activeElement===el && !window.__terramarLiberar)) return;','if(!(k in m) || (document.activeElement===el && !window.__terramarLiberar && el!==forcar)) return;')

# --- métodos de apoio ao mini menu de combate da mesa
troca('  rolarDesvioRapido(){','''  desvioTxt(){ const s = this.state; return s.desvioManual || s.desvioSorteado || (RACAS[s.raca]||{}).desv || "1d8"; }
  danoResumo(){ return DANO_TIPOS.map(t=>({key:t.key, label:t.label, total:this.danoTotal(t), dado:this.state.dano[t.key].dado, mult: t.mult===1 ? "" : (this.state.bonusTipo ? t.multTxt : t.multTxt+" off")})); }
  rolarDesvioRapido(){''')
