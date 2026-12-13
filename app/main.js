const { app, BrowserWindow, Menu, dialog, ipcMain, shell, screen, session, webFrameMain } = require("electron");
const path = require("path");
const fs = require("fs");
const adblock = require("./adblock");
const herois = require("./herois");

// No pacote "portable" o exe roda numa pasta temporária (apagada ao sair): as fichas ficam ao lado do arquivo original.
const raizApp = app.isPackaged ? (process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(app.getPath("exe"))) : __dirname;
// Instalado pelo instalador (atualização automática): a pasta do programa é trocada a cada versão,
// então as fichas moram em Documentos\Fabulas Terra-Mar\Fichas. Na pasta solta (win-unpacked) continuam ao lado do app.
const instalado = app.isPackaged && !process.env.PORTABLE_EXECUTABLE_DIR && (fs.existsSync(path.join(raizApp, "Uninstall Ficha Terra-Mar.exe")) || /[\\/](Programs|Program Files[^\\/]*)[\\/]/i.test(raizApp));
const pastaFichas = instalado ? path.join(app.getPath("documents"), "Fabulas Terra-Mar", "Fichas") : path.join(raizApp, "Fichas");
const pastaHerois = path.join(pastaFichas, "herois");
const arquivoSessao = path.join(pastaFichas, "_sessao.json");
const arquivoOnline = path.join(pastaFichas, "_online.json");

function garantirPasta() {
  try { fs.mkdirSync(pastaFichas, { recursive: true }); } catch (e) {}
}

let janela = null;
let splash = null;

// preferências do app (Fichas/_app.json): por enquanto, o bloqueador de anúncios das músicas
const arquivoApp = path.join(pastaFichas, "_app.json");
let prefs = { anuncios: true };
try { prefs = Object.assign(prefs, JSON.parse(fs.readFileSync(arquivoApp, "utf8"))); } catch (e) {}
function gravarPrefs() { try { garantirPasta(); fs.writeFileSync(arquivoApp, JSON.stringify(prefs), "utf8"); } catch (e) {} }
const bloqueando = () => prefs.anuncios !== false;

// registro simples de erros em Fichas/_erros.log (cresce pouco: guarda só o fim)
function registrarErro(msg) {
  try {
    garantirPasta();
    const f = path.join(pastaFichas, "_erros.log");
    let antigo = ""; try { antigo = fs.readFileSync(f, "utf8"); } catch (e) {}
    const novo = (antigo + new Date().toISOString() + "  " + String(msg).slice(0, 800) + "\n").slice(-60000);
    fs.writeFileSync(f, novo, "utf8");
  } catch (e) {}
}
process.on("uncaughtException", (e) => { registrarErro("uncaughtException: " + (e && e.stack || e)); });
process.on("unhandledRejection", (e) => { registrarErro("unhandledRejection: " + (e && e.stack || e)); });

// uma instância só: abrir de novo traz a janela existente para a frente
const instanciaUnica = app.requestSingleInstanceLock();
if (!instanciaUnica) { app.quit(); }
else app.on("second-instance", () => { if (janela) { if (janela.isMinimized()) janela.restore(); janela.focus(); } });

// Abertura própria: cobre o intervalo em que o Chromium ainda está montando a
// ficha, no lugar da tela de descompactação do empacotador.
function criarSplash() {
  splash = new BrowserWindow({
    width: 980,
    height: 580,
    frame: false,
    resizable: false,
    movable: false,
    center: true,
    show: false,
    transparent: false,
    backgroundColor: "#07111f",
    skipTaskbar: false,
    alwaysOnTop: true,
    title: "Fabulas: Terra-Mar",
    icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: { contextIsolation: true, nodeIntegration: false, spellcheck: false, backgroundThrottling: false }
  });
  splash.removeMenu && splash.removeMenu();
  splash.loadFile(path.join(__dirname, "carregando.html"));
  splash.once("ready-to-show", () => { if (!splash) return; splash.show(); progresso(0.12); try { splash.webContents.executeJavaScript("window.__versao&&window.__versao(" + JSON.stringify(app.getVersion()) + ")"); } catch (e) {} });
}
function progresso(p) {
  try { if (splash && !splash.isDestroyed()) splash.webContents.executeJavaScript("window.__prog&&window.__prog(" + p + ")"); } catch (e) {}
}

function fecharSplash() {
  if (!splash) return;
  const s = splash;
  splash = null;
  // sai com fusão (0,55 s) e só então fecha
  try { s.webContents.executeJavaScript("window.__sair&&window.__sair()"); } catch (e) {}
  setTimeout(() => { try { if (!s.isDestroyed()) s.close(); } catch (e) {} }, 600);
}

