# v4.2 — habilidades: cura PV/PA, recarga e nível em caixas de seleção
import re
def trocaRe(padrao,novo,flags=re.S):
    global t
    m=re.findall(padrao,t,flags)
    assert len(m)==1,('re nao achou/duplicado',padrao[:70],len(m))
    t=re.sub(padrao,lambda _:novo,t,count=1,flags=flags)

# A) helpers de recarga
troca('function recargaDe(texto){','''function normRecarga(texto){
  const r = recargaDe(texto);
  if(r.tipo==="livre") return "SEMPRE";
  const max = r.tipo==="dia" ? 7 : 12, n = Math.max(1, Math.min(max, r.n));
  return n+" "+({turno:"TURNO",dia:"DIA",semana:"SEMANA"}[r.tipo])+(n>1?"S":"");
}
function rotuloRecarga(texto){
  const r = recargaDe(texto);
  if(r.tipo==="livre") return "Sempre";
  const max = r.tipo==="dia" ? 7 : 12, n = Math.max(1, Math.min(max, r.n));
  return n+" "+({turno:"turno",dia:"dia",semana:"semana"}[r.tipo])+(n>1?"s":"");
}
function recargaDe(texto){''')

# B) métodos: seletor em grade, fórmula e cura
troca('  conjurarHab(h, idx){','''  // Caixa de seleção no estilo da ficha, com grupos de chips (recarga, nível…)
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
    const k = s.match(/^\\d{1,4}$/);
    if(k){ const v = parseInt(k[0]); return {total:v, det:String(v)}; }
    const m = s.match(/^(\\d{0,2})d(\\d{1,4})\\s*([+-]\\s*\\d{1,4})?$/i);
    if(!m) return null;
    const n = Math.min(20, Math.max(1, parseInt(m[1]||"1")));
    const f = Math.min(1000, Math.max(2, parseInt(m[2])));
    const b = Math.max(-999, Math.min(999, parseInt((m[3]||"0").replace(/\\s/g,""))||0));
    const partes = []; let soma = 0;
    for(let i=0;i<n;i++){ const v=this.rnd(f); soma+=v; partes.push(v); }
    return {total: Math.max(0, soma+b), det: n+"d"+f+" ("+partes.join(" + ")+")"+(b ? (b>0 ? " + "+b : " − "+Math.abs(b)) : "")};
  }
  // Cura PV e recuperação de PA da habilidade: rola e aplica nas barras, sem passar do máximo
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
  }
  conjurarHab(h, idx){''')

troca('''    const tipo = DANO_TIPOS.find(x=>x.key===DANO_KEY[h.danoTipo]);
    const somaTipo = tipo ? this.danoTotal(tipo) : 0;
    const m = String(h.dano||"").trim().match(''','''    const curas = this.aplicarCura(h);
    const linhaCura = curas.map(c=>"Cura "+c.alvo+": "+c.det+" = "+c.total+(c.ganho<c.total?" (+"+c.ganho+", até o máximo)":"")).join(" · ");
    const tipo = DANO_TIPOS.find(x=>x.key===DANO_KEY[h.danoTipo]);
    const somaTipo = tipo ? this.danoTotal(tipo) : 0;
    const m = String(h.dano||"").trim().match(''')
troca('''    if(!m){
      // Sem dado próprio a habilidade ainda entrega o dano do tipo escolhido.
      if(tipo){''','''    if(!m){
      if(curas.length && !tipo){
        this.showRoll({label:nome+" · "+curas.map(c=>c.alvo).join(" + "), total:curas.reduce((a,c)=>a+c.total,0),
          detail:linhaCura, veredito:"Recuperação aplicada", cor:"#1f7a4f"});
        return;
      }
      // Sem dado próprio a habilidade ainda entrega o dano do tipo escolhido.
      if(tipo){''')
troca('''          detail:"sem dado na habilidade · "+somaTipo+" de dano "+tipo.label.toLowerCase(),''','''          detail:"sem dado na habilidade · "+somaTipo+" de dano "+tipo.label.toLowerCase()+(linhaCura?" · "+linhaCura:""),''')
troca('''      + (critico ? " · crítico ×2" : "");''','''      + (critico ? " · crítico ×2" : "")
      + (linhaCura ? " · "+linhaCura : "");''')

