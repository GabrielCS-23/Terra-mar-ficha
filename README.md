# Fabulas: Terra-Mar — Ficha do Herói e Mesa Online

App de Windows (Electron) com a ficha de personagem do RPG **Fabulas: Terra-Mar** e a **mesa online** (mestre e jogadores pelo Radmin VPN, Wi-Fi da casa ou celular): chat e rolagens, combate com iniciativa, bestiário, recompensas e loja, diário da sessão, músicas em sincronia, sons e clima da mesa.

- **Baixar o app:** aba [Releases](../../releases) → `Ficha-Terra-Mar-Setup-<versão>.exe`. Instalado assim, ele se atualiza sozinho a cada versão nova.
- **Guia completo (mestre e jogadores):** [LEIA-ME-ONLINE.md](LEIA-ME-ONLINE.md)

## Pastas

| Pasta | O que tem |
|---|---|
| `app/` | o app em si (`package.json`, `main.js`, servidor da mesa `mesa.js`, `ficha.html` já montada, sons e imagens em `assets/`) |
| `fonte/` | o código-fonte da ficha: modelo em `ficha/` (telas, abas, janelas, estilos e lógica) e módulos em `modulos/`. Guia: [fonte/LEIA-ME.md](fonte/LEIA-ME.md) |
| `ferramentas/` | auditores visuais (`auditor.js`, `auditor-mesa.js` + `analisa.py`) e o `lint.py` (ESLint) |
| `testes/` | testes automáticos (Playwright) |
| `.github/workflows/` | monta o instalador e publica a Release quando sai uma etiqueta `v*` |

## Rodar e montar

```
cd app
npm install
npm start              # abre o app
npm run instalador     # gera dist\Ficha-Terra-Mar-Setup-<versão>.exe
```

Depois de mexer em `fonte/`, remonte a ficha com `python fonte/build.py` (gera `app/ficha.html`; nunca edite esse arquivo direto).

## Publicar uma versão

1. Suba o número com `python fonte/versao.py <versão>` (muda nos 5 lugares) e remonte com `python fonte/build.py`.
2. `git commit`, depois `git tag v<versão>` e `git push --follow-tags`.
3. O GitHub Actions monta o instalador e cria a Release com `latest.yml` — os apps instalados recebem a atualização.
