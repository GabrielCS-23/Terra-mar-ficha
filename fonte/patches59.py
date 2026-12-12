# v5.0: estante com "Restaurar herói" (backup em Fichas/herois) e opção do bloqueador de anúncios das músicas
troca('''            Novo herói
          </button>''','''            Novo herói
          </button>
          <sc-if value="{{ temBackupHerois }}">
            <button sc-camel-on-click="{{ abrirBackupHerois }}" title="Heróis guardados em Fichas/herois (inclusive os apagados da estante)" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;padding:7px 18px;background:var(--c302);border:1px dashed {{ lnGold3 }};color:{{ inkGold }};font-size:10px;font-weight:700;letter-spacing:.2em;text-transform:uppercase">
              <svg sc-camel-view-box="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px"><path d="M2 4.5h10v7.5H2zM1.5 2h11v2.5h-11zM5.5 7h3"></path></svg>
              Restaurar herói
            </button>
          </sc-if>''')
troca('''              <div style="display:flex;align-items:center;gap:12px;margin:26px 0 14px">
                <div style="width:9px;height:9px;transform:rotate(45deg);background:linear-gradient(135deg,var(--c11),var(--c3));box-shadow:0 0 8px var(--c49)"></div>
                <span style="font-family:'Cinzel',serif;font-size:14px;letter-spacing:.24em;text-transform:uppercase;color:var(--c46);font-weight:600">Clima da mesa</span>''','''              <sc-if value="{{ temDesktopAds }}">
                <div style="display:flex;align-items:center;gap:20px;margin-top:10px;padding:16px 20px;background:linear-gradient(100deg,var(--c40),var(--c204));border:1px solid var(--c117)">
                  <div style="flex:1;min-width:0">
                    <b style="font-size:15px;color:var(--c47)">Bloquear anúncios nas músicas</b>
                    <p style="margin:4px 0 0;font-size:13px;color:var(--c94);line-height:1.6;text-wrap:pretty">Corta os anúncios do YouTube no player da mesa e na janela do YouTube: os pedidos de anúncio são barrados e o que escapar é pulado sozinho. {{ anunciosTxt }}</p>
                  </div>
                  <button sc-camel-on-click="{{ toggleAnuncios }}" role="switch" aria-checked="{{ anunciosOn }}" aria-label="Bloquear anúncios nas músicas" style="all:unset;cursor:pointer;padding:9px 18px;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:{{ anunciosCor }};border:1px solid var(--c117);background:{{ anunciosBg }}">{{ anunciosRot }}</button>
                </div>
              </sc-if>

              <div style="display:flex;align-items:center;gap:12px;margin:26px 0 14px">
                <div style="width:9px;height:9px;transform:rotate(45deg);background:linear-gradient(135deg,var(--c11),var(--c3));box-shadow:0 0 8px var(--c49)"></div>
                <span style="font-family:'Cinzel',serif;font-size:14px;letter-spacing:.24em;text-transform:uppercase;color:var(--c46);font-weight:600">Clima da mesa</span>''')
troca('''      volEfeitos: s.volEfeitos==null?70:s.volEfeitos,''','''      temBackupHerois: !!(typeof window!=="undefined" && window.terramarDesktop && window.terramarDesktop.listarHerois),
      abrirBackupHerois: ()=>{ try{ window.__terramarHerois && window.__terramarHerois.abrir(); }catch(err){} },
      temDesktopAds: !!(typeof window!=="undefined" && window.terramarDesktop && window.terramarDesktop.anuncios),
      anunciosOn: s.anuncios===false?"false":"true",
      anunciosRot: s.anuncios===false?"Desligado":"Ligado",
      anunciosCor: s.anuncios===false?"var(--c67)":"#0d2136",
      anunciosBg: s.anuncios===false?"linear-gradient(180deg,var(--c91),var(--c92))":"linear-gradient(180deg,#f6e6bd,#d8b46a)",
      anunciosTxt: s.anunciosN>0 ? ("Nesta sessão: "+s.anunciosN+" bloqueado"+(s.anunciosN===1?"":"s")+".") : "",
      toggleAnuncios: ()=>{ const v = this.state.anuncios===false; this.setState({anuncios:v}); try{ window.terramarDesktop.anuncios(v); }catch(err){} this.say(v?"Bloqueador de anúncios ligado.":"Bloqueador de anúncios desligado."); },
      volEfeitos: s.volEfeitos==null?70:s.volEfeitos,''')
