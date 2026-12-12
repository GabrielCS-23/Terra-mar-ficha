# v4.9: retrato volta ao abrir ficha alheia + divindades da mesa aceitas na ficha
# 1) o retrato atual deriva do mapa de retratos (por nome) sempre que uma ficha inteira é aplicada
troca('''    try{ this.aplicarFicha(JSON.parse(bruto), true); }catch(e){}
    requestAnimationFrame(()=>{ this.syncFields(); this._restaurando = false; });''','''    try{ this.aplicarFicha(JSON.parse(bruto), true); }catch(e){}
    try{ const _s = this.state, _p = (_s.portraits && _s.portraits[_s.nome]) || null; if(_p !== _s.portrait) this.setState({portrait:_p}); }catch(e){}
    requestAnimationFrame(()=>{ this.syncFields(); this._restaurando = false; });''')
# 2) divindade de mesa (nome livre, curto) não é descartada ao aplicar a ficha
troca('divindade: DIVINDADES[d.divindade] ? d.divindade : s.divindade,','divindade: DIVINDADES[d.divindade] ? d.divindade : ((typeof d.divindade==="string" && d.divindade.trim() && d.divindade.length<=60 && !/[<>]/.test(d.divindade)) ? d.divindade : s.divindade),')

# 3) deuses da mesa aparecem no topo da lista de divindades, com a etiqueta "Mesa"
troca('lista:Object.keys(DIVINDADES).map(n=>({nome:n, tag:"Fé", desc:DIVINDADES[n]})),','lista:(()=>{ const ks=Object.keys(DIVINDADES), mesa=window.__terramarDeusesMesa||[]; return ks.filter(n=>mesa.includes(n)).concat(ks.filter(n=>!mesa.includes(n))).map(n=>({nome:n, tag:mesa.includes(n)?"Mesa":"Fé", desc:DIVINDADES[n]})); })(),')
