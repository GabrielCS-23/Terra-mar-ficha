// Roda sozinho antes do "npm run dist" (script predist). Se faltar imagem ou música, interrompe e explica.
const fs = require("fs"), path = require("path");
const lista = require("./assets-lista.json");
const faltando = lista.filter(f => { try { return fs.statSync(path.join(__dirname, f)).size === 0; } catch (e) { return true; } });
if (faltando.length) {
  console.error("\n  ✖ Faltam arquivos na pasta do app (" + faltando.length + "):\n    " + faltando.join("\n    "));
  console.error("\n  Copie a pasta 'assets' (e 'build') completa para dentro desta pasta, ao lado do ficha.html, e rode de novo.\n");
  process.exit(1);
}
try { require.resolve("ws"); } catch (e) { console.error("\n  ✖ Falta instalar as dependências. Rode: npm install\n"); process.exit(1); }
console.log("  ✔ Todos os arquivos do app estão presentes (" + lista.length + ").");
