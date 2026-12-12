# v4.13: relógio da mesa — passarTempo aceita o rótulo vindo do mestre ("Turno 6")
troca('  passarTempo(unidade){','  passarTempo(unidade, rotulo){')
troca('    this.say(nomes[unidade]+(voltaram ?','    this.say((rotulo ? rotulo+" (mestre)" : nomes[unidade])+(voltaram ?')
