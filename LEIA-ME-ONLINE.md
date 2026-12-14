# Fabulas: Terra-Mar · Ficha e mesa online — guia da 5.0

A ficha do herói e a mesa online num app só. O mestre abre a mesa no PC dele, os jogadores entram pelo PC (Radmin VPN) ou pelo celular, e o **Painel do Mestre** cuida das contas: turnos, combate, condições, criaturas, recompensas, diário e clima.

## Começo rápido

1. **Instale** com o `Ficha-Terra-Mar-Setup-5.0.0.exe` (ou use a pasta `win-unpacked`, veja abaixo).
2. Abra o app, clique em **Iniciar aventura** e escolha (ou crie) o herói na **Estante de heróis**.
3. **Mestre:** botão **Online** (canto de baixo) → **Conexão** → **Abrir a mesa**. Passe aos jogadores o **endereço do Radmin VPN** e o **código da mesa** (botão *Copiar convite*), ou mostre o **QR code** para quem vai jogar pelo celular.
4. **Jogador no PC:** botão **Online** → **Conexão** → endereço, código e nome → **Entrar**.
5. **Mestre:** tecla **P** (ou o botão **Painel**) abre o **Painel do Mestre** em tela cheia.

## Instalar e atualizar

- **Instalador (recomendado):** `Ficha-Terra-Mar-Setup-<versão>.exe`. Instala para o seu usuário (não pede administrador), cria atalho na área de trabalho e no Iniciar.
- **Atualização automática:** o app instalado procura versão nova ao abrir (e a cada 3 horas) no GitHub do Terra-Mar, **baixa sozinho** e avisa no canto da tela: *Versão X pronta — Reiniciar e atualizar*. Se você só fechar o app, a versão nova entra na próxima vez que abrir. Também dá para procurar na hora em **Ajuda ▸ Procurar atualização**.
- **Pasta solta (`win-unpacked`):** continua funcionando como antes, mas **não se atualiza sozinha**.
- **Primeira vez instalando (vindo da pasta solta):** as fichas do app instalado ficam em `Documentos\Fabulas Terra-Mar\Fichas`. Para trazer as antigas: **Ficha ▸ Trazer fichas de outra pasta…** e escolha a pasta `Fichas` que ficava ao lado do app antigo. O app copia tudo (sessão, heróis, mesa) e reinicia; o que já havia fica guardado em `Fichas\_antes-da-importacao`.

## Onde ficam as fichas

