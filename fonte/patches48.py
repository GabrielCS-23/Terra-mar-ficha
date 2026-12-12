# v4.8: atributos em 0, interruptores de crítico, dreno nas habilidades
import re as _re
troca('_versao:7, _app:"4.7.0",','_versao:7, _app:"5.1.0",')
troca('Versão 4.7 · Edição Áurea','Versão 4.8 · Edição Áurea')

# ---- 1) atributos começam em 0 (a raça e a origem somam por cima)
_a10='{"Força":10,"Destreza":10,"Inteligência":10,"Percepção":10,"Carisma":10}'
_a00='{"Força":0,"Destreza":0,"Inteligência":0,"Percepção":0,"Carisma":0}'
assert t.count(_a10)>=5,t.count(_a10)
t=t.replace(_a10,_a00)
troca('Object.values(s.attrs).some(v=>v!==10)','Object.values(s.attrs).some(v=>v!==0)')

# ---- 2) falha crítica / crítico podem ser desligados (itens que anulam o efeito)
troca('modoD20:"normal",','modoD20:"normal", semFalhaCrit:false, semCrit:false,')
troca('      attrs:s.attrs, st:s.st,','      semFalhaCrit:!!s.semFalhaCrit, semCrit:!!s.semCrit,\n      attrs:s.attrs, st:s.st,')
troca('      mapaGrade: num(d.mapaGrade, s.mapaGrade, 100),\n      fog:','      mapaGrade: num(d.mapaGrade, s.mapaGrade, 100),\n      semFalhaCrit: typeof d.semFalhaCrit==="boolean" ? d.semFalhaCrit : s.semFalhaCrit,\n      semCrit: typeof d.semCrit==="boolean" ? d.semCrit : s.semCrit,\n      fog:')
troca('''      if(v===1){ver="Falha extrema";cor="#8a2334";}
      else if(v===2){ver="Falha";cor="#a4566a";}
      else if(v===19){ver="Sucesso";cor="#256b33";}
      else if(v===20){ver="Sucesso extremo";cor="#1f7a33";}''','''      if(v===1){ if(this.state.semFalhaCrit){ver="Falha";cor="#a4566a";} else {ver="Falha extrema";cor="#8a2334";} }
      else if(v===2){ver="Falha";cor="#a4566a";}
      else if(v===19){ver="Sucesso";cor="#256b33";}
      else if(v===20){ if(this.state.semCrit){ver="Sucesso";cor="#256b33";} else {ver="Sucesso extremo";cor="#1f7a33";} }''')
troca('const fracasso = partes.every(v=>v===1), critico = partes.every(v=>v===faces);','const fracasso = !this.state.semFalhaCrit && partes.every(v=>v===1), critico = !this.state.semCrit && partes.every(v=>v===faces);')
troca('          const fracasso = partes.every(v=>v===1);\n          const critico = partes.every(v=>v===faces);','          const fracasso = !this.state.semFalhaCrit && partes.every(v=>v===1);\n          const critico = !this.state.semCrit && partes.every(v=>v===faces);')
troca('const critico = partes.every(v=>v===f);','const critico = !this.state.semCrit && partes.every(v=>v===f);')
troca('      modoD20: s.modoD20||"normal",\n','''      modoD20: s.modoD20||"normal",
      critChips: [
        {nome:"Falha crítica", on:!s.semFalhaCrit, tip:"Desligue se um item anula a falha crítica: o 1 no d20 vira só 'Falha' e dados todos em 1 não cortam o dano", set:()=>{ const v=!this.state.semFalhaCrit; this.setState({semFalhaCrit:v}); this.say("Falha crítica "+(v?"desligada":"ligada")); }},
        {nome:"Crítico", on:!s.semCrit, tip:"Desligue se um item anula o crítico: o 20 no d20 vira só 'Sucesso' e dados todos no máximo não dobram o dano", set:()=>{ const v=!this.state.semCrit; this.setState({semCrit:v}); this.say("Crítico "+(v?"desligado":"ligado")); }}
      ].map(c=>({nome:c.nome+(c.on?" · ligada":" · desligada").replace("ligada",c.nome==="Crítico"?"ligado":"ligada").replace("desligada",c.nome==="Crítico"?"desligado":"desligada"), tip:c.tip, usar:c.set,
        fundo:c.on?"linear-gradient(180deg,var(--c91),var(--c92))":"linear-gradient(180deg,rgba(192,69,90,.22),rgba(192,69,90,.1))",
        cor:c.on?"var(--c67)":"#8a2334"})),
''')
troca('''                <span style="flex:1"></span>
                <sc-if value="{{ temLog }}">''','''                <span style="display:flex;align-items:stretch;border:1px solid var(--c69)">
                  <sc-for list="{{ critChips }}" as="m" hint-placeholder-count="2">
                    <button sc-camel-on-click="{{ m.usar }}" title="{{ m.tip }}" aria-label="{{ m.nome }}" style="all:unset;cursor:pointer;padding:7px 13px;background:{{ m.fundo }};border-left:1px solid var(--c69);color:{{ m.cor }};font-size:10.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;transition:background .25s,color .25s">{{ m.nome }}</button>
                  </sc-for>
                </span>
                <span style="flex:1"></span>
                <sc-if value="{{ temLog }}">''')

