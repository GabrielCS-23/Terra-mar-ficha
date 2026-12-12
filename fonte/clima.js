
/* ===== Clima da mesa (v4.20): efeitos sonoros, ambiente em loop e dados animados ===== */
(function(root){
  "use strict";
  var $=function(id){ return document.getElementById(id); };
  function E(tag, cls, txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  var inst=function(){ return root.__terramarInst; }, cli=function(){ return root.__terramarCliente; };
  function vol(k, d){ var I=inst(), v=I&&I.state ? I.state[k] : null; if(v==null){ try{ var x=localStorage.getItem(k==="volEfeitos"?"tmo:volEf":"tmo:volAmb"); if(x!=null) v=+x; }catch(e){} } return Math.max(0,Math.min(100, v==null?d:+v))/100; }
  function modoDados(){ var I=inst(); return (I&&I.state&&I.state.dadosAnim) || "normal"; }

  // ---------- motor de áudio (tudo gerado aqui, sem arquivos nem internet) ----------
  var AC=null, gEf=null, gAmb=null, rev=null, revIn=null, ruidoB=null, ruidoM=null;
  function ctx(){
    if(!AC){
      var K=root.AudioContext||root.webkitAudioContext; if(!K) return null;
      AC=new K(); gEf=AC.createGain(); gAmb=AC.createGain();
      // limitador: trovão e explosão não estouram o som
      var lim=AC.createDynamicsCompressor(); lim.threshold.value=-8; lim.knee.value=6; lim.ratio.value=12; lim.attack.value=0.003; lim.release.value=0.25;
      gEf.connect(lim); gAmb.connect(lim); lim.connect(AC.destination);
      // reverberação de sala de pedra (resposta ao impulso gerada)
      rev=AC.createConvolver(); var n=Math.floor(AC.sampleRate*2.4), ir=AC.createBuffer(2,n,AC.sampleRate);
      for(var c=0;c<2;c++){ var d=ir.getChannelData(c); for(var i=0;i<n;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6); }
      rev.buffer=ir; revIn=AC.createGain(); revIn.gain.value=0.5; revIn.connect(rev); rev.connect(gEf);
      ruidoB=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate); var b=ruidoB.getChannelData(0); for(var j=0;j<b.length;j++) b[j]=Math.random()*2-1;
      ruidoM=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate); var m=ruidoM.getChannelData(0), ult=0; for(var k=0;k<m.length;k++){ ult=(ult+0.02*(Math.random()*2-1))/1.02; m[k]=ult*3.5; }
      volumes();
    }
    if(AC.state==="suspended"){ try{ AC.resume(); }catch(e){} }
    return AC;
  }
  function volumes(){ if(!AC) return; var t=AC.currentTime; gEf.gain.setTargetAtTime(vol("volEfeitos",70)*0.9, t, 0.03); gAmb.gain.setTargetAtTime(vol("volAmbiente",45)*0.8, t, 0.08); }
  function ruido(marrom, ate){ var s=AC.createBufferSource(); s.buffer=marrom?ruidoM:ruidoB; s.loop=true; return s; }
  function env(g, t, a, pico, d, fim){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002,pico), t+a); g.gain.exponentialRampToValueAtTime(fim||0.0001, t+a+d); }
  function filtro(tipo, f, q){ var x=AC.createBiquadFilter(); x.type=tipo; x.frequency.value=f; if(q!=null) x.Q.value=q; return x; }
  function osc(tipo, f){ var o=AC.createOscillator(); o.type=tipo; o.frequency.value=f; return o; }
  function ligar(){ for(var i=0;i<arguments.length-1;i++) arguments[i].connect(arguments[i+1]); return arguments[arguments.length-1]; }
  function batida(t, f, dur, nivel, dest, alvoF){ var o=osc("sine",f), g=AC.createGain(); o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(alvoF||f*0.5, t+dur); env(g,t,0.004,nivel,dur); ligar(o,g,dest); o.start(t); o.stop(t+dur+0.05); }
  function rajada(t, dur, nivel, dest, tipo, f, q, marrom){ var s=ruido(marrom), fl=filtro(tipo||"bandpass", f||2000, q==null?1:q), g=AC.createGain(); env(g,t,0.003,nivel,dur); ligar(s,fl,g,dest); s.start(t, Math.random()*2); s.stop(t+dur+0.05); return fl; }
  function metal(t, f, dur, nivel, dest, parc){ (parc||[1,2.76,5.4,8.93]).forEach(function(r,i){ var o=osc("sine",f*r), g=AC.createGain(); env(g,t,0.002,nivel/(i+1.2),dur/(1+i*0.5)); ligar(o,g,dest); o.start(t); o.stop(t+dur+0.1); }); }

  var EFEITOS={
    porta:{ n:"Porta", i:"🚪", f:function(t,d){ var o=osc("sawtooth",110), lf=osc("sine",7), lg=AC.createGain(), bp=filtro("bandpass",800,9), g=AC.createGain(); lg.gain.value=30; ligar(lf,lg); lg.connect(o.frequency); o.frequency.setValueAtTime(95,t); o.frequency.linearRampToValueAtTime(170,t+0.6); o.frequency.linearRampToValueAtTime(120,t+1.3); env(g,t,0.15,0.35,1.2); ligar(o,bp,g,d); g.connect(revIn); o.start(t); lf.start(t); o.stop(t+1.5); lf.stop(t+1.5); batida(t+1.35,80,0.35,0.9,d,40); rajada(t+1.35,0.18,0.5,d,"lowpass",400,0.7,true); } },
    espada:{ n:"Espadas", i:"⚔", f:function(t,d){ [0,0.16].forEach(function(o,i){ rajada(t+o,0.05,0.7,d,"highpass",3000,0.7); metal(t+o,1350+i*260,1.1,0.32,d,[1,2.76,5.4,8.93,11.3]); metal(t+o,1350+i*260,1.1,0.12,revIn); }); } },
    trovao:{ n:"Trovão", i:"⛈", f:function(t,d){ var c=rajada(t,0.25,0.9,d,"highpass",1500,0.5); var s=ruido(true), lp=filtro("lowpass",900,0.6), g=AC.createGain(); lp.frequency.setValueAtTime(900,t+0.05); lp.frequency.exponentialRampToValueAtTime(110,t+3.2); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(1.6,t+0.12); for(var k=1;k<8;k++) g.gain.exponentialRampToValueAtTime(0.25+Math.random()*1.1, t+0.12+k*0.35); g.gain.exponentialRampToValueAtTime(0.0001,t+4); ligar(s,lp,g,d); g.connect(revIn); s.start(t); s.stop(t+4.1); } },
    rugido:{ n:"Rugido", i:"🐉", f:function(t,d){ var o=osc("sawtooth",80), o2=osc("square",54), vb=osc("sine",9), vg=AC.createGain(), ws=AC.createWaveShaper(), lp=filtro("lowpass",700,1.5), g=AC.createGain(); var cv=new Float32Array(256); for(var i=0;i<256;i++){ var x=i/128-1; cv[i]=Math.tanh(x*3); } ws.curve=cv; vg.gain.value=9; ligar(vb,vg); vg.connect(o.frequency); vg.connect(o2.frequency); o.frequency.setValueAtTime(95,t); o.frequency.linearRampToValueAtTime(70,t+1.6); o2.frequency.setValueAtTime(62,t); o2.frequency.linearRampToValueAtTime(48,t+1.6); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.7,t+0.35); g.gain.setValueAtTime(0.7,t+1.1); g.gain.exponentialRampToValueAtTime(0.0001,t+2); o.connect(ws); o2.connect(ws); ligar(ws,lp,g,d); g.connect(revIn); [o,o2,vb].forEach(function(x){ x.start(t); x.stop(t+2.1); }); var r=rajada(t,1.8,0.25,d,"bandpass",500,0.8,true); } },
    moedas:{ n:"Moedas", i:"🪙", f:function(t,d){ for(var k=0;k<11;k++){ var o=t+Math.random()*0.55+k*0.02; metal(o,2600+Math.random()*2600,0.22+Math.random()*0.2,0.18,d,[1,2.2,3.9]); rajada(o,0.02,0.15,d,"highpass",5000,0.7); } } },
    magia:{ n:"Magia", i:"✨", f:function(t,d){ [880,1109,1319,1760,2217,2637].forEach(function(f,i){ var o=osc("sine",f), tr=osc("sine",6+i), tg=AC.createGain(), g=AC.createGain(); tg.gain.value=0.3; ligar(tr,tg); tg.connect(g.gain); env(g,t+i*0.07,0.02,0.22,1.6); ligar(o,g,d); g.connect(revIn); o.start(t+i*0.07); tr.start(t+i*0.07); o.stop(t+2.2); tr.stop(t+2.2); }); var s=ruido(false), bp=filtro("bandpass",1500,3), g2=AC.createGain(); bp.frequency.setValueAtTime(600,t); bp.frequency.exponentialRampToValueAtTime(6000,t+1.2); env(g2,t,0.4,0.25,0.9); ligar(s,bp,g2,d); g2.connect(revIn); s.start(t); s.stop(t+1.6); } },
    sino:{ n:"Sino", i:"🔔", f:function(t,d){ var f0=440; [[0.56,4],[0.92,3.6],[1.19,3],[1.71,2.4],[2,2.2],[2.74,1.8],[3,1.6],[3.76,1.2],[4.07,1]].forEach(function(p,i){ var o=osc("sine",f0*p[0]), g=AC.createGain(); env(g,t,0.003,0.3/(1+i*0.35),p[1]); ligar(o,g,d); g.connect(revIn); o.start(t); o.stop(t+p[1]+0.1); }); } },
    explosao:{ n:"Explosão", i:"💥", f:function(t,d){ var s=ruido(false), lp=filtro("lowpass",4000,0.7), ws=AC.createWaveShaper(), g=AC.createGain(); var cv=new Float32Array(256); for(var i=0;i<256;i++){ var x=i/128-1; cv[i]=Math.tanh(x*5); } ws.curve=cv; lp.frequency.setValueAtTime(4000,t); lp.frequency.exponentialRampToValueAtTime(160,t+2.4); env(g,t,0.01,1.3,2.6); ligar(s,lp,ws,g,d); g.connect(revIn); s.start(t); s.stop(t+2.8); batida(t,90,1.2,1.2,d,30); } },
    flecha:{ n:"Flecha", i:"🏹", f:function(t,d){ var s=ruido(false), bp=filtro("bandpass",700,4), g=AC.createGain(); bp.frequency.setValueAtTime(700,t); bp.frequency.exponentialRampToValueAtTime(3500,t+0.28); env(g,t,0.18,0.5,0.12); ligar(s,bp,g,d); s.start(t); s.stop(t+0.4); batida(t+0.32,190,0.25,0.9,d,60); rajada(t+0.32,0.04,0.5,d,"bandpass",2500,2); } },
    passos:{ n:"Passos", i:"👣", f:function(t,d){ for(var k=0;k<5;k++){ var o=t+k*0.42+Math.random()*0.05; rajada(o,0.09,0.6,d,"lowpass",350+Math.random()*120,1,true); rajada(o+0.01,0.03,0.2,d,"bandpass",1800,1.2); } } },
    uivo:{ n:"Uivo", i:"🐺", f:function(t,d){ var o=osc("sawtooth",420), lp=filtro("lowpass",1400,4), vb=osc("sine",5.5), vg=AC.createGain(), g=AC.createGain(); vg.gain.value=7; ligar(vb,vg); vg.connect(o.frequency); o.frequency.setValueAtTime(380,t); o.frequency.exponentialRampToValueAtTime(720,t+0.7); o.frequency.setValueAtTime(720,t+1.6); o.frequency.exponentialRampToValueAtTime(420,t+2.6); env(g,t,0.5,0.32,2.2); ligar(o,lp,g,d); g.connect(revIn); g.connect(revIn); o.start(t); vb.start(t); o.stop(t+2.9); vb.stop(t+2.9); } },
    coracao:{ n:"Coração", i:"❤", f:function(t,d){ for(var k=0;k<4;k++){ var o=t+k*0.85; batida(o,60,0.18,1.1,d,38); batida(o+0.22,54,0.2,0.8,d,34); } } },
    // usados pela ficha
    dado:{ n:"Dado", i:"🎲", f:function(t,d){ var n=6+Math.floor(Math.random()*4); for(var k=0;k<n;k++){ var o=t+Math.pow(k/n,1.6)*0.6; rajada(o,0.025,0.35*(1-k/n*0.6),d,"bandpass",1800+Math.random()*2400,3); } } },
    critico:{ n:"Crítico", i:"🌟", f:function(t,d){ [523,659,784,1047].forEach(function(f,i){ var o=osc("triangle",f), g=AC.createGain(); env(g,t+0.05*i,0.04,0.18,1.4); ligar(o,g,d); g.connect(revIn); o.start(t+0.05*i); o.stop(t+1.8); }); EFEITOS.magia.f(t,d); } },
    falha:{ n:"Falha", i:"💀", f:function(t,d){ var o=osc("sawtooth",220), lp=filtro("lowpass",900,6), g=AC.createGain(); o.frequency.setValueAtTime(220,t); o.frequency.exponentialRampToValueAtTime(70,t+0.9); lp.frequency.setValueAtTime(1200,t); lp.frequency.exponentialRampToValueAtTime(200,t+0.9); env(g,t,0.02,0.35,0.95); ligar(o,lp,g,d); o.start(t); o.stop(t+1.1); } }
  };
  var ORDEM_EF=["porta","espada","trovao","rugido","moedas","magia","sino","explosao","flecha","passos","uivo","coracao","bau","segredo","item","cura","golpe","portal"];
  var NOVOS={ bau:{ n:"Baú", i:"🧰", r:"moedas" }, segredo:{ n:"Segredo", i:"🗝", r:"magia" }, item:{ n:"Item", i:"🏆", r:"sino" }, cura:{ n:"Cura", i:"💚", r:"magia" }, golpe:{ n:"Golpe", i:"👊", r:"coracao" }, portal:{ n:"Portal", i:"🌀", r:"magia" } };
  Object.keys(NOVOS).forEach(function(k){ EFEITOS[k]={ n:NOVOS[k].n, i:NOVOS[k].i, f:function(t,d){ EFEITOS[NOVOS[k].r].f(t,d); } }; });
  // os efeitos embutidos são arquivos (assets/sfx): gerados com qualidade de estúdio e volume igual entre si;
  // se o arquivo faltar, o som é gerado na hora pelo motor acima
  var tocados=[];   // os últimos efeitos tocados neste aparelho (para conferência)
  function arquivo(id){ return "assets/sfx/"+id+".ogg"; }
  function tocarLocal(id){
    tocados.push(id); if(tocados.length>30) tocados.shift();
    var v=vol("volEfeitos",70); if(v<=0) return true;
    var C=cli(), url=null;
    if(EFEITOS[id]) url=arquivo(id);
    else { var s=C && C.clima && (C.clima.sons||[]).filter(function(x){ return x.id===id; })[0]; if(!s) return false; url = s.arq ? (C.urlHttp()+"/sons/"+s.arq) : s.url; }
    try{
      var a=new Audio(url); a.volume=v; var feito=false;
      var cai=function(){ if(feito) return; feito=true; if(EFEITOS[id]){ var c=ctx(); if(c) try{ EFEITOS[id].f(c.currentTime+0.03, gEf); }catch(x){} } };
      a.onerror=cai; var p=a.play(); if(p && p.catch) p.catch(function(e){ if(e && e.name==="NotSupportedError") cai(); });
    }catch(x){}
    return true;
  }

  // ---------- ambiente em loop (arquivos longos, com troca cruzada entre duas cópias) ----------
  var AMB={ chuva:{ n:"Chuva", i:"🌧" }, vento:{ n:"Vento", i:"🌬" }, fogueira:{ n:"Fogueira", i:"🔥" }, floresta:{ n:"Floresta", i:"🌲" }, mar:{ n:"Mar", i:"🌊" }, taverna:{ n:"Taverna", i:"🍺" }, caverna:{ n:"Caverna", i:"🕳" }, noite:{ n:"Noite", i:"🌙" } };
  var ORDEM_AMB=["chuva","vento","fogueira","floresta","mar","taverna","caverna","noite"];
  var ativos={}, relogio=null, CRUZA=2.5;
  function novoEl(k){ var a=new Audio("assets/sfx/amb-"+k+".ogg"); a.preload="auto"; a.volume=0; return a; }
  function tiqueAmb(){
    var va=vol("volAmbiente",45);
    Object.keys(ativos).forEach(function(k){
      var A=ativos[k], el=A.els[A.cur], out=A.els[1-A.cur];
      A.nivel += (A.alvo - A.nivel) * (A.alvo > A.nivel ? 0.06 : 0.09);   // entra e sai suave
      if(A.alvo===0 && A.nivel<0.004){ A.els.forEach(function(e){ try{ e.pause(); }catch(x){} e.src=""; }); delete ativos[k]; return; }
      // perto do fim: a outra cópia começa e as duas se cruzam
      if(el.duration && isFinite(el.duration) && el.currentTime > el.duration - CRUZA && !A.trocando){ A.trocando=true; out.currentTime=0; var p=out.play(); if(p&&p.catch) p.catch(function(){}); A.cur=1-A.cur; A.desde=Date.now(); }
      var f = A.trocando ? Math.min(1, (Date.now()-A.desde)/(CRUZA*1000)) : 1;
      if(A.trocando && f>=1){ A.trocando=false; try{ A.els[1-A.cur].pause(); }catch(x){} }
      var g=A.nivel*va;
      A.els[A.cur].volume=Math.max(0,Math.min(1,g*Math.sqrt(f)));
      A.els[1-A.cur].volume=A.trocando ? Math.max(0,Math.min(1,g*Math.sqrt(1-f))) : 0;
    });
    if(!Object.keys(ativos).length && relogio){ clearInterval(relogio); relogio=null; }
  }
  function ambiente(estado){
    estado=estado||{};
    ORDEM_AMB.forEach(function(k){
      var alvo=+estado[k]||0, A=ativos[k];
      if(alvo>0 && !A){ A=ativos[k]={ els:[novoEl(k), novoEl(k)], cur:0, nivel:0, alvo:alvo, trocando:false }; var p=A.els[0].play(); if(p&&p.catch) p.catch(function(){}); }
      else if(A) A.alvo = alvo>0 ? alvo : 0;
    });
    if(Object.keys(ativos).length && !relogio) relogio=setInterval(tiqueAmb, 100);
  }
  function parar(){ ambiente({}); }
  function ligados(){ return Object.keys(ativos).filter(function(k){ return ativos[k].alvo>0; }); }

  // ---------- dados animados ----------
  var FORMAS={
    4:"M50 8 L92 84 L8 84 Z",
    6:"M16 16 H84 V84 H16 Z",
    8:"M50 4 L94 50 L50 96 L6 50 Z",
    10:"M50 4 L92 40 L50 96 L8 40 Z",
    12:"M50 4 L93 35 L77 88 L23 88 L7 35 Z",
    20:"M50 3 L92 27 L92 73 L50 97 L8 73 L8 27 Z"
  };
  var FACETAS={ 20:"M50 3 L28 62 L72 62 Z M28 62 L8 73 M72 62 L92 73 M50 3 L8 27 M50 3 L92 27 M28 62 L50 97 L72 62", 12:"M50 4 L50 30 M50 30 L28 44 L35 70 L65 70 L72 44 Z M7 35 L28 44 M93 35 L72 44 M23 88 L35 70 M77 88 L65 70", 10:"M50 4 L30 52 L50 64 L70 52 Z M8 40 L30 52 M92 40 L70 52 M50 64 L50 96", 8:"M6 50 L94 50 M50 4 L50 96", 4:"M50 8 L50 60 L8 84 M50 60 L92 84", 6:"M16 16 L28 28 M84 16 L72 28 M16 84 L28 72 M84 84 L72 72 M28 28 H72 V72 H28 Z" };
  function forma(f){ return f<=4?4 : f<=6?6 : f<=8?8 : f<=10?10 : f<=12?12 : (f===100?10:20); }
  function cssDados(){
    if($("tmo-dd-css")) return;
    var s=E("style"); s.id="tmo-dd-css";
    s.textContent=[
      "#tmo-dd{position:fixed;left:50%;top:44%;transform:translate(-50%,-50%);z-index:99994;display:flex;gap:14px;pointer-events:none;align-items:center;justify-content:center}",
      "#tmo-dd .d{position:relative;width:118px;height:118px;filter:drop-shadow(0 10px 22px rgba(0,0,0,.6));animation:tmo-ddRola var(--dur) cubic-bezier(.2,.75,.25,1) both}",
      "#tmo-dd.mult .d{width:84px;height:84px}",
      "#tmo-dd .d svg{width:100%;height:100%;overflow:visible}#tmo-dd .d .f{fill:url(#tmo-ddG);stroke:#f6e6bd;stroke-width:2.4;stroke-linejoin:round}#tmo-dd .d .fc{fill:none;stroke:rgba(255,240,200,.45);stroke-width:1.4}",
      "#tmo-dd .d b{position:absolute;left:0;right:0;top:50%;transform:translateY(-46%);text-align:center;font:700 34px Cinzel,Georgia,serif;color:#1a0f02;text-shadow:0 1px 0 rgba(255,240,200,.6)}#tmo-dd.mult .d b{font-size:26px}",
      "#tmo-dd .d.f4 b{transform:translateY(-22%)}",
      "#tmo-dd .d.fora{opacity:.35;filter:grayscale(.6) drop-shadow(0 6px 12px rgba(0,0,0,.5))}",
      "#tmo-dd .d.fim b{animation:tmo-ddN .35s ease}",
      "@keyframes tmo-ddRola{0%{transform:translate(var(--x0),-160px) rotate(var(--r0)) scale(.55);opacity:0}15%{opacity:1}70%{transform:translate(0,8px) rotate(calc(var(--r0) * -.08)) scale(1.04)}85%{transform:translate(0,-6px) rotate(3deg) scale(1)}100%{transform:translate(0,0) rotate(0) scale(1)}}",
      "@keyframes tmo-ddN{from{transform:translateY(-46%) scale(1.6);opacity:.3}}",
      "#tmo-dd .raio{position:absolute;left:50%;top:50%;width:420px;height:420px;margin:-210px 0 0 -210px;border-radius:50%;background:conic-gradient(from 0deg,transparent 0 6deg,rgba(255,226,150,.55) 7deg 10deg,transparent 11deg 30deg,rgba(255,226,150,.4) 31deg 33deg,transparent 34deg 60deg,rgba(255,226,150,.5) 61deg 64deg,transparent 65deg 90deg,rgba(255,226,150,.45) 91deg 94deg,transparent 95deg 120deg,rgba(255,226,150,.5) 121deg 124deg,transparent 125deg 150deg,rgba(255,226,150,.45) 151deg 154deg,transparent 155deg 180deg,rgba(255,226,150,.55) 181deg 184deg,transparent 185deg 210deg,rgba(255,226,150,.4) 211deg 214deg,transparent 215deg 240deg,rgba(255,226,150,.5) 241deg 244deg,transparent 245deg 270deg,rgba(255,226,150,.45) 271deg 274deg,transparent 275deg 300deg,rgba(255,226,150,.5) 301deg 304deg,transparent 305deg 330deg,rgba(255,226,150,.45) 331deg 334deg,transparent 335deg);-webkit-mask:radial-gradient(circle,#000 20%,transparent 70%);mask:radial-gradient(circle,#000 20%,transparent 70%);animation:tmo-ddRaio 1.6s ease-out both;z-index:-1}",
      "@keyframes tmo-ddRaio{from{transform:scale(.2) rotate(0);opacity:0}30%{opacity:1}to{transform:scale(1.15) rotate(40deg);opacity:0}}",
      "#tmo-dd .rot{position:absolute;top:calc(100% + 10px);left:50%;transform:translateX(-50%);white-space:nowrap;font:700 13px Cinzel,Georgia,serif;letter-spacing:.24em;text-transform:uppercase;color:#ffe9b0;text-shadow:0 2px 10px #000,0 0 16px rgba(216,180,106,.8);animation:tmo-ddRot .5s ease both}",
      "#tmo-dd.falha .rot{color:#ffb3bf;text-shadow:0 2px 10px #000,0 0 16px rgba(192,54,75,.9)}",
      "@keyframes tmo-ddRot{from{opacity:0;transform:translate(-50%,8px)}}",
      "#tmo-dd.falha .d{animation:tmo-ddRola var(--dur) cubic-bezier(.2,.75,.25,1) both,tmo-ddTreme .45s ease calc(var(--dur) - 40ms) 1}#tmo-dd.falha .d .f{stroke:#ff8fa0}",
      "@keyframes tmo-ddTreme{25%{transform:translateX(-6px) rotate(-3deg)}50%{transform:translateX(5px) rotate(2deg)}75%{transform:translateX(-3px)}}",
      "#tmo-dd.crit .d .f{stroke:#fff5cf}#tmo-dd.crit .d{filter:drop-shadow(0 0 18px rgba(255,220,140,.9)) drop-shadow(0 10px 22px rgba(0,0,0,.6))}",
      "#tmo-dd.sai{transition:opacity .35s ease;opacity:0}",
      "@media (prefers-reduced-motion:reduce){#tmo-dd .d{animation:none!important}#tmo-dd .raio{animation:none;opacity:.5}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  var tDado=null, tTroca=null;
  function aoRolar(o){
    var m=modoDados(); if(m==="off" || !o || !o.faces) return;
    var faces=Math.max(2, o.faces|0), vals;
    if(Array.isArray(o.dados) && o.dados.length) vals=o.dados.slice(0,6).map(function(v){ return { v:v }; });
    else if(o.nat!=null) vals=[{ v:o.nat }];
    else return;
    if(o.par && o.par.length===2 && vals.length===1) vals=o.par.map(function(p){ return { v:p.valor, fora:!p.escolhido }; });
    var crit = o.crit || (faces===20 && o.nat===20 && /extremo|Sucesso/.test(o.veredito||"")), falha = o.falha || (faces===20 && o.nat===1 && /Falha/.test(o.veredito||""));
    cssDados();
    var velho=$("tmo-dd"); if(velho) velho.remove(); clearTimeout(tDado); clearInterval(tTroca);
    var dur = m==="rapido" ? 520 : 1050;
    var w=E("div"); w.id="tmo-dd"; w.setAttribute("aria-hidden","true"); if(vals.length>1) w.classList.add("mult"); if(crit) w.classList.add("crit"); if(falha) w.classList.add("falha");
    var NS="http://www.w3.org/2000/svg", fm=forma(faces);
    var nums=[];
    vals.forEach(function(x,i){
      var d=E("div","d f"+fm+(x.fora?" fora":"")); d.style.setProperty("--dur",dur+"ms"); d.style.setProperty("--r0",(Math.random()<0.5?-1:1)*(320+Math.random()*400)+"deg"); d.style.setProperty("--x0",((i-(vals.length-1)/2)*40+(Math.random()*60-30))+"px"); d.style.animationDelay=(i*60)+"ms";
      var svg=document.createElementNS(NS,"svg"); svg.setAttribute("viewBox","0 0 100 100");
      if(i===0){ var defs=document.createElementNS(NS,"defs"), lg=document.createElementNS(NS,"linearGradient"); lg.setAttribute("id","tmo-ddG"); lg.setAttribute("x1","0"); lg.setAttribute("y1","0"); lg.setAttribute("x2","1"); lg.setAttribute("y2","1"); [["0","#fff1c9"],["0.45","#d8b46a"],["1","#8a6a1f"]].forEach(function(s){ var st=document.createElementNS(NS,"stop"); st.setAttribute("offset",s[0]); st.setAttribute("stop-color",s[1]); lg.appendChild(st); }); defs.appendChild(lg); svg.appendChild(defs); }
      var p=document.createElementNS(NS,"path"); p.setAttribute("d",FORMAS[fm]); p.setAttribute("class","f"); svg.appendChild(p);
      if(FACETAS[fm]){ var p2=document.createElementNS(NS,"path"); p2.setAttribute("d",FACETAS[fm]); p2.setAttribute("class","fc"); svg.appendChild(p2); }
      d.appendChild(svg); var b=E("b",null,String(1+Math.floor(Math.random()*faces))); d.appendChild(b); w.appendChild(d); nums.push([b,x.v,d]);
    });
    // o cartão da ficha já escreve "Sucesso extremo"/"Falha extrema": aqui fica só o efeito (brilho e raios, ou tremor)
    document.body.appendChild(w);
    tTroca=setInterval(function(){ nums.forEach(function(n){ n[0].textContent=String(1+Math.floor(Math.random()*faces)); }); }, 70);
    try{ if(vol("volEfeitos",70)>0) tocarLocal("dado"); }catch(e){}
    setTimeout(function(){
      clearInterval(tTroca);
      nums.forEach(function(n){ n[0].textContent=String(n[1]); n[2].classList.add("fim"); });
      if(crit){ var r=E("div","raio"); w.insertBefore(r, w.firstChild); try{ tocarLocal("critico"); }catch(e){} }
      if(falha){ try{ tocarLocal("falha"); }catch(e){} }
    }, dur);
    tDado=setTimeout(function(){ w.classList.add("sai"); setTimeout(function(){ w.remove(); }, 380); }, dur + (crit||falha ? 1400 : 700));
  }

  // ---------- mensagens da mesa ----------
  function aoMsg(m){
    if(m.k==="som") tocarLocal(m.id);
    else if(m.k==="estado" && m.clima){ ambiente(m.clima.amb||{}); pintaSec(); }
  }

  // ---------- seção "Sons & Clima" no Painel do Mestre ----------
  var soMim=false;
  function corpo(body){
    css();
    var C=cli(), r=E("div","tmo-rol tmo-cl2"); r.id="tmo-cl2"; body.appendChild(r);
    var hd=E("div","hd"), ht=E("div"); ht.appendChild(E("h5",null,"Sons & Clima")); ht.appendChild(E("span",null,"Efeitos tocam para toda a mesa; o ambiente fica em loop por baixo da música. Cada um ajusta os volumes nas Opções da ficha."));
    hd.appendChild(ht);
    var sm=E("label","sm"), ck=E("input"); ck.type="checkbox"; ck.checked=soMim; ck.onchange=function(){ soMim=ck.checked; }; sm.appendChild(ck); sm.appendChild(document.createTextNode("Só ouvir aqui (testar)")); hd.appendChild(sm);
    r.appendChild(hd);
    // efeitos
    var s1=E("div","sec"); s1.appendChild(E("h6",null,"Efeitos")); var g=E("div","efs"); s1.appendChild(g); r.appendChild(s1);
    ORDEM_EF.forEach(function(k){ var e=EFEITOS[k], b=E("button","ef"); b.type="button"; b.appendChild(E("i",null,e.i)); b.appendChild(E("span",null,e.n)); b.setAttribute("aria-label","Tocar "+e.n+" para a mesa"); b.onclick=function(){ dispara(k, b); }; g.appendChild(b); });
    // efeitos do mestre
    var s2=E("div","sec"); s2.appendChild(E("h6",null,"Meus efeitos")); var g2=E("div","efs meus"); s2.appendChild(g2); r.appendChild(s2);
    var sons=(C.clima&&C.clima.sons)||[];
    if(!sons.length) g2.appendChild(E("div","vz","Nenhum ainda. Adicione um arquivo de áudio (até 4 MB) ou o link direto de um .mp3/.ogg."));
    sons.forEach(function(s){ var w=E("div","efw"), b=E("button","ef"); b.type="button"; b.appendChild(E("i",null,s.ico||"🔊")); b.appendChild(E("span",null,s.nome)); b.title=s.arq?"Arquivo guardado na mesa":s.url; b.setAttribute("aria-label","Tocar "+s.nome+" para a mesa"); b.onclick=function(){ dispara(s.id, b); };
      var x=E("button","x","×"); x.type="button"; x.title="Apagar efeito"; x.setAttribute("aria-label","Apagar "+s.nome); x.onclick=function(){ if(x.dataset.c){ C.climaOp({ k:"del", id:s.id }); return; } x.dataset.c="1"; x.textContent="Apagar?"; x.classList.add("cf"); setTimeout(function(){ if(x.isConnected){ x.dataset.c=""; x.textContent="×"; x.classList.remove("cf"); } },3000); };
      w.appendChild(b); w.appendChild(x); g2.appendChild(w); });
    var ad=E("div","add"), nm=E("input"); nm.type="text"; nm.maxLength=30; nm.placeholder="Nome (ex.: Grito do lich)"; nm.setAttribute("aria-label","Nome do efeito");
    var ic=E("select"); ic.setAttribute("aria-label","Ícone do efeito"); ["🔊","👻","🗡","🐺","🐉","🔥","⚡","🌊","🎺","🥁","🕯","🧪","💀","👑"].forEach(function(i){ var o=E("option",null,i); o.value=i; ic.appendChild(o); });
    var ur=E("input"); ur.type="url"; ur.placeholder="https://… .mp3 (ou escolha um arquivo)"; ur.setAttribute("aria-label","Link do áudio");
    var fi=E("input"); fi.type="file"; fi.accept="audio/*"; fi.style.display="none";
    var bf=E("button","tmo-bt s p","Arquivo…"); bf.type="button"; bf.onclick=function(){ fi.click(); };
    var ba=E("button","tmo-bt grd","Adicionar"); ba.type="button";
    var arq=null; fi.onchange=function(){ var f=fi.files&&fi.files[0]; if(!f) return; if(f.size>4*1024*1024){ C.aviso("O arquivo passa de 4 MB."); fi.value=""; return; } var fr=new FileReader(); fr.onload=function(){ arq=String(fr.result); ur.value=""; ur.placeholder="📎 "+f.name; if(!nm.value) nm.value=f.name.replace(/\.[a-z0-9]{2,5}$/i,"").slice(0,30); }; fr.readAsDataURL(f); };
    ba.onclick=function(){ var n=nm.value.trim(); if(!n){ nm.focus(); C.aviso("Dê um nome ao efeito."); return; } if(arq) C.climaOp({ k:"add", nome:n, dados:arq, ico:ic.value }); else if(ur.value.trim()) C.climaOp({ k:"add", nome:n, url:ur.value.trim(), ico:ic.value }); else { C.aviso("Escolha um arquivo ou cole o link do áudio."); return; } arq=null; nm.value=""; ur.value=""; ur.placeholder="https://… .mp3 (ou escolha um arquivo)"; fi.value=""; };
    [ic,nm,ur,bf,ba,fi].forEach(function(x){ ad.appendChild(x); }); s2.appendChild(ad);
    // ambiente
    var s3=E("div","sec"), h3=E("div","h3"); h3.appendChild(E("h6",null,"Ambiente")); var pa=E("button","tmo-bt s p","Parar tudo"); pa.type="button"; pa.onclick=function(){ mandaAmb({}); }; h3.appendChild(pa); s3.appendChild(h3);
    var ga=E("div","ams"); s3.appendChild(ga); r.appendChild(s3);
    var amb=Object.assign({}, (C.clima&&C.clima.amb)||{});
    ORDEM_AMB.forEach(function(k){
      var a=AMB[k], on=amb[k]>0, c=E("div","am"+(on?" on":"")), tg=E("button","tg"); tg.type="button"; tg.setAttribute("aria-pressed",on?"true":"false"); tg.setAttribute("aria-label",(on?"Desligar ":"Ligar ")+a.n);
      tg.appendChild(E("i",null,a.i)); tg.appendChild(E("b",null,a.n)); tg.appendChild(E("small",null,on?"tocando":"desligado"));
      var sl=E("input"); sl.type="range"; sl.min="5"; sl.max="100"; sl.value=String(Math.round((amb[k]||0.6)*100)); sl.setAttribute("aria-label","Intensidade de "+a.n); sl.disabled=!on;
      tg.onclick=function(){ var n=Object.assign({}, (C.clima&&C.clima.amb)||{}); if(n[k]>0) delete n[k]; else n[k]=Math.max(0.05,(+sl.value||60)/100); mandaAmb(n); };
      var tsl=null; sl.oninput=function(){ clearTimeout(tsl); tsl=setTimeout(function(){ var n=Object.assign({}, (C.clima&&C.clima.amb)||{}); if(!(n[k]>0)) return; n[k]=(+sl.value)/100; mandaAmb(n); },250); };
      c.appendChild(tg); c.appendChild(sl); ga.appendChild(c);
    });
    // rolagens
    var s4=E("div","sec"); s4.appendChild(E("h6",null,"Rolagens"));
    var l1=E("label","sm"), c1=E("input"); c1.type="checkbox"; c1.checked=!!(C.cfg&&C.cfg.rolagemSecreta); c1.onchange=function(){ C.cfg.rolagemSecreta=c1.checked; try{ root.__terramarOnlineSalvar && root.__terramarOnlineSalvar(C.cfg); }catch(e){} pintaSec(); };
    l1.appendChild(c1); l1.appendChild(document.createTextNode("Minhas rolagens são secretas (só eu vejo o resultado; entram no Diário como segredo)")); s4.appendChild(l1);
    s4.appendChild(E("div","dica","No chat, /s 1d20 rola em segredo uma vez. As rolagens de cada criatura (públicas ou secretas) se escolhem no Bestiário."));
    r.appendChild(s4);
    r.dataset.sig=sigSec();
  }
  function mandaAmb(n){ var C=cli(); if(soMim){ ambiente(n); return; } C.climaOp({ k:"amb", amb:n }); }
  function dispara(id, b){ var C=cli(); if(soMim){ tocarLocal(id); } else C.climaOp({ k:"som", id:id }); if(b){ b.classList.remove("toca"); void b.offsetWidth; b.classList.add("toca"); } }
  function sigSec(){ var C=cli(); return JSON.stringify([C&&C.clima, C&&C.cfg&&C.cfg.rolagemSecreta]); }
  function pintaSec(){ var r=$("tmo-cl2"); if(!r) return; if(r.dataset.sig===sigSec()) return; var a=document.activeElement; if(a && r.contains(a) && /^(INPUT|SELECT)$/.test(a.tagName) && a.type!=="checkbox" && a.type!=="range") return; var body=r.parentNode; body.textContent=""; corpo(body); }
  function css(){
    if($("tmo-cl2-css")) return;
    var s=E("style"); s.id="tmo-cl2-css";
    s.textContent=[
      ".tmo-cl2{display:flex;flex-direction:column;gap:14px;padding-bottom:22px;color:#e9eef5;font:13px Saira,system-ui,sans-serif}",
      ".tmo-cl2 .hd{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 18px;border:1px solid #b98f47;border-radius:2px 20px 2px 20px;background:linear-gradient(110deg,rgba(27,68,104,.85),rgba(13,33,54,.85))}",
      ".tmo-cl2 .hd h5{margin:0;font:700 18px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#f6e6bd}.tmo-cl2 .hd span{display:block;margin-top:4px;font-size:12.5px;color:#c9d6e4;max-width:640px}",
      ".tmo-cl2 .sm{display:flex;gap:8px;align-items:center;font-size:12.5px;color:#c9d6e4;cursor:pointer}.tmo-cl2 .sm input{accent-color:#d8b46a;width:16px;height:16px}",
      ".tmo-cl2 .sec{padding:12px;background:rgba(0,0,0,.22);border:1px solid #2c4a6b;border-radius:2px 14px 2px 14px;display:flex;flex-direction:column;gap:10px}.tmo-cl2 .sec h6{margin:0;font:700 10.5px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#d8b46a}",
      ".tmo-cl2 .efs{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px}",
      ".tmo-cl2 .ef{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:84px;padding:10px 6px;text-align:center;background:linear-gradient(180deg,rgba(27,68,104,.9),rgba(8,22,38,.9));border:1px solid #2c4a6b;border-radius:2px 14px 2px 14px;transition:border-color .15s,transform .1s}",
      ".tmo-cl2 .ef i{font-style:normal;font-size:26px;line-height:1}.tmo-cl2 .ef span{font:700 10.5px Cinzel,Georgia,serif;letter-spacing:.12em;text-transform:uppercase;color:#f6e6bd;word-break:break-word}",
      ".tmo-cl2 .ef:hover{border-color:#d8b46a}.tmo-cl2 .ef:active{transform:scale(.97)}.tmo-cl2 .ef:focus-visible{outline:2px solid #f6c453}.tmo-cl2 .ef.toca{animation:tmo-clT .6s ease}@keyframes tmo-clT{30%{box-shadow:0 0 0 3px rgba(216,180,106,.6),0 0 24px rgba(216,180,106,.6)}}",
      ".tmo-cl2 .efw{position:relative;display:flex}.tmo-cl2 .efw .ef{flex:1}.tmo-cl2 .efw .x{all:unset;cursor:pointer;position:absolute;top:4px;right:6px;font-size:12px;color:#9db1c7;padding:2px 5px;border-radius:2px 6px 2px 6px}.tmo-cl2 .efw .x:hover,.tmo-cl2 .efw .x.cf{color:#ff9aa8;background:#2a0f16}",
      ".tmo-cl2 .add{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.tmo-cl2 .add input[type=text]{width:190px}.tmo-cl2 .add input[type=url]{flex:1;min-width:180px}",
      ".tmo-cl2 input[type=text],.tmo-cl2 input[type=url],.tmo-cl2 select{background:#06121f;color:#e9eef5;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;padding:8px 10px;font:13px Saira,sans-serif;box-sizing:border-box}",
      ".tmo-cl2 .h3{display:flex;justify-content:space-between;align-items:center}",
      ".tmo-cl2 .ams{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}",
      ".tmo-cl2 .am{display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid #2c4a6b;border-radius:2px 14px 2px 14px;background:rgba(6,18,31,.55);transition:border-color .2s,background .2s}",
      ".tmo-cl2 .am.on{border-color:#6fd6a0;background:linear-gradient(180deg,rgba(29,74,56,.45),rgba(6,18,31,.55))}",
      ".tmo-cl2 .am .tg{all:unset;cursor:pointer;display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;column-gap:10px;align-items:center}.tmo-cl2 .am .tg i{grid-row:1/3;font-style:normal;font-size:24px}",
      ".tmo-cl2 .am .tg b{font:700 12px Cinzel,Georgia,serif;letter-spacing:.1em;text-transform:uppercase;color:#f6e6bd}.tmo-cl2 .am .tg small{font-size:11px;color:#9db1c7}.tmo-cl2 .am.on .tg small{color:#6fd6a0}",
      ".tmo-cl2 .am .tg:focus-visible{outline:2px solid #f6c453}.tmo-cl2 .am input[type=range]{accent-color:#6fd6a0;width:100%}.tmo-cl2 .am input:disabled{opacity:.3}",
      ".tmo-cl2 .vz{grid-column:1/-1;color:#9db1c7;font-size:12px}.tmo-cl2 .dica{font-size:11.5px;color:#9db1c7}"
    ].join("\n");
    document.head.appendChild(s);
  }

  root.__terramarClima = { aoRolar:aoRolar, aoMsg:aoMsg, tocarLocal:tocarLocal, volumes:volumes, ambiente:ambiente, parar:parar, corpo:corpo,
    efeitos:function(){ return ORDEM_EF.slice(); }, tocados:function(){ return tocados.slice(); },
    _conferir:function(){ var c=ctx(), erros=[]; Object.keys(EFEITOS).forEach(function(k){ try{ EFEITOS[k].f(c.currentTime+0.02, gEf); }catch(e){ erros.push(k+": "+e.message); } }); return erros; }, ativos:ligados, _ir:function(k,s){ var A=ativos[k]; if(A) A.els[A.cur].currentTime=s; }, _amb:function(){ return Object.keys(ativos).map(function(k){ var e=ativos[k].els[ativos[k].cur]; return { k:k, t:e.currentTime, v:e.volume, d:e.duration, erro:e.error?e.error.code:0 }; }); }, ctx:function(){ return AC; } };
})(window);
