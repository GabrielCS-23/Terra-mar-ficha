// v5.0.1: bloqueador que corta o anúncio antes de tocar (poda da lista de anúncios no começo do quadro)
const {chromium}=require("playwright");const adblock=require("../app/adblock.js");
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
(async()=>{
 const br=await chromium.launch();const p=await br.newPage();const erros=[];p.on("pageerror",x=>erros.push(x.message));
 const resp={videoDetails:{videoId:"abc",title:"Música"},streamingData:{formats:[1]},adPlacements:[{adPlacementRenderer:{}}],playerAds:[{x:1}],adSlots:[{y:2}],playabilityStatus:{status:"OK"}};
 await p.route("**/youtubei/v1/player**",r=>r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(resp)}));
 await p.route("https://www.youtube.com/embed/**",r=>r.fulfill({status:200,contentType:"text/html",body:"<html><head></head><body><div class='html5-video-player'><video></video></div></body></html>"}));
 await p.addInitScript(adblock.PODA);
 await p.goto("https://www.youtube.com/embed/abc");
 const r=await p.evaluate(async()=>{
  const out={};
  out.parse=JSON.parse(JSON.stringify({playerResponse:{adPlacements:[1],videoDetails:{a:1}}}));
  out.fetchJson=await (await fetch("/youtubei/v1/player?key=1",{method:"POST"})).json();
  out.fetchText=JSON.parse(await (await fetch("/youtubei/v1/player?key=2",{method:"POST"})).text());
  out.xhr=await new Promise(res=>{const x=new XMLHttpRequest();x.open("POST","/youtubei/v1/player?key=3");x.onload=()=>res(JSON.parse(x.responseText));x.send("{}");});
  window.ytInitialPlayerResponse={adPlacements:[1],playerAds:[2],videoDetails:{b:2}};
  out.inicial=window.ytInitialPlayerResponse;
  out.normal=JSON.parse('{"a":1,"b":[1,2,3]}');
  return out;});
 const semAd=o=>o&&!("adPlacements" in o)&&!("playerAds" in o)&&!("adSlots" in o);
 chk("JSON.parse tira a lista de anúncios e mantém o vídeo",semAd(r.parse.playerResponse)&&r.parse.playerResponse.videoDetails.a===1);
 chk("fetch().json() sem anúncios",semAd(r.fetchJson)&&r.fetchJson.videoDetails.videoId==="abc"&&r.fetchJson.streamingData.formats.length===1);
 chk("fetch().text() sem anúncios",semAd(r.fetchText)&&r.fetchText.playabilityStatus.status==="OK");
 chk("XHR sem anúncios",semAd(r.xhr)&&r.xhr.videoDetails.title==="Música");
 chk("ytInitialPlayerResponse sem anúncios",semAd(r.inicial)&&r.inicial.videoDetails.b===2);
 chk("JSON comum continua igual",r.normal.a===1&&r.normal.b.length===3);
 // anúncio que escapar: some e fica mudo no mesmo instante
 const t=await p.evaluate(()=>new Promise(res=>{const pl=document.querySelector(".html5-video-player"),v=pl.querySelector("video");Object.defineProperty(v,"duration",{get:()=>15});
   pl.classList.add("ad-showing");queueMicrotask(()=>{});setTimeout(()=>res({mudo:v.muted,op:getComputedStyle(v).opacity,rate:v.playbackRate,t:v.currentTime}),30);}));
 chk("anúncio que escapar: invisível, mudo e pulado em 30 ms ("+JSON.stringify(t)+")",t.mudo===true&&t.op==="0"&&t.rate===16);
 await p.evaluate(()=>document.querySelector(".html5-video-player").classList.remove("ad-showing"));await p.waitForTimeout(80);
 chk("depois do anúncio: som e velocidade voltam",await p.evaluate(()=>{const v=document.querySelector("video");return !v.muted&&v.playbackRate===1;}));
 chk("rodar duas vezes não duplica",await p.evaluate(s=>eval(s),adblock.PODA)==="ja");
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V5.0.1 OK":"V5.0.1 FALHOU");await br.close();process.exit(ok?0:1);
})();
