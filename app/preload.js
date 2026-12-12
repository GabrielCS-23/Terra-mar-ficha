const { contextBridge, ipcRenderer, webFrame } = require("electron");

// Este preload também roda nos quadros de dentro da ficha (o player da mesa e o YouTube) e na janela do YouTube.
// Num quadro do YouTube ele só instala, antes de qualquer script da página, a poda de anúncios.
let host = "", proto = "";
try { host = String(location.hostname || ""); proto = String(location.protocol || ""); } catch (e) {}
if (/(^|\.)(youtube|youtube-nocookie)\.com$/i.test(host)) {
  try { const codigo = ipcRenderer.sendSync("adblock:poda"); if (codigo) webFrame.executeJavaScript(codigo); } catch (e) {}
}

// A ponte com o app só existe na própria ficha (arquivo local), nunca em páginas de fora.
if (proto === "file:") contextBridge.exposeInMainWorld("terramarDesktop", {
  lerSessao: () => ipcRenderer.invoke("sessao:ler"),
  gravarSessao: (texto) => ipcRenderer.invoke("sessao:gravar", texto),
  // gravação imediata ao fechar a janela (a assíncrona pode não terminar a tempo)
  gravarSessaoAgora: (texto) => { try { return ipcRenderer.sendSync("sessao:gravarAgora", String(texto)); } catch (e) { return false; } },
  lerOnline: () => ipcRenderer.invoke("online:ler"),
  gravarOnline: (texto) => ipcRenderer.invoke("online:gravar", texto),
  iniciarMesa: (porta) => ipcRenderer.invoke("mesa:iniciar", porta),
  pararMesa: () => ipcRenderer.invoke("mesa:parar"),
  assetsFaltando: () => ipcRenderer.invoke("app:assetsFaltando"),
  abrirPastaMesa: () => ipcRenderer.invoke("app:abrirPasta"),
  redeLocal: () => ipcRenderer.invoke("app:rede"),
  testarPorta: (porta) => ipcRenderer.invoke("app:testarPorta", porta),
  estadoMesa: () => ipcRenderer.invoke("mesa:estado"),
  urlPlayer: () => ipcRenderer.invoke("app:urlPlayer"),
  // YouTube fora do quadro (vídeos com incorporação desligada)
  ytCmd: (c) => ipcRenderer.invoke("yt:cmd", c),
  aoYt: (fn) => { const h = (_e, o) => { try { fn(o); } catch (e) {} }; ipcRenderer.on("yt:evento", h); return () => ipcRenderer.removeListener("yt:evento", h); },
  // backup de cada herói (Fichas/herois)
  listarHerois: () => ipcRenderer.invoke("herois:listar"),
  lerHeroi: (arq) => ipcRenderer.invoke("herois:ler", String(arq || "")),
  abrirPastaHerois: () => ipcRenderer.invoke("herois:pasta"),
  // bloqueador de anúncios das músicas (true/false liga/desliga; sem valor só consulta)
  anuncios: (v) => ipcRenderer.invoke("app:anuncios", typeof v === "boolean" ? v : undefined),
  // atualização automática
  aoAtualizacao: (fn) => { const h = (_e, o) => { try { fn(o); } catch (e) {} }; ipcRenderer.on("upd:evento", h); return () => ipcRenderer.removeListener("upd:evento", h); },
  instalarAtualizacao: () => ipcRenderer.invoke("upd:instalar"),
  infoApp: () => ipcRenderer.invoke("upd:info"),
  // avisa o processo principal que a ficha terminou de montar (a abertura some e a janela aparece)
  pronto: () => ipcRenderer.send("app:pronto")
});
