# Histórico das mudanças no modelo da ficha

Até a 5.6.3, o modelo da ficha era montado assim: pegava-se o modelo original (dentro de `app/ficha.original.html`) e aplicavam-se cerca de 230 substituições de texto, guardadas em `build.py` e em `patches42.py`…`patches61.py`. Na 5.6.4, o resultado dessas substituições virou o próprio código-fonte, em `ficha/`. O `app/ficha.html` gerado ficou idêntico byte a byte.

Abaixo ficam as notas que explicavam cada substituição, na ordem em que eram aplicadas. Elas servem para entender o porquê de partes do código. O código antigo continua no histórico do git (commit da 5.6.3).

## build.py (primeiras mudanças, v3.x–4.1)

- sincronização sai do autosave: dispara em toda atualização, logo após o histórico
- campo em foco recebe alterações remotas se a pessoa não está digitando
- --- v3.6: aplicar ficha vinda da mesa substitui de verdade (antes, foto removida voltava: o saneador mantinha a anterior)
- --- v3.6: ficha do outro jogador abre sobre uma base em branco (antes, campos vazios herdavam os do mestre, e ao voltar o nome do outro ficava na ficha do mestre)
- --- fase 1: correções ---
- seta dos selects: atributo sc-camel-view-box dentro de data-URL nunca é convertido -> SVG inválido
- ';' dentro do style quebra o parser de estilos do template (URL truncada -> ERR_INVALID_URL) e o atributo viewBox nao era convertido
- nova ficha começa realmente vazia: nome único, sem retrato herdado, sem foto do mapa tático
- mapa: campo privado na ficha (não sincroniza; entra na exportação)

## patches42.py

- v4.2 — habilidades: cura PV/PA, recarga e nível em caixas de seleção
- A) helpers de recarga
- B) métodos: seletor em grade, fórmula e cura
- C) objeto de cada habilidade na UI
- D) sanitizador e padrões
- E) marcação
- F) versão do formato
- G) v4.2 — camada de movimento e acabamento (respeita prefers-reduced-motion)

## patches43.py

- v4.3 — habilidades: alvo (si / aliado / todos) e efeito elemental
- ajuste: texto de ajuda do "Receber dano" não fica espremido numa coluna estreita

## patches44.py

- v4.4 — cura/PA viram tipos de dano (PV, PA) da rolagem de DANO; alvos de 1 a 5; sem aba de efeitos nas habilidades
- tipos de dano exclusivos de habilidade
- sanitizador / padrões / mapa de campos
- marcação: sem campos de cura, sem botão de efeito; alvo só aparece em habilidade de cura/PA
- objeto da habilidade
- lógica: a rolagem de DANO é a cura

## patches45.py

- v4.5: curva de nível mais baixa (28 · n^1,2) — nível 60 ≈ 102 mil de poder

## patches46.py

- v4.6: bugs da mesa/estante, imagens inteiras, textos longos, métodos de combate rápido
- --- ver a ficha de outra pessoa NÃO acrescenta esse personagem à estante local
- --- textos: o saneador cortava descrições em 80 caracteres (txt) — agora cada campo tem o seu limite real
- --- imagens inteiras (sem corte): a foto aparece completa e um fundo desfocado preenche as sobras; o zoom do editor continua aproximando
- --- estante com barra de rolagem: os cards quebram linha e a área rola
- --- sair de uma ficha alheia (mestre) / guardar versão (jogador) antes de mexer na estante
- versão
- --- números aplicam o limite ao digitar: syncFields(forcar) atualiza também o campo em foco
- --- métodos de apoio ao mini menu de combate da mesa

## patches47.py

- v4.7: visual das abas da mesa, barras de rolagem, animações

## patches48.py

- v4.8: atributos em 0, interruptores de crítico, dreno nas habilidades
- ---- 1) atributos começam em 0 (a raça e a origem somam por cima)
- ---- 2) falha crítica / crítico podem ser desligados (itens que anulam o efeito)
- ---- 3) dreno: dano e recuperação (PV/PA) na mesma rolagem
- interface: seletor de alvo também aparece com dreno; novo seletor "Recupera"
- ---- desempenho: uma única serialização da ficha por edição e nada de regravar o que não mudou

