# ===== Terra-Mar 5.6 (fase 5: acabamento) =====
# --- Opções: cartões de prévia das quatro aparências (os interruptores continuam embaixo) ---
troca('''              <div style="display:flex;align-items:center;justify-content:space-between;gap:20px;padding:16px 20px;background:linear-gradient(100deg,var(--c40),var(--c204));border:1px solid var(--c117)">
                <div>
                  <b style="font-size:15px;color:var(--c47)">Céu noturno</b>''','''              <div class="gb-aps" role="radiogroup" aria-label="Escolher a aparência">
                <sc-for list="{{ aparPrevias }}" as="ap" hint-placeholder-count="4">
                  <button class="gb-ap" data-ap="{{ ap.k }}" data-on="{{ ap.on }}" role="radio" aria-checked="{{ ap.marcado }}" aria-label="{{ ap.rotulo }}" sc-camel-on-click="{{ ap.escolher }}" style="all:unset;cursor:pointer">
                    <span class="gb-ap-mini" aria-hidden="true"><i class="gb-ap-ceu"></i><i class="gb-ap-topo"></i><i class="gb-ap-menu"><i></i><i></i><i></i></i><i class="gb-ap-vidro"><i></i><i></i><i></i></i><i class="gb-ap-placa"></i></span>
                    <span class="gb-ap-nome"><b>{{ ap.nome }}</b><small>{{ ap.sub }}</small></span>
                    <span class="gb-ap-uso">Em uso</span>
                  </button>
                </sc-for>
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:20px;padding:16px 20px;background:linear-gradient(100deg,var(--c40),var(--c204));border:1px solid var(--c117)">
                <div>
                  <b style="font-size:15px;color:var(--c47)">Céu noturno</b>''')
troca('''      // As aparências são exclusivas: ligar uma desliga a outra.
      toggleNight: ()=>{''','''      aparPrevias: [
        {k:"dia", nome:"Terra-Mar", sub:"Céu de dia"},
        {k:"noite", nome:"Terra-Mar", sub:"Céu estrelado"},
        {k:"blood", nome:"Blood", sub:"Preto, carmesim e ouro"},
        {k:"oblivion", nome:"Oblivion", sub:"Violeta e o horizonte"}
      ].map(a=>{ const on = a.k==="blood" ? s.tema==="blood" : a.k==="oblivion" ? s.tema==="oblivion" : (s.tema==="terramar" && (a.k==="noite") === !!s.night);
        return {...a, on: on?"1":"0", marcado: on?"true":"false", rotulo:"Aparência "+a.nome+" — "+a.sub+(on?" (em uso)":""), escolher: ()=>this.escolherAparencia(a.k)}; }),
      // As aparências são exclusivas: ligar uma desliga a outra.
      toggleNight: ()=>{''')
troca('''  alternarTema(qual){''','''  // Cartões de prévia em Opções: escolhe direto uma das quatro (dia e noite são do Terra-Mar)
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
  alternarTema(qual){''')

# --- bug antigo: "Desligada.." / "Ativa agora.." (o estado já termina em ponto e o template põe outro) ---
troca('''      bloodEstado: blood ? "Ativa agora." : "Desligada.",
      oblivEstado: obliv ? "Ativa agora." : "Desligada.",''','''      bloodEstado: blood ? "Ativa agora" : "Desligada",
      oblivEstado: obliv ? "Ativa agora" : "Desligada",''')

# --- Habilidades: recarga em contador circular (anel com a fração já recarregada e o que falta no meio) ---
troca('''          return {
            bloqueada: bloq, pronta: !bloq,
            cdTxt: bloq ? cdTxt : "",''','''          // anel: quanto da recarga já passou (semanas contam em dias corridos, como o selo)
          const total = rec.tipo==="semana" ? Math.max(1,(rec.n||1)*7) : Math.max(1, rec.n||1);
          const falta = rec.tipo==="semana" ? Math.max(0, resta*7-(h.cdd||0)) : resta;
          const anelFeito = Math.max(0, Math.min(1, 1 - falta/total));
          const anelNum = rec.tipo==="semana" ? (falta>=7 && falta%7===0 ? falta/7 : falta) : falta;
          const anelUn = rec.tipo==="semana" ? (falta>=7 && falta%7===0 ? (falta/7===1?"semana":"semanas") : (falta===1?"dia":"dias")) : (falta===1 ? r.um : r.muitos);
          return {
            anelDeg: Math.round(anelFeito*360)+"deg",
            anelNum: String(anelNum), anelUn: anelUn,
            anelRot: "Recarga: falta"+(anelNum===1?" ":"m ")+anelNum+" "+anelUn+" ("+Math.round(anelFeito*100)+"% recarregada)",
            bloqueada: bloq, pronta: !bloq,
            cdTxt: bloq ? cdTxt : "",''')
