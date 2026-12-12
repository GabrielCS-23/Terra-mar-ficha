# v4.20: Clima da mesa — volumes de efeitos e ambiente, dados animados (opções do aparelho) e dados das rolagens para a animação
troca('''    titulo:true, tituloSaindo:false, tituloVoltando:false, musicaLigada:true, musicaSempre:false, volMusica:34,''','''    titulo:true, tituloSaindo:false, tituloVoltando:false, musicaLigada:true, musicaSempre:false, volMusica:34,
    volEfeitos:(function(){ try{ const v=localStorage.getItem("tmo:volEf"); return v==null?70:Math.max(0,Math.min(100,+v||0)); }catch(e){ return 70; } })(),
    volAmbiente:(function(){ try{ const v=localStorage.getItem("tmo:volAmb"); return v==null?45:Math.max(0,Math.min(100,+v||0)); }catch(e){ return 45; } })(),
    dadosAnim:(function(){ try{ const v=localStorage.getItem("tmo:dados"); return ["normal","rapido","off"].includes(v)?v:"normal"; }catch(e){ return "normal"; } })(),''')
# a animação dos dados recebe a rolagem já pronta (o resultado e o registro continuam iguais)
troca('''    this.setState({roll:o});
    try{ if(window.__terramarRolagem) window.__terramarRolagem(o); }catch(e){}''','''    this.setState({roll:o});
    try{ if(window.__terramarClima) window.__terramarClima.aoRolar(o); }catch(e){}
    try{ if(window.__terramarRolagem) window.__terramarRolagem(o); }catch(e){}''')
troca('''    this.showRoll({label, total, detail:rotulo, veredito:ver, cor, par:par});
    return {total, nat:v, veredito:ver};''','''    this.showRoll({label, total, detail:rotulo, veredito:ver, cor, par:par, faces, nat:v});
    return {total, nat:v, veredito:ver};''')
troca('''    this.showRoll({label:t.label, total,
      detail:base+" + "+detalhe+(critico?" · dobrado":(fracasso?" · metade":"")),
      veredito: critico?"Crítico — dano dobrado":(fracasso?"De raspão — metade do dano":"Acerto"),
      cor: critico?"#1f7a33":(fracasso?"#a34a15":"var(--c53)")});''','''    this.showRoll({label:t.label, total,
      detail:base+" + "+detalhe+(critico?" · dobrado":(fracasso?" · metade":"")),
      veredito: critico?"Crítico — dano dobrado":(fracasso?"De raspão — metade do dano":"Acerto"),
      cor: critico?"#1f7a33":(fracasso?"#a34a15":"var(--c53)"), faces, dados:partes, crit:critico, falha:fracasso});''')
troca('''          this.showRoll({label:t.label, total,
            detail:base+" + "+detalhe+(critico?" · dobrado":(fracasso?" · metade":"")),
            veredito: critico?"Crítico — dano dobrado":(fracasso?"De raspão — metade do dano":"Acerto"),
            cor: critico?"#1f7a33":(fracasso?"#a34a15":"var(--c53)")});''','''          this.showRoll({label:t.label, total,
            detail:base+" + "+detalhe+(critico?" · dobrado":(fracasso?" · metade":"")),
            veredito: critico?"Crítico — dano dobrado":(fracasso?"De raspão — metade do dano":"Acerto"),
            cor: critico?"#1f7a33":(fracasso?"#a34a15":"var(--c53)"), faces, dados:partes, crit:critico, falha:fracasso});''')
troca('''    this.showRoll({ label:"Teste de desvio", total:v,
      detail: txt+" · "+(falhou ? "4 ou menos não escapa" : "5 ou mais escapa"),
      veredito: falhou ? "Falhou — o golpe acerta" : (perfeito ? "Esquiva perfeita" : "Desviou"),
      cor: falhou ? "#8a2334" : (perfeito ? "#1f7a33" : "#256b33") });''','''    this.showRoll({ label:"Teste de desvio", total:v,
      detail: txt+" · "+(falhou ? "4 ou menos não escapa" : "5 ou mais escapa"),
      veredito: falhou ? "Falhou — o golpe acerta" : (perfeito ? "Esquiva perfeita" : "Desviou"),
      cor: falhou ? "#8a2334" : (perfeito ? "#1f7a33" : "#256b33"), faces, nat:v, crit:perfeito });''')
