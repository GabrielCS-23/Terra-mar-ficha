// Bloqueador de anúncios das músicas (YouTube no player da mesa e na janela do YouTube).
// Duas camadas: (1) pedidos de rede para servidores de anúncio e rastreio são cortados;
// (2) dentro do player do YouTube, um vigia pula o anúncio que escapar (avança até o fim,
// clica em "Pular" e esconde os banners). Nada disso mexe no vídeo da música em si.
"use strict";

// endereços de anúncio/rastreio (padrões do webRequest do Electron)
const PADROES = [
  "*://*.doubleclick.net/*",
  "*://*.googlesyndication.com/*",
  "*://*.googleadservices.com/*",
  "*://*.google-analytics.com/*",
  "*://*.googletagservices.com/*",
  "*://*.googletagmanager.com/*",
  "*://*.adservice.google.com/*",
  "*://*.2mdn.net/*",
  "*://*.imasdk.googleapis.com/*",
  "*://*.youtube.com/api/stats/qoe*adformat*",
  "*://*.youtube.com/pagead/*",
  "*://*.youtube.com/ptracking*",
  "*://*.youtube.com/get_midroll_info*",
  "*://*.youtube.com/youtubei/v1/log_event*",
  "*://*.youtube-nocookie.com/api/stats/ads*",
  "*://*.youtube-nocookie.com/pagead/*",
  "*://*.youtube-nocookie.com/ptracking*",
  "*://*.youtube-nocookie.com/youtubei/v1/log_event*",
  "*://*.google.com/pagead/*",
  "*://*.youtube.com/api/stats/ads*",
  "*://*.youtube.com/pcs/activeview*",
  "*://*.youtube.com/pagead/viewthroughconversion/*",
  "*://*.adnxs.com/*",
  "*://*.amazon-adsystem.com/*",
  "*://*.moatads.com/*",
  "*://*.scorecardresearch.com/*",
  "*://*.criteo.com/*",
  "*://*.criteo.net/*",
  "*://*.taboola.com/*",
  "*://*.outbrain.com/*",
  "*://*.adsrvr.org/*",
  "*://*.rubiconproject.com/*",
  "*://*.pubmatic.com/*",
  "*://*.casalemedia.com/*",
  "*://*.openx.net/*",
  "*://*.quantserve.com/*",
  "*://*.adform.net/*",
  "*://*.smartadserver.com/*",
  "*://*.teads.tv/*",
  "*://*.ads.spotify.com/*",
  "*://*.spclient.wg.spotify.com/ads/*",
  "*://*.adeventtracker.spotify.com/*"
];

// o mesmo filtro em forma de expressão (para conferir um endereço sem o Electron)
function paraRegex(p) {
  const m = /^\*:\/\/\*\.([^/]+)(\/.*)$/.exec(p); if (!m) return null;
  const host = m[1].replace(/\./g, "\\."), cam = m[2].replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp("^[a-z]+://([^/]*\\.)?" + host + cam + "$", "i");
}
const REGEX = PADROES.map(paraRegex).filter(Boolean);
function bloqueia(url) { return REGEX.some(r => r.test(String(url || ""))); }

// vigia que roda dentro do player do YouTube (quadro do player ou a janela do YouTube)
const VIGIA = `(() => {
  if (window.__tmAntiAds || window.__tmSemAds) return "ja"; window.__tmAntiAds = true;
  const css = document.createElement("style");
  css.textContent = ".ytp-ad-overlay-container,.ytp-ad-overlay-slot,.ytp-ad-image-overlay,.video-ads .ytp-ad-overlay-ad-info-dialog-container,#player-ads,#masthead-ad,ytd-promoted-sparkles-web-renderer,ytd-display-ad-renderer,ytd-companion-slot-renderer,ytd-action-companion-ad-renderer,ytd-in-feed-ad-layout-renderer,ytd-ad-slot-renderer,.ytd-banner-promo-renderer,tp-yt-paper-dialog:has(ytd-enforcement-message-view-model){display:none!important}";
  (document.head || document.documentElement).appendChild(css);
  let pulados = 0;
  const tique = () => {
    try {
      const pl = document.querySelector(".html5-video-player");
      const anuncio = pl && (pl.classList.contains("ad-showing") || pl.classList.contains("ad-interrupting"));
      const b = document.querySelector(".ytp-ad-skip-button,.ytp-ad-skip-button-modern,.ytp-skip-ad-button,.ytp-ad-skip-button-container button,button[id^='skip-button']");
      if (b) { b.click(); pulados++; }
      if (anuncio) {
        const v = pl.querySelector("video");
        if (v) { v.muted = true; if (isFinite(v.duration) && v.duration > 0) v.currentTime = Math.max(0, v.duration - 0.1); v.playbackRate = 16; }
        pulados++;
      } else {
        const v = pl && pl.querySelector("video");
        if (v && v.playbackRate === 16) { v.playbackRate = 1; v.muted = false; }
      }
      document.querySelectorAll(".ytp-ad-overlay-close-button").forEach(x => x.click());
    } catch (e) {}
    window.__tmPulados = pulados;
  };
  setInterval(tique, 250); tique();
  return "ok";
})();`;