troca('''                    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;flex:0 0 auto">
                      <button sc-camel-on-click="{{ h.usar }}"''','''                    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;flex:0 0 auto">
                      <sc-if value="{{ h.bloqueada }}">
                        <span class="gb-anel" role="img" aria-label="{{ h.anelRot }}" title="{{ h.anelRot }}" style="background:conic-gradient(var(--gb-anel-cor) {{ h.anelDeg }},var(--gb-anel-trilho) 0)"><b>{{ h.anelNum }}</b><small>{{ h.anelUn }}</small></span>
                      </sc-if>
                      <button sc-camel-on-click="{{ h.usar }}"''')

# --- animações prometidas no plano ---
# título: convite da trilha ganha classe (pulso suave enquanto a trilha não tocou)
troca('''        <sc-if value="{{ audioBloqueado }}">
          <span style="margin-top:18px;display:flex;''','''        <sc-if value="{{ audioBloqueado }}">
          <span class="gb-convite" style="margin-top:18px;display:flex;''')
# rolagem da ficha: crítico/falha marcados, losango e total com classe (raios, tremor, total contando)
troca('''    <div sc-camel-on-click="{{ closeRoll }}" style="position:absolute;inset:0;z-index:40;''','''    <div class="gb-rolagem" data-res="{{ rollRes }}" sc-camel-on-click="{{ closeRoll }}" style="position:absolute;inset:0;z-index:40;''')
troca('''        <div style="position:relative;width:266px;height:266px;flex:0 0 auto">''','''        <div class="gb-roldiam" style="position:relative;width:266px;height:266px;flex:0 0 auto">''')
troca('''          <b style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:'Cinzel',serif;font-size:68px;line-height:1;color:var(--c242);text-shadow:0 2px 0 var(--c271)">{{ rollTotal }}</b>''','''          <b class="gb-rolnum" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:'Cinzel',serif;font-size:68px;line-height:1;color:var(--c242);text-shadow:0 2px 0 var(--c271)">{{ rollTotal }}</b>''')
troca('''      rollLabel:s.roll?s.roll.label:"", rollTotal:s.roll?s.roll.total:"",''','''      rollLabel:s.roll?s.roll.label:"", rollTotal:s.roll?s.roll.total:"",
      rollRes: !s.roll ? "" : ((s.roll.crit || /Sucesso extremo|Crítico/.test(s.roll.veredito||"")) ? "crit" : ((s.roll.falha || /Falha extrema/.test(s.roll.veredito||"")) ? "falha" : "")),''')

# subida de nível: o número do losango NVL da vitrine ganha classe (a medalha lê dali)
troca('''<b style="font-family:'Cinzel',serif;font-size:18px;color:var(--c53)">{{ nivel }}</b>''','''<b class="gb-nvl" style="font-family:'Cinzel',serif;font-size:18px;color:var(--c53)">{{ nivel }}</b>''')

# --- verificação 5.6: "Lv." das habilidades ganha classe (cor de rótulo legível em todas as aparências) ---
troca('''<span style="font-family:'Cinzel',serif;font-size:13px;color:var(--c71)">Lv.</span>''','''<span class="gb-lvrot" style="font-family:'Cinzel',serif;font-size:13px;color:var(--c71)">Lv.</span>''')

