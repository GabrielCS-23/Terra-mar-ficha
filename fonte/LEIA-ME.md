# Código-fonte da ficha

Tudo o que vira `app/ficha.html` está aqui. Edite estes arquivos e rode o build. **Nunca edite `app/ficha.html` direto**: ele é gerado e sobrescrito a cada build.

```
python3 build.py            # monta app/ficha.html
DUMP=1 python3 build.py     # também grava o modelo montado em /tmp/tpl.txt (bom para procurar algo)
python3 versao.py           # mostra a versão do app em cada lugar
python3 versao.py 5.6.5     # muda a versão em todos os lugares (depois rode o build)
```

## Onde fica cada coisa

**`ficha/`** guarda o modelo da ficha: a marcação, os estilos e a lógica do componente. O build junta os pedaços na ordem da lista `ORDEM` do `build.py`. A marcação usa `{{ valor }}` para ligar dados, `<sc-if value="{{ x }}">` para mostrar ou esconder e `<sc-for list="{{ lista }}" as="item">` para repetir. Os valores vêm de `renderVals()`, em `logica/render.js`.

| pasta | o que tem |
|---|---|
| `tela/` | cabeça da página, palco e céus, barra do topo, coluna de abas, vitrine do herói (retrato, nome, nível) e rodapé |
| `abas/` | uma página por aba: identidade, atributos, status, combate, habilidades, inventário, história, anotações, aliados, mesa e sistema (Opções) |
| `janelas/` | o que abre por cima: rolagem de dados, tela de título, estante de heróis, forja, nação, confirmações, editor de foto e avisos |
| `estilos/` | CSS da ficha. Entra embrulhado em `<style>` |
| `logica/` | a classe do componente, dividida em partes que formam uma classe só. `dados.js` tem as tabelas do sistema (raças, classes, origens, divindades…). `componente.js` tem o estado, a sincronização dos campos, desfazer/refazer e a abertura. `estante-e-salvamento.js` tem salvar, carregar, a estante de heróis e a validação de fichas (`aplicarFicha`). `render.js` tem tudo o que a marcação mostra |

**`modulos/`** guarda o JavaScript que roda junto da ficha, montado na ordem de `ORDEM_MODULOS`:

| módulo | o que faz |
|---|---|
| `tema.js` | cores dos temas nas janelas dos módulos |
| `granblue.js` | a pele "Céu de Granblue": paletas das 4 aparências (`PALETAS`), vidro, feixes, animações e o ajuste fino de cada aba |
| `celular.js` | a ficha no celular (aberta pelo navegador, servida pela mesa) |
| `selects.js` | listas de seleção com o visual da ficha |
| `mesa-cliente.js` + `mesa-interface.js` | modo online: conexão, sincronização da ficha e Painel do Mestre. **São um módulo só em duas metades**: a função aberta no primeiro arquivo fecha no fim do segundo |
| `mapa.js` | aba Mapa de Terra-Mar |
| `extras.js` | migração de versão da ficha, backups e versões, recuperação de artes |
| `busca.js` | busca geral (`/`) e guia da primeira abertura |
| `tatica2.js` | mesa tática: régua, névoa e tokens dos jogadores |
| `musica.js` | músicas da mesa. O player em si fica em `app/musica-player.html` |
| `relogio.js` | turno, dia e semana da mesa e recarga das habilidades |
| `recompensas.js` | XP para distribuir e loja do comerciante |
| `clima.js` | efeitos sonoros, ambiente e dados animados |
| `sistema.js` | heróis guardados em arquivo, aviso de atualização e contador do bloqueador |
| `limites.js` | limites de números e tamanho de textos |
| `rapido.js` | atalhos de combate dentro da janela da mesa |
| `fluido.js` | transições de tela (View Transitions) e entradas em cascata |

**`app/`** (ao lado desta pasta) traz o Electron (`main.js`, `preload.js`), o servidor da mesa (`mesa.js`), o bloqueador de anúncios (`adblock.js`), o player de música (`musica-player.html`) e `ficha.original.html`. Este último é a "casca" do empacotador, com o runtime, as imagens e as fontes. O build só troca o modelo dentro dela.

**`HISTORICO.md`** reúne as notas das mudanças antigas no modelo, de quando ele era montado por substituições (até a 5.6.3).

## Cuidados

- Os estilos da marcação são inline (`style="..."`). O runtime os reescreve no formato do navegador (`rgb(...)`, espaço depois de `:`). Por isso vários seletores em `granblue.js` e `celular.js` procuram trechos como `[style*="56px minmax(120px, 1fr)"]`. Se mudar um estilo inline, procure por ele nos módulos antes.
- No tema Terra-Mar noturno, o palco inteiro passa por `invert(1) hue-rotate(180deg)`. Cores escolhidas para o noturno precisam ser calculadas "antes do filtro". Fotos e peças escuras recebem a inversão de volta.
- Nenhum módulo pode ter `</script>` literal. O build recusa.

## Testes

Ficam em `testes/` (Playwright). Rode `node testes/rodar-tudo.js` para tudo (cerca de 30 min). Também há:

- `fuzz-dados.js`: estante e salvamento aleatórios contra um modelo do que deveria existir. Exemplo: `node testes/fuzz-dados.js 20 60` para 20 sementes de 60 ações.
- `sessao-longa.js`: uma noite de jogo com mestre e 4 jogadores, medindo memória e desempenho. Exemplo: `node testes/sessao-longa.js 25` para 25 minutos.
- `ferramentas/auditor.js` e `ferramentas/auditor-mesa.js`, com `analisa.py`: varredura visual de contraste, cortes e sobreposições na ficha, na mesa e no celular.
