// API do YouTube falsa para os testes (sem internet): imita o YT.Player do iframe_api
module.exports = `(function(){
  window.__ytFalso = { criados:0, cues:[], plays:0, seeks:0 };
  function Player(alvo, op){
    var self = this, ev = op.events||{}, st = -1, t0 = 0, pos = 0, vid = null, vol = 100;
    window.__ytFalso.criados++;
    var fr = document.createElement("iframe"); fr.setAttribute("data-yt-falso","1"); (alvo.parentNode||document.body).replaceChild(fr, alvo);
    function muda(s){ st = s; if(s===1) t0 = Date.now(); ev.onStateChange && ev.onStateChange({ data:s }); }
    this.cueVideoById = function(id){ window.__ytFalso.cues.push(id); vid = id; pos = 0; st = -1;
      setTimeout(function(){ if(/^BLOQUEADO/.test(id)){ ev.onError && ev.onError({ data:150 }); return; } muda(5); }, 60); };
    this.playVideo = function(){ window.__ytFalso.plays++; if(st===1) return; if(st===2){ muda(1); return; } muda(3); setTimeout(function(){ muda(1); }, 120); };
    this.pauseVideo = function(){ if(st===1){ pos = self.getCurrentTime(); } muda(2); };
    this.stopVideo = function(){ st = 5; };
    this.seekTo = function(s){ window.__ytFalso.seeks++; pos = s; t0 = Date.now(); if(st===5){ muda(3); setTimeout(function(){ muda(1); }, 120); } };
    this.setVolume = function(v){ vol = v; }; this.getVolume = function(){ return vol; };
    this.getCurrentTime = function(){ return st===1 ? pos + (Date.now()-t0)/1000 : pos; };
    this.getDuration = function(){ return vid ? 215 : 0; };
    this.getPlayerState = function(){ return st; };
    this.getVideoData = function(){ return { title: vid ? "Faixa "+vid : "", video_id: vid }; };
    this.destroy = function(){};
    setTimeout(function(){ ev.onReady && ev.onReady({ target:self }); }, 80);
  }
  window.YT = { Player: Player, PlayerState: { ENDED:0, PLAYING:1, PAUSED:2, BUFFERING:3, CUED:5 } };
  setTimeout(function(){ window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady(); }, 30);
})();`;
