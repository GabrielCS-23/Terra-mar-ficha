  escolherAparencia(k){
    const destino = (k==="dia"||k==="noite") ? "terramar" : k;
    const atual = this._temaFila || this._temaDestino || this.state.tema;
    if(destino==="terramar"){
      const noite = k==="noite";
      if(atual==="terramar"){ if(!!this.state.night!==noite){ this.setState({night:noite}); this.say(noite ? "Céu noturno" : "Céu diurno"); } return; }
      // liga o céu quando o Terra-Mar de fato entrar (a troca leva ~300 ms, mais em máquina lenta)
      this.trocarTema("terramar"); let n=0; const aplica=()=>{ if(this.state.tema==="terramar"){ if(!!this.state.night!==noite) this.setState({night:noite}); } else if(++n<40) setTimeout(aplica,100); }; setTimeout(aplica,320); return;
    }
    if(atual!==destino) this.trocarTema(destino);
  }
  alternarTema(qual){
    const atual = this._temaFila || this._temaDestino || this.state.tema;
    this.trocarTema(atual === qual ? "terramar" : qual);
  }
  trocarTema(novo){
    if(!TEMAS[novo]) novo = "terramar";
    // Cliques durante uma troca não são descartados: o último pedido fica na fila
    // e é aplicado assim que o véu se fecha. Antes eles eram ignorados e a
    // aparência parecia não responder.
    if(this._trocando){ this._temaFila = novo; return; }
    this._temaDestino = novo;
    this._trocando = true;
    this.setState({trocaTema:true, temaVeu:novo});
    this.cruzarTrilha(novo);
    setTimeout(()=>{
      // O céu noturno pertence ao Terra-Mar; os outros temas têm o seu próprio.
      this.setState({tema:novo, night: novo==="terramar" ? this.state.night : false});
      this.say(TEMAS[novo].frase);
    }, 300);
    setTimeout(()=>{
      this._trocando = false;
      this._temaDestino = null;
      this.setState({trocaTema:false});
      const fila = this._temaFila; this._temaFila = null;
      if(fila && fila !== this.state.tema) this.trocarTema(fila);
    }, 1050);
  }
  // Cada aparência tem a sua trilha (o Terra-Mar volta à do menu). A faixa atual
  // desce até o silêncio, a fonte é trocada no ponto morto e a nova sobe — nunca
  // há duas tocando, que é o que produzia estouro.
  // A troca de faixa acontece sozinha quando o tema muda (a fonte é derivada
  // dele). Aqui só resta a coreografia: descer a faixa que sai. A subida da nova
  // fica em componentDidUpdate, disparada pela mudança de fonte — nada depende
  // de um callback que outra rampa possa cancelar.
  cruzarTrilha(tema){
    const a = this._audio;
    if(!a || a.paused || a.volume <= 0.02) return;
    const alvo = (TEMAS[tema] && TEMAS[tema].trilha) || "assets/tema-menu.mp3";
    if(alvo === this.trilhaDe(this.state.tema)) return;
    this.rampaVolume(0, 300);
  }
  trilhaDe(tema){ return (TEMAS[tema] && TEMAS[tema].trilha) || "assets/tema-menu.mp3"; }
  // Entrada da faixa nova: o elemento já recarregou sozinho, basta levantá-la.
  entrarTrilha(){
    const a = this._audio;
    if(!a) return;
    if(!this.state.musicaLigada){ this._pausaProposital = true; try{ a.pause(); }catch(e){} return; }
    this._pausaProposital = false;
    try{
      a.loop = true; a.volume = 0;
      const p = a.play();
      if(p && p.catch) p.catch(()=>{});
      this.rampaVolume(this.volAlvo(), 1400);
    }catch(e){}
  }
  // Volume de repouso da trilha, em fração. Todas as rampas sobem até aqui.
  volAlvo(){ return Math.max(0, Math.min(1, (this.state.volMusica===undefined?34:this.state.volMusica)/100)); }
  // Rampa única de volume: sempre em curva, nunca por salto — atribuir volume de
  // uma vez produz um clique audível.
  rampaVolume(destino, ms, aoFim){
    const a = this._audio; if(!a) return;
    clearInterval(this._fadeIn); clearInterval(this._fadeOut);
    // Enquanto a rampa corre, a janela de ganho do loop não mexe no volume.
    this._rampando = true; this._volAlvo = destino;
    const ini = a.volume, dif = destino - ini;
    const passos = Math.max(6, Math.round(ms/40));
    let i = 0;
    this._fadeIn = setInterval(()=>{
      i++;
      const t = Math.min(1, i/passos);
      // Curva em cosseno: sem trechos onde o ganho acelera de repente — era isso
      // que soava como um pequeno estouro no meio da entrada.
      const e = 0.5 - Math.cos(Math.PI*t)/2;
      a.volume = Math.max(0, Math.min(1, ini + dif*e));
      if(t>=1){ clearInterval(this._fadeIn); this._rampando = false; if(aoFim) aoFim(); }
    }, 40);
  }
  // Resolve o canvas a partir do próprio evento: depois de redimensionar ou
  // remontar a aba, a referência guardada pode apontar para um nó antigo, e era
  // isso que fazia o traço sair longe do cursor.