# C) objeto de cada habilidade na UI
troca('''        setTurno:e=>this.editHab(i,"turno",String(e.target.value).slice(0,20)),
        setLv:e=>this.editHab(i,"lv",Math.max(1,Math.min(99,parseInt(e.target.value)||1))),''','''        setTurno:e=>this.editHab(i,"turno",normRecarga(e.target.value)),
        setLv:e=>this.editHab(i,"lv",Math.max(1,Math.min(5,parseInt(e.target.value)||1))),
        fldCura:"hab-cura-"+i, fldCuraPA:"hab-curapa-"+i,
        setCura:e=>this.editHab(i,"cura",String(e.target.value).slice(0,14)),
        setCuraPA:e=>this.editHab(i,"curaPA",String(e.target.value).slice(0,14)),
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
          ativo: Math.max(1,Math.min(5,h.lv||1))===n, aplicar:()=>this.editHab(i,"lv",n)}))}]),''')

# D) sanitizador e padrões
troca('turno:txt(h&&h.turno,"1 TURNO"), lv:num(h&&h.lv,1,99),','turno:normRecarga(txt(h&&h.turno,"1 TURNO")), lv:Math.max(1,num(h&&h.lv,1,5)), cura:txt(h&&h.cura,"").slice(0,14), curaPA:txt(h&&h.curaPA,"").slice(0,14),')
troca('turno:"1 TURNO",lv:1,desc:"Descreva o dano e o efeito desta habilidade.",','turno:"1 TURNO",lv:1,cura:"",curaPA:"",desc:"Descreva o dano e o efeito desta habilidade.",')
troca('m["hab-lv-"+i]=h.lv;','m["hab-lv-"+i]=h.lv; m["hab-cura-"+i]=h.cura||""; m["hab-curapa-"+i]=h.curaPA||"";')

# E) marcação
CHIP='style="all:unset;box-sizing:border-box;cursor:pointer;min-width:30px;height:28px;padding:0 6px;display:flex;align-items:center;justify-content:center;background:{{ c.fundo }};color:{{ c.cor }};border:1px solid var(--c3);font-family:\'Cinzel\',serif;font-size:12px;font-weight:700;transition:transform .14s,box-shadow .2s,background .2s" style-hover="transform:translateY(-1px);box-shadow:0 0 12px var(--c108)"'
def painel(nome,larg):
    return '''<sc-if value="{{ h.%s.aberto }}">
                          <div class="tm-pop" style="position:absolute;left:0;z-index:40;top:{{ h.%s.dTop }};bottom:{{ h.%s.dBottom }};margin:{{ h.%s.dMargin }};min-width:%spx;background:linear-gradient(180deg,var(--c103),var(--c104));border:1px solid var(--c3);box-shadow:0 22px 48px -14px var(--c105);padding:8px 10px">
                            <sc-for list="{{ h.%s.grupos }}" as="g" hint-placeholder-count="4">
                              <div style="margin:4px 0 8px"><div style="font-size:9px;letter-spacing:.18em;text-transform:uppercase;font-weight:700;color:var(--c46);margin-bottom:5px">{{ g.nome }}</div>
                                <div style="display:flex;flex-wrap:wrap;gap:4px"><sc-for list="{{ g.itens }}" as="c" hint-placeholder-count="6"><button sc-camel-on-click="{{ c.escolher }}" aria-label="{{ c.rotulo }}" %s>{{ c.txt }}</button></sc-for></div></div>
                            </sc-for>
                          </div>
                        </sc-if>''' % (nome,nome,nome,nome,larg,nome,CHIP)
def botao(nome,aria,rot,cor,larg):
    return '''<div data-dropdown="{{ h.%s.id }}" style="position:relative;z-index:{{ h.%s.camada }}">
                          <button sc-camel-on-click="{{ h.%s.alternar }}" aria-label="%s" style="all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:6px;min-width:%spx;background:linear-gradient(180deg,var(--cw),var(--c191));border:1px solid {{ h.%s.borda }};border-left:3px solid var(--c3);padding:4px 8px;box-shadow:{{ h.%s.brilho }};transition:box-shadow .2s,border-color .2s">
                            <span style="flex:1;min-width:0;font-family:'Cinzel',serif;font-size:11.5px;letter-spacing:.06em;font-weight:700;color:%s;text-align:left;white-space:nowrap">%s</span>
                            <svg sc-camel-view-box="0 0 12 12" fill="none" stroke="#8a6a33" stroke-width="1.6" stroke-linecap="round" style="width:9px;height:9px;flex:0 0 auto;transition:transform .22s;transform:{{ h.%s.girar }}"><path d="M2 4.5L6 8.5 10 4.5"></path></svg>
                          </button>
                          %s
                        </div>''' % (nome,nome,nome,aria,larg,nome,nome,cor,rot,nome,painel(nome,230 if nome=='dropLv' else 470))
