# v4.8.1: vantagem/desvantagem valem em TODAS as rolagens de dado
import re as _re2
# método novo ao lado do rnd
troca('  say(msg, destaque){','''  // Sorteio que respeita vantagem/desvantagem: rola duas vezes e fica com o maior (ou o menor).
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
  say(msg, destaque){''')
_n=0
for _old,_new in [
  ('const v=this.rnd(faces); soma+=v; partes.push(v);','const v=this.rndV(faces); soma+=v; partes.push(v);'),
  ('const v=this.rnd(f); soma+=v; partes.push(v);','const v=this.rndV(f); soma+=v; partes.push(v);'),
  ('const v = this.rnd(faces), falhou = v <= 4','const v = this.rndV(faces), falhou = v <= 4'),
  ('        const v = this.rnd(faces);\n        const falhou = v <= 4;','        const v = this.rndV(faces);\n        const falhou = v <= 4;'),
  ('const dado = this.rnd(20);','const dado = this.rndV(20);'),
]:
    _c=t.count(_old); assert _c>=1,(_old,_c); t=t.replace(_old,_new); _n+=_c
print("rndV aplicado em",_n,"pontos")
# a rolagem exibida diz qual modo valeu
troca('  showRoll(o){\n    clearTimeout(this._r);','''  showRoll(o){
    const _md = this.state.modoD20||"normal";
    if(_md!=="normal" && o){
      if(o.label && !/vantagem|desvantagem/i.test(o.label)) o = Object.assign({}, o, {label:o.label+" · "+_md});
      if(!o.par){
        const _ag = Date.now(), _ps = (this._pares||[]).filter(x=>_ag-x.t<2000);
        if(_ps.length) o = Object.assign({}, o, {par:_ps.slice(0,6).reduce((a,x)=>a.concat(x.p),[])});
      }
    }
    this._pares = [];
    clearTimeout(this._r);''')
# fórmula com vários dados: também mostra todos os pares no cartão
troca('if(modo!=="normal" && n===1) par = disputas[0];','if(modo!=="normal") par = disputas.slice(0,6).reduce((a,d)=>a.concat(d),[]);')
# cartão: pares quebram em linhas e encolhem quando são muitos
troca('<div style="display:flex;align-items:flex-start;gap:20px">\n            <sc-for list="{{ rollPar }}"','<div style="display:flex;flex-wrap:wrap;justify-content:center;max-width:100%;align-items:flex-start;gap:14px 18px">\n            <sc-for list="{{ rollPar }}"')
troca('<div style="position:relative;width:74px;height:74px">','<div style="position:relative;width:{{ p.tam }}px;height:{{ p.tam }}px">')
troca("font-family:'Cinzel',serif;font-size:27px;color:{{ p.cor }};text-decoration:{{ p.risco }}","font-family:'Cinzel',serif;font-size:{{ p.fonte }}px;color:{{ p.cor }};text-decoration:{{ p.risco }}")
troca('      rollPar: (s.roll && s.roll.par) ? s.roll.par.map(p=>({\n        valor: p.valor,','      rollPar: (s.roll && s.roll.par) ? s.roll.par.map((p,_i,_a)=>({\n        valor: p.valor, tam: _a.length>6?46:(_a.length>2?58:74), fonte: _a.length>6?17:(_a.length>2?21:27),')