# ---- 3) dreno: dano e recuperação (PV/PA) na mesma rolagem
troca('        danoTipo: HAB_TIPO_INFO[h&&h.danoTipo] ? h.danoTipo : "—",\n        img: (h && typeof h.img==="string"','        danoTipo: HAB_TIPO_INFO[h&&h.danoTipo] ? h.danoTipo : "—",\n        dreno: ["PV","PA","PV+PA"].includes(h&&h.dreno) ? h.dreno : "—", drenoPct: [25,50,75,100].includes(+(h&&h.drenoPct)) ? +h.drenoPct : 100,\n        img: (h && typeof h.img==="string"')
troca('  conjurarHab(h, idx){','''  rolarDreno(h,total){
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
  conjurarHab(h, idx){''')
troca('''    const remoto = modoAlvo!=="si" && window.__terramarPodeAlvo && window.__terramarPodeAlvo();
    let curas;
    if(remoto){ curas = this.rolarCuras(h); this.enviarEfeitoHab(h, curas, modoAlvo); }
    else curas = this.aplicarCura(h);''','''    const ehC = h.danoTipo==="PV" || h.danoTipo==="PA", temDr = !!(h.dreno && h.dreno!=="—");
    const remoto = modoAlvo!=="si" && window.__terramarPodeAlvo && window.__terramarPodeAlvo() && (ehC || temDr);
    let curas;
    if(remoto && ehC){ curas = this.rolarCuras(h); this.enviarEfeitoHab(h, curas, modoAlvo); }
    else if(remoto){ curas = []; }
    else curas = this.aplicarCura(h);''')
troca('(remoto ? (curas.length?" · ":"")+"→ "+','(remoto && curas.length ? " · → "+')
troca('''      if(tipo){
        this.showRoll({label:nome+" · "+tipo.label, total:somaTipo,
          detail:"sem dado na habilidade · "+somaTipo+" de dano "+tipo.label.toLowerCase()+(linhaCura?" · "+linhaCura:""),''','''      if(tipo){
        const linhaDr0 = this.aplicarDreno(h, somaTipo, remoto, modoAlvo);
        this.showRoll({label:nome+" · "+tipo.label, total:somaTipo,
          detail:"sem dado na habilidade · "+somaTipo+" de dano "+tipo.label.toLowerCase()+(linhaCura?" · "+linhaCura:"")+(linhaDr0?" · "+linhaDr0:""),''')
troca('''    this.showRoll({label:nome+(tipo?(" · "+tipo.label):""), total, detail:detalhe,
      veredito: critico ? "Crítico!" : fecho, cor: critico ? "#8a2334" : "#1f5f80"});''','''    const linhaDr = this.aplicarDreno(h, total, remoto, modoAlvo);
    this.showRoll({label:nome+(tipo?(" · "+tipo.label):""), total, detail:detalhe+(linhaDr?" · "+linhaDr:""),
      veredito: critico ? "Crítico!" : (linhaDr ? fecho+" · com recuperação" : fecho), cor: critico ? "#8a2334" : "#1f5f80"});''')
