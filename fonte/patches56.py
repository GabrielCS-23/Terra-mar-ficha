# v4.18: pontos de XP guardados na ficha (o mestre dá, o jogador distribui em atributos, PV máx e PA máx)
troca('''    parryMax:1, parryUsed:0, bonusTipo:true,''','''    parryMax:1, parryUsed:0, bonusTipo:true, xpPend:0,''')
troca('''      dano:s.dano, habs:s.habs, itens:s.itens, night:s.night, tema:s.tema, bolsa:s.bolsa, volMusica:s.volMusica,''','''      dano:s.dano, habs:s.habs, itens:s.itens, night:s.night, tema:s.tema, bolsa:s.bolsa, volMusica:s.volMusica, xpPend:s.xpPend||0,''')
troca('''      volMusica: num(d.volMusica, s.volMusica, 100),''','''      volMusica: num(d.volMusica, s.volMusica, 100),
      xpPend: num(d.xpPend, 0, 9999),''')
# fichas novas começam sem pontos guardados (não herdam do herói anterior)
t = t.replace('''pv:30, pvMax:30, pa:20, paMax:20, parryMax:1, parryUsed:0,''','''pv:30, pvMax:30, pa:20, paMax:20, parryMax:1, parryUsed:0, xpPend:0,''')
assert t.count('xpPend:0,')>=4, t.count('xpPend:0,')