# --- verificação 5.6: interruptores de aparência com nome e estado para leitor de tela ---
troca('''                <button sc-camel-on-click="{{ toggleNight }}" style="all:unset;cursor:pointer;position:relative;width:62px;height:26px;''','''                <button sc-camel-on-click="{{ toggleNight }}" role="switch" aria-checked="{{ nightAria }}" aria-label="Céu noturno" style="all:unset;cursor:pointer;position:relative;width:62px;height:26px;''')
troca('''                <button sc-camel-on-click="{{ toggleBlood }}" aria-label="Alternar aparência Blood" style="all:unset;cursor:pointer;position:relative;width:62px;''','''                <button sc-camel-on-click="{{ toggleBlood }}" role="switch" aria-checked="{{ bloodAria }}" aria-label="Aparência Blood" style="all:unset;cursor:pointer;position:relative;width:62px;''')
troca('''                <button sc-camel-on-click="{{ toggleOblivion }}" aria-label="Alternar aparência Oblivion" style="all:unset;cursor:pointer;position:relative;width:62px;''','''                <button sc-camel-on-click="{{ toggleOblivion }}" role="switch" aria-checked="{{ oblivAria }}" aria-label="Aparência Oblivion" style="all:unset;cursor:pointer;position:relative;width:62px;''')
troca('''      bloodEstado: blood ? "Ativa agora" : "Desligada",''','''      nightAria: s.night ? "true" : "false", bloodAria: blood ? "true" : "false", oblivAria: obliv ? "true" : "false",
      bloodEstado: blood ? "Ativa agora" : "Desligada",''')

# --- verificação 5.6: mapa tático sem foto em Blood/Oblivion virava um xadrez cinza-claro sobre o fundo escuro ---
troca('''          bg: s.mapaImg
            ? (claro?("rgba(255,255,255,"+(((s.mapaGrade||55)/100)*0.30).toFixed(2)+")"):("rgba(214,232,244,"+(((s.mapaGrade||55)/100)*0.26).toFixed(2)+")"))
            : (claro?"rgba(255,255,255,.34)":"rgba(214,232,244,.3)"),
          borda: "rgba(126,182,214,"+((s.mapaImg?((s.mapaGrade||55)/100):1)*0.4+0.05).toFixed(2)+")",''','''          bg: (s.tema==="blood"||s.tema==="oblivion")
            ? (s.mapaImg ? (claro?("rgba(255,255,255,"+(((s.mapaGrade||55)/100)*0.14).toFixed(2)+")"):("rgba(0,0,0,"+(((s.mapaGrade||55)/100)*0.22).toFixed(2)+")"))
                         : (claro?"rgba(255,255,255,.06)":"rgba(0,0,0,.26)"))
            : s.mapaImg
            ? (claro?("rgba(255,255,255,"+(((s.mapaGrade||55)/100)*0.30).toFixed(2)+")"):("rgba(214,232,244,"+(((s.mapaGrade||55)/100)*0.26).toFixed(2)+")"))
            : (claro?"rgba(255,255,255,.34)":"rgba(214,232,244,.3)"),
          borda: (s.tema==="blood" ? "rgba(229,185,93," : s.tema==="oblivion" ? "rgba(240,185,120," : "rgba(126,182,214,")+((s.mapaImg?((s.mapaGrade||55)/100):1)*((s.tema==="blood"||s.tema==="oblivion")?0.22:0.4)+0.05).toFixed(2)+")",''')

# --- verificação 5.6: fundos escuros das janelas à noite saíam sépia (o filtro noturno também gira o matiz e
#     ajusta saturação e brilho; a cor "invertida" não descontava isso). Calculado para dar o azul-marinho exato. ---
troca('''inv?"rgba(245,229,211,.62)":"rgba(10,26,44,.62)",''','''inv?"rgba(213,232,255,.62)":"rgba(10,26,44,.62)",''')
troca('''inv?"rgba(245,229,211,.82)":"rgba(10,26,44,.82)",''','''inv?"rgba(213,232,255,.82)":"rgba(10,26,44,.82)",''')
troca('''inv?"rgba(247,233,217,.45)":"rgba(8,22,38,.45)",''','''inv?"rgba(219,236,255,.45)":"rgba(8,22,38,.45)",''')
troca('''inv?"rgba(247,233,217,.72)":"rgba(8,22,38,.72)",''','''inv?"rgba(219,236,255,.72)":"rgba(8,22,38,.72)",''')

# --- verificação 5.6: campo sem valor no estado (ficha antiga ou editada à mão) aparecia escrito "undefined" ---
troca('''      if(String(el.value)!==String(m[k])) el.value = m[k];''','''      const v = (m[k]===undefined || m[k]===null) ? "" : m[k];
      if(String(el.value)!==String(v)) el.value = v;''')

