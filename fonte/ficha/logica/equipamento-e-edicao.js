  bonusDanoEquip(){
    const out = {cortante:0, perfurante:0, impacto:0, magico:0};
    (this.state.equip||[]).forEach(e=>{
      const k = DANO_KEY[e.danoTipo];
      if(k && e.dano) out[k] += e.dano;
    });
    return out;
  }
  // Soma dos reforços de atributo vindos do equipamento, por atributo.
  bonusAtEquip(){
    const out = {};
    (this.state.equip||[]).forEach(e=>{
      if(!e.atAlvo || e.atAlvo==="—") return;
      out[e.atAlvo] = (out[e.atAlvo]||0) + (e.atBonus||0);
    });
    return out;
  }
  bonusPaEquip(){
    return (this.state.equip||[]).reduce((a,e)=> a + (e.pa||0), 0);
  }
  // Bônus permanentes de raça e origem — os mesmos que statusIniciais() soma na
  // criação. Ficavam invisíveis porque o nível arredonda em degraus de 20.
  bonusIntrinseco(){
    const r = RACAS[this.state.raca]||{}, o = ORIGENS[this.state.origem]||{};
    const out = {};
    STATUS_DEFS.forEach(d=>{
      const v = ((r.st||{})[d.key]||0) + ((o.st||{})[d.key]||0);
      if(v) out[d.key] = v;
    });
    return out;
  }
  bonusStatus(){
    const out = {};
    (this.state.equip||[]).forEach(e=>{
      const k = STATUS_KEY[e.stAlvo];
      if(k && e.stBonus) out[k] = (out[k]||0) + e.stBonus;
    });
    return out;
  }
  crescerNo(el){
    if(!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(154, Math.max(44, el.scrollHeight)) + "px";
  }
  crescerTodosNos(){
    document.querySelectorAll('[data-fld^="mmno-"]').forEach(el=>this.crescerNo(el));
  }
  crescerEquip(){
    document.querySelectorAll('[data-fld^="eq-nome-"],[data-fld^="eq-desc-"]').forEach(el=>{
      this.ajustarAltura(el);
    });
    document.querySelectorAll('[data-fld^="item-nome-"]').forEach(el=>{
      if(el.tagName==="TEXTAREA"){ el.style.height="auto"; el.style.height=Math.max(21, Math.min(90, el.scrollHeight))+"px"; }
    });
  }
  // Ajusta um campo de texto à altura do próprio conteúdo. O nome é um título de
  // uma linha, então tem teto curto; a descrição aceita 600 caracteres numa coluna
  // estreita (~18 linhas) e, por ser overflow:hidden, precisa de teto folgado —
  // senão o excedente fica invisível e sem como alcançá-lo. Os 2px extras cobrem
  // as bordas, que o box-sizing:border-box desconta do conteúdo.
  ajustarAltura(el){
    if(!el) return;
    const desc = (el.getAttribute("data-fld")||"").indexOf("eq-desc-")===0;
    el.style.height = "auto";
    el.style.height = Math.max(desc?54:21, Math.min(desc?560:170, el.scrollHeight+2))+"px";
  }
  montarDrop(id, valor, info, cores, aplicar, aoAbrir){
    const s = this.state;
    const chaves = Object.keys(info);
    const atual = info[valor] || {tag:"", desc:"", glifo:"◇"};
    const cor = cores[valor] || "#455f73";
    return {
      id, valor, cor, glifo: atual.glifo, tag: atual.tag, desc: atual.desc,
      aberto: s.aberto===id, fechado: s.aberto!==id,
      girar: s.aberto===id ? "rotate(180deg)" : "rotate(0deg)",
      camada: s.aberto===id ? 60 : 1,
      borda: s.aberto===id ? "var(--c3)" : cor,
      brilho: s.aberto===id ? "0 0 18px rgba(216,180,106,.55)" : "inset 0 1px 0 rgba(255,255,255,.75)",
      dTop: (s.aberto===id && s.abertoCima) ? "auto" : "100%",
      dBottom: (s.aberto===id && s.abertoCima) ? "100%" : "auto",
      dMargin: (s.aberto===id && s.abertoCima) ? "0 0 4px" : "4px 0 0",
      alternar: ev=>{
        if(ev&&ev.stopPropagation) ev.stopPropagation();
        let cima = false;
        try{
          const t = ev && ev.currentTarget;
          if(t){
            const r = t.getBoundingClientRect();
            let sc = t.parentElement, limite = null;
            while(sc){
              const ov = getComputedStyle(sc).overflowY;
              if(ov==="auto"||ov==="scroll"){ limite = sc.getBoundingClientRect().bottom; break; }
              sc = sc.parentElement;
            }
            if(limite===null) limite = window.innerHeight;
            const precisa = Math.min(260, chaves.length*54) * (this.state.fit||1);
            const espacoAbaixo = limite - r.bottom;
            const espacoAcima = r.top;
            cima = espacoAbaixo < precisa && espacoAcima > espacoAbaixo;
          }
        }catch(err){}
        const vaiAbrir = this.state.aberto!==id;
        this.setState(st=>({aberto: st.aberto===id ? null : id, abertoCima: st.aberto===id ? false : cima}));
        if(vaiAbrir && aoAbrir) aoAbrir();
      },
      opcoes: chaves.map(k=>({
        nome:k, tag:info[k].tag, desc:info[k].desc, glifo:info[k].glifo,
        cor: cores[k] || "#455f73",
        fundo: k===valor ? "linear-gradient(100deg,var(--c91),var(--c92))" : "transparent",
        escolher: ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation(); this.setState({aberto:null}); aplicar(k); }
      }))
    };
  }
  editAliado(i,campo,valor){ this.setState(st=>({aliados: st.aliados.map((a,x)=> x===i?{...a,[campo]:valor}:a)})); }
  // O PA e o bônus de status do equipamento entram no POOL: ao equipar ou
  // trocar o valor, o atual sobe/desce junto — assim o bônus é consumível
  // por dano em vez de virar um piso invulnerável.
  editEquip(i,campo,valor){
    this.setState(st=>{
      const antes = st.equip[i] || {};
      const equip = st.equip.map((e,x)=> x===i?{...e,[campo]:valor}:e);
      const patch = {equip};
      // PA de equipamento entra no TOTAL (número da direita), nunca no valor atual.
      // Mas se o pool encolher (peça removida ou PA reduzido), o atual precisa
      // ser reclampado — senão a ficha exibiria um atual acima do total.
      if(campo==="pa"){
        const novoEq = equip.reduce((a,e)=> a + (e.pa||0), 0);
        patch.pa = Math.min(st.pa, st.paMax + novoEq);
      }
      // Bônus de status entra no valor ATUAL ao equipar (o dano depois pode
      // consumi-lo), sempre respeitando o teto de 100.
      if(campo==="stBonus" || campo==="stAlvo"){
        const kAntes = STATUS_KEY[antes.stAlvo], bAntes = kAntes ? (antes.stBonus||0) : 0;
        const novo = equip[i];
        const kNovo = STATUS_KEY[novo.stAlvo], bNovo = kNovo ? (novo.stBonus||0) : 0;
        if(kAntes || kNovo){
          const stt = {...st.st};
          // Devolve exatamente o que foi concedido (não o valor cheio): com o teto
          // de 100 parte do bônus pode não ter caído, e subtrair tudo roubaria pontos.
          if(kAntes) stt[kAntes] = Math.max(0, (stt[kAntes]||0) - (antes.stDado!==undefined ? antes.stDado : bAntes));
          let dado = 0;
          if(kNovo){
            const base = stt[kNovo]||0;
            stt[kNovo] = Math.min(100, base + bNovo);
            dado = stt[kNovo] - base;
          }
          patch.st = stt;
          patch.equip = equip.map((e,x)=> x===i?{...e, stDado:dado}:e);
        }
      }
      return patch;
    });
  }
  editHero(i,campo,valor){
    this.setState(st=>{
      const heroes = st.heroes.map((h,x)=>{
        if(x!==i) return h;
        const novo = {...h,[campo]:valor};
        if(campo==="nome") novo.glyph = (valor||"H").trim().charAt(0).toUpperCase();
        return novo;
      });
      const antigo = st.heroes[i];
      const patch = {heroes};
      if(campo==="nome" && st.nome===antigo.nome) patch.nome = valor;
      // a arte é guardada pelo nome: acompanha o herói renomeado, aberto ou não
      if(campo==="nome" && valor!==antigo.nome && st.portraits && st.portraits[antigo.nome] && !st.portraits[valor]){
        const p = {...st.portraits}; p[valor] = p[antigo.nome];
        if(!st.heroes.some((x,k)=>k!==i && x.nome===antigo.nome)) delete p[antigo.nome];
        patch.portraits = p;
      }
      return patch;
    });
  }
  editHab(i,campo,valor){ this.setState(st=>({habs: st.habs.map((h,x)=> x===i?{...h,[campo]:valor}:h)})); }
  editItem(i,campo,valor){ this.setState(st=>({itens: st.itens.map((it,x)=> x===i?{...it,[campo]:valor}:it)})); }
  arteToken(t){
    if(!t) return null;
    if(t.img) return t.img;
    const p = this.state.portraits;
    const chave = Object.keys(p).find(n=>n.split(" ")[0].replace(",","")===t.nome);
    return chave ? p[chave] : null;
  }
