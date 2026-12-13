/* Mesa de Fabulas: Terra-Mar · servidor e banco de dados embutidos no executável do mestre.
 * Protocolo v2: sincronização por campo (patches), versão por ficha, imagens em quadros binários.
 * Banco (pasta indicada):
 *   mesa.json            jogadores (id, nome, token, versão, pendências)
 *   fichas/<id>.json     uma ficha por arquivo, gravada só quando muda
 *   imagens/<hash>.<ext> imagens em bytes (retratos, mapas, ícones)
 *   config.json          código da mesa e senha de mestre */
"use strict";
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { WebSocketServer } = require("ws");

const PROTO = 2;
const MAX_MSG = 24 * 1024 * 1024;
const MAX_IMG = 12 * 1024 * 1024;
const MAX_JOGADORES = 40;
const MAX_OPS = 4000;
const MAX_CHAT = 300, MAX_TEXTO = 500;
const MAX_DISCO_IMG = 1536 * 1024 * 1024;          // teto de espaço para imagens da mesa
const MAX_IMG_POR_MIN = 200;                         // imagens aceitas por conexão a cada minuto
const FALHAS_MAX = 5, JANELA_FALHAS = 60 * 1000, BLOQUEIO_BASE = 60 * 1000, BLOQUEIO_MAX = 10 * 60 * 1000;
const MAX_ANONIMAS_POR_IP = 12;
// mesmo hash do cliente (cyrb53 duplo + tamanho), para o servidor conferir que a imagem bate com o nome dela
function cyrb(str, seed) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
const hashDe = s => cyrb(s, 1) + cyrb(s, 7) + s.length.toString(36);
const HASH = /^[a-z0-9]{8,64}$/;
const PERIGOSAS = new Set(["__proto__", "constructor", "prototype"]);
const EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/svg+xml": "svg", "image/avif": "avif", "image/bmp": "bmp" };
const MIME = Object.fromEntries(Object.entries(EXT).map(([m, e]) => [e, m]));

function sorteio(n, alfabeto) { let s = ""; for (let i = 0; i < n; i++) s += alfabeto[crypto.randomInt(alfabeto.length)]; return s; }
function igual(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest();
  const y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}
// chaves que mudam o comportamento de um objeto ao virar texto/número (ou o protótipo): somem já na leitura da mensagem
const CHAVES_PERIGOSAS = new Set(["__proto__", "constructor", "prototype", "toString", "valueOf", "toJSON", "toLocaleString"]);
function semChavesPerigosas(k, v) { return CHAVES_PERIGOSAS.has(k) ? undefined : v; }
const textoCurto = (v, fb, max) => (typeof v === "string" && v.trim()) ? v.trim().slice(0, max) : fb;
const dadosValidos = d => d && typeof d === "object" && !Array.isArray(d) && d._sistema === "fabulas-terra-mar";

// ---- aplicação de patches (caminho = lista de chaves e índices) ----
function caminhoValido(p) {
  return Array.isArray(p) && p.length > 0 && p.length <= 14 &&
    p.every(k => (typeof k === "number" && Number.isInteger(k) && k >= 0 && k < 100000) || (typeof k === "string" && k.length <= 120 && !PERIGOSAS.has(k)));
}
function aplicarOp(raiz, op) {
  if (!op || !caminhoValido(op.p)) return false;
  let o = raiz;
  for (let i = 0; i < op.p.length - 1; i++) {
    const k = op.p[i], prox = op.p[i + 1];
    if (o[k] === null || typeof o[k] !== "object") {
      if (op.d) return true;                       // apagar algo que não existe: nada a fazer
      o[k] = typeof prox === "number" ? [] : {};
    }
    o = o[k];
  }
  const ult = op.p[op.p.length - 1];
  if (op.d) { if (Array.isArray(o)) return false; delete o[ult]; return true; }
  if (!("v" in op)) return false;
  o[ult] = op.v; return true;
}

// Endereços do PC. O Radmin VPN usa a faixa 26.x.x.x: vem primeiro.
function enderecos() {
  const out = [], ifs = os.networkInterfaces();
  for (const nome of Object.keys(ifs)) for (const a of ifs[nome] || []) {
    if (a.family !== "IPv4" || a.internal) continue;
    const radmin = /^26\./.test(a.address) || /radmin/i.test(nome);
    // celulares não têm Radmin VPN (só existe para Windows): para eles servem o Wi-Fi da casa ou Tailscale/ZeroTier
    const tipo = radmin ? "radmin" : (/tailscale/i.test(nome) || /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(a.address)) ? "tailscale" : /zerotier|^zt/i.test(nome) ? "zerotier" : /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address) ? "local" : "outro";
    out.push({ ip: a.address, nome, radmin, tipo });
  }
  return out.sort((a, b) => (b.radmin ? 1 : 0) - (a.radmin ? 1 : 0));
}

