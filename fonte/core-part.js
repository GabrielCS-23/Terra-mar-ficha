/* Terra-Mar · modo online (cliente) · protocolo v2.
 * Sincroniza por campo: compara a ficha com o que já foi enviado e manda só o que mudou.
 * Jogador: sua própria ficha. Mestre: a ficha do jogador que abriu. */
(function(root){
  "use strict";
  var PROTO = 2;
  var LOCAIS = ["heroes","heroiAtual","night","tema","volMusica","uiZoom","mapaPriv"];   // preferências deste aparelho: nunca viajam
  var TAT = ["mapaImg","mapaZoom","mapaGrade","mapaRot","mapaX","mapaY","tokens","fog","fogOn","tReg"];   // mesa tática: quando o mestre compartilha, vem dele e não da ficha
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
  function recargaDeHab(op){ return !!op && !op.d && Array.isArray(op.p) && op.p.length===3 && op.p[0]==="habs" && typeof op.p[1]==="number" && (op.p[2]==="cd" || op.p[2]==="cdd") && typeof op.v==="number"; }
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
        for(k in s){
          if(k in c) continue;
          if(ph && ehRef(s[k]) && ph.get(chave(p.concat(k)))===s[k].slice(3)) continue;     // imagem ainda baixando: não é uma exclusão
          ops.push({ p:p.concat(k), d:1 });
        }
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
    function canon(v){ if(Array.isArray(v)) return v.map(canon); if(v && typeof v==='object'){ var o={}; Object.keys(v).sort().forEach(function(k){ o[k]=canon(v[k]); }); return o; } return v; }
    function igual(a,b){ return JSON.stringify(canon(a))===JSON.stringify(canon(b)); }
    function movimentoProprio(pk){
      var d = C.tatica.d; if(!d || !pk) return null;
      var a = JSON.parse(JSON.stringify(d)), b = JSON.parse(JSON.stringify(pk));
      var ta = a.tokens||[], tb = b.tokens||[]; delete a.tokens; delete b.tokens;
      if(!igual(a,b) || ta.length!==tb.length) return null;
      var ach = null;
      for(var i=0;i<ta.length;i++){
        if(igual(ta[i],tb[i])) continue;
        if(ach) return null;
        var u = ta[i], v = tb[i]; if(u.id!==v.id || !u.dono || u.dono!==C.id) return null;
        var u2 = Object.assign({}, u), v2 = Object.assign({}, v); delete u2.x; delete u2.y; delete v2.x; delete v2.y;
        if(!igual(u2,v2)) return null;
        ach = { id:v.id, x:v.x, y:v.y };
      }
      return ach;
    }
    function guardaTatica(){
      tP = null;
      if(!C.tatica.on || C.papel!=="jogador" || aplicandoT) return;
      var pk = packTat(); if(!pk || igual(pk, C.tatica.d)) return;
      // mover o próprio token é permitido (o servidor confere a permissão); o resto volta ao que o mestre mandou
      var mv = movimentoProprio(pk);
      if(mv){ mandar({ t:"tatica", k:"mover", id:mv.id, x:mv.x, y:mv.y }); return; }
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
      ph.forEach(function(_, k){ var p=k.split(SEP).map(function(x){ return /^\d+$/.test(x)?+x:x; }); var gv=getIn(cur,p); if(gv!==null && gv!==undefined) ph.delete(k); });
      if(C.travada && C.papel==="jogador"){
        // travada: só passam as recargas de habilidade (o relógio do mestre continua valendo no combate)
        var livres = ops.filter(recargaDeHab), presas = ops.filter(function(op){ return !recargaDeHab(op); });
        if(presas.length){ var base = clone(S); livres.forEach(function(op){ setOp(base, op); }); aplicarPacote(base); aviso("Ficha travada pelo mestre: a alteração foi desfeita."); }
        if(!livres.length) return;
        ops = livres;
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
      if(m.t==="erro"){
        C.erro = m.msg || "Erro."; if(C.estado!=="online") quer=false; log("erro: "+C.erro);
        if(C.estado==="online"){ try{ root.__terramarMusica && root.__terramarMusica.aoErro(C.erro); root.__terramarAviso && root.__terramarAviso(C.erro); }catch(e){} }
        avisa(); return;
      }
      if(m.t==="musica"){ try{ root.__terramarMusica && root.__terramarMusica.aoMsg(m.m); }catch(e){} return; }
      if(m.t==="teste"){ C.teste = m.teste || null; avisa(); return; }
      if(m.t==="bestiario"){ C.bestiario = Array.isArray(m.lista) ? m.lista : []; avisa(); return; }
      if(m.t==="diario"){
        var D=C.diario;
        if(m.k==="tudo"){ D.sessoes=Array.isArray(m.sessoes)?m.sessoes:[]; D.entradas=Array.isArray(m.entradas)?m.entradas:[]; D.atual=m.atual||null; }
        else if(m.k==="novo" && m.e){ D.entradas.push(m.e); if(D.entradas.length>5000) D.entradas.splice(0, D.entradas.length-5000); }
        else if(m.k==="editado" && m.e){ for(var di=0;di<D.entradas.length;di++) if(D.entradas[di].id===m.e.id){ D.entradas[di]=m.e; break; } }
        else if(m.k==="apagado"){ D.entradas=D.entradas.filter(function(x){ return x.id!==m.id; }); }
        else if(m.k==="sessoes"){ D.sessoes=Array.isArray(m.sessoes)?m.sessoes:[]; D.atual=m.atual||null; }
        D.rev++; avisa(); return;
      }
      if(m.t==="clima"){
        if(m.k==="estado" && m.clima){ C.clima = m.clima; avisa(); }
        try{ root.__terramarClima && root.__terramarClima.aoMsg(m); }catch(e){}
        return;
      }
      if(m.t==="catalogo"){ C.catalogo = Array.isArray(m.lista) ? m.lista : []; avisa(); return; }
      if(m.t==="recompensas"){ C.recompensas = Array.isArray(m.lista) ? m.lista : []; avisa(); return; }
      if(m.t==="loja"){ C.loja = m.loja && typeof m.loja==="object" ? m.loja : { aberta:false, itens:[] }; avisa(); try{ env.aoLoja && env.aoLoja(C.loja); }catch(e){} return; }
      if(m.t==="acao"){ try{ env.aoAcao && env.aoAcao(m); }catch(e){} return; }
      if(m.t==="tempo"){
        C.tempo = m.cont || null;
        var novo = !!m.k && typeof m.seq==="number" && m.seq > (C.tempoSeq||0);
        if(typeof m.seq==="number") C.tempoSeq = Math.max(C.tempoSeq||0, m.seq);
        if(Array.isArray(m.hist)){
          // espera a ficha do servidor chegar e assentar, senão ela apagaria as recargas recuperadas
          var tentativas = 0, msg = m, vistoAntes = (C.cfg.tempoVisto||{})[chaveMesa()];
          (function espera(){ if(C.estado!=="online") return; if(pronto() || C.papel==="mestre" || ++tentativas>40){ setTimeout(function(){ recuperaTempo(msg, vistoAntes); }, 350); return; } setTimeout(espera, 150); })();
        }
        if(novo){
          if(root.__terramarAlheio) C._tempoPend.push(m); else aplicaTempo(m);
          // fora do combate ativo, o turno do relógio também faz as condições andarem (só no mestre que passou)
          if(m.k==="turno" && !m.deIni && C.papel==="mestre" && m.nonce && C._meusTempos[m.nonce]){ try{ root.__terramarCombate && root.__terramarCombate.tiqueGeral(); }catch(e){} }
          if(m.nonce) delete C._meusTempos[m.nonce];
          marcaVisto(m.seq);
        }
        try{ root.__terramarRelogio && root.__terramarRelogio.aoTempo(m, novo); }catch(e){}
        return;
      }
      if(m.t==="classes"){
        C.classes = Array.isArray(m.lista) ? m.lista : [];
        C.cfg.classesCache = C.classes; try{ env.salvarCfg && env.salvarCfg(C.cfg); }catch(e){}
        aplicaClasses(C.classes); avisa(); return;
      }
      if(m.t==="deuses"){
        C.deuses = Array.isArray(m.lista) ? m.lista : [];
        C.cfg.deusesCache = C.deuses; try{ env.salvarCfg && env.salvarCfg(C.cfg); }catch(e){}   // continuam nas fichas mesmo sem conexão
        aplicaDeuses(C.deuses); avisa(); return;
      }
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
      if(m.t==="efeito"){ env.aoEfeito && env.aoEfeito(m.e); return; }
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
      if(m.t==="removido"){
        quer=false; clearTimeout(religa); clearInterval(pingT); reiniciaSync(); try{ root.__terramarMusica && root.__terramarMusica.parar(); }catch(e){} C.id=null; C.estado="desligado"; C.papel=null; C.travada=false;
        C.erro="O mestre removeu sua ficha da mesa. Sua ficha continua com você; para voltar a esta mesa, conecte de novo (ela entra como ficha nova).";
        C.cfg.token=""; env.salvarCfg && env.salvarCfg(C.cfg);
        var w=ws; ws=null; if(w){ try{ w.onclose=null; w.close(); }catch(e){} }
        root.__terramarTravada=false; env.aoTrava && env.aoTrava(false);
        avisa(); return;
      }
      if(m.t==="fichaRemovida"){ if(C.papel==="mestre" && m.id===C.alvo){ C.voltar(); try{ root.__terramarAviso && root.__terramarAviso("Essa ficha foi removida da mesa."); }catch(e){} } return; }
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
    C.enviarEfeito = function(o){ if(C.estado!=="online" || !o) return false; mandar({ t:"efeito", hab:o.hab, pv:o.pv|0, pa:o.pa|0, tipo:o.tipo||"", lv:o.lv|0||1, alvos:o.alvos }); return true; };
    C.falar = function(texto, semDiario){ if(C.estado==="online" && texto) mandar({ t:"chat", texto:String(texto).slice(0,300), sd:!!semDiario }); };
    C.sussurrar = function(id, texto){ if(texto) mandar({ t:"chat", para:id, texto:texto }); };
    C.enviarRolagem = function(o){
      if(C.estado!=="online" || !o) return;
      var c = typeof o.cor==="string" && o.cor.charAt(0)==="#" ? o.cor : null;
      mandar({ t:"rolagem", secreta: !!(C.papel==="mestre" && (o.secreta!=null ? o.secreta : (C.secretoProx || C.cfg.rolagemSecreta))),
               r:{ label:o.label, total:o.total, detail:o.detail, veredito:o.veredito, cor:c, par:o.par } });
    };
    root.__terramarRolagem = function(o){ C.enviarRolagem(o); };
    // PV/PA rápidos do mestre, sem abrir a ficha
    C.ajustar = function(id, campo, delta){
      if(C.papel!=="mestre" || (campo!=="pv" && campo!=="pa" && campo!=="pvMax" && campo!=="paMax")) return;
      var f = C.fichas.filter(function(x){ return x.id===id; })[0]; if(!f || f[campo]==null) return;
      var max = /Max$/.test(campo) ? 99999 : f[campo+"Max"]; var novo = Math.max(/Max$/.test(campo) ? 1 : 0, Math.min(max!=null ? max : 99999, f[campo]+delta));
      if(novo===f[campo]) return;
      var op = { p:[campo], v:novo };
      mandar({ t:"patch", id:id, ops:[op], seq:++C.seq });
      f[campo] = novo;
      if(C.alvo===id && S){ remotas([op]); }
      avisa();
    };
    C.ajustarSt = function(id, chave, delta){
      if(C.papel!=="mestre" || ["vida","fadiga","sede","fome","sanidade","calor","frio","doencas"].indexOf(chave)<0) return;
      var f = C.fichas.filter(function(x){ return x.id===id; })[0]; if(!f) return;
      var atual = f.st && typeof f.st[chave]==="number" ? f.st[chave] : (typeof f[chave]==="number" ? f[chave] : null); if(atual==null) return;
      var novo = Math.max(0, Math.min(9999, atual+delta)); if(novo===atual) return;
      var op = { p:["st",chave], v:novo };
      mandar({ t:"patch", id:id, ops:[op], seq:++C.seq });
      if(f.st) f.st[chave] = novo; if(chave==="frio" || typeof f[chave]==="number") f[chave] = novo;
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
      try{ root.__terramarMusica && root.__terramarMusica.parar(); }catch(e){}
      C.clima = { amb:{}, sons:[] }; C.loja = { aberta:false, nome:"", itens:[] };
      try{ root.__terramarClima && root.__terramarClima.parar(); }catch(e){}
      if(!silencioso) avisa();
    };

    // ---------- ações do mestre ----------
    // ---------- divindades da mesa: entram na mesma lista das divindades do livro ----------
    var deusesKeys = [];
    function aplicaDeuses(lista){
      var D = root.__terramarDados && root.__terramarDados.DIVINDADES; if(!D) return;
      deusesKeys.forEach(function(k){ delete D[k]; }); deusesKeys = [];
      (lista||[]).forEach(function(d){
        if(!d || typeof d.nome!=="string" || !d.nome) return;
        var k = d.nome; if(Object.prototype.hasOwnProperty.call(D, k)) k = d.nome+" (mesa)";
        if(Object.prototype.hasOwnProperty.call(D, k)) return;
        D[k] = d.desc || "Divindade desta mesa.";
        deusesKeys.push(k);
      });
      root.__terramarDeusesMesa = deusesKeys.slice();
      var i = I(); if(i){ try{ i.forceUpdate ? i.forceUpdate() : i.setState({}); }catch(e){} }
    }
    // ---------- linhas de classe da mesa: entram na mesma tabela das linhas do livro ----------
    var linhasKeys = [], livroNomes = null;
    function nomesDoLivro(){
      if(livroNomes) return livroNomes;
      livroNomes = {};
      var D = root.__terramarDados || {};
      Object.keys(D.CLASSE_LINHAS||{}).forEach(function(k){ livroNomes[k.toLowerCase()] = 1; D.CLASSE_LINHAS[k].forEach(function(n){ livroNomes[n.toLowerCase()] = 1; }); });
      (D.CLASSES_UNICAS||[]).forEach(function(n){ livroNomes[n.toLowerCase()] = 1; });
      return livroNomes;
    }
    function aplicaClasses(lista){
      var D = root.__terramarDados && root.__terramarDados.CLASSE_LINHAS; if(!D) return;
      var livro = nomesDoLivro();
      linhasKeys.forEach(function(k){ delete D[k]; }); linhasKeys = [];
      var info = { porClasse:{}, linhas:{} }, usados = {};
      (lista||[]).forEach(function(l){
        if(!l || typeof l.nome!=="string" || !Array.isArray(l.ranks) || !l.ranks.length) return;
        var chave = l.nome; if(Object.prototype.hasOwnProperty.call(D, chave)) chave = l.nome+" (mesa)";
        if(Object.prototype.hasOwnProperty.call(D, chave)) return;
        var nomes = [];
        l.ranks.forEach(function(r){
          if(!r || typeof r.nome!=="string" || !r.nome) return;
          var n = r.nome, baixo = n.toLowerCase();
          if(livro[baixo] || usados[baixo]){ n = r.nome+" (mesa)"; baixo = n.toLowerCase(); if(livro[baixo] || usados[baixo]) return; }
          usados[baixo] = 1; nomes.push(n);
          info.porClasse[n] = { linha:l.nome, chave:chave, rank:nomes.length, total:l.ranks.length, desc:r.desc||"", linhaDesc:l.desc||"" };
        });
        if(!nomes.length) return;
        D[chave] = nomes; linhasKeys.push(chave); info.linhas[chave] = { desc:l.desc||"" };
        nomes.forEach(function(n){ info.porClasse[n].total = nomes.length; });
      });
      root.__terramarClassesMesa = info;
      var i = I(); if(i){ try{ i.forceUpdate ? i.forceUpdate() : i.setState({}); }catch(e){} }
    }
    // o nome já existe no livro ou em outra linha da mesa? (para o mestre ver o erro antes de enviar)
    C.nomeClasseOcupado = function(nome, ignoraId){
      var b = String(nome||"").trim().toLowerCase(); if(!b) return false;
      if(nomesDoLivro()[b]) return true;
      return (C.classes||[]).some(function(l){ return l.id!==ignoraId && (l.nome.toLowerCase()===b || l.ranks.some(function(r){ return r.nome.toLowerCase()===b; })); });
    };
    // ---------- relógio da mesa: cada ficha recarrega as próprias habilidades ----------
    C.tempo = null; C.tempoSeq = 0; C._tempoPend = []; C._meusTempos = {};
    function aplicaTempo(m, quieto){
      var inst = I(); if(!inst || !inst.passarTempo) return null;
      if(m.k==="fim"){
        // fim de combate: PA (com o bônus dos equipamentos) e parry voltam ao máximo
        var derreteu = Array.isArray(m.semPA) && C.id && m.semPA.indexOf(C.id)>=0;
        try{ inst.setState(function(st){ return derreteu ? { parryUsed:0 } : { pa:st.paMax + (inst.bonusPaEquip ? inst.bonusPaEquip() : 0), parryUsed:0 }; }); }catch(e){}
        if(!quieto) try{ inst.say(derreteu ? "Fim de combate (mestre) — parry restaurado; a armadura derreteu e precisa ser reparada (o PA não volta)." : "Fim de combate (mestre) — PA e parry restaurados.", derreteu); }catch(e){}
        return null;
      }
      var c = m.cont || {}, rot = m.k==="turno" ? "Turno "+c.turno : (m.k==="dia" ? "Dia "+c.dia+" da semana "+c.semana : "Semana "+c.semana);
      try{ return inst.passarTempo(m.k, rot, quieto); }catch(e){ return null; }
    }
    // tempo que passou enquanto a pessoa estava fora da mesa
    function chaveMesa(){ return String((C.cfg && (C.cfg.codigo||"")) || "")+"@"+String((C.cfg && C.cfg.url) || ""); }
    function marcaVisto(seq){
      if(typeof seq!=="number") return;
      var mapa = Object.assign({}, C.cfg.tempoVisto||{}); mapa[chaveMesa()] = seq;
      var ks = Object.keys(mapa); if(ks.length>20) delete mapa[ks[0]];
      C.cfg.tempoVisto = mapa; try{ env.salvarCfg && env.salvarCfg(C.cfg); }catch(e){}
    }
    function recuperaTempo(m, vistoAntes){
      var visto = vistoAntes;
      if(C.papel!=="mestre" && !(C.cfg && C.cfg.senha) && typeof visto==="number" && typeof m.seq==="number" && visto < m.seq){
        var perdidos = m.hist.filter(function(h){ return h.seq > visto; }).sort(function(a,b){ return a.seq-b.seq; });
        if(perdidos.length){
          var cont = { turno:0, dia:0, semana:0, fim:0 }, prontas = 0;
          perdidos.forEach(function(h){ cont[h.k] = (cont[h.k]||0)+1; var r = aplicaTempo({ k:h.k, cont:m.cont }, true); if(r && r.voltaram) prontas = r.voltaram; });
          var partes = []; if(cont.turno) partes.push(cont.turno+(cont.turno===1?" turno":" turnos")); if(cont.dia) partes.push(cont.dia+(cont.dia===1?" dia":" dias")); if(cont.semana) partes.push(cont.semana+(cont.semana===1?" semana":" semanas")); if(cont.fim) partes.push("fim de combate");
          var inst = I(); try{ inst && inst.say("Enquanto você estava fora, a mesa passou "+partes.join(", ")+(prontas ? " — "+prontas+(prontas===1?" habilidade pronta.":" habilidades prontas.") : ".")); }catch(e){}
        }
      }
      var atual = (C.cfg.tempoVisto||{})[chaveMesa()];
      marcaVisto(Math.max(m.seq, typeof atual==="number" ? atual : 0));
    }
    C.teste = null; C.bestiario = []; C.catalogo = []; C.recompensas = []; C.loja = { aberta:false, nome:"", itens:[] };
    C.diario = { sessoes:[], entradas:[], atual:null, rev:0 };
    C.diarioOp = function(o){ if(C.papel==="mestre" && C.estado==="online" && o) return mandar(Object.assign({ t:"diario" }, o)); return false; };
    C.clima = { amb:{}, sons:[] };
    C.climaOp = function(o){ if(C.papel==="mestre" && C.estado==="online" && o) return mandar(Object.assign({ t:"clima" }, o)); return false; };
    // endereço http do servidor da mesa (para os arquivos de som do mestre)
    C.urlHttp = function(){ var u=normalizaUrl(C.cfg.url); return u ? u.replace(/^ws/i,"http") : ""; };
    C.catOp = function(o){ if(C.papel==="mestre" && C.estado==="online" && o) return mandar(Object.assign({ t:"catalogo" }, o)); return false; };
    C.recompensa = function(k, alvos, extra){ if(C.papel!=="mestre" || C.estado!=="online") return false; return mandar(Object.assign({ t:"recompensa", k:k, alvos:alvos||[] }, extra||{})); };
    C.lojaSet = function(l){ if(C.papel==="mestre" && C.estado==="online" && l) return mandar({ t:"loja", loja:l }); return false; };
    C.comprar = function(id, q){ if(C.papel!=="jogador" || C.estado!=="online") return false; return mandar({ t:"comprar", id:id, q:q||1 }); };
    C.distribuiu = function(txt){ if(C.papel==="jogador" && C.estado==="online" && txt) return mandar({ t:"distribuiu", txt:String(txt).slice(0,200) }); return false; };
    C.bestOp = function(o){ if(C.papel==="mestre" && C.estado==="online" && o) return mandar(Object.assign({ t:"bestiario" }, o)); return false; };
    C.acao = function(k, alvos, extra){ if(C.papel!=="mestre" || C.estado!=="online") return false; return mandar(Object.assign({ t:"acao", k:k, alvos:alvos||[] }, extra||{})); };
    C.responderTeste = function(id, r){ if(C.estado!=="online" || !r) return false; return mandar({ t:"testeRes", id:id, total:r.total|0, nat:r.nat|0, ver:String(r.veredito||"") }); };
    C.tempoOp = function(k, extra){
      if(C.papel!=="mestre" || C.estado!=="online") return false;
      var nonce = Math.random().toString(36).slice(2,10); C._meusTempos[nonce] = 1;
      return mandar(Object.assign({ t:"tempo", k:k, nonce:nonce }, extra||{}));
    };
    C.classes = []; C.aplicaClasses = aplicaClasses;
    C.classesOp = function(o){ if(C.papel==="mestre" && C.estado==="online" && o) return mandar(Object.assign({ t:"classes" }, o)); return false; };
    C.deuses = []; C.aplicaDeuses = aplicaDeuses;
    C.deusesOp = function(o){ if(C.papel==="mestre" && C.estado==="online" && o) return mandar(Object.assign({ t:"deuses" }, o)); return false; };
    // abrir a ficha de um jogador leva direto para a ficha (sai do título/estante) e fecha o painel da mesa
    function irParaFicha(inst){
      try{ var s = inst.state; if(s.titulo || s.portal) inst.setState({ titulo:false, portal:false, tab:s.tab||"identidade" }); }catch(e){}
    }
    C.abrir = function(id){
      var inst = I(); if(!inst || C.papel!=="mestre") return;
      if(id===C.alvo){ irParaFicha(inst); try{ env.aoAbrirFicha && env.aoAbrirFicha(); }catch(e){} return; }
      if(!C.alvo){
        try{ backup = { json:JSON.stringify(inst.dadosFicha()), heroes:JSON.parse(JSON.stringify(inst.state.heroes||[])) }; }catch(e){ backup=null; }
      }
      reiniciaSync(); root.__terramarAlheio = true; C.alvo = id;
      mandar({ t:"abrir", id:id });
      irParaFicha(inst);
      avisa();
      try{ env.aoAbrirFicha && env.aoAbrirFicha(); }catch(e){}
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
      // o tempo que passou enquanto o mestre olhava outra ficha vale para a dele também
      if(C._tempoPend.length){ var pend = C._tempoPend.splice(0); setTimeout(function(){ pend.forEach(aplicaTempo); }, 600); }
      avisa();
    };
    C.musica = function(o){ if(C.papel==="mestre" && C.estado==="online" && o) mandar(Object.assign({ t:"musica" }, o)); };
    C.snap = function(){ if(C.papel==="jogador" && C.estado==="online") mandar({ t:"snap" }); };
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