troca('        ehCura: h.danoTipo==="PV" || h.danoTipo==="PA",','''        ehCura: h.danoTipo==="PV" || h.danoTipo==="PA",
        mostraDreno: !(h.danoTipo==="PV" || h.danoTipo==="PA") && !h.passiva,
        mostraAlvo: (h.danoTipo==="PV" || h.danoTipo==="PA") || !!(h.dreno && h.dreno!=="—"),
        drenoRotulo: (h.dreno && h.dreno!=="—") ? (h.dreno.replace("+"," e ")+" · "+(h.drenoPct||100)+"%") : "nada",
        dropDreno: this.montarGrade("habdreno-"+i, [
          {nome:"Recupera ao causar dano (a mesma rolagem, sem rolar de novo)", itens:[["—","Nada"],["PV","PV"],["PA","PA"],["PV+PA","PV e PA"]].map(([v,r])=>({txt:r, rotulo:r, ativo:(h.dreno||"—")===v, aplicar:()=>this.editHab(i,"dreno",v)}))},
          {nome:"Quanto do dano causado volta", itens:[25,50,75,100].map(p=>({txt:p+"%", rotulo:p+"%", ativo:(h.drenoPct||100)===p, aplicar:()=>this.editHab(i,"drenoPct",p)}))}]),''')
# interface: seletor de alvo também aparece com dreno; novo seletor "Recupera"
_i=t.index('<sc-if value="{{ h.ehCura }}"><div data-dropdown="{{ h.dropAlvo.id }}"')
_j=t.index('</div></sc-if>',_i)+len('</div></sc-if>')
_blk=t[_i:_j]
_dr=_blk.replace('<sc-if value="{{ h.ehCura }}">','<sc-if value="{{ h.mostraDreno }}">').replace('h.dropAlvo','h.dropDreno').replace('h.alvoRotulo','h.drenoRotulo').replace('Alvos · ','Recupera · ').replace('Quantos aliados recebem (1 a 5)','Dano que também recupera PV ou PA')
assert _dr!=_blk
_novo=_dr+'\n'+_blk.replace('<sc-if value="{{ h.ehCura }}">','<sc-if value="{{ h.mostraAlvo }}">',1)
t=t[:_i]+_novo+t[_j:]
troca('"Quem recebe a "+(h.danoTipo==="PA"?"recuperação de PA":"cura")','"Quem recebe a "+(h.danoTipo==="PA"?"recuperação de PA":(h.danoTipo==="PV"?"cura":"recuperação do dreno"))')

# ---- desempenho: uma única serialização da ficha por edição e nada de regravar o que não mudou
troca('  marcarHistorico(){\n','''  // Serializa a ficha uma vez por estado: histórico e autosave compartilham o mesmo texto.
  brutoFicha(){
    const s = this.state;
    if(this._bfS !== s){ this._bfV = JSON.stringify(this.dadosFicha()); this._bfS = s; }
    return this._bfV;
  }
  marcarHistorico(){\n''')
troca('      try{ bruto = JSON.stringify(this.dadosFicha()); }catch(e){ return; }\n      if(!this._hist) this._hist = [];','      try{ bruto = this.brutoFicha(); }catch(e){ return; }\n      if(!this._hist) this._hist = [];')
troca('        const bruto = JSON.stringify(this.dadosFicha());\n        // No desktop grava também','        const bruto = this.brutoFicha();\n        if(bruto === this._ultSalvo && !this._semEspaco && !window.__terramarAlheio) return;\n        // No desktop grava também')
troca('        if(!window.__terramarAlheio) localStorage.setItem("terramar:ficha", bruto);\n        this._semEspaco = false;','        if(!window.__terramarAlheio) localStorage.setItem("terramar:ficha", bruto);\n        this._ultSalvo = bruto; this._semEspaco = false;')
