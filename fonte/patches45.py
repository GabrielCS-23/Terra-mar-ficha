# v4.5: curva de nível mais baixa (28 · n^1,2) — nível 60 ≈ 102 mil de poder
troca('custoNivel(n){ return Math.round(25 * Math.pow(n, 1.7)); }','custoNivel(n){ return Math.round(28 * Math.pow(n, 1.2)); }')
troca('(25 · n^1.7 acumulado)','(28 · n^1,2 acumulado)')
troca('cada nível n custa 25 × n<sup style="font-size:10px">1,7</sup>','cada nível n custa 28 × n<sup style="font-size:10px">1,2</sup>')
troca('do nível 1 ao 5 são 532 de poder, mas do 55 ao 60 são 120.798. O teto é o nível 60.','do nível 1 ao 5 são 333 de poder, mas do 55 ao 60 são 17.276. O teto é o nível 60, por volta de 100 mil de poder.')
troca('_versao:7, _app:"4.4.0",','_versao:7, _app:"4.5.0",')
troca('Versão 4.4 · Edição Áurea','Versão 4.5 · Edição Áurea')
