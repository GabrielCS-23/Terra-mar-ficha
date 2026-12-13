// v5.6.1: bloqueador de anúncios — poda da lista de anúncios (JSON, fetch, XHR, variável inicial), pulador
// instantâneo e leve (vigia só o player), anúncio sem duração ainda, aviso de bloqueador, e a lista de endereços.
const {chromium}=require("playwright");const path=require("path");
const ab=require(path.join(__dirname,"../app/adblock.js"));
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
(async()=>{
 // endereços
 const corta=["https://googleads.g.doubleclick.net/pagead/id","https://www.youtube.com/api/stats/ads?ver=2","https://www.youtube.com/pagead/adview?x","https://www.youtube.com/ptracking?x","https://ib.adnxs.com/ut/v3","https://www.youtube.com/get_midroll_info?x"];
 const passa=["https://www.youtube.com/watch?v=dQw4w9WgXcQ","https://www.youtube.com/youtubei/v1/player?key=x","https://rr3---sn-x.googlevideo.com/videoplayback?expire=1","https://i.ytimg.com/vi/x/mqdefault.jpg","https://www.youtube.com/iframe_api","https://www.youtube.com/s/player/abc/base.js","https://open.spotify.com/embed/track/x"];
 chk("corta anúncio e rastreio",corta.every(ab.bloqueia));
 chk("deixa passar página, player, vídeo, capas e API",!passa.some(ab.bloqueia));
 const br=await chromium.launch();const p=await br.newPage();const erros=[];p.on("pageerror",x=>erros.push(x.message));
 await p.route("https://www.youtube.com/**",r=>{const u=r.request().url();
   if(/\/youtubei\/v1\/player/.test(u)) return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify({videoDetails:{videoId:"x"},adPlacements:[{a:1}],playerAds:[1],adSlots:[2],streamingData:{ok:1}})});
   return r.fulfill({status:200,contentType:"text/html",body:"<!doctype html><html><head></head><body><div id='outra'></div></body></html>"});});
 await p.addInitScript({content:ab.PODA});
 await p.goto("https://www.youtube.com/watch?v=x");
 // poda
 const po=await p.evaluate(async()=>{
   const s=JSON.stringify({playerResponse:{adPlacements:[1],videoDetails:{id:1}},adSlots:[1]});
   const a=JSON.parse(s);
   const b=await (await fetch("/youtubei/v1/player")).json();
   const c=JSON.parse(await (await fetch("/youtubei/v1/player")).text());
   const d=await new Promise(res=>{const x=new XMLHttpRequest();x.open("GET","/youtubei/v1/player");x.onload=()=>res(JSON.parse(x.responseText));x.send();});
   window.ytInitialPlayerResponse={adPlacements:[1],playerAds:[1],videoDetails:{v:1}};
   const e=window.ytInitialPlayerResponse;
   return {a:!a.adSlots&&!a.playerResponse.adPlacements&&!!a.playerResponse.videoDetails, b:!b.adPlacements&&!b.playerAds&&!b.adSlots&&!!b.streamingData, c:!c.adPlacements&&!!c.streamingData, d:!d.adPlacements&&!!d.streamingData, e:!e.adPlacements&&!e.playerAds&&!!e.videoDetails};});
 chk("poda a lista de anúncios em JSON, fetch (json e texto), XHR e na variável inicial "+JSON.stringify(po),Object.values(po).every(Boolean));
 // monta um player falso
 await p.evaluate(()=>{const pl=document.createElement("div");pl.className="html5-video-player";const v=document.createElement("video");pl.appendChild(v);document.body.appendChild(pl);
   window.__ct=0;Object.defineProperty(v,"currentTime",{configurable:true,get(){return window.__ct;},set(x){window.__ct=x;}});
   window.__dur=NaN;Object.defineProperty(v,"duration",{configurable:true,get(){return window.__dur;}});window.__playN=0;v.play=()=>{window.__playN++;return Promise.resolve();};});
 await p.waitForTimeout(400);
 // tempestade de mudanças na página (comentários, recomendações): o pulador não deve rodar por elas
 const n0=await p.evaluate(()=>window.__tmPulaN);
 await p.evaluate(()=>{const o=document.getElementById("outra");for(let i=0;i<3000;i++){const d=document.createElement("div");d.className="c"+(i%7);o.appendChild(d);if(i%3===0)d.className+=" x";}});
 await p.waitForTimeout(300);
 const n1=await p.evaluate(()=>window.__tmPulaN);
 chk("3000 mudanças fora do player quase não acordam o pulador ("+(n1-n0)+" chamadas)",n1-n0<=4);
 // anúncio começa: mudo e acelerado na hora
 const t0=await p.evaluate(()=>{window.__t0=performance.now();document.querySelector(".html5-video-player").classList.add("ad-showing");return 1;});
 await p.waitForTimeout(30);
 const r1=await p.evaluate(()=>{const v=document.querySelector("video");return {mudo:v.muted,rate:v.playbackRate,ct:window.__ct};});
 chk("anúncio: mudo e 16x em menos de 30 ms "+JSON.stringify(r1),r1.mudo&&r1.rate===16);
 // a duração do anúncio chega depois: avança até o fim
 await p.evaluate(()=>{window.__dur=15;document.querySelector("video").dispatchEvent(new Event("durationchange"));});
 const ct=await p.evaluate(()=>window.__ct);
 chk("quando a duração do anúncio chega, avança até o fim ("+ct+")",ct>14.9&&ct<15);
 // botão Pular aparece: clicado
 await p.evaluate(()=>{window.__clicou=0;const b=document.createElement("button");b.className="ytp-skip-ad-button";b.onclick=()=>window.__clicou++;document.querySelector(".html5-video-player").appendChild(b);});
 await p.waitForTimeout(400);
 chk("botão Pular clicado",await p.evaluate(()=>window.__clicou>0));
 // fim do anúncio: som e velocidade normais
 await p.evaluate(()=>document.querySelector(".html5-video-player").classList.remove("ad-showing"));await p.waitForTimeout(30);
 const r2=await p.evaluate(()=>{const v=document.querySelector("video");return {mudo:v.muted,rate:v.playbackRate};});
 chk("fim do anúncio: som e velocidade normais "+JSON.stringify(r2),!r2.mudo&&r2.rate===1);
 // aviso de bloqueador: some e a música continua
 await p.evaluate(()=>{Object.defineProperty(document.querySelector("video"),"paused",{configurable:true,get(){return true;}});
   const d=document.createElement("tp-yt-paper-dialog");d.appendChild(document.createElement("ytd-enforcement-message-view-model"));document.body.appendChild(d);document.body.appendChild(document.createElement("tp-yt-iron-overlay-backdrop"));});
 await p.waitForTimeout(400);
 const av=await p.evaluate(()=>({dlg:!!document.querySelector("tp-yt-paper-dialog"),fundo:!!document.querySelector("tp-yt-iron-overlay-backdrop"),play:window.__playN}));
 chk("aviso de bloqueador detectado some e a música volta "+JSON.stringify(av),!av.dlg&&!av.fundo&&av.play>0);
 // vigia antigo não roda junto (um só pulador por página)
 chk("o vigia antigo não duplica o pulador",await p.evaluate(c=>eval(c),ab.VIGIA)==="ja");
 // player trocado pela página: o pulador passa a vigiar o novo
 await p.evaluate(()=>{const v=document.querySelector(".html5-video-player");v.remove();const pl=document.createElement("div");pl.className="html5-video-player";pl.appendChild(document.createElement("video"));document.body.appendChild(pl);});
 await p.waitForTimeout(400);
 await p.evaluate(()=>document.querySelector(".html5-video-player").classList.add("ad-interrupting"));await p.waitForTimeout(30);
 chk("player novo também é vigiado",await p.evaluate(()=>{const v=document.querySelector(".html5-video-player video");return v.muted&&v.playbackRate===16;}));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V5.6.1 BLOQUEADOR OK":"V5.6.1 BLOQUEADOR FALHOU");await br.close();process.exit(ok?0:1);
})();