| O quê | Onde |
|---|---|
| Sessão atual (abre sozinha) | `Fichas\_sessao.json` |
| **Backup de cada herói** | `Fichas\herois\<nome>-<id>.json` (atualizado sozinho a cada mudança e ao fechar) |
| Mesa do mestre (jogadores, bestiário, catálogo, diário…) | `Fichas\mesa\` (backups diários em `Fichas\mesa\backups`) |
| Efeitos sonoros enviados pelo mestre | `Fichas\mesa\sons\` |

- `Fichas` = `Documentos\Fabulas Terra-Mar\Fichas` no app instalado, ou a pasta ao lado do `.exe` na versão em pasta.
- **Restaurar um herói apagado:** na Estante de heróis, **Restaurar herói** lista todos os heróis guardados; **Trazer de volta** recoloca na estante.
- **Levar um herói para outro PC:** copie o arquivo dele de `Fichas\herois` e use **Ficha ▸ Carregar ficha…** (Ctrl+O) no outro PC.
- **Ficha ▸ Abrir o backup dos heróis** abre a pasta.

## Mestre: abrir a mesa

- Todos os PCs precisam do **Radmin VPN** ligado e na mesma rede do Radmin. O app mostra o seu endereço Radmin (começa com 26.).
- **Conexão** também tem **Testar conexão** (confere se a porta responde), **Parar a mesa** e os **backups** (fazer agora e restaurar).
- O app de todos precisa ser da **mesma versão**.

## Painel do Mestre (tecla P)

| Seção | O que faz |
|---|---|
| **Grupo** | cartões de cada jogador (PV/PA, condições, habilidades prontas e em recarga, pontos e moedas); **ações em grupo** (dano, cura, condição, restaurar PA e parry, avisar) e **pedir teste** (a CD fica com você) |
| **Combate** | ordem de iniciativa, **Passar turno**, criaturas com ataques e habilidades, condições do documento *Danos Elementais e Sub-efeitos*, **Fim de combate** |
| **Mostrar** | imagem ou texto na tela de todos |
| **Bestiário** | criaturas e NPCs da mesa (imagem, categoria, PV/PA, ataques, habilidades, sub-efeitos, notas secretas, rolagens públicas ou secretas); **Pôr em combate** com quantidade |
| **Recompensas** | **XP** (vira pontos que o jogador distribui: +1 atributo, +5 PV máx ou +5 PA máx), **moedas**, **itens do catálogo**, **loja do comerciante** e histórico |
| **Diário** | registra sozinho rolagens, combate, testes, tempo, recompensas, sons e suas mensagens; **sessões**, **notas** (★ importante, 🔒 segredo), resumo **"Da última vez…"** e **exportar para o Discord** |
| **Deuses / Classes** | divindades e linhas de classe da mesa |
| **Músicas** | lista de músicas (YouTube, Spotify ou arquivo) tocando para todos |
| **Sons & Clima** | 18 efeitos para todos, efeitos próprios (arquivo ou link), **ambiente em loop** (chuva, vento, fogueira, floresta, mar, taverna, caverna, noite) e rolagens secretas |

O relógio (**Turno · Dia · Semana**) fica no alto: **Passar turno** recarrega as habilidades de todas as fichas.

## Jogadores no celular

A mesa entrega a própria ficha pelo navegador: **não precisa instalar nada no celular**.

1. Mestre: **Conexão ▸ Jogadores pelo celular** mostra um **QR code**.
2. Jogador: aponta a câmera do celular para o QR (ou digita o endereço no navegador). A ficha abre já com o **endereço e o código da mesa**; ele põe o nome e toca em **Entrar**.
3. No celular, a ficha fica em uma coluna, com as abas numa faixa que rola de lado.

**Atenção:** o **Radmin VPN só existe para Windows** (não tem app de celular). Para o celular alcançar a mesa:

- **Mesmo Wi-Fi do PC do mestre:** funciona direto. É o endereço que o QR usa por padrão.
- **Jogador longe (outra casa):** use o **Tailscale** (grátis, tem app para Android e iPhone). Instale no PC do mestre e no celular, entre com a mesma conta, e escolha "Tailscale" na lista de redes acima do QR. O **ZeroTier** também serve.
- Se o celular não abrir a página: o **Firewall do Windows** do PC do mestre precisa liberar o app (na primeira vez que a mesa abre, o Windows pergunta: marque *Redes privadas*).

## Sons, música e anúncios

- **Opções ▸ Trilha:** volume da música e **Bloquear anúncios nas músicas** (ligado por padrão). O bloqueador age em três camadas: (1) antes do vídeo começar, tira a lista de anúncios da resposta do YouTube — o player nem fica sabendo que havia anúncio; (2) corta os endereços de anúncio e rastreamento; (3) se algum ainda aparecer, ele some da tela e fica mudo no mesmo instante e é pulado. Vale no player da mesa e na janela do YouTube (vídeos que não deixam tocar fora do YouTube). Funciona no app do PC; no navegador do celular vale o bloqueador do próprio celular.
- **Opções ▸ Clima da mesa:** volume dos efeitos e do ambiente (separados da música) e **dados animados** (Ligado · Rápido · Desligado).

## Publicar uma versão nova (para o app instalado se atualizar sozinho)

O código fica no GitHub em **GabrielCS-23/Terra-mar-ficha** (público — o app baixa as versões sem senha). Quem monta o instalador é o próprio GitHub (GitHub Actions), então não precisa de token nem de rodar nada no PC:

1. Aumente o número em `"version"` no `app/package.json` (por exemplo `5.0.2`). O app só atualiza se a versão publicada for maior que a instalada.
2. Faça o commit e crie a etiqueta da versão com o mesmo número: `git tag v5.0.2` e `git push --tags` (ou crie a Release pela página do GitHub com a tag `v5.0.2`).
3. Em uns 10 minutos a aba **Actions** do repositório termina e a **Release** aparece com `Ficha-Terra-Mar-Setup-<versão>.exe`, `latest.yml` e `.blockmap`. Não apague esses arquivos.
4. Quem já tem o app instalado recebe o aviso "Atualização pronta" na próxima vez que abrir (ou em até 3 horas com o app aberto).

Para gerar no próprio PC (sem publicar): na pasta `app`, `npm install` e depois `npm run instalador` (sai em `dist\`) ou `npm run dist` (pasta solta em `dist\win-unpacked`).

## Problemas comuns

- **"npm run dist" não gera a pasta `dist`:** veja a mensagem no fim do terminal. O mais comum é `Cannot create symbolic link`: rode o terminal **como administrador** uma vez, ou ligue o **Modo de Desenvolvedor** do Windows (*Configurações ▸ Sistema ▸ Para desenvolvedores*).
- **Jogador não conecta:** confira o Radmin (mesma rede), o código da mesa, e use **Testar conexão** dos dois lados.
- **Celular não abre a página:** mesmo Wi-Fi (ou Tailscale ligado nos dois) e o Firewall do Windows liberando o app em redes privadas.
- **Música do YouTube não toca no quadro:** alguns vídeos não deixam tocar fora do YouTube; o app toca pela janela do YouTube automaticamente (botão *Mostrar vídeo* para ver).

## Atalhos da ficha

| Tecla | O que faz |
|---|---|
| `1`–`9`, `0` | troca de aba |
| `D` | rola 1d20 |
| `T` | passa um turno (fora da mesa online) |
| `P` | abre/fecha o Painel do Mestre |
| `Ctrl+Z` / `Ctrl+Shift+Z` | desfazer / refazer |
| `Ctrl+K` | anotação rápida |
| `Esc` | fecha janelas e painéis |
| `F11` | tela cheia |
| `Ctrl+S` / `Ctrl+O` | salvar / carregar ficha |

## Histórico de versões

### Novidades da 5.6.5 — Estante e menus das habilidades

- **Corrigido:** na Estante de Heróis, os cartões ficavam sempre em Nível 1 e Poder 0. Agora mostram o nível e o poder da ficha de cada herói e acompanham na hora o herói aberto. No modo Editar, o nível de um herói com ficha não se digita mais: ele vem do poder. Heróis criados só na estante, sem ficha, continuam com o campo.
- **Corrigido:** os menus das habilidades (Recarga, Recupera, Alvos, Lv.) abriam por baixo da habilidade seguinte, que passava por cima deles. Agora a linha com o menu aberto fica na frente, nas 4 aparências.

### Novidades da 5.6.4 — Código-fonte organizado

Mudança só por dentro: para quem joga, a ficha é a mesma.

- Até a 5.6.3, a ficha era montada aplicando cerca de 230 substituições de texto, espalhadas em 20 arquivos de patch, sobre o modelo original. Agora o código-fonte é o próprio modelo, dividido em arquivos por tela, aba, janela e parte da lógica (`fonte/ficha/`). Na migração, a ficha gerada saiu idêntica byte a byte à da 5.6.3.
- Os módulos foram para `fonte/modulos/`. Os dois que formam o modo online ganharam nomes claros: `mesa-cliente.js` e `mesa-interface.js`.
- `fonte/LEIA-ME.md` explica onde fica cada coisa. `fonte/HISTORICO.md` guarda as notas das mudanças antigas.
- `fonte/versao.py` troca a versão do app nos 5 lugares de uma vez.
- `ferramentas/lint.py` confere o JavaScript com o ESLint. A varredura achou só código morto (3 funções e uns 15 valores nunca usados), que foi removido.

### Novidades da 5.6.3 — Investigação dos dados e do celular

Um teste automático passou a criar, abrir, editar, renomear, trocar a arte, apagar e desfazer heróis em ordem aleatória, fechando e reabrindo o app no meio. Foram 80 rodadas, e cada resultado era conferido contra o que deveria existir. Isso achou e corrigiu:

- **Renomear pela estante um herói que não está aberto** deixava a arte dele para trás (ela ficava presa no nome antigo).
- **Ao abrir um herói**, as artes de toda a estante sumiam por uma fração de segundo. Se o app gravasse justo nesse instante, elas podiam se perder.
- **"Ctrl+Z desfaz"** ao tirar um herói da estante não funcionava se fosse feito logo depois de criar, abrir ou renomear.

No celular (ficha aberta pelo navegador):

- A ficha inteira escorregava para o lado ao trocar de aba (o título e as bordas ficavam cortados).
- O título da Estante de Heróis saía da tela.
- Nos atributos, o quadro MOD cobria o botão "+". Agora a linha vira duas.
- Na mochila, os botões de duplicar/remover e a quantidade ficavam fora da tela.
- Os botões **Descanso** (Status) e **Exportar** (Anotações) ficavam escondidos fora da tela.

Outros acertos:

- Botões escolhidos curtos (Normal/Vantagem, Recentes/Antigas, Todas…) tinham o texto em cima da parte apagada do brilho e ficavam difíceis de ler. Agora o fundo é cheio.
- Player de música: se o YouTube não carregasse na abertura do app e carregasse depois, podiam nascer dois players do YouTube. Agora é sempre um só.

Também foram conferidos: as 12 seções do Painel do Mestre nas 4 aparências (sem problemas) e uma sessão de 25 minutos com mestre e 4 jogadores (cerca de 34 mil ações), sem vazamento de memória e sem a ficha ficar mais lenta.

### Novidades da 5.6.2 — Arte do herói

- **Corrigido:** depois de reabrir o app (por exemplo, após atualizar) e entrar por "Continuar", a arte do herói não aparecia. Ela continuava guardada, mas a foto da ficha ficava vazia. Agora aparece sempre.
- **Corrigido:** artes em formatos menos comuns (AVIF, BMP, SVG…) apareciam ao escolher e sumiam ao reabrir. Agora qualquer imagem é convertida para PNG/JPEG na hora de escolher.
- Na primeira abertura da 5.6.2, o app procura nas cópias de segurança automáticas alguma arte perdida pelo problema acima e a devolve sozinho (só para heróis que ainda existem e que estão sem arte).

### Novidades da 5.6.1 — Player de música

- **Sem travada ao adicionar música:** adicionar, mover ou remover uma faixa que não está tocando não faz mais a música atual saltar para todos (antes, qualquer mudança na lista forçava um salto e o YouTube carregava de novo). A lista na tela só cria o que entrou e só tira o que saiu, sem piscar.
- **YouTube sem lagadas:** a sincronia só corrige uma diferença grande (mais de 4 s), com a música tocando firme e sem corrigir de novo logo em seguida — antes, com internet oscilando, ela saltava no meio do carregamento e o YouTube entrava num ciclo de engasgos. Enquanto carrega, o cartão mostra "carregando…".
- **Troca de faixa mais rápida:** um player do YouTube só, reaproveitado de música em música (antes era recriado a cada faixa), com a API do YouTube carregada logo que o player abre.
- **Vídeos de gravadora (sem incorporação):** a janela do YouTube é reaproveitada entre faixas (antes o youtube.com inteiro abria de novo a cada música), fica pausada um tempo em vez de fechar ao parar, toca em 144p enquanto escondida (o áudio do YouTube não depende da qualidade do vídeo — menos banda, menos carregamento) e o app lembra quais vídeos não aceitam o player embutido, indo direto para a janela.
- **Bloqueador de anúncios mais forte:**
  - mais 20 endereços de anúncio e rastreio cortados (de 22 para 42);
  - a janela do YouTube fica muda no mesmo instante em que um anúncio começa;
  - o pulador vigia só o player (antes acordava a cada mudança da página do YouTube, que muda o tempo todo): reage ao anúncio na hora, avança até o fim em 16×, clica em "Pular" e, se a duração do anúncio ainda não chegou, avança assim que chegar;
  - o aviso "bloqueador de anúncios detectado" do YouTube some e a música continua.

### Novidades da 5.6 — Redesign, fase 5: acabamento e verificação

- **Prévias das aparências em Opções:** quatro cartões com uma miniatura de cada paleta (Terra-Mar de dia, Terra-Mar estrelado, Blood e Oblivion). Um clique troca a aparência; o cartão em uso ganha o selo "Em uso" e o brilho de metal. Os interruptores continuam embaixo.
- **Recarga em anel:** em Habilidades, cada habilidade recarregando mostra um anel com quanto da recarga já passou e o que falta no meio (turnos, dias, ou dias corridos da semana).
- **Dados:** o total conta até o valor (quando os dados animados estão desligados); sucesso extremo solta raios atrás do losango e a falha extrema treme com um brilho vermelho.
- **Números do topo:** PV, PA, Poder e moedas piscam vermelho quando descem e verde quando sobem.
- **Subida de nível:** medalha girando com raios, feixe de luz e fagulhas, sem atrapalhar os cliques. Não dispara ao trocar de herói nem ao abrir a ficha de outro jogador.
- **Título:** o convite "clique na tela para ouvir a trilha" pulsa devagar enquanto a trilha não tocou.
- **Guia rápido** atualizado: aparências, animações, menu do título e Painel do Mestre.
- **Verificação completa da ficha:** um auditor automático percorreu as 4 aparências × 11 abas, a estante e as janelas (148 telas), medindo o contraste nos pixels reais, texto cortado, sobreposto ou fora da tela, botões sem nome, imagens quebradas e erros. Os alertas de contraste caíram de 2.735 para 177, e o que sobrou é decorativo ou apagado de propósito (ranks ainda bloqueados). Correções:
  - à noite, as janelas escuras (estante, nação, forja, confirmações, rolagem) saíam em sépia; agora são azul-marinho de verdade;
  - o pulso dos números do topo nunca funcionava depois de entrar na ficha (ficava vigiando a tela do título);
  - o mapa tático vazio em Blood e Oblivion era um xadrez cinza-claro; agora segue a aparência;
  - categorias das anotações (Sessão, Pessoa, Segredo…) ficavam escuras demais em Blood e Oblivion;
  - o botão "Foto" das anotações acendia como se estivesse selecionado;
  - rótulos das moedas, "Lv." das habilidades, o convite do retrato e o contador do chip escolhido ficaram legíveis;
  - "Desligada.." / "Ativa agora.." com ponto duplicado em Opções;
  - o interruptor do céu noturno não tinha nome para leitor de tela;
  - um campo sem valor (ficha antiga ou editada à mão) aparecia escrito "undefined"; agora fica vazio.

### Novidades da 5.5 — Redesign, fase 4: a mesa online

- **Mesa nas três aparências:** em Blood e Oblivion, o Painel do Mestre, o painel pequeno, o chat, os avisos, a barra de turnos e todas as janelas da mesa deixaram o azul-marinho e seguem a aparência (preto e carmesim, ou violeta e noite). As cores com sentido de jogo continuam as mesmas: PA azul, vida verde, dano vermelho, ouro e as cores das moedas e dos tipos de dano.
- **Painel do Mestre:** céu da aparência com brilho no alto e o brasão ao fundo (bússola, rosa ou olho); cabeçalho de cada seção em vidro com o fio de luz e uma varredura de luz ao trocar de seção; blocos com o fio no topo e entrada em cascata.
- **Janelas da mesa** (XP, loja, catálogo, exportar o diário, mostrar aos jogadores, escolher alvo, busca, backups) **e o painel pequeno:** vidro da aparência com o fio de luz, sobre um fundo sólido, legível mesmo no celular e no modo de animações leves.
- **Correção:** o brasão da aparência (bússola, rosa, olho) nunca chegava a aparecer no fundo dos painéis da ficha, porque as cores do desenho eram codificadas duas vezes. Agora aparece, discreto, na ficha e no Painel do Mestre.
- **Correção:** seções que se redesenham sozinhas logo depois de abrir (Músicas, Sons & Clima) não repetem mais a animação de entrada; o que chega depois já aparece pronto.

### Correção 5.4.1

- **Fotos no modo noite:** o retrato do herói voltou a aparecer com as cores certas no modo noite de Terra-Mar (a sombra nova da vitrine apagava o filtro que desfaz a inversão). O fundo desfocado atrás das fotos de itens, habilidades, anotações e aliados também deixou de sair invertido.

### Novidades da 5.4 — Redesign, fase 3: as telas de entrada

- **Título com menu de jogo:** Iniciar aventura, Continuar sessão (quando há uma sessão salva), Mesa online e Mapa de Terra-Mar, em itens de vidro com losango de cristal. O item escolhido ganha o feixe de luz e a tecla Enter; as setas ↑ ↓ andam pelo menu e Enter confirma. Os botões de música viraram teclas da barra de comandos.
- **Estante de heróis:** cartas com o nome em Cinzel e a placa escura de Nível e Poder no pé, barra de botões (Editar heróis, Novo herói, Restaurar, Continuar) no estilo novo, título com brilho da aparência.
- **Janelas de entrada** (história da nação, trocar de raça ou de origem, forja de PV/PA/desvio, heróis guardados, aviso de atualização): vidro da aparência com o fio de luz, cartões, campos e botões das peças novas.
- **Abertura do app:** a barra de carregamento virou uma barra de PV com losangos nas pontas e a porcentagem ao lado.

### Novidades da 5.3 — Redesign, fase 2: o conteúdo da ficha

- **Todas as abas no visual novo:** cartões de vidro com borda da aparência que sobem de leve ao passar o mouse, subtítulos com losango de cristal e filete de metal, campos de vidro com halo no foco, botões comuns em vidro e os dourados em metal com brilho.
- **Placas de número** (Nível, PV, PA, Rank, modificadores, tabela de níveis) escuras com o número claro; PV e PA mantêm a cor da barra.
- **Alternâncias** (Normal/Vantagem, Recentes/Antigas, filtros das anotações, Ativas/Passivas): o escolhido ganha o feixe de luz e os outros ficam apagados.
- **Losangos de ícone** (atributos, status, equipamento) em cristal; o rank atual da linha de evolução em metal; dados da aba Mesa como peças de vidro que sobem no mouse.
- **Janelas da ficha** (anotação rápida, atalhos, forja, confirmações) em vidro com o fio de luz no topo.
- **Mapa** com a barra e o painel no vidro escuro da aparência, a aba escolhida com o feixe e a ferramenta ativa em metal.
- No Terra-Mar de dia o marfim deu lugar ao branco-gelo. Tudo vale nas quatro aparências.

### Novidades da 5.2 — Redesign, fase 1: as aparências

- **Blood e Oblivion com o visual novo:** a mesma moldura do Terra-Mar (vidro, placas, menu com losangos e feixe, vitrine, placa do nome, barra de comandos), cada um com a sua paleta: cristal rubi, feixe carmesim e ouro velho no Blood; cristal ametista, feixe violeta e âmbar no Oblivion.
- **Brasão e partículas por aparência:** bússola e fagulhas de luz no Terra-Mar, rosa de espinhos e brasas no Blood, olho do horizonte e poeira do vazio no Oblivion; à noite, estrelas piscando no lugar das fagulhas.
- **Painel do Mestre e cartões de rolagem** seguem a paleta da aparência escolhida.
- **Opções ▸ Animações da ficha:** Automático (padrão: alivia sozinho se o computador não acompanhar), Completas ou Leves.
- **Correção:** com a aparência Oblivion, ligar o céu noturno invertia a ficha inteira (ficava clara, com as imagens em negativo). Agora o Blood e o Oblivion ficam escuros à noite.

### Novidades da 5.1 — Céu de Granblue (visual novo)

- **Visual inspirado em Granblue Fantasy (Relink e Versus):** painel central de vidro sobre o céu, barra superior clara com placas escuras de Poder, PV, PA e moedas, menu lateral com losangos de cristal e um feixe de luz que desliza até a aba escolhida, título da aba com um brilho que passa a cada troca, brasão-bússola discreto no fundo do painel.
- **Vitrine do herói:** a arte do herói ganha brilho e sombra; sem arte, aparece um emblema de cristal no lugar da caixa listrada. A placa com nome, nível, PV e PA ficou escura e inclinada, como a placa de personagem do Relink.
- **Barra de comandos embaixo** (como a dos jogos): teclas em destaque e botões da Estante e do início no mesmo estilo.
- **Estante de heróis:** cartas de vidro que sobem ao passar o mouse; nações com zoom suave na arte.
- **Painel do Mestre e chat:** o menu do painel usa os mesmos losangos e o feixe; as rolagens no chat viraram cartões no estilo do Foundry (cabeçalho com o nome, total numa caixa grande, veredito em destaque).
- **Animações:** céu que respira devagar e acompanha o mouse, raios de sol, fagulhas de luz nas bordas, números de PV/PA que pulsam ao mudar. Em computadores mais fracos o app percebe sozinho e passa para o modo leve (sem as animações contínuas). Quem usa "reduzir movimento" no Windows fica sem as animações.
- O céu noturno e as aparências Blood e Oblivion continuam funcionando (Blood e Oblivion mantêm o visual próprio).

### Novidades da 5.0.1 — bloqueador de verdade, varredura e acabamento

- **Anúncios cortados antes de tocar:** o bloqueador agora entra no YouTube antes de qualquer script da página e tira a lista de anúncios da resposta do vídeo (o mesmo princípio dos bloqueadores de navegador). O anúncio nem chega a ser carregado; se algum escapar, fica invisível e mudo na hora e é pulado.
- **Varredura de código:** análise estática de todos os módulos e do servidor, e um teste de "bombardeio" que manda milhares de mensagens reais e embaralhadas para a mesa. Corrigido: duas funções "copiar" com o mesmo nome (uma apagava a outra), mensagens com campos maliciosos que faziam o servidor descartar a ação com erro, nome repetido no chat ("Ana · Ana") e na lista de jogadores.
- **Design:** cabeçalho no mesmo estilo em todas as seções do Painel do Mestre (Bestiário, Mostrar, Deuses, Classes, Músicas, Conexão); abas do painel pequeno sempre numa linha só; aba Conexão do jogador com cartão de status (mesa, código, latência) e volumes de efeitos/ambiente e dados animados ali mesmo; no celular o painel ocupa a tela inteira e os avisos de chat somem quando o chat é aberto.
- **Atualização pelo GitHub:** o instalador é montado e publicado automaticamente pelo GitHub Actions a cada versão nova.

### Novidades da 5.0 — Fase 7: solidez e fechamento

- **Jogadores pelo celular:** a mesa entrega a ficha pelo navegador (sem instalar nada no celular), com **QR code** na Conexão do mestre que já leva o endereço e o código da mesa; ficha ajustada para tela pequena. O Radmin VPN não tem app de celular: o QR usa o Wi-Fi da casa por padrão, e para jogadores longe dá para usar Tailscale ou ZeroTier (lista de redes acima do QR).
- **Bloqueador de anúncios nas músicas** (Opções ▸ Trilha, ligado por padrão), no player da mesa e na janela do YouTube.
- **Backup por herói** em `Fichas\herois`, **Restaurar herói** na estante (inclusive os apagados) e levar herói para outro PC.
- **Instalador e atualização automática** pelas Releases do GitHub (GabrielCS-23/Terra-mar-ficha); no app instalado as fichas moram em `Documentos\Fabulas Terra-Mar\Fichas`, com **Ficha ▸ Trazer fichas de outra pasta…** para importar as antigas.
- **Revisão geral:** teste longo com mesa cheia (mestre + 5 jogadores no PC + 1 no celular agindo ao mesmo tempo) e este guia reescrito.

### Novidades da 4.20.1 — sons novos

- **Todos os sons embutidos refeitos**, originais, com cara de jogo de aventura e gravados em qualidade de estúdio (pasta `assets/sfx`). Agora todos saem **fortes e no mesmo volume**.
- **18 efeitos**: aos 12 de antes somam-se **Baú** (dobradiça, tampa e brilho do tesouro), **Segredo** (frase de descoberta), **Item** (fanfarra), **Cura**, **Golpe** e **Portal**.
- **Ambientes refeitos** com muito mais detalhe: chuva com gotas e calhas, vento com rajadas e assobio, fogueira estalando, floresta com pássaros variados, ondas do mar, taverna com burburinho, canecas e risadas, caverna com gotas e eco, noite com grilos e coruja. Cada um é um trecho longo que se repete sem emenda.
- O dado rolando, o crítico e a falha extrema também ganharam sons novos.

### Novidades da 4.20 — Fase 6 da 5.0: Clima da mesa

- **Sons & Clima no Painel do Mestre** (Som → Sons & Clima).
- **12 efeitos embutidos**, tocados para toda a mesa na hora: Porta, Espadas, Trovão, Rugido, Moedas, Magia, Sino, Explosão, Flecha, Passos, Uivo e Coração. São gerados pelo próprio app: não dependem de internet nem de arquivos. "Só ouvir aqui (testar)" toca só para você.
- **Meus efeitos:** adicione um arquivo de áudio (mp3, ogg, wav, m4a ou webm, até 4 MB; fica guardado na pasta `sons` da mesa e os jogadores baixam do seu servidor) ou o link direto de um áudio, com nome e ícone. Até 40.
- **Ambiente em loop:** Chuva, Vento, Fogueira, Floresta, Mar, Taverna, Caverna e Noite, quantos quiser ao mesmo tempo, cada um com intensidade. Tocam por baixo da música, entram e saem suavemente, valem para quem chegar depois e voltam se a mesa reiniciar. "Parar tudo" desliga.
- **Opções da ficha → Clima da mesa** (de cada aparelho): **volume dos efeitos** (com botão Testar) e **volume do ambiente**, separados do volume da música, e **Dados animados** (Ligado · Rápido · Desligado).
- **Dados animados:** ao rolar, o dado dourado (d4, d6, d8, d10, d12 ou d20, do tipo rolado) cai girando, chacoalha com som e para no resultado; com vantagem/desvantagem aparecem os dois, com o descartado apagado; fórmulas como 3d6 mostram cada dado. **Crítico** ganha brilho, raios e fanfarra; **falha extrema** treme em vermelho.
- **Rolagens:** a opção "Minhas rolagens são secretas" também fica nesta seção (só você vê; entram no Diário como segredo). No **Bestiário**, cada criatura escolhe se as rolagens dela são **públicas** (os jogadores veem o dano rolado no chat) ou **secretas** (só você).
- O Diário registra os efeitos tocados e o ambiente ligado/desligado.

### Novidades da 4.19 — Fase 5 da 5.0: Diário da sessão

- **Diário no Painel do Mestre** (Preparo → Diário). Só os mestres veem; fica salvo no arquivo `diario.json` da mesa (entra nos backups).
- **Registro automático:** rolagens (com quem rolou e o resultado; as secretas do mestre já entram como segredo), dano, cura e condições do Grupo e do Combate, ataques e habilidades das criaturas, habilidades com alvo dos jogadores, início e fim de combate, quem entrou na ordem, criaturas que caíram, turnos/dias/semanas, testes pedidos (com a CD) e o resultado de cada um, recompensas, compras, pontos distribuídos, músicas tocadas e as mensagens do mestre no chat.
- **Sessões:** dê um nome (opcional) e **Abrir Sessão N** — o chat anuncia "Começa a Sessão N". Tudo o que acontece fica marcado nela até **Encerrar sessão**. O que acontece fora de uma sessão continua registrado em "Fora de sessão".
- **Notas do mestre:** escreva e **Anotar** (Ctrl+Enter), com **★ Importante** e **🔒 Segredo**. Em qualquer linha dá para marcar ★/🔒, editar notas e apagar (com confirmação).
- **Filtros e busca:** escolha a sessão (atual, anteriores, fora de sessão ou o diário todo), filtre por tipo (Rolagens, Combate, Testes, Tempo, Recompensas, Músicas, Mestre, Notas), "Só importantes" e busca por texto.
- **"Da última vez…":** quando uma sessão é encerrada, o painel monta um resumo dela (combates e quem caiu, dias que passaram, recompensas, o que foi marcado como importante e onde o grupo parou). Edite à vontade, **Salvar**, e **Mostrar a todos** abre o resumo na tela de cada jogador. Segredos nunca entram.
- **Exportar para o Discord:** texto formatado com horário e ícones, sem os segredos, dividido em partes de até 2000 caracteres (o limite do Discord), cada uma com o botão **Copiar**.
- Correções: com a janela de distribuir pontos, a loja ou a exportação aberta, as teclas não disparam mais os atalhos da ficha, e o **Esc** fecha só a janela (antes fechava o Painel do Mestre junto).

### Novidades da 4.18 — Fase 4 da 5.0: Recompensas e progressão

- **Recompensas no Painel do Mestre** (Preparo → Recompensas), em quatro abas: **Dar**, **Catálogo**, **Loja** e **Histórico**.
- **Dar:** marque quem recebe (clique na linha, ou Todos · Só online), escreva um motivo opcional e dê **pontos de XP** (atalhos +5/+10/+20/+30), **moedas** (Pristina, Septins e Pratania, sem limite para o mestre) ou um **item do catálogo** com quantidade. Tudo entra direto na ficha, e o jogador recebe o aviso.
- **XP vira pontos para distribuir:** a ficha do jogador mostra o aviso dourado **"X pontos para distribuir"** (canto de baixo, acima do botão Mesa). Na tela de distribuição, **1 ponto = +1 num atributo, +5 de PV máx ou +5 de PA máx**, com + e −, o valor novo e o modificador que sobe. **Confirmar** aplica; o que sobrar fica guardado. Com a ficha travada no combate, só dá para distribuir depois.
- **Catálogo de itens da mesa** (até 200, só o mestre vê): nome, imagem, peso (slots da mochila), quantidade, descrição, etiquetas e preço sugerido. O item vai para a mochila do jogador como um item comum da ficha.
- **Loja do comerciante:** escolha os itens do catálogo, o preço em cada moeda e o estoque (vazio = sem limite), dê um nome e **abra a loja**. Os jogadores veem o botão 🛒 na ficha, conferem a carteira e compram; o servidor confere as moedas e o estoque, desconta e entrega o item. Fechar a loja some o botão na hora.
- **Histórico:** tudo o que foi dado, comprado e distribuído, com data, quem recebeu e o motivo, com filtros. Fica salvo na mesa (entra no Diário da próxima versão).
- O **Grupo** mostra os pontos guardados e as moedas de cada jogador.
- **Avisos ao jogador:** agora ele recebe o aviso também do **Dano** e da **Cura** manuais da aba Combate e do que as condições fazem a cada turno (antes só os ataques de criatura avisavam).

### Novidades da 4.17 — Fase 3 da 5.0: Bestiário

- **Bestiário no Painel do Mestre** (Preparo → Bestiário): suas criaturas ficam guardadas **na mesa** (no arquivo da mesa, junto com o backup), só os mestres veem, e sobrevivem a fechar e reabrir o app. Até 150.
- **Ficha de criatura:** nome, imagem (reduzida sozinha), tipo (Criatura · NPC · Chefe), **categoria** (de Aldeões a Criaturas lendárias), lado, PV, PA, bônus de iniciativa, etiquetas, **ataques** (dano, tipo físico ou elemental, aplicações, alcance), **habilidades** com recarga, **sub-efeitos** e anotações secretas.
- **Busca e etiquetas**, e em cada cartão: **Pôr em combate** (com quantidade — entram numeradas na ordem, com iniciativa rolada), Editar, Duplicar e Apagar (com confirmação). O botão **Importar modelos deste aparelho** traz os modelos antigos que estavam salvos só no computador.
- **Sub-efeitos pelo documento "Danos Elementais e Sub-efeitos":** a criatura escolhe até 6; eles ativam na **3ª aplicação** do elemento e duram enquanto a condição estiver ativa. Os valores fixos dobram a cada categoria acima de Aldeões (o editor já mostra o valor certo). Os que mexem em status (Anemia, Hipotermia, Chama Amarela…) descontam sozinhos a cada turno; **Hemotoxina** corta a cura pela metade; **Derretimento** faz o PA zerado não voltar no fim do combate; **Combustão** avisa a explosão na hora.
- **No combate:** o cartão da criatura mostra os **ataques** e **habilidades** como botões. Marque o alvo e clique no ataque: rola o dano, passa pelo PA, soma as aplicações e liga os sub-efeitos; o jogador atingido recebe o aviso. Habilidades entram em recarga e voltam com os turnos. O **👁** de cada inimigo mostra aos jogadores uma barra de vida **aproximada** no topo da tela.
- O formulário de novos inimigos ganhou **Salvar no bestiário** e os atalhos **Do bestiário**.
- Correções: dano elemental num jogador podia perder a condição aplicada (o painel repintava no meio da ação); o fim de combate não mostra mais a faixa "Semana" por engano.

### Novidades da 4.16 — Fase 2 da 5.0: Grupo, ações em grupo e pedir teste

- **Correções na aba Combate:** marcar e desmarcar não recarrega mais a aba inteira (só o cartão e o painel mudam); **clique no cartão** marca ou desmarca o alvo; cada alvo marcado aparece no painel de Ações com um **×** para desmarcar; trocar Barra, Tipo e Aplicações muda na hora; atualizações que chegam do servidor não roubam o campo em que você está digitando; ▲/▼ ficam desativados nas pontas; "caído" aparece no cartão; botões de confirmação voltam ao texto normal.
- **Grupo (Painel do Mestre):** cartões grandes de cada jogador em grade — retrato, PV/PA com − e +, condições ativas, status Frio, habilidades **prontas** e **em recarga** (com quantos turnos faltam), online/offline. Clique no cartão para marcar; atalhos Todos · Só online · Limpar.
- **Ações em grupo:** dano (com barra PA→PV/PV/PA, tipo elemental e aplicações), cura, só condição, condição livre, **Restaurar PA e parry** e **Avisar** (mensagem só para os marcados). Cada jogador recebe um aviso na ficha do que aconteceu ("Mestre: −12 PV…").
- **Pedir teste:** escolha o atributo (ou d20 puro) e a CD, e peça aos marcados. Cada jogador recebe um cartão com **Rolar**, que usa o modificador da própria ficha (vantagem/desvantagem valem) — a CD fica só com você. O resultado volta numa tabela: quem passou, quem falhou, quem ainda não rolou. Pela regra da ficha, dado 1–2 falha e 19–20 passa, independente da CD.
- O painel pequeno do mestre continua com a lista simples de Jogadores.

### Novidades da 4.15 — Fase 1 da 5.0: combate amarrado ao relógio

- **Aba Combate redesenhada** (Painel do Mestre): cabeçalho com a rodada e de quem é a vez, botões grandes (Iniciar combate · Próximo turno · Fim de combate), cartões de iniciativa com retrato, barras de PV/PA, status Frio e as condições coloridas; à direita o painel de **Ações** (alvos marcados, valor, barra, tipo de dano, aplicações, condição livre) e o formulário de novos inimigos.
- **Condições pelo documento "Danos Elementais e Sub-efeitos":** cada aplicação soma; **1, 3 e 6 aplicações** dão Lv.1, Lv.2 e Lv.3, e a duração (em turnos) volta a ser igual ao nível. Dano por turno de cada nível conforme as tabelas, com os efeitos extras: Frio tira 5/10/15 do status Frio (Frio em 0: −30% do PV por turno e 1d2 para agir), Ácido tira 30/100/300 de PA, Veneno conta o dano duas vezes, Eletricidade atordoa quem está sem armadura. O dano das condições passa pelo PA antes do PV. O painel mostra a tabela do elemento escolhido.
- **Rodada fechada passa o turno do relógio** (opção, ligada por padrão): quando a ordem dá a volta, as habilidades de todas as fichas recarregam — mesmo com as fichas travadas no combate.
- **Fora do combate**, o Passar turno do relógio faz as condições andarem um turno.
- **Fim de combate** (pede confirmação): encerra o combate, restaura PA e parry de todos os jogadores, volta o relógio para o Turno 1 e tira as condições de combate (as "até remover" ficam).
- **O jogador vê as próprias condições** na parte de baixo da tela, com nível, turnos e efeitos (ex.: "Atordoado").
- **Tempo perdido:** quem estava desconectado recebe, ao voltar, os turnos/dias/semanas que a mesa passou, com um aviso do que perdeu.
- Com a mesa online, os botões "Tempo · Turno/Dia/Semana" da ficha (e a tecla T) não contam — quem passa o tempo é o mestre.

### Novidades da 4.14 — Fase 0 da 5.0: Painel do Mestre

- **Painel do Mestre em tela cheia.** Com a mesa online, o mestre abre pelo botão **Painel** no relógio, pelo botão dourado **Abrir Painel do Mestre** no painel da mesa, ou pela tecla **P**. **Esc** ou **Voltar à ficha** fecham.
- **Menu lateral** no estilo do menu da ficha, em grupos: **Mesa** (Grupo, Combate, Mostrar), **Preparo** (Bestiário, Recompensas e Diário), **Mundo** (Deuses, Classes), **Som** (Músicas) e **Conversa** (Chat, Conexão).
- O relógio (Turno · Dia · Semana e Passar turno) fica no cabeçalho do painel.
- **Combate, Mostrar, Deuses e Classes** saíram do painel pequeno e moram no Painel do Mestre, com mais espaço. O painel pequeno do mestre ficou com Chat, Meu combate, Jogadores, Músicas e Conexão.
- Abrir a ficha de um jogador pelo Grupo fecha o painel e vai direto para a ficha; ao reabrir, o painel volta na última seção usada.
- Com o painel aberto, os atalhos da ficha (D, T, 1–9…) não disparam por trás dele.

### Novidades da 4.13

- **Relógio da mesa.** Com a mesa online, aparece ao lado do botão **Mesa** a contagem **Turno · Dia · Semana**.
  - **Mestre:** botão **Passar turno** (e **+ Dia**, **+ Semana**, que pedem um segundo clique para confirmar). Cada passo recarrega as habilidades na ficha de **todos** os jogadores, igual aos botões "Tempo · Turno/Dia/Semana" da aba Habilidades: o turno anda um passo nas recargas por turno; o dia devolve as de turno e desconta as diárias; a semana desconta as semanais e devolve o resto.
  - Um novo dia volta o turno para 1; uma nova semana volta o dia para 1. O **↺** zera a contagem (não mexe nas habilidades).
  - Todos veem a contagem e um aviso grande ("Turno 6") quando o tempo passa; cada um recebe na ficha quais habilidades ficaram prontas.
  - A contagem fica guardada na mesa (sobrevive a fechar o servidor) e quem entra depois já vê. Se o mestre estiver olhando a ficha de um jogador, a ficha dele próprio recebe o tempo ao voltar.
  - Quem estiver desconectado na hora não recebe aquele passo.

### Novidades da 4.12

- **Músicas do YouTube que "não permitem ser tocadas fora do YouTube"** (vídeos de gravadora: Metallica, Starset etc.) agora tocam. Quando o dono do vídeo desliga a incorporação, o app passa a tocar o vídeo **na página do próprio YouTube**, numa janela escondida, em sincronia com a mesa como as outras músicas. Nada muda para você: é só adicionar o link.
- **"Mostrar vídeo / player"** mostra essa janela do YouTube. Por ela você também pode entrar na sua conta do YouTube (o login fica guardado só para o player); com **YouTube Premium**, os anúncios somem.
- Sem Premium, esses vídeos podem ter **anúncios do YouTube**: o app mostra "Anúncio do YouTube…" e, quando acaba, ajusta a música para o ponto certo da mesa. O app nunca pula anúncios.
- Isso funciona só no **app de computador**. Quem abrir a ficha pelo navegador vê um aviso explicando.

### Novidades da 4.11

- **Estante de heróis de verdade.** Cada herói agora guarda a **própria ficha** (atributos, status, inventário, habilidades, anotações…). Antes, clicar em outro herói só trocava nome/raça/classe e ele herdava a ficha do anterior. Ao trocar de herói, a ficha aberta é guardada automaticamente no herói dela.
- **Limite de 10 heróis** na estante (o contador aparece no topo: "3 / 10 heróis"). "Nova ficha" e "Novo herói" avisam quando a estante está cheia.
- **Herói apagado não volta mais** ao reabrir o app. Apagar o herói que está aberto também limpa a ficha aberta. Ctrl+Z ainda desfaz a remoção (com a ficha do herói).
- **Ficha nova sem foto.** O retrato de um herói apagado é apagado junto, e heróis novos nunca herdam retrato de outro.
- Renomear o herói na Identidade atualiza o cartão da estante e mantém o retrato.
- Correções: ao abrir, o app usava duas cópias da sessão (a do arquivo e uma cópia antiga do navegador interno) e misturava as duas — era isso que ressuscitava heróis e fotos. Agora usa só a do arquivo. Edições feitas menos de 1 segundo antes de fechar a janela agora são gravadas. O servidor da mesa carrega cada parte do `mesa.json` separadamente (um item estragado não derruba o resto).
- **Limpeza:** removidas 6 imagens que não eram usadas (≈ 4,6 MB) e as capturas de tela de teste que iam junto no pacote.
- **Exportar ficha** exporta só a ficha aberta (sem as fichas dos outros heróis da estante).

### Novidades da 4.10.1

- **Correção:** as classes da mesa não sumem mais ao fechar e reabrir o app/servidor. Ficam salvas em `mesa.json` como as divindades, até você removê-las.

### Novidades da 4.10

- **Classes da mesa (só o mestre).** No painel da Mesa, conectado como mestre, há a aba **Classes**. Lá você cria uma **linha nova** (nome + descrição) com os seus **ranks** (nome e descrição de cada um, até 12), pode **adicionar mais ranks** depois, reordenar (▲▼), remover e editar. Linha com um rank só vira "classe única".
- Todas as fichas recebem as classes na hora: elas aparecem **no topo da lista de Classe** com a etiqueta **Mesa**, e cada rank aparece na **Linha de evolução** da ficha (a descrição do rank aparece ao passar o mouse). Ficam salvas na mesa (`mesa.json`) e quem entrar depois já vê.
- Nomes não podem repetir (nem com classes do livro, nem entre linhas da mesa). Se você renomear ou apagar um rank, fichas que já usam o nome antigo continuam com ele.
- Jogadores e quem está desconectado não veem a aba nem conseguem cadastrar.

### Novidades da 4.9
- **Abrir a ficha de um jogador vai direto para ela.** Acabou o passo de criar ou abrir uma ficha sua antes: ao clicar em "Abrir ficha" (aba Jogadores) o app sai do título/estante, mostra a ficha do jogador e fecha o painel da mesa.
- **Seletor de jogadores à direita da tela** (só para o mestre, enquanto está numa ficha alheia): mostra o retrato e o nome de cada jogador, com bolinha verde para quem está online e a ficha aberta destacada. Clicar em outro jogador troca **automaticamente** para a ficha dele. "Minha ficha" volta para a do mestre; o cabeçalho "Jogadores" recolhe o painel se ele estiver atrapalhando.
- **Retrato flutuante na ficha do jogador:** ele agora aparece (grande, na aba Identidade, e na miniatura do topo). Corrigidos dois problemas: o retrato atual não era recalculado ao abrir uma ficha de outra pessoa, e, se a imagem ainda estivesse baixando, o app do mestre tratava isso como "retrato apagado" e podia mandar a exclusão para o servidor.
- **Divindades da mesa (só o mestre cadastra):**
  - A aba **Deuses** do painel (aparece só para o mestre, com a mesa aberta) permite adicionar, editar e remover a qualquer momento. Os campos têm limite (nome 40, descrição 1200 caracteres) com contador. Nada disso aparece na aba Conexão enquanto a mesa está fechada.
  - Os deuses ficam guardados na mesa (arquivo `mesa.json`, entram no backup) e aparecem na lista **Divindade** de todas as fichas, com a descrição, inclusive para quem entra depois. Os jogadores não conseguem cadastrar (o servidor recusa). A última lista fica guardada no app, então continua aparecendo mesmo fora da mesa.

### Novidades da 4.8.1
- **Vídeo da aba Música:** o botão "Mostrar vídeo / player" agora mostra o vídeo. O quadro do YouTube estava sendo escondido por uma regra de estilo do player (o áudio tocava, a imagem não aparecia).
- **Vantagem e desvantagem valem em todas as rolagens:** dano dos ataques (aba Combate e menu da mesa), habilidades (dano, cura e dreno), teste de desvio, treino de status, d20 e fórmulas. Cada dado é rolado 2× e fica o maior (vantagem) ou o menor (desvantagem). O dado de um único d20 continua mostrando os dois valores, com o descartado riscado.
- **Prova no cartão:** em qualquer rolagem com vantagem/desvantagem (ataques, habilidades, cura, desvio, treino, fórmulas) o cartão mostra os dois valores de cada dado: o escolhido em destaque ("fica o maior/menor") e o descartado riscado. Aparece também no chat da mesa. Com muitos dados mostra os 6 primeiros pares; o detalhe lista todos.
- **Aviso fixo na tela:** enquanto vantagem ou desvantagem estiver ligada, aparece uma faixa no alto — verde "VANTAGEM ATIVA" ou vermelha "DESVANTAGEM ATIVA" — em qualquer aba, com o botão "Voltar ao normal". O cartão de cada rolagem também leva "· vantagem" ou "· desvantagem" no título, e o chat da mesa registra o mesmo.
- O botão de dados do chat passa a seguir o modo da ficha quando o modo dele está em "Normal".

### Novidades da 4.8
- **Atributos começam em 0** ao criar uma ficha nova (raça e origem somam por cima: um Orc começa com Força 5). Fichas já existentes não mudam.
- **Falha crítica e Crítico ligam/desligam** (aba Mesa, ao lado do modo de rolagem, e na aba Meu combate). Desligado, o 1 do d20 vira só "Falha", o 20 vira só "Sucesso", e dados todos em 1 não cortam o dano nem todos no máximo dobram. A escolha fica salva na ficha.
- **Dreno nas habilidades**: no cartão da habilidade aparece "Recupera · …". Escolha PV, PA ou os dois e quanto do dano vira recuperação (25/50/75/100%). **Uma única rolagem** causa o dano e devolve a recuperação, em si ou nos aliados escolhidos em "Alvos".
- **Fluidez em toda a ficha**: troca de aba, de tema (dia/noite/Blood/Oblivion) e de tela (título, estante, ficha) em fusão suave; os cartões de cada aba entram em cascata; itens novos de listas e janelas deslizam para dentro; botões respondem ao clique. Respeita "reduzir movimento" do Windows.
- **Abertura nova**: tela de carregamento com as nações ao fundo e o logo Terra-Mar centralizado; a janela só aparece quando a ficha já está pronta e pintada (acabou a tela "Unpacking…" e o ícone desalinhado). A causa era a janela principal aparecer antes da hora e a miniatura do empacotador da ficha.
- **Mais rápido**: a ficha deixou de gravar no disco o que não mudou (trocar de aba não regrava mais a ficha inteira, que pode ter imagens grandes), o histórico de desfazer e o autosave dividem a mesma serialização, e o runtime reaproveita estilos já processados.
- **Erro `ffmpeg.dll`/segunda abertura lenta**: provavelmente vinha do formato *portable* (descompacta tudo numa pasta temporária a cada abertura). `npm run dist` agora gera a pasta `win-unpacked` (abre direto, sem descompactar). Veja o LEIA-ME do app.

### Novidades da 4.7
- **Meu combate** e **Músicas** redesenhados no estilo da ficha: cartões com bordas douradas, títulos em Cinzel, medidores de PV/PA com brilho de dano/cura, cartão de ataque, defesa/parry e player com capa, equalizador e barra de progresso.
- Essas abas não mostram mais a barra de rolagem (a rolagem continua funcionando com o mouse/dedo).
- Barras de rolagem do app (ficha, estante, chat, jogadores) agora são finas e douradas, combinando com o tema.
- Animações: abrir/fechar da janela da mesa, troca de aba com linha dourada deslizante, entrada dos cartões e itens da lista, botões com resposta ao clique, barras de PV/PA suaves, popover de dados, interruptores e player de vídeo. Tudo respeita "reduzir movimento" do sistema.

### Novidades da 4.6

**Correções**
- **Apagar ficha (aba Jogadores)**: o jogador é avisado e desconectado; a lista de pessoas e a iniciativa se atualizam; quem estava vendo aquela ficha volta para a própria. Se o jogador estava fora quando a ficha foi apagada, ao voltar ele é avisado em vez de criar uma ficha nova sem querer. Conectar de novo de propósito cria uma ficha nova (uma só).
- **Fichas extras ao ver a ficha de alguém**: ver a ficha de um jogador acrescentava esse personagem à estante do mestre. Corrigido. Criar ficha ou abrir um herói na estante com a ficha de outro aberta volta antes para a sua. Quando um jogador online começa uma ficha nova, a anterior fica guardada nas Versões.
- **Retrato não aparecia para o mestre**: o servidor lia o retrato no formato errado.
- **Estante de heróis** ganhou barra de rolagem e quebra os cards em linhas.
- **Fotos não são mais cortadas**: a imagem aparece inteira, com um fundo desfocado nas sobras; o zoom do editor continua aproximando.
- **Limites de números** valem enquanto se digita (o campo corrige sozinho em ~0,2 s), não só ao sair dele.
- **Limites de texto** em habilidades, inventário, aliados, anotações etc. (nomes 60, descrições 400–600, anotações e história 4000).
- **Descrições cortadas em 80 caracteres**: ao carregar a ficha ou receber alterações da mesa, descrições de habilidades, itens e aliados eram cortadas em 80 caracteres. Corrigido.

**Novidades**
- **Dados no chat**: botão 🎲 com d4, d6, d8, d10, d12, d20 e d100, quantidade, bônus e Normal / Vantagem / Desvantagem.
- **Aba "Meu combate"** na janela da mesa: PV e PA (−10 a +10 e valor livre), rolar o dano de cada tipo, desvio, iniciativa, parry, bônus de tipo e fim de combate.
- **Aba "Músicas"**: o mestre cola links do YouTube, Spotify ou de um arquivo de áudio (.mp3, .ogg, .wav…). Todos ouvem em sincronia, com pausa, ir para um ponto da faixa, anterior/próxima, repetir faixa ou lista, lista reordenável e nome da música visível para todos. Cada um tem o próprio volume e botão de silêncio. Sem limite de duração.
  - YouTube e áudio direto têm controle total. No Spotify, o volume é do próprio player e a música completa pede login na conta Spotify dentro do player.
  - Precisa de internet. Alguns vídeos do YouTube não permitem ser tocados fora do site; nesse caso aparece um aviso e basta escolher outro.
  - O app abre um servidor local (só 127.0.0.1) para o player; não é acessível pela rede.

### Novidades da 4.5

- **Curva de poder mais baixa**: cada nível n agora custa 28 × n^1,2 de poder (antes 25 × n^1,7). O nível 60 fica em cerca de **102 mil** de poder (antes 572 mil), e do 55 ao 60 são ~17 mil. A fórmula do poder (atributos ×3, equipamentos ×2, habilidades, treino) não mudou.
- **Faxina**: removidas 6 imagens duplicadas que nada usava e o `ficha.original.html` do pacote; LEIA-ME do app atualizado; assets-lista corrigida.
- **Novo teste do macaco** (`testes/macaco45.js`): clica e digita em tudo, nas 11 abas e 3 temas, procurando erros.

### Novidades da 4.4

- **Cura por rolagem de dano**: na habilidade, a caixa de tipo de dano agora tem **PV** (cura) e **PA** (recupera PA). O valor vem da rolagem de dano da habilidade (sem campos fixos de cura). Os campos "Cura PV / Recupera PA" foram removidos.
- **Alvos de 1 a 5 aliados**: em habilidades PV/PA, o botão Alvos oferece "Em si" ou 1 a 5. Ao conjurar, abre uma janela para marcar cada aliado (com 1 alvo, o clique já escolhe). Uma rolagem vale para todos os escolhidos.
- **Efeito elemental removido das habilidades** (os efeitos continuam no painel de combate da Mesa).
- Fichas antigas migram sozinhas (cura→PV, curaPA→PA, "todos"→5, "aliado"→1).

### Novidades da 4.3

- **Combate da Mesa reconstruído**:
  - **Inimigos e aliados em lote:** nome, quantidade (Goblin 1, 2, 3…), PV, PA, +iniciativa (vazio rola d20). Há bestiário local para salvar modelos e reaproveitar.
  - **Ordem da vez:** arraste pela alça ⠿, use ▲ ▼ ou ordene por iniciativa. "Rolar ini dos NPCs" rola todos de uma vez.
  - **Seleção:** marque vários alvos (ou Todos / Inimigos / Jogadores / Aliados) e aplique dano, cura, efeito ou limpe efeitos de uma vez. Cada linha também tem dano e cura rápidos: digite e aperte Enter (Shift+Enter cura).
  - **Dano por tipo, conforme a tabela de tipos:** Fogo, Frio, Eletricidade, Ácido, Veneno e Sangramento, com Lv. 1–3 e o dado de cada nível. Aplicar de novo soma 1 nível (máx. 3); a duração é igual ao nível, em turnos.
  - **Efeitos por turno:** o dano por turno é rolado no começo da vez de quem sofre. A duração cai no fim da vez.
  - **Interpretação de Ácido e Veneno:** o Ácido corrói PA igual ao nível a cada turno. O Veneno tira metade do dado do PV máximo, e esse PV volta quando o efeito acaba.
  - **Fluidez:** a barra do dano aceita "PA → PV", PV ou PA. Os valores aceitam dados (`2d8+3`). Caídos (PV 0) são pulados na vez e podem ser removidos de uma vez. Há duplicar, curar todos, zerar combate e anotação por NPC. O anúncio no chat é opcional.
- **Habilidades com alvo**: "Em si", "Um aliado" (janela de escolha) ou "Todos os aliados", com **efeito elemental** Lv. 1–3. A cura de PV e a recuperação de PA vão para o alvo, o mestre registra a condição no combate e o chat da mesa anuncia.
- **Caixas de seleção**: as listas dos selects (combate, mesa e mapa) agora seguem o design da ficha e o tema, com teclado (setas, Enter, Esc, digitar para buscar) e animação.
- Correções: texto de ajuda do "Receber dano" não fica espremido; nível 0 em habilidade importada vira 1.
- Novos testes: `combate.js` (reescrito), `efeito43.js`, `selects43.js`, `rt43.js` e `varredura43.js` (todas as abas × 3 temas × 2 tamanhos).

### Novidades da 4.2

- **Habilidades**: novos campos **CURA PV** e **RECUPERA PA** (ex.: `2d6+3`, `1d4`, `5`). Ao conjurar, a cura é rolada, aplicada na barra sem passar do máximo e mostrada na rolagem.
- **Recarga em caixa de seleção** no estilo da ficha: sempre disponível, turnos 1–12, diária 1–7, semanal 1–12.
- **Nível da habilidade** de 1 a 5, também em caixa de seleção. Fichas antigas são ajustadas automaticamente (migração v4 → v5).
- **Mapa**: quilometragem recalibrada (12 km por seta). Rotas e tempos de viagem idênticos, distâncias muito mais próximas do real. Ajustes salvos com a escala antiga passam para a nova.
- **Temas** (Terra-Mar, Blood, Oblivion) agora valem também para Online, Mapa, Mesa tática, Busca e Backups.
- **Animações** gerais: cartões do inventário, painéis, listas, mensagens e rolagens do online, botões com resposta ao clique. Respeita a opção de reduzir movimento do sistema.
- Novo teste automático `habs42.js` (cura, recarga, nível, temas); `migracao.js` cobre a migração 4 → 5.

### Novidades da 4.1
- **Busca geral**: tecle **/** (ou Ctrl+Shift+F) em qualquer tela. Acha habilidades, itens, anotações, aliados, regras, raças, classes, origens, divindades, nações e os lugares do mapa (que abre o mapa já centralizado no lugar). Filtros por tipo, setas e Enter. Ctrl+K continua sendo a anotação rápida.
- **Guia da primeira abertura** para mestre e jogador (reabra buscando "guia").
- **Combate integrado**: na aba Combate do painel da mesa, o mestre aplica **Dano** ou **Cura** direto nas barras de PA/PV do jogador (o dano não transborda de PA para PV nem passa de zero) e dos inimigos (que agora podem ter PV). **Condições** com duração em rodadas e dano por turno (Sangrando, Envenenado…): perdem 1 rodada no fim do turno de quem as tem, aplicam o dano no começo da vez dele, e aparecem no banner de iniciativa de todos.
- **Mesa tática**: **régua** de distância (casas, metros e linha reta), **névoa de guerra** (o mestre pinta; o servidor nem envia aos jogadores os tokens sob névoa) e **permissão de movimento**: o mestre define o dono de cada token e liga "Donos movem o próprio token" (opcional: só na vez dele no combate). O servidor confere dono, limites do tabuleiro e casa livre.
- **Telas**: a janela mínima caiu para 720×480 e a interface se ajusta sozinha (encolhe em telas pequenas, amplia em monitores grandes e ultrawide). Menu Exibir → "Escala automática". F11 alterna tela cheia.
- **Versão e migração da ficha**: toda ficha agora carrega a versão do formato. Fichas antigas (v2, v3) abrem sem perder nada e o app avisa "atualizada para v4". Ficha de versão mais nova avisa que alguns campos podem não ser reconhecidos.
- **Backups e versões da ficha** (botão em Opções → Salvamento, ou Ctrl+Shift+B): cópias automáticas neste computador (a cada 5 min no máximo, ao abrir, e antes de importar, restaurar ou apagar), backup manual, exportar .json, **importar com prévia e confirmação** e **restaurar versões anteriores** (cada restauração guarda uma cópia do estado atual).
- **Testes das regras da ficha**: `testes/regras.js` confere nível (118 limiares), poder, modificadores e status contra tabelas fixas; se alguém mudar uma fórmula sem querer, o teste acusa. Também novos: migração e backup, busca, combate, mesa tática 2 e telas.

### Novidades da 4.0 (segurança, estabilidade e acabamento)
- **Proteção da mesa**: depois de 5 tentativas erradas de código ou senha de mestre, o endereço fica bloqueado por 1 minuto (dobra a cada reincidência, até 10 min). Quem está no próprio computador do mestre nunca é bloqueado. Há também limite de mensagens por segundo, de imagens por minuto e de espaço total para imagens (1,5 GB). Abuso contínuo derruba só a conexão abusiva.
- **Imagens conferidas**: o servidor confere se o conteúdo da foto bate com o nome dela antes de guardar; foto adulterada é recusada. Imagens sem uso há mais de 14 dias são apagadas ao abrir a mesa.
- **App mais seguro e robusto**: links externos só abrem http/https/mailto; a janela nunca navega para fora do app; permissões de câmera/localização negadas; só uma cópia do app abre por vez (abrir de novo traz a janela para a frente); se a tela quebrar, o app recarrega e avisa; erros ficam registrados em `Fichas/_erros.log`.
- **Dados à prova de queda**: sessão da ficha, conexão e config do servidor agora são gravados de forma atômica (arquivo temporário + troca), então queda de energia no meio da gravação não corrompe mais a ficha.
- **Testes**: pasta `testes` com os testes do servidor (login, ataque, carga de 10 jogadores, limpeza, mapa, protocolo). Rode `npm install` em `app` e depois `node ../testes/rodar-tudo.js`. Verificado também com cliques aleatórios, dados corrompidos e 10 jogadores a 10 ações por segundo (resposta em ~11 ms).
- **Acabamento**: o botão Online e o aviso "Editando a ficha de…" saíram de cima da barra inferior; foco de teclado visível em todos os controles; idioma do documento definido; versão do app 4.0.

### Novidades da 3.6
- **Mesa tática compartilhada** (aba Mostrar → "Todos veem a minha mesa tática"): o mestre liga e o mapa tático (imagem, grade, tokens) fica igual para todos e acompanha o que ele mexer, inclusive enquanto edita a ficha de um jogador. Jogadores só acompanham. Desligando, cada ficha volta a usar a sua.
- **Fotos que não saíam**: ao remover foto de inventário, retrato, token ou mapa tático na ficha de outro jogador, a remoção agora vale (antes a foto antiga voltava).
- **Aviso "Editando a ficha de…"** foi para o canto inferior, ao lado do botão Mesa, e não tampa mais o monetário.
- **Ficha apagada e recriada**: o jogador recriado agora envia a ficha ao entrar e abre normalmente; se estiver vazia, o app avisa em vez de mostrar a sua própria ficha como se fosse dele.
- **Fichas alheias não ficam na sua aba**: ao abrir a ficha de um jogador e voltar, a sua ficha volta exatamente como estava (nome, lista de heróis, fotos etc.).
- **Cursores no mapa** mais suaves (animação interpolada, envio mais frequente).

### Novidades da 3.5
- **Aba Mapa** (botão "Mapa" na barra lateral, tecla **M** ou `/mapa` no chat): zoom na roda do mouse, arrastar para andar, **Enquadrar** (F).
  - Ferramentas (teclas 1–9): mover, **pin** (cidade, perigo, missão, tesouro, ponto do grupo, anotação), **trilha** tracejada, traço livre, área, texto, **régua**, **quero ir aqui**, **grupo está aqui**.
  - **Régua em km** com tempo de viagem: 1 seta (quadrado) = 100 km; a pé 3 h, carroça 2 h, voando 1 h por seta (padrão; editável); dia = 8 h. Tudo editável na aba Viagem (mestre) e há **Calibrar escala** pela régua.
  - **Tempo real**: cursores coloridos de cada pessoa, **ping** (segurar o clique ou Shift+clique), bandeira de "quero ir aqui" por jogador (com distância e tempo até lá a partir do grupo).
  - **Quem vê cada pin**: *Só eu* (fica na sua ficha, não vai para a mesa), *Grupo* (padrão online) ou *Só o mestre* (o mestre pode revelar depois). Jogador edita/apaga só os próprios; o mestre mexe em tudo.
  - **O grupo está aqui** + **diário de viagem** (trechos percorridos, km e horas). Aba **Ir para** lista e busca todos os lugares marcados.
  - Offline também funciona (tudo salvo na ficha). A camada compartilhada fica em `Fichas/mesa/mapa.json` e entra no backup.
  - **Vários mapas**: o mapa de Terra-Mar já vem embutido, com os 32 lugares impressos nele na lista **Ir para**. Use a caixa de seleção no topo para trocar de mapa. Pins, trilhas, marcas, grupo, diário e "quero ir aqui" pertencem a cada mapa: ao trocar de mapa só aparece o que foi marcado nele. O mestre adiciona mapas com **Novo mapa** (imagem + nome + largura em km), pode renomear/apagar e usar **Levar todos** para puxar a mesa inteira para o mapa dele. Offline, você também cria mapas, salvos neste aparelho.
  - **Apagar vários**: ferramenta **Selecionar** (tecla S) e arraste um retângulo (Shift soma); Ctrl/Shift+clique também seleciona; caixinhas na lista Ir para; **Delete** apaga com confirmação. Aba Camadas tem "Apagar tudo que é meu" (e, para o mestre, "Apagar tudo (de todos)").
  - **Restaurar padrão** (aba Viagem): volta escala, tempos, camadas, opções e enquadramento ao padrão, sem apagar pins.
  - **Escala**: o mapa de Terra-Mar usa a escala impressa (a partir da v4.2: 12 km por seta, ~921,6 km de ponta a ponta; os tempos de viagem continuam os mesmos de antes). Para outros mapas, informe a largura em km ou use **Calibrar escala** com a régua.
- **Menu online mais vivo**: abertura suave, troca de aba com fade, mensagens e rolagens entrando com animação, bolinha de presença pulsando, "fulano está digitando…", barras de PV/PA do mestre contam o número e piscam em dano/cura. Respeita "reduzir movimento" do Windows.
- **Correções**: versão exibida nas Opções agora é 3.0; nova ficha começa realmente vazia (sem retrato, sem foto do mapa tático, sem rolagens nem bônus herdados; nome único "Novo aventureiro 2"…); setinha dos menus suspensos voltou a aparecer (e o erro de console sumiu).

### Novidades da 3.4 (mestre)
- **Copiar convite** (aba Conexão): copia endereço Radmin + código + passo a passo para colar no grupo.
- **Testar conexão**: mestre vê se o Radmin foi detectado e se a porta responde; jogador testa o endereço antes de entrar. Mostra o comando de firewall do Windows quando precisar.
- **Backup automático**: uma cópia por dia dos últimos 7 dias em `Fichas/mesa/backups/` (+ cópia extra antes de restaurar). Botões **Abrir pasta da mesa**, **Fazer backup agora** e **Restaurar**.
- **Versões por ficha**: botão "Versões" no cartão do jogador volta a ficha a um estado anterior (guarda as últimas 12 da sessão).
- **Travar ficha**: botão no cartão (ou automático ao iniciar combate). O jogador vê "Ficha travada" e não consegue editar.
- **Mostrar aos jogadores** (aba Mostrar): imagem e/ou texto aparecem na tela de todos; fecham com clique ou Esc.
- **Combate** (aba Combate): ordem de iniciativa, rodada e turno visíveis para todos numa barra; jogadores usam `/ini 14` no chat.

### Antes: chat, rolagens, painel do mestre, sync por campo (versões 3.2 e 3.3)