trocaRe(r'<input type="number" data-fld="\{\{ h\.fldLv \}\}"[^>]*>', botao('dropLv','Nível da habilidade (1 a 5)','{{ h.lvRotulo }}','var(--c16)',74))
trocaRe(r'<input type="text" data-fld="\{\{ h\.fldTurno \}\}"[^>]*>', botao('dropRec','Recarga da habilidade','Recarga · {{ h.recRotulo }}','var(--c67)',150)+'''
                        <input type="text" data-fld="{{ h.fldCura }}" sc-camel-on-change="{{ h.setCura }}" aria-label="Cura de PV (rolagem)" title="Rolagem de cura de PV: 2d6+3. É aplicada na barra de PV ao conjurar." placeholder="CURA PV" style="width:96px;padding:3px 9px;font-size:10px;letter-spacing:.14em;font-weight:700;color:#1f7a4f;background:rgba(46,160,100,.10);border:1px solid rgba(46,160,100,.55);outline:none;text-transform:uppercase">
                        <input type="text" data-fld="{{ h.fldCuraPA }}" sc-camel-on-change="{{ h.setCuraPA }}" aria-label="Recuperação de PA (rolagem)" title="Rolagem de recuperação de PA: 1d8+2. É aplicada na barra de PA ao conjurar." placeholder="RECUPERA PA" style="width:116px;padding:3px 9px;font-size:10px;letter-spacing:.14em;font-weight:700;color:#1f5f80;background:rgba(40,120,180,.10);border:1px solid rgba(40,120,180,.55);outline:none;text-transform:uppercase">''')

# F) versão do formato
troca('_sistema:"fabulas-terra-mar", _versao:4, _app:"4.1.0",','_sistema:"fabulas-terra-mar", _versao:5, _app:"4.2.0",')
troca('Versão 4.1 · Edição Áurea','Versão 4.2 · Edição Áurea')

# G) v4.2 — camada de movimento e acabamento (respeita prefers-reduced-motion)
troca('<div style="position:relative;z-index:{{ e.camadaCartao }};display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px 14px 12px;','<div class="tm-card" style="position:relative;z-index:{{ e.camadaCartao }};display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px 14px 12px;')
MOV = '''
/* ===== v4.2 · movimento e acabamento ===== */
@keyframes tmPopIn{from{opacity:0;transform:translateY(-6px) scale(.96)}to{opacity:1;transform:none}}
@keyframes tmCardIn{from{opacity:0;transform:translateY(16px) scale(.975)}to{opacity:1;transform:none}}
@keyframes tmRollIn{0%{opacity:0;transform:translateY(18px) scale(.92)}60%{transform:translateY(-3px) scale(1.02)}100%{opacity:1;transform:none}}
@keyframes tmCornerGlow{0%,100%{opacity:.55}50%{opacity:1}}
.tm-card::before,.tm-card::after{content:"";position:absolute;width:7px;height:7px;transform:rotate(45deg);background:linear-gradient(135deg,var(--c11),var(--c3));box-shadow:0 0 6px var(--c4);pointer-events:none}
.tm-card::before{left:-4px;top:-4px}.tm-card::after{right:-4px;bottom:-4px}
.tm-card:hover::before,.tm-card:hover::after{animation:tmCornerGlow 1.6s ease-in-out infinite}
.tm-pop{transform-origin:top left}
input:focus-visible,textarea:focus-visible,select:focus-visible{outline:2px solid var(--c3)!important;outline-offset:1px}
@media (prefers-reduced-motion:no-preference){
  html{scroll-behavior:smooth}
  .tm-pop{animation:tmPopIn .2s cubic-bezier(.2,.9,.3,1.15) both}
  .tm-card{animation:tmCardIn .55s cubic-bezier(.2,.8,.2,1) both}
  .tm-card:nth-child(2){animation-delay:.05s}.tm-card:nth-child(3){animation-delay:.1s}.tm-card:nth-child(4){animation-delay:.15s}
  .tm-card:nth-child(5){animation-delay:.2s}.tm-card:nth-child(6){animation-delay:.25s}.tm-card:nth-child(7){animation-delay:.3s}
  .tm-card:nth-child(8){animation-delay:.35s}.tm-card:nth-child(n+9){animation-delay:.4s}
  button{transition:transform .15s ease,box-shadow .22s ease,filter .2s ease,background .22s ease,border-color .22s ease,color .2s ease}
  button:not([disabled]):active{scale:.965!important;filter:brightness(.96)}
  input,textarea,select{transition:border-color .2s ease,box-shadow .25s ease,background .2s ease}
  input:focus,textarea:focus{box-shadow:0 0 0 3px var(--c4)}
  textarea{transition:height .2s ease,border-color .2s ease,box-shadow .25s ease}
}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
'''
troca('@keyframes tmPanelIn{','/*TM42*/'+MOV.replace('\\','\\\\')+'@keyframes tmPanelIn{')
