// Backup de cada herói da estante em Fichas/herois/<nome>-<id>.json (processo principal).
// O arquivo é a própria ficha do herói (dá para abrir em "Carregar ficha" em outro PC);
// heróis apagados da estante continuam com o arquivo, e dá para trazê-los de volta.
"use strict";
const fs = require("fs"), path = require("path");

const ARQ = /^[a-z0-9-]{1,60}\.json$/;
function slug(t) {
  return String(t || "heroi").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "heroi";
}
function nomeArquivo(h) { return slug(h.nome) + "-" + slug(String(h.id || "").slice(-8) || "x") + ".json"; }
const ultimo = new Map();   // arquivo -> ficha gravada por último (não regrava o que não mudou)

// recebe o texto da sessão (o mesmo do _sessao.json) e grava um arquivo por herói
function backup(pasta, texto) {
  let d; try { d = JSON.parse(String(texto)); } catch (e) { return 0; }
  const hs = Array.isArray(d && d.heroes) ? d.heroes : [];
  if (!hs.length) return 0;
  try { fs.mkdirSync(pasta, { recursive: true }); } catch (e) { return 0; }
  let n = 0;
  for (const h of hs.slice(0, 20)) {
    if (!h || typeof h.ficha !== "string" || !String(h.nome || "").trim()) continue;
    const arq = nomeArquivo(h); if (!ARQ.test(arq)) continue;
    if (ultimo.get(arq) === h.ficha) continue;
    let f; try { f = JSON.parse(h.ficha); } catch (e) { continue; }
    const out = Object.assign({ _sistema: "fabulas-terra-mar" }, f, { _heroi: { id: h.id || null, nome: h.nome, raca: h.raca || "", classe: h.classe || "", salvo: new Date().toISOString() } });
    try {
      const alvo = path.join(pasta, arq);
      fs.writeFileSync(alvo + ".tmp", JSON.stringify(out), "utf8"); fs.renameSync(alvo + ".tmp", alvo);
      ultimo.set(arq, h.ficha); n++;
    } catch (e) {}
  }
  return n;
}
function listar(pasta) {
  let nomes = []; try { nomes = fs.readdirSync(pasta).filter(n => ARQ.test(n)); } catch (e) { return []; }
  return nomes.slice(0, 300).map(arq => {
    try {
      const f = path.join(pasta, arq), st = fs.statSync(f), d = JSON.parse(fs.readFileSync(f, "utf8")), h = d._heroi || {};
      return { arq, id: h.id || d.heroiAtual || null, nome: h.nome || d.nome || arq, raca: h.raca || d.raca || "", classe: h.classe || d.classe || "", salvo: st.mtimeMs };
    } catch (e) { return null; }
  }).filter(Boolean).sort((a, b) => b.salvo - a.salvo);
}
function ler(pasta, arq) {
  if (!ARQ.test(String(arq || ""))) return null;
  try { return fs.readFileSync(path.join(pasta, arq), "utf8"); } catch (e) { return null; }
}
module.exports = { backup, listar, ler, slug, nomeArquivo };
