
# v4.3 — habilidades: alvo (si / aliado / todos) e efeito elemental
troca('''  // Cura PV e recuperação de PA da habilidade: rola e aplica nas barras, sem passar do máximo
  aplicarCura(h){
    const out = [], patch = {};
    const s = this.state;
    [["cura","PV"],["curaPA","PA"]].forEach(([campo,alvo])=>{
      const r = this.rolarFormula(h[campo]); if(!r) return;
      const atual = alvo==="PV" ? s.pv : s.pa;
      const teto = alvo==="PV" ? s.pvMax : (s.paMax + this.bonusPaEquip());
      const novo = Math.max(atual, Math.min(teto, atual + r.total));
      patch[alvo==="PV"?"pv":"pa"] = novo;
      out.push({alvo, total:r.total, ganho:novo-atual, det:r.det});
    });
    if(out.length) this.setState(patch);
    return out;
  }''','''  // Rola a cura de PV e a recuperação de PA da habilidade (sem aplicar)
  rolarCuras(h){
    const out = [];
    [["cura","PV"],["curaPA","PA"]].forEach(([campo,alvo])=>{
      const r = this.rolarFormula(h[campo]); if(r) out.push({alvo, total:r.total, ganho:r.total, det:r.det});
    });
    return out;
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
    const envia = alvos=>{ if(alvos) window.__terramarEnviarEfeito({ hab:h.nome, pv, pa, tipo:h.efTipo||"", lv:h.efLv||1, alvos }); };
    if(modo==="todos") envia("todos"); else window.__terramarEscolherAlvo(envia);
  }''')
troca('    const curas = this.aplicarCura(h);\n','''    const modoAlvo = h.alvo || "si";
    const remoto = modoAlvo!=="si" && window.__terramarPodeAlvo && window.__terramarPodeAlvo();
    let curas;
    if(remoto){ curas = this.rolarCuras(h); this.enviarEfeitoHab(h, curas, modoAlvo); }
    else curas = this.aplicarCura(h);
''')
troca('const linhaCura = curas.map(c=>"Cura "+c.alvo+": "+c.det+" = "+c.total+(c.ganho<c.total?" (+"+c.ganho+", até o máximo)":"")).join(" · ");','''const linhaCura = curas.map(c=>"Cura "+c.alvo+": "+c.det+" = "+c.total+(!remoto && c.ganho<c.total?" (+"+c.ganho+", até o máximo)":"")).join(" · ")
      + (remoto ? (curas.length?" · ":"")+"→ "+(modoAlvo==="todos"?"todos os aliados":"aliado escolhido") : "")
      + (h.efTipo ? (curas.length||remoto?" · ":"")+"Efeito: "+(({fogo:"Queimadura",frio:"Congelamento",eletrico:"Paralisia",acido:"Corrosão",veneno:"Envenenamento",sangue:"Sangramento"})[h.efTipo]||h.efTipo)+" Lv."+(h.efLv||1) : "");''')
troca('      if(curas.length && !tipo){','      if((curas.length || h.efTipo) && !tipo){')
troca('detail:linhaCura, veredito:"Recuperação aplicada"','detail:linhaCura, veredito:remoto?"Enviado à mesa":"Recuperação aplicada"')
troca('turno:normRecarga(txt(h&&h.turno,"1 TURNO")), lv:Math.max(1,num(h&&h.lv,1,5)),','turno:normRecarga(txt(h&&h.turno,"1 TURNO")), lv:Math.max(1,num(h&&h.lv,1,5)), alvo:(h&&["si","aliado","todos"].includes(h.alvo))?h.alvo:"si", efTipo:(h&&["fogo","frio","eletrico","acido","veneno","sangue"].includes(h.efTipo))?h.efTipo:"", efLv:Math.max(1,num(h&&h.efLv,1,3)),')
troca('turno:"1 TURNO",lv:1,cura:"",curaPA:"",','turno:"1 TURNO",lv:1,cura:"",curaPA:"",alvo:"si",efTipo:"",efLv:1,')
troca('        fldCura:"hab-cura-"+i,','''        alvoRotulo: ({si:"Em si",aliado:"Um aliado",todos:"Todos os aliados"})[h.alvo||"si"],
        efRotulo: h.efTipo ? (({fogo:"Fogo",frio:"Frio",eletrico:"Eletricidade",acido:"Ácido",veneno:"Veneno",sangue:"Sangramento"})[h.efTipo]+" "+(h.efLv||1)) : "Nenhum",
        dropAlvo: this.montarGrade("habalvo-"+i, [{nome:"Quem recebe a cura, o PA e o efeito", itens:[["si","Em si"],["aliado","Um aliado"],["todos","Todos os aliados"]].map(([k,n])=>({txt:n, rotulo:n, ativo:(h.alvo||"si")===k, aplicar:()=>this.editHab(i,"alvo",k)}))}]),
        dropEf: this.montarGrade("habef-"+i, [{nome:"Sem efeito", itens:[{txt:"Nenhum", ativo:!h.efTipo, aplicar:()=>this.editHab(i,"efTipo","")}]},
          ...[["fogo","Fogo"],["frio","Frio"],["eletrico","Eletricidade"],["acido","Ácido"],["veneno","Veneno"],["sangue","Sangramento"]].map(([k,n])=>({nome:n+" — aplicações (nível do efeito)", itens:[1,2,3].map(l=>({txt:String(l), rotulo:n+" "+l, ativo:h.efTipo===k&&(h.efLv||1)===l, aplicar:()=>this.setState(st=>({habs:st.habs.map((v,x)=>x===i?{...v,efTipo:k,efLv:l}:v)}))}))}))]),
        fldCura:"hab-cura-"+i,''')

_m = re.findall(r'<input type="text" data-fld="\{\{ h\.fldCuraPA \}\}"[^>]*>', t); assert len(_m)==1
_i = t.index(_m[0]) + len(_m[0])
t = t[:_i] + "\n" + botao('dropAlvo','Quem recebe a habilidade','Alvo · {{ h.alvoRotulo }}','var(--c67)',150) + "\n" + botao('dropEf','Efeito elemental da habilidade','Efeito · {{ h.efRotulo }}','var(--c67)',150) + t[_i:]
troca('_sistema:"fabulas-terra-mar", _versao:5, _app:"4.2.0",','_sistema:"fabulas-terra-mar", _versao:6, _app:"4.3.0",')
troca('Versão 4.2 · Edição Áurea','Versão 4.3 · Edição Áurea')

# ajuste: texto de ajuda do "Receber dano" não fica espremido numa coluna estreita
troca('<span style="flex:1;font-size:13px;color:var(--c94);line-height:1.5">O dano não transborda entre PA e PV.','<span style="flex:1 1 260px;min-width:220px;font-size:13px;color:var(--c94);line-height:1.5">O dano não transborda entre PA e PV.')
