# Ficha Terra-Mar — aplicativo de desktop · v5.4.1

App (Windows) da ficha de personagem e da mesa online de **Fabulas: Terra-Mar**.
O guia completo (mesa, Painel do Mestre, celular, sons, atualização) está no `LEIA-ME-ONLINE.md`, na pasta de cima.

## Rodar sem gerar o app

Precisa do Node.js (https://nodejs.org — versão LTS). No terminal, nesta pasta:

```
npm install
npm start
```

## Gerar o app para Windows

| Comando | O que sai |
|---|---|
| `npm run instalador` | `dist\Ficha-Terra-Mar-Setup-<versão>.exe` — o instalador (recomendado: recebe atualização automática) |
| `npm run publicar` | o instalador **e** a Release no GitHub pelo próprio PC (precisa do `GH_TOKEN`). O normal é deixar o GitHub Actions publicar: basta enviar a etiqueta `v<versão>` — veja "Publicar uma versão nova" no guia |
| `npm run dist` | `dist\win-unpacked` — a pasta solta, como nas versões antigas (não se atualiza sozinha) |

Todos conferem antes se nenhuma imagem ou som está faltando.
Se aparecer `Cannot create symbolic link`, rode o terminal como administrador uma vez, ou ligue o Modo de Desenvolvedor do Windows.

## Onde as fichas ficam

- App instalado: `Documentos\Fabulas Terra-Mar\Fichas`.
- Pasta solta (`win-unpacked`): `Fichas`, ao lado do `Ficha Terra-Mar.exe`. Não rode de dentro de `dist`: ao gerar de novo, a pasta é apagada.
- Cada herói também tem um backup em `Fichas\herois`.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `ficha.html` | a ficha inteira, montada por `fonte/build.py` a partir de `ficha.original.html` (não editar à mão) |
| `main.js` | janela, menu, gravação em arquivo, atualização automática |
| `preload.js` | ponte segura entre o app e a ficha |
| `mesa.js` | servidor da mesa online (e a ficha pelo navegador para celulares) |
| `adblock.js` | bloqueador de anúncios das músicas |
| `herois.js` | backup de cada herói em `Fichas\herois` |
| `carregando.html` | tela de abertura |
| `musica-player.html` | player de música da mesa |
| `assets/` | imagens, músicas e efeitos sonoros (`assets/sfx`) |
| `verificar-assets.js`, `assets-lista.json` | conferência dos arquivos antes do build |
| `package.json` | dependências e scripts de build |
| `build/icon.png` | ícone do aplicativo |
