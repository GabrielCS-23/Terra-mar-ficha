#!/usr/bin/env python3
"""Monta app/ficha.html a partir do código-fonte.

    python3 build.py          monta
    DUMP=1 python3 build.py   também grava o modelo montado em /tmp/tpl.txt (para conferir/procurar)

O que entra:
  ficha/      o modelo da ficha (marcação, estilos e a lógica do componente), em pedaços; ORDEM abaixo
  modulos/    os módulos JS (tema, aparências, mesa online, mapa, música...), nesta ORDEM_MODULOS
  app/ficha.original.html   a "casca" do empacotador: runtime + imagens/fontes. Dela só se troca o modelo.

Arquivos .css de ficha/ entram embrulhados em <style>…</style>; o resto entra exatamente como está.
Até a 5.6.3 o modelo era montado aplicando ~230 substituições (patches42–61.py) sobre o modelo original;
a 5.6.4 fixou o resultado aqui. O porquê de cada mudança antiga está em HISTORICO.md.
"""
import json, os, re, base64, gzip

os.chdir(os.path.dirname(os.path.abspath(__file__)))           # roda de qualquer pasta
_APP = 'app' if os.path.isdir('app') else os.path.join('..', 'app')   # no repositório: fonte/ ao lado de app/
ORIG = os.path.join(_APP, 'ficha.original.html')
SAIDA = os.path.join(_APP, 'ficha.html')

ORDEM = [
    # cabeça e estilos
    'tela/cabeca.html',
    'estilos/fontes.css',
    'estilos/base.css',
    'estilos/ficha.css',
    # tela: palco, topo, coluna de abas
    'tela/palco.html',
    'tela/topo.html',
    'tela/navegacao.html',
    # as 11 abas
    'abas/identidade.html',
    'abas/atributos.html',
    'abas/status.html',
    'abas/combate.html',
    'abas/habilidades.html',
    'abas/inventario.html',
    'abas/historia.html',
    'abas/anotacoes.html',
    'abas/aliados.html',
    'abas/mesa.html',
    'abas/sistema.html',
    # vitrine do herói (retrato, nome, nível) e rodapé
    'tela/vitrine.html',
    'tela/rodape.html',
    # janelas por cima da ficha
    'janelas/rolagem.html',
    'janelas/titulo.html',
    'janelas/estante.html',
    'janelas/forja.html',
    'janelas/nacao.html',
    'janelas/confirmacoes.html',
    'janelas/editor-foto.html',
    'janelas/aviso-e-fim.html',
    # lógica do componente (uma classe só, dividida em partes; dados.js são as tabelas do sistema)
    'logica/script-abre.html',
    'logica/dados.js',
    'logica/componente.js',
    'logica/rolagens.js',
    'logica/notas-raca-origem.js',
    'logica/aparencia-e-trilha.js',
    'logica/desenho-e-fotos.js',
    'logica/equipamento-e-edicao.js',
    'logica/estante-e-salvamento.js',
    'logica/render.js',
    'tela/fim.html',
]

# mesa-cliente.js abre uma função que só fecha no fim de mesa-interface.js: os dois são um módulo só, em duas metades.
ORDEM_MODULOS = ['tema', 'granblue', 'celular', 'selects', 'mesa-cliente', 'mesa-interface', 'mapa', 'extras', 'busca',
                 'tatica2', 'musica', 'relogio', 'recompensas', 'clima', 'sistema', 'limites', 'rapido', 'fluido']


def ler(caminho):
    with open(caminho, encoding='utf8', newline='') as f:
        return f.read()


def montar_modelo():
    partes = []
    for arq in ORDEM:
        s = ler(os.path.join('ficha', arq))
        partes.append('<style>' + s + '</style>\n' if arq.endswith('.css') else s)
    return ''.join(partes)


def montar_modulos():
    js = ''.join(ler(os.path.join('modulos', m + '.js')) for m in ORDEM_MODULOS)
    assert '</script>' not in js, 'um módulo tem </script> literal: quebraria a página'
    return js


def pos_processar(saida):
    """Ajustes na casca do empacotador (não no modelo)."""
    # 1) some a miniatura SVG e o aviso "Unpacking..." — a abertura é feita pelo carregando.html do app
    i = saida.index('<div id="__bundler_thumbnail">'); j = saida.index('<div id="__bundler_loading">')
    saida = saida[:i] + '<div id="__bundler_thumbnail" style="background:#0a1524"></div>\n  ' + saida[j:]
    saida = saida.replace('<div id="__bundler_loading">Unpacking...</div>', '<div id="__bundler_loading" hidden></div>', 1)
    saida = saida.replace('#__bundler_loading { position: fixed;', '#__bundler_loading { display:none !important; position: fixed;', 1)
    saida = saida.replace('<title>Bundled Page</title>', '<title>Fabulas: Terra-Mar</title>', 1)
    saida = saida.replace('body { background: #0b1a2c;', 'body { background: #0a1524;', 1)
    # 2) runtime: cssToObj com memória (renderizações repetidas deixam de reprocessar os mesmos estilos)
    a = saida.index('<script type="__bundler/manifest">') + len('<script type="__bundler/manifest">')
    b = saida.index('</script>', a)
    man = json.loads(saida[a:b]); feito = False
    for v in man.values():
        if v.get('mime') == 'text/javascript' and v.get('compressed'):
            txt = gzip.decompress(base64.b64decode(v['data'])).decode('utf8')
            if 'function cssToObj(css) {' in txt:
                txt = txt.replace('''  function cssToObj(css) {
    const o = {};''', '''  const __cssMem = new Map();
  function cssToObj(css) {
    const hit = __cssMem.get(css);
    if (hit) return Object.assign({}, hit);
    const r = cssToObj0(css);
    if (__cssMem.size > 4000) __cssMem.clear();
    __cssMem.set(css, r);
    return Object.assign({}, r);
  }
  function cssToObj0(css) {
    const o = {};''', 1)
                assert 'cssToObj0' in txt
                v['data'] = base64.b64encode(gzip.compress(txt.encode('utf8'), 9, mtime=0)).decode('ascii'); feito = True
    assert feito, 'não achei cssToObj no runtime do empacotador'
    return saida[:a] + json.dumps(man, separators=(',', ':')) + saida[b:]


def main():
    casca = ler(ORIG)
    a = '<script type="__bundler/template">'
    i = casca.find(a) + len(a); j = casca.find('</script>', i)
    t = montar_modelo()
    if os.environ.get('DUMP'):
        with open('/tmp/tpl.txt', 'w', encoding='utf8') as f: f.write(t)
    js = montar_modulos()
    with open('online.js', 'w', encoding='utf8') as f: f.write(js)
    assert t.count('</body></html>') == 1
    t = t.replace('</body></html>', '<script>\n' + js + '\n</script>\n</body></html>')
    novo = json.dumps(t, ensure_ascii=False).replace('</', '<\\/')
    assert json.loads(novo.replace('<\\/', '</')) == t
    saida = pos_processar(casca[:i] + '\n  ' + novo + '\n  ' + casca[j:])
    with open(SAIDA, 'w', encoding='utf8') as f: f.write(saida)
    print('ok', len(t), '->', SAIDA)


if __name__ == '__main__':
    main()