// Escala automática: telas pequenas encolhem a interface, monitores grandes ampliam
let escalaAuto = true;
function fatorEscala(w, h) {
  const peq = Math.min(1, w / 1100, h / 700);
  if (peq < 1) return Math.max(0.55, Math.round(peq * 20) / 20);
  const grande = Math.min(w / 1600, h / 950);
  return grande > 1 ? Math.min(2.25, Math.round(grande * 20) / 20) : 1;
}
function ajustaEscala() {
  if (!janela || janela.isDestroyed()) return;
  const wc = janela.webContents;
  if (!escalaAuto) { wc.setZoomFactor(1); return; }
  const [w, h] = janela.getContentSize();
  // medidas em pixels reais da janela, já sem o fator anterior
  const f = fatorEscala(w, h);
  if (Math.abs(wc.getZoomFactor() - f) > 0.001) wc.setZoomFactor(f);
}

function criarJanela() {
  // A janela nasce escondida já do tamanho da área útil: ao aparecer, não há salto de tamanho.
  let area = { x: 0, y: 0, width: 1600, height: 950 };
  try { area = screen.getPrimaryDisplay().workArea; } catch (e) {}
  janela = new BrowserWindow({
    x: area.x, y: area.y,
    width: area.width,
    height: area.height,
    minWidth: 720,
    minHeight: 480,
    show: false,
    backgroundColor: "#0d2136",
    title: "Fabulas: Terra-Mar — Ficha do Herói",
    icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      // o preload também entra nos quadros (player da mesa → YouTube) para podar os anúncios antes de tocarem
      nodeIntegrationInSubFrames: true,
      spellcheck: false,
      // Texto e imagens em resolução nativa da tela.
      zoomFactor: 1,
      // Escondida durante a abertura, a janela precisa continuar montando a ficha normalmente.
      backgroundThrottling: false,
      // Sem isto o Chromium embutido barra a trilha do menu até o primeiro clique,
      // e o clique em "Iniciar Aventura" já manda a música embora.
      autoplayPolicy: "no-user-gesture-required"
    }
  });

  janela.on("page-title-updated", (e) => e.preventDefault());
  janela.on("resize", ajustaEscala);
  janela.on("enter-full-screen", () => setTimeout(ajustaEscala, 50));
  janela.on("leave-full-screen", () => setTimeout(ajustaEscala, 50));
  janela.webContents.on("did-finish-load", ajustaEscala);
  // maximize() numa janela escondida a mostraria na hora (e a ficha ainda estaria "descompactando"):
  // por isso a janela só aparece quando a própria ficha avisa que terminou de montar (app:pronto).
  let aberta = false;
  const abrir = () => {
    if (aberta || !janela || janela.isDestroyed()) return;
    aberta = true;
    progresso(1);
    setTimeout(() => {
      if (!janela || janela.isDestroyed()) return;
      janela.maximize();      // também mostra a janela
      janela.focus();
      ajustaEscala();
      fecharSplash();
    }, 380);
  };
  ipcMain.once("app:pronto", abrir);
  janela.webContents.once("did-finish-load", () => progresso(0.45));
  janela.webContents.once("dom-ready", () => progresso(0.3));
  // Rede de segurança: se a ficha não avisar, abre mesmo assim.
  setTimeout(() => { if (!aberta) { abrir(); } }, 20000);
  janela.loadFile(path.join(__dirname, "ficha.html"));

  janela.webContents.on("before-input-event", (ev, input) => {
    if (input.type === "keyDown" && input.key === "F11") {
      ev.preventDefault();
      janela.setFullScreen(!janela.isFullScreen());
    }
  });

  // só abre links web de verdade; nada de file:, javascript: ou protocolos do sistema
  const linkSeguro = (u) => { try { const p = new URL(u).protocol; return p === "https:" || p === "http:" || p === "mailto:"; } catch (e) { return false; } };
  // fechar a ficha fecha também a janela escondida do YouTube (senão o app ficaria aberto)
  janela.on("closed", () => { ytSaindo = true; ytFechar(); });
  janela.webContents.setWindowOpenHandler(({ url }) => {
    if (linkSeguro(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  // a janela nunca navega para fora do app
  janela.webContents.on("will-navigate", (ev, url) => { if (!/^file:/i.test(url)) { ev.preventDefault(); if (linkSeguro(url)) shell.openExternal(url); } });
  // recuperação: se a tela quebrar, recarrega e registra
  janela.webContents.on("render-process-gone", (_ev, d) => {
    registrarErro("render-process-gone: " + (d && d.reason));
    if (d && d.reason !== "clean-exit") { dialog.showMessageBox(janela, { type: "warning", message: "A tela do app fechou inesperadamente.", detail: "Sua ficha está salva. O app vai recarregar agora.", buttons: ["OK"] }).then(() => { try { janela.reload(); } catch (e) {} }); }
  });
  janela.webContents.session.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  adblock.vigiarQuadros(janela.webContents, bloqueando, webFrameMain);
}

// Player de música: um servidor HTTP só em 127.0.0.1. O YouTube exige que o player esteja numa página http(s);
// numa página file:// ele recusa a incorporação. A ficha coloca esta página num quadro e conversa com ela por mensagens.
let playerUrl = null;
function iniciarPlayer() {
  return new Promise(resolve => {
    if (playerUrl) return resolve(playerUrl);
    try {
      const srv = require("http").createServer((rq, rs) => {
        if (String(rq.url).split("?")[0] !== "/player.html") { rs.writeHead(404); return rs.end(); }
        fs.readFile(path.join(__dirname, "musica-player.html"), (e, b) => {
          if (e) { rs.writeHead(404); return rs.end(); }
          rs.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }); rs.end(b);
        });
      });
      srv.on("error", () => resolve(null));
      srv.listen(0, "127.0.0.1", () => { playerUrl = "http://127.0.0.1:" + srv.address().port + "/player.html"; resolve(playerUrl); });
    } catch (e) { resolve(null); }
  });
}
ipcMain.handle("app:urlPlayer", () => iniciarPlayer());

// ---------- YouTube fora do quadro ----------
// Vídeos de gravadoras (Metallica, Starset…) costumam ter a incorporação desligada pelo dono:
// o quadro do player recusa (erro 101/150/153). Nesses casos o app toca o vídeo na página do
// próprio YouTube, numa janela escondida (dá para mostrá-la em "Mostrar vídeo"). O bloqueador
// (adblock.js) corta os pedidos de anúncio e pula o que escapar, lá e no player da ficha.
let ytWin = null, ytId = null, ytTimer = null, ytAlvo = null, ytFimEnviado = false, ytInicio = 0, ytSemVideo = 0, ytSaindo = false;
const YT_ID = /^[A-Za-z0-9_-]{11}$/;
function ytEnviar(o) { try { if (ytAlvo && !ytAlvo.isDestroyed()) ytAlvo.send("yt:evento", o); } catch (e) {} }
function ytFechar() {
  clearInterval(ytTimer); ytTimer = null; ytId = null;
  const w = ytWin; ytWin = null;
  if (w && !w.isDestroyed()) { try { w.destroy(); } catch (e) {} }
}
function ytJs(codigo) {
  if (!ytWin || ytWin.isDestroyed()) return Promise.resolve(null);
  return ytWin.webContents.executeJavaScript(codigo, true).catch(() => null);
}
// lê o estado do player da página do YouTube (API do #movie_player, com o <video> de reserva)
const YT_LER = `(function(){
  var mp = document.getElementById("movie_player"), v = document.querySelector("video.html5-main-video") || document.querySelector("#movie_player video");
  if(!mp && !v) return null;
  var ad = !!(mp && mp.classList && (mp.classList.contains("ad-showing") || mp.classList.contains("ad-interrupting")));
  var st = -2; try{ st = mp && mp.getPlayerState ? mp.getPlayerState() : -2; }catch(e){}
  var pos = 0, dur = 0; try{ pos = mp && mp.getCurrentTime ? mp.getCurrentTime() : (v ? v.currentTime : 0); dur = mp && mp.getDuration ? mp.getDuration() : (v ? v.duration : 0); }catch(e){}
  var vid = ""; try{ vid = (mp && mp.getVideoData && mp.getVideoData().video_id) || new URL(location.href).searchParams.get("v") || ""; }catch(e){}
  var er = document.querySelector(".ytp-error"), erTxt = (er && er.offsetParent) ? (er.innerText||"").trim().slice(0,200) : "";
  var titulo = ""; try{ titulo = (mp && mp.getVideoData && mp.getVideoData().title) || ""; }catch(e){}
  if(!titulo) titulo = (document.title||"").replace(/\\s*-\\s*YouTube\\s*$/,"");
  var tocando = st>=-1 ? (st===1) : !!(v && !v.paused && !v.ended && v.readyState>2);
  var carregando = st===3 || !!(v && !v.paused && v.readyState<=2);
  return { ad:ad, st:st, pos:(pos||0)*1000, dur:(isFinite(dur)?dur:0)*1000, vid:vid, erro:erTxt, titulo:titulo, tocando:tocando, carregando:carregando, fim:(st===0) || !!(v && v.ended) };
})()`;
function ytCmdJs(c) {
  const n = x => JSON.stringify(Number(x) || 0);
  if (c.c === "play") return `(function(){var mp=document.getElementById("movie_player");try{mp.playVideo();}catch(e){var v=document.querySelector("video");v&&v.play();}})()`;
  if (c.c === "pause") return `(function(){var mp=document.getElementById("movie_player");try{mp.pauseVideo();}catch(e){var v=document.querySelector("video");v&&v.pause();}})()`;
  if (c.c === "vol") return `(function(){var mp=document.getElementById("movie_player"),x=Math.max(0,Math.min(100,${n(c.v)}));try{mp.setVolume(x);x>0?mp.unMute():mp.mute();}catch(e){var v=document.querySelector("video");if(v){v.volume=x/100;v.muted=x===0;}}})()`;
  // durante anúncio não mexe na posição (o app nunca pula anúncio)
  if (c.c === "seek") return `(function(){var mp=document.getElementById("movie_player");if(mp&&mp.classList.contains("ad-showing"))return;var s=Math.max(0,${n(c.ms)}/1000);try{mp.seekTo(s,true);}catch(e){var v=document.querySelector("video");if(v)v.currentTime=s;}})()`;
  return null;
}
// estado da faixa atual na janela do YouTube
let ytVolAplicado = false, ytTitEnviado = "", ytOcioso = null, ytMudoPorAnuncio = false, ytMostrando = false;
// qualidade: escondida, toca em 144p (o áudio do YouTube não depende da qualidade do vídeo: economiza banda e
// evita que a música pare para carregar); à mostra, volta a uma qualidade boa para ver o vídeo.
function ytQualidade() {
  const q = ytMostrando ? "large" : "tiny";
  ytJs(`(function(){var mp=document.getElementById("movie_player");try{if(mp&&mp.setPlaybackQualityRange)mp.setPlaybackQualityRange(${JSON.stringify(q)},${JSON.stringify(q)});if(mp&&mp.setPlaybackQuality)mp.setPlaybackQuality(${JSON.stringify(q)});}catch(e){}})()`);
}
function ytNovaFaixa(id) {
  ytId = id; ytFimEnviado = false; ytInicio = Date.now(); ytSemVideo = 0; ytVolAplicado = false; ytTitEnviado = "";
}
function ytAbrir(id, vol) {
  clearTimeout(ytOcioso); ytOcioso = null;
  if (ytWin && !ytWin.isDestroyed() && ytId === id) return;
  // janela já aberta: troca de faixa pelo próprio player (instantâneo), sem recarregar o youtube.com inteiro
  if (ytWin && !ytWin.isDestroyed()) {
    const w0 = ytWin; ytNovaFaixa(id); ytVolAlvo = vol;
    ytJs(`(function(){var mp=document.getElementById("movie_player");if(mp&&mp.loadVideoById){mp.loadVideoById(${JSON.stringify(id)});return true;}return false;})()`).then(ok => {
      if (ytWin !== w0 || ytId !== id) return;
      if (!ok) w0.loadURL("https://www.youtube.com/watch?v=" + id).catch(() => {});
      ytQualidade();
    });
    return;
  }
  ytFechar();
  ytNovaFaixa(id); ytVolAlvo = vol;
  const w = new BrowserWindow({
    width: 960, height: 600, show: false, title: "Música da mesa — YouTube", autoHideMenuBar: true,
    icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), nodeIntegrationInSubFrames: true, contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, autoplayPolicy: "no-user-gesture-required", partition: "persist:youtube", spellcheck: false }
  });
  ytWin = w; ytMostrando = false;
  w.removeMenu && w.removeMenu();
  // a página do YouTube recusa navegadores "estranhos": apresenta-se como o Chrome comum
  try { w.webContents.setUserAgent(w.webContents.getUserAgent().replace(/\s+(Electron|ficha-terra-mar|Ficha Terra-Mar)\/\S+/gi, "")); } catch (e) {}
  w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  w.webContents.on("will-navigate", (ev, url) => { if (!/^https:\/\/([a-z0-9-]+\.)*(youtube\.com|google\.com|consent\.youtube\.com|accounts\.google\.com)\//i.test(url)) ev.preventDefault(); });
  w.on("close", ev => { if (!ytSaindo && ytWin === w) { ev.preventDefault(); w.hide(); ytMostrando = false; ytQualidade(); ytEnviar({ e: "janela", aberta: false }); } });
  w.webContents.on("did-finish-load", () => { if (ytWin === w) ytQualidade(); });
  adblock.vigiarQuadros(w.webContents, bloqueando, webFrameMain);
  w.loadURL("https://www.youtube.com/watch?v=" + id).catch(() => { if (ytWin === w) ytEnviar({ e: "erro", t: "Sem acesso ao YouTube. Confira a internet." }); });
  ytTimer = setInterval(async () => {
    if (ytWin !== w || w.isDestroyed()) return;
    const s = await ytJs(YT_LER);
    if (ytWin !== w || !ytId) return;
    const id = ytId;
    if (!s) {
      if (++ytSemVideo === 40) ytEnviar({ e: "erro", t: "O YouTube não abriu o vídeo. Clique em \"Mostrar vídeo / player\" para ver o que ele pede (aviso de cookies, idade, login…)." });
      return;
    }
    ytSemVideo = 0;
    // anúncio: a janela fica muda no mesmo instante (o bloqueador pula o anúncio em seguida)
    if (s.ad && !ytMudoPorAnuncio) { ytMudoPorAnuncio = true; try { w.webContents.setAudioMuted(true); } catch (e) {} }
    else if (!s.ad && ytMudoPorAnuncio) { ytMudoPorAnuncio = false; try { w.webContents.setAudioMuted(false); } catch (e) {} }
    if (s.erro) { ytEnviar({ e: "erro", t: "YouTube: " + s.erro }); return; }
    if (s.vid && s.vid !== id) {
      // o YouTube passou sozinho para outro vídeo: volta a pausar e avisa o fim
      ytJs(ytCmdJs({ c: "pause" }));
      if (!ytFimEnviado) { ytFimEnviado = true; ytEnviar({ e: "fim" }); }
      return;
    }
    if (s.ad) { ytEnviar({ e: "anuncio" }); return; }
    if (!ytVolAplicado && typeof ytVolAlvo === "number" && isFinite(ytVolAlvo)) { ytVolAplicado = true; ytJs(ytCmdJs({ c: "vol", v: ytVolAlvo })); ytQualidade(); }
    if (s.titulo && s.titulo !== ytTitEnviado && s.dur > 0) { ytTitEnviado = s.titulo; ytEnviar({ e: "pronto", dur: s.dur, titulo: s.titulo }); }
    if (s.fim) { if (!ytFimEnviado) { ytFimEnviado = true; ytEnviar({ e: "fim" }); } return; }
    ytFimEnviado = false;
    ytEnviar({ e: "tempo", pos: s.pos, dur: s.dur, tocando: s.tocando, carregando: s.carregando });
  }, 500);
}
let ytVolAlvo = null;
// parar não fecha a janela na hora: pausa e espera um pouco (a próxima faixa do YouTube volta instantânea)
function ytParar() {
  if (!ytWin || ytWin.isDestroyed()) return;
  ytJs(ytCmdJs({ c: "pause" })); ytId = null;
  clearTimeout(ytOcioso); ytOcioso = setTimeout(() => { ytOcioso = null; if (!ytId) ytFechar(); }, 90000);
}
ipcMain.handle("yt:cmd", (ev, c) => {
  if (!c || typeof c !== "object") return false;
  if (janela && ev.sender === janela.webContents) ytAlvo = ev.sender;
  if (c.c === "load") { const id = String(c.ref || ""); if (!YT_ID.test(id)) return false; ytAbrir(id, Number(c.vol)); return true; }
  if (c.c === "parar") { ytParar(); return true; }
  if (c.c === "mostrar") {
    if (!ytWin || ytWin.isDestroyed()) return false;
    ytMostrando = !!c.v;
    if (c.v) { ytWin.show(); ytWin.focus(); } else ytWin.hide();
    ytQualidade();
    return true;
  }
  const js = ytCmdJs(c);
  if (js) ytJs(js);
  return true;
});


ipcMain.handle("sessao:ler", () => {
  try { return fs.readFileSync(arquivoSessao, "utf8"); } catch (e) { return null; }
});

// cada herói da estante também vira um arquivo em Fichas/herois (alguns segundos depois de mexer)
let tHerois = null, textoHerois = null;
function agendarHerois(texto, ja) {
  textoHerois = texto; clearTimeout(tHerois);
  const faz = () => { try { herois.backup(pastaHerois, textoHerois); } catch (e) { registrarErro("herois: " + e.message); } };
  if (ja) faz(); else tHerois = setTimeout(faz, 4000);
}
ipcMain.handle("herois:listar", () => herois.listar(pastaHerois));
ipcMain.handle("herois:ler", (_ev, arq) => herois.ler(pastaHerois, arq));
ipcMain.handle("herois:pasta", () => { try { fs.mkdirSync(pastaHerois, { recursive: true }); } catch (e) {} return shell.openPath(pastaHerois); });
ipcMain.on("adblock:poda", (ev) => { ev.returnValue = bloqueando() ? adblock.PODA : ""; });
ipcMain.handle("app:anuncios", (_ev, v) => { if (typeof v === "boolean") { prefs.anuncios = v; gravarPrefs(); } return { ligado: bloqueando(), bloqueados: adblock.ligar.bloqueados }; });
ipcMain.handle("sessao:gravar", (_ev, texto) => {
  try {
    garantirPasta();
    fs.writeFileSync(arquivoSessao + ".tmp", String(texto), "utf8"); fs.renameSync(arquivoSessao + ".tmp", arquivoSessao);
    agendarHerois(String(texto));
    return true;
  } catch (e) { return false; }
});

// Conexão com a mesa online (endereço, código, nome, token): arquivo ao lado do app.
ipcMain.on("sessao:gravarAgora", (ev, texto) => {
  try {
    garantirPasta();
    fs.writeFileSync(arquivoSessao + ".tmp", String(texto), "utf8"); fs.renameSync(arquivoSessao + ".tmp", arquivoSessao);
    agendarHerois(String(texto), true);
    ev.returnValue = true;
  } catch (e) { ev.returnValue = false; }
});
ipcMain.handle("online:ler", () => {
  try { return fs.readFileSync(arquivoOnline, "utf8"); } catch (e) { return null; }
});
ipcMain.handle("online:gravar", (_ev, texto) => {
  try { garantirPasta(); fs.writeFileSync(arquivoOnline + ".tmp", String(texto), "utf8"); fs.renameSync(arquivoOnline + ".tmp", arquivoOnline); return true; } catch (e) { return false; }
});

// Mesa online hospedada por este app (servidor + banco embutidos). Os jogadores entram pelo IP do Radmin VPN.
let mesa = null;
function carregarMesa() {
  if (mesa) return mesa;
  const { criarMesa } = require("./mesa");
  mesa = criarMesa({ pasta: path.join(pastaFichas, "mesa") });
  return mesa;
}
ipcMain.handle("mesa:iniciar", async (_ev, porta) => {
  try {
    garantirPasta();
    const e = await carregarMesa().iniciar(Number(porta) || 8787);
    return Object.assign({ ok: true }, e);
  } catch (err) {
    const falta = /Cannot find module/.test(String(err && err.message));
    return { ok: false, erro: falta ? "Falta instalar as dependências: rode npm install na pasta do app." : String((err && err.message) || err) };
  }
});
ipcMain.handle("app:assetsFaltando", () => {
  try {
    const lista = require("./assets-lista.json");
    return lista.filter(f => { try { return fs.statSync(path.join(__dirname, f)).size === 0; } catch (e) { return true; } });
  } catch (e) { return []; }
});
ipcMain.handle("app:abrirPasta", async () => {
  const pasta = path.join(pastaFichas, "mesa");
  try { fs.mkdirSync(pasta, { recursive: true }); } catch (e) {}
  const r = await shell.openPath(pasta);
  return { ok: !r, erro: r || "", pasta };
});
ipcMain.handle("app:rede", () => {
  try { return { ok: true, enderecos: require("./mesa").enderecos() }; } catch (e) { return { ok: false, enderecos: [] }; }
});
// confere se a porta responde em cada endereço deste PC (inclui o do Radmin)
ipcMain.handle("app:testarPorta", async (_ev, porta) => {
  const net = require("net");
  const ends = (() => { try { return require("./mesa").enderecos(); } catch (e) { return []; } })();
  const alvos = [{ ip: "127.0.0.1", nome: "este PC", radmin: false }].concat(ends);
  const um = a => new Promise(res => {
    const t0 = Date.now(), s = net.connect({ host: a.ip, port: porta });
    const fim = ok => { try { s.destroy(); } catch (e) {} res(Object.assign({}, a, { ok, ms: Date.now() - t0 })); };
    s.setTimeout(2500, () => fim(false)); s.once("connect", () => fim(true)); s.once("error", () => fim(false));
  });
  return Promise.all(alvos.map(um));
});
ipcMain.handle("mesa:parar", async () => { if (mesa) await mesa.parar(); return true; });
ipcMain.handle("mesa:estado", () => mesa ? Object.assign({ ok: true }, mesa.estado()) : { ok: true, ativo: false });
app.on("before-quit", () => { ytSaindo = true; ytFechar(); if (mesa) mesa.parar(); });
app.on("child-process-gone", (_ev, d) => { registrarErro("child-process-gone: " + (d && d.type) + " " + (d && d.reason) + " " + (d && d.exitCode)); });

async function salvarComo() {
  const dados = await janela.webContents.executeJavaScript("window.__terramarExportar && window.__terramarExportar()");
  if (!dados) return;
  garantirPasta();
  const nome = (dados.nome || "ficha").replace(/[^\p{L}\p{N} _-]/gu, "").trim().replace(/\s+/g, "-").toLowerCase();
  const { canceled, filePath } = await dialog.showSaveDialog(janela, {
    title: "Salvar ficha",
    defaultPath: path.join(pastaFichas, (nome || "ficha") + ".json"),
    filters: [{ name: "Ficha Terra-Mar", extensions: ["json"] }]
  });
  if (canceled || !filePath) return;
  try {
    fs.writeFileSync(filePath, dados.json, "utf8");
    janela.webContents.executeJavaScript(
      "window.__terramarAviso && window.__terramarAviso(" + JSON.stringify("Ficha salva em " + path.basename(filePath)) + ")"
    );
  } catch (e) {
    dialog.showErrorBox("Não foi possível salvar", String(e.message || e));
  }
}

async function carregarDeArquivo() {
  garantirPasta();
  const { canceled, filePaths } = await dialog.showOpenDialog(janela, {
    title: "Carregar ficha",
    defaultPath: pastaFichas,
    properties: ["openFile"],
    filters: [{ name: "Ficha Terra-Mar", extensions: ["json"] }]
  });
  if (canceled || !filePaths || !filePaths[0]) return;
  try {
    const texto = fs.readFileSync(filePaths[0], "utf8");
    janela.webContents.executeJavaScript(
      "window.__terramarImportar && window.__terramarImportar(" + JSON.stringify(texto) + ")"
    );
  } catch (e) {
    dialog.showErrorBox("Não foi possível abrir", String(e.message || e));
  }
}

// traz as fichas de uma instalação antiga (a pasta Fichas que ficava ao lado do app)
async function importarPasta() {
  const { canceled, filePaths } = await dialog.showOpenDialog(janela, { title: "Escolha a pasta Fichas antiga", properties: ["openDirectory"] });
  if (canceled || !filePaths || !filePaths[0]) return;
  const de = filePaths[0];
  if (path.resolve(de) === path.resolve(pastaFichas)) return;
  if (!fs.existsSync(path.join(de, "_sessao.json")) && !fs.existsSync(path.join(de, "mesa"))) { dialog.showMessageBox(janela, { type: "warning", message: "Essa pasta não parece ser uma pasta Fichas.", detail: "Escolha a pasta Fichas que fica ao lado do app antigo (ela tem o arquivo _sessao.json)." }); return; }
  const r = await dialog.showMessageBox(janela, { type: "question", buttons: ["Trazer", "Cancelar"], defaultId: 0, cancelId: 1, message: "Trazer as fichas desta pasta?", detail: "A sessão, os heróis e a mesa de " + de + " vão substituir os daqui (os daqui ficam guardados em Fichas/_antes-da-importacao). O app reinicia em seguida." });
  if (r.response !== 0) return;
  try {
    garantirPasta();
    const guarda = path.join(pastaFichas, "_antes-da-importacao");
    fs.rmSync(guarda, { recursive: true, force: true }); fs.mkdirSync(guarda, { recursive: true });
    for (const n of fs.readdirSync(pastaFichas)) if (n !== "_antes-da-importacao") fs.cpSync(path.join(pastaFichas, n), path.join(guarda, n), { recursive: true });
    for (const n of fs.readdirSync(de)) fs.cpSync(path.join(de, n), path.join(pastaFichas, n), { recursive: true, force: true });
    app.relaunch(); app.exit(0);
  } catch (e) { dialog.showErrorBox("Não foi possível trazer as fichas", String(e.message || e)); }
}

// ---------- atualização automática (versões publicadas no GitHub do Terra-Mar) ----------
// Só vale para o app instalado pelo instalador. Baixa sozinho e instala ao fechar (ou na hora, pelo aviso).
let atualizador = null;
function avisaAtualizacao(o) { try { if (janela && !janela.isDestroyed()) janela.webContents.send("upd:evento", o); } catch (e) {} }
function iniciarAtualizacao() {
  if (!instalado) return;
  try { atualizador = require("electron-updater").autoUpdater; } catch (e) { registrarErro("electron-updater ausente: " + e.message); return; }
  atualizador.autoDownload = true; atualizador.autoInstallOnAppQuit = true;
  atualizador.on("checking-for-update", () => avisaAtualizacao({ e: "procurando" }));
  atualizador.on("update-available", (i) => avisaAtualizacao({ e: "disponivel", v: i && i.version }));
  atualizador.on("update-not-available", () => avisaAtualizacao({ e: "nada" }));
  atualizador.on("download-progress", (p) => avisaAtualizacao({ e: "baixando", p: Math.round((p && p.percent) || 0) }));
  atualizador.on("update-downloaded", (i) => avisaAtualizacao({ e: "pronta", v: i && i.version }));
  atualizador.on("error", (err) => { registrarErro("atualização: " + (err && err.message)); avisaAtualizacao({ e: "erro", t: String((err && err.message) || err).slice(0, 200) }); });
  setTimeout(() => verificarAtualizacao(false), 8000);
  setInterval(() => verificarAtualizacao(false), 3 * 60 * 60 * 1000);
}
function verificarAtualizacao(manual) {
  if (!atualizador) {
    if (manual) dialog.showMessageBox(janela, { type: "info", message: "Atualização automática só no app instalado.", detail: instalado ? "O módulo de atualização não foi encontrado. Rode npm install antes de gerar o instalador." : "Esta é a versão em pasta (win-unpacked). Para receber atualizações sozinho, instale pelo instalador (Ficha-Terra-Mar-Setup.exe)." });
    return;
  }
  atualizador.checkForUpdates().catch(err => { if (manual) dialog.showMessageBox(janela, { type: "warning", message: "Não consegui procurar atualização.", detail: String((err && err.message) || err).slice(0, 300) }); });
}
ipcMain.handle("upd:instalar", () => { if (atualizador) { setImmediate(() => { try { atualizador.quitAndInstall(false, true); } catch (e) {} }); return true; } return false; });
ipcMain.handle("upd:info", () => ({ instalado, versao: app.getVersion() }));

function montarMenu() {
  const menu = Menu.buildFromTemplate([
    {
      label: "Ficha",
      submenu: [
        { label: "Salvar ficha…", accelerator: "CmdOrCtrl+S", click: salvarComo },
        { label: "Carregar ficha…", accelerator: "CmdOrCtrl+O", click: carregarDeArquivo },
        { type: "separator" },
        { label: "Abrir a pasta Fichas", click: () => { garantirPasta(); shell.openPath(pastaFichas); } },
        { label: "Abrir o backup dos heróis", click: () => { try { fs.mkdirSync(pastaHerois, { recursive: true }); } catch (e) {} shell.openPath(pastaHerois); } },
        { label: "Trazer fichas de outra pasta…", click: importarPasta },
        { type: "separator" },
        { label: "Sair", role: "quit" }
      ]
    },
    {
      label: "Janela",
      submenu: [
        { label: "Escala automática da interface", type: "checkbox", checked: true, click: (i) => { escalaAuto = i.checked; ajustaEscala(); } },
        { label: "Tela cheia (F11)", click: () => janela && janela.setFullScreen(!janela.isFullScreen()) },
        { type: "separator" },
        { label: "Recarregar", role: "reload" },
        { label: "Ferramentas de desenvolvedor", role: "toggleDevTools" }
      ]
    },
    {
      label: "Ajuda",
      submenu: [
        { label: "Procurar atualização", click: () => verificarAtualizacao(true) },
        {
          label: "Sobre",
          click: () => dialog.showMessageBox(janela, {
            type: "info",
            title: "Fabulas: Terra-Mar",
            message: "Ficha do Herói — Fabulas: Terra-Mar",
            detail: "Versão " + app.getVersion() + "\nAs fichas ficam em " + pastaFichas + "\n"
              + "A sessão atual é salva sozinha; use Ficha ▸ Salvar para guardar uma cópia.\n"
              + "Atalhos: 1–9 troca de aba · D rola d20 · F11 tela cheia.\n"
              + "O tamanho da letra tem os botões A− / A+ na barra superior."
          })
        }
      ]
    }
  ]);
  Menu.setApplicationMenu(menu);
}

app.whenReady().then(() => {
  if (!instanciaUnica) return;
  garantirPasta();
  // bloqueador de anúncios: sessão da ficha (player da mesa) e a da janela do YouTube
  adblock.ligar(session.defaultSession, bloqueando);
  adblock.ligar(session.fromPartition("persist:youtube"), bloqueando);
  iniciarAtualizacao();
  montarMenu();
  criarSplash();
  criarJanela();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) criarJanela();
  });
});

app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