# --- 5.6.2: a arte do herói em formato incomum (AVIF, BMP, SVG...) aparecia ao escolher e sumia ao reabrir o app ---
# (a validação ao carregar só aceitava PNG/JPEG/WebP/GIF; itens e habilidades já aceitavam qualquer imagem)
troca('''        if(typeof v==="string" && /^data:image\\/(png|jpeg|jpg|webp|gif);base64,/.test(v)) acc[k]=v;''','''        if(typeof v==="string" && /^data:image\\/[a-z0-9.+-]+;base64,/i.test(v)) acc[k]=v;''')
# ao escolher: formatos incomuns sempre viram PNG (com transparência) ou JPEG, que abrem em qualquer lugar
troca('''          if(esc >= 1 && dataUrl.length < 1400000){ ok(dataUrl); return; }''','''          const comum = /^data:image\\/(png|jpe?g|webp|gif);/i.test(dataUrl);
          if(esc >= 1 && dataUrl.length < 1400000 && comum){ ok(dataUrl); return; }''')
troca('''          ok(saida.length < dataUrl.length ? saida : dataUrl);''','''          ok((!comum || saida.length < dataUrl.length) ? saida : dataUrl);''')
# --- 5.6.2 (causa principal): ao reabrir o app e entrar por "Continuar" (ou clicando no herói já aberto na estante),
# a arte continuava guardada em portraits[nome], mas a foto exibida (state.portrait) ficava vazia.
troca('''  componentDidUpdate(prev){
    this.syncFields();''','''  componentDidUpdate(prev){
    this.syncFields();
    try{ const _s = this.state; if(!_s.portrait && _s.portraits && _s.nome){ const _p = _s.portraits[_s.nome]; if(_p) this.setState({portrait:_p}); } }catch(e){}''')

# --- 5.6.3 (fuzz de dados): renomear na estante um herói que NÃO está aberto deixava a arte presa no nome antigo ---
troca('''      if(campo==="nome" && st.nome===antigo.nome){
        patch.nome = valor;
        if(st.portraits[antigo.nome]){
          const p = {...st.portraits}; p[valor] = p[antigo.nome]; delete p[antigo.nome]; patch.portraits = p;
        }
      }''','''      if(campo==="nome" && st.nome===antigo.nome) patch.nome = valor;
      // a arte é guardada pelo nome: acompanha o herói renomeado, aberto ou não
      if(campo==="nome" && valor!==antigo.nome && st.portraits && st.portraits[antigo.nome] && !st.portraits[valor]){
        const p = {...st.portraits}; p[valor] = p[antigo.nome];
        if(!st.heroes.some((x,k)=>k!==i && x.nome===antigo.nome)) delete p[antigo.nome];
        patch.portraits = p;
      }''')
# --- 5.6.3 (fuzz de dados): ao abrir um herói da estante, a aplicação "exata" zerava por um instante as artes de TODOS os heróis
# (só voltavam quando a transição de tela terminava). Se algo gravasse nesse meio-tempo, as artes podiam ir embora.
# As artes são da estante inteira, não de um herói: ficam como estão, a menos que a ficha aplicada traga as suas.
troca('''const __L=["heroes","heroiAtual","night","tema","volMusica","uiZoom","mapaPriv"];''','''const __L=["heroes","heroiAtual","night","tema","volMusica","uiZoom","mapaPriv","portraits"];''')
# --- 5.6.3 (fuzz de dados): "Ctrl+Z desfaz" ao tirar um herói da estante não funcionava se a pessoa apagasse
# logo depois de criar/abrir/renomear (o histórico só anota 0,65 s depois da última mudança). Agora apagar anota
# o antes e o depois na hora.
troca('''  marcarHistorico(){''','''  fixarHistorico(){
    if(this._restaurando || !this._pronto) return;
    clearTimeout(this._histT);
    let bruto; try{ bruto = this.brutoLeve(); }catch(e){ return; }
    if(!this._hist) this._hist = [];
    if(this._hist[this._hist.length-1] === bruto) return;
    this._hist.push(bruto);
    if(this._hist.length > 40) this._hist.shift();
    this._refazer = [];
  }
  marcarHistorico(){''')
troca('''          clearTimeout(this._confHero);
          this.setState(st=>{
            const alvo = st.heroes[i]; if(!alvo) return {confirmHero:null};''','''          clearTimeout(this._confHero);
          this.fixarHistorico();
          this.setState(st=>{
            const alvo = st.heroes[i]; if(!alvo) return {confirmHero:null};''')
troca('''            return patch;
          });
          this.say((h.nome||"Herói")+" saiu da estante — Ctrl+Z desfaz.");''','''            return patch;
          }, ()=>this.fixarHistorico());
          this.say((h.nome||"Herói")+" saiu da estante — Ctrl+Z desfaz.");''')