troca('''        this.showRoll({
          label:"Teste de desvio", total:v,
          detail: txt+" · "+(falhou ? "4 ou menos não escapa" : "5 ou mais escapa"),
          veredito: falhou ? "Falhou — o golpe acerta" : (perfeito ? "Esquiva perfeita" : "Desviou"),
          cor: falhou ? "#8a2334" : (perfeito ? "#1f7a33" : "#256b33")
        });''','''        this.showRoll({
          label:"Teste de desvio", total:v,
          detail: txt+" · "+(falhou ? "4 ou menos não escapa" : "5 ou mais escapa"),
          veredito: falhou ? "Falhou — o golpe acerta" : (perfeito ? "Esquiva perfeita" : "Desviou"),
          cor: falhou ? "#8a2334" : (perfeito ? "#1f7a33" : "#256b33"), faces, nat:v, crit:perfeito
        });''')
troca('''      total, detail: corpo+sufixo, veredito:"Rolagem da mesa", cor:"#1f5f80", par:par});''','''      total, detail: corpo+sufixo, veredito:"Rolagem da mesa", cor:"#1f5f80", par:par, faces:f, dados:parts});''')
# opções: clima da mesa (deste aparelho)
troca('''                <b style="width:52px;text-align:right;font-family:'Cinzel',serif;font-size:16px;color:var(--c67)">{{ volMusicaTxt }}</b>
              </div>
''','''                <b style="width:52px;text-align:right;font-family:'Cinzel',serif;font-size:16px;color:var(--c67)">{{ volMusicaTxt }}</b>
              </div>

              <div style="display:flex;align-items:center;gap:12px;margin:26px 0 14px">
                <div style="width:9px;height:9px;transform:rotate(45deg);background:linear-gradient(135deg,var(--c11),var(--c3));box-shadow:0 0 8px var(--c49)"></div>
                <span style="font-family:'Cinzel',serif;font-size:14px;letter-spacing:.24em;text-transform:uppercase;color:var(--c46);font-weight:600">Clima da mesa</span>
                <div style="flex:1;height:1px;background:linear-gradient(90deg,var(--c97),var(--c98))"></div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px">
                <div style="display:flex;align-items:center;gap:20px;padding:16px 20px;background:linear-gradient(100deg,var(--c40),var(--c204));border:1px solid var(--c117)">
                  <div style="flex:1;min-width:0">
                    <b style="font-size:15px;color:var(--c47)">Volume dos efeitos</b>
                    <p style="margin:4px 0 0;font-size:13px;color:var(--c94);line-height:1.6;text-wrap:pretty">Portas, espadas, trovões e os sons que o mestre toca na mesa online. Separado da música.</p>
                  </div>
                  <button sc-camel-on-click="{{ testarEfeito }}" aria-label="Testar o volume dos efeitos" title="Testar" style="all:unset;cursor:pointer;padding:8px 12px;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--c67);border:1px solid var(--c117);background:linear-gradient(180deg,var(--c91),var(--c92))">Testar</button>
                  <input type="range" min="0" max="100" step="1" value="{{ volEfeitos }}" sc-camel-on-change="{{ setVolEfeitos }}" sc-camel-on-input="{{ setVolEfeitos }}" aria-label="Volume dos efeitos" style="width:220px;flex:0 0 auto;accent-color:#b98f47;cursor:pointer">
                  <b style="width:52px;text-align:right;font-family:'Cinzel',serif;font-size:16px;color:var(--c67)">{{ volEfeitosTxt }}</b>
                </div>
                <div style="display:flex;align-items:center;gap:20px;padding:16px 20px;background:linear-gradient(100deg,var(--c40),var(--c204));border:1px solid var(--c117)">
                  <div style="flex:1;min-width:0">
                    <b style="font-size:15px;color:var(--c47)">Volume do ambiente</b>
                    <p style="margin:4px 0 0;font-size:13px;color:var(--c94);line-height:1.6;text-wrap:pretty">Chuva, vento, taverna, floresta… o fundo que o mestre liga, tocando por baixo da música.</p>
                  </div>
                  <input type="range" min="0" max="100" step="1" value="{{ volAmbiente }}" sc-camel-on-change="{{ setVolAmbiente }}" sc-camel-on-input="{{ setVolAmbiente }}" aria-label="Volume do ambiente" style="width:220px;flex:0 0 auto;accent-color:#b98f47;cursor:pointer">
                  <b style="width:52px;text-align:right;font-family:'Cinzel',serif;font-size:16px;color:var(--c67)">{{ volAmbienteTxt }}</b>
                </div>
                <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;padding:16px 20px;background:linear-gradient(100deg,var(--c40),var(--c204));border:1px solid var(--c117)">
                  <div style="flex:1;min-width:220px">
                    <b style="font-size:15px;color:var(--c47)">Dados animados</b>
                    <p style="margin:4px 0 0;font-size:13px;color:var(--c94);line-height:1.6;text-wrap:pretty">Ao rolar, o dado gira na tela e para no resultado. Críticos e falhas críticas ganham um efeito próprio.</p>
                  </div>
                  <div role="radiogroup" aria-label="Dados animados" style="display:flex;gap:6px">
                    <sc-for list="{{ dadosOpcoes }}" as="o" hint-placeholder-count="3">
                      <button sc-camel-on-click="{{ o.set }}" role="radio" aria-checked="{{ o.on }}" style="all:unset;cursor:pointer;padding:9px 16px;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:{{ o.cor }};border:1px solid var(--c117);background:{{ o.bg }};transition:background .2s">{{ o.t }}</button>
                    </sc-for>
                  </div>
                </div>
              </div>
''')
troca('''      volMusica: s.volMusica===undefined?34:s.volMusica,''','''      volEfeitos: s.volEfeitos==null?70:s.volEfeitos,
      volEfeitosTxt: (s.volEfeitos==null?70:s.volEfeitos)+"%",
      setVolEfeitos: e=>{ const v=Math.max(0,Math.min(100,parseInt(e.target.value)||0)); this.setState({volEfeitos:v}); try{ localStorage.setItem("tmo:volEf",String(v)); }catch(err){} try{ window.__terramarClima && window.__terramarClima.volumes(); }catch(err){} },
      testarEfeito: ()=>{ try{ window.__terramarClima && window.__terramarClima.tocarLocal("sino"); }catch(err){} },
      volAmbiente: s.volAmbiente==null?45:s.volAmbiente,
      volAmbienteTxt: (s.volAmbiente==null?45:s.volAmbiente)+"%",
      setVolAmbiente: e=>{ const v=Math.max(0,Math.min(100,parseInt(e.target.value)||0)); this.setState({volAmbiente:v}); try{ localStorage.setItem("tmo:volAmb",String(v)); }catch(err){} try{ window.__terramarClima && window.__terramarClima.volumes(); }catch(err){} },
      dadosOpcoes: [["normal","Ligado"],["rapido","Rápido"],["off","Desligado"]].map(([k,tx])=>{ const on=(s.dadosAnim||"normal")===k; return { t:tx, on:on?"true":"false", cor:on?"#0d2136":"var(--c67)", bg:on?"linear-gradient(180deg,#f6e6bd,#d8b46a)":"linear-gradient(180deg,var(--c91),var(--c92))", set:()=>{ this.setState({dadosAnim:k}); try{ localStorage.setItem("tmo:dados",k); }catch(err){} } }; }),
      volMusica: s.volMusica===undefined?34:s.volMusica,''')
