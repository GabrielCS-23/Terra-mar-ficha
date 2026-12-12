# v4.4 — cura/PA viram tipos de dano (PV, PA) da rolagem de DANO; alvos de 1 a 5; sem aba de efeitos nas habilidades
def sub(padrao, novo, flags=re.S):
    global t
    n = len(re.findall(padrao, t, flags)); assert n==1, ('sub', padrao[:60], n)
    t = re.sub(padrao, lambda _: novo, t, count=1, flags=flags)

# tipos de dano exclusivos de habilidade
troca('const DANO_KEY = {','''const HAB_TIPO_INFO = {...DANO_INFO,
  "PV":{glifo:"✚", tag:"Cura", desc:"A rolagem de DANO vira cura: recupera PV de você ou dos aliados escolhidos."},
  "PA":{glifo:"⛨", tag:"Recupera PA", desc:"A rolagem de DANO vira recuperação de PA de você ou dos aliados escolhidos."}};
const HAB_TIPO_COR = {...DANO_COR, "PV":"#1f7a4f", "PA":"#1f5f80"};
const DANO_KEY = {''')
troca('this.montarDrop("habdano-"+i, h.danoTipo||"—", DANO_INFO, DANO_COR, v=>this.editHab(i,"danoTipo", DANO_INFO[v]?v:"—"))','this.montarDrop("habdano-"+i, h.danoTipo||"—", HAB_TIPO_INFO, HAB_TIPO_COR, v=>this.editHab(i,"danoTipo", HAB_TIPO_INFO[v]?v:"—"))')
troca('danoTipo: DANO_INFO[h&&h.danoTipo] ? h.danoTipo : "—",\n        img: (h &&','danoTipo: HAB_TIPO_INFO[h&&h.danoTipo] ? h.danoTipo : "—",\n        img: (h &&')

# sanitizador / padrões / mapa de campos
sub(r' cura:txt\(h&&h\.cura,""\)\.slice\(0,14\), curaPA:txt\(h&&h\.curaPA,""\)\.slice\(0,14\),', '')
troca('alvo:(h&&["si","aliado","todos"].includes(h.alvo))?h.alvo:"si", efTipo:(h&&["fogo","frio","eletrico","acido","veneno","sangue"].includes(h.efTipo))?h.efTipo:"", efLv:Math.max(1,num(h&&h.efLv,1,3)),','alvo:(h&&["si","1","2","3","4","5"].includes(String(h.alvo)))?String(h.alvo):"si",')
troca('lv:1,cura:"",curaPA:"",alvo:"si",efTipo:"",efLv:1,','lv:1,alvo:"si",')
troca(' m["hab-cura-"+i]=h.cura||""; m["hab-curapa-"+i]=h.curaPA||"";','')

# marcação: sem campos de cura, sem botão de efeito; alvo só aparece em habilidade de cura/PA
for _in in ('fldCura','fldCuraPA'):
    sub(r'\s*<input type="text" data-fld="\{\{ h\.'+_in+r' \}\}"[^>]*>', '')
_ef = botao('dropEf','Efeito elemental da habilidade','Efeito · {{ h.efRotulo }}','var(--c67)',150)
assert t.count(_ef)==1; t = t.replace('\n'+_ef,'',1) if ('\n'+_ef) in t else t.replace(_ef,'',1)
_al = botao('dropAlvo','Quem recebe a habilidade','Alvo · {{ h.alvoRotulo }}','var(--c67)',150)
assert t.count(_al)==1
t = t.replace(_al, '<sc-if value="{{ h.ehCura }}">'+botao('dropAlvo','Quantos aliados recebem (1 a 5)','Alvos · {{ h.alvoRotulo }}','var(--c67)',150)+'</sc-if>',1)

# objeto da habilidade
sub(r'        alvoRotulo:.*?(?=        fldCura:"hab-cura-"\+i,)', '''        ehCura: h.danoTipo==="PV" || h.danoTipo==="PA",
        alvoRotulo: (h.alvo||"si")==="si" ? "Em si" : (h.alvo+(h.alvo==="1"?" aliado":" aliados")),
        dropAlvo: this.montarGrade("habalvo-"+i, [{nome:"Quem recebe a "+(h.danoTipo==="PA"?"recuperação de PA":"cura"), itens:[{txt:"Em si", rotulo:"Em si", ativo:(h.alvo||"si")==="si", aplicar:()=>this.editHab(i,"alvo","si")}]},
          {nome:"Aliados da mesa (escolha quais ao conjurar)", itens:[1,2,3,4,5].map(n=>({txt:String(n), rotulo:n+(n>1?" aliados":" aliado"), ativo:(h.alvo||"si")===String(n), aplicar:()=>this.editHab(i,"alvo",String(n))}))}]),
''')
sub(r'        fldCura:"hab-cura-"\+i, fldCuraPA:"hab-curapa-"\+i,\n        setCura:[^\n]*\n        setCuraPA:[^\n]*\n', '')

# lógica: a rolagem de DANO é a cura
sub(r'  rolarCuras\(h\)\{.*?\n  \}\n(?=  // Aplica nas próprias barras)', '''  rolarCuras(h){
    const k = h.danoTipo==="PV" ? "PV" : h.danoTipo==="PA" ? "PA" : null; if(!k) return [];
    const r = this.rolarFormula(h.dano); return r ? [{alvo:k, total:r.total, ganho:r.total, det:r.det}] : [];
  }
''')
troca('tipo:h.efTipo||"", lv:h.efLv||1, alvos','tipo:"", lv:1, alvos')
troca('if(modo==="todos") envia("todos"); else window.__terramarEscolherAlvo(envia);','window.__terramarEscolherAlvo(envia, parseInt(modo,10)||1);')
sub(r'\n      \+ \(h\.efTipo \? .*?: ""\);', ';')
troca('(modoAlvo==="todos"?"todos os aliados":"aliado escolhido")','(parseInt(modoAlvo,10)+(modoAlvo==="1"?" aliado":" aliados"))')
troca('const tipo = DANO_TIPOS.find(x=>x.key===DANO_KEY[h.danoTipo]);\n    const somaTipo','''if(curas.length){
      const c0 = curas[0];
      this.showRoll({label:nome+" · "+(c0.alvo==="PV"?"Cura de PV":"Recuperação de PA"), total:c0.total,
        detail:linhaCura, veredito: remoto?"Enviado à mesa":"Recuperação aplicada", cor:c0.alvo==="PV"?"#1f7a4f":"#1f5f80"});
      return;
    }
    const tipo = DANO_TIPOS.find(x=>x.key===DANO_KEY[h.danoTipo]);
    const somaTipo''')
troca('_versao:6, _app:"4.3.0",','_versao:7, _app:"4.4.0",')
troca('Versão 4.3 · Edição Áurea','Versão 4.4 · Edição Áurea')