// Antes de tudo (no começo de cada quadro do YouTube, no "mundo" da página): os anúncios nem chegam a ser marcados.
// O YouTube manda junto com o vídeo a lista de anúncios (adPlacements, adSlots, playerAds); aqui ela é podada
// em todo caminho por onde passa (JSON.parse, fetch, XHR e ytInitialPlayerResponse) — o player não tem o que tocar.
const PODA = `(() => {
  if (window.__tmSemAds) return "ja"; window.__tmSemAds = true;
  const CH = ["adPlacements", "adSlots", "playerAds", "adBreakHeartbeatParams", "adParams", "adBreakParams", "adBreakLockupViewModel"];
  const tem = s => typeof s === "string" && s.length > 20 && /"(adPlacements|adSlots|playerAds)"/.test(s);
  const poda = (o, d) => {
    if (!o || typeof o !== "object" || d > 8) return o;
    try {
      if (Array.isArray(o)) { o.forEach(x => poda(x, d + 1)); return o; }
      for (const k of CH) if (Object.prototype.hasOwnProperty.call(o, k)) delete o[k];
      for (const k of ["playerResponse", "response", "raw_player_response", "args", "playerConfig", "onResponseReceivedEndpoints", "data"]) if (o[k] && typeof o[k] === "object") poda(o[k], d + 1);
    } catch (e) {}
    return o;
  };
  window.__tmPoda = poda;
  const jp = JSON.parse;
  JSON.parse = function (t, r) { const o = jp.call(this, t, r); return tem(t) ? poda(o, 0) : o; };
  try { const rj = Response.prototype.json; Response.prototype.json = function () { return rj.call(this).then(o => poda(o, 0)); }; } catch (e) {}
  try { const rt = Response.prototype.text; Response.prototype.text = function () { return rt.call(this).then(s => { if (tem(s)) { try { return JSON.stringify(poda(jp(s), 0)); } catch (e) {} } return s; }); }; } catch (e) {}
  try {
    const dt = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, "responseText"), dr = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, "response");
    Object.defineProperty(XMLHttpRequest.prototype, "responseText", { configurable: true, get() { const s = dt.get.call(this); if (tem(s)) { try { return JSON.stringify(poda(jp(s), 0)); } catch (e) {} } return s; } });
    Object.defineProperty(XMLHttpRequest.prototype, "response", { configurable: true, get() { const s = dr.get.call(this); if (typeof s === "string" && tem(s)) { try { return JSON.stringify(poda(jp(s), 0)); } catch (e) {} } else if (s && typeof s === "object" && !(s instanceof ArrayBuffer) && !(s instanceof Blob)) poda(s, 0); return s; } });
  } catch (e) {}
  for (const nome of ["ytInitialPlayerResponse", "ytInitialData"]) {
    try { let v = window[nome]; if (v) poda(v, 0); Object.defineProperty(window, nome, { configurable: true, get() { return v; }, set(x) { v = poda(x, 0); } }); } catch (e) {}
  }
  // se mesmo assim um anúncio começar: some da tela e fica mudo NO MESMO INSTANTE, e é pulado
  const css = document.createElement("style");
  css.textContent = ".ad-showing video,.ad-interrupting video{opacity:0!important}.ad-showing .ytp-ad-player-overlay,.ytp-ad-module,.ytp-ad-overlay-container,.ytp-ad-image-overlay,.ytp-ad-text-overlay,.video-ads,#player-ads,ytd-ad-slot-renderer,ytd-in-feed-ad-layout-renderer,ytd-banner-promo-renderer,ytd-promoted-sparkles-web-renderer,ytd-display-ad-renderer,ytd-companion-slot-renderer{display:none!important}";
  const poeCss = () => { try { (document.head || document.documentElement).appendChild(css); } catch (e) {} };
  if (document.documentElement) poeCss(); else document.addEventListener("readystatechange", poeCss, { once: true });
  // Pulador: vigia só o elemento do player (não a página inteira, que muda o tempo todo e pesava).
  // Quando o anúncio começa (classe ad-showing), no mesmo instante: mudo, invisível, avança até o fim em 16x
  // e clica em "Pular". Se a duração do anúncio ainda não chegou, avança assim que ela chegar.
  let pulados = 0, pl = null, obs = null, vAd = null, emAd = false;
  window.__tmPulaN = 0;
  const PULAR = ".ytp-ad-skip-button,.ytp-ad-skip-button-modern,.ytp-skip-ad-button,.ytp-ad-skip-button-container button,.ytp-ad-skip-button-slot button,button[id^='skip-button'],.ytp-skip-ad button";
  const fimAd = () => { try { const v = vAd; if (v && emAd && isFinite(v.duration) && v.duration > 0) v.currentTime = Math.max(0, v.duration - 0.05); } catch (e) {} };
  const pula = () => {
    window.__tmPulaN++;
    try {
      if (!pl || !pl.isConnected) return;
      const ad = pl.classList.contains("ad-showing") || pl.classList.contains("ad-interrupting");
      const v = pl.querySelector("video");
      if (ad) {
        const b = pl.querySelector(PULAR) || document.querySelector(PULAR);
        if (b) { try { b.click(); } catch (e) {} pulados++; }
        if (v) {
          if (!emAd) { emAd = true; pulados++; }
          v.muted = true; v.__tmMudo = true; v.playbackRate = 16;
          if (vAd !== v) { vAd = v; v.addEventListener("durationchange", fimAd); v.addEventListener("loadedmetadata", fimAd); }
          fimAd();
        }
        pl.querySelectorAll(".ytp-ad-overlay-close-button").forEach(x => x.click());
      } else if (emAd || (v && v.__tmMudo)) {
        emAd = false;
        if (v && v.__tmMudo) { v.__tmMudo = false; v.playbackRate = 1; v.muted = false; }
      }
    } catch (e) {}
    window.__tmPulados = pulados;
  };
  // aviso "bloqueador de anúncios detectado": some, e a música continua
  const aviso = () => {
    try {
      const d = document.querySelector("ytd-enforcement-message-view-model");
      if (!d) return;
      const dlg = d.closest("tp-yt-paper-dialog") || d;
      dlg.remove(); document.querySelectorAll("tp-yt-iron-overlay-backdrop").forEach(x => x.remove());
      const v = document.querySelector(".html5-video-player video"); if (v && v.paused) { const r = v.play(); if (r && r.catch) r.catch(() => {}); }
    } catch (e) {}
  };
  // acha o player (e o novo, se a página trocar de player) e passa a vigiar só a classe dele
  const prende = () => {
    try {
      const novo = document.querySelector(".html5-video-player");
      if (novo && novo !== pl) {
        pl = novo; if (obs) obs.disconnect();
        obs = new MutationObserver(pula); obs.observe(pl, { attributes: true, attributeFilter: ["class"] });
        pula();
      }
    } catch (e) {}
  };
  // relógio leve: procura o player, clica "Pular" enquanto houver anúncio e fecha o aviso
  setInterval(() => { prende(); if (emAd || (pl && pl.classList.contains("ad-showing"))) pula(); aviso(); }, 250);
  if (document.documentElement) prende(); else document.addEventListener("readystatechange", prende, { once: true });
  return "ok";
})();`;

