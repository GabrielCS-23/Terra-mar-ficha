  rnd(faces){
    try{ const b=new Uint32Array(1); const lim=Math.floor(4294967296/faces)*faces;
      let v; do{ crypto.getRandomValues(b); v=b[0]; }while(v>=lim); return (v%faces)+1;
    }catch(e){ return Math.floor(Math.random()*faces)+1; }
  }
  // destaque = aviso central e maior, para ações que o jogador não pode perder de vista.
  // Sorteio que respeita vantagem/desvantagem: rola duas vezes e fica com o maior (ou o menor).
  rndV(faces){
    const modo = this.state.modoD20||"normal";
    const a = this.rnd(faces);
    if(modo==="normal") return a;
    const b = this.rnd(faces);
    const fica = modo==="vantagem" ? Math.max(a,b) : Math.min(a,b);
    const iFica = (a===fica) ? 0 : 1;
    (this._pares = this._pares||[]).push({t:Date.now(), p:[a,b].map((n,k)=>({valor:n, escolhido:k===iFica, modo:modo}))});
    return fica;
  }
  say(msg, destaque){
    clearTimeout(this._t);
    this.setState({toast:msg, toastForte:!!destaque});
    this._t=setTimeout(()=>this.setState({toast:null, toastForte:false}), destaque?4200:2600);
  }
  logRoll(txt,total,cor){
    const hora = new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
    this.setState(s=>({log:[{hora,txt,total,cor},...s.log].slice(0,14)}));
  }
  showRoll(o){
    const _md = this.state.modoD20||"normal";
    if(_md!=="normal" && o){
      if(o.label && !/vantagem|desvantagem/i.test(o.label)) o = Object.assign({}, o, {label:o.label+" · "+_md});
      if(!o.par){
        const _ag = Date.now(), _ps = (this._pares||[]).filter(x=>_ag-x.t<2000);
        if(_ps.length) o = Object.assign({}, o, {par:_ps.slice(0,6).reduce((a,x)=>a.concat(x.p),[])});
      }
    }
    this._pares = [];
    clearTimeout(this._r);
    this.setState({roll:o});
    try{ if(window.__terramarClima) window.__terramarClima.aoRolar(o); }catch(e){}
    try{ if(window.__terramarRolagem) window.__terramarRolagem(o); }catch(e){}
    this.logRoll(o.label+" "+(o.detail||""), o.total, o.cor||"var(--c53)");
    this._r = setTimeout(()=>this.setState({roll:null}), 3200);
  }
  testeAtributo(k, rotulo){
    const s = this.state;
    const ok = k && Object.prototype.hasOwnProperty.call(s.attrs||{}, k);
    const mod = ok ? Math.floor(s.attrs[k]/5) + ((this.bonusAtEquip()||{})[k]||0) : 0;
    return this.rollNamed(rotulo || ("Teste de "+(ok?k:"d20")), 20, mod);
  }
  rollNamed(label,faces,bonus){
    // Em d20, vantagem e desvantagem rolam dois e ficam com um deles. Os dois
    // seguem para o cartão: o escolhido em destaque, o descartado riscado — a
    // mesa vê a regra acontecer, não só o resultado.
    const modo = this.state.modoD20||"normal";
    let v = this.rnd(faces), par = null;
    if(modo!=="normal"){
      const a = v, b = this.rnd(faces);
      const fica = modo==="vantagem" ? Math.max(a,b) : Math.min(a,b);
      // Em empate vale o primeiro.
      const iFica = (a===fica) ? 0 : 1;
      par = [a,b].map((n,k)=>({valor:n, escolhido:k===iFica, modo:modo}));
      v = fica;
      label = label+" · "+(modo==="vantagem"?"vantagem":"desvantagem");
    }
    const total = v+(bonus||0);
    let ver="Resultado", cor="var(--c53)";
    if(faces===20){
      if(v===1){ if(this.state.semFalhaCrit){ver="Falha";cor="#a4566a";} else {ver="Falha extrema";cor="#8a2334";} }
      else if(v===2){ver="Falha";cor="#a4566a";}
      else if(v===19){ver="Sucesso";cor="#256b33";}
      else if(v===20){ if(this.state.semCrit){ver="Sucesso";cor="#256b33";} else {ver="Sucesso extremo";cor="#1f7a33";} }
      else ver="Neutro";
    }
    const rotulo = par
      ? (par.map(p=>p.valor).join(" e ")+" — fica o "+(modo==="vantagem"?"maior":"menor")+(bonus?(" + "+bonus):""))
      : (bonus?("d"+faces+" "+v+" + "+bonus):("d"+faces+" "+v));
    this.showRoll({label, total, detail:rotulo, veredito:ver, cor, par:par, faces, nat:v});
    return {total, nat:v, veredito:ver};
  }
  // Mestre vendo a ficha de um jogador volta à própria antes de criar/abrir heróis da estante; jogador online guarda uma versão antes de recomeçar.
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
    const f = s.dano[t.key].dado.match(/^\s*(\d{0,2})d(\d{1,4})\s*([+-]\s*\d{1,4})?\s*$/i);
    if(!f){ this.say("Defina o dado deste tipo (ex.: 2d8+4) para atacar."); return; }
    const n=Math.min(20,Math.max(1,parseInt(f[1]||"1")));
    const faces=Math.min(1000,Math.max(2,parseInt(f[2])));
    const bonus=Math.max(-999,Math.min(999,parseInt((f[3]||"0").replace(/\s/g,""))||0));
    const partes=[]; let soma=0;
    for(let k=0;k<n;k++){ const v=this.rndV(faces); soma+=v; partes.push(v); }
    const fracasso = !this.state.semFalhaCrit && partes.every(v=>v===1), critico = !this.state.semCrit && partes.every(v=>v===faces);
    const detalhe = s.dano[t.key].dado+" ("+partes.join(" + ")+(bonus?(bonus>0?" +"+bonus:" "+bonus):"")+")";
    const base=this.danoTotal(t);
    const mult = critico ? 2 : (fracasso ? 0.5 : 1);
    const total=Math.round((base+soma+bonus)*mult);
    this.showRoll({label:t.label, total,
      detail:base+" + "+detalhe+(critico?" · dobrado":(fracasso?" · metade":"")),
      veredito: critico?"Crítico — dano dobrado":(fracasso?"De raspão — metade do dano":"Acerto"),
      cor: critico?"#1f7a33":(fracasso?"#a34a15":"var(--c53)"), faces, dados:partes, crit:critico, falha:fracasso});
  }
  desvioTxt(){ const s = this.state; return s.desvioManual || s.desvioSorteado || (RACAS[s.raca]||{}).desv || "1d8"; }
  danoResumo(){ return DANO_TIPOS.map(t=>({key:t.key, label:t.label, total:this.danoTotal(t), dado:this.state.dano[t.key].dado, mult: t.mult===1 ? "" : (this.state.bonusTipo ? t.multTxt : t.multTxt+" off")})); }
  rolarDesvioRapido(){
    const s = this.state;
    const txt = s.desvioManual || s.desvioSorteado || (RACAS[s.raca]||{}).desv || "1d8";
    const m = String(txt).match(/(\d*)d(\d+)/i);
    const faces = m ? Math.max(2, parseInt(m[2])) : 8;
    const v = this.rndV(faces), falhou = v <= 4, perfeito = v === faces;
    this.showRoll({ label:"Teste de desvio", total:v,
      detail: txt+" · "+(falhou ? "4 ou menos não escapa" : "5 ou mais escapa"),
      veredito: falhou ? "Falhou — o golpe acerta" : (perfeito ? "Esquiva perfeita" : "Desviou"),
      cor: falhou ? "#8a2334" : (perfeito ? "#1f7a33" : "#256b33"), faces, nat:v, crit:perfeito });
  }
  rollFormulaStr(str){
    const m = String(str||"").trim().slice(0,24).match(/^(\d{0,2})d(\d{1,4})\s*([+-]\s*\d{1,4})?$/i);
    if(!m){ this.say("Fórmula inválida — use 2d8+5, 1d20, 3d10-2..."); return; }
    const n = Math.min(20, Math.max(1, parseInt(m[1]||"1")));
    const f = Math.min(1000, Math.max(2, parseInt(m[2])));
    const b = Math.max(-999, Math.min(999, parseInt((m[3]||"0").replace(/\s/g,""))||0));
    // Vantagem e desvantagem valem também aqui: cada dado da fórmula é rolado
    // duas vezes e fica o maior (ou o menor). Com um dado só, o par aparece no
    // cartão; com vários, o detalhe mostra cada disputa.
    const modo = this.state.modoD20||"normal";
    let soma=0, parts=[], par=null, disputas=[];
    for(let i=0;i<n;i++){
      let v = this.rnd(f);
      if(modo!=="normal"){
        const a = v, c = this.rnd(f);
        const fica = modo==="vantagem" ? Math.max(a,c) : Math.min(a,c);
        const iFica = (a===fica) ? 0 : 1;
        disputas.push([a,c].map((x,k)=>({valor:x, escolhido:k===iFica, modo:modo})));
        v = fica;
      }
      soma+=v; parts.push(v);
    }
    if(modo!=="normal") par = disputas.slice(0,6).reduce((a,d)=>a.concat(d),[]);
    const total = soma+b;
    const sufixo = b ? (b>0?" +"+b:" "+b) : "";
    const corpo = modo==="normal"
      ? parts.join(" · ")
      : disputas.map(d=>d.map(x=>x.valor).join("/")).join(" · ")+" — fica o "+(modo==="vantagem"?"maior":"menor");
    this.showRoll({
      label: n+"d"+f+(b?(b>0?"+"+b:b):"")+(modo==="normal"?"":(" · "+(modo==="vantagem"?"vantagem":"desvantagem"))),
      total, detail: corpo+sufixo, veredito:"Rolagem da mesa", cor:"#1f5f80", par:par, faces:f, dados:parts});
  }

  // Conjura uma habilidade (ou aplica uma passiva): rola a fórmula escrita no
  // campo DANO e soma o dano total que o personagem já tem no tipo escolhido —
  // o mesmo número que a aba Combate mostra, com multiplicador e equipamento.
  // Avançar o tempo: o turno desconta uma das recargas por turno; o dia devolve
  // tudo o que é de turno e desconta as diárias; a semana desconta as semanais e
  // devolve o resto. O novo estado é calculado antes do setState, para que o
  // aviso conte o que de fato mudou.
  passarTempo(unidade, rotulo, quieto){
    if(!rotulo){ const __cl = window.__terramarCliente; if(__cl && __cl.estado==="online"){ this.say("Na mesa online, quem passa o tempo é o mestre — as habilidades recarregam sozinhas quando ele passar o turno.", true); return null; } }
    const ordem = {turno:0, dia:1, semana:2};
    let voltaram = 0, pendentes = 0;
    const habs = (this._habsPend || this.state.habs || []).map(h=>{
      const rec = recargaDe(h.turno);
      if(rec.tipo === "livre" || !(h.cd > 0)) return h;
      let cd = h.cd, cdd = h.cdd||0;
      if(ordem[rec.tipo] < ordem[unidade]) { cd = 0; cdd = 0; }
      else if(rec.tipo === "semana" && unidade === "semana"){
        const dias = Math.max(0, (cd*7 - cdd) - 7);
        cd = Math.ceil(dias/7); cdd = cd ? (cd*7 - dias) : 0;
      }
      else if(rec.tipo === unidade) { cd = Math.max(0, cd - 1); cdd = 0; }
      // Uma semanal também anda com os dias: cada dia rói um sétimo da espera,
      // e sete dias fecham uma semana. Assim dá para acompanhar o quanto falta
      // em vez de esperar o salto inteiro.
      else if(rec.tipo === "semana" && unidade === "dia"){
        cdd += 1;
        if(cdd >= 7){ cdd = 0; cd = Math.max(0, cd - 1); }
      }
      if(cd === 0) voltaram++; else pendentes++;
      return (cd === h.cd && cdd === (h.cdd||0)) ? h : {...h, cd:cd, cdd:cdd};
    });
    this._habsPend = habs;
    this.setState({habs:habs}, ()=>{ if(this._habsPend===habs) this._habsPend = null; });
    if(quieto) return {voltaram, pendentes};
    const nomes = {turno:"Turno encerrado", dia:"Um novo dia", semana:"Uma nova semana"};
    this.say((rotulo ? rotulo+" (mestre)" : nomes[unidade])+(voltaram ? (" — "+voltaram+(voltaram===1?" habilidade pronta":" habilidades prontas")+".")
      : pendentes ? (" — ainda há "+pendentes+" recarregando.") : " — nada em recarga."));
  }
  // Caixa de seleção no estilo da ficha, com grupos de chips (recarga, nível…)
  montarGrade(id, grupos){
    const base = this.montarDrop(id, "", {}, {}, ()=>{});
    return {...base, grupos: grupos.map(g=>({nome:g.nome, itens:g.itens.map(c=>({
      txt:c.txt, rotulo:c.rotulo||c.txt,
      fundo: c.ativo ? "linear-gradient(180deg,var(--c3),var(--c53))" : "linear-gradient(180deg,var(--c91),var(--c92))",
      cor: c.ativo ? "#fff" : "var(--c67)",
      escolher: ev=>{ if(ev&&ev.stopPropagation) ev.stopPropagation(); this.setState({aberto:null}); c.aplicar(); }
    }))}))};
  }
  rolarFormula(txt){
    const s = String(txt||"").trim();
    const k = s.match(/^\d{1,4}$/);
    if(k){ const v = parseInt(k[0]); return {total:v, det:String(v)}; }
    const m = s.match(/^(\d{0,2})d(\d{1,4})\s*([+-]\s*\d{1,4})?$/i);
    if(!m) return null;
    const n = Math.min(20, Math.max(1, parseInt(m[1]||"1")));
    const f = Math.min(1000, Math.max(2, parseInt(m[2])));
    const b = Math.max(-999, Math.min(999, parseInt((m[3]||"0").replace(/\s/g,""))||0));
    const partes = []; let soma = 0;
    for(let i=0;i<n;i++){ const v=this.rndV(f); soma+=v; partes.push(v); }
    return {total: Math.max(0, soma+b), det: n+"d"+f+" ("+partes.join(" + ")+")"+(b ? (b>0 ? " + "+b : " − "+Math.abs(b)) : "")};
  }
  // Rola a cura de PV e a recuperação de PA da habilidade (sem aplicar)
  rolarCuras(h){
    const k = h.danoTipo==="PV" ? "PV" : h.danoTipo==="PA" ? "PA" : null; if(!k) return [];
    const r = this.rolarFormula(h.dano); return r ? [{alvo:k, total:r.total, ganho:r.total, det:r.det}] : [];
  }
  // Aplica nas próprias barras, sem passar do máximo
  aplicarCura(h){
    const s = this.state, patch = {}, out = this.rolarCuras(h);
    out.forEach(c=>{
      const atual = c.alvo==="PV" ? s.pv : s.pa;
      const teto = c.alvo==="PV" ? s.pvMax : (s.paMax + this.bonusPaEquip());
      const novo = Math.max(atual, Math.min(teto, atual + c.total));
      patch[c.alvo==="PV"?"pv":"pa"] = novo; c.ganho = novo-atual;
    });
    if(out.length) this.setState(patch);
    return out;
  }
  // Habilidade com alvo: manda cura, PA e efeito para a mesa (um aliado escolhido ou todos)
  enviarEfeitoHab(h, curas, modo){
    const pv = (curas.find(c=>c.alvo==="PV")||{}).total||0, pa = (curas.find(c=>c.alvo==="PA")||{}).total||0;
    const envia = alvos=>{ if(alvos) window.__terramarEnviarEfeito({ hab:h.nome, pv, pa, tipo:"", lv:1, alvos }); };
    window.__terramarEscolherAlvo(envia, parseInt(modo,10)||1);
  }
  rolarDreno(h,total){
    const d = h && h.dreno; if(!d || d==="—" || !(total>0)) return [];
    const pct = Math.max(1, Math.min(100, h.drenoPct||100)), q = Math.max(0, Math.floor(total*pct/100));
    if(!q) return [];
    return (d==="PV+PA" ? ["PV","PA"] : [d]).map(a=>({alvo:a, total:q, ganho:q, det:total+" × "+pct+"%"}));
  }
  aplicarCurasLista(out){
    const s = this.state, patch = {};
    out.forEach(c=>{
      const atual = c.alvo==="PV" ? s.pv : s.pa, teto = c.alvo==="PV" ? s.pvMax : (s.paMax + this.bonusPaEquip());
      const novo = Math.max(atual, Math.min(teto, atual + c.total));
      patch[c.alvo==="PV"?"pv":"pa"] = novo; c.ganho = novo-atual;
    });
    if(out.length) this.setState(patch);
    return out;
  }
  // Mesma rolagem do dano: parte dele volta como PV/PA para si ou para os aliados escolhidos.
  aplicarDreno(h,total,remoto,modoAlvo){
    const dr = this.rolarDreno(h,total); if(!dr.length) return "";
    if(remoto){ this.enviarEfeitoHab(h, dr, modoAlvo); return "Recuperação "+dr.map(c=>c.alvo+" +"+c.total).join(" e ")+" → "+(parseInt(modoAlvo,10)+(modoAlvo==="1"?" aliado":" aliados")); }
    this.aplicarCurasLista(dr);
    return "Recupera "+dr.map(c=>c.alvo+" +"+c.ganho+(c.ganho<c.total?" (até o máximo)":"")).join(" e ")+" ("+dr[0].det+")";
  }
  conjurarHab(h, idx){
    const nome = h.nome || "Habilidade";
    const rec = recargaDe(h.turno);
    // Passivas estão sempre em vigor; ativas com recarga pendente não saem.
    if(!h.passiva && rec.tipo !== "livre"){
      const resta = Math.max(0, h.cd||0);
      if(resta > 0){
        const r = RELOGIO[rec.tipo];
        this.say(nome+" ainda está recarregando — faltam "+resta+" "+(resta===1?r.um:r.muitos)+".");
        return;
      }
      if(idx !== undefined && idx !== null){
        this.setState(st=>({habs: st.habs.map((v,x)=> x===idx ? {...v, cd: rec.n, cdd: 0} : v)}));
      }
    }
    const modoAlvo = h.alvo || "si";
    const ehC = h.danoTipo==="PV" || h.danoTipo==="PA", temDr = !!(h.dreno && h.dreno!=="—");
    const remoto = modoAlvo!=="si" && window.__terramarPodeAlvo && window.__terramarPodeAlvo() && (ehC || temDr);
    let curas;
    if(remoto && ehC){ curas = this.rolarCuras(h); this.enviarEfeitoHab(h, curas, modoAlvo); }
    else if(remoto){ curas = []; }
    else curas = this.aplicarCura(h);
    const linhaCura = curas.map(c=>"Cura "+c.alvo+": "+c.det+" = "+c.total+(!remoto && c.ganho<c.total?" (+"+c.ganho+", até o máximo)":"")).join(" · ")
      + (remoto && curas.length ? " · → "+(parseInt(modoAlvo,10)+(modoAlvo==="1"?" aliado":" aliados")) : "");
    if(curas.length){
      const c0 = curas[0];
      this.showRoll({label:nome+" · "+(c0.alvo==="PV"?"Cura de PV":"Recuperação de PA"), total:c0.total,
        detail:linhaCura, veredito: remoto?"Enviado à mesa":"Recuperação aplicada", cor:c0.alvo==="PV"?"#1f7a4f":"#1f5f80"});
      return;
    }
    const tipo = DANO_TIPOS.find(x=>x.key===DANO_KEY[h.danoTipo]);
    const somaTipo = tipo ? this.danoTotal(tipo) : 0;
    const m = String(h.dano||"").trim().match(/^(\d{0,2})d(\d{1,4})\s*([+-]\s*\d{1,4})?$/i);
    const fecho = h.passiva ? "Passiva aplicada" : "Habilidade conjurada";
    if(!m){
      if((curas.length || h.efTipo) && !tipo){
        this.showRoll({label:nome+" · "+curas.map(c=>c.alvo).join(" + "), total:curas.reduce((a,c)=>a+c.total,0),
          detail:linhaCura, veredito:remoto?"Enviado à mesa":"Recuperação aplicada", cor:"#1f7a4f"});
        return;
      }
      // Sem dado próprio a habilidade ainda entrega o dano do tipo escolhido.
      if(tipo){
        const linhaDr0 = this.aplicarDreno(h, somaTipo, remoto, modoAlvo);
        this.showRoll({label:nome+" · "+tipo.label, total:somaTipo,
          detail:"sem dado na habilidade · "+somaTipo+" de dano "+tipo.label.toLowerCase()+(linhaCura?" · "+linhaCura:"")+(linhaDr0?" · "+linhaDr0:""),
          veredito:fecho, cor:"#1f5f80"});
        return;
      }
      this.say(nome+(h.passiva?" aplicada.":" ativada.")+" Escreva a fórmula no campo DANO (ex.: 2d8+3) ou escolha um tipo para rolar.");
      return;
    }
    const n = Math.min(20, Math.max(1, parseInt(m[1]||"1")));
    const f = Math.min(1000, Math.max(2, parseInt(m[2])));
    const b = Math.max(-999, Math.min(999, parseInt((m[3]||"0").replace(/\s/g,""))||0));
    const partes = [];
    let soma = 0;
    for(let i=0;i<n;i++){ const v=this.rndV(f); soma+=v; partes.push(v); }
    const critico = !this.state.semCrit && partes.every(v=>v===f);
    const bruto = soma + b + somaTipo;
    const total = critico ? bruto*2 : bruto;
    const detalhe = n+"d"+f+" ("+partes.join(" + ")+")"
      + (b ? (b>0 ? " + "+b : " − "+Math.abs(b)) : "")
      + (somaTipo ? (" + "+somaTipo+" "+tipo.label.toLowerCase()) : "")
      + (critico ? " · crítico ×2" : "")
      + (linhaCura ? " · "+linhaCura : "");
    const linhaDr = this.aplicarDreno(h, total, remoto, modoAlvo);
    this.showRoll({label:nome+(tipo?(" · "+tipo.label):""), total, detail:detalhe+(linhaDr?" · "+linhaDr:""),
      veredito: critico ? "Crítico!" : (linhaDr ? fecho+" · com recuperação" : fecho), cor: critico ? "#8a2334" : "#1f5f80"});
  }
