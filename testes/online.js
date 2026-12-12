/* Terra-Mar · modo online (cliente) · protocolo v2.
 * Sincroniza por campo: compara a ficha com o que já foi enviado e manda só o que mudou.
 * Jogador: sua própria ficha. Mestre: a ficha do jogador que abriu. */
(function(root){
  "use strict";
  var PROTO = 2;
  var LOCAIS = ["heroes","night","tema","volMusica","uiZoom","mapaPriv"];   // preferências deste aparelho: nunca viajam
  var TAT = ["mapaImg","mapaZoom","mapaGrade","mapaRot","mapaX","mapaY","tokens"];   // mesa tática: quando o mestre compartilha, vem dele e não da ficha
  var SEP = "\u0001", MAX_LOTE = 400, ESTAVEL = 700;

  // ---------- imagens por hash (cada imagem sobe uma vez só) ----------
  function cyrb(str, seed){
    var h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for(var i=0, ch; i<str.length; i++){
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1>>>16), 2246822507) ^ Math.imul(h2 ^ (h2>>>13), 3266489909);
    h2 = Math.imul(h2 ^ (h2>>>16), 2246822507) ^ Math.imul(h1 ^ (h1>>>13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1>>>0)).toString(36);
  }
  function hashDe(s){ return cyrb(s,1) + cyrb(s,7) + s.length.toString(36); }

  // ---------- ferramentas de árvore ----------
  var ehRef = function(v){ return typeof v==="string" && v.charCodeAt(0)===35 && v.indexOf("#b:")===0; };
  var chave = function(p){ return p.join(SEP); };
  var pref = function(a, b){ return a===b || a.indexOf(b+SEP)===0; };         // b é a ou ancestral de a
  var clone = function(o){ return o===undefined ? undefined : JSON.parse(JSON.stringify(o)); };
  function igual(a, b){
    if(a===b) return true;
    if(a===null || b===null || typeof a!=="object" || typeof b!=="object") return false;
    if(Array.isArray(a)!==Array.isArray(b)) return false;
    var ka = Object.keys(a), kb = Object.keys(b);
    if(ka.length!==kb.length) return false;
    for(var i=0;i<ka.length;i++){ var k=ka[i]; if(!(k in b) || !igual(a[k], b[k])) return false; }
    return true;
  }
  function getIn(o, p){
    for(var i=0;i<p.length;i++){ if(o===null || typeof o!=="object") return undefined; o = o[p[i]]; }
    return o;
  }
  var PERIGO = { "__proto__":1, "constructor":1, "prototype":1 };
  function setOp(raiz, op){
    var p = op.p, o = raiz;
    for(var i=0;i<p.length-1;i++){
      var k = p[i];
      if(typeof k==="string" && PERIGO[k]) return false;
      if(o[k]===null || typeof o[k]!=="object"){
        if(op.d) return true;
        o[k] = typeof p[i+1]==="number" ? [] : {};
      }
      o = o[k];
    }
    var u = p[p.length-1];
    if(typeof u==="string" && PERIGO[u]) return false;
    if(op.d){ if(!Array.isArray(o)) delete o[u]; return true; }
    o[u] = clone(op.v); return true;
  }
  // diferenças entre o que o servidor já tem (s) e o que está na tela (c)
  function diff(s, c, p, ops, ph){
    if(s===c) return;
    if(c!==null && s!==null && typeof c==="object" && typeof s==="object" && Array.isArray(c)===Array.isArray(s)){
      var k, i;
      if(Array.isArray(c)){
        if(c.length!==s.length){ ops.push({ p:p.slice(), v:c }); return; }
        for(i=0;i<c.length;i++) diff(s[i], c[i], p.concat(i), ops, ph);
      } else {
        for(k in c){ if(k in s) diff(s[k], c[k], p.concat(k), ops, ph); else ops.push({ p:p.concat(k), v:c[k] }); }
        for(k in s){ if(!(k in c)) ops.push({ p:p.concat(k), d:1 }); }
      }
      return;
    }
    if(c===null && ph && ehRef(s) && ph.get(chave(p))===s.slice(3)) return;     // imagem ainda baixando
    ops.push({ p:p.slice(), v:c });
  }
  function coletaRefs(v, out){
    if(typeof v==="string"){ if(ehRef(v)) out[v.slice(3)] = 1; }
    else if(v && typeof v==="object"){ for(var k in v) coletaRefs(v[k], out); }
  }

  function criar(env){
    var C = { estado:"desligado", papel:null, id:null, alvo:null, fichas:[], erro:"", cfg:{}, aplicando:false,
              tatica:{ on:false, d:null }, latencia:null, rev:0, seq:0, pendentes:0, log:[], msgs:[], pessoas:[], travada:false, ini:{ ativa:false, rodada:1, turno:0, itens:[] }, versoes:{}, backups:null };
    var ws=null, quer=false, tentativa=0, religa=null, pingT=null, mesaChave="";
    var B=null, S=null;                       // B: confirmado pelo servidor. S: já enviado (otimista).
    var pend={}, pendKeys={};                 // lotes à espera de confirmação
    var blobs={}, enviados={}, pedidos={}, hashCache=new Map(), ph=new Map();   // ph: caminho -> hash da imagem baixando
    var ult={}, fT=null, estT=null, ultFlush=0, backup=null, chegaram={}, chegT=null, ultAviso=0;
    var I = function(){ return env.inst(); };
    var avisa = function(){ try{ env.aoMudar && env.aoMudar(); }catch(e){} };
    var mandar = function(o){ try{ if(ws && ws.readyState===1){ ws.send(JSON.stringify(o)); return true; } }catch(e){} return false; };
    function log(t){ C.log.push(new Date().toISOString().slice(11,23)+" "+t); if(C.log.length>300) C.log.shift(); }
    C.digitou = 0;

    function normalizaUrl(u){
      u = String(u||"").trim();
      if(!u) return "";
      if(/^https?:\/\//i.test(u)) u = u.replace(/^http/i,"ws");
      else if(!/^wss?:\/\//i.test(u)) u = "ws://"+u;
      return u.replace(/\/+$/,"");
    }

    // ---------- ficha <-> pacote leve (imagens viram "#b:<hash>") ----------
    function troca(s){
      var h = hashCache.get(s);
      if(!h){ h = hashDe(s); hashCache.set(s, h); }
      if(!blobs[h]) blobs[h] = s;
      return "#b:"+h;
    }
    function copia(v){
      if(typeof v==="string") return v.indexOf("data:image/")===0 ? troca(v) : v;
      if(v===null) return null;
      if(typeof v==="function") return undefined;
      if(typeof v!=="object") return v;
      var i, o;
      if(Array.isArray(v)){ o = new Array(v.length); for(i=0;i<v.length;i++){ var x = copia(v[i]); o[i] = x===undefined ? null : x; } return o; }
      o = {}; for(var k in v){ var y = copia(v[k]); if(y!==undefined) o[k] = y; }
      return o;
    }
    function pack(dados){
      var out = {};
      for(var k in dados){ if(LOCAIS.indexOf(k)>=0 || (C.tatica.on && TAT.indexOf(k)>=0)) continue; var v = copia(dados[k]); if(v!==undefined) out[k] = v; }
      return out;
    }
    function desempacota(o, falta, p){
      if(typeof o==="string"){
        if(ehRef(o)){ var h=o.slice(3); if(blobs[h]) return blobs[h]; falta[h]=1; ph.set(chave(p), h); return null; }
        return o;
      }
      if(o===null || typeof o!=="object") return o;
      var i, r;
      if(Array.isArray(o)){ r=[]; for(i=0;i<o.length;i++) r.push(desempacota(o[i], falta, p.concat(i))); return r; }
      r = {}; for(var k in o) r[k] = desempacota(o[k], falta, p.concat(k));
      return r;
    }
    function limpaPH(k){ ph.forEach(function(_, kk){ if(pref(kk, k)) ph.delete(kk); }); }

    // ---------- aplicar na tela ----------
    function aplicarPacote(pk, aviso, remoto){
      var inst = I(); if(!inst) return;
      var foto = (remoto && env.foto) ? env.foto() : null;
      var falta = {}, out = desempacota(pk, falta, []), loc = inst.dadosFicha();
      if(C.tatica.on) tiraTat(out);
      LOCAIS.forEach(function(k){ out[k] = loc[k]; });
      var agora = Date.now();
      root.__terramarLiberar = (agora - C.digitou) > 1500;       // campo em foco só é atualizado se a pessoa não está digitando
      C.aplicando = true; root.__terramarExato = true;
      try{ inst.aplicarInstantanea(JSON.stringify(out), (aviso && agora-ultAviso>8000) ? (ultAviso=agora, aviso) : undefined); }catch(e){ log("erro ao aplicar: "+e.message); }
      C.aplicando = false; root.__terramarExato = false;
      if(C.tatica.on) aplicaTatica();
      setTimeout(function(){ root.__terramarLiberar = false; }, 150);
      if(foto) setTimeout(function(){ try{ env.brilho(foto); }catch(e){} }, 90);
      var lista = Object.keys(falta).filter(function(h){ return !pedidos[h]; });
      lista.forEach(function(h){ pedidos[h]=1; });
      if(lista.length){ log("pedindo "+lista.length+" imagem(ns)"); mandar({ t:"pedir", hashes:lista }); }
    }
    function conflita(p, cp){
      var k = chave(p);
      for(var pk in pendKeys){ if(pref(k, pk) || pref(pk, k)) return true; }          // já enviei algo aí e espero resposta
      var a = getIn(cp, p), b = getIn(S, p);
      if(a===null && ehRef(b) && ph.has(k)) return false;
      return !igual(a, b);                                                           // alteração local ainda não enviada
    }
    // alterações vindas da rede: respeita o que a pessoa acabou de mudar
    function remotas(ops, aviso){
      var inst = I(); if(!inst || !S) return;
      var cp = pack(inst.dadosFicha()), tela = [];
      ops.forEach(function(op){
        if(!op || !Array.isArray(op.p) || !op.p.length) return;
        if(C.tatica.on && TAT.indexOf(op.p[0])>=0) return;
        setOp(B, op);
        if(conflita(op.p, cp)){ log("conflito em "+op.p.join(".")+": vale o local"); return; }
        setOp(S, op); limpaPH(chave(op.p)); tela.push(op);
      });
      if(!tela.length) return;
      tela.forEach(function(op){ setOp(cp, op); });
      aplicarPacote(cp, aviso, true);
    }
    function reiniciaSync(){
      B=null; S=null; pend={}; pendKeys={}; C.pendentes=0; ult={}; ph.clear(); pedidos={};
      clearTimeout(fT); fT=null; clearTimeout(estT);
    }

    // ---------- mesa tática compartilhada ----------
    var aplicandoT=false, tT=null, tP=null, ultT="", avisoT=0;
    function tiraTat(o){ if(o) TAT.forEach(function(k){ delete o[k]; }); return o; }
    function packTat(){
      var inst = I(), st = inst && inst.state, raw = {}; if(!st) return null;
      TAT.forEach(function(k){ raw[k] = st[k]; });
      var out = {}; for(var k in raw){ var v = copia(raw[k]); if(v!==undefined) out[k] = v; }
      return out;
    }
    function aplicaTatica(){
      var inst = I(); if(!inst || !C.tatica.on || !C.tatica.d) return;
      var falta = {}, p = {};
      TAT.forEach(function(k){ p[k] = clone(C.tatica.d[k]); });
      var res = function(v){ if(ehRef(v)){ var h=v.slice(3); if(blobs[h]) return blobs[h]; falta[h]=1; return null; } return v; };
      p.mapaImg = res(p.mapaImg);
      p.tokens = (p.tokens||[]).map(function(t){ t.img = res(t.img); return t; });
      var sel = inst.state.selToken;
      if(!p.tokens.some(function(t){ return t.id===sel; })) p.selToken = p.tokens.length ? p.tokens[0].id : null;
      aplicandoT = true; ultT = JSON.stringify(C.tatica.d);
      try{ inst.setState(p); }catch(e){ log("erro mesa tática: "+e.message); }
      setTimeout(function(){ aplicandoT = false; }, 350);
      var lista = Object.keys(falta).filter(function(h){ return !pedidos[h]; });
      lista.forEach(function(h){ pedidos[h] = 1; });
      if(lista.length) mandar({ t:"pedir", hashes:lista });
    }
    function enviaTatica(){
      tT = null;
      if(!C.tatica.on || C.papel!=="mestre" || aplicandoT || C.estado!=="online") return;
      var pk = packTat(); if(!pk) return;
      var j = JSON.stringify(pk); if(j===ultT) return; ultT = j;
      var hs = {}; coletaRefs(pk, hs);
      Object.keys(hs).forEach(function(h){ if(enviados[h] || !blobs[h]) return; var q = quadroImagem(h); if(q){ try{ ws.send(q); enviados[h]=1; }catch(e){} } });
      C.tatica.d = pk; mandar({ t:"tatica", k:"dados", d:pk });
    }
    function guardaTatica(){
      tP = null;
      if(!C.tatica.on || C.papel!=="jogador" || aplicandoT) return;
      var pk = packTat(); if(!pk || JSON.stringify(pk)===JSON.stringify(C.tatica.d)) return;
      aplicaTatica();
      if(Date.now()-avisoT > 6000){ avisoT = Date.now(); try{ root.__terramarAviso && root.__terramarAviso("A mesa tática é controlada pelo mestre: você só acompanha."); }catch(e){} }
    }
    C.ligarTatica = function(v){
      var inst = I(); if(C.papel!=="mestre" || !inst) return false;
      var d = null;
      if(v){
        // a mesa que vai para todos é a do próprio mestre (não a de uma ficha alheia aberta agora)
        var base = null;
        if(C.alvo && backup){ try{ base = JSON.parse(backup.json); }catch(e){} }
        var st = inst.state, raw = {}; TAT.forEach(function(k){ raw[k] = base && k in base ? base[k] : st[k]; });
        if(base){ var sv = {}; TAT.forEach(function(k){ sv[k]=st[k]; }); }
        d = {}; for(var k in raw){ var x = copia(raw[k]); if(x!==undefined) d[k] = x; }
        var hs = {}; coletaRefs(d, hs);
        Object.keys(hs).forEach(function(h){ if(enviados[h] || !blobs[h]) return; var q = quadroImagem(h); if(q){ try{ ws.send(q); enviados[h]=1; }catch(e){} } });
        tiraTat(S); tiraTat(B);
        C.tatica = { on:true, d:d };
        mandar({ t:"tatica", k:"ligar", v:true, d:d });
        if(C.alvo) aplicaTatica();
        ultT = JSON.stringify(d);
      } else {
        C.tatica = { on:false, d:null }; mandar({ t:"tatica", k:"ligar", v:false });
      }
      avisa(); return true;
    };
    function aoTatica(m){
      var ligou = !!m.on && !C.tatica.on;
      C.tatica = { on:!!m.on, d: m.on ? (m.d || C.tatica.d) : null };
      if(m.on){
        if(ligou){ tiraTat(S); tiraTat(B); }
        aplicaTatica();
        if(ligou && C.papel==="jogador"){ try{ root.__terramarAviso && root.__terramarAviso("O mestre compartilhou a mesa tática: veja na aba Mapa tático."); }catch(e){} }
      }
      avisa();
    }

    // ---------- envio ----------
    function pronto(){
      var inst = I();
      return C.estado==="online" && !!S && !!inst && inst._pronto!==false && (C.papel==="jogador" || (C.papel==="mestre" && !!C.alvo));
    }
    C.mudou = function(){
      if(C.tatica.on && !aplicandoT){
        if(C.papel==="mestre" && !tT) tT = setTimeout(enviaTatica, 140);
        else if(C.papel==="jogador" && !tP) tP = setTimeout(guardaTatica, 250);
      }
      if(fT || !S) return;
      fT = setTimeout(function(){ fT=null; flush(); }, Math.max(0, (env.atraso==null ? 120 : env.atraso) - (Date.now()-ultFlush)));
    };
    function quadroImagem(h){
      var dado = env.codec.paraBytes(blobs[h]); if(!dado) return null;
      var cab = new TextEncoder().encode(JSON.stringify({ hash:h, mime:dado.mime }));
      var out = new Uint8Array(3+cab.length+dado.bytes.length);
      out[0]=1; out[1]=cab.length>>8; out[2]=cab.length&255; out.set(cab,3); out.set(dado.bytes, 3+cab.length);
      return out;
    }
    function flush(){
      if(!pronto() || C.aplicando) return;
      var inst = I(); ultFlush = Date.now();
      var cur = pack(inst.dadosFicha()), ops = [];
      diff(S, cur, [], ops, ph);
      ph.forEach(function(_, k){ var p=k.split(SEP).map(function(x){ return /^\d+$/.test(x)?+x:x; }); if(getIn(cur,p)!==null) ph.delete(k); });
      if(C.travada && C.papel==="jogador"){
        if(ops.length){ aplicarPacote(clone(S)); aviso("Ficha travada pelo mestre: a alteração foi desfeita."); }
        return;
      }
      if(!ops.length) return;
      // imagem que muda a cada instante (desenho): só sobe quando assenta; a primeira alteração sai na hora
      var agora = Date.now(), seguros = [], ate = 0;
      ops.forEach(function(op){
        if(typeof op.v==="string" && ehRef(op.v)){
          var k = chave(op.p), r = ult[k], solta = false;
          if(!r){ ult[k] = { v:op.v, t:agora }; solta = true; }
          else if(r.v!==op.v){ var recente = agora-r.t < ESTAVEL; ult[k] = { v:op.v, t:agora }; solta = !recente; }
          else solta = agora-r.t >= ESTAVEL;
          if(!solta){ ate = Math.max(ate, ult[k].t+ESTAVEL+20); return; }
        }
        seguros.push(op);
      });
      if(ate){ clearTimeout(estT); estT = setTimeout(function(){ estT=null; flush(); }, Math.max(30, ate-Date.now())); }
      if(!seguros.length) return;
      var hs = {}; seguros.forEach(function(op){ if("v" in op) coletaRefs(op.v, hs); });
      Object.keys(hs).forEach(function(h){
        if(enviados[h] || !blobs[h]) return;
        var q = quadroImagem(h);
        if(q){ try{ ws.send(q); enviados[h]=1; }catch(e){} }
      });
      for(var i=0;i<seguros.length;i+=MAX_LOTE){
        var lote = seguros.slice(i, i+MAX_LOTE), seq = ++C.seq;
        pend[seq] = lote;
        lote.forEach(function(op){ var k=chave(op.p); pendKeys[k]=(pendKeys[k]||0)+1; setOp(S, op); limpaPH(k); });
        mandar({ t:"patch", id: C.papel==="mestre" ? C.alvo : undefined, ops:lote, seq:seq });
        log("enviou "+lote.length+" campo(s) #"+seq);
      }
      C.pendentes = Object.keys(pend).length; avisa();
    }
    C.enviar = C.mudou;     // compatibilidade com o gancho antigo

    function aoAck(m){
      var ops = pend[m.seq]; delete pend[m.seq];
      if(ops && B) ops.forEach(function(op){
        var k = chave(op.p); setOp(B, op);
        if(pendKeys[k]>1) pendKeys[k]--; else delete pendKeys[k];
      });
      if(typeof m.rev==="number") C.rev = m.rev;
      C.pendentes = Object.keys(pend).length; avisa();
    }

    // ---------- primeira ligação / reconexão ----------
    function reconciliar(servidor, pendente){
      var inst = I(); if(!inst) return;
      var vazia = !!(inst.fichaVazia && inst.fichaVazia());
      if(!B){
        if(servidor && (vazia || pendente)){
          ph.clear(); aplicarPacote(servidor, pendente ? "O mestre atualizou sua ficha." : "Ficha recuperada da mesa.");
          B = clone(servidor); S = clone(servidor); if(C.tatica.on){ tiraTat(B); tiraTat(S); } log("ficha recebida da mesa");
        } else if(!servidor){
          var cur = pack(inst.dadosFicha());
          B = {}; S = {};
          B = {_sistema:cur._sistema}; S = {_sistema:cur._sistema}; log("mesa sem ficha: enviando a minha"); C.mudou();
        } else {
          B = clone(servidor); S = clone(servidor); if(C.tatica.on){ tiraTat(B); tiraTat(S); } log("juntando ficha local com a da mesa"); C.mudou();
        }
      } else {
        // reconexão: aplica só o que mudou na mesa enquanto estive fora; o que editei offline continua valendo
        S = clone(B); pend = {}; pendKeys = {}; C.pendentes = 0; enviados = {}; pedidos = {};
        if(servidor){
          var ops = []; diff(B, servidor, [], ops, null);
          if(ops.length){ log("reconectou: "+ops.length+" campo(s) mudaram na mesa"); remotas(ops, "Ficha atualizada pelo mestre."); }
          B = clone(servidor); if(C.tatica.on){ tiraTat(B); tiraTat(S); }
        }
        C.mudou();
      }
    }

    // ---------- mensagens do servidor ----------
    function aoMensagem(m){
      if(m.t==="ok"){
        C.travada = !!m.travada; root.__terramarTravada = C.travada; env.aoTrava && env.aoTrava(C.travada);
        C.papel = m.papel; C.id = m.id || null; C.erro = ""; C.estado = "online"; tentativa = 0; C.rev = m.rev || 0;
        log("entrou como "+m.papel);
        if(m.papel==="jogador"){
          C.cfg.token = m.token; C.cfg.nome = m.nome; env.salvarCfg && env.salvarCfg(C.cfg);
          reconciliar(m.dados || null, !!m.pendente);
        }
        clearInterval(pingT);
        pingT = setInterval(function(){ mandar({ t:"ping", n:Date.now() }); }, 4000);
        mandar({ t:"ping", n:Date.now() });
        avisa(); return;
      }
      if(m.t==="pong"){ C.latencia = Date.now()-m.n; avisa(); return; }
      if(m.t==="erro"){ C.erro = m.msg || "Erro."; if(C.estado!=="online") quer=false; log("erro: "+C.erro); avisa(); return; }
      if(m.t==="lista"){ C.fichas = m.fichas || []; avisa(); return; }
      if(m.t==="resumo"){
        var i = C.fichas.findIndex(function(f){ return f.id===m.ficha.id; });
        if(i>=0) C.fichas[i]=m.ficha; else C.fichas.push(m.ficha);
        avisa(); return;
      }
      if(m.t==="ack"){ aoAck(m); return; }
      if(m.t==="historico"){ C.msgs = m.msgs || []; C.pessoas = m.pessoas || C.pessoas; env.aoMsg && env.aoMsg(null, true); avisa(); return; }
      if(m.t==="trava"){ C.travada = !!m.v; root.__terramarTravada = C.travada; env.aoTrava && env.aoTrava(C.travada); avisa(); return; }
      if(m.t==="ini"){ C.ini = m.ini || C.ini; env.aoIni && env.aoIni(C.ini); avisa(); return; }
      if(m.t==="dig"){ env.aoDig && env.aoDig(m); return; }
      if(m.t==="tatica"){ aoTatica(m); return; }
      if(m.t==="mapa"){ root.__terramarMapa && root.__terramarMapa.aoMsg(m); return; }
      if(m.t==="mostrar"){ env.aoMostrar && env.aoMostrar(m); return; }
      if(m.t==="versoes"){ C.versoes[m.id] = m.lista || []; avisa(); return; }
      if(m.t==="backups"){ C.backups = { lista:m.lista||[], pasta:m.pasta||"", ok:m.ok }; avisa(); return; }
      if(m.t==="feito"){ env.aoFeito && env.aoFeito(m); return; }
      if(m.t==="pessoas"){ C.pessoas = m.pessoas || []; avisa(); return; }
      if(m.t==="msg"){ novaMsg(m.m); return; }
      if(m.t==="patch"){
        if(C.papel==="mestre" && m.id!==C.alvo) return;
        if(!S) return;
        if(typeof m.rev==="number") C.rev = m.rev;
        remotas(m.ops || [], C.papel==="mestre" ? null : "O mestre alterou sua ficha.");
        return;
      }
      if(m.t==="dados"){                       // ficha inteira (mestre ao abrir, ou jogador que reenviou tudo)
        if(C.papel==="jogador" && m.id===C.id && m.dados){      // o mestre restaurou/voltou uma versão da sua ficha
          ph.clear(); pend = {}; pendKeys = {}; C.pendentes = 0;
          aplicarPacote(m.dados, "O mestre restaurou sua ficha.");
          B = clone(m.dados); S = clone(m.dados); if(C.tatica.on){ tiraTat(B); tiraTat(S); } C.rev = m.rev || 0; avisa(); return;
        }
        if(C.papel==="mestre" && m.id===C.alvo && !m.dados){
          C.voltar(); try{ root.__terramarAviso && root.__terramarAviso("Essa ficha ainda está vazia: o jogador não enviou nada. Peça para ele reconectar."); }catch(e){}
          return;
        }
        if(C.papel!=="mestre" || m.id!==C.alvo || !m.dados) return;
        ph.clear(); pend = {}; pendKeys = {}; C.pendentes = 0;
        aplicarPacote(m.dados);
        B = clone(m.dados); S = clone(m.dados); if(C.tatica.on){ tiraTat(B); tiraTat(S); } C.rev = m.rev || 0; avisa();
        return;
      }
      if(m.t==="faltou"){ log("imagem ausente na mesa: "+m.hash); return; }
      if(m.t==="removido"){ quer=false; reiniciaSync(); C.id=null; C.estado="desligado"; C.erro="O mestre removeu sua ficha da mesa."; C.cfg.token=""; env.salvarCfg && env.salvarCfg(C.cfg); avisa(); return; }
    }
    function aoImagem(buf){
      var u = new Uint8Array(buf); if(u.length<4 || u[0]!==1) return;
      var n = (u[1]<<8)|u[2], cab;
      try{ cab = JSON.parse(new TextDecoder().decode(u.subarray(3,3+n))); }catch(e){ return; }
      var data = env.codec.deBytes(cab.mime, u.subarray(3+n));
      blobs[cab.hash] = data; hashCache.set(data, cab.hash); enviados[cab.hash] = 1;
      try{ env.aoImagem && env.aoImagem(cab.hash); }catch(e){}
      chegaram[cab.hash] = 1; clearTimeout(chegT);
      chegT = setTimeout(imagensChegaram, 40);        // junta imagens que chegam coladas numa só atualização da tela
    }
    function imagensChegaram(){
      var hs = chegaram; chegaram = {};
      if(C.tatica.on) aplicaTatica();
      var inst = I(); if(!inst || !S) return;
      var cam = [];
      ph.forEach(function(h, k){ if(hs[h]) cam.push(k); });
      if(!cam.length) return;
      var cp = pack(inst.dadosFicha());
      cam.forEach(function(k){
        var p = k.split(SEP).map(function(x){ return /^\d+$/.test(x)?+x:x; });
        setOp(cp, { p:p, v:"#b:"+ph.get(k) }); ph.delete(k);
      });
      aplicarPacote(cp);
    }
    // ---------- chat e rolagens ----------
    var nLocal = 0;
    function novaMsg(x){
      if(C.msgs.some(function(y){ return y.id===x.id; })) return;
      C.msgs.push(x); if(C.msgs.length>300) C.msgs.shift();
      try{ env.aoMsg && env.aoMsg(x, false); }catch(e){}
    }
    function aviso(txt){ novaMsg({ id:"l"+(++nLocal), tipo:"sistema", local:true, ts:Date.now(), de:{ id:"sistema", nome:"Mesa" }, texto:txt }); }
    var semAcento = function(t){ return String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); };
    function acharPessoa(nome){
      var n = semAcento(nome), eu = C.papel==="mestre" ? "mestre" : C.id;
      var cand = C.pessoas.filter(function(p){ return p.id!==eu; });
      var exato = cand.filter(function(p){ return semAcento(p.nome)===n; });
      if(exato.length===1) return exato[0];
      var com = cand.filter(function(p){ return semAcento(p.nome).indexOf(n)===0; });
      if(com.length===1) return com[0];
      aviso(com.length>1 ? "Mais de uma pessoa começa com \""+nome+"\". Digite o nome inteiro." : "Ninguém na mesa com o nome \""+nome+"\".");
      return null;
    }
    C.dizer = function(texto){
      texto = String(texto||"").trim(); if(!texto) return;
      if(C.estado!=="online"){ aviso("Sem conexão com a mesa. Tente de novo quando reconectar."); return; }
      var m = /^\/(\S+)\s*([\s\S]*)$/.exec(texto);
      if(m){
        var cmd = m[1].toLowerCase(), arg = m[2].trim(), inst = I();
        if(cmd==="r" || cmd==="s"){
          if(!arg){ aviso("Use /r 2d8+3"+(C.papel==="mestre" ? " (ou /s para rolar em segredo)." : ".")); return; }
          if(cmd==="s" && C.papel!=="mestre"){ aviso("Só o mestre rola em segredo."); return; }
          C.secretoProx = (cmd==="s");
          try{ inst.rollFormulaStr(arg); }catch(e){}
          C.secretoProx = false; return;
        }
        if(cmd==="w" || cmd==="sussurro"){
          var mm = /^(\S+)\s+([\s\S]+)$/.exec(arg);
          if(!mm){ aviso("Use /w nome mensagem"); return; }
          var p = acharPessoa(mm[1]); if(!p) return;
          mandar({ t:"chat", para:p.id, texto:mm[2] }); return;
        }
        if(cmd==="ini"){
          var v = parseInt(arg,10);
          if(!isFinite(v)){ aviso("Use /ini 14 para colocar sua iniciativa."); return; }
          if(C.papel!=="jogador"){ aviso("O mestre ajusta a iniciativa na aba Combate."); return; }
          mandar({ t:"iniv", v:v }); return;
        }
        if(cmd==="mapa"){ if(root.__terramarMapa && root.__terramarMapa.abrir) root.__terramarMapa.abrir(); return; }
        if(cmd==="ajuda" || cmd==="?"){ aviso("/r 2d8+3 rola dados · /w nome texto sussurra · /ini 14 define sua iniciativa · /mapa abre o mapa"+(C.papel==="mestre" ? " · /s 1d20 rola em segredo" : "")); return; }
        aviso("Comando desconhecido: /"+cmd+". Digite /ajuda."); return;
      }
      mandar({ t:"chat", texto:texto });
    };
    C.aviso = aviso;
    C.travar = function(id, v){ if(C.papel==="mestre") mandar({ t:"travar", id:id, v:!!v }); };
    C.pedirVersoes = function(id){ mandar({ t:"versoes", id:id }); };
    C.voltarVersao = function(id, ts){ mandar({ t:"voltarVersao", id:id, ts:ts }); };
    C.pedirBackups = function(){ mandar({ t:"backups" }); };
    C.backupAgora = function(){ mandar({ t:"backupAgora" }); };
    C.restaurar = function(nome){ mandar({ t:"restaurar", nome:nome }); };
    C.setIni = function(ini){ C.ini = ini; mandar({ t:"ini", ini:ini }); avisa(); };
    C.mostrarTexto = function(titulo, texto){ mandar({ t:"mostrar", titulo:titulo, texto:texto }); };
    C.mostrarImagem = function(dataUrl, titulo, texto){
      if(C.papel!=="mestre" || ehRef(dataUrl) || String(dataUrl).indexOf("data:image/")!==0) return false;
      var ref = troca(dataUrl), h = ref.slice(3);
      var q = quadroImagem(h); if(!q || !ws) return false;
      try{ ws.send(q); enviados[h]=1; }catch(e){ return false; }
      mandar({ t:"mostrar", titulo:titulo||"", texto:texto||"", hash:h }); return true;
    };
    C.imagem = function(h){
      if(!h) return null;
      if(blobs[h]) return blobs[h];
      if(!pedidos[h] && ws){ pedidos[h]=1; mandar({ t:"pedir", hashes:[h] }); }
      return null;
    };
    // mapa compartilhado: mensagens e imagem (o servidor guarda tudo; o cliente só desenha)
    C.mapa = function(o){ o.t = "mapa"; return mandar(o); };
    C.subirImagem = function(dataUrl){
      if(ehRef(dataUrl) || String(dataUrl).indexOf("data:image/")!==0) return null;
      var ref = troca(dataUrl), h = ref.slice(3), q = quadroImagem(h); if(!q || !ws) return null;
      try{ ws.send(q); enviados[h]=1; }catch(e){ return null; }
      return h;
    };
    C.digitando = function(){ mandar({ t:"dig" }); };
    C.sussurrar = function(id, texto){ if(texto) mandar({ t:"chat", para:id, texto:texto }); };
    C.enviarRolagem = function(o){
      if(C.estado!=="online" || !o) return;
      var c = typeof o.cor==="string" && o.cor.charAt(0)==="#" ? o.cor : null;
      mandar({ t:"rolagem", secreta: !!(C.papel==="mestre" && (C.secretoProx || C.cfg.rolagemSecreta)),
               r:{ label:o.label, total:o.total, detail:o.detail, veredito:o.veredito, cor:c, par:o.par } });
    };
    root.__terramarRolagem = function(o){ C.enviarRolagem(o); };
    // PV/PA rápidos do mestre, sem abrir a ficha
    C.ajustar = function(id, campo, delta){
      if(C.papel!=="mestre" || (campo!=="pv" && campo!=="pa")) return;
      var f = C.fichas.filter(function(x){ return x.id===id; })[0]; if(!f || f[campo]==null) return;
      var max = f[campo+"Max"]; var novo = Math.max(0, Math.min(max!=null ? max : 99999, f[campo]+delta));
      if(novo===f[campo]) return;
      var op = { p:[campo], v:novo };
      mandar({ t:"patch", id:id, ops:[op], seq:++C.seq });
      f[campo] = novo;
      if(C.alvo===id && S){ remotas([op]); }
      avisa();
    };
    function nomeDe(id){ var f=C.fichas.filter(function(x){return x.id===id;})[0]; return f ? (f.personagem||f.nome) : "jogador"; }
    C.nomeDe = nomeDe;

    // ---------- conexão ----------
    C.conectar = function(cfg){
      C.cfg = Object.assign({}, C.cfg, cfg||{});
      var url = normalizaUrl(C.cfg.url);
      if(!url){ C.erro="Informe o endereço do servidor."; avisa(); return; }
      if(!C.cfg.codigo){ C.erro="Informe o código da mesa."; avisa(); return; }
      var chv = url+"|"+C.cfg.codigo+"|"+(C.cfg.senha?"m":"j");
      var novaMesa = (mesaChave && mesaChave!==chv); mesaChave = chv;
      C.desligar(true);
      if(novaMesa) reiniciaSync();
      quer = true; C.erro=""; C.estado="conectando"; avisa();
      try{ ws = new env.WS(url); ws.binaryType = "arraybuffer"; }catch(e){ C.erro="Endereço inválido."; C.estado="desligado"; quer=false; avisa(); return; }
      var meu = ws;
      meu.onopen = function(){
        enviados = {};
        mandar({ t:"entrar", v:PROTO, codigo:C.cfg.codigo, nome:C.cfg.nome||"", token:C.cfg.senha ? undefined : C.cfg.token, senha:C.cfg.senha||undefined });
      };
      meu.onmessage = function(ev){
        if(typeof ev.data==="string"){ var m; try{ m=JSON.parse(ev.data); }catch(e){ return; } aoMensagem(m); }
        else aoImagem(ev.data);
      };
      meu.onclose = function(){
        if(ws!==meu) return;
        var tinha = C.estado==="online"; C.estado = quer ? "conectando" : "desligado"; ws=null; C.latencia=null; clearInterval(pingT);
        if(tinha) log("conexão perdida");
        if(quer){
          if(!tinha && tentativa===0 && !C.erro) C.erro="Não foi possível conectar. Confira o endereço e se o servidor está ligado.";
          tentativa++; clearTimeout(religa);
          religa = setTimeout(function(){ if(quer) C.conectar(C.cfg); }, Math.min(8000, 800*tentativa));
        }
        avisa();
      };
      meu.onerror = function(){};
    };
    C.desligar = function(silencioso){
      quer = false; clearTimeout(religa); clearInterval(pingT);
      var w = ws; ws = null;
      if(w){ try{ w.onclose=null; w.close(); }catch(e){} }
      C.estado="desligado"; C.papel=null; C.alvo=null; C.fichas=[]; C.latencia=null; C.tatica={ on:false, d:null };
      if(!silencioso) avisa();
    };

    // ---------- ações do mestre ----------
    C.abrir = function(id){
      var inst = I(); if(!inst || C.papel!=="mestre" || id===C.alvo) return;
      if(!C.alvo){
        try{ backup = { json:JSON.stringify(inst.dadosFicha()), heroes:JSON.parse(JSON.stringify(inst.state.heroes||[])) }; }catch(e){ backup=null; }
      }
      reiniciaSync(); root.__terramarAlheio = true; C.alvo = id;
      mandar({ t:"abrir", id:id }); avisa();
    };
    C.voltar = function(){
      var inst = I(); if(!inst || !C.alvo) return;
      mandar({ t:"fechar" });
      flush(); reiniciaSync();
      C.alvo = null; root.__terramarAlheio = false;
      if(backup){
        C.aplicando = true; root.__terramarExato = true;
        try{ inst.aplicarInstantanea(backup.json, "Voltou para a sua ficha."); inst.setState({ heroes:backup.heroes }); }catch(e){}
        C.aplicando = false; root.__terramarExato = false;
        if(C.tatica.on) aplicaTatica();
      }
      avisa();
    };
    C.remover = function(id){ if(C.papel==="mestre"){ if(C.alvo===id) C.voltar(); mandar({ t:"remover", id:id }); } };
    C._t = { hashDe:hashDe, pack:pack, diff:diff, setOp:setOp, normalizaUrl:normalizaUrl, flush:flush,
             estado:function(){ return { B:B, S:S, ph:ph, pend:pend, blobs:blobs }; } };
    return C;
  }

  // codec do navegador (os testes em Node trazem o seu)
  var codecNavegador = {
    paraBytes:function(url){
      var m = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(url); if(!m) return null;
      var bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), u = new Uint8Array(bin.length);
      for(var i=0;i<bin.length;i++) u[i] = bin.charCodeAt(i);
      return { mime:m[1], bytes:u };
    },
    deBytes:function(mime, u){
      var s = "", n = 0x8000;
      for(var i=0;i<u.length;i+=n) s += String.fromCharCode.apply(null, u.subarray(i, i+n));
      return "data:"+mime+";base64,"+btoa(s);
    }
  };
  root.__terramarOnline = { criar:criar, hashDe:hashDe, PROTO:PROTO, codec:codecNavegador };
  if(typeof document==="undefined") return;

  // =====================  interface  =====================
  var cliente=null, aberto=false, aba="chat", confirma=null, host=null, ocupado=false, naoLidas=0, sigConexao="";
  var cards=new Map(), feedEl=null, inputEl=null, sigCb="";
  var esc = function(t){ return String(t==null?"":t).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); };
  function E(tag, cls, txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
  function $(id){ return document.getElementById(id); }
  var ponte = function(){ return root.terramarDesktop && root.terramarDesktop.iniciarMesa ? root.terramarDesktop : null; };
  var euId = function(){ return cliente.papel==="mestre" ? "mestre" : cliente.id; };
  var hora = function(ts){ return new Date(ts||Date.now()).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}); };
  function ha(ts){
    if(!ts) return "ainda não editou";
    var s = Math.max(0, Math.round((Date.now()-ts)/1000));
    if(s<10) return "editado agora";
    if(s<60) return "editado há "+s+" s";
    if(s<3600) return "editado há "+Math.round(s/60)+" min";
    if(s<86400) return "editado há "+Math.round(s/3600)+" h";
    return "editado em "+new Date(ts).toLocaleDateString("pt-BR");
  }

  function css(){
    var s=document.createElement("style");
    s.textContent=[
    "#tmo-b,#tmo-p,#tmo-n,#tmo-t,#tmo-p *{box-sizing:border-box}",
    "button:focus-visible,[role=button]:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible,a:focus-visible,[tabindex]:focus-visible{outline:2px solid #f6c453!important;outline-offset:2px}",
    "#tmo-b{position:fixed;left:14px;bottom:46px;z-index:99990;display:flex;align-items:center;gap:9px;font:700 12px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#f6e6bd;background:linear-gradient(180deg,#1b4468,#0d2136);border:1px solid #b98f47;border-radius:2px 14px 2px 14px;padding:10px 18px 10px 14px;cursor:pointer;box-shadow:0 6px 20px #000a}",
    "#tmo-b:hover{border-color:#f6e6bd}#tmo-b small{font:600 10px Saira,system-ui,sans-serif;letter-spacing:.04em;color:#9db1c7;text-transform:none}",
    ".tmo-dot{width:9px;height:9px;transform:rotate(45deg);background:#778;flex:none}.on .tmo-dot,.tmo-dot.on{background:#4fd18b;box-shadow:0 0 8px #4fd18b}.ct .tmo-dot,.tmo-dot.ct{background:#e8b060;animation:tmo-p 1s infinite}.er .tmo-dot{background:#e0566e}",
    "@keyframes tmo-p{50%{opacity:.25}}",
    ".tmo-bd{min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#e0566e;color:#fff;font:700 11px Saira,system-ui,sans-serif;display:grid;place-items:center;letter-spacing:0}",
    "#tmo-p{position:fixed;left:14px;bottom:96px;z-index:99990;width:430px;max-width:calc(100vw - 28px);height:min(72vh,620px);display:none;flex-direction:column;background:linear-gradient(180deg,rgba(15,40,66,.985),rgba(8,22,38,.985));border:1px solid #b98f47;border-radius:2px 20px 2px 20px;box-shadow:0 16px 48px #000c,inset 0 0 0 1px rgba(246,230,189,.07);color:#e9eef5;font:13px Saira,system-ui,sans-serif;overflow:hidden}",
    "#tmo-p.on{display:flex}",
    ".tmo-hd{display:flex;align-items:center;gap:10px;padding:13px 16px 9px}.tmo-ti{flex:1;min-width:0}.tmo-ti b{display:block;font:700 14px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#f6e6bd}.tmo-ti span{font-size:11px;color:#9db1c7}",
    ".tmo-fx{all:unset;cursor:pointer;color:#9db1c7;font-size:18px;padding:2px 8px}.tmo-fx:hover{color:#f6e6bd}",
    ".tmo-tabs{display:flex;padding:0 10px;border-bottom:1px solid rgba(216,180,106,.35)}",
    ".tmo-tab{all:unset;cursor:pointer;position:relative;font:700 11px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#8aa0b8;padding:10px 13px;border-bottom:2px solid transparent;margin-bottom:-1px}.tmo-tab:hover{color:#f6e6bd}.tmo-tab.on{color:#f6e6bd;border-bottom-color:#d8b46a}.tmo-tab .tmo-bd{position:absolute;top:2px;right:-4px;height:15px;min-width:15px;font-size:10px}",
    ".tmo-body{flex:1;min-height:0;display:flex;flex-direction:column}.tmo-rol{flex:1;overflow-y:auto;padding:14px 16px 16px}",
    ".tmo-tools{display:flex;gap:8px;align-items:center;padding:8px 14px;border-bottom:1px solid rgba(255,255,255,.07);font-size:11px;color:#9db1c7}.tmo-tools label{display:flex;gap:6px;align-items:center;cursor:pointer;margin-left:auto}.tmo-tools input{accent-color:#d8b46a}",
    ".tmo-bt{all:unset;cursor:pointer;text-align:center;font:700 11px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);padding:9px 14px;border-radius:2px 10px 2px 10px}.tmo-bt:hover{filter:brightness(1.08)}.tmo-bt[disabled]{opacity:.5;cursor:default}",
    ".tmo-bt.s{color:#f6e6bd;background:#17395a;box-shadow:inset 0 0 0 1px #2c4a6b}.tmo-bt.d{color:#fff;background:#c0364b}.tmo-bt.p{padding:5px 10px;font-size:10px}",
    ".tmo-feed{flex:1;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:9px}",
    ".tmo-m{max-width:92%;align-self:flex-start;padding:7px 11px 8px;background:rgba(255,255,255,.06);border-radius:2px 12px 2px 12px;line-height:1.4;word-break:break-word}.tmo-m.eu{align-self:flex-end;background:rgba(46,143,190,.22)}",
    ".tmo-m header{display:flex;gap:7px;align-items:baseline;font-size:11px;color:#9db1c7;margin-bottom:2px}.tmo-m header b{font:700 12px Cinzel,Georgia,serif;letter-spacing:.06em;color:#f6e6bd;cursor:pointer}.tmo-m header time{margin-left:auto;opacity:.7}.tmo-m p{margin:0;white-space:pre-wrap;color:#eaf1f8}",
    ".tmo-m.sus{background:rgba(150,110,210,.2);box-shadow:inset 0 0 0 1px rgba(190,150,255,.35)}.tmo-m.sus header em{color:#cdb2ff;font-style:normal}",
    ".tmo-sis{align-self:center;font-size:11px;letter-spacing:.04em;color:#8aa0b8;padding:2px 10px}",
    ".tmo-roll{align-self:stretch;display:grid;grid-template-columns:1fr auto;align-items:center;gap:1px 14px;padding:9px 13px;background:linear-gradient(90deg,rgba(255,255,255,.07),rgba(255,255,255,.02));border-left:4px solid var(--c,#d8b46a);border-radius:2px 14px 2px 14px}",
    ".tmo-roll .q{grid-column:1/-1;font-size:11px;color:#9db1c7}.tmo-roll .q b{font:700 12px Cinzel,Georgia,serif;letter-spacing:.06em;color:#f6e6bd}.tmo-roll .l{font-weight:600;color:#eaf1f8}.tmo-roll .dt{font-size:11px;color:#9db1c7;grid-column:1}.tmo-roll .v{font:700 11px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:var(--c,#d8b46a)}",
    ".tmo-roll .n{grid-row:2/5;grid-column:2;font:700 34px/1 Cinzel,Georgia,serif;color:var(--c,#f6e6bd);text-shadow:0 0 16px var(--c,transparent);text-align:right;min-width:52px}",
    ".tmo-roll .pr{display:flex;gap:6px;margin-top:3px}.tmo-roll .pr i{font-style:normal;font-size:11px;padding:1px 7px;border-radius:2px 8px 2px 8px;background:rgba(255,255,255,.1);color:#9db1c7;text-decoration:line-through}.tmo-roll .pr i.k{text-decoration:none;color:#0d2136;background:var(--c,#d8b46a);font-weight:700}",
    ".tmo-roll.ex .n{font-size:40px}.tmo-roll.sec .q::after{content:'SECRETA';margin-left:8px;padding:1px 6px;border-radius:8px;background:#7a1f2b;color:#fff;font-size:9px;letter-spacing:.12em}",
    ".tmo-in{display:flex;gap:8px;padding:10px 12px;border-top:1px solid rgba(216,180,106,.3);background:rgba(0,0,0,.18)}.tmo-in input{flex:1;min-width:0;background:#06121f;color:#eaf1f8;border:1px solid #2c4a6b;border-radius:2px 10px 2px 10px;padding:9px 12px;font:13px Saira,system-ui,sans-serif}.tmo-in input:focus{outline:2px solid #d8b46a;outline-offset:1px}",
    ".tmo-dica{padding:0 14px 8px;font-size:10px;color:#6f86a0;background:rgba(0,0,0,.18)}",
    ".tmo-card{margin:0 0 11px;padding:12px;background:rgba(255,255,255,.04);border:1px solid rgba(216,180,106,.28);border-radius:2px 16px 2px 16px;transition:border-color .3s}.tmo-card.vendo{border-color:#d8b46a;background:rgba(216,180,106,.08)}.tmo-card.off{opacity:.62}",
    ".tmo-ct{display:flex;gap:12px;align-items:center}.tmo-av{width:50px;height:50px;flex:none;border-radius:2px 14px 2px 14px;background:#17395a center/cover;border:1px solid #b98f47;display:grid;place-items:center;font:700 20px Cinzel,Georgia,serif;color:#f6e6bd}",
    ".tmo-ci{flex:1;min-width:0}.tmo-ci b{display:block;font:700 14px Cinzel,Georgia,serif;letter-spacing:.05em;color:#f6e6bd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tmo-ci span{display:block;font-size:11px;color:#9db1c7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tmo-vt{display:flex;align-items:center;gap:8px;margin-top:9px}.tmo-vt em{font:700 10px Cinzel,Georgia,serif;font-style:normal;letter-spacing:.14em;width:20px;color:#9db1c7}.tmo-bar{flex:1;height:9px;background:rgba(255,255,255,.1);transform:skewX(-22deg);overflow:hidden}.tmo-bar i{display:block;height:100%;width:0;transition:width .55s cubic-bezier(.2,.8,.2,1),background .4s}",
    ".tmo-bar.pv i{background:linear-gradient(90deg,#c0364b,#ff7d8f)}.tmo-bar.pv.bx i{background:linear-gradient(90deg,#8a1020,#e0364b);animation:tmo-p 1s infinite}.tmo-bar.pa i{background:linear-gradient(90deg,#2e8fbe,#7fd0ff)}",
    ".tmo-vt span{font:600 12px Saira,system-ui,sans-serif;min-width:54px;text-align:right;color:#eaf1f8}.tmo-q{all:unset;cursor:pointer;width:24px;height:22px;text-align:center;line-height:22px;font:700 14px Saira,system-ui,sans-serif;color:#f6e6bd;background:#17395a;box-shadow:inset 0 0 0 1px #2c4a6b;border-radius:2px 8px 2px 8px}.tmo-q:hover{background:#245580}",
    ".tmo-ac{display:flex;gap:8px;margin-top:10px}",
    ".tmo-cx label{display:block;margin:12px 0 4px;font:700 10px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#9db1c7}.tmo-cx input{width:100%;background:#06121f;color:#eaf1f8;border:1px solid #2c4a6b;border-radius:2px 10px 2px 10px;padding:9px 12px;font:13px Saira,system-ui,sans-serif}.tmo-cx input:focus{outline:2px solid #d8b46a;outline-offset:1px}.tmo-cx input[readonly]{font:600 14px ui-monospace,Consolas,monospace;color:#f6e6bd}",
    ".tmo-cx h5{margin:20px 0 2px;font:700 12px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#f6e6bd}.tmo-cx small{color:#9db1c7;line-height:1.45}.tmo-cx .err{margin-top:10px;color:#ff9aa8}.tmo-cx .aviso{margin-top:10px;color:#f1c98a}.tmo-cx .lin{display:flex;gap:8px;margin-top:14px;align-items:center}",
    ".tmo-cx .cx{margin-top:12px;padding:6px 14px 14px;border:1px solid rgba(216,180,106,.3);border-radius:2px 14px 2px 14px;background:rgba(0,0,0,.2)}",
    "#tmo-n{position:fixed;bottom:46px;left:200px;max-width:calc(100vw - 210px);z-index:99991;display:none;align-items:center;gap:12px;background:linear-gradient(180deg,#1b4468,#0d2136);color:#f6e6bd;border:1px solid #d8b46a;border-radius:2px 14px 2px 14px;padding:8px 18px;font:600 13px Saira,system-ui,sans-serif;box-shadow:0 6px 22px #000a}#tmo-n.rc{background:linear-gradient(180deg,#8a4a12,#5c2f08);border-color:#e8b060}#tmo-n.rc .tmo-dot{background:#ffd48a;animation:tmo-p 1s infinite}",
    "#tmo-n button{all:unset;cursor:pointer;font:700 10px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#0d2136;background:#f6e6bd;padding:5px 10px;border-radius:2px 8px 2px 8px}",
    "#tmo-t{position:fixed;top:14px;right:14px;z-index:99992;display:flex;flex-direction:column;gap:8px;width:300px;max-width:calc(100vw - 28px);pointer-events:none}",
    "#tmo-t .tmo-roll,#tmo-t .tmo-m{pointer-events:auto;background:rgba(10,28,46,.97);box-shadow:0 8px 26px #000b;animation:tmo-in .25s ease-out}@keyframes tmo-in{from{transform:translateX(30px);opacity:0}}#tmo-t .tmo-m{max-width:100%;align-self:stretch}",
    "@keyframes tmglow{0%{box-shadow:0 0 0 2px #f6e6bd,0 0 22px 6px rgba(216,180,106,.95)}100%{box-shadow:0 0 0 0 transparent,0 0 0 0 transparent}}.tm-glow{animation:tmglow 1.9s ease-out;border-radius:4px}",
    ".tmo-tab{padding:10px 9px}.tmo-cx .lin{flex-wrap:wrap}.tmo-cx .lin .tmo-bt{white-space:nowrap;padding:9px 11px;font-size:10px}.tmo-card .tmo-ac{flex-wrap:wrap}.tmo-ver{margin-top:9px;padding:8px 10px;background:rgba(0,0,0,.25);border-radius:2px 10px 2px 10px;font-size:12px}.tmo-ver div{display:flex;gap:8px;align-items:center;padding:3px 0;color:#c9d6e4}.tmo-ver div span{flex:1}.tmo-lk{font-size:10px;letter-spacing:.1em;color:#ffd48a}",
    ".tmo-cb h5,.tmo-mo h5{margin:0 0 8px;font:700 12px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#f6e6bd}.tmo-cb .bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;align-items:center}.tmo-cb .row{display:flex;gap:8px;align-items:center;padding:7px 10px;margin-bottom:6px;background:rgba(255,255,255,.05);border-left:3px solid #2c4a6b;border-radius:2px 10px 2px 10px}.tmo-cb .row.vez{border-left-color:#d8b46a;background:rgba(216,180,106,.14)}.tmo-cb .row b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:700 13px Cinzel,Georgia,serif;color:#f6e6bd}.tmo-cb .row em{font-style:normal;font-size:10px;color:#9db1c7;letter-spacing:.08em}",
    ".tmo-cb input[type=number],.tmo-cb input[type=text],.tmo-mo input[type=text],.tmo-mo textarea{background:#06121f;color:#eaf1f8;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;padding:7px 9px;font:13px Saira,system-ui,sans-serif}.tmo-cb input[type=number]{width:64px;text-align:center}.tmo-cb .add{display:flex;gap:8px;margin-top:10px}.tmo-cb .add input[type=text]{flex:1;min-width:0}.tmo-cb label{font-size:12px;color:#c9d6e4;display:flex;gap:8px;align-items:center;margin:10px 0}",
    ".tmo-mo textarea{width:100%;min-height:120px;resize:vertical}.tmo-mo input[type=text]{width:100%;margin-bottom:10px}.tmo-mo .pv{max-width:100%;max-height:150px;margin:10px 0;border:1px solid #b98f47;border-radius:2px 12px 2px 12px;display:block}.tmo-mo p{color:#9db1c7;font-size:12px;margin:0 0 10px;line-height:1.45}",
    ".tmo-cx .res{margin-top:10px;padding:10px 12px;background:rgba(0,0,0,.25);border-radius:2px 12px 2px 12px;font-size:12px;line-height:1.6}.tmo-cx .res .ok{color:#6fe39a}.tmo-cx .res .no{color:#ff9aa8}.tmo-cx .res code{display:block;margin-top:6px;padding:6px 8px;background:#06121f;color:#f6e6bd;font:12px ui-monospace,Consolas,monospace;word-break:break-all;user-select:all}.tmo-cx .bk{display:flex;gap:8px;align-items:center;padding:5px 0;border-top:1px solid rgba(255,255,255,.07);font-size:12px}.tmo-cx .bk span{flex:1}",
    "#tmo-i{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:99989;display:none;align-items:center;gap:6px;max-width:min(62vw,720px);padding:7px 12px;background:linear-gradient(180deg,#1b4468,#0d2136);border:1px solid #b98f47;border-radius:2px 14px 2px 14px;box-shadow:0 6px 20px #000a;overflow-x:auto}#tmo-i .rd{font:700 10px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#9db1c7;margin-right:6px;white-space:nowrap}",
    "#tmo-i .ch{flex:none;display:flex;gap:6px;align-items:baseline;padding:4px 10px;border-radius:2px 8px 2px 8px;background:rgba(255,255,255,.07);color:#c9d6e4;font:600 12px Saira,system-ui,sans-serif;white-space:nowrap}#tmo-i .ch b{font:700 11px Cinzel,Georgia,serif;color:#9db1c7}#tmo-i .ch.vez{background:linear-gradient(180deg,#f6e6bd,#d8b46a);color:#0d2136;box-shadow:0 0 14px rgba(216,180,106,.7)}#tmo-i .ch.vez b{color:#0d2136}#tmo-i .ch.eu{box-shadow:inset 0 0 0 1px #7fd0ff}",
    "#tmo-l{position:fixed;top:12px;left:14px;z-index:99988;display:none;padding:6px 14px;background:linear-gradient(180deg,#8a4a12,#5c2f08);color:#ffe6bd;border:1px solid #e8b060;border-radius:2px 12px 2px 12px;font:700 11px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase}body.tm-travada [data-fld]{pointer-events:none;opacity:.85}",
    "#tmo-o{position:fixed;inset:0;z-index:99993;display:none;align-items:center;justify-content:center;padding:24px;background:rgba(3,10,18,.88);cursor:pointer}#tmo-o .cx{max-width:min(92vw,980px);max-height:92vh;overflow:auto;padding:18px 22px;background:linear-gradient(180deg,#12304d,#0a1c2e);border:1px solid #d8b46a;border-radius:2px 22px 2px 22px;box-shadow:0 20px 70px #000;cursor:default;color:#eaf1f8;font:15px/1.55 Saira,system-ui,sans-serif}",
    "#tmo-o h3{margin:0 0 10px;font:700 18px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#f6e6bd}#tmo-o img{display:block;max-width:100%;max-height:70vh;margin:0 auto 12px;border-radius:2px 14px 2px 14px}#tmo-o p{margin:0;white-space:pre-wrap}#tmo-o small{display:block;margin-top:14px;color:#8aa0b8;font-size:11px;text-align:center}",
    "#tmo-p.on{animation:tmo-pop .28s cubic-bezier(.2,.9,.3,1.08)}@keyframes tmo-pop{from{opacity:0;transform:translateY(16px) scale(.96)}}",
    ".tmo-body>*{animation:tmo-fd .24s ease-out both}.tmo-body>*:nth-child(2){animation-delay:.04s}.tmo-body>*:nth-child(3){animation-delay:.08s}@keyframes tmo-fd{from{opacity:0;transform:translateY(6px)}}",
    ".tmo-m.novo,.tmo-roll.novo{animation:tmo-msg .32s cubic-bezier(.2,.9,.3,1.1)}@keyframes tmo-msg{from{opacity:0;transform:translateY(12px) scale(.97)}}.tmo-roll.novo .n{animation:tmo-num .6s cubic-bezier(.2,1.4,.4,1)}@keyframes tmo-num{0%{transform:scale(.4);opacity:0}60%{transform:scale(1.25)}}",
    ".tmo-dot.on,.on .tmo-dot{animation:tmo-ring 2.4s ease-out infinite}@keyframes tmo-ring{0%{box-shadow:0 0 0 0 rgba(79,209,139,.7)}70%,100%{box-shadow:0 0 0 8px rgba(79,209,139,0)}}",
    ".tmo-dig{height:0;overflow:hidden;padding:0 16px;font-size:11px;color:#9db1c7;transition:height .2s,padding .2s;display:flex;align-items:center;gap:6px;background:rgba(0,0,0,.18)}.tmo-dig.on{height:22px}.tmo-dig i{width:4px;height:4px;border-radius:50%;background:#d8b46a;animation:tmo-dg 1s infinite}.tmo-dig i:nth-of-type(2){animation-delay:.15s}.tmo-dig i:nth-of-type(3){animation-delay:.3s}@keyframes tmo-dg{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-4px);opacity:1}}",
    ".tmo-bar.dano{animation:tmo-dn .6s}.tmo-bar.cura{animation:tmo-cr .6s}@keyframes tmo-dn{0%,40%{box-shadow:0 0 12px 2px rgba(255,90,110,.9)}}@keyframes tmo-cr{0%,40%{box-shadow:0 0 12px 2px rgba(111,214,160,.9)}}",
    ".tmo-bd{animation:tmo-bump .4s cubic-bezier(.2,1.6,.4,1)}@keyframes tmo-bump{from{transform:scale(.3)}}",
    "@media (prefers-reduced-motion:reduce){#tmo-p.on,.tmo-body>*,.tmo-m.novo,.tmo-roll.novo,.tmo-roll.novo .n,.tmo-dot,.tmo-dig i,.tmo-bar.dano,.tmo-bar.cura,.tmo-bd{animation:none!important}}",
    "@media (prefers-reduced-motion:reduce){.tm-glow,.ct .tmo-dot,#tmo-n.rc .tmo-dot,.tmo-bar.pv.bx i{animation:none}.tmo-bar i{transition:none}}"
    ].join("\n");
    document.head.appendChild(s);
  }

  // ---------- brilho nos campos que o outro alterou ----------
  function foto(){
    var m = new Map();
    Array.prototype.forEach.call(document.querySelectorAll("[data-fld]"), function(e){ m.set(e, String(e.value)); });
    return m;
  }
  function brilho(f){
    f.forEach(function(v, e){
      if(!e.isConnected || String(e.value)===v) return;
      e.classList.remove("tm-glow"); void e.offsetWidth; e.classList.add("tm-glow");
      setTimeout(function(){ e.classList.remove("tm-glow"); }, 2000);
    });
  }

  // ---------- som opcional ----------
  var audio=null;
  function bipe(tipo){
    if(!cliente || cliente.cfg.som===false) return;
    try{
      audio = audio || new (root.AudioContext||root.webkitAudioContext)();
      var t0 = audio.currentTime, notas = tipo==="rolagem" ? [660,880] : [520,780];
      notas.forEach(function(f,i){
        var o=audio.createOscillator(), g=audio.createGain(); o.type="triangle"; o.frequency.value=f;
        g.gain.setValueAtTime(0.0001,t0+i*.09); g.gain.exponentialRampToValueAtTime(.12,t0+i*.09+.015); g.gain.exponentialRampToValueAtTime(.0001,t0+i*.09+.16);
        o.connect(g); g.connect(audio.destination); o.start(t0+i*.09); o.stop(t0+i*.09+.2);
      });
    }catch(e){}
  }

  // ---------- mensagens ----------
  function corVeredito(v){
    v = String(v||"");
    if(/falha/i.test(v)) return "#ff7d8f";
    if(/sucesso/i.test(v)) return "#6fe39a";
    return "#f6e6bd";
  }
  function quem(m){ return m.de.pers ? m.de.nome+" · "+m.de.pers : m.de.nome; }
  function msgEl(m, naToast){
    var eu = cliente && m.de.id===euId();
    var d;
    if(m.tipo==="sistema"){ d=E("div","tmo-sis",m.texto); return d; }
    if(m.tipo==="rolagem"){
      var r=m.r||{}; d=E("div","tmo-roll"+(m.secreta?" sec":"")+(/extremo/i.test(r.veredito)?" ex":""));
      d.style.setProperty("--c", corVeredito(r.veredito));
      var q=E("div","q"); var b=E("b",null,quem(m)); q.appendChild(b); d.appendChild(q);
      d.appendChild(E("div","l",r.label));
      d.appendChild(E("div","n",String(r.total)));
      if(r.detail) d.appendChild(E("div","dt",r.detail));
      if(r.veredito) d.appendChild(E("div","v",r.veredito));
      if(r.par){ var pr=E("div","pr"); r.par.forEach(function(p){ pr.appendChild(E("i",p.escolhido?"k":"",String(p.valor))); }); d.appendChild(pr); }
      return d;
    }
    d=E("div","tmo-m"+(eu?" eu":"")+(m.tipo==="sussurro"?" sus":""));
    var h=E("header"); var nm=E("b",null,quem(m)); nm.title="Sussurrar";
    nm.onclick=function(){ if(!eu && inputEl){ inputEl.value="/w "+m.de.nome.split(" ")[0]+" "; inputEl.focus(); } };
    h.appendChild(nm);
    if(m.tipo==="sussurro"){ h.appendChild(E("em",null, eu ? "sussurrou para "+(m.para&&m.para.nome) : "sussurrou para você")); }
    h.appendChild(E("time",null,hora(m.ts))); d.appendChild(h); d.appendChild(E("p",null,m.texto));
    return d;
  }
  function pertoDoFim(){ return !feedEl || feedEl.scrollHeight-feedEl.scrollTop-feedEl.clientHeight < 90; }
  function rolaFim(){ if(feedEl) feedEl.scrollTop = feedEl.scrollHeight; }
  function toast(m){
    var box=$("tmo-t"); if(!box) return;
    var e = m.tipo==="rolagem" ? msgEl(m) : (function(){ var x=msgEl(m); return x; })();
    box.appendChild(e);
    while(box.children.length>4) box.removeChild(box.firstChild);
    setTimeout(function(){ if(e.parentNode) e.parentNode.removeChild(e); }, m.tipo==="rolagem" ? 5200 : 4200);
  }
  function aoMsg(m, historico){
    if(historico){ if(feedEl) desenhaFeed(); return; }
    var meu = m.de.id===euId(), vendo = aberto && aba==="chat";
    if(vendo && feedEl){ var fim=pertoDoFim()||meu; var nm=msgEl(m); nm.classList.add("novo"); feedEl.appendChild(nm); digFim(m.de&&m.de.id); while(feedEl.children.length>300) feedEl.removeChild(feedEl.firstChild); if(fim) rolaFim(); }
    if(meu || m.tipo==="sistema" || m.local) return;
    if(!vendo){ naoLidas++; toast(m); pintaDock(); pintaAbas(); }
    bipe(m.tipo);
  }
  // número que conta até o novo valor (barras do mestre)
  function contar(el, de, para, mx){
    var t0=Date.now(), d=420; if(el._raf) cancelAnimationFrame(el._raf);
    if(root.matchMedia && root.matchMedia("(prefers-reduced-motion:reduce)").matches){ el.textContent=para+" / "+mx; return; }
    (function passo(){ var p=Math.min(1,(Date.now()-t0)/d), e=1-Math.pow(1-p,3); el.textContent=Math.round(de+(para-de)*e)+" / "+mx; if(p<1) el._raf=requestAnimationFrame(passo); })();
  }
  // "fulano está digitando…"
  var digs={}, digEl=null, digT=null, ultDig=0;
  function digPinta(){
    if(!digEl) return; var now=Date.now(), nomes=[];
    for(var k in digs){ if(now-digs[k].t>3200) delete digs[k]; else nomes.push(digs[k].nome); }
    digEl.className="tmo-dig"+(nomes.length?" on":"");
    digEl.innerHTML=""; if(nomes.length){ digEl.appendChild(E("span",null,nomes.slice(0,2).join(", ")+(nomes.length>2?" e mais "+(nomes.length-2):"")+(nomes.length===1?" está digitando":" estão digitando"))); for(var i=0;i<3;i++) digEl.appendChild(E("i")); }
    clearTimeout(digT); if(nomes.length) digT=setTimeout(digPinta,800);
  }
  function aoDig(m){ if(!m||!m.de) return; digs[m.de]={nome:m.nome||"Alguém",t:Date.now()}; digPinta(); }
  function digFim(id){ if(id&&digs[id]){ delete digs[id]; digPinta(); } }
  function desenhaFeed(){
    feedEl.textContent="";
    cliente.msgs.forEach(function(m){ feedEl.appendChild(msgEl(m)); });
    if(!cliente.msgs.length) feedEl.appendChild(E("div","tmo-sis","Nenhuma mensagem ainda. Role um dado ou escreva algo."));
    rolaFim();
  }

  // ---------- peças da tela ----------
  function pintaDock(){
    var b=$("tmo-b"); if(!b) return;
    var C=cliente, c = C.estado==="online" ? "on" : (C.estado==="conectando" ? "ct" : (C.erro ? "er" : ""));
    b.className = c;
    b.textContent="";
    b.appendChild(E("span","tmo-dot"));
    b.appendChild(E("span",null,(C.papel==="mestre" || host) ? "Mesa" : "Online"));
    if(C.estado==="online" && C.latencia!=null) b.appendChild(E("small",null,C.latencia+" ms"));
    if(naoLidas>0) b.appendChild(E("span","tmo-bd",naoLidas>99?"99+":String(naoLidas)));
    var rc = C.estado==="conectando" && C.papel, n=$("tmo-n");
    n.textContent="";
    if(rc){
      n.className="rc"; n.style.display="flex";
      n.appendChild(E("span","tmo-dot")); n.appendChild(E("span",null,"Reconectando à mesa… o que você editar será enviado quando voltar."));
    } else if(C.papel==="mestre" && C.alvo){
      n.className=""; n.style.display="flex";
      var sp=E("span"); sp.appendChild(document.createTextNode("Editando a ficha de ")); sp.appendChild(E("b",null,C.nomeDe(C.alvo))); n.appendChild(sp);
      var bt=E("button",null,"Voltar à minha"); bt.onclick=function(){ C.voltar(); }; n.appendChild(bt);
    } else n.style.display="none";
  }
  function pintaCab(){
    var C=cliente, st = C.estado==="online" ? (C.papel==="mestre" ? "Mesa aberta · você é o mestre" : "Conectado à mesa") : (C.estado==="conectando" ? "Conectando…" : (host ? "Mesa parada" : "Desconectado"));
    $("tmo-st").textContent = st+(C.estado==="online" && C.latencia!=null ? " · "+C.latencia+" ms" : "");
  }
  function pintaAbas(){
    var C=cliente, box=$("tmo-tabs"); box.textContent="";
    var abas=[["chat","Chat"]]; if(C.papel==="mestre"){ abas.push(["jogadores","Jogadores"]); abas.push(["combate","Combate"]); abas.push(["mostrar","Mostrar"]); } abas.push(["conexao","Conexão"]);
    abas.forEach(function(a){
      var t=E("button","tmo-tab"+(aba===a[0]?" on":""),a[1]);
      if(a[0]==="chat" && naoLidas>0) t.appendChild(E("span","tmo-bd",naoLidas>99?"99+":String(naoLidas)));
      t.onclick=function(){ aba=a[0]; if(aba==="chat") naoLidas=0; sigConexao=""; pintar(true); };
      box.appendChild(t);
    });
  }

  function corpoChat(body){
    var C=cliente;
    if(C.papel==="mestre"){
      var tl=E("div","tmo-tools"); tl.appendChild(E("span",null,"/r dados · /s em segredo · /w sussurro"));
      var lb=E("label"), ck=E("input"); ck.type="checkbox"; ck.checked=!!C.cfg.rolagemSecreta;
      ck.onchange=function(){ C.cfg.rolagemSecreta=ck.checked; salvar(C.cfg); };
      lb.appendChild(ck); lb.appendChild(document.createTextNode("Minhas rolagens secretas")); tl.appendChild(lb); body.appendChild(tl);
    }
    feedEl=E("div","tmo-feed"); body.appendChild(feedEl); desenhaFeed();
    digEl=E("div","tmo-dig"); body.appendChild(digEl); digPinta();
    var f=E("div","tmo-in"); inputEl=E("input"); inputEl.maxLength=500; inputEl.placeholder="Mensagem ou /r 2d8+3"; inputEl.setAttribute("aria-label","Mensagem");
    var env_=E("button","tmo-bt","Enviar");
    var enviar=function(){ var t=inputEl.value; if(!t.trim()) return; C.dizer(t); inputEl.value=""; };
    inputEl.onkeydown=function(e){ if(e.key==="Enter"){ e.preventDefault(); enviar(); } };
    inputEl.oninput=function(){ if(inputEl.value && inputEl.value.charAt(0)!=="/" && Date.now()-ultDig>2200){ ultDig=Date.now(); C.digitando(); } };
    env_.onclick=enviar; f.appendChild(inputEl); f.appendChild(env_); body.appendChild(f);
    body.appendChild(E("div","tmo-dica","Clique no nome de alguém para sussurrar. As rolagens de todos aparecem aqui."));
    setTimeout(function(){ if(inputEl) inputEl.focus(); }, 30);
  }

  // cartões do mestre: atualizados no lugar, para as barras animarem
  function corpoJogadores(body){
    var sc=E("div","tmo-rol"); sc.id="tmo-lista"; body.appendChild(sc); cards.clear(); atualizaJog();
  }
  function atualizaJog(){
    var sc=$("tmo-lista"), C=cliente; if(!sc || aba!=="jogadores") return;
    var vivos={};
    if(!C.fichas.length){ if(!sc.querySelector(".tmo-vazio")){ sc.textContent=""; cards.clear(); sc.appendChild(E("div","tmo-sis tmo-vazio","Ninguém entrou ainda. Passe o endereço e o código (aba Conexão).")); } return; }
    var v0=sc.querySelector(".tmo-vazio"); if(v0) sc.removeChild(v0);
    C.fichas.forEach(function(f, i){
      vivos[f.id]=1;
      var c=cards.get(f.id);
      if(!c){ c=montaCard(f); cards.set(f.id,c.el); sc.appendChild(c.el); c=cards.get(f.id); }
      preencheCard(c, f);
    });
    cards.forEach(function(el,id){ if(!vivos[id]){ if(el.parentNode) el.parentNode.removeChild(el); cards.delete(id); } });
  }
  function montaCard(f){
    var el=E("div","tmo-card"), C=cliente;
    var ct=E("div","tmo-ct"), av=E("div","tmo-av"), ci=E("div","tmo-ci"), nm=E("b"), l1=E("span"), l2=E("span");
    ci.appendChild(nm); ci.appendChild(l1); ci.appendChild(l2); ct.appendChild(av); ct.appendChild(ci); el.appendChild(ct);
    var barras={};
    ["pv","pa"].forEach(function(k){
      var vt=E("div","tmo-vt"), lab=E("em",null,k.toUpperCase()), bar=E("div","tmo-bar "+k), fill=E("i"), txt=E("span");
      bar.appendChild(fill); vt.appendChild(lab); vt.appendChild(bar); vt.appendChild(txt);
      [["−",-1],["+",1]].forEach(function(q){
        var b=E("button","tmo-q",q[0]); b.title=(k==="pv" ? (q[1]<0?"Dano":"Cura") : (q[1]<0?"Gastar":"Recuperar"))+" · Shift = 5";
        b.onclick=function(e){ C.ajustar(f.id,k,q[1]*(e.shiftKey?5:1)); };
        vt.appendChild(b);
      });
      el.appendChild(vt); barras[k]={fill:fill,txt:txt,bar:bar};
    });
    var ac=E("div","tmo-ac"), ab=E("button","tmo-bt p","Abrir ficha"), rm=E("button","tmo-bt s p","Remover");
    ab.onclick=function(){ C.abrir(f.id); };
    rm.onclick=function(){
      if(confirma===f.id){ confirma=null; C.remover(f.id); }
      else { confirma=f.id; rm.textContent="Confirmar"; rm.className="tmo-bt d p"; setTimeout(function(){ if(confirma===f.id){ confirma=null; rm.textContent="Remover"; rm.className="tmo-bt s p"; } },4000); }
    };
    var vb=E("button","tmo-bt s p","Versões"), tb=E("button","tmo-bt s p","Travar");
    var ver=E("div","tmo-ver"); ver.style.display="none"; ver.dataset.aberto="";
    vb.onclick=function(){ var a=!ver.dataset.aberto; ver.dataset.aberto=a?"1":""; ver.style.display=a?"block":"none"; if(a){ C.pedirVersoes(f.id); ver.textContent="Carregando…"; } };
    tb.onclick=function(){ var fi=C.fichas.filter(function(x){ return x.id===f.id; })[0]; C.travar(f.id, !(fi && fi.travada)); if(fi) fi.travada=!fi.travada; atualizaJog(); };
    ac.appendChild(ab); ac.appendChild(vb); ac.appendChild(tb); ac.appendChild(rm); el.appendChild(ac); el.appendChild(ver);
    el._r={ av:av, nm:nm, l1:l1, l2:l2, barras:barras, ab:ab, tb:tb, ver:ver };
    return { el:el };
  }
  function preencheCard(c, f){
    var el = c.el || c, R=el._r, C=cliente;
    el.className="tmo-card"+(f.online?"":" off")+(C.alvo===f.id?" vendo":"");
    R.nm.textContent = f.personagem || f.nome;
    R.l1.textContent = (f.personagem ? f.nome+" · " : "")+(f.classe||"")+(f.raca ? " · "+f.raca : "");
    R.l2.textContent = (f.online ? "● online" : "○ offline")+" · "+ha(f.atualizado)+(f.travada ? " · 🔒 travada" : "");
    R.l2.setAttribute("data-ts", f.atualizado||0);
    var img = f.retrato ? C.imagem(f.retrato) : null;
    if(img){ R.av.style.backgroundImage="url("+img+")"; R.av.textContent=""; }
    else { R.av.style.backgroundImage=""; R.av.textContent=(f.personagem||f.nome||"?").trim().charAt(0).toUpperCase(); }
    ["pv","pa"].forEach(function(k){
      var v=f[k], mx=f[k+"Max"], b=R.barras[k];
      var ok = v!=null && mx>0, pct = ok ? Math.max(0,Math.min(100,v/mx*100)) : 0;
      var ant=b.bar.dataset.v; b.fill.style.width=pct+"%";
      if(ok){ if(ant!=null && +ant!==v){ b.bar.classList.remove("dano","cura"); void b.bar.offsetWidth; b.bar.classList.add(v<+ant?"dano":"cura"); contar(b.txt, +ant, v, mx); } else if(ant==null) b.txt.textContent = v+" / "+mx; b.bar.dataset.v=v; }
      else { b.txt.textContent="—"; delete b.bar.dataset.v; }
      if(k==="pv"){ var fl=b.bar.classList.contains("dano")?" dano":(b.bar.classList.contains("cura")?" cura":""); b.bar.className="tmo-bar pv"+(ok && pct<=25 ? " bx" : "")+fl; }
    });
    R.ab.textContent = C.alvo===f.id ? "Aberta" : "Abrir ficha"; R.ab.disabled = C.alvo===f.id;
    R.tb.textContent = f.travada ? "Destravar" : "Travar";
    if(R.ver.dataset.aberto && C.versoes[f.id]){
      var lv=C.versoes[f.id]; R.ver.textContent="";
      if(!lv.length) R.ver.appendChild(E("div",null,"Nenhuma versão guardada ainda nesta sessão."));
      lv.forEach(function(v){
        var r=E("div"); r.appendChild(E("span",null,hora(v.ts)+" · PV "+(v.pv==null?"—":v.pv)+"/"+(v.pvMax==null?"—":v.pvMax)+(v.nome?" · "+v.nome:"")));
        var b=E("button","tmo-bt s p","Voltar a esta");
        b.onclick=function(){ if(b.dataset.c){ C.voltarVersao(f.id, v.ts); setTimeout(function(){ C.pedirVersoes(f.id); },400); b.textContent="…"; } else { b.dataset.c="1"; b.textContent="Confirmar"; b.className="tmo-bt d p"; setTimeout(function(){ b.dataset.c=""; b.textContent="Voltar a esta"; b.className="tmo-bt s p"; },4000); } };
        r.appendChild(b); R.ver.appendChild(r);
      });
    }
  }
  setInterval(function(){
    if(!aberto || aba!=="jogadores") return;
    cards.forEach(function(el){ var l=el._r.l2, ts=+l.getAttribute("data-ts")||0; var on=/^●/.test(l.textContent), tr=/travada/.test(l.textContent); l.textContent=(on?"● online":"○ offline")+" · "+ha(ts)+(tr?" · 🔒 travada":""); });
  }, 15000);

  function corpoConexao(body){
    var C=cliente, cfg=C.cfg||{}, sc=E("div","tmo-rol tmo-cx"), h="";
    if(C.erro) h+="<div class='err'>"+esc(C.erro)+"</div>";
    if(C.estado==="online" && C.papel==="mestre"){
      var ends=(host && host.enderecos) || [], rad=ends.filter(function(a){ return a.radmin; }), outros=ends.filter(function(a){ return !a.radmin; });
      h+="<div class='cx'><label>Passe aos jogadores</label>";
      if(rad.length) rad.forEach(function(a){ h+="<label>Endereço (Radmin VPN)</label><input readonly value='"+esc(a.ip+":"+host.porta)+"'>"; });
      else h+="<div class='aviso'>Não encontrei o Radmin VPN neste PC. Abra o Radmin VPN, entre na rede e reabra a mesa. Enquanto isso só quem está na mesma rede local consegue entrar.</div>";
      if(!rad.length) outros.slice(0,2).forEach(function(a){ h+="<label>Endereço ("+esc(a.nome)+")</label><input readonly value='"+esc(a.ip+":"+host.porta)+"'>"; });
      h+="<label>Código da mesa</label><input readonly value='"+esc(host ? host.codigo : cfg.codigo||"")+"'></div>";
      h+="<div class='lin'><button class='tmo-bt' id='tmo-conv'>Copiar convite</button><button class='tmo-bt s' id='tmo-teste'>Testar conexão</button><button class='tmo-bt s' id='tmo-par'>Parar a mesa</button></div><div id='tmo-res' class='res' style='display:none'></div>";
    } else if(C.estado==="online"){
      h+="<small>Sua ficha é salva na mesa do mestre a cada alteração.</small><div class='lin'><button class='tmo-bt s' id='tmo-x'>Desconectar</button></div>";
    } else {
      h+="<h5>Entrar na mesa de um mestre</h5>"+
        "<label for='tmo-url'>Endereço do mestre</label><input id='tmo-url' placeholder='ex.: 26.12.34.56:8787' value='"+esc(cfg.hospedando ? "" : (cfg.url||""))+"' spellcheck='false'>"+
        "<label for='tmo-cod'>Código da mesa</label><input id='tmo-cod' value='"+esc(cfg.hospedando ? "" : (cfg.codigo||""))+"' spellcheck='false'>"+
        "<label for='tmo-nom'>Seu nome</label><input id='tmo-nom' value='"+esc(cfg.nome||"")+"'>"+
        "<div class='lin'><button class='tmo-bt' id='tmo-c'>"+(C.estado==="conectando" ? "Reconectar" : "Entrar")+"</button><button class='tmo-bt s' id='tmo-tj'>Testar conexão</button>"+(C.estado==="conectando" ? "<button class='tmo-bt s' id='tmo-x'>Cancelar</button>" : "")+"</div><div id='tmo-res2' class='res' style='display:none'></div>";
      if(ponte()){
        h+="<h5>Sou o mestre</h5><small>O app abre a mesa neste PC. Os jogadores entram pelo seu endereço do Radmin VPN.</small>"+
          "<label for='tmo-porta'>Porta</label><input id='tmo-porta' value='"+esc(cfg.porta||8787)+"' inputmode='numeric' style='width:110px'>"+
          "<div class='lin'><button class='tmo-bt' id='tmo-h'"+(ocupado?" disabled":"")+">"+(ocupado ? "Abrindo…" : "Abrir a mesa")+"</button></div>";
      }
    }
    h+="<h5>Preferências</h5><div class='lin'><label style='margin:0;display:flex;gap:8px;align-items:center;text-transform:none;letter-spacing:0;font:13px Saira,system-ui,sans-serif;color:#eaf1f8'><input type='checkbox' id='tmo-som' style='width:auto'"+(cfg.som===false?"":" checked")+"> Som ao chegar mensagem ou rolagem</label></div>";
    sc.innerHTML=h; body.appendChild(sc);
    var q=function(s){ return sc.querySelector(s); };
    var bcv=q("#tmo-conv"), bte=q("#tmo-teste"), btj=q("#tmo-tj");
    if(bcv) bcv.onclick=function(){ copiar(textoConvite(), bcv); };
    if(bte) bte.onclick=function(){ var r=q("#tmo-res"); r.style.display="block"; testarMestre(r, bte); };
    if(btj) btj.onclick=function(){ var r=q("#tmo-res2"); r.style.display="block"; testarJogador(r, btj, (q("#tmo-url")||{}).value); };
    if(C.estado==="online" && C.papel==="mestre") blocoBackup(sc);
    var bc=q("#tmo-c"), bx=q("#tmo-x"), bh=q("#tmo-h"), bp=q("#tmo-par"), so=q("#tmo-som");
    if(so) so.onchange=function(){ C.cfg.som=so.checked; salvar(C.cfg); if(so.checked) bipe("chat"); };
    if(bc) bc.onclick=function(){
      var g=function(i){ return (q(i).value||"").trim(); };
      var novo={ url:g("#tmo-url"), codigo:g("#tmo-cod").toUpperCase(), nome:g("#tmo-nom"), senha:"", hospedando:false, auto:true };
      if(novo.url!==cfg.url || novo.codigo!==cfg.codigo) novo.token="";
      host=null; C.cfg=Object.assign({}, cfg, novo); salvar(C.cfg); C.conectar(novo);
    };
    if(bx) bx.onclick=function(){ C.desligar(); C.cfg.auto=false; salvar(C.cfg); };
    if(bh) bh.onclick=function(){ hospedar(parseInt(q("#tmo-porta").value,10) || 8787, (q("#tmo-nom")||{}).value); };
    if(bp) bp.onclick=function(){ parar(); };
  }


  // ---------- iniciativa (barra para todos, controle para o mestre) ----------
  function pintaIni(){
    var b=$("tmo-i"); if(!b) return;
    var ini=cliente.ini; b.textContent="";
    if(!ini || !ini.ativa || !ini.itens.length){ b.style.display="none"; return; }
    b.style.display="flex"; b.appendChild(E("span","rd","Rodada "+ini.rodada));
    ini.itens.forEach(function(it,i){
      var c=E("span","ch"+(i===ini.turno?" vez":"")+(it.ref && it.ref===cliente.id?" eu":""));
      c.appendChild(E("b",null,String(it.valor))); c.appendChild(document.createTextNode(it.nome)); b.appendChild(c);
    });
  }
  function novoId(){ return "n"+Math.random().toString(36).slice(2,8); }
  function corpoCombate(body){
    var C=cliente, ini=JSON.parse(JSON.stringify(C.ini)), sc=E("div","tmo-rol tmo-cb"); sc.id="tmo-cb"; body.appendChild(sc);
    var salva=function(){ C.setIni(ini); };
    sc.appendChild(E("h5",null,ini.ativa ? "Combate · rodada "+ini.rodada : "Combate parado"));
    var bar=E("div","bar");
    var bi=E("button","tmo-bt",ini.ativa ? "Encerrar" : "Iniciar combate");
    bi.onclick=function(){
      if(ini.ativa){ ini.ativa=false; if(C.cfg.travarCombate!==false) C.travar("todos",false); }
      else{ if(!ini.itens.length){ C.aviso("Adicione quem vai lutar antes de iniciar."); return; } ini.ativa=true; ini.rodada=1; ini.turno=0; ini.itens.sort(function(a,b){ return b.valor-a.valor; }); if(C.cfg.travarCombate!==false) C.travar("todos",true); }
      salva();
    };
    bar.appendChild(bi);
    if(ini.ativa){
      var bn=E("button","tmo-bt","Próximo turno ▶");
      bn.onclick=function(){ var n=ini.itens.length; if(!n) return; ini.turno=(ini.turno+1)%n; if(ini.turno===0) ini.rodada++; salva(); };
      bar.appendChild(bn);
    }
    var bo=E("button","tmo-bt s","Ordenar"); bo.onclick=function(){ var at=ini.itens[ini.turno]&&ini.itens[ini.turno].id; ini.itens.sort(function(a,b){ return b.valor-a.valor; }); var k=ini.itens.findIndex(function(i){ return i.id===at; }); ini.turno=k>=0?k:0; salva(); };
    bar.appendChild(bo); sc.appendChild(bar);
    ini.itens.forEach(function(it,i){
      var r=E("div","row"+(ini.ativa && i===ini.turno?" vez":"")); r.appendChild(E("em",null,ini.ativa && i===ini.turno ? "▶" : "·"));
      r.appendChild(E("b",null,it.nome)); r.appendChild(E("em",null,it.tipo==="jogador"?"JOGADOR":"NPC"));
      var v=E("input"); v.type="number"; v.value=it.valor; v.setAttribute("aria-label","Iniciativa de "+it.nome);
      v.onchange=function(){ it.valor=parseInt(v.value,10)||0; salva(); }; r.appendChild(v);
      var x=E("button","tmo-q","×"); x.title="Remover"; x.onclick=function(){ ini.itens.splice(i,1); if(ini.turno>=ini.itens.length) ini.turno=0; salva(); }; r.appendChild(x);
      sc.appendChild(r);
    });
    if(!ini.itens.length) sc.appendChild(E("div","tmo-sis","Ninguém na ordem ainda."));
    var add=E("div","add"), nm=E("input"), vl=E("input"), ba=E("button","tmo-bt p","Adicionar");
    nm.type="text"; nm.placeholder="Nome (inimigo, aliado…)"; vl.type="number"; vl.placeholder="Ini"; vl.style.width="64px";
    ba.onclick=function(){ if(!nm.value.trim()) return; ini.itens.push({ id:novoId(), nome:nm.value.trim().slice(0,40), valor:parseInt(vl.value,10)||0, tipo:"npc", ref:null }); salva(); };
    nm.onkeydown=function(e){ if(e.key==="Enter") ba.onclick(); };
    add.appendChild(nm); add.appendChild(vl); add.appendChild(ba); sc.appendChild(add);
    var bj=E("button","tmo-bt s p","Adicionar jogadores"); bj.style.marginTop="10px";
    bj.onclick=function(){
      C.fichas.forEach(function(f){ if(!ini.itens.some(function(i){ return i.ref===f.id; })) ini.itens.push({ id:"p"+f.id, nome:f.personagem||f.nome, valor:0, tipo:"jogador", ref:f.id }); });
      salva();
    };
    sc.appendChild(bj);
    var lb=E("label"), ck=E("input"); ck.type="checkbox"; ck.checked=C.cfg.travarCombate!==false;
    ck.onchange=function(){ C.cfg.travarCombate=ck.checked; salvar(C.cfg); };
    lb.appendChild(ck); lb.appendChild(document.createTextNode("Travar as fichas dos jogadores durante o combate")); sc.appendChild(lb);
    sc.appendChild(E("div","tmo-sis","Jogadores definem a própria iniciativa com /ini 14 no chat."));
  }

  // ---------- mostrar aos jogadores ----------
  function comprime(arq, cb){
    var fr=new FileReader();
    fr.onload=function(){
      var im=new Image();
      im.onload=function(){
        var k=Math.min(1, 1600/Math.max(im.width, im.height)), cv=document.createElement("canvas");
        cv.width=Math.max(1,Math.round(im.width*k)); cv.height=Math.max(1,Math.round(im.height*k));
        var cx=cv.getContext("2d"); cx.fillStyle="#fff"; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(im,0,0,cv.width,cv.height);
        cb(cv.toDataURL("image/jpeg",0.85));
      };
      im.onerror=function(){ cb(null); }; im.src=fr.result;
    };
    fr.onerror=function(){ cb(null); }; fr.readAsDataURL(arq);
  }
  function corpoMostrar(body){
    var C=cliente, sc=E("div","tmo-rol tmo-mo"); sc.id="tmo-mo"; body.appendChild(sc);
    sc.appendChild(E("h5",null,"Mesa tática compartilhada"));
    var lbT=E("label","tmo-ck"), ckT=E("input"); ckT.type="checkbox"; ckT.checked=!!C.tatica.on;
    ckT.onchange=function(){ C.ligarTatica(ckT.checked); };
    lbT.appendChild(ckT); lbT.appendChild(document.createTextNode(" Todos veem a minha mesa tática")); sc.appendChild(lbT);
    sc.appendChild(E("p",null,"Ligado: o mapa tático (imagem, grade e tokens) fica igual para todos e acompanha o que você mexer, mesmo enquanto edita a ficha de alguém. Os jogadores só acompanham. Desligado: cada ficha usa o seu."));
    sc.appendChild(E("h5",null,"Mostrar aos jogadores"));
    sc.appendChild(E("p",null,"Abre uma imagem (mapa, retrato de NPC, pista) e/ou um texto na tela de todos os jogadores. Eles fecham com um clique."));
    var ti=E("input"); ti.type="text"; ti.maxLength=80; ti.placeholder="Título (opcional)"; sc.appendChild(ti);
    var tx=E("textarea"); tx.maxLength=2000; tx.placeholder="Texto para ler (opcional)"; sc.appendChild(tx);
    var img=null, pv=E("img","pv"); pv.style.display="none";
    var lbl=E("label","tmo-bt s","Escolher imagem…"); lbl.style.display="inline-block";
    var fi=E("input"); fi.type="file"; fi.accept="image/*"; fi.style.display="none"; lbl.appendChild(fi); sc.appendChild(lbl); sc.appendChild(pv);
    fi.onchange=function(){ if(!fi.files[0]) return; comprime(fi.files[0], function(u){ img=u; if(u){ pv.src=u; pv.style.display="block"; } else C.aviso("Não consegui ler essa imagem."); }); };
    var st=E("div","tmo-sis"); var bt=E("button","tmo-bt","Mostrar a todos"); bt.style.display="block"; bt.style.marginTop="12px";
    bt.onclick=function(){
      if(!img && !tx.value.trim()){ st.textContent="Escolha uma imagem ou escreva um texto."; return; }
      if(img){ if(!C.mostrarImagem(img, ti.value, tx.value)){ st.textContent="Não deu para enviar a imagem."; return; } }
      else C.mostrarTexto(ti.value, tx.value);
      st.textContent="Enviado."; tx.value=""; ti.value=""; img=null; pv.style.display="none"; fi.value="";
    };
    sc.appendChild(bt); sc.appendChild(st);
  }
  var mostrando=null;
  function aoMostrar(m){
    var o=$("tmo-o"); if(!o) return; mostrando=m; desenhaMostrar(); o.style.display="flex"; bipe("rolagem");
  }
  function desenhaMostrar(){
    var o=$("tmo-o"), m=mostrando; if(!o || !m) return;
    o.textContent=""; var cx=E("div","cx"); cx.onclick=function(e){ e.stopPropagation(); };
    if(m.titulo) cx.appendChild(E("h3",null,m.titulo));
    if(m.hash){ var u=cliente.imagem(m.hash); if(u){ var im=E("img"); im.src=u; im.alt=m.titulo||"Imagem do mestre"; cx.appendChild(im); } else cx.appendChild(E("p",null,"Carregando imagem…")); }
    if(m.texto) cx.appendChild(E("p",null,m.texto));
    cx.appendChild(E("small",null,"Clique fora ou pressione Esc para fechar"));
    o.appendChild(cx);
  }
  function fechaMostrar(){ mostrando=null; var o=$("tmo-o"); if(o){ o.style.display="none"; o.textContent=""; } }

  // ---------- ficha travada ----------
  function aoTrava(v){
    document.body.classList.toggle("tm-travada", !!v);
    var l=$("tmo-l"); if(l){ l.style.display=v?"block":"none"; }
  }

  // ---------- convite e teste de conexão ----------
  function copiar(texto, botao){
    var ok=function(){ if(botao){ var t=botao.textContent; botao.textContent="Copiado!"; setTimeout(function(){ botao.textContent=t; },1500); } };
    var velho=function(){ var ta=document.createElement("textarea"); ta.value=texto; ta.style.cssText="position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); try{ document.execCommand("copy"); ok(); }catch(e){} ta.remove(); };
    try{ navigator.clipboard.writeText(texto).then(ok, velho); }catch(e){ velho(); }
  }
  function textoConvite(){
    var ends=(host && host.enderecos)||[], a=ends.filter(function(x){ return x.radmin; })[0] || ends[0];
    var ip = a ? a.ip+":"+host.porta : "(endereço do mestre)";
    return "Mesa de Fabulas: Terra-Mar\n1) Abra o Radmin VPN e entre na rede do grupo.\n2) No app: botão Online > Conexão > Entrar.\nEndereço: "+ip+"\nCódigo: "+(host ? host.codigo : (cliente.cfg.codigo||""))+"\n";
  }
  function linhaRes(ok, txt){ return "<div><span class='"+(ok?"ok":"no")+"'>"+(ok?"✔":"✖")+"</span> "+txt+"</div>"; }
  function regraFirewall(porta){ return 'netsh advfirewall firewall add rule name="Fabulas Terra-Mar" dir=in action=allow protocol=TCP localport='+porta+' profile=any'; }
  async function testarMestre(box, btn){
    var d=ponte(), porta=host ? host.porta : (cliente.cfg.porta||8787), h="";
    box.innerHTML="Testando…"; btn.disabled=true;
    try{
      var r = d && d.testarPorta ? await d.testarPorta(porta) : [];
      var rad=r.filter(function(x){ return x.radmin; });
      h+=linhaRes(rad.length>0, rad.length ? "Radmin VPN detectado neste PC ("+esc(rad[0].ip)+")" : "Radmin VPN <b>não</b> encontrado neste PC. Abra o Radmin VPN e entre na rede.");
      r.forEach(function(x){ h+=linhaRes(x.ok, "Porta "+porta+" "+(x.ok?"responde":"não responde")+" em "+esc(x.ip)+(x.radmin?" (Radmin)":"")+(x.ok?" · "+x.ms+" ms":"")); });
      h+=linhaRes(cliente.estado==="online", cliente.estado==="online" ? "Você está conectado à própria mesa"+(cliente.latencia!=null ? " · "+cliente.latencia+" ms" : "") : "Mesa sem conexão");
      h+="<div style='margin-top:6px;color:#c9d6e4'>Este teste roda no seu PC e <b>não enxerga o firewall do Windows</b>. Se um jogador não conseguir entrar mesmo com tudo ✔, libere a porta: abra o Prompt de Comando <b>como administrador</b> e rode:<code>"+esc(regraFirewall(porta))+"</code></div>";
    }catch(e){ h="Não foi possível testar: "+esc(e.message||e); }
    box.innerHTML=h; btn.disabled=false;
  }
  function sondar(url, ms){
    return new Promise(function(res){
      var t0=Date.now(), w, fim=false;
      var acaba=function(ok){ if(fim) return; fim=true; try{ w.close(); }catch(e){} res({ ok:ok, ms:Date.now()-t0 }); };
      try{ w=new root.WebSocket(url); }catch(e){ return res({ ok:false, ms:0, invalido:true }); }
      w.onopen=function(){ acaba(true); }; w.onerror=function(){ acaba(false); }; w.onclose=function(){ acaba(false); };
      setTimeout(function(){ acaba(false); }, ms||5000);
    });
  }
  async function testarJogador(box, btn, url){
    var h="", d=ponte();
    box.innerHTML="Testando…"; btn.disabled=true;
    var u=cliente._t.normalizaUrl(url);
    if(!u){ box.innerHTML="<div class='no'>Digite o endereço do mestre (ex.: 26.12.34.56:8787).</div>"; btn.disabled=false; return; }
    try{
      var rede = d && d.redeLocal ? await d.redeLocal() : null;
      if(rede){ var rad=rede.enderecos.filter(function(x){ return x.radmin; }); h+=linhaRes(rad.length>0, rad.length ? "Radmin VPN detectado neste PC ("+esc(rad[0].ip)+")" : "Radmin VPN <b>não</b> encontrado neste PC. Abra o Radmin VPN e entre na rede do grupo."); }
      var r=await sondar(u, 5000);
      if(r.invalido) h+=linhaRes(false,"Endereço inválido.");
      else if(r.ok) h+=linhaRes(true,"Mesa encontrada em "+esc(url)+" · "+r.ms+" ms. É só entrar com o código.");
      else h+=linhaRes(false,"Não consegui falar com "+esc(url)+".")+"<div style='color:#c9d6e4;margin-top:4px'>Confira: (1) o mestre abriu a mesa; (2) vocês dois estão na mesma rede do Radmin VPN; (3) o endereço e a porta estão certos; (4) o mestre liberou o firewall do Windows (ele tem o botão Testar conexão com o comando).</div>";
    }catch(e){ h="Erro no teste."; }
    box.innerHTML=h; btn.disabled=false;
  }
  function blocoBackup(sc){
    var C=cliente, sec=E("div","cx"); sc.appendChild(sec);
    sec.appendChild(E("label",null,"Segurança da mesa"));
    sec.appendChild(E("small",null,"O app guarda uma cópia por dia (últimos 7 dias) e uma extra antes de cada restauração."));
    var lin=E("div","lin");
    var bf=E("button","tmo-bt s p","Abrir pasta da mesa"); bf.onclick=async function(){ var d=ponte(); if(d&&d.abrirPastaMesa){ var r=await d.abrirPastaMesa(); if(r && !r.ok) C.aviso("Não consegui abrir a pasta: "+r.erro); } else C.aviso("Pasta: "+((C.backups&&C.backups.pasta)||"Fichas/mesa")); };
    var bb=E("button","tmo-bt s p","Fazer backup agora"); bb.onclick=function(){ C.backupAgora(); };
    lin.appendChild(bf); lin.appendChild(bb); sec.appendChild(lin);
    var lista=E("div"); sec.appendChild(lista);
    if(!C.backups){ C.pedirBackups(); lista.appendChild(E("small",null,"Carregando cópias…")); return; }
    if(!C.backups.lista.length) lista.appendChild(E("small",null,"Nenhuma cópia ainda."));
    C.backups.lista.forEach(function(n){
      var r=E("div","bk"); r.appendChild(E("span",null,n.replace(/^antes-/,"antes de restaurar · ")));
      var b=E("button","tmo-bt s p","Restaurar");
      b.onclick=function(){ if(b.dataset.c){ C.restaurar(n); b.textContent="…"; } else { b.dataset.c="1"; b.textContent="Confirmar"; b.className="tmo-bt d p"; setTimeout(function(){ b.dataset.c=""; b.textContent="Restaurar"; b.className="tmo-bt s p"; },4000); } };
      r.appendChild(b); lista.appendChild(r);
    });
  }

  // ---------- montagem ----------
  function pintar(forca){
    if(!cliente || !$("tmo-b")) return;
    var C=cliente;
    pintaDock(); pintaIni();
    if(!aberto){ $("tmo-p").className=""; return; }
    $("tmo-p").className="on"; pintaCab();
    if(C.papel!=="mestre" && (aba==="jogadores"||aba==="combate"||aba==="mostrar")) aba="chat";
    if(C.estado!=="online" && !C.papel && aba!=="conexao"){ aba="conexao"; forca=true; }
    var body=$("tmo-body");
    if(aba==="jogadores"){ if(forca || !$("tmo-lista")){ body.textContent=""; corpoJogadores(body); pintaAbas(); } else atualizaJog(); return; }
    if(aba==="combate"){
      var sg=JSON.stringify(C.ini)+"|"+C.fichas.length, at=document.activeElement;
      if(forca || !$("tmo-cb")){ body.textContent=""; corpoCombate(body); sigCb=sg; pintaAbas(); }
      else if(sg!==sigCb && !(at && body.contains(at) && at.tagName==="INPUT" && at.type!=="checkbox")){ var top=$("tmo-cb").scrollTop; body.textContent=""; corpoCombate(body); sigCb=sg; $("tmo-cb").scrollTop=top; }
      return;
    }
    if(aba==="mostrar"){ if(forca || !$("tmo-mo")){ body.textContent=""; corpoMostrar(body); pintaAbas(); } return; }
    if(aba==="chat"){ if(forca || !feedEl || !feedEl.isConnected){ body.textContent=""; corpoChat(body); pintaAbas(); } return; }
    // conexão: só reconstrói quando algo relevante mudou e a pessoa não está digitando
    var sig=[C.estado,C.erro,C.papel,!!host,ocupado,C.cfg.som,C.cfg.url,C.fichas.length].join("|");
    var ativo=document.activeElement;
    if(!forca && sig===sigConexao) return;
    if(!forca && ativo && body.contains(ativo) && ativo.tagName==="INPUT" && ativo.type!=="checkbox") return;
    sigConexao=sig; feedEl=null; inputEl=null; body.textContent=""; corpoConexao(body); pintaAbas();
  }
  function alternar(){
    aberto=!aberto;
    if(aberto){ if(cliente.estado!=="online") aba="conexao"; else if(aba==="conexao" && !sigConexao) aba="chat"; if(aba==="chat") naoLidas=0; }
    pintar(true);
  }
  function montar(){
    var b=E("button"); b.id="tmo-b"; b.setAttribute("aria-label","Abrir a mesa online"); document.body.appendChild(b);
    var p=E("div"); p.id="tmo-p"; p.setAttribute("role","dialog"); p.setAttribute("aria-label","Mesa online");
    var hd=E("div","tmo-hd"), ti=E("div","tmo-ti"); ti.appendChild(E("b",null,"Fabulas · Mesa")); var st=E("span"); st.id="tmo-st"; ti.appendChild(st); hd.appendChild(ti);
    var fx=E("button","tmo-fx","×"); fx.title="Fechar"; fx.onclick=alternar; hd.appendChild(fx); p.appendChild(hd);
    var tabs=E("div","tmo-tabs"); tabs.id="tmo-tabs"; p.appendChild(tabs);
    var body=E("div","tmo-body"); body.id="tmo-body"; p.appendChild(body);
    document.body.appendChild(p);
    var n=E("div"); n.id="tmo-n"; document.body.appendChild(n);
    var t=E("div"); t.id="tmo-t"; document.body.appendChild(t);
    var ib=E("div"); ib.id="tmo-i"; document.body.appendChild(ib);
    var lk=E("div"); lk.id="tmo-l"; lk.textContent="🔒 Ficha travada pelo mestre"; document.body.appendChild(lk);
    var ov=E("div"); ov.id="tmo-o"; ov.onclick=fechaMostrar; document.body.appendChild(ov);
    document.addEventListener("keydown", function(e){ if(e.key==="Escape" && mostrando) fechaMostrar(); });
    b.onclick=alternar;
    // atalhos da ficha não podem disparar enquanto se digita no painel
    ["keydown","keyup","keypress"].forEach(function(ev){ p.addEventListener(ev,function(e){ e.stopPropagation(); }); });
  }

  // ---- hospedagem: o servidor da mesa roda dentro do app (processo principal do Electron) ----
  async function hospedar(porta, nome){
    var d = ponte(); if(!d) return;
    ocupado = true; cliente.erro=""; pintar(true);
    var r; try{ r = await d.iniciarMesa(porta); }catch(e){ r = { ok:false, erro:String(e&&e.message||e) }; }
    ocupado = false;
    if(!r || !r.ok){ cliente.erro = (r && r.erro) || "Não foi possível abrir a mesa."; pintar(true); return; }
    host = r;
    var cfg = Object.assign({}, cliente.cfg, { hospedando:true, porta:r.porta, url:"127.0.0.1:"+r.porta, codigo:r.codigo, senha:r.senha, nome:(nome||"").trim() || cliente.cfg.nome || "Mestre", token:"", auto:true });
    cliente.cfg = cfg; salvar(cfg); cliente.conectar(cfg);
  }
  async function parar(){
    var d = ponte();
    cliente.desligar();
    if(d){ try{ await d.pararMesa(); }catch(e){} }
    host = null;
    cliente.cfg = Object.assign({}, cliente.cfg, { hospedando:false, auto:false, senha:"" }); salvar(cliente.cfg);
    pintar(true);
  }
  function salvar(cfg){
    var d = root.terramarDesktop;
    if(d && d.gravarOnline){ try{ d.gravarOnline(JSON.stringify(cfg)); }catch(e){} }
  }
  async function carregar(){
    var d = root.terramarDesktop;
    if(d && d.lerOnline){ try{ var t = await d.lerOnline(); if(t) return JSON.parse(t); }catch(e){} }
    return {};
  }
  function faltaAssets(fa){
    var d=E("div"); d.id="tmo-a"; document.body.appendChild(d);
    d.style.cssText="position:fixed;top:0;left:0;right:0;z-index:99999;background:#7a1f2b;color:#fff;font:600 13px system-ui;padding:10px 16px;text-align:center;box-shadow:0 4px 18px #000a";
    d.innerHTML="Faltam "+fa.length+" arquivo(s) de imagem/música neste app (ex.: "+esc(fa[0])+"). Copie a pasta <b>assets</b> completa ao lado do ficha.html e gere o executável de novo. <button style='margin-left:10px;border:0;border-radius:6px;padding:4px 10px;cursor:pointer;font:600 12px system-ui'>Fechar</button>";
    d.querySelector("button").onclick=function(){ d.remove(); };
  }

  async function iniciar(){
    try{ if(!document.documentElement.lang) document.documentElement.lang="pt-BR"; }catch(e){}
    var n=0; while(!root.__terramarInst && n<120){ await new Promise(function(r){ setTimeout(r,250); }); n++; }
    if(!root.__terramarInst) return;
    css();
    cliente = criar({ inst:function(){ return root.__terramarInst; }, WS:root.WebSocket, salvarCfg:salvar, aoMudar:function(){ pintar(); }, codec:root.__terramarOnline.codec,
      aoMsg:aoMsg, aoDig:aoDig, aoImagem:function(){ atualizaJog(); if(mostrando) desenhaMostrar(); try{ root.__terramarMapa && root.__terramarMapa.aoImagem(); }catch(e){} }, foto:foto, brilho:brilho,
      aoTrava:aoTrava, aoIni:function(){ pintaIni(); }, aoMostrar:aoMostrar,
      aoFeito:function(m){ var t = m.op==="restaurar" ? (m.ok ? "Backup restaurado." : "Não foi possível restaurar o backup.") : (m.ok ? "Versão restaurada." : "Não foi possível voltar a versão."); if(root.__terramarAviso) root.__terramarAviso(t); else cliente.aviso(t); } });
    root.__terramarCliente = cliente;
    var marca = function(){ cliente.digitou = Date.now(); };
    document.addEventListener("keydown", marca, true); document.addEventListener("input", marca, true);
    var cfg = await carregar(); cliente.cfg = cfg || {};
    montar(); pintar(true);
    try{ var fa = ponte() && ponte().assetsFaltando ? await ponte().assetsFaltando() : []; if(fa && fa.length) faltaAssets(fa); }catch(e){}
    if(cfg.hospedando && ponte() && cfg.auto!==false){ hospedar(cfg.porta||8787, cfg.nome); }
    else if(cfg.url && cfg.codigo && cfg.auto!==false && !cfg.hospedando) cliente.conectar({});
  }
  iniciar().catch(function(){});
})(typeof window!=="undefined" ? window : globalThis);
/* Mapa de Terra-Mar · aba de mapa da ficha (zoom, pins, trilhas, régua em km, tempo de viagem, tempo real).
 * Camada compartilhada: servidor da mesa (mesa.js, mensagens t:"mapa"). Camada privada: campo mapaPriv da ficha (não sincroniza). */