// liga o bloqueio numa sessão do Electron (a da ficha e a da janela do YouTube)
function ligar(sessao, estaLigado) {
  try {
    sessao.webRequest.onBeforeRequest({ urls: PADROES }, (det, cb) => {
      const sim = estaLigado() && bloqueia(det.url);
      if (sim) ligar.bloqueados++;
      cb({ cancel: !!sim });
    });
  } catch (e) {}
}
ligar.bloqueados = 0;

// o vigia entra em todo quadro do YouTube que abrir dentro de uma janela
function vigiarQuadros(webContents, estaLigado, webFrameMain) {
  const injeta = (fr) => {
    try {
      if (!fr || !estaLigado()) return;
      const u = String(fr.url || "");
      if (/^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com|m\.youtube\.com)\//i.test(u)) { fr.executeJavaScript(PODA).catch(() => {}); fr.executeJavaScript(VIGIA).catch(() => {}); }
    } catch (e) {}
  };
  webContents.on("did-frame-finish-load", (_e, principal, pid, rid) => {
    try { injeta(principal ? webContents.mainFrame : webFrameMain.fromId(pid, rid)); } catch (e) {}
  });
  webContents.on("did-finish-load", () => {
    try { (webContents.mainFrame.framesInSubtree || []).forEach(injeta); } catch (e) {}
  });
}

module.exports = { PADROES, bloqueia, VIGIA, PODA, ligar, vigiarQuadros };
