// Roda todos os testes do servidor da mesa. Uso: dentro da pasta app: npm install  e depois  node ../testes/rodar-tudo.js
const { spawnSync } = require("child_process"), path = require("path");
const testes = ["teste2.js", "teste3.js", "teste-mapa.js", "teste-ataque.js", "teste-carga.js", "teste-gc.js", "regras.js", "migracao.js", "busca.js", "combate.js", "tatica2.js", "telas.js", "habs42.js", "efeito43.js", "selects43.js", "rt43.js", "varredura43.js","v46.js", "v48.js", "fluido48.js", "v481.js", "v49.js", "v410.js", "v4101.js", "v411.js", "v411b.js", "v412.js", "v413.js", "v414.js", "v415.js", "v415b.js", "v416.js", "v417.js", "v418.js", "varre419.js", "v419.js", "varre420.js", "v420.js", "v500.js", "v501.js", "v510.js", "v520.js", "v530.js", "v540.js", "v550.js", "v560.js", "v561.js", "v561-main.js", "v561-adblock.js","v562.js","v563.js","fuzz-dados.js","v565.js"];
let falhas = 0;
for (const t of testes) {
  const r = spawnSync(process.execPath, [path.join(__dirname, t)], { encoding: "utf8", timeout: 180000, env: Object.assign({}, process.env, { NODE_PATH: [path.join(__dirname, "..", "app", "node_modules"), process.env.NODE_PATH].filter(Boolean).join(path.delimiter) }) });
  const ult = (r.stdout || "").trim().split("\n").pop();
  console.log((r.status === 0 ? "OK    " : "FALHA ") + t + "  " + ult);
  if (r.status !== 0) { falhas++; console.log((r.stderr || "").split("\n").slice(-14).join("\n")); }
}
console.log(falhas ? falhas + " teste(s) falharam" : "TODOS OS TESTES PASSARAM");
process.exit(falhas ? 1 : 0);
