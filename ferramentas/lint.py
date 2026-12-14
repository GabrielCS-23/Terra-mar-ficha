#!/usr/bin/env python3
"""Confere o JavaScript do app com o ESLint (variáveis não declaradas, código morto, chaves duplicadas, regex inválida...).

    python3 ferramentas/lint.py

Precisa de Node. Na primeira vez baixa o ESLint 8 (npx). Junta os pedaços como o app os usa:
mesa-cliente.js + mesa-interface.js (um módulo em duas metades) e a lógica da ficha (ficha/logica/*.js).
"""
import os, sys, shutil, subprocess, tempfile, importlib.util
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
FONTE, APP = os.path.join(RAIZ, 'fonte'), os.path.join(RAIZ, 'app')
spec = importlib.util.spec_from_file_location('build', os.path.join(FONTE, 'build.py'))
b = importlib.util.module_from_spec(spec); spec.loader.exec_module(b)
tmp = tempfile.mkdtemp(prefix='lint-')
os.makedirs(os.path.join(tmp, 'src', 'mod')); os.makedirs(os.path.join(tmp, 'src', 'app'))
ler = lambda p: open(p, encoding='utf8').read()
for m in b.ORDEM_MODULOS:
    if m in ('mesa-cliente', 'mesa-interface'): continue
    shutil.copy(os.path.join(FONTE, 'modulos', m + '.js'), os.path.join(tmp, 'src', 'mod'))
open(os.path.join(tmp, 'src', 'mod', 'mesa.js'), 'w', encoding='utf8').write(
    ler(os.path.join(FONTE, 'modulos', 'mesa-cliente.js')) + ler(os.path.join(FONTE, 'modulos', 'mesa-interface.js')))
open(os.path.join(tmp, 'src', 'logica.js'), 'w', encoding='utf8').write(
    ''.join(ler(os.path.join(FONTE, 'ficha', a)) for a in b.ORDEM if a.startswith('logica/') and a.endswith('.js')))
for a in ['main', 'mesa', 'preload', 'adblock', 'herois', 'verificar-assets']:
    p = os.path.join(APP, a + '.js')
    if os.path.exists(p): shutil.copy(p, os.path.join(tmp, 'src', 'app'))
shutil.copy(os.path.join(AQUI, 'eslint.json'), os.path.join(tmp, 'eslint.json'))
r = subprocess.run(['npx', '-y', 'eslint@8.57.0', '--no-eslintrc', '-c', 'eslint.json', 'src', '-f', 'unix'], cwd=tmp)
print('(React, DCLogic e "Component" vêm do runtime do empacotador; avisos de "c"/"rv" em clima/mapa são intencionais)')
sys.exit(r.returncode)