## patches49.py

- v4.8.1: vantagem/desvantagem valem em TODAS as rolagens de dado
- método novo ao lado do rnd
- a rolagem exibida diz qual modo valeu
- fórmula com vários dados: também mostra todos os pares no cartão
- cartão: pares quebram em linhas e encolhem quando são muitos

## patches50.py

- v4.9: retrato volta ao abrir ficha alheia + divindades da mesa aceitas na ficha
- 1) o retrato atual deriva do mapa de retratos (por nome) sempre que uma ficha inteira é aplicada
- 2) divindade de mesa (nome livre, curto) não é descartada ao aplicar a ficha
- 3) deuses da mesa aparecem no topo da lista de divindades, com a etiqueta "Mesa"

## patches51.py

- v4.10: linhas de classe e ranks cadastrados pelo mestre
- 1) classe fora do livro (classe da mesa) não é descartada ao aplicar a ficha
- 2) classe desconhecida (ex.: linha removida pelo mestre) aparece sozinha, sem fingir ser da linha Guerreiro
- 3) cada rank mostra a descrição que o mestre escreveu (dica ao passar o mouse)
- 4) a linha aceita mais de 4 ranks (quebra em duas fileiras se precisar)
- 5) seletor de classe: classes da mesa primeiro, com a etiqueta "Mesa" e a descrição do rank

## patches52.py

- v4.11: estante de heróis de verdade (cada herói guarda a própria ficha), limite de 10,
- herói apagado não volta, ficha nova sem retrato herdado, sessão carregada sem mesclar cópias velhas.
- ---------- 1) dados: vínculo da ficha atual com o herói da estante ----------
- Carregar outra ficha por arquivo/versão: antes de trocar, a ficha atual é guardada no herói dela (nada se perde)
- ---------- 2) estante: ids, ficha guardada por herói, sem ressuscitar ----------
- ---------- 3) ações da estante ----------
- ---------- 4) sessão: um carregamento só, sem mesclar com a cópia velha do navegador ----------
- até a sessão em arquivo chegar, nada é gravado (um autosave em branco apagaria a sessão)
- no desktop o arquivo é a fonte: se o navegador embutido estourar a cota, apaga a cópia velha em vez de mantê-la
- ---------- 5) desfazer leve + exportação sem as fichas dos outros heróis ----------

## patches53.py

- v4.13: relógio da mesa — passarTempo aceita o rótulo vindo do mestre ("Turno 6")

## patches54.py

- v4.15: com a mesa online, quem passa o tempo é o mestre; passarTempo pode rodar quieto e devolve a contagem
- várias passagens de tempo seguidas (ex.: tempo perdido ao reconectar) somam, sem ler um estado ainda não aplicado

## patches55.py

- v4.16: teste pedido pelo mestre — rola o atributo com o modificador da ficha e devolve o resultado

## patches56.py

- v4.18: pontos de XP guardados na ficha (o mestre dá, o jogador distribui em atributos, PV máx e PA máx)
- fichas novas começam sem pontos guardados (não herdam do herói anterior)

## patches57.py

- v4.20: Clima da mesa — volumes de efeitos e ambiente, dados animados (opções do aparelho) e dados das rolagens para a animação
- a animação dos dados recebe a rolagem já pronta (o resultado e o registro continuam iguais)
- opções: clima da mesa (deste aparelho)

## patches58.py

- v5.0: no celular (ficha aberta pelo navegador, servida pela mesa) o palco usa a largura da tela em vez da altura

## patches59.py

- v5.0: estante com "Restaurar herói" (backup em Fichas/herois) e opção do bloqueador de anúncios das músicas

## patches60.py

