# v4.15: com a mesa online, quem passa o tempo é o mestre; passarTempo pode rodar quieto e devolve a contagem
troca('  passarTempo(unidade, rotulo){\n','''  passarTempo(unidade, rotulo, quieto){
    if(!rotulo){ const __cl = window.__terramarCliente; if(__cl && __cl.estado==="online"){ this.say("Na mesa online, quem passa o tempo é o mestre — as habilidades recarregam sozinhas quando ele passar o turno.", true); return null; } }
''')
troca('''    this.setState({habs:habs});
    const nomes = {turno:"Turno encerrado", dia:"Um novo dia", semana:"Uma nova semana"};''','''    this.setState({habs:habs});
    if(quieto) return {voltaram, pendentes};
    const nomes = {turno:"Turno encerrado", dia:"Um novo dia", semana:"Uma nova semana"};''')
# várias passagens de tempo seguidas (ex.: tempo perdido ao reconectar) somam, sem ler um estado ainda não aplicado
troca('''    const habs = (this.state.habs||[]).map(h=>{
      const rec = recargaDe(h.turno);''','''    const habs = (this._habsPend || this.state.habs || []).map(h=>{
      const rec = recargaDe(h.turno);''')
troca('''    this.setState({habs:habs});
    if(quieto) return {voltaram, pendentes};''','''    this._habsPend = habs;
    this.setState({habs:habs}, ()=>{ if(this._habsPend===habs) this._habsPend = null; });
    if(quieto) return {voltaram, pendentes};''')