;(function(root){
  "use strict";
  if(typeof document==="undefined") return;

  var CATS = {
    cidade:{n:"Cidade",c:"#d8b46a",g:"M0-11L9 0 0 11-9 0z"},
    perigo:{n:"Perigo",c:"#e0566e",g:"M0-11L11 9H-11z"},
    missao:{n:"Missão",c:"#4fb4e8",g:"M0-11l3 7.5 8 .6-6.2 5 2 7.9L0 5.4l-6.8 4.6 2-7.9L-11-2.9l8-.6z"},
    tesouro:{n:"Tesouro",c:"#f2d06b",g:"M-9-6h18v12h-18zM-9-1h18"},
    grupo:{n:"Ponto do grupo",c:"#6fd6a0",g:"M0-9a9 9 0 100 18 9 9 0 000-18z"},
    nota:{n:"Anotação",c:"#b9a7ff",g:"M-8-9h16v14h-9l-4 4v-4h-3z"},
    vila:{n:"Vila",c:"#e8c9a0",g:"M-9 4V-3L0-10 9-3V4z"},
    porto:{n:"Porto",c:"#7fd0e8",g:"M0-10v16M-7 0a7 7 0 0014 0M-5-4h10"},
    templo:{n:"Templo",c:"#c9b6ff",g:"M-10 5h20M-8 5V-3M-3 5V-3M3 5V-3M8 5V-3M-10-3L0-10 10-3z"}
  };
  var BASE = { id:"terra-mar", nome:"Terra-Mar", base:true, src:"assets/mapa-terra-mar.webp", kmLargura:7680 };
  // lugares impressos no mapa padrão (posição em pixels da imagem original 7680x4000, detectados nos círculos impressos; escala do mapa: 800 km = 800 px de 7680)
  var LUGARES = (function(){ var L=[
    ["Templo de Saszandar","templo",2520,764],["Fenda Desconhecida (norte)","perigo",1926,904],["Vila Cruz","vila",2978,1072],["Vila Lorian","vila",3530,1006],
    ["Cidade Aranmor","cidade",2220,1510],["Castelo de Mandor","cidade",3500,1612],["Academia de Carian","cidade",3086,1792],["Fonte do Desejo","nota",2972,2142],
    ["Cidade de Mal'Mortius","cidade",1194,3048],["Templo da Morte","templo",2420,3054],["Vila dos Carniçais","vila",3156,3216],["Fenda Desconhecida (sul)","perigo",1380,3476],
    ["Porto Shurei","porto",5080,712],["Porto Grey","porto",6634,1082],["Vila Bondor","vila",6422,1456],["Vila Nambar","vila",4626,1686],
    ["Termas Xhantir","nota",5028,1634],["Cidade de Pratania","cidade",6234,1836],["Taverna do Grutu","nota",6996,2025],["Templo de Astérios","templo",6300,2272],
    ["Cidade Fenda","cidade",6816,2372],["Templo de Amantes","templo",5404,2406],["Torre de Yarnan","nota",5002,2496],["Garras de Yorna","perigo",4502,2798],
    ["Cidade Shirou","cidade",5328,2798],["Mina Burguen","nota",5798,2620],["Vila Sormam","vila",6342,2718],["Vila Krinley","vila",6948,2762],
    ["Porto Bruto","porto",7386,2710],["Templo Dracônico","templo",5942,2992],["Cidade Kroil'gar","cidade",6054,3522],["Vila Seith's","vila",5526,3564]];
    return L.map(function(l,i){ return {id:"lg"+i,mapa:"terra-mar",tipo:"pin",cat:l[1],nome:l[0],nota:"",cor:CATS[l[1]].c,vis:"base",x:l[2]/7680,y:l[3]/4000,de:{id:"mapa",nome:"Mapa"}}; }); })();
  var CORES = ["#d8b46a","#e0566e","#4fb4e8","#6fd6a0","#b9a7ff","#f29b4b","#f6e6bd","#8aa0b8"];
  var PALETA = ["#4fb4e8","#e0566e","#6fd6a0","#b9a7ff","#f29b4b","#f2d06b","#ff8fd0","#7be0e0"];
  var MODOS = { pe:{n:"A pé",k:"fPe",d:3}, carroca:{n:"Carroça",k:"fCarroca",d:2}, voo:{n:"Voando",k:"fVoo",d:1} };
  var PADRAO = { kmLargura:7680, kmSeta:100, hDia:8, fPe:3, fCarroca:2, fVoo:1 };
  var FERR = [["mover","Mover e selecionar","M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"],
              ["pin","Pin","M12 21s-6-6.2-6-11a6 6 0 1112 0c0 4.8-6 11-6 11zM12 7.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z"],
              ["trilha","Trilha (clique nos pontos, duplo clique termina)","M3 19c4 0 3-7 8-7s3-7 10-7"],
              ["livre","Traço livre","M4 17c3-9 5 4 8-5s5 3 8-4"],
              ["area","Área (clique nos pontos, duplo clique fecha)","M5 6l10-2 5 8-4 8-11-2z"],
              ["texto","Texto","M5 6h14M12 6v13M9 19h6"],
              ["regua","Régua (km e tempo de viagem)","M3 15L15 3l6 6L9 21zM8 10l2 2M11 7l2 2M5 13l2 2"],
              ["quero","Quero ir aqui","M7 21V4M7 5h11l-2.5 3.5L18 12H7"],
              ["grupo","O grupo está aqui (mestre)","M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"],
              ["sel","Selecionar vários: arraste um retângulo (S)","M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M9 9h6v6H9z"]];

  var M = { aberto:false, ferr:"mover", k:1, vx:0, vy:0, W:2000, H:1250, src:null, fonte:"", temImg:false,
    comp:{ itens:{}, mapas:{}, grupos:{}, diarios:{}, cfg:{} }, quero:{}, cur:{}, pings:[], sel:null, sinc:false,
    cat:"cidade", cor:CORES[0], vis:"grupo", modo:"pe", registrar:true, filtro:{}, busca:"", aba:"ir",
    rasc:null, regua:null, mouse:null, multi:{}, caixa:null, espaco:false, cfgLocal:null, mapaId:"terra-mar", loc:{mapas:{},grupos:{},diarios:{}} };
  var el={}, qDraw=0, imgEl=null, ultCur=0;

  function Q(id){ return document.getElementById(id); }
  function E(t,c,x){ var e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }
  function esc(t){ return String(t==null?"":t).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
  function cli(){ return root.__terramarCliente || null; }
  function online(){ var c=cli(); return !!c && c.estado==="online"; }
  function papel(){ var c=cli(); return c && c.estado==="online" ? c.papel : null; }
  function souMestre(){ return papel()==="mestre"; }
  function meuId(){ var c=cli(); return !c||c.estado!=="online" ? "eu" : (c.papel==="mestre" ? "mestre" : c.id); }
  function inst(){ return root.__terramarInst; }
  function novoId(){ var s="", a="abcdefghijklmnopqrstuvwxyz0123456789"; for(var i=0;i<10;i++) s+=a[Math.floor(Math.random()*a.length)]; return s; }
  function corDe(id){ if(id==="mestre") return "#f6e6bd"; if(id==="eu") return PALETA[0]; var h=0; for(var i=0;i<id.length;i++) h=(h*31+id.charCodeAt(i))>>>0; return PALETA[h%PALETA.length]; }
  function nomeDe(id,fb){
    if(id==="mestre") return "Mestre"; if(id==="eu") return "Você"; var c=cli(), p=c&&c.pessoas&&c.pessoas.filter(function(x){return x.id===id;})[0];
    return p ? p.nome : (fb||"Jogador");
  }
  function S(){ return online()?M.comp:M.loc; }
  function mapasLista(){
    var s=S(), l=[Object.assign({},BASE,s.mapas["terra-mar"]&&s.mapas["terra-mar"].kmLargura?{kmLargura:s.mapas["terra-mar"].kmLargura}:{})];
    Object.keys(s.mapas).forEach(function(k){ if(k!=="terra-mar") l.push(s.mapas[k]); });
    return l;
  }
  function defMapa(id){ var l=mapasLista(); return l.filter(function(m){return m.id===(id||M.mapaId);})[0]||l[0]; }
  function grupo(){ return S().grupos[M.mapaId]||null; }
  function diario(){ return S().diarios[M.mapaId]||[]; }
  function queros(){ var o={}; for(var k in M.quero) if((M.quero[k].mapa||"terra-mar")===M.mapaId) o[k]=M.quero[k]; return o; }
  function salvaLoc(){ try{ localStorage.setItem("tmm:loc",JSON.stringify(M.loc)); }catch(e){} }
  function cfg(){ var o=Object.assign({},PADRAO), s=online()?M.comp.cfg:M.cfgLocal; if(s) for(var k in s) if(s[k]>0) o[k]=s[k]; o.kmLargura=defMapa().kmLargura||1000; return o; }
  function priv(){ var i=inst(), l=i&&i.state&&i.state.mapaPriv; return Array.isArray(l)?l:[]; }
  function setPriv(l){ var i=inst(); if(i) i.setState({mapaPriv:l}); }
  function noMapa(i){ return (i.mapa||"terra-mar")===M.mapaId; }
  function todos(){ var a=[]; for(var k in M.comp.itens) if(noMapa(M.comp.itens[k])) a.push(M.comp.itens[k]); if(M.mapaId==="terra-mar") a=a.concat(LUGARES); return a.concat(priv().filter(noMapa)); }
  function achar(id){ return M.comp.itens[id] || priv().filter(function(x){return x.id===id;})[0] || LUGARES.filter(function(x){return x.id===id;})[0] || null; }
  function podeEditar(it){ return !!it && it.vis!=="base" && (it.vis==="priv" || souMestre() || !online() || (it.de && it.de.id===meuId())); }
  function dist(a,b){ var dx=(a[0]-b[0])*M.W, dy=(a[1]-b[1])*M.H; return Math.sqrt(dx*dx+dy*dy); }
  function kmDePx(px){ return px/M.W*cfg().kmLargura; }
  function horasDe(km,modo){ var c=cfg(); return km/c.kmSeta*c[MODOS[modo].k]; }
  function fmtH(h){
    if(h<1) return Math.max(1,Math.round(h*60))+" min";
    var d=Math.floor(h/cfg().hDia), r=Math.round(h-d*cfg().hDia);
    return (d? d+" d ":"")+(r||!d? r+" h":"");
  }
  function fmtKm(km){ return km<10 ? km.toFixed(1).replace(".",",")+" km" : Math.round(km).toLocaleString("pt-BR")+" km"; }
  function rot(i){ return i.nome||({pin:"Pin sem nome",trilha:"Trilha",livre:"Traço livre",area:"Área",texto:"Texto"})[i.tipo]||"Item"; }
  function pontoDe(it){ return it.pts ? it.pts[Math.floor(it.pts.length/2)] : [it.x,it.y]; }

  // ---------- persistência local da imagem (IndexedDB) ----------
  function idb(fn){
    return new Promise(function(res){
      try{
        var r=indexedDB.open("terramar-mapa",1);
        r.onupgradeneeded=function(){ r.result.createObjectStore("k"); };
        r.onerror=function(){ res(null); };
        r.onsuccess=function(){ try{ fn(r.result.transaction("k","readwrite").objectStore("k"),res); }catch(e){ res(null); } };
      }catch(e){ res(null); }
    });
  }
  function idbLer(id){ return idb(function(st,res){ var q=st.get("img:"+id); q.onsuccess=function(){ res(q.result||null); }; q.onerror=function(){ res(null); }; }); }
  function idbGravar(id,v){ return idb(function(st,res){ var q=v?st.put(v,"img:"+id):st.delete("img:"+id); q.onsuccess=function(){ res(true); }; q.onerror=function(){ res(null); }; }); }

  // ---------- imagem do mapa ----------
  function usarImagem(src,fonte){
    if(!src){ M.src=null; M.temImg=false; M.fonte=fonte||""; if(imgEl) imgEl.removeAttribute("src"); ajustar(); draw(); painel(); return; }
    var im=new Image();
    im.onload=function(){
      if(src!==M.pendente) return;
      M.src=src; M.fonte=fonte; M.temImg=true; M.W=im.naturalWidth||2000; M.H=im.naturalHeight||1250;
      if(imgEl){ imgEl.src=src; imgEl.width=M.W; imgEl.height=M.H; }
      ajustar(); draw(); painel();
    };
    im.onerror=function(){ if(src===M.pendente){ M.fonte="sem:"+(M.mapaId); usarImagem(null,"sem:"+M.mapaId); } };
    M.pendente=src; im.src=src;
  }
  function resolverImagem(){
    if(!el.svg) return;
    var d=defMapa(), chave="m:"+d.id+":"+(d.img||d.src||"loc");
    if(M.fonte===chave) return;
    if(d.base){ M.fonte=chave; usarImagem(d.src,chave); return; }
    if(online() && d.img){
      var u=cli().imagem(d.img);
      if(u){ M.fonte=chave; usarImagem(u,chave); }
      return;   // se ainda não chegou, aoImagem repete
    }
    M.fonte=chave;
    idbLer(d.id).then(function(v){ if(M.fonte===chave) usarImagem(v||null,chave); });
  }
  function lerArquivo(f,cb){
    if(!f||!/^image\//.test(f.type)) return;
    var fr=new FileReader();
    fr.onload=function(){
      var url=fr.result, im=new Image();
      im.onload=function(){
        var max=6000, big=Math.max(im.naturalWidth,im.naturalHeight);
        if(f.size>9e6 || big>max){
          var s=Math.min(1,max/big), cv=document.createElement("canvas"); cv.width=Math.round(im.naturalWidth*s); cv.height=Math.round(im.naturalHeight*s);
          cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height); url=cv.toDataURL("image/jpeg",.88);
        }
        cb(url);
      };
      im.src=url;
    };
    fr.readAsDataURL(f);
  }
  // novo mapa (mestre online: compartilhado com a mesa; offline: só neste aparelho)
  function novoMapa(url,nome,km){
    var id="m"+novoId().slice(0,8);
    if(online()){
      var h=cli().subirImagem(url); if(!h){ aviso("Não foi possível enviar a imagem."); return; }
      M.comp.mapas[id]={id:id,nome:nome,img:h,kmLargura:km,km0:km}; cli().mapa({k:"op",op:{a:"mapaAdd",id:id,nome:nome,hash:h,kmLargura:km}});
      aviso("Mapa \""+nome+"\" enviado para a mesa.");
    } else {
      idbGravar(id,url); M.loc.mapas[id]={id:id,nome:nome,img:null,kmLargura:km,km0:km}; salvaLoc(); aviso("Mapa \""+nome+"\" salvo neste aparelho.");
    }
    trocarMapa(id);
  }
  function trocarMapa(id,quieto){
    if(!defMapa(id)||defMapa(id).id!==id) id="terra-mar";
    M.mapaId=id; M.sel=null; M.rasc=null; M.regua=null; M.fonte="";
    try{ localStorage.setItem("tmm:ativo",id); }catch(e){}
    if(el.raiz){ resolverImagem(); seletor(); painel(); cartao(); draw(); }
  }

  // ---------- operações sobre itens ----------
  function criarItem(it){
    it.id=novoId(); it.mapa=M.mapaId; it.de={id:meuId(),nome:nomeDe(meuId())}; it.ts=Date.now();
    if(it.vis==="priv" || !online()){ it.vis="priv"; setPriv(priv().concat([it])); }
    else { if(!souMestre()) it.vis="grupo"; M.comp.itens[it.id]=it; cli().mapa({k:"op",op:{a:"add",id:it.id,item:it}}); }
    M.sel=it.id; draw(); painel(); cartao(it.tipo==="pin"||it.tipo==="texto");
    return it;
  }
  function editarItem(id,campos){
    var it=achar(id); if(!it||!podeEditar(it)) return;
    if(campos.vis && campos.vis!==it.vis && (campos.vis==="priv"||it.vis==="priv")){   // muda de camada: privado <-> compartilhado
      var n=Object.assign({},it,campos); apagarItem(id,true);
      n.id=novoId(); if(campos.vis==="priv"||!online()){ n.vis="priv"; setPriv(priv().concat([n])); }
      else { M.comp.itens[n.id]=n; cli().mapa({k:"op",op:{a:"add",id:n.id,item:n}}); }
      M.sel=n.id; draw(); painel(); cartao(); return;
    }
    if(it.vis==="priv"){ setPriv(priv().map(function(x){ return x.id===id?Object.assign({},x,campos):x; })); }
    else { Object.assign(it,campos); cli().mapa({k:"op",op:{a:"mod",id:id,campos:campos}}); }
    draw(); painel();
  }
  function apagarItem(id,quieto){
    var it=achar(id); if(!it||!podeEditar(it)) return;
    if(it.vis==="priv") setPriv(priv().filter(function(x){return x.id!==id;}));
    else { delete M.comp.itens[id]; cli().mapa({k:"op",op:{a:"del",id:id}}); }
    if(M.sel===id) M.sel=null;
    if(!quieto){ draw(); painel(); cartao(); }
  }

  // ---------- mensagens da mesa ----------
  var MAPA = root.__terramarMapa = {
    abrir:function(){ abrir(); },
    aoMsg:function(m){
      if(m.k==="estado"){
        var s=m.mapa||{}; M.comp={ itens:s.itens||{}, mapas:s.mapas||{}, grupos:s.grupos||{}, diarios:s.diarios||{}, cfg:s.cfg||{} };
        M.quero=m.quero||{}; M.sinc=true; M.fonte=""; if(!defMapa().id||defMapa().id!==M.mapaId) M.mapaId="terra-mar"; seletor(); resolverImagem();
      } else if(m.k==="op"){
        var o=m.op||{};
        if(o.a==="add"||o.a==="mod"){ if(o.item) M.comp.itens[o.item.id]=o.item; }
        else if(o.a==="del"){ delete M.comp.itens[o.id]; if(M.sel===o.id) M.sel=null; }
        else if(o.a==="mapaAdd"||o.a==="mapaMod"){ if(o.mapa){ M.comp.mapas[o.mapa.id]=o.mapa; if(o.mapa.id===M.mapaId){ if(o.a==="mapaAdd") M.fonte=""; resolverImagem(); } seletor(); } }
        else if(o.a==="mapaDel"){ delete M.comp.mapas[o.id]; delete M.comp.grupos[o.id]; delete M.comp.diarios[o.id]; for(var ik in M.comp.itens) if(M.comp.itens[ik].mapa===o.id) delete M.comp.itens[ik]; if(M.mapaId===o.id){ trocarMapa("terra-mar"); aviso("O mestre removeu o mapa em que você estava."); } else seletor(); }
        else if(o.a==="cfg"){ M.comp.cfg=o.cfg||{}; }
        else if(o.a==="grupo"){ var gm=o.mapa||"terra-mar"; if(o.grupo) M.comp.grupos[gm]=o.grupo; else delete M.comp.grupos[gm]; if(o.diario) M.comp.diarios[gm]=o.diario; }
      } else if(m.k==="cur"){ var cv=M.cur[m.de]; M.cur[m.de]={x:m.x,y:m.y,t:Date.now(),mapa:m.mapa,dx:cv&&cv.mapa===m.mapa?cv.dx:m.x,dy:cv&&cv.mapa===m.mapa?cv.dy:m.y}; }
      else if(m.k==="ping"){ if((m.mapa||"terra-mar")===M.mapaId) M.pings.push({x:m.x,y:m.y,t:Date.now(),cor:corDe(m.de),nome:nomeDe(m.de)}); }
      else if(m.k==="quero"){ if(m.x==null) delete M.quero[m.de]; else M.quero[m.de]={x:m.x,y:m.y,mapa:m.mapa}; }
      else if(m.k==="foco"){ if(M.aberto && defMapa(m.mapa).id===m.mapa && m.mapa!==M.mapaId){ trocarMapa(m.mapa); aviso("O mestre levou a mesa para: "+defMapa().nome); } else if(!M.aberto){ M.mapaId=defMapa(m.mapa).id===m.mapa?m.mapa:M.mapaId; M.fonte=""; } }
      draw(); painel(); if(M.aberto && m.k==="op" && !(el.card&&el.card.contains(document.activeElement))) cartao();
    },
    aoImagem:function(){ if(M.aberto||M.pendenteImg){ resolverImagem(); } },
    aoConexao:function(){
      if(online()){ if(!M.sinc||M._ultEstado!==cli().papel+cli().id){ M._ultEstado=cli().papel+cli().id; cli().mapa({k:"pedir"}); } }
      else { M.sinc=false; M.cur={}; M.quero={}; M.comp={itens:{},mapas:{},grupos:{},diarios:{},cfg:{}}; M._ultEstado=""; if(defMapa().id!==M.mapaId) M.mapaId="terra-mar"; M.fonte=""; if(M.aberto){ seletor(); resolverImagem(); } }
      if(M.aberto){ draw(); painel(); }
    }
  };

  // ---------- geometria da tela ----------
  function vp(){ return el.vp.getBoundingClientRect(); }
  function paraMapa(cx,cy){ var r=vp(); return [(cx-r.left-M.vx)/M.k/M.W,(cy-r.top-M.vy)/M.k/M.H]; }
  function limitaV(){
    var r=vp(); if(!r.width) return;
    var mw=M.W*M.k, mh=M.H*M.k, m=80;
    M.vx=Math.min(r.width-m,Math.max(m-mw,M.vx)); M.vy=Math.min(r.height-m,Math.max(m-mh,M.vy));
  }
  function ajustar(){
    if(!el.vp) return; var r=vp(); if(!r.width) return;
    M.k=Math.min(r.width/M.W,r.height/M.H)*0.98; M.vx=(r.width-M.W*M.k)/2; M.vy=(r.height-M.H*M.k)/2; aplicaV();
  }
  function aplicaV(){ limitaV(); if(el.st) el.st.style.transform="translate("+M.vx+"px,"+M.vy+"px) scale("+M.k+")"; draw(); }
  function zoomEm(cx,cy,f){
    var r=vp(), px=cx-r.left, py=cy-r.top, kmin=Math.min(r.width/M.W,r.height/M.H)*0.5, nk=Math.max(kmin,Math.min(4,M.k*f));
    M.vx=px-(px-M.vx)*nk/M.k; M.vy=py-(py-M.vy)*nk/M.k; M.k=nk; aplicaV();
  }
  function irPara(x,y,zoom){
    var r=vp(); if(zoom) M.k=Math.max(M.k,Math.min(4,zoom));
    M.vx=r.width/2-x*M.W*M.k; M.vy=r.height/2-y*M.H*M.k; aplicaV();
    M.flash={x:x,y:y,t:Date.now()}; draw(); setTimeout(draw,1700);
  }

  // ---------- desenho (SVG em coordenadas da imagem) ----------
  function draw(){ if(qDraw||!M.aberto) return; qDraw=requestAnimationFrame(function(){ qDraw=0; desenha(); }); }
  function pt(p){ return (p[0]*M.W*M.k+M.vx).toFixed(1)+","+(p[1]*M.H*M.k+M.vy).toFixed(1); }
  function sx(p){ return p[0]*M.W*M.k+M.vx; } function sy(p){ return p[1]*M.H*M.k+M.vy; }
  function rotulo(t,dy){ return t? '<text y="'+dy+'" text-anchor="middle" class="tmm-rt">'+esc(t)+'</text>' : ""; }
  function visivelItem(it){
    if(it.vis!=="base" && M.filtro[it.tipo==="pin"||it.tipo==="texto" ? "c_"+it.cat : "t_"+it.tipo]===false) return false;
    if(it.vis==="priv" && M.filtro.priv===false) return false;
    if(it.vis==="mestre" && M.filtro.secreto===false) return false;
    if(it.vis==="base" && M.filtro.lugares===false) return false;
    return true;
  }
  function desenhaItem(it){
    if(it.vis==="base"){
      var cb=(CATS[it.cat]||CATS.nota).c, sl=M.sel===it.id;
      return '<g class="tmm-it'+(sl?" sel":"")+'" data-id="'+it.id+'" transform="translate('+pt([it.x,it.y])+')"><circle r="13" fill="transparent"/><circle r="'+(sl?8:5.5)+'" fill="none" stroke="'+cb+'" stroke-width="2.2" class="tmm-lg"/><circle r="2" fill="'+cb+'"/>'+(sl?rotulo(it.nome,-14):"")+'</g>';
    }
    var cor=it.cor||"#d8b46a", sel=M.sel===it.id, id=' data-id="'+it.id+'"', cl=(sel?" sel":"")+(M.multi[it.id]?" mul":""), ex="";
    if(it.vis==="priv") ex=' stroke-dasharray="3 2"';
    if(M.arrasta&&M.arrasta.id===it.id) it=Object.assign({},it,{x:M.arrasta.x,y:M.arrasta.y});
    if(it.tipo==="pin"){
      var c=CATS[it.cat]||CATS.nota, p=[it.x,it.y];
      return '<g class="tmm-it'+cl+'"'+id+' transform="translate('+pt(p)+')"><circle r="17" fill="transparent"/>'+
        '<path d="'+c.g+'" fill="'+c.c+'" stroke="#0d2136" stroke-width="1.6"'+ex+' class="tmm-pin" transform="translate(0,-12)"/>'+
        (it.vis==="priv"?'<circle cx="9" cy="-21" r="4" fill="#0d2136" stroke="#f6e6bd"/>':"")+(it.vis==="mestre"?'<circle cx="9" cy="-21" r="4" fill="#7a1f2b" stroke="#fff"/>':"")+
        rotulo(it.nome,12)+'</g>';
    }
    if(it.tipo==="texto"){
      return '<g class="tmm-it'+cl+'"'+id+' transform="translate('+pt([it.x,it.y])+')"><text text-anchor="middle" class="tmm-tx" fill="'+cor+'">'+esc(it.nome||"Texto")+'</text></g>';
    }
    var pts=it.pts.map(pt).join(" "), m=pontoDe(it);
    var hit='<polyline points="'+pts+'" fill="none" stroke="transparent" stroke-width="16" vector-effect="non-scaling-stroke" class="tmm-hit"/>';
    var lab = it.nome ? '<g transform="translate('+pt(m)+')">'+rotulo(it.nome,-8)+'</g>' : "";
    if(it.tipo==="area") return '<g class="tmm-it'+cl+'"'+id+'><polygon points="'+pts+'" fill="'+cor+'" fill-opacity=".2" stroke="'+cor+'" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"'+ex+'/>'+lab+'</g>';
    if(it.tipo==="trilha") return '<g class="tmm-it'+cl+'"'+id+'>'+hit+'<polyline points="'+pts+'" fill="none" stroke="#0d2136" stroke-opacity=".55" stroke-width="5.5" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/><polyline points="'+pts+'" fill="none" stroke="'+cor+'" stroke-width="3" stroke-dasharray="9 7" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round" class="tmm-dash"/>'+lab+'</g>';
    return '<g class="tmm-it'+cl+'"'+id+'>'+hit+'<polyline points="'+pts+'" fill="none" stroke="'+cor+'" stroke-width="3.2" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"'+ex+'/>'+lab+'</g>';
  }
  function bandeira(p,cor,nome,pulso){
    return '<g transform="translate('+pt(p)+')" class="tmm-q'+(pulso?" pulso":"")+'"><circle r="15" fill="'+cor+'" fill-opacity=".18" stroke="'+cor+'" stroke-dasharray="3 3"/>'+
      '<path d="M-2 0V-26M-2-26h17l-4 6 4 6H-2" fill="'+cor+'" stroke="#0d2136" stroke-width="1.4" stroke-linejoin="round"/>'+rotulo(nome,16)+'</g>';
  }
  function desenha(){
    if(!el.svg) return;
    var s=[], now=Date.now(), c=cfg();
    if(!M.temImg){   // pergaminho de reserva com grade (1 quadrado = km por seta)
      var g=kmSetaPx()*M.k, rw=M.W*M.k, rh=M.H*M.k; s.push('<rect x="'+M.vx+'" y="'+M.vy+'" width="'+rw+'" height="'+rh+'" fill="#e9dcb8"/><defs><pattern id="tmm-g" x="'+M.vx+'" y="'+M.vy+'" width="'+g+'" height="'+g+'" patternUnits="userSpaceOnUse"><path d="M'+g+' 0H0V'+g+'" fill="none" stroke="#b98f47" stroke-opacity=".28"/></pattern></defs><rect x="'+M.vx+'" y="'+M.vy+'" width="'+rw+'" height="'+rh+'" fill="url(#tmm-g)"/>');
    }
    var lista=todos().filter(visivelItem), ordem={area:0,trilha:1,livre:2,pin:3,texto:4};
    lista.sort(function(a,b){ return ordem[a.tipo]-ordem[b.tipo]; });
    lista.forEach(function(it){ s.push(desenhaItem(it)); });
    // diário de viagem do grupo
    if(M.filtro.diario!==false && diario().length){
      var ln=[]; diario().forEach(function(d,i){ if(i===0) ln.push(pt(d.de)); ln.push(pt(d.para)); });
      s.push('<polyline points="'+ln.join(" ")+'" fill="none" stroke="#6fd6a0" stroke-width="2.4" stroke-dasharray="2 7" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity=".9"/>');
    }
    // destinos desejados
    if(M.filtro.quero!==false) var qq=queros(); for(var id in qq){ var q=qq[id]; s.push(bandeira([q.x,q.y],corDe(id),nomeDe(id),true)); }
    if(grupo() && M.filtro.grupo!==false){
      var gp=[grupo().x,grupo().y];
      s.push('<g transform="translate('+pt(gp)+')" class="tmm-gr"><circle r="22" fill="#f6e6bd" fill-opacity=".25" class="tmm-gh"/><path d="M0-19l13 5v9c0 8-6 13-13 15-7-2-13-7-13-15v-9z" fill="#d8b46a" stroke="#0d2136" stroke-width="2"/><path d="M0-10l3 6 6 1-4.5 4 1.2 6L0 4l-5.700 3 1.200-6L-9-3l6-1z" fill="#0d2136"/>'+rotulo("O grupo está aqui",30)+'</g>');
    }
    // rascunho e régua
    if(M.rasc){ var rp=M.rasc.pts.slice(); if(M.mouse && M.rasc.tipo!=="livre") rp.push(M.mouse);
      var rs=rp.map(pt).join(" "), cr=M.cor;
      if(M.rasc.tipo==="area") s.push('<polygon points="'+rs+'" fill="'+cr+'" fill-opacity=".18" stroke="'+cr+'" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-dasharray="5 4"/>');
      else s.push('<polyline points="'+rs+'" fill="none" stroke="'+cr+'" stroke-width="3" vector-effect="non-scaling-stroke" '+(M.rasc.tipo==="trilha"?'stroke-dasharray="9 7"':"")+' stroke-linecap="round" stroke-linejoin="round"/>');
      M.rasc.pts.forEach(function(p){ s.push('<circle cx="'+sx(p)+'" cy="'+sy(p)+'" r="4" fill="'+cr+'" stroke="#0d2136" stroke-width="1.5"/>'); });
    }
    if(M.regua){ var gs=M.regua.pts.slice(); if(M.mouse && !M.regua.fim) gs.push(M.mouse);
      s.push('<polyline points="'+gs.map(pt).join(" ")+'" fill="none" stroke="#fff" stroke-width="5" vector-effect="non-scaling-stroke" opacity=".7"/><polyline points="'+gs.map(pt).join(" ")+'" fill="none" stroke="#2e8fbe" stroke-width="2.5" stroke-dasharray="2 6" vector-effect="non-scaling-stroke" stroke-linecap="round"/>');
      gs.forEach(function(p){ s.push('<circle cx="'+sx(p)+'" cy="'+sy(p)+'" r="4.5" fill="#2e8fbe" stroke="#fff" stroke-width="1.6"/>'); });
    }
    if(M.caixa){ var cx=M.caixa, rv=vp(); s.push('<rect class="tmm-caixa" x="'+Math.min(cx.x0,cx.x1)+'" y="'+Math.min(cx.y0,cx.y1)+'" width="'+Math.abs(cx.x1-cx.x0)+'" height="'+Math.abs(cx.y1-cx.y0)+'"/>'); }
    // cursores de quem está na mesa, pings e realce de "ir para"
    M.pings=M.pings.filter(function(p){ return now-p.t<2400; });
    M.pings.forEach(function(p){ s.push('<g transform="translate('+pt([p.x,p.y])+')"><circle r="8" fill="none" stroke="'+p.cor+'" stroke-width="3" class="tmm-pg"/><circle r="8" fill="none" stroke="'+p.cor+'" stroke-width="2" class="tmm-pg b"/>'+rotulo(p.nome,-20)+'</g>'); });
    if(M.flash && now-M.flash.t<1600) s.push('<g transform="translate('+pt([M.flash.x,M.flash.y])+')"><circle r="10" fill="none" stroke="#f6e6bd" stroke-width="3" class="tmm-pg"/></g>');
    el.svg.innerHTML=s.join("");
    escala(); if(M.pings.length||M.flash) draw2();
  }
  // cursores dos outros: camada própria, interpolada a cada quadro (antes só se moviam quando algo redesenhava o mapa)
  function loopCursores(){
    if(!M.aberto||!el.cl){ M._lc=0; return; }
    var now=Date.now(), vistos={}, f=0.32;
    for(var cid in M.cur){
      var cu=M.cur[cid]; if(cid===meuId()||now-cu.t>5000||(cu.mapa||"terra-mar")!==M.mapaId) continue;
      vistos[cid]=1;
      cu.dx+=(cu.x-cu.dx)*f; cu.dy+=(cu.y-cu.dy)*f;
      var n=el.cl.querySelector('[data-c="'+cid+'"]');
      if(!n){ n=E("div","tmm-cu2"); n.dataset.c=cid; var cc=corDe(cid); n.innerHTML='<svg width="16" height="22" viewBox="0 0 16 22"><path d="M1 1L1 18 5.500 14 8.500 21 11 20 8 13.500 14 13.500z" fill="'+cc+'" stroke="#0d2136" stroke-width="1.4"/></svg><b style="background:'+cc+'">'+esc(nomeDe(cid))+'</b>'; el.cl.appendChild(n); }
      n.style.transform="translate3d("+(cu.dx*M.W*M.k+M.vx).toFixed(1)+"px,"+(cu.dy*M.H*M.k+M.vy).toFixed(1)+"px,0)";
    }
    [].forEach.call(el.cl.children,function(n){ if(!vistos[n.dataset.c]) n.remove(); });
    M._lc=requestAnimationFrame(loopCursores);
  }
  function draw2(){ clearTimeout(M._t2); M._t2=setTimeout(function(){ draw(); },500); }
  function kmSetaPx(){ var c=cfg(); return Math.max(8,M.W*c.kmSeta/c.kmLargura); }
  function escala(){
    if(!el.esc) return; var c=cfg(), kmPx=M.k*M.W/c.kmLargura, alvo=130/kmPx, pas=[1,2,5,10,20,50,100,200,500,1000], v=pas[0];
    for(var i=0;i<pas.length;i++){ v=pas[i]; if(pas[i]>=alvo) break; }
    el.esc.firstChild.style.width=(v*kmPx)+"px"; el.esc.lastChild.textContent="0 – "+v+" km";
  }

  // ---------- interação ----------
  function ehCampo(t){ return t && (t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable); }
  function finalizaRasc(){
    var r=M.rasc; M.rasc=null;
    if(r && r.pts.length>=2){
      var pts=r.pts; if(pts.length>400){ var f=Math.ceil(pts.length/400); pts=pts.filter(function(_,i){ return i%f===0 || i===pts.length-1; }); }
      criarItem({tipo:r.tipo,pts:pts,cor:M.cor,nome:"",nota:"",vis:M.vis});
    } else draw();
  }
  function ping(p){
    M.pings.push({x:p[0],y:p[1],t:Date.now(),cor:corDe(meuId()),nome:"Você"}); draw();
    if(online()) cli().mapa({k:"ping",mapa:M.mapaId,x:p[0],y:p[1]});
  }
  function clique(p,e){
    var f=M.ferr;
    if(f==="pin"){ var c=CATS[M.cat]; criarItem({tipo:"pin",x:p[0],y:p[1],cat:M.cat,cor:c.c,nome:c.n==="Anotação"?"Anotação":"Novo local",nota:"",vis:M.vis}); }
    else if(f==="texto") criarItem({tipo:"texto",x:p[0],y:p[1],cat:"nota",cor:M.cor,nome:"Texto",nota:"",vis:M.vis});
    else if(f==="trilha"||f==="area"){
      if(!M.rasc) M.rasc={tipo:f,pts:[]};
      var pts=M.rasc.pts, ult=pts[pts.length-1];
      if(f==="area" && pts.length>=3 && dist(p,pts[0])*M.k<14){ finalizaRasc(); return; }
      if(!ult || dist(p,ult)*M.k>3) pts.push(p); draw();
    }
    else if(f==="regua"){
      if(!M.regua||M.regua.fim) M.regua={pts:[],fim:false};
      var ur=M.regua.pts[M.regua.pts.length-1]; if(!ur||dist(p,ur)*M.k>3) M.regua.pts.push(p); painel(); draw();
    }
    else if(f==="quero"){
      var meu=queros()[meuId()];
      if(meu && dist([meu.x,meu.y],p)*M.k<16){ delete M.quero[meuId()]; if(online()) cli().mapa({k:"quero",x:null}); }
      else { M.quero[meuId()]={x:p[0],y:p[1],mapa:M.mapaId}; if(online()) cli().mapa({k:"quero",mapa:M.mapaId,x:p[0],y:p[1]}); else aviso("Offline: o destino aparece só para você."); }
      draw(); painel();
    }
    else if(f==="grupo"){
      if(!souMestre() && online()){ aviso("Só o mestre move o grupo."); return; }
      moverGrupo(p);
    }
  }
  function moverGrupo(p){
    var ant=grupo(), km=0, h=0;
    if(ant){ km=kmDePx(dist([ant.x,ant.y],p)); h=horasDe(km,M.modo); }
    var reg=!!(ant && M.registrar);
    if(online()) cli().mapa({k:"op",op:{a:"grupo",mapa:M.mapaId,x:p[0],y:p[1],registrar:reg,modo:M.modo,km:km,h:h}});
    else { if(reg){ var dl=M.loc.diarios[M.mapaId]=M.loc.diarios[M.mapaId]||[]; dl.push({de:[ant.x,ant.y],para:p,km:km,h:h,modo:M.modo,ts:Date.now()}); } M.loc.grupos[M.mapaId]={x:p[0],y:p[1],ts:Date.now()}; salvaLoc(); }
    if(reg) aviso("Viagem registrada: "+fmtKm(km)+" · "+fmtH(h)+" ("+MODOS[M.modo].n.toLowerCase()+").");
    draw(); painel();
  }
  function ligaEventos(){
    var v=el.vp, drag=null, lp=null, pinged=false;
    v.addEventListener("wheel",function(e){ if(e.target.closest&&e.target.closest(".tmm-card,.tmm-opt")) return; e.preventDefault(); zoomEm(e.clientX,e.clientY,Math.pow(1.0017,-e.deltaY)); },{passive:false});
    v.addEventListener("pointerdown",function(e){
      if(e.target.closest&&e.target.closest(".tmm-tools,.tmm-opt,.tmm-card,.tmm-zoom,.tmm-mb,.tmm-esc,.tmm-vazio")) return;   // controles sobre o mapa não iniciam gesto (o setPointerCapture engolia o clique)
      v.setPointerCapture&&v.setPointerCapture(e.pointerId); pinged=false;
      var p=paraMapa(e.clientX,e.clientY), alvo=e.target.closest&&e.target.closest("[data-id]");
      drag={x:e.clientX,y:e.clientY,vx:M.vx,vy:M.vy,mov:false,p:p,id:alvo?alvo.getAttribute("data-id"):null,
            pan:e.button===1||M.ferr==="mover"||M.espaco||e.button===2,livre:M.ferr==="livre"&&e.button===0&&!M.espaco};
      if(drag.id&&M.ferr==="mover"&&e.button===0&&!M.espaco){ var ai=achar(drag.id); if(ai&&(ai.tipo==="pin"||ai.tipo==="texto")&&podeEditar(ai)){ drag.pan=false; drag.mv=ai; } }
      if(M.ferr==="sel"&&e.button===0&&!M.espaco){ drag.pan=false; drag.sel=true; var rb=vp(); drag.rx=e.clientX-rb.left; drag.ry=e.clientY-rb.top; }
      if(drag.livre){ M.rasc={tipo:"livre",pts:[p]}; }
      else if(!drag.pan||M.ferr==="mover"){ clearTimeout(lp); lp=setTimeout(function(){ if(drag&&!drag.mov){ ping(drag.p); pinged=true; } },520); }
      if(e.shiftKey&&e.button===0&&M.ferr!=="sel"&&!(M.ferr==="mover"&&drag.id)){ ping(p); pinged=true; clearTimeout(lp); drag=null; }
    });
    v.addEventListener("pointermove",function(e){
      if(!drag&&e.target.closest&&e.target.closest(".tmm-tools,.tmm-opt,.tmm-card,.tmm-zoom,.tmm-mb")){ if(M.mouse){ M.mouse=null; if(M.rasc||M.regua) draw(); } return; }
      var p=paraMapa(e.clientX,e.clientY); M.mouse=p;
      if(online()&&Date.now()-ultCur>40){ ultCur=Date.now(); cli().mapa({k:"cur",mapa:M.mapaId,x:p[0],y:p[1]}); }
      if(drag){
        var dx=e.clientX-drag.x, dy=e.clientY-drag.y;
        if(!drag.mov && Math.abs(dx)+Math.abs(dy)>4){ drag.mov=true; clearTimeout(lp); }
        if(drag.mov){
          if(drag.livre && M.rasc){ var u=M.rasc.pts[M.rasc.pts.length-1]; if(dist(p,u)*M.k>4) M.rasc.pts.push(p); draw(); return; }
          if(drag.sel){ var rb2=vp(); M.caixa={x0:drag.rx,y0:drag.ry,x1:e.clientX-rb2.left,y1:e.clientY-rb2.top}; draw(); return; }
          if(drag.mv){ M.arrasta={id:drag.mv.id,x:Math.max(0,Math.min(1,p[0])),y:Math.max(0,Math.min(1,p[1]))}; draw(); return; }
          if(drag.pan){ M.vx=drag.vx+dx; M.vy=drag.vy+dy; aplicaV(); return; }
        }
      }
      if(M.rasc||M.regua) draw();
    });
    v.addEventListener("pointerup",function(e){
      clearTimeout(lp); if(!drag) return; var d=drag; drag=null;
      if(pinged) return;
      if(d.livre){ finalizaRasc(); return; }
      if(d.sel){
        var cx=M.caixa; M.caixa=null;
        if(d.mov&&cx){
          var x0=Math.min(cx.x0,cx.x1),x1=Math.max(cx.x0,cx.x1),y0=Math.min(cx.y0,cx.y1),y1=Math.max(cx.y0,cx.y1);
          if(!e.shiftKey) M.multi={};
          editaveis().forEach(function(i){
            var ps=i.pts||[[i.x,i.y]]; if(ps.some(function(q){ var X=sx(q),Y=sy(q); return X>=x0&&X<=x1&&Y>=y0&&Y<=y1; })) M.multi[i.id]=true;
          });
          multiMudou();
        } else if(d.id){ alterna(d.id); } else if(!e.shiftKey&&nMulti()){ limpaMulti(); } else draw();
        return;
      }
      if(d.mov&&d.mv&&M.arrasta){ var ar=M.arrasta; M.arrasta=null; M.sel=d.mv.id; editarItem(d.mv.id,{x:ar.x,y:ar.y}); cartao(); return; }
      if(d.mov) return;
      if(M.ferr==="mover" && d.id && (e.ctrlKey||e.metaKey||e.shiftKey)){ alterna(d.id); return; }
      if(M.ferr==="mover" || e.button===2){ if(nMulti()&&!d.id){ limpaMulti(); return; } if(d.id){ M.multi={}; barraMulti(); M.sel=d.id; draw(); painel(); cartao(); } else if(M.sel){ M.sel=null; draw(); painel(); cartao(); } return; }
      if(e.button===0) clique(d.p,e);
    });
    v.addEventListener("dblclick",function(e){
      if(e.target.closest&&e.target.closest(".tmm-tools,.tmm-opt,.tmm-card,.tmm-zoom,.tmm-mb")) return;
      if(M.rasc&&M.rasc.tipo!=="livre"){ finalizaRasc(); }
      else if(M.regua&&!M.regua.fim){ M.regua.fim=true; painel(); draw(); }
    });
    v.addEventListener("pointerleave",function(){ M.mouse=null; if(M.rasc||M.regua) draw(); });
    v.addEventListener("contextmenu",function(e){ e.preventDefault(); });
  }
  function ligaTeclas(){
    document.addEventListener("keydown",function(e){
      if(ehCampo(e.target)) return;
      if(!M.aberto){ if((e.key==="m"||e.key==="M")&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!document.querySelector("#tmo-o[style*=flex]")&&inst()&&inst().state&&!inst().state.titulo&&!inst().state.portal){ e.preventDefault(); abrir(); } return; }
      e.stopPropagation();
      if(e.key==="Escape"){ if(nMulti()){ limpaMulti(); } else if(M.rasc){ M.rasc=null; draw(); } else if(M.regua){ M.regua=null; painel(); draw(); } else if(M.sel){ M.sel=null; draw(); painel(); cartao(); } else if(M.ferr!=="mover"){ ferr("mover"); } else fechar(); }
      else if(e.key==="Enter"){ if(M.rasc&&M.rasc.tipo!=="livre") finalizaRasc(); else if(M.regua) { M.regua.fim=true; painel(); draw(); } }
      else if((e.key==="Delete"||e.key==="Backspace")&&nMulti()){ apagarSel(); }
      else if(e.key==="Delete"&&M.sel){ apagarItem(M.sel); }
      else if(e.key==="s"||e.key==="S") ferr("sel");
      else if((e.key==="a"||e.key==="A")&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); editaveis().forEach(function(i){ M.multi[i.id]=true; }); multiMudou(); }
      else if(e.key===" "){ M.espaco=true; e.preventDefault(); }
      else if(e.key==="m"||e.key==="M") fechar();
      else if(e.key==="0"||e.key==="f"||e.key==="F") ajustar();
      else if(e.key==="+"||e.key==="="){ var r=vp(); zoomEm(r.left+r.width/2,r.top+r.height/2,1.3); }
      else if(e.key==="-"){ var r2=vp(); zoomEm(r2.left+r2.width/2,r2.top+r2.height/2,1/1.3); }
      else { var i="123456789".indexOf(e.key); if(i>=0&&FERR[i]) ferr(FERR[i][0]); }
    },true);
    document.addEventListener("keyup",function(e){ if(e.key===" ") M.espaco=false; });
    window.addEventListener("resize",function(){ if(M.aberto){ limitaV(); aplicaV(); } });
  }

  // ---------- interface ----------
  function aviso(t){
    try{ if(root.__terramarAviso) root.__terramarAviso(t); }catch(e){}
    var d=E("div","tmm-toast",t); el.raiz.appendChild(d); setTimeout(function(){ d.remove(); },3200);
  }
  function ferr(f){
    if(f==="grupo"&&online()&&!souMestre()){ aviso("Só o mestre move o grupo."); return; }
    M.ferr=f; M.rasc=null; M.caixa=null; barra(); draw(); painel();
    el.vp.style.cursor=f==="mover"?"grab":"crosshair";
  }
  function css(){
    var s=document.createElement("style");
    s.textContent=[
      "#tmm{position:fixed;inset:0;z-index:99980;display:none;flex-direction:column;background:#06121f;color:#e9eef5;font:13px Saira,system-ui,sans-serif;opacity:0}",
      "#tmm.on{display:flex;animation:tmm-in .28s ease forwards}@keyframes tmm-in{from{opacity:0;transform:scale(.985)}to{opacity:1;transform:none}}",
      "#tmm *{box-sizing:border-box}",
      ".tmm-top{display:flex;align-items:center;gap:12px;padding:8px 14px;background:linear-gradient(180deg,#17395a,#0d2136);border-bottom:1px solid #b98f47;flex:none}",
      ".tmm-top h2{margin:0;font:700 15px Cinzel,Georgia,serif;letter-spacing:.18em;text-transform:uppercase;color:#f6e6bd;flex:1}.tmm-top h2 small{font:600 11px Saira,sans-serif;letter-spacing:.04em;color:#9db1c7;text-transform:none;margin-left:10px}",
      ".tmm-bt{all:unset;cursor:pointer;text-align:center;font:700 11px Cinzel,Georgia,serif;letter-spacing:.13em;text-transform:uppercase;color:#0d2136;background:linear-gradient(180deg,#f6e6bd,#d8b46a);padding:7px 13px;border-radius:2px 11px 2px 11px;transition:filter .15s,transform .15s}.tmm-bt:hover{filter:brightness(1.1);transform:translateY(-1px)}",
      ".tmm-bt.s{color:#f6e6bd;background:#17395a;box-shadow:inset 0 0 0 1px #2c4a6b}.tmm-bt.d{color:#fff;background:#c0364b}.tmm-bt.p{padding:4px 9px;font-size:10px}",
      ".tmm-main{flex:1;min-height:0;display:flex}",
      ".tmm-vp{position:relative;flex:1;min-width:0;overflow:hidden;background:radial-gradient(circle at 50% 40%,#12304d,#050e18);touch-action:none;user-select:none}",
      ".tmm-st{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform}.tmm-st img{display:block;max-width:none;pointer-events:none;-webkit-user-drag:none}.tmm-sv{position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none}.tmm-it{pointer-events:auto}.tmm-hit{pointer-events:stroke}",
      ".tmm-rt{font:700 12px Saira,sans-serif;fill:#f6e6bd;paint-order:stroke;stroke:#06121f;stroke-width:3.5px;stroke-linejoin:round;pointer-events:none}.tmm-tx{font:700 18px Cinzel,Georgia,serif;paint-order:stroke;stroke:#06121f;stroke-width:4px;stroke-linejoin:round}",
      ".tmm-it{cursor:pointer}.tmm-it.sel .tmm-pin{stroke:#fff;stroke-width:2.6}.tmm-it.sel .tmm-hit{stroke:rgba(246,230,189,.25)}.tmm-it:hover .tmm-pin{filter:brightness(1.2)}",
      ".tmm-dash{animation:tmm-dash 1.6s linear infinite}@keyframes tmm-dash{to{stroke-dashoffset:-32}}",
      ".tmm-pg{animation:tmm-pg 1.4s ease-out forwards;transform-origin:0 0}.tmm-pg.b{animation-delay:.25s}@keyframes tmm-pg{from{r:6;opacity:1}to{r:46;opacity:0}}",
      ".tmm-q.pulso path{animation:tmm-bob 1.6s ease-in-out infinite;transform-origin:-2px 0}@keyframes tmm-bob{50%{transform:rotate(-6deg)}}",
      ".tmm-gh{animation:tmm-gh 2s ease-in-out infinite}@keyframes tmm-gh{50%{r:28;fill-opacity:.08}}",
      ".tmm-cl{position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:2}.tmm-cu2{position:absolute;left:0;top:0;will-change:transform;white-space:nowrap}.tmm-cu2 b{position:absolute;left:14px;top:18px;font:700 11px Saira,system-ui,sans-serif;padding:1px 6px;border-radius:8px;color:#0d2136;text-shadow:none}",
      ".tmm-tools{position:absolute;left:12px;top:12px;display:flex;flex-direction:column;gap:5px;z-index:3;padding:7px;background:rgba(10,26,43,.92);border:1px solid #b98f47;border-radius:2px 16px 2px 16px;box-shadow:0 6px 20px #0008}",
      ".tmm-tl{all:unset;cursor:pointer;width:38px;height:38px;display:grid;place-items:center;border-radius:2px 10px 2px 10px;color:#9db1c7;position:relative;transition:background .15s,color .15s}.tmm-tl:hover{background:rgba(216,180,106,.15);color:#f6e6bd}.tmm-tl.on{background:linear-gradient(180deg,#f6e6bd,#d8b46a);color:#0d2136}.tmm-tl.x{opacity:.35}",
      ".tmm-tl svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.tmm-tl kbd{position:absolute;right:3px;bottom:1px;font:600 8px Saira;opacity:.6}",
      ".tmm-opt{position:absolute;left:68px;top:12px;right:12px;z-index:2;display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:7px 12px;background:rgba(10,26,43,.92);border:1px solid rgba(216,180,106,.5);border-radius:2px 14px 2px 14px;width:max-content;max-width:calc(100% - 80px);font-size:12px;color:#c4d2e0}",
      ".tmm-opt b{font:700 10px Cinzel,Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#9db1c7}.tmm-opt label{display:flex;gap:6px;align-items:center}",
      ".tmm-sw{all:unset;cursor:pointer;width:20px;height:20px;border-radius:50%;border:2px solid transparent;box-shadow:0 0 0 1px #0d2136}.tmm-sw.on{border-color:#fff}",
      ".tmm-ch{all:unset;cursor:pointer;display:flex;align-items:center;gap:6px;padding:3px 9px;border-radius:2px 9px 2px 9px;background:rgba(255,255,255,.07);font-weight:600}.tmm-ch.on{background:#d8b46a;color:#0d2136}.tmm-ch i{width:10px;height:10px;border-radius:50%}",
      "#tmm select,#tmm input[type=text],#tmm input[type=number],#tmm textarea{background:#06121f;color:#eaf1f8;border:1px solid #2c4a6b;border-radius:2px 8px 2px 8px;padding:5px 8px;font:13px Saira,sans-serif;outline:none;max-width:100%}#tmm input:focus,#tmm textarea:focus,#tmm select:focus{border-color:#d8b46a}",
      ".tmm-esc{position:absolute;left:170px;bottom:16px;z-index:2;pointer-events:none;font:700 11px Saira;color:#f6e6bd;text-shadow:0 1px 3px #000}.tmm-esc div{height:7px;border:2px solid #f6e6bd;border-top:0;margin-bottom:3px;filter:drop-shadow(0 1px 2px #000)}",
      ".tmm-zoom{position:absolute;right:14px;bottom:16px;z-index:2;display:flex;flex-direction:column;gap:5px}.tmm-zoom .tmm-tl{background:rgba(10,26,43,.92);border:1px solid #b98f47;font:700 18px Saira;width:34px;height:34px}",
      ".tmm-card{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);z-index:4;width:min(440px,calc(100% - 140px));padding:13px 15px;background:linear-gradient(180deg,rgba(18,48,77,.98),rgba(8,22,38,.98));border:1px solid #d8b46a;border-radius:2px 20px 2px 20px;box-shadow:0 14px 44px #000c;display:none;animation:tmm-up .2s ease}@keyframes tmm-up{from{opacity:0;transform:translate(-50%,10px)}}",
      ".tmm-card.on{display:block}.tmm-card h4{margin:0 0 8px;font:700 11px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#9db1c7;display:flex;justify-content:space-between}",
      ".tmm-card .r{display:flex;gap:8px;margin-bottom:8px;align-items:center;flex-wrap:wrap}.tmm-card input[type=text]{flex:1;min-width:140px;font-weight:700}.tmm-card textarea{width:100%;height:58px;resize:vertical}.tmm-card small{color:#8aa0b8}",
      ".tmm-side{width:330px;flex:none;display:flex;flex-direction:column;background:linear-gradient(180deg,#0f2842,#08162a);border-left:1px solid #b98f47}",
      ".tmm-tabs{display:flex;border-bottom:1px solid rgba(216,180,106,.35)}.tmm-tab{all:unset;cursor:pointer;flex:1;text-align:center;padding:10px 4px;font:700 10px Cinzel,Georgia,serif;letter-spacing:.13em;text-transform:uppercase;color:#8aa0b8;border-bottom:2px solid transparent}.tmm-tab.on{color:#f6e6bd;border-color:#d8b46a}",
      ".tmm-pn{flex:1;overflow-y:auto;padding:12px 14px}.tmm-pn h5{margin:14px 0 6px;font:700 11px Cinzel,Georgia,serif;letter-spacing:.15em;text-transform:uppercase;color:#f6e6bd}.tmm-pn h5:first-child{margin-top:0}",
      ".tmm-li{display:flex;align-items:center;gap:9px;padding:6px 8px;border-radius:2px 10px 2px 10px;cursor:pointer;transition:background .12s}.tmm-li:hover{background:rgba(216,180,106,.14)}.tmm-li.on{background:rgba(216,180,106,.25)}.tmm-li i{width:11px;height:11px;border-radius:2px;transform:rotate(45deg);flex:none}.tmm-li span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tmm-li em{font-style:normal;font-size:11px;color:#8aa0b8}",
      ".tmm-pn input[type=text]{width:100%;margin-bottom:8px}.tmm-vz{color:#8aa0b8;padding:10px 4px;line-height:1.5}",
      ".tmm-tab2{display:grid;grid-template-columns:1fr auto;gap:5px 10px;font-size:12px}.tmm-tab2 b{color:#f6e6bd}.tmm-big{font:700 22px Cinzel,Georgia,serif;color:#f6e6bd;margin:2px 0 6px}",
      ".tmm-cfg{display:grid;grid-template-columns:1fr 78px;gap:6px 10px;align-items:center}.tmm-cfg input{width:78px!important;margin:0!important;text-align:right}",
      ".tmm-vazio{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;text-align:center;max-width:360px;padding:16px 20px;background:rgba(10,26,43,.9);border:1px dashed #b98f47;border-radius:2px 18px 2px 18px;color:#c4d2e0;line-height:1.5;pointer-events:auto}",
      ".tmm-toast{position:absolute;top:60px;left:50%;transform:translateX(-50%);z-index:9;padding:8px 16px;background:linear-gradient(180deg,#1b4468,#0d2136);border:1px solid #d8b46a;border-radius:2px 12px 2px 12px;color:#f6e6bd;font-weight:600;animation:tmm-up .2s ease;box-shadow:0 6px 20px #000a}",
      "#tmm-nav{all:unset;box-sizing:border-box;cursor:pointer}",
      ".tmm-mb{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);z-index:4;display:none;align-items:center;gap:10px;padding:10px 16px;background:linear-gradient(180deg,rgba(18,48,77,.98),rgba(8,22,38,.98));border:1px solid #d8b46a;border-radius:2px 18px 2px 18px;box-shadow:0 14px 44px #000c;font-weight:600;color:#f6e6bd}.tmm-mb.on{display:flex}",
      ".tmm-bulk{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}.tmm-ck{accent-color:#d8b46a;width:15px;height:15px;flex:none;margin:0}",
      ".tmm-caixa{fill:rgba(216,180,106,.14);stroke:#f6e6bd;stroke-dasharray:5 4;stroke-width:1.5}.tmm-it.mul .tmm-pin{stroke:#fff;stroke-width:2.6}.tmm-it.mul .tmm-hit{stroke:rgba(246,230,189,.3)}",
      ".tmm-top select{max-width:220px;background:#06121f;color:#f6e6bd;border:1px solid #b98f47;border-radius:2px 10px 2px 10px;padding:6px 10px;font:700 12px Saira,sans-serif}",
      ".tmm-md{position:absolute;inset:0;z-index:20;background:rgba(3,10,18,.72);display:grid;place-items:center}.tmm-mc{width:min(420px,92%);padding:18px;background:linear-gradient(180deg,#12304d,#0a1c2e);border:1px solid #d8b46a;border-radius:2px 20px 2px 20px;box-shadow:0 18px 60px #000;animation:tmm-up2 .2s ease}@keyframes tmm-up2{from{opacity:0;transform:translateY(10px)}}",
      ".tmm-mc h4{margin:0 0 12px;font:700 13px Cinzel,Georgia,serif;letter-spacing:.16em;text-transform:uppercase;color:#f6e6bd}.tmm-mc p{margin:0 0 12px;line-height:1.5;color:#c4d2e0}.tmm-mc label{display:block;margin-bottom:10px;font-size:11px;color:#9db1c7}.tmm-mc input{display:block;width:100%;margin-top:4px}.tmm-mc .r{display:flex;gap:8px;justify-content:flex-end;margin-top:6px}",
      ".tmm-lg{transition:r .15s}.tmm-it:hover .tmm-lg{r:8}",
      "@media (max-width:900px){.tmm-side{width:260px}}",
      "@media (prefers-reduced-motion:reduce){#tmm *,.tmm-st *{animation:none!important;transition:none!important}}"
    ].join("\n"); document.head.appendChild(s);
  }
  function icone(d){ return '<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'; }
  function montar(){
    css();
    var r=E("div"); r.id="tmm"; el.raiz=r;
    r.innerHTML='<div class="tmm-top"><h2>Mapa<small id="tmm-st"></small></h2><select id="tmm-sel" title="Mapa"></select><button class="tmm-bt s p" id="tmm-new">Novo mapa</button><button class="tmm-bt s p" id="tmm-ren">Renomear</button><button class="tmm-bt s p" id="tmm-foco" title="Leva todos os jogadores para este mapa">Levar todos</button><button class="tmm-bt d p" id="tmm-del">Apagar mapa</button><button class="tmm-bt s p" id="tmm-fit" title="Enquadrar (F)">Enquadrar</button><button class="tmm-bt p" id="tmm-x">Fechar (M)</button></div>'+
      '<div class="tmm-main"><div class="tmm-vp" id="tmm-vp"><div class="tmm-st" id="tmm-s"><img alt="" draggable="false"></div><svg class="tmm-sv"></svg><div class="tmm-cl" id="tmm-cl"></div>'+
      '<div class="tmm-tools" id="tmm-tools"></div><div class="tmm-opt" id="tmm-opt"></div><div class="tmm-esc" id="tmm-esc"><div></div><span></span></div>'+
      '<div class="tmm-zoom"><button class="tmm-tl" id="tmm-zi">+</button><button class="tmm-tl" id="tmm-zo">−</button></div><div class="tmm-card" id="tmm-card"></div><div class="tmm-mb" id="tmm-mb"></div></div>'+
      '<div class="tmm-side"><div class="tmm-tabs" id="tmm-tabs"></div><div class="tmm-pn" id="tmm-pn"></div></div></div>'+
      '<input type="file" id="tmm-file" accept="image/*" hidden>';
    document.body.appendChild(r);
    el.vp=Q("tmm-vp"); el.st=Q("tmm-s"); imgEl=el.st.querySelector("img"); el.svg=el.vp.querySelector(".tmm-sv"); el.cl=Q("tmm-cl"); el.esc=Q("tmm-esc"); el.card=Q("tmm-card"); el.pn=Q("tmm-pn"); el.opt=Q("tmm-opt");
    Q("tmm-x").onclick=fechar; Q("tmm-fit").onclick=ajustar;
    Q("tmm-zi").onclick=function(){ var b=vp(); zoomEm(b.left+b.width/2,b.top+b.height/2,1.35); };
    Q("tmm-zo").onclick=function(){ var b=vp(); zoomEm(b.left+b.width/2,b.top+b.height/2,1/1.35); };
    Q("tmm-sel").onchange=function(){ trocarMapa(Q("tmm-sel").value); };
    Q("tmm-new").onclick=function(){ if(online()&&!souMestre()){ aviso("Só o mestre adiciona mapas à mesa."); return; } Q("tmm-file").click(); };
    Q("tmm-file").onchange=function(e){
      var f=e.target.files[0]; e.target.value=""; if(!f) return;
      lerArquivo(f,function(url){ modal("Novo mapa",[["nome","Nome do mapa",f.name.replace(/\.[^.]+$/,"").slice(0,40)],["km","Largura do mapa em km (de ponta a ponta)","1000"]],function(v){ novoMapa(url,String(v.nome||"Novo mapa").trim().slice(0,40)||"Novo mapa",parseFloat(String(v.km).replace(",","."))||1000); }); });
    };
    Q("tmm-ren").onclick=function(){ var d=defMapa(); if(d.base){ aviso("O mapa padrão não pode ser renomeado."); return; }
      modal("Renomear mapa",[["nome","Nome",d.nome]],function(v){ var nm=String(v.nome||"").trim().slice(0,40); if(!nm) return;
        if(online()){ M.comp.mapas[d.id].nome=nm; cli().mapa({k:"op",op:{a:"mapaMod",id:d.id,nome:nm}}); } else { M.loc.mapas[d.id].nome=nm; salvaLoc(); } seletor(); }); };
    Q("tmm-foco").onclick=function(){ cli().mapa({k:"foco",mapa:M.mapaId}); aviso("Jogadores levados para: "+defMapa().nome); };
    Q("tmm-del").onclick=function(){ var d=defMapa(); if(d.base) return;
      modal("Apagar mapa",[],function(){ if(online()){ cli().mapa({k:"op",op:{a:"mapaDel",id:d.id}}); delete M.comp.mapas[d.id]; } else { delete M.loc.mapas[d.id]; idbGravar(d.id,null); salvaLoc(); setPriv(priv().filter(function(i){ return i.mapa!==d.id; })); } trocarMapa("terra-mar"); },"Apagar \""+d.nome+"\" e todos os pins, trilhas e marcas dele? Isso não pode ser desfeito.","Apagar"); };
    var t=Q("tmm-tools"); FERR.forEach(function(f,i){
      var b=E("button","tmm-tl"); b.dataset.f=f[0]; b.title=f[1]+"  ["+(i+1)+"]"; b.innerHTML=icone(f[2])+"<kbd>"+(i+1)+"</kbd>"; b.onclick=function(){ ferr(f[0]); }; t.appendChild(b);
    });
    var tb=Q("tmm-tabs"); [["ir","Ir para"],["cam","Camadas"],["via","Viagem"],["mesa","Mesa"]].forEach(function(a){
      var b=E("button","tmm-tab",a[1]); b.dataset.a=a[0]; b.onclick=function(){ M.aba=a[0]; painel(); }; tb.appendChild(b);
    });
    ligaEventos(); barra();
    el.vp.addEventListener("dragover",function(e){ e.preventDefault(); });
    el.vp.addEventListener("drop",function(e){ e.preventDefault(); if(e.dataTransfer.files[0] && !(online()&&!souMestre())) Q("tmm-file").onchange({target:{files:[e.dataTransfer.files[0]],value:""}}); });
  }
  function seletor(){
    var sel=Q("tmm-sel"); if(!sel) return;
    var l=mapasLista(); sel.innerHTML=l.map(function(m){ return '<option value="'+esc(m.id)+'">'+esc(m.nome)+'</option>'; }).join("");
    if(!l.some(function(m){return m.id===M.mapaId;})) M.mapaId="terra-mar";
    sel.value=M.mapaId;
    var d=defMapa(), mest=souMestre()||!online();
    Q("tmm-new").style.display=(online()&&!souMestre())?"none":""; Q("tmm-ren").style.display=(mest&&!d.base)?"":"none";
    Q("tmm-del").style.display=(mest&&!d.base)?"":"none"; Q("tmm-foco").style.display=(online()&&souMestre()&&l.length>1)?"":"none";
    sel.style.display=l.length>1||mest?"":"none";
  }
  // janela de perguntas (prompt() não existe no Electron)
  function modal(titulo,campos,ok,texto,rotuloOk){
    var o=E("div","tmm-md"), c=E("div","tmm-mc"); o.appendChild(c); c.appendChild(E("h4",null,titulo));
    if(texto) c.appendChild(E("p",null,texto));
    var ins={}; campos.forEach(function(f){ var l=E("label",null,f[1]), i=E("input"); i.type="text"; i.value=f[2]||""; l.appendChild(i); c.appendChild(l); ins[f[0]]=i; });
    var b=E("div","r"), a=E("button","tmm-bt"+(rotuloOk?" d":""),rotuloOk||"OK"), x=E("button","tmm-bt s","Cancelar"); b.appendChild(x); b.appendChild(a); c.appendChild(b);
    var fecha=function(){ o.remove(); }, ent=function(){ var v={}; for(var k in ins) v[k]=ins[k].value; fecha(); ok(v); };
    a.onclick=ent; x.onclick=fecha; o.onclick=function(e){ if(e.target===o) fecha(); };
    c.onkeydown=function(e){ e.stopPropagation(); if(e.key==="Enter") ent(); else if(e.key==="Escape") fecha(); };
    el.raiz.appendChild(o); var p=c.querySelector("input"); if(p){ p.focus(); p.select(); } else a.focus();
  }
  function barra(){
    [].forEach.call(Q("tmm-tools").children,function(b){ b.classList.toggle("on",b.dataset.f===M.ferr); b.classList.toggle("x",b.dataset.f==="grupo"&&online()&&!souMestre()); });
    var o=el.opt, h=[], f=M.ferr;
    var visSel=function(){ return '<label><b>Quem vê</b><select id="tmm-vis"><option value="priv">Só eu</option>'+(online()?'<option value="grupo">Grupo</option>':"")+(souMestre()?'<option value="mestre">Só o mestre</option>':"")+'</select></label>'; };
    if(f==="mover") h.push("<b>Mover</b> arraste para andar · roda do mouse dá zoom · clique num pin para ver · segurar o clique faz um <b>ping</b> para todos");
    if(f==="pin"){ h.push("<b>Tipo</b>"); Object.keys(CATS).forEach(function(k){ h.push('<button class="tmm-ch'+(M.cat===k?" on":"")+'" data-cat="'+k+'"><i style="background:'+CATS[k].c+'"></i>'+CATS[k].n+"</button>"); }); h.push(visSel()); }
    if(f==="trilha"||f==="livre"||f==="area"||f==="texto"){ h.push("<b>Cor</b>"); CORES.forEach(function(c){ h.push('<button class="tmm-sw'+(M.cor===c?" on":"")+'" data-cor="'+c+'" style="background:'+c+'"></button>'); }); h.push(visSel()); if(f==="trilha"||f==="area") h.push("<span>clique nos pontos · duplo clique termina</span>"); }
    if(f==="regua") h.push("<b>Régua</b> clique nos pontos · duplo clique termina · Esc limpa");
    if(f==="quero") h.push("<b>Quero ir aqui</b> clique para marcar seu destino (todos veem sua bandeira) · clique de novo para tirar");
    if(f==="grupo"){ h.push("<b>O grupo está aqui</b> clique no mapa"); h.push('<label><b>Viagem</b><select id="tmm-modo">'+Object.keys(MODOS).map(function(k){return '<option value="'+k+'">'+MODOS[k].n+"</option>";}).join("")+'</select></label><label><input type="checkbox" id="tmm-reg"> registrar no diário</label>'); }
    o.innerHTML=h.join(" ");
    var vs=Q("tmm-vis"); if(vs){ if(!online()&&M.vis!=="priv") M.vis="priv"; if(M.vis==="mestre"&&!souMestre()) M.vis="grupo"; vs.value=M.vis; vs.onchange=function(){ M.vis=vs.value; }; }
    var md=Q("tmm-modo"); if(md){ md.value=M.modo; md.onchange=function(){ M.modo=md.value; }; }
    var rg=Q("tmm-reg"); if(rg){ rg.checked=M.registrar; rg.onchange=function(){ M.registrar=rg.checked; }; }
    [].forEach.call(o.querySelectorAll("[data-cat]"),function(b){ b.onclick=function(){ M.cat=b.dataset.cat; barra(); }; });
    [].forEach.call(o.querySelectorAll("[data-cor]"),function(b){ b.onclick=function(){ M.cor=b.dataset.cor; barra(); }; });
  }
  // ---------- seleção múltipla e limpeza em massa ----------
  function nMulti(){ return Object.keys(M.multi).length; }
  function editaveis(){ return todos().filter(function(i){ return visivelItem(i)&&podeEditar(i); }); }
  function multiMudou(){ M.sel=null; barraMulti(); cartao(); painel(); draw(); }
  function alterna(id){ if(M.multi[id]) delete M.multi[id]; else { var i=achar(id); if(i&&podeEditar(i)) M.multi[id]=true; } multiMudou(); }
  function limpaMulti(){ M.multi={}; multiMudou(); }
  function barraMulti(){
    var b=Q("tmm-mb"); if(!b) return; var n=nMulti();
    b.classList.toggle("on",n>0);
    if(!n){ b.innerHTML=""; return; }
    b.innerHTML='<span>'+n+(n===1?" item selecionado":" itens selecionados")+'</span><button class="tmm-bt d p" id="tmb-del">Apagar</button><button class="tmm-bt s p" id="tmb-x">Limpar seleção</button>';
    Q("tmb-del").onclick=function(){ apagarSel(); }; Q("tmb-x").onclick=limpaMulti;
  }
  function apagarVarios(ids){
    var pv={}, comp=[];
    ids.forEach(function(id){ var it=achar(id); if(!it||!podeEditar(it)) return; if(it.vis==="priv") pv[id]=1; else comp.push(id); });
    if(Object.keys(pv).length) setPriv(priv().filter(function(x){ return !pv[x.id]; }));
    comp.forEach(function(id){ delete M.comp.itens[id]; if(online()) cli().mapa({k:"op",op:{a:"del",id:id}}); });
    ids.forEach(function(id){ delete M.multi[id]; if(M.sel===id) M.sel=null; });
    barraMulti(); cartao(); painel(); draw();
    aviso(ids.length+(ids.length===1?" item apagado.":" itens apagados."));
  }
  function apagarSel(){
    var ids=Object.keys(M.multi); if(!ids.length) return;
    modal("Apagar selecionados",[],function(){ apagarVarios(ids); },"Apagar "+ids.length+(ids.length===1?" item":" itens")+" do mapa? Isso não pode ser desfeito.","Apagar");
  }
  function apagarTudo(escopo){
    var meuid=meuId(), ids=todos().filter(function(i){ return i.vis!=="base" && podeEditar(i) && (escopo==="todos" || i.vis==="priv" || (i.de&&i.de.id===meuid)); }).map(function(i){return i.id;});
    if(!ids.length){ aviso("Nada para apagar neste mapa."); return; }
    modal("Apagar em massa",[],function(){ apagarVarios(ids); },"Apagar "+ids.length+(ids.length===1?" item":" itens")+(escopo==="todos"?" (de todos)":" seus")+" do mapa \""+defMapa().nome+"\"? Isso não pode ser desfeito.","Apagar tudo");
  }
  function resetKm(){
    var d=defMapa();
    if(d.base){
      if(online()){ if(souMestre()){ delete M.comp.mapas["terra-mar"]; cli().mapa({k:"op",op:{a:"mapaMod",id:"terra-mar",kmLargura:0}}); } }
      else { delete M.loc.mapas["terra-mar"]; salvaLoc(); }
    } else salvaKm(d.km0||1000);
  }
  function restaurarPadrao(){
    modal("Restaurar padrão do mapa",[],function(){
      M.filtro={}; M.busca=""; M.cat="cidade"; M.cor=CORES[0]; M.vis="grupo"; M.modo="pe"; M.registrar=true; M.regua=null; M.rasc=null; M.multi={}; M.sel=null;
      M.cfgLocal=null; try{ localStorage.removeItem("tmm:cfg"); }catch(e){}
      if(online()&&souMestre()){ M.comp.cfg={}; cli().mapa({k:"op",op:{a:"cfg",cfg:{}}}); }
      resetKm(); ferr("mover"); seletor(); barraMulti(); cartao(); ajustar(); painel(); draw();
      aviso("Mapa restaurado ao padrão.");
    },"Volta ao padrão: escala (km do mapa e km por seta), tempos de viagem, camadas visíveis, opções das ferramentas e enquadramento. Seus pins, trilhas e marcas NÃO são apagados.","Restaurar");
  }
  function cartao(foco){
    var it=M.sel&&!nMulti()&&achar(M.sel), c=el.card; if(!it){ c.classList.remove("on"); c.innerHTML=""; return; }
    var ed=podeEditar(it), h=[];
    h.push('<h4><span>'+({pin:"Pin",trilha:"Trilha",livre:"Traço",area:"Área",texto:"Texto"})[it.tipo]+(it.vis==="base"?"":(it.de&&it.vis!=="priv"?" · "+esc(it.de.nome):" · só seu"))+'</span><span>'+({priv:"Só eu",grupo:"Grupo",mestre:"Só o mestre",base:"Lugar do mapa"})[it.vis]+'</span></h4>');
    h.push('<div class="r"><input type="text" id="tmc-n" maxlength="60" placeholder="Nome" value="'+esc(it.nome)+'"'+(ed?"":" disabled")+'>');
    if(it.tipo==="pin") h.push('<select id="tmc-c"'+(ed?"":" disabled")+'>'+Object.keys(CATS).map(function(k){return '<option value="'+k+'"'+(it.cat===k?" selected":"")+">"+CATS[k].n+"</option>";}).join("")+"</select>");
    h.push("</div>");
    if(it.tipo!=="texto") h.push('<textarea id="tmc-t" maxlength="600" placeholder="Anotação"'+(ed?"":" disabled")+'>'+esc(it.nota)+'</textarea>');
    h.push('<div class="r">');
    if(ed){
      h.push('<select id="tmc-v"><option value="priv"'+(it.vis==="priv"?" selected":"")+">Só eu</option>"+(online()?'<option value="grupo"'+(it.vis==="grupo"?" selected":"")+">Grupo</option>":"")+(souMestre()?'<option value="mestre"'+(it.vis==="mestre"?" selected":"")+">Só o mestre</option>":"")+"</select>");
      if(it.tipo!=="pin") CORES.forEach(function(k){ h.push('<button class="tmm-sw'+(it.cor===k?" on":"")+'" data-c2="'+k+'" style="background:'+k+'"></button>'); });
    }
    if(it.pts){ var km=0; for(var i=1;i<it.pts.length;i++) km+=kmDePx(dist(it.pts[i-1],it.pts[i])); h.push("<small>"+fmtKm(km)+" · a pé "+fmtH(horasDe(km,"pe"))+"</small>"); }
    h.push('<span style="flex:1"></span><button class="tmm-bt s p" id="tmc-go">Ir</button>'+(ed?'<button class="tmm-bt d p" id="tmc-del">Apagar</button>':"")+'<button class="tmm-bt s p" id="tmc-x">Fechar</button></div>');
    c.innerHTML=h.join(""); c.classList.add("on");
    var n=Q("tmc-n"), t=Q("tmc-t"), tm=null, id=it.id;
    var salva=function(campos){ clearTimeout(tm); tm=setTimeout(function(){ editarItem(id,campos); },350); };
    if(n){ n.oninput=function(){ salva({nome:n.value}); }; n.onkeydown=function(e){ if(e.key==="Enter") n.blur(); }; if(foco&&ed){ n.focus(); n.select(); } }
    if(t) t.oninput=function(){ salva({nota:t.value}); };
    var cc=Q("tmc-c"); if(cc) cc.onchange=function(){ editarItem(id,{cat:cc.value,cor:CATS[cc.value].c}); };
    var vv=Q("tmc-v"); if(vv) vv.onchange=function(){ editarItem(id,{vis:vv.value}); };
    [].forEach.call(c.querySelectorAll("[data-c2]"),function(b){ b.onclick=function(){ editarItem(id,{cor:b.dataset.c2}); }; });
    Q("tmc-go").onclick=function(){ var p=pontoDe(it); irPara(p[0],p[1]); };
    var d=Q("tmc-del"); if(d) d.onclick=function(){ apagarItem(id); };
    Q("tmc-x").onclick=function(){ M.sel=null; draw(); painel(); cartao(); };
  }

  // painéis laterais
  function painel(){
    if(!M.aberto||!el.pn) return;
    var ativo=document.activeElement; if(ativo&&el.pn.contains(ativo)&&ativo.tagName==="INPUT"&&(ativo.type==="number"||ativo.type==="text")&&ativo.id!=="tmm-busca") return;   // não atropela quem está digitando nas configurações
    [].forEach.call(Q("tmm-tabs").children,function(b){ b.classList.toggle("on",b.dataset.a===M.aba); });
    var st=Q("tmm-st"); st.textContent=online()?(souMestre()?"mestre · mesa online":"mesa online"):"offline · só neste aparelho";
    var h=[], P=el.pn;
    if(M.aba==="ir"){
      var busca=(M.busca||"").toLowerCase(), l=todos().filter(function(i){ return rot(i).toLowerCase().indexOf(busca)>=0 && visivelItem(i); });
      l.sort(function(a,b){ return (a.cat||"z").localeCompare(b.cat||"z")||(a.nome||"").localeCompare(b.nome||"","pt-BR"); });
      h.push('<input type="text" id="tmm-busca" placeholder="Buscar lugar..." value="'+esc(M.busca)+'">');
      var ed=l.filter(function(i){ return podeEditar(i); });
      if(ed.length){ var nm=nMulti(); h.push('<div class="tmm-bulk"><button class="tmm-bt s p" id="tmv-all">Selecionar todos ('+ed.length+')</button>'+(nm?'<button class="tmm-bt d p" id="tmv-delsel">Apagar selecionados ('+nm+')</button><button class="tmm-bt s p" id="tmv-none">Limpar</button>':"")+"</div>"); }
      if(grupo()) h.push('<div class="tmm-li" data-go="grupo"><i style="background:#f6e6bd"></i><span>O grupo está aqui</span><em>ir</em></div>');
      var cat=null;
      l.forEach(function(i){
        var k=i.tipo==="pin"?i.cat:"_"+i.tipo; if(k!==cat){ cat=k; h.push("<h5>"+(CATS[k]?CATS[k].n:({_trilha:"Trilhas",_livre:"Traços",_area:"Áreas",_texto:"Textos"})[k]||"Outros")+"</h5>"); }
        h.push('<div class="tmm-li'+(M.sel===i.id?" on":"")+'" data-id="'+i.id+'">'+(podeEditar(i)?'<input type="checkbox" class="tmm-ck" data-ck="'+i.id+'"'+(M.multi[i.id]?" checked":"")+'>':"")+'<i style="background:'+(i.cor||"#d8b46a")+'"></i><span>'+esc(rot(i))+"</span><em>"+(({priv:"só eu",mestre:"mestre"})[i.vis]||"")+"</em></div>");
      });
      if(!l.length) h.push('<div class="tmm-vz">Nenhum lugar marcado'+(busca?" com esse nome":" ainda")+'.<br>Use o <b>Pin</b> (tecla 2) e clique no mapa. '+(online()?"Pins do grupo aparecem para todos.":"Offline, os pins ficam salvos na sua ficha.")+"</div>");
    }
    if(M.aba==="cam"){
      h.push("<h5>Mostrar no mapa</h5>");
      var cf=function(k,t,c){ h.push('<label class="tmm-li"><input type="checkbox" data-f="'+k+'"'+(M.filtro[k]===false?"":" checked")+'><i style="background:'+(c||"#8aa0b8")+'"></i><span>'+t+"</span></label>"); };
      Object.keys(CATS).forEach(function(k){ cf("c_"+k,CATS[k].n+"s",CATS[k].c); });
      cf("t_trilha","Trilhas"); cf("t_livre","Traços livres"); cf("t_area","Áreas"); cf("lugares","Lugares do mapa","#d8b46a"); cf("priv","Meus itens privados"); if(souMestre()) cf("secreto","Itens só do mestre","#c0364b");
      cf("grupo","Marcador do grupo","#f6e6bd"); cf("diario","Rota percorrida","#6fd6a0"); cf("quero","Destinos desejados","#4fb4e8");
      h.push("<h5>Limpeza deste mapa</h5><div class=\"tmm-bulk\"><button class=\"tmm-bt s p\" id=\"tmv-atm\">Apagar tudo que é meu</button>"+(souMestre()?'<button class="tmm-bt d p" id="tmv-atg">Apagar tudo (de todos)</button>':"")+'</div><div class="tmm-vz">Para apagar só alguns: use a ferramenta <b>Selecionar</b> (tecla S) e arraste um retângulo, ou Ctrl/Shift+clique nos itens.</div>');
    }
    if(M.aba==="via"){
      var c=cfg(), rg=M.regua;
      h.push("<h5>Régua</h5>");
      if(rg&&rg.pts.length>=2){
        var km=0; for(var i=1;i<rg.pts.length;i++) km+=kmDePx(dist(rg.pts[i-1],rg.pts[i]));
        h.push('<div class="tmm-big">'+fmtKm(km)+'</div><div class="tmm-tab2">');
        Object.keys(MODOS).forEach(function(m){ h.push("<span>"+MODOS[m].n+"</span><b>"+fmtH(horasDe(km,m))+"</b>"); });
        h.push("</div><small style='color:#8aa0b8'>1 seta ≈ "+c.kmSeta+" km · dia de viagem = "+c.hDia+" h</small>");
        h.push('<div style="display:flex;gap:6px;margin-top:9px;flex-wrap:wrap"><button class="tmm-bt p" id="tmv-tr">Virar trilha</button><button class="tmm-bt s p" id="tmv-lp">Limpar</button>'+(souMestre()||!online()?'<button class="tmm-bt s p" id="tmv-cal">Calibrar escala</button>':"")+"</div>");
      } else h.push('<div class="tmm-vz">Escolha a <b>Régua</b> (tecla 7) e clique pontos no mapa para medir distância e tempo de viagem.</div>');
      h.push("<h5>Diário de viagem do grupo</h5>");
      var dd=diario(), tk=0, th=0; dd.forEach(function(d){ tk+=d.km; th+=d.h; });
      if(grupo()){ h.push('<div class="tmm-tab2"><span>Percorrido</span><b>'+fmtKm(tk)+"</b><span>Tempo de viagem</span><b>"+fmtH(th)+"</b><span>Trechos</span><b>"+dd.length+"</b></div>");
        dd.slice(-8).reverse().forEach(function(d){ h.push('<div class="tmm-li" data-p="'+d.para[0]+","+d.para[1]+'"><i style="background:#6fd6a0"></i><span>'+fmtKm(d.km)+" · "+fmtH(d.h)+"</span><em>"+MODOS[d.modo].n.toLowerCase()+"</em></div>"); });
        if(souMestre()||!online()) h.push('<button class="tmm-bt s p" id="tmv-ld" style="margin-top:8px">Limpar diário</button>');
      } else h.push('<div class="tmm-vz">'+(souMestre()||!online()?"Use a ferramenta <b>O grupo está aqui</b> (tecla 9) para posicionar o grupo. Ao mover, a viagem é registrada.":"O mestre ainda não posicionou o grupo.")+"</div>");
      if(souMestre()||!online()){
        h.push("<h5>Escala e tempos</h5><div class=\"tmm-cfg\">");
        [["kmLargura","km de ponta a ponta deste mapa"],["kmSeta","km por seta (quadrado)"],["hDia","horas de viagem por dia"],["fPe","h por seta · a pé"],["fCarroca","h por seta · carroça"],["fVoo","h por seta · voando"]].forEach(function(f){
          h.push("<span>"+f[1]+'</span><input type="number" min="0.1" step="any" data-cfg="'+f[0]+'" value="'+c[f[0]]+'">'); });
        h.push("</div>");
      }
      h.push('<h5>Restaurar</h5><button class="tmm-bt s p" id="tmv-reset">Restaurar padrão do mapa</button><div class="tmm-vz">Volta escalas, tempos, camadas e enquadramento ao padrão. Não apaga pins nem marcas.</div>');
    }
    if(M.aba==="mesa"){
      h.push("<h5>Quem quer ir aonde</h5>"); var qs=Object.keys(queros());
      if(!qs.length) h.push('<div class="tmm-vz">Ninguém marcou destino. Use <b>Quero ir aqui</b> (tecla 8).</div>');
      qs.forEach(function(id){ var q=M.quero[id], t="";
        if(grupo()){ var km=kmDePx(dist([grupo().x,grupo().y],[q.x,q.y])); t=fmtKm(km)+" · a pé "+fmtH(horasDe(km,"pe")); }
        h.push('<div class="tmm-li" data-p="'+q.x+","+q.y+'"><i style="background:'+corDe(id)+'"></i><span>'+esc(nomeDe(id))+"</span><em>"+t+"</em></div>"); });
      if(queros()[meuId()]) h.push('<button class="tmm-bt s p" id="tmv-qn" style="margin-top:8px">Tirar meu destino</button>');
      h.push("<h5>Na mesa agora</h5>");
      var c2=cli(), pes=online()&&c2.pessoas?c2.pessoas.filter(function(p){return p.online;}):[];
      if(!pes.length) h.push('<div class="tmm-vz">'+(online()?"Só você por aqui.":"Você está offline: pins, trilhas e marcas ficam salvos na sua ficha. Conecte-se à mesa para compartilhar e ver os colegas em tempo real.")+"</div>");
      pes.forEach(function(p){ h.push('<div class="tmm-li"><i style="background:'+corDe(p.id)+'"></i><span>'+esc(p.nome)+"</span><em>"+(M.cur[p.id]&&Date.now()-M.cur[p.id].t<5000?"no mapa":"")+"</em></div>"); });
      h.push('<div class="tmm-vz" style="padding-top:12px">Segure o clique (ou Shift+clique) em qualquer lugar para fazer um <b>ping</b> que todos veem.</div>');
    }
    P.innerHTML=h.join("");
    // ligações
    [].forEach.call(P.querySelectorAll("[data-ck]"),function(n){ n.onclick=function(e){ e.stopPropagation(); }; n.onchange=function(){ alterna(n.dataset.ck); }; });
    var ba=Q("tmv-all"); if(ba) ba.onclick=function(){ editaveis().filter(function(i){ return rot(i).toLowerCase().indexOf((M.busca||"").toLowerCase())>=0; }).forEach(function(i){ M.multi[i.id]=true; }); multiMudou(); };
    var bd=Q("tmv-delsel"); if(bd) bd.onclick=apagarSel; var bn=Q("tmv-none"); if(bn) bn.onclick=limpaMulti;
    var rp=Q("tmv-reset"); if(rp) rp.onclick=restaurarPadrao;
    var at=Q("tmv-atm"); if(at) at.onclick=function(){ apagarTudo("meus"); }; var atg=Q("tmv-atg"); if(atg) atg.onclick=function(){ apagarTudo("todos"); };
    var b=Q("tmm-busca"); if(b) b.oninput=function(){ M.busca=b.value; var pos=b.selectionStart; painel(); var nb=Q("tmm-busca"); nb.focus(); nb.setSelectionRange(pos,pos); };
    [].forEach.call(P.querySelectorAll("[data-id]"),function(n){ n.onclick=function(){ var it=achar(n.dataset.id); if(!it) return; M.sel=it.id; var p=pontoDe(it); irPara(p[0],p[1],it.tipo==="pin"?Math.max(M.k,0.6):0); painel(); cartao(); }; });
    [].forEach.call(P.querySelectorAll("[data-go=grupo]"),function(n){ n.onclick=function(){ irPara(grupo().x,grupo().y); }; });
    [].forEach.call(P.querySelectorAll("[data-p]"),function(n){ n.onclick=function(){ var p=n.dataset.p.split(",").map(Number); irPara(p[0],p[1]); }; });
    [].forEach.call(P.querySelectorAll("[data-f]"),function(n){ n.onchange=function(){ M.filtro[n.dataset.f]=n.checked; draw(); painel(); }; });
    var tr=Q("tmv-tr"); if(tr) tr.onclick=function(){ var pts=M.regua.pts.slice(); M.regua=null; criarItem({tipo:"trilha",pts:pts,cor:M.cor,nome:"Rota",nota:"",vis:M.vis}); };
    var lp=Q("tmv-lp"); if(lp) lp.onclick=function(){ M.regua=null; painel(); draw(); };
    var ca=Q("tmv-cal"); if(ca) ca.onclick=function(){
      var km=0; for(var i=1;i<M.regua.pts.length;i++) km+=dist(M.regua.pts[i-1],M.regua.pts[i]);
      modal("Calibrar escala",[["km","Quantos km tem esse trecho da régua?","100"]],function(v){
        var real=parseFloat(String(v.km).replace(",",".")); if(real>0&&km>0) salvaKm(Math.round(real/(km/M.W)*10)/10);
      });
    };
    var ld=Q("tmv-ld"); if(ld) ld.onclick=function(){ if(online()) cli().mapa({k:"op",op:{a:"limparDiario",mapa:M.mapaId}}); else { M.loc.diarios[M.mapaId]=[]; salvaLoc(); } draw(); painel(); };
    var qn=Q("tmv-qn"); if(qn) qn.onclick=function(){ delete M.quero[meuId()]; if(online()) cli().mapa({k:"quero",x:null}); draw(); painel(); };
    [].forEach.call(P.querySelectorAll("[data-cfg]"),function(n){ n.onchange=function(){ var v=parseFloat(n.value); if(n.dataset.cfg==="kmLargura"){ if(v>0) salvaKm(v); return; } var o={}; o[n.dataset.cfg]=v>0?v:PADRAO[n.dataset.cfg]; salvaCfg(o); }; });
  }
  function salvaKm(km){
    var d=defMapa();
    if(online()){ if(!souMestre()) return; M.comp.mapas[d.id]=Object.assign({},M.comp.mapas[d.id]||{id:d.id,nome:d.nome,img:d.img||null},{kmLargura:km}); cli().mapa({k:"op",op:{a:"mapaMod",id:d.id,kmLargura:km}}); }
    else { M.loc.mapas[d.id]=Object.assign({},M.loc.mapas[d.id]||{id:d.id,nome:d.nome,img:null},{kmLargura:km}); salvaLoc(); }
    draw(); painel();
  }
  function salvaCfg(parc){
    var n=Object.assign({},cfg(),parc); delete n.kmLargura;
    if(online()&&souMestre()){ M.comp.cfg=n; cli().mapa({k:"op",op:{a:"cfg",cfg:n}}); }
    else { M.cfgLocal=n; try{ localStorage.setItem("tmm:cfg",JSON.stringify(n)); }catch(e){} }
    draw(); painel();
  }

  // ---------- abrir / fechar / botão na barra lateral ----------
  function abrir(){
    if(!el.raiz) montar();
    M.aberto=true; el.raiz.classList.add("on"); if(!M._lc) M._lc=requestAnimationFrame(loopCursores);
    if(online()&&!M.sinc) cli().mapa({k:"pedir"});
    seletor(); resolverImagem(); barra(); painel(); cartao();
    requestAnimationFrame(function(){ ajustar(); desenha(); });
    el.vp.style.cursor="grab";
  }
  function fechar(){ if(!el.raiz) return; M.aberto=false; el.raiz.classList.remove("on"); }
  function botaoNav(){
    if(Q("tmm-nav")) return;
    var alvo=null, w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT), n;
    while((n=w.nextNode())){ if(/^\s*Opções\s*$/.test(n.nodeValue)){ alvo=n.parentElement.closest("button"); break; } }
    if(!alvo||!alvo.parentElement) return;
    var b=alvo.cloneNode(true); b.id="tmm-nav"; b.removeAttribute("aria-label");
    var tn=document.createTreeWalker(b,NodeFilter.SHOW_TEXT), t; while((t=tn.nextNode())){ if(/Opções/.test(t.nodeValue)){ t.nodeValue="Mapa"; break; } }
    var svg=b.querySelector("svg"); if(svg){ svg.setAttribute("viewBox","0 0 26 26"); svg.innerHTML='<path d="M3 6l6-2 8 3 6-2v15l-6 2-8-3-6 2z" fill="url(#pgBL)"/><path d="M9 4v15M17 7v15" stroke="#fff" stroke-opacity=".6" stroke-width="1.2" fill="none"/>'; }
    b.title="Mapa de Terra-Mar (M)"; b.onclick=function(e){ e.preventDefault(); e.stopPropagation(); abrir(); };
    alvo.parentElement.appendChild(b);
  }
  function iniciar(){
    ligaTeclas();
    try{ var s=localStorage.getItem("tmm:cfg"); if(s){ M.cfgLocal=JSON.parse(s); if(M.cfgLocal&&M.cfgLocal.kmSeta===5){ M.cfgLocal=null; localStorage.removeItem("tmm:cfg"); } } }catch(e){}
    try{ var l=JSON.parse(localStorage.getItem("tmm:loc")||"null"); if(l&&l.mapas) M.loc={mapas:l.mapas||{},grupos:l.grupos||{},diarios:l.diarios||{}}; }catch(e){}
    try{ var a=localStorage.getItem("tmm:ativo"); if(a) M.mapaId=a; }catch(e){}
    var n=0, t=setInterval(function(){
      if(!inst()||!inst().state){ if(++n>200) clearInterval(t); return; }
      if(!inst().state.titulo&&!inst().state.portal) botaoNav();
    },600);
    // reaproveita o gancho do cliente para saber quando a conexão muda
    var ult="";
    setInterval(function(){ var c=cli(); var s=c?c.estado+"|"+c.papel+"|"+c.id:""; if(s!==ult){ ult=s; MAPA.aoConexao(); } },700);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",iniciar); else iniciar();
})(typeof window!=="undefined" ? window : globalThis);