- v5.1: visual "Céu de Granblue" — marca as peças principais da ficha com classes (gb-*)
- para a pele nova (granblue.js) restilizar sem mexer na estrutura nem nos testes.
- A pele vale para a aparência Terra-Mar (dia e noite); Blood e Oblivion ficam como estão.
- palco: tema e céu noturno como atributos (o CSS precisa saber da noite para manter as peças escuras escuras)
- céu (dia e noite): camada que respira devagar
- barra superior e as placas de recursos
- navegação lateral: coluna, feixe de luz do selecionado e os botões (com o estado "selecionado" no próprio botão)
- painel central (vidro) e o cabeçalho da aba
- coluna do retrato: vitrine do herói e a placa com nome, nível, PV e PA
- rodapé: barra de comandos
- estante de heróis: cartas de herói, vaga vazia, "Nova ficha" e as nações
- correção: no Oblivion a noite invertia o palco inteiro (a ficha ficava clara e as imagens negativas).
- Blood e Oblivion já nascem escuros: a noite não inverte nada neles.
- Opções ▸ Animações da ficha: Completas · Leves · Automático (o automático mede o computador)
- ===== fase 3 (5.4): telas de entrada =====
- título: menu vertical de losangos (Iniciar aventura, Continuar sessão, Mesa online, Mapa de Terra-Mar)
- estante: título e barra de botões
- janelas: forja, nação, confirmações
- 5.4.1: o fundo desfocado das fotos também é desinvertido no modo noite (antes só a foto da frente)

## patches61.py

- ===== Terra-Mar 5.6 (fase 5: acabamento) =====
- --- Opções: cartões de prévia das quatro aparências (os interruptores continuam embaixo) ---
- --- bug antigo: "Desligada.." / "Ativa agora.." (o estado já termina em ponto e o template põe outro) ---
- --- Habilidades: recarga em contador circular (anel com a fração já recarregada e o que falta no meio) ---
- --- animações prometidas no plano ---
- título: convite da trilha ganha classe (pulso suave enquanto a trilha não tocou)
- rolagem da ficha: crítico/falha marcados, losango e total com classe (raios, tremor, total contando)
- subida de nível: o número do losango NVL da vitrine ganha classe (a medalha lê dali)
- --- verificação 5.6: "Lv." das habilidades ganha classe (cor de rótulo legível em todas as aparências) ---
- --- verificação 5.6: interruptores de aparência com nome e estado para leitor de tela ---
- --- verificação 5.6: mapa tático sem foto em Blood/Oblivion virava um xadrez cinza-claro sobre o fundo escuro ---
- --- verificação 5.6: fundos escuros das janelas à noite saíam sépia (o filtro noturno também gira o matiz e
-     ajusta saturação e brilho; a cor "invertida" não descontava isso). Calculado para dar o azul-marinho exato. ---
- --- verificação 5.6: campo sem valor no estado (ficha antiga ou editada à mão) aparecia escrito "undefined" ---
- --- 5.6.2: a arte do herói em formato incomum (AVIF, BMP, SVG...) aparecia ao escolher e sumia ao reabrir o app ---
- (a validação ao carregar só aceitava PNG/JPEG/WebP/GIF; itens e habilidades já aceitavam qualquer imagem)
- ao escolher: formatos incomuns sempre viram PNG (com transparência) ou JPEG, que abrem em qualquer lugar
- --- 5.6.2 (causa principal): ao reabrir o app e entrar por "Continuar" (ou clicando no herói já aberto na estante),
- a arte continuava guardada em portraits[nome], mas a foto exibida (state.portrait) ficava vazia.
- --- 5.6.3 (fuzz de dados): renomear na estante um herói que NÃO está aberto deixava a arte presa no nome antigo ---
- --- 5.6.3 (fuzz de dados): ao abrir um herói da estante, a aplicação "exata" zerava por um instante as artes de TODOS os heróis
- (só voltavam quando a transição de tela terminava). Se algo gravasse nesse meio-tempo, as artes podiam ir embora.
- As artes são da estante inteira, não de um herói: ficam como estão, a menos que a ficha aplicada traga as suas.
- --- 5.6.3 (fuzz de dados): "Ctrl+Z desfaz" ao tirar um herói da estante não funcionava se a pessoa apagasse
- logo depois de criar/abrir/renomear (o histórico só anota 0,65 s depois da última mudança). Agora apagar anota
- o antes e o depois na hora.
