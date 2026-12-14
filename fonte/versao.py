#!/usr/bin/env python3
"""Troca o número da versão do app em todos os lugares de uma vez.

    python3 versao.py            mostra a versão em cada lugar
    python3 versao.py 5.6.4      muda para 5.6.4 (depois rode build.py)
"""
import os, re, sys

os.chdir(os.path.dirname(os.path.abspath(__file__)))
APP = 'app' if os.path.isdir('app') else os.path.join('..', 'app')
TESTES = next((p for p in [os.path.join('..', 'testes'), os.path.join('..', 'entrega', 'testes')] if os.path.isdir(p)), None)

LUGARES = [
    (os.path.join('ficha', 'logica', 'estante-e-salvamento.js'), r'(_app:")(\d+\.\d+\.\d+)(")'),   # gravada em cada ficha salva
    (os.path.join('modulos', 'extras.js'), r'(APP_V = ")(\d+\.\d+\.\d+)(")'),                       # mostrada em Opções e nos backups
    (os.path.join(APP, 'package.json'), r'("version": ")(\d+\.\d+\.\d+)(")'),                      # instalador e atualização automática
    (os.path.join(APP, 'LEIA-ME.md'), r'(· v)(\d+\.\d+\.\d+)()'),
]
if TESTES:
    LUGARES.append((os.path.join(TESTES, 'migracao.js'), r'(ex\.a===")(\d+\.\d+\.\d+)(")'))

nova = sys.argv[1] if len(sys.argv) > 1 else None
if nova and not re.fullmatch(r'\d+\.\d+\.\d+', nova):
    sys.exit('versão no formato 5.6.4')
for arq, padrao in LUGARES:
    txt = open(arq, encoding='utf8').read()
    achados = re.findall(padrao, txt)
    assert len(achados) == 1, (arq, len(achados))
    if nova:
        txt = re.sub(padrao, lambda m: m.group(1) + nova + m.group(3), txt)
        open(arq, 'w', encoding='utf8').write(txt)
    print(f'{achados[0][1]:>8} {"→ " + nova if nova else ""}  {arq}')
if nova:
    print('agora rode: python3 build.py')
