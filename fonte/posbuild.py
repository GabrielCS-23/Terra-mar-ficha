# pós-processamento do ficha.html (v4.8): tela de abertura do empacotador e desempenho do runtime
import re as _re, json as _json, base64 as _b64, gzip as _gz
# 1) some a miniatura SVG e o aviso "Unpacking..." — a abertura é feita pelo carregando.html do app
_i=saida.index('<div id="__bundler_thumbnail">'); _j=saida.index('<div id="__bundler_loading">')
saida=saida[:_i]+'<div id="__bundler_thumbnail" style="background:#0a1524"></div>\n  '+saida[_j:]
saida=saida.replace('<div id="__bundler_loading">Unpacking...</div>','<div id="__bundler_loading" hidden></div>',1)
saida=saida.replace('#__bundler_loading { position: fixed;','#__bundler_loading { display:none !important; position: fixed;',1)
saida=saida.replace('<title>Bundled Page</title>','<title>Fabulas: Terra-Mar</title>',1)
saida=saida.replace('body { background: #0b1a2c;','body { background: #0a1524;',1)
# 2) runtime: cssToObj com memória (renderizações repetidas deixam de reprocessar os mesmos estilos)
_a=saida.index('<script type="__bundler/manifest">')+len('<script type="__bundler/manifest">'); _b=saida.index('</script>',_a)
_man=_json.loads(saida[_a:_b]); _feito=False
for _k,_v in _man.items():
    if _v.get('mime')=='text/javascript' and _v.get('compressed'):
        _txt=_gz.decompress(_b64.b64decode(_v['data'])).decode('utf8')
        if 'function cssToObj(css) {' in _txt:
            _txt=_txt.replace('''  function cssToObj(css) {
    const o = {};''','''  const __cssMem = new Map();
  function cssToObj(css) {
    const hit = __cssMem.get(css);
    if (hit) return Object.assign({}, hit);
    const r = cssToObj0(css);
    if (__cssMem.size > 4000) __cssMem.clear();
    __cssMem.set(css, r);
    return Object.assign({}, r);
  }
  function cssToObj0(css) {
    const o = {};''',1)
            assert 'cssToObj0' in _txt
            _v['data']=_b64.b64encode(_gz.compress(_txt.encode('utf8'),9,mtime=0)).decode('ascii'); _feito=True
assert _feito
saida=saida[:_a]+_json.dumps(_man,separators=(',',':'))+saida[_b:]
