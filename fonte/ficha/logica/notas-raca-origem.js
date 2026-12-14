  carimbo(){
    const d = new Date();
    const p = n=>String(n).padStart(2,"0");
    return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear();
  }
  contarPalavras(t){
    const v = String(t||"").trim();
    return v ? v.split(/\s+/).length : 0;
  }
  // Fallback de cópia para quando a área de transferência não está disponível
  // (o Electron nega o acesso em página file:// sem permissão explícita).
  copiarNaMarra(txt, ok){
    const ta = document.createElement("textarea");
    ta.value = txt;
    ta.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.appendChild(ta); ta.select();
    let feito = false;
    try{ feito = document.execCommand("copy"); }catch(e){}
    ta.remove();
    if(feito) ok(); else this.say("Não consegui copiar — selecione o texto e use Ctrl+C.");
  }
  // Monta o diário em Markdown, agrupado por categoria e com as fixadas primeiro,
  // num formato que o Discord renderiza direto.
  exportarNotas(){
    const s = this.state;
    if(!s.notas.length){ this.say("Não há anotações para exportar."); return; }
    const nome = (s.nome||"").trim() || "Herói sem nome";
    const L = ["# Diário de campanha — "+nome,
      "*Fábulas: Terra-Mar · "+s.notas.length+(s.notas.length===1?" anotação":" anotações")+" · exportado em "+this.carimbo()+"*"];
    Object.keys(CAT_NOTA).forEach(cat=>{
      const grupo = s.notas.filter(n=>(n.cat||"Sessão")===cat);
      if(!grupo.length) return;
      grupo.sort((a,b)=>(b.fixa?1:0)-(a.fixa?1:0));
      L.push("", "## "+cat.toUpperCase()+" ("+grupo.length+")");
      grupo.forEach(n=>{
        const marca = n.fixa ? " — fixada" : "";
        const quando = n.quando ? "  ·  "+n.quando : "";
        L.push("", "**"+((n.titulo||"").trim()||"Sem título")+"**"+marca+quando);
        const corpo = String(n.corpo||"").trim();
        L.push(corpo ? corpo.split("\n").map(l=>"> "+l).join("\n") : "> *(sem conteúdo)*");
      });
    });
    this.setState({exportTxt:L.join("\n")});
  }
  fichaEditada(){
    const s = this.state;
    return s.habs.length>0 || s.itens.length>0
      || Object.values(s.attrs).some(v=>v!==0)
      || Object.values(s.treino).some(v=>v>0)
      || s.equip.some(e=>e.nome) || !!s.historia;
  }
  aplicarRaca(nome, forma){
    const r = RACAS[nome]; if(!r) return;
    const o = ORIGENS[this.state.origem] || {};
    const attrs = {"Força":0,"Destreza":0,"Inteligência":0,"Percepção":0,"Carisma":0};
    for(const k in (r.attr||{})) attrs[k] = (attrs[k]||0) + r.attr[k];
    for(const k in (o.attr||{})) attrs[k] = (attrs[k]||0) + o.attr[k];
    const st = statusIniciais(nome, this.state.origem);
    const stMax = niveisDe(st);
    // Ibins não tem forma fixa: abre a Forja de Formas, onde cada atributo
    // (PV, PA e desvio) vem de uma raça própria, sorteada ou escolhida.
    if(nome==="Ibins" && !forma){
      const outras = Object.keys(RACAS).filter(k=>k!=="Ibins");
      const sortear = ()=> outras[this.rnd(outras.length)-1];
      this.setState({confirmRaca:null, forja:{pv:sortear(), pa:sortear(), desv:sortear()}});
      return;
    }
    const base = {
      pv: forma ? RACAS[forma.pv] : r,
      pa: forma ? RACAS[forma.pa] : r,
      desv: forma ? RACAS[forma.desv] : r
    };
    const pvMax = ST_BASE + base.pv.pv, paMax = 10 + base.pa.pa + (base.pa.paExtra||0);
    // A racial vem sempre do primeiro molde (o do PV).
    const moldeRacial = forma ? RACAS[forma.pv] : r;
    const rotulo = forma ? (nome+" · molde "+forma.pv) : nome;
    const habs = this.state.habs.filter(h=>!h.racial);
    habs.push({nome:"Racial — "+rotulo, range:"PASSIVA", dano:"—", turno:"SEMPRE", lv:1,
      desc:moldeRacial.racial, passiva:true, racial:true, img:null, imgZoom:100, imgRot:0, imgX:50, imgY:50});
    if(moldeRacial.hab) habs.push({nome:moldeRacial.hab.nome, range:moldeRacial.hab.range, dano:moldeRacial.hab.dano,
      turno:moldeRacial.hab.turno, lv:1, desc:moldeRacial.hab.desc, passiva:false, racial:true, danoTipo:"—",
      img:null, imgZoom:100, imgRot:0, imgX:50, imgY:50});
    this.setState({raca:nome, attrs, st, stMax, stMeta:metasDe(st),
      treino:{vida:0,fadiga:0,sede:0,fome:0,sanidade:0,calor:0,frio:0,doencas:0},
      pvMax, pv:pvMax, paMax, pa:paMax, desvioManual:"", habs, confirmRaca:null, forja:null,
      formaIbins: forma||null, racaSorteada: forma?forma.pv:null,
      desvioSorteado: forma ? base.desv.desv : ""});
    if(forma){
      // Forjar não é rolagem: só confirma os moldes escolhidos, sem medalhão de dado.
      this.say("Corpo forjado — PV "+forma.pv+" · PA "+forma.pa+" · desvio "+forma.desv
        +". A racial vem do molde de PV: "+forma.pv+".", true);
      return;
    }
    const extras = [];
    if(r.escolhaAttr) extras.push("escolha onde aplicar os +"+r.escolhaAttr+" de atributo");
    if(r.escolhaStatus) extras.push("escolha onde aplicar os +"+r.escolhaStatus+" de status");
    this.say(nome+" aplicado — PV, PA, status e racial atualizados"+(extras.length?(" · "+extras.join(" · ")):"."));
  }
  bonusOrigem(nome){
    const o = ORIGENS[nome] || {};
    return {attr:o.attr||{}, st:o.st||{}};
  }
  aplicarOrigem(nome){
    const o = ORIGENS[nome]; if(!o) return;
    const r = RACAS[this.state.raca] || {};
    const attrs = {"Força":0,"Destreza":0,"Inteligência":0,"Percepção":0,"Carisma":0};
    for(const k in (r.attr||{})) attrs[k] += r.attr[k];
    for(const k in (o.attr||{})) attrs[k] += o.attr[k];
    const st = statusIniciais(this.state.raca, nome);
    const stMax = niveisDe(st);
    this.setState({origem:nome, attrs, st, stMax, stMeta:metasDe(st), confirmOrigem:null});
    this.say(nome+" aplicado — "+o.bonus+" somado à ficha.");
  }
  ctxDesenho(){
    // Recupera a referência se ela tiver se perdido num remount.
    if(!this._cv || !this._cv.isConnected) this._cv = document.querySelector('[aria-label="Área de desenho livre"]');
    const c = this._cv; if(!c) return null;
    const ctx = c.getContext("2d");
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.lineWidth = this.state.mmBorracha ? Math.max(14, this.state.mmGrossura*3) : this.state.mmGrossura;
    ctx.globalCompositeOperation = this.state.mmBorracha ? "destination-out" : "source-over";
    ctx.strokeStyle = this.state.mmBorracha ? "rgba(0,0,0,1)" : this.state.mmCor;
    return ctx;
  }
  // Reajusta a resolução interna do canvas à sua área real na tela. Sem isto,
  // ao redimensionar a janela o canvas continua com a proporção antiga e o traço
  // sai deslocado do cursor.
  ajustarCanvas(){
    if(!this._cv || !this._cv.isConnected) this._cv = document.querySelector('[aria-label="Área de desenho livre"]');
    const c = this._cv; if(!c) return;
    // clientWidth/Height são a caixa de layout do canvas, sem os zooms CSS aninhados
    // (zoom da tela + zoom do texto). É nesse mesmo espaço que o navegador reporta
    // offsetX/offsetY do ponteiro, então casar a resolução com ele deixa a conta
    // de coordenadas 1:1 e o traço nasce exatamente sob o cursor.
    const w = Math.round(c.clientWidth || c.getBoundingClientRect().width);
    const h = Math.round(c.clientHeight || c.getBoundingClientRect().height);
    if(!w || !h) return;
    if(Math.abs(c.width-w) < 2 && Math.abs(c.height-h) < 2) return;
    // Só guarda o que está na tela se houver traço: num remount o canvas nasce
    // vazio, e copiar esse vazio apagaria o desenho salvo.
    let copia = null;
    try{
      const d = c.getContext("2d").getImageData(0,0,c.width,c.height).data;
      for(let i=3;i<d.length;i+=4){ if(d[i]>0){ copia = c.toDataURL("image/png"); break; } }
    }catch(e){}
    c.width = w; c.height = h;
    if(copia && this.state.mmDesenho !== copia) this.setState({mmDesenho:copia});
    else this.restaurarDesenho();
  }
  // A troca de aparência: um véu cobre o instante da virada (a paleta em si muda
  // de uma vez, por serem variáveis CSS), as aparências são exclusivas entre si e
  // a trilha do tema entra por cruzamento.
  // Liga a aparência pedida, ou volta ao Terra-Mar se ela já for a vigente. O
  // destino é resolvido aqui, e não no render: durante os 300ms iniciais da
  // troca o estado ainda guarda o tema antigo, e um segundo clique rápido
  // escolhia o lado errado.
  // Cartões de prévia em Opções: escolhe direto uma das quatro (dia e noite são do Terra-Mar)
