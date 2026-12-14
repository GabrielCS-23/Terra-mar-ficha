  canvasDoEvento(ev){
    const alvo = ev && (ev.currentTarget || (ev.nativeEvent && ev.nativeEvent.currentTarget) || ev.target);
    if(alvo && alvo.tagName === "CANVAS"){ this._cv = alvo; return alvo; }
    if(!this._cv || !this._cv.isConnected) this._cv = document.querySelector('[aria-label="Área de desenho livre"]');
    return this._cv;
  }
  // Sob os zooms CSS aninhados, nem toda versão do Chromium reporta o ponteiro no
  // mesmo espaço de coordenadas do retângulo do elemento; é essa diferença que faz
  // o traço sair deslocado e fora de escala. Como não dá para supor a convenção,
  // calibramos com o próprio evento: no pointerdown o cursor está, por definição,
  // dentro do canvas — então só a leitura correta cai entre 0 e 1 nos dois eixos.
  fracaoPos(modo, cx, cy, r, s){
    if(modo === "B") return {x:(cx*s-r.left)/r.width, y:(cy*s-r.top)/r.height};
    if(modo === "C") return {x:(cx-r.left/s)*s/r.width, y:(cy-r.top/s)*s/r.height};
    return {x:(cx-r.left)/r.width, y:(cy-r.top)/r.height};
  }
  calibrarPos(cx, cy, r, s){
    if(!(s > 0) || Math.abs(s-1) < 0.005) return "A";
    const cabe = m=>{ const f = this.fracaoPos(m,cx,cy,r,s); return f.x>=-0.02 && f.x<=1.02 && f.y>=-0.02 && f.y<=1.02; };
    const cands = ["A","B","C"].filter(cabe);
    if(!cands.length) return this._modoPos || "A";
    // Enquanto mais de uma leitura couber, o toque foi ambíguo: não trava a escolha
    // e espera um traço mais perto da borda, onde só uma delas sobrevive.
    if(this._modoPos && cands.indexOf(this._modoPos) >= 0) return this._modoPos;
    if(cands.length === 1) this._modoPos = cands[0];
    return cands[0];
  }
  posCanvas(ev, iniciando){
    const c = this.canvasDoEvento(ev) || this._cv;
    const e = (ev && ev.nativeEvent) || ev;
    const r = c.getBoundingClientRect();
    const s = r.width / Math.max(1, c.clientWidth || r.width);
    const cx = (e && typeof e.clientX === "number") ? e.clientX : ev.clientX;
    const cy = (e && typeof e.clientY === "number") ? e.clientY : ev.clientY;
    const modo = (iniciando || !this._modoPos) ? this.calibrarPos(cx, cy, r, s) : this._modoPos;
    const f = this.fracaoPos(modo, cx, cy, r, s);
    return {x:f.x*c.width, y:f.y*c.height};
  }
  restaurarDesenho(){
    if(!this._cv || !this._cv.isConnected) this._cv = document.querySelector('[aria-label="Área de desenho livre"]');
    const c = this._cv; if(!c) return;
    const limpar = (cx, alvo)=>{
      cx.save(); cx.setTransform(1,0,0,1,0,0);
      cx.globalCompositeOperation = "source-over"; cx.globalAlpha = 1;
      cx.clearRect(0,0,alvo.width,alvo.height); cx.restore();
    };
    limpar(c.getContext("2d"), c);
    const d = this.state.mmDesenho;
    if(!d) return;
    // Repinta o desenho salvo no canvas que está na tela AGORA. A imagem é
    // carregada primeiro e só então buscamos o elemento, para não pintar num nó
    // já descartado por um remount ocorrido durante o carregamento.
    const img = new Image();
    img.onload = ()=>{
      const alvo = (this._cv && this._cv.isConnected) ? this._cv : document.querySelector('[aria-label="Área de desenho livre"]');
      if(!alvo) return;
      try{
        const cx = alvo.getContext("2d");
        limpar(cx, alvo);
        cx.save(); cx.setTransform(1,0,0,1,0,0);
        cx.globalCompositeOperation = "source-over"; cx.globalAlpha = 1;
        cx.drawImage(img, 0, 0, alvo.width, alvo.height);
        cx.restore();
      }catch(e){}
    };
    img.src = d;
  }
  cssUrl(u){ return u ? 'url("'+String(u).replace(/"/g,'%22')+'")' : "none"; }
  // Data URLs não sobrevivem a um hole de CSS (o ";" do "data:image/jpeg;base64" corta a
  // declaração), então as fotos enviadas pelo usuário são montadas como elementos.
  fotoEl(url, zoom, pos, rot, x, y){
    if(!url) return null;
    const px = (x===undefined||x===null)?50:x, py = (y===undefined||y===null)?50:y;
    // O enquadramento antes usava object-position, que só desloca no eixo em que a
    // imagem transborda: uma foto em pé dentro de uma moldura larga não andava para
    // os lados. Um translate move nos dois eixos sempre — 50 é o centro.
    const mover = pos ? "" : "translate("+(px-50)+"%,"+(py-50)+"%) ";
    const filtro = (this.state.night && this.state.tema!=="blood" && this.state.tema!=="oblivion")?"invert(1) hue-rotate(180deg) saturate(.85) brightness(.95)":"none";
    const z = (zoom||100)/100;
    return React.createElement("div",{style:{position:"absolute",left:0,top:0,width:"100%",height:"100%",overflow:"hidden"}},
      React.createElement("img",{src:url,alt:"",draggable:false,"aria-hidden":"true",style:{
        position:"absolute",left:"-8%",top:"-8%",width:"116%",height:"116%",objectFit:"cover",filter:"blur(14px) brightness(.72)"+(filtro==="none"?"":" "+filtro),opacity:.9,pointerEvents:"none"}}),
      React.createElement("img",{src:url,alt:"",draggable:false,style:{
        position:"absolute",left:0,top:0,width:"100%",height:"100%",
        objectFit:"contain",objectPosition:"center",
        transform: mover+"rotate("+(rot||0)+"deg) scale("+z+")",transformOrigin:"center",
        filter:filtro
      }}));
  }
  abrirEditor(tipo,idx,url,base){
    this.setState({editor:{tipo,idx,url,
      zoom:(base&&base.imgZoom)||100, rot:(base&&base.imgRot)||0,
      x:(base&&base.imgX)!==undefined?base.imgX:50, y:(base&&base.imgY)!==undefined?base.imgY:50}});
  }
  aplicarEditor(){
    const e = this.state.editor; if(!e) return;
    const patch = {img:e.url, imgZoom:e.zoom, imgRot:e.rot, imgX:e.x, imgY:e.y};
    if(e.tipo==="equip"){ this.setState(st=>({equip:st.equip.map((v,i)=> i===e.idx?{...v,...patch}:v)})); }
    else if(e.tipo==="item"){ this.setState(st=>({itens:st.itens.map((v,i)=> i===e.idx?{...v,...patch}:v)})); }
    else if(e.tipo==="hab"){ this.setState(st=>({habs:st.habs.map((v,i)=> i===e.idx?{...v,...patch}:v)})); }
    else if(e.tipo==="aliado"){ this.setState(st=>({aliados:st.aliados.map((v,i)=> i===e.idx?{...v,...patch}:v)})); }
    else if(e.tipo==="token"){ this.setState(st=>({tokens:st.tokens.map((v,i)=> i===e.idx?{...v,...patch}:v)})); }
    else if(e.tipo==="nota"){ this.setState(st=>({notas:st.notas.map((v,i)=> i===e.idx?{...v,...patch}:v)})); }
    else if(e.tipo==="no"){ this.setState(st=>({mmNos:st.mmNos.map((v,i)=> i===e.idx?{...v,...patch}:v)})); }
    else if(e.tipo==="mapa"){ this.setState({mapaImg:e.url, mapaZoom:e.zoom, mapaRot:e.rot, mapaX:e.x, mapaY:e.y}); }
    this.setState({editor:null});
    this.say("Imagem ajustada e aplicada.");
  }
  pedirFoto(tipo,idx){ this._pend = {tipo,idx}; if(this._foto) this._foto.click(); }
  receberFoto(ev){
    const file = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    const alvo = this._pend; this._pend = null;
    if(!file || !alvo) return;
    if(!/^image\//.test(file.type)){ this.say("Envie uma imagem (PNG, JPG ou WEBP)."); return; }
    if(file.size > 8*1024*1024){ this.say("Imagem muito grande — limite de 8 MB."); return; }
    const rd = new FileReader();
    rd.onerror = ()=> this.say("Não foi possível ler a imagem.");
    rd.onload = ()=>{ this.comprimir(rd.result, alvo.tipo==="mapa" ? 2400 : 1600, (url)=>{
      const st = this.state;
      const base = alvo.tipo==="equip" ? st.equip[alvo.idx]
        : alvo.tipo==="item" ? st.itens[alvo.idx]
        : alvo.tipo==="hab" ? st.habs[alvo.idx]
        : alvo.tipo==="aliado" ? st.aliados[alvo.idx]
        : alvo.tipo==="token" ? st.tokens[alvo.idx]
        : alvo.tipo==="nota" ? st.notas[alvo.idx]
        : alvo.tipo==="no" ? st.mmNos[alvo.idx]
        : {imgZoom:st.mapaZoom, imgRot:st.mapaRot, imgX:st.mapaX, imgY:st.mapaY};
      this.abrirEditor(alvo.tipo, alvo.idx, url, base);
    }); };
    rd.readAsDataURL(file);
  }
  // Reduz a arte antes de guardar: sem isso um punhado de fotos de celular
  // estoura a cota do navegador e a ficha para de salvar em silêncio.
  comprimir(dataUrl, ladoMax, ok){
    try{
      // Formatos com canal alpha continuam PNG: converter para JPEG pintava
      // o fundo transparente de preto.
      const comAlpha = /^data:image\/(png|webp|gif|avif|svg)/i.test(dataUrl);
      const img = new Image();
      img.onerror = ()=> ok(dataUrl);
      img.onload = ()=>{
        try{
          const esc = Math.min(1, ladoMax/Math.max(img.width, img.height));
          // Só reprocessa quando há ganho real: imagem grande demais em pixels
          // ou em bytes. Assim a arte não perde nitidez sem motivo.
          const comum = /^data:image\/(png|jpe?g|webp|gif);/i.test(dataUrl);
          if(esc >= 1 && dataUrl.length < 1400000 && comum){ ok(dataUrl); return; }
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.width*esc));
          c.height = Math.max(1, Math.round(img.height*esc));
          const cx = c.getContext("2d");
          cx.imageSmoothingEnabled = true;
          cx.imageSmoothingQuality = "high";
          cx.drawImage(img, 0, 0, c.width, c.height);
          const saida = comAlpha ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.92);
          ok((!comum || saida.length < dataUrl.length) ? saida : dataUrl);
        }catch(err){ ok(dataUrl); }
      };
      img.src = dataUrl;
    }catch(err){ ok(dataUrl); }
  }