function criarMesa(opcoes) {
  const PASTA = path.resolve(opcoes.pasta);
  const P_FICHAS = path.join(PASTA, "fichas"), P_IMG = path.join(PASTA, "imagens"), P_SONS = path.join(PASTA, "sons");
  const ARQ_CONFIG = path.join(PASTA, "config.json"), ARQ_MESA = path.join(PASTA, "mesa.json"), ARQ_CHAT = path.join(PASTA, "chat.json"), ARQ_MAPA = path.join(PASTA, "mapa.json"), ARQ_DIARIO = path.join(PASTA, "diario.json");
  fs.mkdirSync(P_FICHAS, { recursive: true }); fs.mkdirSync(P_IMG, { recursive: true });

  // ---------- código da mesa e senha do mestre ----------
  let config = {};
  try { config = JSON.parse(fs.readFileSync(ARQ_CONFIG, "utf8")); } catch (e) {}
  let mudou = false;
  if (opcoes.codigo) config.codigo = opcoes.codigo;
  else if (!config.codigo) { config.codigo = sorteio(6, "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"); mudou = true; }
  if (opcoes.senha) config.senhaMestre = opcoes.senha;
  else if (!config.senhaMestre) { config.senhaMestre = sorteio(14, "abcdefghjkmnpqrstuvwxyz23456789"); mudou = true; }
  if (mudou) { fs.writeFileSync(ARQ_CONFIG + ".tmp", JSON.stringify(config, null, 2), "utf8"); fs.renameSync(ARQ_CONFIG + ".tmp", ARQ_CONFIG); }

  // ---------- banco ----------
  let jogadores = {};            // id -> { id, nome, token, rev, pendente, atualizado }
  const fichas = new Map();      // id -> dados (formato "leve": imagens como "#b:<hash>")
  const sujos = new Set(); let metaSuja = false, gravando = null;
  const arqFicha = id => path.join(P_FICHAS, id + ".json");
  const idValido = id => typeof id === "string" && /^j[a-z0-9]{6,12}$/.test(id);

  function migrarV1() {
    const v1 = path.join(PASTA, "fichas.json");
    if (fs.existsSync(ARQ_MESA) || !fs.existsSync(v1)) return;
    try {
      const antigo = JSON.parse(fs.readFileSync(v1, "utf8"));
      for (const j of Object.values(antigo)) {
        if (!idValido(j.id)) continue;
        jogadores[j.id] = { id: j.id, nome: j.nome, token: j.token, rev: 1, pendente: !!j.pendente, atualizado: j.atualizado || 0 };
        if (j.dados) fichas.set(j.id, j.dados);
        sujos.add(j.id);
      }
      fs.renameSync(v1, v1 + ".v1.bak"); metaSuja = true;
    } catch (e) { console.error("Falha ao migrar dados antigos:", e.message); }
  }
  // imagens guardadas como texto (data URL) pela versão antiga viram bytes
  function migrarImagens() {
    for (const f of fs.readdirSync(P_IMG)) {
      if (!HASH.test(f)) continue;
      try {
        const t = fs.readFileSync(path.join(P_IMG, f), "utf8");
        const m = /^data:(image\/[a-z0-9.+-]+);base64,(.*)$/is.exec(t);
        if (m && EXT[m[1].toLowerCase()]) { fs.writeFileSync(path.join(P_IMG, f + "." + EXT[m[1].toLowerCase()]), Buffer.from(m[2], "base64")); }
        fs.unlinkSync(path.join(P_IMG, f));
      } catch (e) {}
    }
  }
  let ini = { ativa: false, rodada: 1, turno: 0, itens: [] };
  let musica = { lista: [], atual: -1, tocando: false, loop: "nenhum", base: 0, desde: 0, rev: 0 };   // músicas da mesa: o mestre comanda, todos ouvem
  let deuses = [];             // divindades da mesa: só o mestre cadastra, todas as fichas enxergam
  var ELEM = ["fogo", "frio", "eletrico", "acido", "veneno", "sangue"];
  var SUBS = ["chamaAmarela", "combustao", "calorSufocante", "estilhacar", "lentidao", "hipotermia", "sobrecarga", "arco", "nervos", "derretimento", "vapor", "corroerArma", "peste", "hemotoxina", "neurotoxina", "hemorragia", "feridaAberta", "anemia"];
  var dado = v => { const s = String(v || "").trim().replace(/\s+/g, ""); return /^(\d{1,2}d\d{1,4}([+-]\d{1,4})?|\d{1,5})$/i.test(s) ? s : ""; };
  var intEm = (v, a, b, d) => { v = Math.floor(Number(v)); return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  var MAX_LINHAS = 20, MAX_RANKS = 12;   // antes do carregamento do mesa.json (classeLimpa usa)
  let tempo = { dias: 0, turno: 1, seq: 0, ult: "", por: "", em: 0 };   // relógio da mesa: o mestre passa turno/dia/semana
  let bestiario = [];          // criaturas e NPCs do mestre (só os mestres recebem)
  var AMBIENTES = ["chuva", "vento", "fogueira", "floresta", "mar", "taverna", "caverna", "noite"];
  var EFEITOS = ["porta", "espada", "trovao", "rugido", "moedas", "magia", "sino", "explosao", "flecha", "passos", "uivo", "coracao", "bau", "segredo", "item", "cura", "golpe", "portal"];
  let clima = { amb: {}, sons: [] };   // ambiente ligado (com intensidade) e os efeitos próprios do mestre
  function climaLimpo(x) {
    const amb = {}; if (x && x.amb && typeof x.amb === "object") AMBIENTES.forEach(k => { const v = Number(x.amb[k]); if (isFinite(v) && v > 0) amb[k] = Math.round(Math.min(1, v) * 100) / 100; });
    const sons = (x && Array.isArray(x.sons) ? x.sons : []).map(s => {
      if (!s || typeof s !== "object") return null;
      const nome = textoCurto(s.nome, "", 30).trim(); if (!nome) return null;
      const id = typeof s.id === "string" && /^x[a-z0-9]{4,12}$/.test(s.id) ? s.id : "x" + sorteio(7, "abcdefghjkmnpqrstuvwxyz23456789");
      if (typeof s.arq === "string" && /^[a-f0-9]{40}\.(mp3|ogg|wav|m4a|webm|aac|flac)$/.test(s.arq)) return { id, nome, arq: s.arq, ico: textoCurto(s.ico, "🔊", 4) };
      if (typeof s.url === "string" && /^https?:\/\/[^\s"'<>]{4,400}$/i.test(s.url)) return { id, nome, url: s.url, ico: textoCurto(s.ico, "🔊", 4) };
      return null;
    }).filter(Boolean).slice(0, 40);
    return { amb, sons };
  }
  let catalogo = [];           // itens da mesa (só os mestres recebem): o que dá para dar ou vender
  let loja = { aberta: false, nome: "Loja do comerciante", itens: [] };   // a loja que o mestre abre para os jogadores
  let recompensas = [];        // histórico do que foi dado, comprado e distribuído (últimas 300)
  var MOEDAS = ["pristina", "septins", "pratania"], PESOS = ["P", "M", "G", "GG", "XGG", "—"];
  let classes = [];            // linhas de classe da mesa (cada uma com seus ranks): só o mestre cadastra
  let removidos = [];          // chaves de fichas que o mestre apagou: quem voltar com uma delas é avisado, e nenhuma ficha nova nasce sozinha
  // cada parte do mesa.json carrega por conta própria: um item estragado não apaga o resto
  let mj = null;
  try { mj = JSON.parse(fs.readFileSync(ARQ_MESA, "utf8")); } catch (e) { mj = null; }
  if (mj && typeof mj === "object") {
    try { if (mj.jogadores && typeof mj.jogadores === "object") jogadores = mj.jogadores; } catch (e) { console.error("mesa.json (jogadores):", e.message); }
    try { if (Array.isArray(mj.removidos)) removidos = mj.removidos.filter(x => typeof x === "string").slice(-300); } catch (e) {}
    try { if (Array.isArray(mj.deuses)) deuses = mj.deuses.map(x => { try { return deusLimpo(x); } catch (e) { return null; } }).filter(Boolean).slice(0, 40); } catch (e) { console.error("mesa.json (deuses):", e.message); }
    try { if (Array.isArray(mj.classes)) classes = mj.classes.map(x => { try { return classeLimpa(x); } catch (e) { return null; } }).filter(Boolean).slice(0, 20); } catch (e) { console.error("mesa.json (classes):", e.message); }
    try { if (mj.musica && Array.isArray(mj.musica.lista)) musica = Object.assign(musica, mj.musica, { tocando: false, base: 0 }); } catch (e) {}
    try { if (mj.ini && Array.isArray(mj.ini.itens)) ini = mj.ini; } catch (e) {}
    try { if (mj.tempo && typeof mj.tempo === "object") tempo = tempoLimpo(mj.tempo); } catch (e) {}
    try { if (Array.isArray(mj.bestiario)) bestiario = mj.bestiario.map(x => { try { return bestaLimpa(x); } catch (e) { return null; } }).filter(Boolean).slice(0, 150); } catch (e) { console.error("mesa.json (bestiário):", e.message); }
    try { if (mj.clima && typeof mj.clima === "object") clima = climaLimpo(mj.clima); } catch (e) {}
    try { if (Array.isArray(mj.catalogo)) catalogo = mj.catalogo.map(x => { try { return itemLimpo(x); } catch (e) { return null; } }).filter(Boolean).slice(0, 200); } catch (e) { console.error("mesa.json (catálogo):", e.message); }
    try { if (mj.loja && typeof mj.loja === "object") loja = lojaLimpa(mj.loja); } catch (e) {}
    try { if (Array.isArray(mj.recompensas)) recompensas = mj.recompensas.map(regLimpo).filter(Boolean).slice(-300); } catch (e) {}
  }
  for (const id of Object.keys(jogadores)) { try { fichas.set(id, JSON.parse(fs.readFileSync(arqFicha(id), "utf8"))); } catch (e) {} }
  migrarV1(); migrarImagens();

  // ---------- chat (guarda as últimas mensagens) ----------
  let chat = { prox: 1, msgs: [] }, chatSujo = false;
  try { const c = JSON.parse(fs.readFileSync(ARQ_CHAT, "utf8")); if (Array.isArray(c.msgs)) chat = { prox: c.prox | 0 || 1, msgs: c.msgs.slice(-MAX_CHAT) }; } catch (e) {}

  // ---------- mapa compartilhado (pins, marcas, grupo, diário) ----------
  let mapa = { rev: 0, mapas: {}, itens: {}, grupos: {}, diarios: {}, cfg: {} }, mapaSujo = false;
  const normMapa = j => { if (j.grupo && !j.grupos) { j.grupos = { "terra-mar": j.grupo }; j.diarios = { "terra-mar": j.diario || [] }; } delete j.grupo; delete j.diario; delete j.img; return Object.assign({ rev: 0, mapas: {}, itens: {}, grupos: {}, diarios: {}, cfg: {} }, j); };
  try { const mj = JSON.parse(fs.readFileSync(ARQ_MAPA, "utf8")); if (mj && typeof mj.itens === "object") mapa = normMapa(mj); } catch (e) {}
  const quero = new Map();     // id da pessoa -> { x, y } (efêmero)

  const indiceImg = new Map();   // hash -> extensão
  let discoImg = 0;
  for (const f of fs.readdirSync(P_IMG)) { const m = /^([a-z0-9]{8,64})\.([a-z0-9]+)$/.exec(f); if (m && MIME[m[2]]) { indiceImg.set(m[1], m[2]); try { discoImg += fs.statSync(path.join(P_IMG, f)).size; } catch (e) {} } }

  function gravarAgora() {
    clearTimeout(gravando); gravando = null;
    try {
      for (const id of sujos) {
        const f = arqFicha(id);
        if (!jogadores[id]) { try { fs.unlinkSync(f); } catch (e) {} continue; }
        if (fichas.has(id)) { fs.writeFileSync(f + ".tmp", JSON.stringify(fichas.get(id)), "utf8"); fs.renameSync(f + ".tmp", f); }
      }
      sujos.clear();
      if (chatSujo) { fs.writeFileSync(ARQ_CHAT + ".tmp", JSON.stringify(chat), "utf8"); fs.renameSync(ARQ_CHAT + ".tmp", ARQ_CHAT); chatSujo = false; }
      if (mapaSujo) { fs.writeFileSync(ARQ_MAPA + ".tmp", JSON.stringify(mapa), "utf8"); fs.renameSync(ARQ_MAPA + ".tmp", ARQ_MAPA); mapaSujo = false; }
      if (diarioSujo) { fs.writeFileSync(ARQ_DIARIO + ".tmp", JSON.stringify(diario), "utf8"); fs.renameSync(ARQ_DIARIO + ".tmp", ARQ_DIARIO); diarioSujo = false; }
      if (metaSuja) { fs.writeFileSync(ARQ_MESA + ".tmp", JSON.stringify({ versao: PROTO, jogadores, ini, removidos, musica, deuses, classes, tempo, bestiario, catalogo, loja, recompensas, clima }), "utf8"); fs.renameSync(ARQ_MESA + ".tmp", ARQ_MESA); metaSuja = false; }
    } catch (e) { console.error("Falha ao gravar:", e.message); }
  }
  function gravar(id) { if (id === "diario") { diarioSujo = true; if (!gravando) gravando = setTimeout(gravarAgora, 300); return; } if (id === "mapa") { mapaSujo = true; id = null; } if (id) sujos.add(id); metaSuja = id !== "chat" ? true : metaSuja; if (id === "chat") { sujos.delete("chat"); chatSujo = true; } if (!gravando) gravando = setTimeout(gravarAgora, 300); }
  if (sujos.size || metaSuja || mapaSujo) gravarAgora();
  // ---------- diário da mesa (só os mestres recebem) ----------
  var diarioSujo = false;
  var diario = { prox: 1, num: 0, atual: null, sessoes: [], entradas: [] };
  var K_DIARIO = ["rolagem", "combate", "tempo", "recompensa", "musica", "mestre", "teste", "nota", "sessao"];
  function entradaLimpa(e) {
    if (!e || typeof e !== "object") return null;
    const txt = textoCurto(e.txt, "", 1500); if (!txt) return null;
    return { id: Math.max(1, Math.floor(Number(e.id)) || 0), ts: Math.max(0, Number(e.ts) || 0), s: typeof e.s === "string" ? e.s.slice(0, 12) : null,
      k: K_DIARIO.includes(e.k) ? e.k : "nota", txt, quem: textoCurto(e.quem, "", 80), seg: !!e.seg, imp: !!e.imp };
  }
  function sessaoLimpa(s) {
    if (!s || typeof s !== "object" || typeof s.id !== "string") return null;
    return { id: s.id.slice(0, 12), num: Math.max(1, Math.floor(Number(s.num)) || 1), nome: textoCurto(s.nome, "", 60), ini: Math.max(0, Number(s.ini) || 0), fim: s.fim ? Math.max(0, Number(s.fim) || 0) : null, resumo: textoCurto(s.resumo, "", 3000) };
  }
  function diarioLimpo(x) {
    const d = { prox: 1, num: 0, atual: null, sessoes: [], entradas: [] };
    if (!x || typeof x !== "object") return d;
    d.sessoes = (Array.isArray(x.sessoes) ? x.sessoes : []).map(sessaoLimpa).filter(Boolean).slice(-300);
    d.entradas = (Array.isArray(x.entradas) ? x.entradas : []).map(entradaLimpa).filter(Boolean).slice(-5000);
    d.prox = Math.max(Math.floor(Number(x.prox)) || 1, d.entradas.reduce((a, e) => Math.max(a, e.id + 1), 1));
    d.num = Math.max(Math.floor(Number(x.num)) || 0, d.sessoes.reduce((a, s) => Math.max(a, s.num), 0));
    d.atual = d.sessoes.some(s => s.id === x.atual && !s.fim) ? x.atual : null;
    return d;
  }
  try { diario = diarioLimpo(JSON.parse(fs.readFileSync(ARQ_DIARIO, "utf8"))); } catch (e) {}

  // ---------- conexões ----------
  const conexoes = new Set();
  const online = id => [...conexoes].some(c => c.papel === "jogador" && c.id === id);
  // retratos ficam num objeto indexado pelo nome do herói ({ "Nome": "#b:hash" }); o formato antigo era uma lista
  function retratoDe(d) {
    const ref = v => typeof v === "string" && v.indexOf("#b:") === 0 ? v : null;
    const P = d.portraits;
    let p = null;
    if (Array.isArray(P)) p = P.map(ref).find(Boolean) || null;
    else if (P && typeof P === "object") p = ref(P[d.nome]);
    if (!p) p = ref(d.portrait);
    return p ? p.slice(3) : null;
  }
  const pessoas = () => [{ id: "mestre", nome: "Mestre", online: [...conexoes].some(c => c.papel === "mestre") }]
    .concat(Object.values(jogadores).map(j => ({ id: j.id, nome: j.nome, online: online(j.id) })));
  const paraTodos = obj => { for (const c of conexoes) if (c.papel) enviar(c, obj); };
  function resumo(j) {
    const d = fichas.get(j.id) || {};
    return { id: j.id, nome: j.nome, personagem: d.nome || "", classe: d.classe || "", raca: d.raca || "",
      habs: (Array.isArray(d.habs) ? d.habs : []).slice(0, 40).map(h => ({ n: textoCurto(h && h.nome, "", 40), cd: Math.max(0, Math.min(99, (h && h.cd) | 0)), p: !!(h && h.passiva), t: textoCurto(h && h.turno, "", 16) })),
      pv: d.pv, pvMax: d.pvMax, pa: d.pa, paMax: d.paMax, frio: d.st && typeof d.st.frio === "number" ? d.st.frio : null,
      st: d.st && typeof d.st === "object" ? ["vida", "fadiga", "sede", "fome", "sanidade", "calor", "frio", "doencas"].reduce((o, k) => { if (typeof d.st[k] === "number") o[k] = d.st[k]; return o; }, {}) : null, retrato: retratoDe(d), xp: Math.max(0, Math.min(9999, d.xpPend | 0)), bolsa: MOEDAS.reduce((o, k) => { o[k] = Math.max(0, (d.bolsa && d.bolsa[k]) | 0); return o; }, {}), travada: !!j.travada, online: online(j.id), atualizado: j.atualizado || 0 };
  }
  const enviar = (c, obj) => { try { if (c.ws.readyState === 1) c.ws.send(JSON.stringify(obj)); } catch (e) {} };
  const paraMestres = (obj, exceto) => { for (const c of conexoes) if (c.papel === "mestre" && c !== exceto) enviar(c, obj); };
  const lista = () => Object.values(jogadores).map(resumo).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  function erro(c, msg, fechar) { enviar(c, { t: "erro", msg }); if (fechar) setTimeout(() => { try { c.ws.close(); } catch (e) {} }, 800); }

  // quadro binário de imagem: [1][uint16 tamanho do cabeçalho][cabeçalho JSON {hash,mime}][bytes]
  function quadroImagem(hash) {
    const ext = indiceImg.get(hash); if (!ext) return null;
    let bytes; try { bytes = fs.readFileSync(path.join(P_IMG, hash + "." + ext)); } catch (e) { return null; }
    const cab = Buffer.from(JSON.stringify({ hash, mime: MIME[ext] }));
    const topo = Buffer.alloc(3); topo[0] = 1; topo.writeUInt16BE(cab.length, 1);
    return Buffer.concat([topo, cab, bytes]);
  }
  function guardarImagem(buf) {
    if (buf.length < 4 || buf[0] !== 1) return;
    const n = buf.readUInt16BE(1); if (n < 2 || 3 + n >= buf.length) return;
    let cab; try { cab = JSON.parse(buf.slice(3, 3 + n).toString("utf8")); } catch (e) { return; }
    const ext = EXT[String(cab.mime || "").toLowerCase()];
    if (!ext || typeof cab.hash !== "string" || !HASH.test(cab.hash)) return;
    const bytes = buf.slice(3 + n);
    if (bytes.length > MAX_IMG || indiceImg.has(cab.hash)) return;
    if (hashDe("data:" + String(cab.mime).toLowerCase() + ";base64," + bytes.toString("base64")) !== cab.hash) { console.error("Imagem recusada: o conteúdo não bate com o nome."); return false; }
    if (discoImg + bytes.length > MAX_DISCO_IMG) { console.error("Imagem recusada: limite de espaço da mesa."); return false; }
    try { fs.writeFileSync(path.join(P_IMG, cab.hash + "." + ext), bytes); indiceImg.set(cab.hash, ext); discoImg += bytes.length; } catch (e) {}
  }

  const cor = v => (typeof v === "string" && /^#[0-9a-f]{3,8}$/i.test(v)) ? v : null;
  const num = v => Number.isFinite(+v) ? Math.max(-100000, Math.min(100000, +v)) : 0;
  function limpaRolagem(r) {
    if (!r || typeof r !== "object") return null;
    const par = Array.isArray(r.par) ? r.par.slice(0, 4).map(p => ({ valor: num(p && p.valor), escolhido: !!(p && p.escolhido) })) : null;
    return { label: String(r.label || "Rolagem").slice(0, 90), detail: String(r.detail || "").slice(0, 140),
      total: num(r.total), veredito: String(r.veredito || "").slice(0, 40), cor: cor(r.cor), par: par && par.length ? par : null };
  }
  const idDe = c => c.papel === "mestre" ? "mestre" : c.id;
  const nomeDe = c => c.papel === "mestre" ? "Mestre" : ((jogadores[c.id] || {}).nome || "Jogador");
  const personagemDe = c => c.papel === "mestre" ? "" : String((fichas.get(c.id) || {}).nome || "").slice(0, 60);
  // quem pode ver: público, o remetente e o destinatário (sussurro) ou só o autor (rolagem secreta)
  const visivel = (m, c) => m.secreta ? m.de.id === idDe(c) : (!m.para || m.de.id === idDe(c) || m.para.id === idDe(c));
  function publicar(m, semDiario) {
    m.id = chat.prox++; m.ts = Date.now();
    if (!semDiario) try {
      if (m.tipo === "rolagem" && m.r) { const r = m.r; anota("rolagem", (m.de.pers || m.de.nome) + " — " + r.label + ": " + r.total + (r.veredito ? " · " + r.veredito : "") + (r.detail ? " (" + r.detail + ")" : ""), { quem: m.de.nome, seg: !!m.secreta || !!m.para }); }
      else if (m.tipo === "chat" && m.de && m.de.id === "mestre") anota("mestre", m.texto, { quem: "Mestre" });
    } catch (e) {}
    chat.msgs.push(m); if (chat.msgs.length > MAX_CHAT) chat.msgs.shift();
    gravar("chat");
    for (const c of conexoes) if (c.papel && visivel(m, c)) enviar(c, { t: "msg", m });
  }
  const sistema = texto => publicar({ tipo: "sistema", de: { id: "sistema", nome: "Mesa" }, texto });
  const saindo = new Map();
  function avisaEntrada(id) {
    if (saindo.has(id)) { clearTimeout(saindo.get(id)); saindo.delete(id); return; }
    sistema(((jogadores[id] || {}).nome || "Jogador") + " entrou na mesa.");
  }
  function avisaSaida(id) {
    clearTimeout(saindo.get(id));
    saindo.set(id, setTimeout(() => { saindo.delete(id); if (jogadores[id] && !online(id)) sistema(jogadores[id].nome + " saiu da mesa."); }, 8000));
  }
  function tratarChat(c, m) {
    if (c.papel !== "mestre") {
      const agora = Date.now(); c.chats = (c.chats || []).filter(x => agora - x < 10000);
      if (c.chats.length >= 10) return erro(c, "Devagar: muitas mensagens seguidas.");
      c.chats.push(agora);
    }
    const base = { de: { id: idDe(c), nome: nomeDe(c), pers: personagemDe(c) }, para: null };
    if (m.para) {
      const alvo = pessoas().find(p => p.id === m.para);
      if (!alvo) return;
      base.para = { id: alvo.id, nome: alvo.nome };
    }
    if (m.t === "chat") {
      const texto = String(m.texto || "").replace(/\s+/g, " ").trim().slice(0, MAX_TEXTO);
      if (!texto) return;
      return publicar(Object.assign(base, { tipo: base.para ? "sussurro" : "chat", texto }), !!m.sd);
    }
    const r = limpaRolagem(m.r); if (!r) return;
    const secreta = c.papel === "mestre" && !!m.secreta;
    publicar(Object.assign(base, { tipo: "rolagem", r, secreta, para: secreta ? null : base.para }));
  }

  // habilidade com alvo: cura, PA e efeito vão para os aliados escolhidos (ou todos)
  const TIPOS_EF = ["fogo", "frio", "eletrico", "acido", "veneno", "sangue"];
  const NOME_EF = { fogo: "Queimadura", frio: "Congelamento", eletrico: "Paralisia", acido: "Corrosão", veneno: "Envenenamento", sangue: "Sangramento" };
  function tratarEfeito(c, m) {
    if (c.papel !== "jogador" && c.papel !== "mestre") return;
    const agora = Date.now(); c.efs = (c.efs || []).filter(x => agora - x < 10000);
    if (c.efs.length >= 8) return erro(c, "Devagar: muitos efeitos seguidos."); c.efs.push(agora);
    const pv = Math.max(0, Math.min(9999, m.pv | 0)), pa = Math.max(0, Math.min(9999, m.pa | 0));
    const tipo = TIPOS_EF.includes(m.tipo) ? m.tipo : "", lv = Math.max(1, Math.min(3, m.lv | 0 || 1));
    if (!pv && !pa && !tipo) return;
    const jog = Object.keys(jogadores);
    let alvos = m.alvos === "todos" ? jog : (Array.isArray(m.alvos) ? m.alvos.filter(x => typeof x === "string" && jog.includes(x)).slice(0, 12) : []);
    alvos = [...new Set(alvos)]; if (!alvos.length) return;
    const e = { de: { id: idDe(c), nome: nomeDe(c) }, hab: String(m.hab || "Habilidade").slice(0, 40), pv, pa, tipo, lv, alvos };
    for (const x of conexoes) if (x.papel && (x.papel === "mestre" || alvos.includes(x.id))) enviar(x, { t: "efeito", e });
    const nomes = alvos.map(id => (jogadores[id] || {}).nome || "?").join(", ");
    const partes = []; if (pv) partes.push("+" + pv + " PV"); if (pa) partes.push("+" + pa + " PA"); if (tipo) partes.push(NOME_EF[tipo] + " Lv." + lv);
    anota("combate", (personagemDe(c) || nomeDe(c)) + " usou " + e.hab + " → " + (m.alvos === "todos" ? "todos os aliados" : nomes) + ": " + partes.join(" · "));
    publicar({ tipo: "chat", de: { id: idDe(c), nome: nomeDe(c), pers: personagemDe(c) }, para: null, texto: "✦ " + e.hab + " → " + (m.alvos === "todos" ? "todos os aliados" : nomes) + ": " + partes.join(" · ") });
  }

  // ---------- proteção contra tentativa de adivinhar código/senha ----------
  const tentativas = new Map();   // ip -> { falhas: [timestamps], ate, nivel }
  const bloqueado = ip => { const t = tentativas.get(ip); return t && t.ate > Date.now() ? Math.ceil((t.ate - Date.now()) / 1000) : 0; };
  function registraFalha(ip) {
    if (!opcoes.bloquearLocal && (ip === "127.0.0.1" || ip === "::1")) return;   // quem está na própria máquina nunca se tranca para fora
    const agora = Date.now(), t = tentativas.get(ip) || { falhas: [], ate: 0, nivel: 0 };
    t.falhas = t.falhas.filter(x => agora - x < JANELA_FALHAS); t.falhas.push(agora);
    if (t.falhas.length >= FALHAS_MAX) { t.nivel++; t.ate = agora + Math.min(BLOQUEIO_MAX, BLOQUEIO_BASE * Math.pow(2, t.nivel - 1)); t.falhas = []; }
    tentativas.set(ip, t);
    if (tentativas.size > 500) for (const [k, v] of tentativas) if (v.ate < agora && !v.falhas.length) tentativas.delete(k);
  }
  const limpaSucesso = ip => { const t = tentativas.get(ip); if (t) { t.falhas = []; t.nivel = 0; } };
  function entrar(c, m) {
    const espera = bloqueado(c.ip);
    if (espera) return erro(c, "Muitas tentativas erradas. Aguarde " + espera + " s para tentar de novo.", true);
    if ((m.v | 0) < PROTO) return erro(c, "Seu app está desatualizado. Instale a versão nova do app para entrar nesta mesa.", true);
    if (!igual(m.codigo || "", config.codigo)) { registraFalha(c.ip); return erro(c, "Código da mesa incorreto.", true); }
    if (m.senha) {
      if (!igual(m.senha, config.senhaMestre)) { registraFalha(c.ip); return erro(c, "Senha de mestre incorreta.", true); }
      limpaSucesso(c.ip);
      c.papel = "mestre"; c.id = "mestre";
      enviar(c, { t: "ok", v: PROTO, papel: "mestre", nome: textoCurto(m.nome, "Mestre", 40) });
      enviar(c, { t: "lista", fichas: lista() });
      enviarHistorico(c);
      paraTodos({ t: "pessoas", pessoas: pessoas() });
      return;
    }
    let j = null;
    if (typeof m.token === "string" && m.token) j = Object.values(jogadores).find(x => igual(x.token, m.token));
    if (!j && typeof m.token === "string" && m.token && removidos.some(t => igual(t, m.token))) {
      limpaSucesso(c.ip);
      return enviar(c, { t: "removido" });      // a ficha foi apagada enquanto a pessoa estava fora: não recria em silêncio
    }
    if (!j) {
      if (Object.keys(jogadores).length >= MAX_JOGADORES) return erro(c, "A mesa está cheia.", true);
      const id = "j" + sorteio(8, "abcdefghjkmnpqrstuvwxyz23456789");
      j = jogadores[id] = { id, nome: textoCurto(m.nome, "Jogador", 40), token: crypto.randomBytes(18).toString("hex"), rev: 0, pendente: false, atualizado: 0 };
    } else if (m.nome) j.nome = textoCurto(m.nome, j.nome, 40);
    c.papel = "jogador"; c.id = j.id;
    enviar(c, { t: "ok", v: PROTO, papel: "jogador", id: j.id, nome: j.nome, token: j.token, dados: fichas.get(j.id) || null, rev: j.rev, pendente: !!j.pendente, travada: !!j.travada });
    j.pendente = false; gravar();
    paraMestres({ t: "resumo", ficha: resumo(j) });
    enviarHistorico(c); avisaEntrada(j.id);
    paraTodos({ t: "pessoas", pessoas: pessoas() });
  }
  // ---------- músicas (o mestre adiciona links; todos ouvem em sincronia) ----------
  function analisaLink(u) {
    u = String(u || "").trim().slice(0, 400);
    let x; try { x = new URL(u); } catch (e) { return null; }
    if (!/^https?:$/.test(x.protocol)) return null;
    const h = x.hostname.toLowerCase().replace(/^(www|m)\./, "");
    const yt = id => /^[\w-]{11}$/.test(id || "") ? { tipo: "yt", ref: id, url: "https://www.youtube.com/watch?v=" + id } : null;
    if (h === "youtu.be") return yt(x.pathname.slice(1).split("/")[0]);
    if (h === "youtube.com" || h === "music.youtube.com" || h === "youtube-nocookie.com") {
      const m = /^\/(?:embed|shorts|live|v)\/([\w-]{11})/.exec(x.pathname);
      return yt(x.searchParams.get("v") || (m && m[1]));
    }
    if (h === "open.spotify.com") {
      const m = /^\/(?:intl-[a-z-]+\/)?(track|episode|album|playlist|show|artist)\/([A-Za-z0-9]{10,30})/.exec(x.pathname);
      return m ? { tipo: "sp", ref: m[1] + "/" + m[2], url: "https://open.spotify.com/" + m[1] + "/" + m[2] } : null;
    }
    if (/\.(mp3|ogg|oga|wav|m4a|aac|flac|opus|weba|webm|mp4)$/i.test(x.pathname)) return { tipo: "audio", ref: x.href.slice(0, 400), url: x.href.slice(0, 400) };
    return null;
  }
  const posMusica = () => musica.tocando ? Math.max(0, musica.base + (Date.now() - musica.desde)) : musica.base;
  // ---- divindades da mesa ----
  function deusLimpo(d) {
    if (!d || typeof d !== "object") return null;
    const nome = textoCurto(d.nome, "", 40).replace(/\s+/g, " ");
    if (!nome) return null;
    return { id: (typeof d.id === "string" && /^d[a-z0-9]{3,12}$/.test(d.id)) ? d.id : "d" + sorteio(7, "abcdefghjkmnpqrstuvwxyz23456789"), nome, desc: textoCurto(d.desc, "", 1200) };
  }
  const deusesMsg = () => ({ t: "deuses", lista: deuses });
  function deusesMudou() { gravar(); paraTodos(deusesMsg()); }
  function tratarDeuses(c, m) {
    if (c.papel !== "mestre") return erro(c, "Só o mestre cadastra divindades.");
    const k = String(m.k || "");
    const igual = (a, b) => a.toLowerCase() === b.toLowerCase();
    if (k === "add") {
      const itens = Array.isArray(m.itens) ? m.itens.slice(0, 40) : [m];
      let mudou = false;
      for (const it of itens) {
        const d = deusLimpo(Object.assign({}, it, { id: undefined }));
        if (!d) continue;
        if (deuses.length >= 40) { erro(c, "A mesa já tem 40 divindades."); break; }
        if (deuses.some(x => igual(x.nome, d.nome))) continue;
        deuses.push(d); mudou = true;
      }
      if (mudou) deusesMudou();
      return;
    }
    const i = deuses.findIndex(x => x.id === m.id);
    if (i < 0) return;
    if (k === "del") { deuses.splice(i, 1); return deusesMudou(); }
    if (k === "edit") {
      const d = deusLimpo(Object.assign({}, deuses[i], { nome: m.nome, desc: m.desc }));
      if (!d) return erro(c, "A divindade precisa de um nome.");
      if (deuses.some((x, j) => j !== i && igual(x.nome, d.nome))) return erro(c, "Já existe uma divindade com esse nome.");
      deuses[i] = d; return deusesMudou();
    }
  }
  // ---- linhas de classe da mesa ----
  function classeLimpa(c) {
    if (!c || typeof c !== "object") return null;
    const nome = textoCurto(c.nome, "", 40).replace(/\s+/g, " ").trim();
    if (!nome) return null;
    const vistos = new Set(), ranks = [];
    for (const r of (Array.isArray(c.ranks) ? c.ranks : [])) {
      const rn = textoCurto(r && typeof r === "object" ? r.nome : r, "", 40).replace(/\s+/g, " ").trim();
      if (!rn || vistos.has(rn.toLowerCase())) continue;
      vistos.add(rn.toLowerCase());
      ranks.push({ nome: rn, desc: textoCurto(r && typeof r === "object" ? r.desc : "", "", 600) });
      if (ranks.length >= MAX_RANKS) break;
    }
    if (!ranks.length) return null;
    return { id: (typeof c.id === "string" && /^c[a-z0-9]{3,12}$/.test(c.id)) ? c.id : "c" + sorteio(7, "abcdefghjkmnpqrstuvwxyz23456789"), nome, desc: textoCurto(c.desc, "", 600), ranks };
  }
  const classesMsg = () => ({ t: "classes", lista: classes });
  function classesMudou() { gravar(); paraTodos(classesMsg()); }
  function tratarClasses(c, m) {
    if (c.papel !== "mestre") return erro(c, "Só o mestre cadastra classes.");
    const k = String(m.k || "");
    const igual = (a, b) => a.toLowerCase() === b.toLowerCase();
    // nomes já usados por OUTRAS linhas (o nome da linha e de cada rank não pode se repetir na mesa)
    const usados = (ignora) => { const s = new Set(); classes.forEach(l => { if (l.id === ignora) return; s.add(l.nome.toLowerCase()); l.ranks.forEach(r => s.add(r.nome.toLowerCase())); }); return s; };
    const confere = (nova, ignora) => {
      const u = usados(ignora);
      if (u.has(nova.nome.toLowerCase()) && !nova.ranks.some(r => igual(r.nome, nova.nome))) return "Já existe uma classe ou linha chamada \"" + nova.nome + "\".";
      for (const r of nova.ranks) if (u.has(r.nome.toLowerCase())) return "Já existe uma classe chamada \"" + r.nome + "\".";
      return null;
    };
    if (k === "add") {
      if (classes.length >= MAX_LINHAS) return erro(c, "A mesa já tem " + MAX_LINHAS + " linhas de classe.");
      const nova = classeLimpa(Object.assign({}, m, { id: undefined }));
      if (!nova) return erro(c, "A linha precisa de um nome e de pelo menos um rank com nome.");
      const e = confere(nova, null); if (e) return erro(c, e);
      classes.push(nova); return classesMudou();
    }
    const i = classes.findIndex(x => x.id === m.id);
    if (i < 0) return;
    if (k === "del") { classes.splice(i, 1); return classesMudou(); }
    if (k === "edit") {
      const nova = classeLimpa(Object.assign({}, m, { id: classes[i].id }));
      if (!nova) return erro(c, "A linha precisa de um nome e de pelo menos um rank com nome.");
      const e = confere(nova, nova.id); if (e) return erro(c, e);
      classes[i] = nova; return classesMudou();
    }
  }
  // ---- bestiário: criaturas e NPCs do mestre ----
  function bestaLimpa(x) {
    if (!x || typeof x !== "object") return null;
    const nome = textoCurto(x.nome, "", 40).replace(/\s+/g, " ").trim(); if (!nome) return null;
    const img = (typeof x.img === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x.img) && x.img.length < 90000) ? x.img : "";
    const opt = v => { v = Math.floor(Number(v)); return isFinite(v) && v > 0 ? Math.min(999999, v) : null; };
    return {
      id: (typeof x.id === "string" && /^b[a-z0-9]{3,12}$/.test(x.id)) ? x.id : "b" + sorteio(7, "abcdefghjkmnpqrstuvwxyz23456789"),
      nome, img, tipo: ["criatura", "npc", "chefe"].includes(x.tipo) ? x.tipo : "criatura", rol: x.rol === "pub" ? "pub" : "sec", cat: intEm(x.cat, 0, 7, 1), lado: x.lado === "aliado" ? "aliado" : "inimigo",
      pv: opt(x.pv), pa: opt(x.pa), bi: intEm(x.bi, -99, 99, 0),
      ataques: (Array.isArray(x.ataques) ? x.ataques : []).slice(0, 8).map(a => a && typeof a === "object" ? { nome: textoCurto(a.nome, "", 30).trim(), formula: dado(a.formula), tipo: ELEM.includes(a.tipo) ? a.tipo : "fis", ap: intEm(a.ap, 0, 6, 0), alc: textoCurto(a.alc, "", 20) } : null).filter(a => a && a.nome && a.formula),
      habs: (Array.isArray(x.habs) ? x.habs : []).slice(0, 8).map(h => h && typeof h === "object" ? { nome: textoCurto(h.nome, "", 30).trim(), rec: textoCurto(h.rec, "", 16), desc: textoCurto(h.desc, "", 300) } : null).filter(h => h && h.nome),
      subs: (Array.isArray(x.subs) ? x.subs : []).filter(s => SUBS.includes(s)).slice(0, 6),
      notas: textoCurto(x.notas, "", 1200),
      tags: (Array.isArray(x.tags) ? x.tags : []).map(s => textoCurto(s, "", 20).trim()).filter(Boolean).slice(0, 4)
    };
  }
  const bestiarioMsg = () => ({ t: "bestiario", lista: bestiario });
  function tratarBestiario(c, m) {
    if (c.papel !== "mestre") return erro(c, "Só o mestre mexe no bestiário.");
    const k = String(m.k || "");
    if (k === "add") {
      if (bestiario.length >= 150) return erro(c, "O bestiário já tem 150 criaturas.");
      const b = bestaLimpa(Object.assign({}, m.b, { id: undefined })); if (!b) return erro(c, "A criatura precisa de um nome.");
      bestiario.push(b);
    } else if (k === "edit") {
      const i = bestiario.findIndex(x => x.id === (m.b && m.b.id)); if (i < 0) return;
      const b = bestaLimpa(m.b); if (!b) return erro(c, "A criatura precisa de um nome.");
      bestiario[i] = b;
    } else if (k === "del") {
      const i = bestiario.findIndex(x => x.id === m.id); if (i < 0) return;
      bestiario.splice(i, 1);
    } else return;
    gravar(); paraMestres(bestiarioMsg());
  }
  // ---- ficha pelo navegador (celular no Radmin VPN) ----
  const PASTA_APP = opcoes.pastaApp || __dirname;
  const TIPOS_APP = { html: "text/html; charset=utf-8", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml", mp3: "audio/mpeg", ogg: "audio/ogg", json: "application/json", ico: "image/x-icon" };
  let QR = null; try { QR = require("qrcode"); } catch (e) {}
  function entregarApp(req, res) {
    let u; try { u = new URL(req.url, "http://x"); } catch (e) { return false; }
    const cam = decodeURIComponent(u.pathname);
    if (cam === "/qr.svg") {
      const txt = String(u.searchParams.get("t") || "").slice(0, 300);
      if (!QR || !/^https?:\/\/[^\s<>"']+$/i.test(txt)) { res.writeHead(404); res.end(); return true; }
      QR.toString(txt, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#0d2136", light: "#f6e6bd" } }, (e, svg) => {
        if (e) { res.writeHead(500); return res.end(); }
        res.writeHead(200, { "content-type": "image/svg+xml", "cache-control": "no-store" }); res.end(svg);
      });
      return true;
    }
    let arq = null;
    if (cam === "/" || cam === "/index.html" || cam === "/ficha.html") arq = "ficha.html";
    else if (cam === "/musica-player.html") arq = "musica-player.html";
    else if (/^\/assets\/[A-Za-z0-9_\-/]+\.(png|jpe?g|webp|svg|mp3|ogg|json)$/.test(cam) && !cam.includes("..") && !cam.includes("//")) arq = cam.slice(1);
    if (!arq) return false;
    const f = path.join(PASTA_APP, arq);
    if (!f.startsWith(path.resolve(PASTA_APP) + path.sep)) { res.writeHead(403); res.end(); return true; }
    fs.stat(f, (e, st) => {
      if (e || !st.isFile()) { res.writeHead(404); return res.end(); }
      const ext = (arq.split(".").pop() || "").toLowerCase();
      res.writeHead(200, { "content-type": TIPOS_APP[ext] || "application/octet-stream", "content-length": st.size, "cache-control": ext === "html" ? "no-cache" : "max-age=3600" });
      fs.createReadStream(f).pipe(res);
    });
    return true;
  }
  // ---- clima da mesa: efeitos sonoros para todos, ambiente em loop, efeitos próprios do mestre ----
  const climaMsg = () => ({ t: "clima", k: "estado", clima });
  const NOMES_AMB = { chuva: "Chuva", vento: "Vento", fogueira: "Fogueira", floresta: "Floresta", mar: "Mar", taverna: "Taverna", caverna: "Caverna", noite: "Noite" };
  const NOMES_EF = { porta: "Porta", espada: "Espadas", trovao: "Trovão", rugido: "Rugido", moedas: "Moedas", magia: "Magia", sino: "Sino", explosao: "Explosão", flecha: "Flecha", passos: "Passos", uivo: "Uivo", coracao: "Coração", bau: "Baú", segredo: "Segredo", item: "Item", cura: "Cura", golpe: "Golpe", portal: "Portal" };
  const EXT_SOM = { "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/ogg": "ogg", "audio/wav": "wav", "audio/x-wav": "wav", "audio/wave": "wav", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/webm": "webm", "audio/aac": "aac", "audio/flac": "flac" };
  function tratarClima(c, m) {
    if (c.papel !== "mestre") return erro(c, "Só o mestre comanda os sons da mesa.");
    const k = String(m.k || "");
    if (k === "som") {
      const agora = Date.now(); c.sons = (c.sons || []).filter(x => agora - x < 4000); if (c.sons.length >= 8) return; c.sons.push(agora);
      const pr = clima.sons.find(s => s.id === m.id);
      if (!EFEITOS.includes(m.id) && !pr) return;
      paraTodos({ t: "clima", k: "som", id: m.id });
      return anota("musica", "🔊 " + (pr ? pr.nome : NOMES_EF[m.id]));
    }
    if (k === "amb") {
      const antes = clima.amb; clima = climaLimpo({ amb: m.amb, sons: clima.sons });
      gravar(); paraTodos(climaMsg());
      const lig = Object.keys(clima.amb).filter(x => !antes[x]), des = Object.keys(antes).filter(x => !clima.amb[x]);
      if (lig.length) anota("musica", "Ambiente: " + lig.map(x => NOMES_AMB[x]).join(", ") + " ligado");
      if (des.length) anota("musica", "Ambiente: " + des.map(x => NOMES_AMB[x]).join(", ") + " desligado");
      return;
    }
    if (k === "add") {
      if (clima.sons.length >= 40) return erro(c, "Já são 40 efeitos próprios. Apague algum antes.");
      const nome = textoCurto(m.nome, "", 30).trim(); if (!nome) return erro(c, "Dê um nome ao efeito.");
      let item = null;
      if (typeof m.dados === "string") {
        const mm = /^data:(audio\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(m.dados); const ext = mm && EXT_SOM[mm[1]];
        if (!ext) return erro(c, "Arquivo de áudio não reconhecido (use mp3, ogg, wav, m4a ou webm).");
        const buf = Buffer.from(mm[2], "base64"); if (buf.length > 4 * 1024 * 1024) return erro(c, "O efeito passa de 4 MB.");
        const hash = crypto.createHash("sha1").update(buf).digest("hex");
        try { fs.mkdirSync(P_SONS, { recursive: true }); const f = path.join(P_SONS, hash + "." + ext); if (!fs.existsSync(f)) fs.writeFileSync(f, buf); } catch (e) { return erro(c, "Não consegui guardar o arquivo."); }
        item = { nome, arq: hash + "." + ext, ico: m.ico };
      } else item = { nome, url: m.url, ico: m.ico };
      const novo = climaLimpo({ sons: [item] }).sons[0]; if (!novo) return erro(c, "Link inválido: use o endereço direto de um arquivo de áudio.");
      clima.sons.push(novo); gravar(); return paraTodos(climaMsg());
    }
    if (k === "del") { const i = clima.sons.findIndex(s => s.id === m.id); if (i < 0) return; clima.sons.splice(i, 1); gravar(); return paraTodos(climaMsg()); }
  }
  // ---- diário: registro automático, sessões e notas do mestre ----
  const diarioMsg = () => ({ t: "diario", k: "tudo", sessoes: diario.sessoes, entradas: diario.entradas, atual: diario.atual });
  const sessoesMsg = () => ({ t: "diario", k: "sessoes", sessoes: diario.sessoes, atual: diario.atual });
  function anota(k, txt, o) {
    o = o || {};
    const e = entradaLimpa({ id: diario.prox++, ts: Date.now(), s: diario.atual, k, txt, quem: o.quem, seg: o.seg, imp: o.imp });
    if (!e) return null;
    diario.entradas.push(e); if (diario.entradas.length > 5000) diario.entradas.splice(0, diario.entradas.length - 5000);
    gravar("diario"); paraMestres({ t: "diario", k: "novo", e });
    return e;
  }
  function tratarDiario(c, m) {
    if (c.papel !== "mestre") return erro(c, "Só o mestre escreve no diário.");
    const k = String(m.k || "");
    if (k === "log") {                              // o que o painel de combate do mestre fez (dano, cura, condições)
      const agora = Date.now(); c.dlog = (c.dlog || []).filter(x => agora - x < 10000); if (c.dlog.length >= 150) return; c.dlog.push(agora);
      return anota(["combate", "teste"].includes(m.tipo) ? m.tipo : "combate", m.txt);
    }
    if (k === "nota") return anota("nota", m.txt, { quem: "Mestre", seg: !!m.seg, imp: !!m.imp }) || erro(c, "A nota está vazia.");
    if (k === "editar") {
      const e = diario.entradas.find(x => x.id === m.id); if (!e) return;
      if (typeof m.txt === "string" && e.k === "nota") { const t2 = textoCurto(m.txt, "", 1500); if (!t2) return erro(c, "A nota está vazia."); e.txt = t2; }
      if (typeof m.seg === "boolean") e.seg = m.seg;
      if (typeof m.imp === "boolean") e.imp = m.imp;
      gravar("diario"); return paraMestres({ t: "diario", k: "editado", e });
    }
    if (k === "apagar") {
      const i = diario.entradas.findIndex(x => x.id === m.id); if (i < 0) return;
      diario.entradas.splice(i, 1); gravar("diario"); return paraMestres({ t: "diario", k: "apagado", id: m.id });
    }
    if (k === "abrir") {
      const agora = Date.now();
      if (diario.atual) { const s0 = diario.sessoes.find(s => s.id === diario.atual); if (s0) s0.fim = agora; }
      diario.num++;
      const s = { id: "s" + sorteio(7, "abcdefghjkmnpqrstuvwxyz23456789"), num: diario.num, nome: textoCurto(m.nome, "", 60), ini: agora, fim: null, resumo: "" };
      diario.sessoes.push(s); if (diario.sessoes.length > 300) diario.sessoes.shift();
      diario.atual = s.id; gravar("diario"); paraMestres(sessoesMsg());
      anota("sessao", "Sessão " + s.num + " aberta" + (s.nome ? " — " + s.nome : ""));
      return publicar({ tipo: "sistema", de: { id: "sistema", nome: "Mesa" }, para: null, texto: "📖 Começa a Sessão " + s.num + (s.nome ? " — " + s.nome : "") });
    }
    if (k === "fechar") {
      const s = diario.sessoes.find(x => x.id === diario.atual); if (!s) return;
      anota("sessao", "Sessão " + s.num + " encerrada" + (s.nome ? " — " + s.nome : ""));
      s.fim = Date.now(); diario.atual = null; gravar("diario"); return paraMestres(sessoesMsg());
    }
    if (k === "sessao") {                           // renomear ou guardar o resumo
      const s = diario.sessoes.find(x => x.id === m.id); if (!s) return;
      if (typeof m.nome === "string") s.nome = textoCurto(m.nome, "", 60);
      if (typeof m.resumo === "string") s.resumo = textoCurto(m.resumo, "", 3000);
      gravar("diario"); return paraMestres(sessoesMsg());
    }
    if (k === "resumoTodos") {                      // "Da última vez…" para todos os jogadores
      const txt = textoCurto(m.txt, "", 3000); if (!txt) return;
      const tit = textoCurto(m.titulo, "Da última vez…", 80);
      for (const o of conexoes) if (o.papel === "jogador") enviar(o, { t: "mostrar", titulo: tit, texto: txt, hash: null });
      return anota("sessao", "Resumo “" + tit + "” mostrado aos jogadores");
    }
  }
  // o que muda na ordem de combate vira linha no diário
  function diarioIni(antes, depois) {
    try {
      const ids = new Set(antes.itens.map(i => i.id)), novos = depois.itens.filter(i => !ids.has(i.id));
      const ids2 = new Set(depois.itens.map(i => i.id)), saiu = antes.itens.filter(i => !ids2.has(i.id));
      if (!antes.ativa && depois.ativa) anota("combate", "⚔ Combate começou — ordem: " + depois.itens.map(i => i.nome + " (" + i.valor + ")").join(", "));
      else if (novos.length) anota("combate", "Entraram na ordem: " + novos.map(i => i.nome).join(", "));
      if (antes.ativa && !depois.ativa) anota("combate", "Combate encerrado na rodada " + antes.rodada);
      if (saiu.length && depois.itens.length) anota("combate", "Saíram da ordem: " + saiu.map(i => i.nome).join(", "));
      else if (saiu.length && !depois.itens.length && antes.itens.length > 1) anota("combate", "Ordem de combate limpa");
      depois.itens.forEach(i => { const a = antes.itens.find(x => x.id === i.id); if (a && !i.ref && a.pv > 0 && i.pv === 0) anota("combate", "💀 " + i.nome + " caiu"); });
    } catch (e) {}
  }
  // ---- recompensas: catálogo de itens, XP, moedas, loja e histórico ----
  // funções (não const): o mesa.json é lido antes desta parte do arquivo
  function imgOk(v, max) { return (typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < max) ? v : ""; }
  function precoLimpo(x) { return MOEDAS.reduce((o, k) => { o[k] = intEm(x && x[k], 0, 9999, 0); return o; }, {}); }
  function itemLimpo(x) {
    if (!x || typeof x !== "object") return null;
    const nome = textoCurto(x.nome, "", 40).replace(/\s+/g, " ").trim(); if (!nome) return null;
    return {
      id: (typeof x.id === "string" && /^i[a-z0-9]{3,12}$/.test(x.id)) ? x.id : "i" + sorteio(7, "abcdefghjkmnpqrstuvwxyz23456789"),
      nome, img: imgOk(x.img, 70000), desc: textoCurto(x.desc, "", 600), peso: PESOS.includes(x.peso) ? x.peso : "P",
      qtd: intEm(x.qtd, 1, 99, 1), preco: precoLimpo(x.preco), tags: (Array.isArray(x.tags) ? x.tags : []).map(s => textoCurto(s, "", 20).trim()).filter(Boolean).slice(0, 4)
    };
  }
  function lojaLimpa(x) {
    const ids = new Set(catalogo.map(i => i.id));
    return { aberta: !!(x && x.aberta), nome: textoCurto(x && x.nome, "Loja do comerciante", 40),
      itens: (Array.isArray(x && x.itens) ? x.itens : []).filter(i => i && ids.has(i.id)).slice(0, 30).map(i => ({ id: i.id, preco: precoLimpo(i.preco), est: i.est == null || i.est === "" ? null : intEm(i.est, 0, 999, 0) })) };
  }
  function regLimpo(r) {
    if (!r || typeof r !== "object") return null;
    return { ts: Math.max(0, Number(r.ts) || 0), k: ["xp", "moedas", "item", "compra", "distribuiu"].includes(r.k) ? r.k : "xp", txt: textoCurto(r.txt, "", 240), quem: textoCurto(r.quem, "", 200), motivo: textoCurto(r.motivo, "", 80) };
  }
  const catalogoMsg = () => ({ t: "catalogo", lista: catalogo });
  const recompensasMsg = () => ({ t: "recompensas", lista: recompensas.slice(-300) });
  function lojaMsg() {
    const it = loja.aberta ? loja.itens.map(l => { const c = catalogo.find(x => x.id === l.id); return c ? { id: c.id, nome: c.nome, img: c.img, desc: c.desc, peso: c.peso, qtd: c.qtd, preco: l.preco, est: l.est } : null; }).filter(Boolean) : [];
    return { t: "loja", loja: { aberta: loja.aberta, nome: loja.nome, itens: it } };
  }
  const nomeFicha = id => { const d = fichas.get(id) || {}, j = jogadores[id] || {}; return textoCurto(d.nome, "", 40) || j.nome || "?"; };
  function registra(k, txt, ids, motivo) {
    const r = regLimpo({ ts: Date.now(), k, txt, quem: ids.map(nomeFicha).join(", "), motivo });
    recompensas.push(r); if (recompensas.length > 300) recompensas.splice(0, recompensas.length - 300);
    anota("recompensa", k === "compra" ? r.quem + " comprou " + txt + (motivo ? " (" + motivo + ")" : "") : k === "distribuiu" ? r.quem + " distribuiu pontos: " + txt : r.quem + " recebeu " + txt + (motivo ? " — " + motivo : ""));
    gravar(); paraMestres(recompensasMsg());
    return r;
  }
  function itemParaFicha(c, qtd) { return { nome: c.nome, desc: c.desc, peso: c.peso, cd: 0, qtd: Math.max(1, Math.min(99, qtd)), img: c.img || null, imgZoom: 100 }; }
  // mexe na ficha guardada e manda a mudança ao jogador (e a quem estiver vendo a ficha)
  function daNaFicha(id, k, o) {
    const d = fichas.get(id) || {}, ops = [];
    if (k === "xp") ops.push({ p: ["xpPend"], v: Math.max(0, Math.min(9999, (d.xpPend | 0) + o.n)) });
    if (k === "moedas") MOEDAS.forEach(m => { if (o.moedas[m]) ops.push({ p: ["bolsa", m], v: Math.max(0, Math.min(9999, ((d.bolsa && d.bolsa[m]) | 0) + o.moedas[m])) }); });
    if (k === "item") { const n = Array.isArray(d.itens) ? d.itens.length : 0; if (n >= 60) return false; if (!Array.isArray(d.itens)) ops.push({ p: ["itens"], v: [] }); ops.push({ p: ["itens", n], v: itemParaFicha(o.item, o.qtd) }); }
    if (!ops.length) return false;
    return aplicarPatch(id, ops, true, null) != null;
  }
  const txtMoedas = mo => MOEDAS.filter(k => mo[k]).map(k => mo[k] + " " + ({ pristina: "Pristina", septins: "Septins", pratania: "Pratania" })[k]).join(", ");
  function tratarRecompensa(c, m) {
    if (c.papel !== "mestre") return erro(c, "Só o mestre dá recompensas.");
    const alvos = [...new Set((Array.isArray(m.alvos) ? m.alvos : []).filter(id => typeof id === "string" && jogadores[id]))].slice(0, 40);
    if (!alvos.length) return erro(c, "Marque quem recebe.");
    const k = String(m.k || ""), motivo = textoCurto(m.motivo, "", 80);
    let txt = "", ok = [];
    if (k === "xp") {
      const n = intEm(m.n, 1, 999, 0); if (!n) return erro(c, "Quantos pontos?");
      ok = alvos.filter(id => daNaFicha(id, "xp", { n })); txt = "+" + n + " ponto" + (n > 1 ? "s" : "") + " de XP";
    } else if (k === "moedas") {
      const moedas = precoLimpo(m.moedas); if (!MOEDAS.some(x => moedas[x])) return erro(c, "Quantas moedas?");
      ok = alvos.filter(id => daNaFicha(id, "moedas", { moedas })); txt = "+" + txtMoedas(moedas);
    } else if (k === "item") {
      const it = catalogo.find(x => x.id === m.id); if (!it) return erro(c, "Item não encontrado no catálogo.");
      const qtd = intEm(m.qtd, 1, 99, it.qtd);
      ok = alvos.filter(id => daNaFicha(id, "item", { item: it, qtd })); txt = (qtd > 1 ? qtd + "× " : "") + it.nome;
      if (ok.length < alvos.length) erro(c, "Alguma mochila está cheia (60 itens).");
    } else return;
    if (!ok.length) return;
    registra(k, txt, ok, motivo);
    paraJogadores(ok, { t: "acao", k: "recompensa", tipo: k, txt, motivo });
    publicar({ tipo: "sistema", de: { id: "sistema", nome: "Mesa" }, para: null, texto: "🎁 " + ok.map(nomeFicha).join(", ") + " recebe" + (ok.length > 1 ? "m" : "") + " " + txt + (motivo ? " — " + motivo : "") });
  }
  function tratarCatalogo(c, m) {
    if (c.papel !== "mestre") return erro(c, "Só o mestre mexe no catálogo.");
    const k = String(m.k || "");
    if (k === "add") {
      if (catalogo.length >= 200) return erro(c, "O catálogo já tem 200 itens.");
      const i = itemLimpo(Object.assign({}, m.i, { id: undefined })); if (!i) return erro(c, "O item precisa de um nome.");
      catalogo.push(i);
    } else if (k === "edit") {
      const x = catalogo.findIndex(z => z.id === (m.i && m.i.id)); if (x < 0) return;
      const i = itemLimpo(m.i); if (!i) return erro(c, "O item precisa de um nome.");
      catalogo[x] = i;
    } else if (k === "del") {
      const x = catalogo.findIndex(z => z.id === m.id); if (x < 0) return;
      catalogo.splice(x, 1); loja = lojaLimpa(loja); paraTodos(lojaMsg());
    } else return;
    gravar(); paraMestres(catalogoMsg());
    if (loja.aberta) paraTodos(lojaMsg());
  }
  function tratarLoja(c, m) {
    if (c.papel !== "mestre") return erro(c, "Só o mestre abre a loja.");
    const antes = loja.aberta;
    loja = lojaLimpa(m.loja || {}); gravar(); paraTodos(lojaMsg());
    if (loja.aberta && !antes) publicar({ tipo: "sistema", de: { id: "sistema", nome: "Mesa" }, para: null, texto: "🛒 " + loja.nome + " está aberta!" });
    if (!loja.aberta && antes) publicar({ tipo: "sistema", de: { id: "sistema", nome: "Mesa" }, para: null, texto: "🛒 " + loja.nome + " fechou." });
  }
  function comprar(c, m) {
    const j = jogadores[c.id]; if (!j) return;
    if (!loja.aberta) return erro(c, "A loja está fechada.");
    const l = loja.itens.find(x => x.id === m.id), it = l && catalogo.find(x => x.id === m.id); if (!it) return erro(c, "Esse item saiu da loja.");
    const q = intEm(m.q, 1, 20, 1);
    if (l.est != null && l.est < q) return erro(c, l.est ? "Só restam " + l.est + "." : "Esgotado.");
    const d = fichas.get(c.id) || {}, b = d.bolsa || {};
    const custo = MOEDAS.reduce((o, k) => { o[k] = l.preco[k] * q; return o; }, {});
    const falta = MOEDAS.filter(k => ((b[k] | 0) < custo[k]));
    if (falta.length) return erro(c, "Moedas insuficientes (" + txtMoedas(custo) + ").");
    if ((Array.isArray(d.itens) ? d.itens.length : 0) >= 60) return erro(c, "Sua mochila está cheia (60 itens).");
    const ops = MOEDAS.filter(k => custo[k]).map(k => ({ p: ["bolsa", k], v: (b[k] | 0) - custo[k] }));
    const n = Array.isArray(d.itens) ? d.itens.length : 0; if (!Array.isArray(d.itens)) ops.push({ p: ["itens"], v: [] });
    ops.push({ p: ["itens", n], v: itemParaFicha(it, it.qtd * q) });
    if (aplicarPatch(c.id, ops, true, null) == null) return erro(c, "Não deu para comprar agora.");
    if (l.est != null) { l.est -= q; gravar(); paraTodos(lojaMsg()); }
    const txt = (q > 1 ? q + "× " : "") + it.nome + (MOEDAS.some(k => custo[k]) ? " por " + txtMoedas(custo) : " (de graça)");
    registra("compra", txt, [c.id], loja.nome);
    enviar(c, { t: "acao", k: "comprou", txt });
    publicar({ tipo: "sistema", de: { id: "sistema", nome: "Mesa" }, para: null, texto: "🛒 " + nomeFicha(c.id) + " comprou " + txt });
  }
  // ---- ações do mestre sobre jogadores (aviso, restaurar PA/parry, pedir teste) ----
  const paraJogadores = (ids, obj) => { for (const x of conexoes) if (x.papel === "jogador" && ids.includes(x.id)) enviar(x, obj); };
  let teste = null;                 // teste pedido pelo mestre: { id, attr, cd, alvos, res:{id:{total,nat,ver}}, em }
  const testeParaMestre = () => teste ? { t: "teste", teste } : { t: "teste", teste: null };
  function tratarAcao(c, m) {
    if (c.papel !== "mestre") return erro(c, "Só o mestre faz isso.");
    const alvos = (Array.isArray(m.alvos) ? m.alvos : []).filter(id => typeof id === "string" && jogadores[id]).slice(0, 40);
    const k = String(m.k || "");
    if (k === "aviso") { const txt = textoCurto(m.txt, "", 240); if (txt && alvos.length) paraJogadores(alvos, { t: "acao", k: "aviso", txt }); return; }
    if (k === "restaurar") { if (alvos.length) paraJogadores(alvos, { t: "acao", k: "restaurar" }); return; }
    if (k === "teste") {
      if (!alvos.length) return erro(c, "Marque quem testa.");
      const attr = textoCurto(m.attr, "", 30), cd = Math.max(0, Math.min(9999, m.cd | 0));
      teste = { id: "t" + sorteio(7, "abcdefghjkmnpqrstuvwxyz23456789"), attr, cd, alvos, res: {}, em: Date.now(), rot: textoCurto(m.rot, "", 60) };
      // os jogadores não veem a dificuldade
      paraJogadores(alvos, { t: "acao", k: "teste", id: teste.id, attr, rot: teste.rot });
      anota("teste", "Teste " + (attr ? "de " + attr : "de d20") + (cd ? " (CD " + cd + ")" : "") + " pedido a " + alvos.map(nomeFicha).join(", "));
      for (const x of conexoes) if (x.papel === "mestre") enviar(x, testeParaMestre());
      return;
    }
    if (k === "fimTeste") { if (teste) { paraJogadores(teste.alvos, { t: "acao", k: "fimTeste", id: teste.id }); } teste = null; for (const x of conexoes) if (x.papel === "mestre") enviar(x, testeParaMestre()); return; }
  }
  function respostaTeste(c, m) {
    if (c.papel !== "jogador" || !teste || m.id !== teste.id || !teste.alvos.includes(c.id) || teste.res[c.id]) return;
    const total = Math.max(-999, Math.min(99999, m.total | 0)), nat = Math.max(1, Math.min(20, m.nat | 0));
    teste.res[c.id] = { total, nat, ver: textoCurto(m.ver, "", 24) };
    const passou = nat <= 2 ? false : nat >= 19 ? true : (teste.cd ? total >= teste.cd : null);
    anota("teste", nomeFicha(c.id) + " — teste " + (teste.attr ? "de " + teste.attr : "de d20") + ": " + total + (passou === true ? " · passou" : passou === false ? " · falhou" : ""));
    for (const x of conexoes) if (x.papel === "mestre") enviar(x, testeParaMestre());
  }
  // ---- relógio da mesa ----
  function tempoLimpo(x) {
    const n = (v, a, b, d) => { v = Math.floor(Number(v)); return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
    return { dias: n(x.dias, 0, 99999, 0), turno: n(x.turno, 1, 99999, 1), seq: n(x.seq, 0, 1e9, 0),
      ult: ["turno", "dia", "semana", "zerar", "fim"].includes(x.ult) ? x.ult : "", por: textoCurto(x.por, "", 40), em: n(x.em, 0, 1e15, 0),
      hist: (Array.isArray(x.hist) ? x.hist : []).filter(h => h && ["turno", "dia", "semana", "fim"].includes(h.k) && isFinite(h.seq)).slice(-60).map(h => ({ seq: Math.floor(h.seq), k: h.k })) };
  }
  const contagem = () => ({ turno: tempo.turno, dia: (tempo.dias % 7) + 1, semana: Math.floor(tempo.dias / 7) + 1, dias: tempo.dias });
  const tempoMsg = (k, extra) => Object.assign({ t: "tempo", k: k || null, seq: tempo.seq, cont: contagem(), ult: tempo.ult, por: tempo.por, em: tempo.em }, extra || {});
  function tratarTempo(c, m) {
    if (c.papel !== "mestre") return erro(c, "Só o mestre passa o tempo da mesa.");
    const k = String(m.k || "");
    if (k === "turno") tempo.turno++;
    else if (k === "dia") { tempo.dias++; tempo.turno = 1; }
    else if (k === "semana") { tempo.dias = (Math.floor(tempo.dias / 7) + 1) * 7; tempo.turno = 1; }
    else if (k === "zerar") { tempo.dias = 0; tempo.turno = 1; }
    else if (k === "fim") { tempo.turno = 1; }
    else return;
    tempo.seq++; tempo.ult = k; tempo.por = c.nome || "Mestre"; tempo.em = Date.now();
    if (k !== "zerar") { tempo.hist = (tempo.hist || []).concat([{ seq: tempo.seq, k }]).slice(-60); }
    const semPA = k === "fim" && Array.isArray(m.semPA) ? m.semPA.filter(id => typeof id === "string" && jogadores[id]).slice(0, 40) : undefined;
    const ct = contagem();
    anota("tempo", k === "turno" ? "Passou o turno → Turno " + ct.turno + (m.ini ? " (rodada fechada)" : "") : k === "dia" ? "Passou o dia → Dia " + ct.dia + " · Semana " + ct.semana : k === "semana" ? "Passou a semana → Semana " + ct.semana : k === "zerar" ? "Relógio zerado" : "Fim de combate: PA e parry restaurados");
    gravar(); paraTodos(tempoMsg(k === "zerar" ? null : k, { semPA, nonce: typeof m.nonce === "string" ? m.nonce.slice(0, 16) : null, deIni: !!m.ini }));
  }
  function musicaMsg() {
    return { t: "musica", m: { lista: musica.lista, atual: musica.atual, tocando: musica.tocando, loop: musica.loop, pos: Math.round(posMusica()), agora: Date.now(), rev: musica.rev } };
  }
  function musicaMudou(rev) { if (rev !== false) musica.rev++; gravar(); paraTodos(musicaMsg()); }
  function tocarMusica(i) { if (i < 0 || i >= musica.lista.length) { musica.atual = -1; musica.tocando = false; musica.base = 0; return; } musica.atual = i; musica.tocando = true; musica.base = 0; musica.desde = Date.now(); }
  function tratarMusica(c, m) {
    const k = String(m.k || "");
    const idx = id => musica.lista.findIndex(x => x.id === id);
    if (k === "add") {
      const a = analisaLink(m.url);
      if (!a) return erro(c, "Link não reconhecido. Use YouTube, Spotify ou o endereço direto de um arquivo de áudio (.mp3, .ogg, .wav...).");
      if (musica.lista.length >= 100) return erro(c, "A lista de músicas está cheia (100).");
      let tit = textoCurto(m.titulo, "", 120);
      if (!tit && a.tipo === "audio") { try { tit = decodeURIComponent(new URL(a.url).pathname.split("/").pop() || "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_-]+/g, " ").slice(0, 120); } catch (e) {} }
      const item = Object.assign({ id: "m" + sorteio(7, "abcdefghjkmnpqrstuvwxyz23456789") }, a, { titulo: tit });
      musica.lista.push(item);
      if (m.tocar) { tocarMusica(musica.lista.length - 1); anota("musica", "♪ " + (item.titulo || "música sem título")); return musicaMudou(); }
      // só entrou na lista: o que está tocando não mudou, então a posição não muda de versão (ninguém salta na faixa)
      return musicaMudou(false);
    }
    if (k === "rem") {
      const i = idx(m.id); if (i < 0) return;
      musica.lista.splice(i, 1);
      if (i === musica.atual) { musica.atual = -1; musica.tocando = false; musica.base = 0; return musicaMudou(); }
      if (i < musica.atual) musica.atual--;
      return musicaMudou(false);
    }
    if (k === "limpar") { musica.lista = []; musica.atual = -1; musica.tocando = false; musica.base = 0; return musicaMudou(); }
    if (k === "tocar") { const i = idx(m.id); if (i < 0) return; tocarMusica(i); anota("musica", "♪ " + (musica.lista[i].titulo || "música sem título")); return musicaMudou(); }
    if (k === "pausa") { if (musica.tocando) { musica.base = posMusica(); musica.tocando = false; return musicaMudou(); } return; }
    if (k === "retomar") { if (musica.atual < 0) { if (musica.lista.length) tocarMusica(0); else return; } else if (!musica.tocando) { musica.tocando = true; musica.desde = Date.now(); } return musicaMudou(); }
    if (k === "seek") { if (musica.atual < 0) return; musica.base = Math.max(0, Math.min(1e8, Number(m.ms) || 0)); musica.desde = Date.now(); return musicaMudou(); }
    if (k === "loop") { musica.loop = ["nenhum", "faixa", "lista"].includes(m.v) ? m.v : "nenhum"; return musicaMudou(false); }
    if (k === "prox" || k === "ant") {
      if (!musica.lista.length) return;
      let i = musica.atual + (k === "prox" ? 1 : -1);
      if (i >= musica.lista.length) i = musica.loop === "lista" ? 0 : -1;
      if (i < 0 && k === "ant") i = musica.loop === "lista" ? musica.lista.length - 1 : 0;
      tocarMusica(i); return musicaMudou();
    }
    if (k === "fim") {            // o player do mestre chegou ao fim da faixa
      const i = idx(m.id); if (i < 0 || i !== musica.atual || !musica.tocando) return;
      if (musica.loop === "faixa") tocarMusica(i);
      else { let n = i + 1; if (n >= musica.lista.length) n = musica.loop === "lista" ? 0 : -1; if (n < 0) { musica.tocando = false; musica.base = 0; } else tocarMusica(n); }
      return musicaMudou();
    }
    if (k === "titulo") { const i = idx(m.id); if (i < 0) return; const t = textoCurto(m.titulo, "", 120); if (t && t !== musica.lista[i].titulo) { musica.lista[i].titulo = t; musicaMudou(false); } return; }
    if (k === "mover") { const i = idx(m.id), j = i + (m.d < 0 ? -1 : 1); if (i < 0 || j < 0 || j >= musica.lista.length) return; const at = musica.atual >= 0 ? musica.lista[musica.atual].id : null; const [x] = musica.lista.splice(i, 1); musica.lista.splice(j, 0, x); if (at) musica.atual = idx(at); return musicaMudou(false); }
  }
  // ---------- mesa tática compartilhada (o mestre liga; todos veem o que ele edita) ----------
  const refImg = v => typeof v === "string" && v.startsWith("#b:") && HASH.test(v.slice(3)) ? v : null;
  const lim = (v, a, b, pad) => Number.isFinite(+v) ? Math.max(a, Math.min(b, Math.round(+v))) : pad;
  function taticaLimpa(d) {
    if (!d || typeof d !== "object") return null;
    return {
      mapaImg: refImg(d.mapaImg), mapaZoom: lim(d.mapaZoom, 20, 400, 100), mapaGrade: lim(d.mapaGrade, 0, 100, 55),
      mapaRot: lim(d.mapaRot, -360, 360, 0), mapaX: lim(d.mapaX, -200, 300, 50), mapaY: lim(d.mapaY, -200, 300, 50),
      tokens: (Array.isArray(d.tokens) ? d.tokens : []).slice(0, 24).map((t, i) => ({
        id: lim(t && t.id, 0, 99999, i + 1), nome: String((t && t.nome) || "").slice(0, 18),
        x: lim(t && t.x, 0, 99, 0), y: lim(t && t.y, 0, 99, 0), cor: String((t && t.cor) || "#c0455a").slice(0, 30), aliado: !!(t && t.aliado),
        img: refImg(t && t.img), imgZoom: lim(t && t.imgZoom, 20, 400, 100), imgRot: lim(t && t.imgRot, -360, 360, 0),
        imgX: lim(t && t.imgX, -200, 300, 50), imgY: lim(t && t.imgY, -200, 300, 50),
        dono: t && typeof t.dono === "string" && t.dono ? t.dono.slice(0, 20) : null })),
      fogOn: !!d.fogOn,
      fog: [...new Set((Array.isArray(d.fog) ? d.fog : []).filter(n => typeof n === "number" && Number.isFinite(n)).map(n => Math.floor(n)).filter(n => n >= 0 && n < 96))].sort((a, b) => a - b),
      tReg: { mover: !!(d.tReg && d.tReg.mover), soNaVez: !!(d.tReg && d.tReg.soNaVez) }
    };
  }
  // quem não é mestre não recebe os tokens que estão sob névoa (a menos que sejam dele)
  const taticaMsg = (para) => {
    const t = mapa.tatica || {}; let d = t.on ? t.d || null : null;
    if (d && d.fogOn && !(para && para.papel === "mestre")) {
      const fog = new Set(d.fog || []);
      d = { ...d, tokens: (d.tokens || []).filter(k => !fog.has((k.y | 0) * 12 + (k.x | 0)) || (para && k.dono && k.dono === para.id)) };
    }
    return { t: "tatica", on: !!t.on, d, rev: t.rev | 0 };
  };
  function moverToken(c, m) {
    const at = mapa.tatica; const volta = () => enviar(c, taticaMsg(c));
    if (!at || !at.on || !at.d || c.papel !== "jogador") return;
    const d = at.d, reg = d.tReg || {};
    const k = (d.tokens || []).find(t => t.id === (m.id | 0));
    const x = m.x | 0, y = m.y | 0;
    if (!reg.mover || !k || !k.dono || k.dono !== c.id || x < 0 || x > 11 || y < 0 || y > 7) return volta();
    if (reg.soNaVez && ini.ativa) { const v = ini.itens[ini.turno]; if (!v || v.ref !== c.id) return volta(); }
    if ((d.tokens || []).some(t => t !== k && t.x === x && t.y === y)) return volta();
    k.x = x; k.y = y; at.rev = (at.rev | 0) + 1; gravar("mapa");
    for (const o of conexoes) if (o.papel) enviar(o, taticaMsg(o));
  }
  function tratarTatica(c, m) {
    if (m.k === "mover") return moverToken(c, m);
    if (c.papel !== "mestre") return;
    const at = mapa.tatica || { on: false, rev: 0, d: null };
    if (m.k === "ligar") { at.on = !!m.v; if (m.d) at.d = taticaLimpa(m.d) || at.d; if (at.on && !at.d) at.d = taticaLimpa({}); }
    else if (m.k === "dados") { if (!at.on) return; const d = taticaLimpa(m.d); if (!d) return; at.d = d; }
    else return;
    at.rev = (at.rev | 0) + 1; mapa.tatica = at; gravar("mapa");
    for (const o of conexoes) if (o !== c && o.papel) enviar(o, taticaMsg(o));
  }
  function enviarHistorico(c) { enviar(c, climaMsg()); if (c.papel === "mestre") { enviar(c, diarioMsg()); enviar(c, bestiarioMsg()); enviar(c, catalogoMsg()); enviar(c, recompensasMsg()); } enviar(c, lojaMsg()); if (c.papel === "mestre" && teste) enviar(c, testeParaMestre()); enviar(c, tempoMsg(null, { hist: tempo.hist || [] })); enviar(c, musicaMsg()); enviar(c, deusesMsg()); enviar(c, classesMsg()); enviar(c, { t: "historico", msgs: chat.msgs.filter(m => visivel(m, c)), pessoas: pessoas() }); enviar(c, { t: "ini", ini }); if (mapa.tatica && mapa.tatica.on) enviar(c, taticaMsg(c)); }

  // ---------- versões por ficha (desfazer do mestre) ----------
  const versoes = new Map();   // id -> [{ ts, json }]
  function guardaVersao(id, forca) {
    const d = fichas.get(id); if (!d) return;
    const l = versoes.get(id) || []; const ult = l[l.length - 1];
    if (!forca && ult && Date.now() - ult.ts < 20000) return;
    l.push({ ts: Date.now(), json: JSON.stringify(d) }); if (l.length > 12) l.shift(); versoes.set(id, l);
  }
  function enviaCompleta(id) {
    const j = jogadores[id], d = fichas.get(id) || null; if (!j) return;
    for (const o of conexoes) {
      if ((o.papel === "jogador" && o.id === id) || (o.papel === "mestre" && o.vendo === id)) enviar(o, { t: "dados", id, dados: d, rev: j.rev });
    }
    paraMestres({ t: "resumo", ficha: resumo(j) });
  }
  function voltarVersao(id, ts) {
    const l = versoes.get(id) || [], v = l.find(x => x.ts === ts), j = jogadores[id]; if (!v || !j) return false;
    guardaVersao(id, true);
    fichas.set(id, JSON.parse(v.json)); j.rev = (j.rev | 0) + 1; j.atualizado = Date.now(); gravar(id); enviaCompleta(id);
    return true;
  }

  // ---------- backups (uma cópia por dia, guarda 7) ----------
  const P_BACKUP = path.join(PASTA, "backups");
  const DIA = /^\d{4}-\d{2}-\d{2}$/;
  const hojeStr = () => { const d = new Date(), p = n => String(n).padStart(2, "0"); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); };
  function listaBackups() { try { return fs.readdirSync(P_BACKUP).filter(n => DIA.test(n) || /^antes-/.test(n)).sort().reverse(); } catch (e) { return []; } }
  function copiaPara(destino) {
    fs.rmSync(destino, { recursive: true, force: true }); fs.mkdirSync(destino, { recursive: true });
    for (const f of ["mesa.json", "chat.json", "config.json", "mapa.json", "diario.json"]) { try { fs.copyFileSync(path.join(PASTA, f), path.join(destino, f)); } catch (e) {} }
    try { fs.cpSync(P_FICHAS, path.join(destino, "fichas"), { recursive: true }); } catch (e) {}
  }
  function fazerBackup() {
    try {
      gravarAgora(); fs.mkdirSync(P_BACKUP, { recursive: true });
      copiaPara(path.join(P_BACKUP, hojeStr()));
      listaBackups().filter(n => DIA.test(n)).slice(7).forEach(n => fs.rmSync(path.join(P_BACKUP, n), { recursive: true, force: true }));
      listaBackups().filter(n => /^antes-/.test(n)).slice(3).forEach(n => fs.rmSync(path.join(P_BACKUP, n), { recursive: true, force: true }));
      return true;
    } catch (e) { console.error("Falha no backup:", e.message); return false; }
  }
  function restaurar(nome) {
    if (!listaBackups().includes(nome)) return false;
    const orig = path.join(P_BACKUP, nome);
    try {
      const p = n => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + String(d.getMinutes()).padStart(2, "0"); };
      gravarAgora(); copiaPara(path.join(P_BACKUP, "antes-" + hojeStr() + "-" + p()));
      const mj = JSON.parse(fs.readFileSync(path.join(orig, "mesa.json"), "utf8"));
      for (const [id, jb] of Object.entries(mj.jogadores || {})) {
        if (!idValido(id)) continue;
        let fb = null; try { fb = JSON.parse(fs.readFileSync(path.join(orig, "fichas", id + ".json"), "utf8")); } catch (e) {}
        const atual = jogadores[id];
        jogadores[id] = Object.assign({}, jb, atual ? { token: atual.token, nome: atual.nome, travada: atual.travada } : {}, { rev: ((atual && atual.rev) | 0) + 1, pendente: !atual || !online(id) });
        if (fb) { fichas.set(id, fb); sujos.add(id); }
      }
      try { if (mj.tempo && typeof mj.tempo === "object") { tempo = tempoLimpo(mj.tempo); paraTodos(tempoMsg(null)); } } catch (e) {}
      try { if (Array.isArray(mj.bestiario)) { bestiario = mj.bestiario.map(bestaLimpa).filter(Boolean).slice(0, 150); paraMestres(bestiarioMsg()); } } catch (e) {}
      try { if (Array.isArray(mj.classes)) { classes = mj.classes.map(classeLimpa).filter(Boolean).slice(0, 20); paraTodos(classesMsg()); } } catch (e) {}
      try { if (mj.clima && typeof mj.clima === "object") { clima = climaLimpo(mj.clima); paraTodos(climaMsg()); } } catch (e) {}
      try { if (Array.isArray(mj.catalogo)) { catalogo = mj.catalogo.map(itemLimpo).filter(Boolean).slice(0, 200); paraMestres(catalogoMsg()); } } catch (e) {}
      try { if (mj.loja && typeof mj.loja === "object") { loja = lojaLimpa(mj.loja); paraTodos(lojaMsg()); } } catch (e) {}
      try { if (Array.isArray(mj.recompensas)) { recompensas = mj.recompensas.map(regLimpo).filter(Boolean).slice(-300); paraMestres(recompensasMsg()); } } catch (e) {}
      try { if (Array.isArray(mj.deuses)) { deuses = mj.deuses.map(deusLimpo).filter(Boolean).slice(0, 40); paraTodos(deusesMsg()); } } catch (e) {}
      try { chat = JSON.parse(fs.readFileSync(path.join(orig, "chat.json"), "utf8")); chatSujo = true; } catch (e) {}
      try { diario = diarioLimpo(JSON.parse(fs.readFileSync(path.join(orig, "diario.json"), "utf8"))); diarioSujo = true; paraMestres(diarioMsg()); } catch (e) {}
      try { mapa = normMapa(JSON.parse(fs.readFileSync(path.join(orig, "mapa.json"), "utf8"))); mapaSujo = true; paraTodos({ t: "mapa", k: "estado", mapa: mapaPara({ papel: "jogador" }), quero: queroObj() }); for (const o of conexoes) if (o.papel === "mestre") enviar(o, { t: "mapa", k: "estado", mapa: mapaPara(o), quero: queroObj() }); } catch (e) {}
      metaSuja = true; gravarAgora();
      for (const id of Object.keys(jogadores)) enviaCompleta(id);
      paraMestres({ t: "lista", fichas: lista() });
      return true;
    } catch (e) { console.error("Falha ao restaurar:", e.message); return false; }
  }
  let timerBackup = null;

  // ---------- iniciativa ----------
  function optNum(v) { return v == null || v === "" || !Number.isFinite(+v) ? null : Math.max(0, Math.min(99999, Math.round(+v))); }
  function limpaIni(x) {
    if (!x || typeof x !== "object") return null;
    const itens = (Array.isArray(x.itens) ? x.itens : []).slice(0, 40).map(i => ({
      id: String((i && i.id) || "").slice(0, 24) || ("n" + sorteio(5, "abcdefghjkmnpqrstuvwxyz23456789")),
      nome: String((i && i.nome) || "?").slice(0, 40), valor: num(i && i.valor),
      tipo: i && i.tipo === "jogador" ? "jogador" : "npc", ref: i && typeof i.ref === "string" ? i.ref.slice(0, 20) : null,
      pv: optNum(i && i.pv), pvMax: optNum(i && i.pvMax), pa: optNum(i && i.pa), paMax: optNum(i && i.paMax),
      eq: i && i.eq === "aliado" ? "aliado" : "inimigo", bi: Math.max(-99, Math.min(99, (i && i.bi) | 0)), nota: String((i && i.nota) || "").slice(0, 120),
      mod: i && typeof i.mod === "string" && /^b[a-z0-9]{3,12}$/.test(i.mod) ? i.mod : null, vis: !!(i && i.vis),
      cds: (i && i.cds && typeof i.cds === "object") ? Object.keys(i.cds).slice(0, 8).reduce((o, k) => { if (/^\d$/.test(k)) o[k] = Math.max(0, Math.min(99, i.cds[k] | 0)); return o; }, {}) : {},
      conds: (i && Array.isArray(i.conds) ? i.conds : []).slice(0, 8).map(c => {
        const o = { n: String((c && c.n) || "?").slice(0, 24), r: Math.max(0, Math.min(99, (c && c.r) | 0)), d: Math.max(0, Math.min(9999, (c && c.d) | 0)) };
        if (c && ["fogo", "frio", "eletrico", "acido", "veneno", "sangue"].includes(c.k)) { o.k = c.k; o.lv = Math.max(1, Math.min(3, c.lv | 0 || 1)); o.dado = /^\d{1,2}d\d{1,4}$/.test(String(c.dado || "")) ? String(c.dado) : ""; o.pm = Math.max(0, Math.min(99999, c.pm | 0)); o.ap = Math.max(0, Math.min(99, c.ap | 0)); }
        if (c && typeof c.ef === "string" && c.ef) o.ef = c.ef.slice(0, 48);
        if (c && Array.isArray(c.sub)) { const s = c.sub.filter(x => SUBS.includes(x)).slice(0, 6); if (s.length) o.sub = s; }
        if (c && c.esc != null) o.esc = Math.max(0, Math.min(7, c.esc | 0));
        return o; }) }));
    const turno = Math.max(0, Math.min(Math.max(0, itens.length - 1), x.turno | 0));
    return { ativa: !!x.ativa, rodada: Math.max(1, Math.min(999, x.rodada | 0 || 1)), turno, itens, auto: x.auto !== false };
  }
  function defineIni(x) { const n = limpaIni(x); if (!n) return; const antes = ini; ini = n; gravar(); paraTodos({ t: "ini", ini }); diarioIni(antes, n); }

  // aplica um conjunto de campos à ficha de `id`; devolve a nova versão
  function aplicarPatch(id, ops, porMestre, origem) {
    const j = jogadores[id]; if (!j || !Array.isArray(ops) || ops.length > MAX_OPS) return null;
    // ficha travada: o jogador só consegue mandar as recargas de habilidade (o relógio do mestre continua valendo)
    if (!porMestre && j.travada && !ops.every(op => op && !op.d && Array.isArray(op.p) && op.p.length === 3 && op.p[0] === "habs" && typeof op.p[1] === "number" && (op.p[2] === "cd" || op.p[2] === "cdd") && typeof op.v === "number")) return null;
    guardaVersao(id);
    let d = fichas.get(id);
    if (!d) d = { _sistema: "fabulas-terra-mar" };
    const bons = ops.filter(op => aplicarOp(d, op));
    if (!bons.length) return null;
    fichas.set(id, d); j.rev = (j.rev | 0) + 1; j.atualizado = Date.now();
    if (porMestre && !online(id)) j.pendente = true;
    gravar(id);
    const msg = { t: "patch", id, ops: bons, rev: j.rev };
    for (const o of conexoes) {
      if (o === origem) continue;
      if (o.papel === "jogador" && o.id === id) enviar(o, Object.assign({ de: "mestre" }, msg));
      else if (o.papel === "mestre" && o.vendo === id) enviar(o, Object.assign({ de: "jogador" }, msg));
    }
    paraMestres({ t: "resumo", ficha: resumo(j) }, origem);
    return j.rev;
  }

  function aoReceber(c, m) {
    if (!m || typeof m.t !== "string") return;
    if (m.t === "entrar") return c.papel ? null : entrar(c, m);
    if (!c.papel) return erro(c, "Entre na mesa primeiro.");
    if (m.t === "ping") return enviar(c, { t: "pong", n: m.n });
    if (m.t === "chat" || m.t === "rolagem") return tratarChat(c, m);
    if (m.t === "efeito") return tratarEfeito(c, m);
    if (m.t === "mapa") return tratarMapa(c, m);
    if (m.t === "tatica") return tratarTatica(c, m);
    if (m.t === "dig") { const o = { t: "dig", de: idDe(c), nome: nomeDe(c) }; for (const x of conexoes) if (x !== c && x.papel) enviar(x, o); return; }

    if (m.t === "pedir") {
      for (const h of (Array.isArray(m.hashes) ? m.hashes.slice(0, 300) : [])) {
        const q = typeof h === "string" && HASH.test(h) ? quadroImagem(h) : null;
        if (q) { try { c.ws.send(q, { binary: true }); } catch (e) {} } else enviar(c, { t: "faltou", hash: h });
      }
      return;
    }

    if (c.papel === "jogador") {
      if (m.t === "patch") {
        const rev = aplicarPatch(c.id, m.ops, false, c);
        if (rev == null && (jogadores[c.id] || {}).travada) enviar(c, { t: "trava", v: true });
        enviar(c, { t: "ack", seq: m.seq, rev: rev == null ? (jogadores[c.id] || {}).rev : rev });
      } else if (m.t === "iniv") {
        const j = jogadores[c.id]; if (!j) return;
        const novo = JSON.parse(JSON.stringify(ini)); const nomeP = personagemDe(c) || j.nome;
        const atual = novo.itens[novo.turno] && novo.itens[novo.turno].id;
        let it = novo.itens.find(i => i.ref === c.id);
        if (!it) { if (novo.itens.length >= 40) return; it = { id: "p" + c.id, nome: nomeP, valor: 0, tipo: "jogador", ref: c.id }; novo.itens.push(it); }
        it.valor = num(m.v); it.nome = nomeP;
        novo.itens.sort((a, b) => b.valor - a.valor);
        const k = novo.itens.findIndex(i => i.id === atual); if (k >= 0) novo.turno = k;
        defineIni(novo);
      } else if (m.t === "comprar") {
        const agora = Date.now(); c.cmp = (c.cmp || []).filter(x => agora - x < 10000); if (c.cmp.length >= 8) return erro(c, "Devagar: muitas compras seguidas."); c.cmp.push(agora);
        comprar(c, m);                            // compra na loja aberta pelo mestre
      } else if (m.t === "distribuiu") {
        const agora = Date.now(); c.dist = (c.dist || []).filter(x => agora - x < 60000); if (c.dist.length >= 10) return; c.dist.push(agora);
        const txt = textoCurto(m.txt, "", 200); if (txt) registra("distribuiu", txt, [c.id], "");
      } else if (m.t === "testeRes") {
        respostaTeste(c, m);                      // resultado do teste pedido pelo mestre
      } else if (m.t === "snap") {
        guardaVersao(c.id, true);                 // antes de começar outra ficha: a atual fica salva no histórico de versões
      } else if (m.t === "completa") {
        if (!dadosValidos(m.dados)) return;
        const j = jogadores[c.id]; if (!j) return;
        if (j.travada) return enviar(c, { t: "trava", v: true });
        guardaVersao(c.id); fichas.set(c.id, m.dados); j.rev = (j.rev | 0) + 1; j.atualizado = Date.now(); gravar(c.id);
        enviar(c, { t: "ack", seq: m.seq, rev: j.rev });
        paraMestres({ t: "resumo", ficha: resumo(j) });
        for (const o of conexoes) if (o.papel === "mestre" && o.vendo === c.id) enviar(o, { t: "dados", id: c.id, dados: m.dados, rev: j.rev });
      }
      return;
    }

    // mestre
    if (m.t === "abrir") {
      const j = jogadores[m.id]; if (!j) return erro(c, "Ficha não encontrada.");
      c.vendo = j.id;
      return enviar(c, { t: "dados", id: j.id, dados: fichas.get(j.id) || null, rev: j.rev });
    }
    if (m.t === "fechar") { c.vendo = null; return; }
    if (m.t === "patch") {
      if (!jogadores[m.id]) return;
      const rev = aplicarPatch(m.id, m.ops, true, c);
      return enviar(c, { t: "ack", seq: m.seq, rev: rev == null ? jogadores[m.id].rev : rev });
    }
    if (m.t === "remover") {
      if (!jogadores[m.id]) return;
      for (const o of conexoes) if (o.papel === "jogador" && o.id === m.id) { enviar(o, { t: "removido" }); try { o.ws.close(); } catch (e) {} }
      removidos.push(jogadores[m.id].token); if (removidos.length > 300) removidos.shift();
      delete jogadores[m.id]; fichas.delete(m.id); versoes.delete(m.id); gravar(m.id);
      for (const o of conexoes) if (o.papel === "mestre" && o.vendo === m.id) { o.vendo = null; enviar(o, { t: "fichaRemovida", id: m.id }); }
      if (ini.itens.some(i => i.ref === m.id)) defineIni(Object.assign({}, ini, { itens: ini.itens.filter(i => i.ref !== m.id), turno: 0 }));
      paraMestres({ t: "lista", fichas: lista() });
      paraTodos({ t: "pessoas", pessoas: pessoas() });
      return;
    }
    if (m.t === "lista") return enviar(c, { t: "lista", fichas: lista() });
    if (m.t === "versoes") return enviar(c, { t: "versoes", id: m.id, lista: (versoes.get(m.id) || []).map(v => { let d = {}; try { d = JSON.parse(v.json); } catch (e) {} return { ts: v.ts, pv: d.pv, pvMax: d.pvMax, pa: d.pa, nome: d.nome }; }).reverse() });
    if (m.t === "voltarVersao") { const ok = voltarVersao(m.id, m.ts); return enviar(c, { t: "feito", op: "voltarVersao", ok }); }
    if (m.t === "travar") {
      const ids = m.id === "todos" ? Object.keys(jogadores) : (jogadores[m.id] ? [m.id] : []);
      ids.forEach(id => { jogadores[id].travada = !!m.v; for (const o of conexoes) if (o.papel === "jogador" && o.id === id) enviar(o, { t: "trava", v: !!m.v }); });
      gravar(); paraMestres({ t: "lista", fichas: lista() }); return;
    }
    if (m.t === "ini") return defineIni(m.ini);
    if (m.t === "musica") return tratarMusica(c, m);
    if (m.t === "deuses") return tratarDeuses(c, m);
    if (m.t === "classes") return tratarClasses(c, m);
    if (m.t === "tempo") return tratarTempo(c, m);
    if (m.t === "acao") return tratarAcao(c, m);
    if (m.t === "bestiario") return tratarBestiario(c, m);
    if (m.t === "recompensa") return tratarRecompensa(c, m);
    if (m.t === "diario") return tratarDiario(c, m);
    if (m.t === "clima") return tratarClima(c, m);
    if (m.t === "catalogo") return tratarCatalogo(c, m);
    if (m.t === "loja") return tratarLoja(c, m);
    if (m.t === "mostrar") {
      const hash = typeof m.hash === "string" && HASH.test(m.hash) && indiceImg.has(m.hash) ? m.hash : null;
      const texto = String(m.texto || "").slice(0, 2000), titulo = String(m.titulo || "").slice(0, 80);
      if (!hash && !texto) return;
      for (const o of conexoes) if (o.papel === "jogador") enviar(o, { t: "mostrar", titulo, texto, hash });
      return sistema("O mestre mostrou" + (titulo ? ": " + titulo : (hash ? " uma imagem." : " um texto.")));
    }
    if (m.t === "backups") return enviar(c, { t: "backups", lista: listaBackups(), pasta: PASTA });
    if (m.t === "backupAgora") { const ok = fazerBackup(); return enviar(c, { t: "backups", lista: listaBackups(), pasta: PASTA, ok }); }
    if (m.t === "restaurar") { const ok = restaurar(String(m.nome || "")); enviar(c, { t: "feito", op: "restaurar", ok }); return enviar(c, { t: "backups", lista: listaBackups(), pasta: PASTA }); }
  }


  // ---------- mapa: regras ----------
  const MAX_ITENS = 1500, MAX_PTS = 500, MAX_MAPAS = 40;
  const CATS = new Set(["cidade", "vila", "porto", "templo", "perigo", "missao", "tesouro", "grupo", "nota"]);
  const TIPOS = new Set(["pin", "trilha", "livre", "area", "texto"]);
  const MID = /^[a-z0-9-]{2,24}$/;
  const frac = v => Math.max(0, Math.min(1, Number.isFinite(+v) ? +v : 0));
  const corMapa = v => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) ? v : "#d8b46a";
  const mapaId = v => (typeof v === "string" && MID.test(v)) ? v : "terra-mar";
  function limpaItem(i, id) {
    if (!i || typeof i !== "object" || !TIPOS.has(i.tipo)) return null;
    const o = { id, mapa: mapaId(i.mapa), tipo: i.tipo, nome: String(i.nome || "").slice(0, 60), nota: String(i.nota || "").slice(0, 600), cor: corMapa(i.cor), vis: i.vis === "mestre" ? "mestre" : "grupo" };
    if (i.tipo === "pin" || i.tipo === "texto") { o.x = frac(i.x); o.y = frac(i.y); o.cat = CATS.has(i.cat) ? i.cat : "nota"; }
    else { o.pts = (Array.isArray(i.pts) ? i.pts : []).slice(0, MAX_PTS).map(q => [frac(q && q[0]), frac(q && q[1])]); if (o.pts.length < 2) return null; }
    return o;
  }
  const mapaVisivel = (it, c) => it.vis !== "mestre" || c.papel === "mestre";
  function mapaPara(c) {
    const itens = {}; for (const [id, it] of Object.entries(mapa.itens)) if (mapaVisivel(it, c)) itens[id] = it;
    return { rev: mapa.rev, mapas: mapa.mapas, itens, grupos: mapa.grupos, diarios: mapa.diarios, cfg: mapa.cfg };
  }
  const queroObj = () => { const o = {}; for (const [k, v] of quero) o[k] = v; return o; };
  const paraMapa = (c0, obj, filtro) => { for (const c of conexoes) if (c.papel && c !== c0 && (!filtro || filtro(c))) enviar(c, obj); };
  function tratarMapa(c, m) {
    const eu = idDe(c), mestre = c.papel === "mestre";
    if (m.k === "pedir") return enviar(c, { t: "mapa", k: "estado", mapa: mapaPara(c), quero: queroObj() });
    if (m.k === "cur" || m.k === "ping") return paraMapa(c, { t: "mapa", k: m.k, de: eu, mapa: mapaId(m.mapa), x: frac(m.x), y: frac(m.y) });
    if (m.k === "foco") { if (mestre) paraMapa(c, { t: "mapa", k: "foco", mapa: mapaId(m.mapa) }); return; }
    if (m.k === "quero") {
      const mp = mapaId(m.mapa);
      if (m.x == null) quero.delete(eu); else quero.set(eu, { x: frac(m.x), y: frac(m.y), mapa: mp });
      return paraMapa(null, { t: "mapa", k: "quero", de: eu, mapa: mp, x: m.x == null ? null : frac(m.x), y: m.x == null ? null : frac(m.y) });
    }
    if (m.k !== "op" || !m.op || typeof m.op !== "object") return;
    const op = m.op, difunde = (o, filtro) => { mapa.rev++; gravar("mapa"); paraMapa(null, { t: "mapa", k: "op", op: o, rev: mapa.rev }, filtro); };
    const idOk = typeof op.id === "string" && /^[a-z0-9-]{2,24}$/i.test(op.id);
    if (op.a === "add") {
      if (!idOk || mapa.itens[op.id] || Object.keys(mapa.itens).length >= MAX_ITENS) return;
      const it = limpaItem(op.item, op.id); if (!it) return;
      if (!mestre) it.vis = "grupo";
      it.de = { id: eu, nome: nomeDe(c) }; it.ts = Date.now();
      mapa.itens[op.id] = it;
      return difunde({ a: "add", item: it }, o => mapaVisivel(it, o));
    }
    const it = idOk ? mapa.itens[op.id] : null;
    if (op.a === "mod") {
      if (!it || (!mestre && it.de.id !== eu)) return;
      const n = limpaItem(Object.assign({}, it, op.campos || {}, { tipo: it.tipo, mapa: it.mapa, pts: (op.campos && op.campos.pts) || it.pts }), it.id); if (!n) return;
      if (!mestre) n.vis = "grupo";
      n.de = it.de; n.ts = Date.now();
      const eraSecreto = it.vis === "mestre"; mapa.itens[it.id] = n;
      // revelar um pin secreto: quem ainda não o via recebe como novo
      if (eraSecreto && n.vis !== "mestre") { mapa.rev++; gravar("mapa"); paraMapa(null, { t: "mapa", k: "op", op: { a: "add", item: n }, rev: mapa.rev }, o => o.papel !== "mestre"); paraMapa(null, { t: "mapa", k: "op", op: { a: "mod", id: n.id, item: n }, rev: mapa.rev }, o => o.papel === "mestre"); return; }
      if (!eraSecreto && n.vis === "mestre") { mapa.rev++; gravar("mapa"); paraMapa(null, { t: "mapa", k: "op", op: { a: "del", id: n.id }, rev: mapa.rev }, o => o.papel !== "mestre"); paraMapa(null, { t: "mapa", k: "op", op: { a: "mod", id: n.id, item: n }, rev: mapa.rev }, o => o.papel === "mestre"); return; }
      return difunde({ a: "mod", id: n.id, item: n }, o => mapaVisivel(n, o));
    }
    if (op.a === "del") {
      if (!it || (!mestre && it.de.id !== eu)) return;
      delete mapa.itens[it.id];
      return difunde({ a: "del", id: it.id }, o => mapaVisivel(it, o));
    }
    if (!mestre) return;
    // ---- só o mestre daqui para baixo ----
    const kmL = v => (Number.isFinite(+v) && +v > 0 && +v < 1e6) ? +v : null;
    if (op.a === "mapaAdd") {
      if (!idOk || !MID.test(op.id) || op.id === "terra-mar" || mapa.mapas[op.id] || Object.keys(mapa.mapas).length >= MAX_MAPAS) return;
      const hash = (typeof op.hash === "string" && HASH.test(op.hash) && indiceImg.has(op.hash)) ? op.hash : null; if (!hash) return;
      { const k0 = kmL(op.kmLargura) || 1000; mapa.mapas[op.id] = { id: op.id, nome: String(op.nome || "Novo mapa").slice(0, 40), img: hash, kmLargura: k0, km0: k0 }; }
      return difunde({ a: "mapaAdd", mapa: mapa.mapas[op.id] });
    }
    if (op.a === "mapaMod") {
      if (!idOk) return;
      let d = mapa.mapas[op.id];
      if (!d) { if (op.id !== "terra-mar") return; d = mapa.mapas["terra-mar"] = { id: "terra-mar", nome: "Terra-Mar", img: null, kmLargura: null }; }   // o mapa padrão só guarda ajustes
      if (typeof op.nome === "string" && op.id !== "terra-mar") d.nome = op.nome.slice(0, 40) || d.nome;
      if (op.kmLargura === 0) d.kmLargura = op.id === "terra-mar" ? null : (d.km0 || 1000);
      else if (op.kmLargura != null) d.kmLargura = kmL(op.kmLargura) || d.kmLargura;
      return difunde({ a: "mapaMod", mapa: d });
    }
    if (op.a === "mapaDel") {
      if (!idOk || op.id === "terra-mar" || !mapa.mapas[op.id]) return;
      delete mapa.mapas[op.id]; delete mapa.grupos[op.id]; delete mapa.diarios[op.id];
      for (const [k, v] of Object.entries(mapa.itens)) if (v.mapa === op.id) delete mapa.itens[k];
      for (const [k, v] of quero) if (v.mapa === op.id) quero.delete(k);
      return difunde({ a: "mapaDel", id: op.id });
    }
    if (op.a === "cfg") {
      const c2 = op.cfg || {}, n = v => Number.isFinite(+v) ? +v : null, g = { kmSeta: n(c2.kmSeta), hDia: n(c2.hDia), fPe: n(c2.fPe), fCarroca: n(c2.fCarroca), fVoo: n(c2.fVoo) };
      mapa.cfg = {}; for (const k in g) if (g[k] != null && g[k] > 0 && g[k] < 100000) mapa.cfg[k] = g[k];
      return difunde({ a: "cfg", cfg: mapa.cfg });
    }
    if (op.a === "grupo") {
      const mp = mapaId(op.mapa);
      if (op.x == null) { delete mapa.grupos[mp]; return difunde({ a: "grupo", mapa: mp, grupo: null }); }
      const ant = mapa.grupos[mp], g = { x: frac(op.x), y: frac(op.y), ts: Date.now() };
      mapa.grupos[mp] = g;
      const dia = mapa.diarios[mp] = mapa.diarios[mp] || [];
      if (ant && op.registrar) {
        const modo = ["pe", "carroca", "voo"].includes(op.modo) ? op.modo : "pe";
        dia.push({ de: [ant.x, ant.y], para: [g.x, g.y], km: Math.max(0, Math.min(99999, +op.km || 0)), h: Math.max(0, Math.min(99999, +op.h || 0)), modo, ts: g.ts });
        if (dia.length > 200) dia.shift();
      }
      return difunde({ a: "grupo", mapa: mp, grupo: g, diario: dia });
    }
    if (op.a === "limparDiario") { const mp = mapaId(op.mapa); mapa.diarios[mp] = []; return difunde({ a: "grupo", mapa: mp, grupo: mapa.grupos[mp] || null, diario: [] }); }
  }

  // ---------- http + websocket ----------
  let servidor = null, wss = null, batida = null, porta = 0, iniciando = null;
  function iniciar(portaDesejada) {
    if (servidor) return Promise.resolve(estado());
    if (iniciando) return iniciando;
    iniciando = abrir(portaDesejada).finally(() => { iniciando = null; });
    return iniciando;
  }
  function abrir(portaDesejada) {
    return new Promise((resolve, reject) => {
      const srv = http.createServer((req, res) => {
        const ms = /^\/sons\/([a-f0-9]{40}\.(mp3|ogg|wav|m4a|webm|aac|flac))$/.exec(req.url || "");
        if (ms) {
          const f = path.join(P_SONS, ms[1]);
          return fs.stat(f, (e, st) => {
            if (e) { res.writeHead(404); return res.end(); }
            const tipos = { mp3: "audio/mpeg", ogg: "audio/ogg", wav: "audio/wav", m4a: "audio/mp4", webm: "audio/webm", aac: "audio/aac", flac: "audio/flac" };
            res.writeHead(200, { "content-type": tipos[ms[2]], "content-length": st.size, "access-control-allow-origin": "*", "cache-control": "max-age=86400" });
            fs.createReadStream(f).pipe(res);
          });
        }
        // jogadores pelo celular: o servidor da mesa entrega a própria ficha (mesmos arquivos do app)
        if (req.method === "GET" && entregarApp(req, res)) return;
        if (req.url === "/saude") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ ok: true, sistema: "fabulas-terra-mar", v: PROTO })); }
        res.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
        res.end("Mesa de Fabulas: Terra-Mar. Conecte pelo app (botão Online).\n");
      });
      srv.once("error", e => {
        if (servidor === srv) servidor = null;
        reject(new Error(e.code === "EADDRINUSE" ? "A porta " + portaDesejada + " já está em uso. Feche o outro programa ou escolha outra porta."
          : (e.code === "EACCES" ? "Sem permissão para abrir a porta " + portaDesejada + "." : e.message)));
      });
      srv.listen(portaDesejada, "0.0.0.0", () => {
        servidor = srv; porta = srv.address().port;
        wss = new WebSocketServer({ server: srv, maxPayload: MAX_MSG, perMessageDeflate: false });
        wss.on("connection", (ws, req) => {
          try { req.socket.setNoDelay(true); } catch (e) {}
          const ip = String((req.socket && req.socket.remoteAddress) || "?").replace(/^::ffff:/, "");
          const c = { ws, ip, papel: null, id: null, vendo: null, vivo: true, balde: 200, ultBalde: Date.now(), excessos: 0, imgs: [] };
          if (bloqueado(ip) || [...conexoes].filter(x => x.ip === ip && !x.papel).length >= MAX_ANONIMAS_POR_IP) { try { ws.close(); } catch (e) {} return; }
          conexoes.add(c);
          ws.on("pong", () => { c.vivo = true; });
          ws.on("message", (raw, ehBin) => {
            try {
              // balde de fichas: 80 mensagens/s em média, rajada de 200; abuso contínuo derruba a conexão
              const agora = Date.now(); c.balde = Math.min(200, c.balde + (agora - c.ultBalde) * 0.08); c.ultBalde = agora;
              if (c.balde < 1) { if (++c.excessos > 400) { try { ws.close(); } catch (e) {} } return; }
              c.balde -= 1;
              if (ehBin) {
                if (!c.papel) return;
                c.imgs = c.imgs.filter(x => agora - x < 60000);
                if (c.imgs.length >= MAX_IMG_POR_MIN) return;
                c.imgs.push(agora);
                guardarImagem(Buffer.isBuffer(raw) ? raw : Buffer.concat(raw)); return;
              }
              aoReceber(c, JSON.parse(String(raw), semChavesPerigosas));
            } catch (e) { console.error("Erro ao tratar mensagem:", e.message); }
          });
          ws.on("close", () => {
            conexoes.delete(c);
            if (c.papel === "jogador" && jogadores[c.id]) {
              paraMestres({ t: "resumo", ficha: resumo(jogadores[c.id]) });
              if (!online(c.id)) avisaSaida(c.id);
            }
            if (c.papel) { if (quero.delete(idDe(c))) paraMapa(null, { t: "mapa", k: "quero", de: idDe(c), x: null, y: null }); paraTodos({ t: "pessoas", pessoas: pessoas() }); }
          });
          ws.on("error", () => {});
          setTimeout(() => { if (!c.papel) { try { ws.close(); } catch (e) {} } }, 15000);
        });
        batida = setInterval(() => {
          for (const c of conexoes) { if (!c.vivo) { try { c.ws.terminate(); } catch (e) {} continue; } c.vivo = false; try { c.ws.ping(); } catch (e) {} }
        }, 30000);
        if (batida.unref) batida.unref();
        limparImagensSemUso(); fazerBackup(); timerBackup = setInterval(fazerBackup, 20 * 60 * 1000); if (timerBackup.unref) timerBackup.unref();
        resolve(estado());
      });
    });
  }
  // imagens que nenhuma ficha, mapa ou aviso usa mais e que têm mais de 14 dias são apagadas (libera disco sem arriscar nada em uso)
  function limparImagensSemUso() {
    try {
      const refs = new Set(); const colher = txt => { for (const m of String(txt).matchAll(/#b:([a-z0-9]{8,64})/g)) refs.add(m[1]); };
      for (const f of fichas.values()) colher(JSON.stringify(f));
      colher(JSON.stringify(mapa)); colher(JSON.stringify(ini));
      for (const f of fs.readdirSync(P_FICHAS)) { try { colher(fs.readFileSync(path.join(P_FICHAS, f), "utf8")); } catch (e) {} }
      let apagadas = 0, liberado = 0; const limite = Date.now() - 14 * 24 * 3600 * 1000;
      for (const [h, ext] of [...indiceImg]) {
        if (refs.has(h)) continue;
        const arq = path.join(P_IMG, h + "." + ext);
        try { const st = fs.statSync(arq); if (st.mtimeMs < limite) { fs.unlinkSync(arq); indiceImg.delete(h); discoImg -= st.size; apagadas++; liberado += st.size; } } catch (e) {}
      }
      if (apagadas) console.log("Limpeza: " + apagadas + " imagem(ns) sem uso apagada(s), " + Math.round(liberado / 1024) + " KB liberados.");
    } catch (e) { console.error("Falha na limpeza de imagens:", e.message); }
  }
  function parar() {
    return new Promise(resolve => {
      clearInterval(batida); batida = null; clearInterval(timerBackup); timerBackup = null; gravarAgora();
      if (servidor) fazerBackup();
      for (const c of conexoes) { try { c.ws.terminate(); } catch (e) {} }
      conexoes.clear();
      const s = servidor; servidor = null; wss = null; porta = 0;
      if (!s) return resolve();
      s.close(() => resolve());
    });
  }
  function estado() {
    return { ativo: !!servidor, porta, codigo: config.codigo, senha: config.senhaMestre, pasta: PASTA, proto: PROTO, enderecos: enderecos(),
      jogadores: Object.keys(jogadores).length, conectados: [...conexoes].filter(c => c.papel).length };
  }
  return { iniciar, parar, estado, config };
}

module.exports = { criarMesa, enderecos, aplicarOp, PROTO };

// Uso sem o app (opcional): node mesa.js  ->  porta 8787, dados em ./dados
if (require.main === module) {
  const m = criarMesa({ pasta: process.env.DATA_DIR || path.join(__dirname, "dados"), codigo: process.env.CODIGO_MESA, senha: process.env.SENHA_MESTRE });
  m.iniciar(Number(process.env.PORT || 8787)).then(e => {
    console.log("\n  Mesa de Fabulas: Terra-Mar (protocolo v" + e.proto + ")");
    console.log("  Porta ............ " + e.porta + "\n  Código da mesa ... " + e.codigo + "\n  Senha de mestre .. " + e.senha);
    e.enderecos.forEach(a => console.log("  Endereço ......... " + a.ip + ":" + e.porta + (a.radmin ? "   <- Radmin VPN" : "") + "  (" + a.nome + ")"));
    console.log("  Dados em ......... " + e.pasta + "\n");
  }).catch(e => { console.error(e.message); process.exit(1); });
  const sair = () => m.parar().then(() => process.exit(0));
  process.on("SIGINT", sair); process.on("SIGTERM", sair);
}
