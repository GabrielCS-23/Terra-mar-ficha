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
  var BASE = { id:"terra-mar", nome:"Terra-Mar", base:true, src:"assets/mapa-terra-mar.webp", kmLargura:921.6 };
  // lugares impressos no mapa padrão (posição em pixels da imagem original 7680x4000, detectados nos círculos impressos; escala v4.2: 12 km por seta (~4 km/h a pé em 3 h), mapa de 921,6 km de ponta a ponta; os tempos de viagem são os mesmos de antes)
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
  var KM_ANTIGO = { kmLargura:7680, kmSeta:100 };   // escala até a v4.1; salvos com ela passam para a nova
  var PADRAO = { kmLargura:921.6, kmSeta:12, hDia:8, fPe:3, fCarroca:2, fVoo:1 };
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
    var s=S(), l=[Object.assign({},BASE,s.mapas["terra-mar"]&&s.mapas["terra-mar"].kmLargura&&s.mapas["terra-mar"].kmLargura!==KM_ANTIGO.kmLargura?{kmLargura:s.mapas["terra-mar"].kmLargura}:{})];
    Object.keys(s.mapas).forEach(function(k){ if(k!=="terra-mar") l.push(s.mapas[k]); });
    return l;
  }
  function defMapa(id){ var l=mapasLista(); return l.filter(function(m){return m.id===(id||M.mapaId);})[0]||l[0]; }
  function grupo(){ return S().grupos[M.mapaId]||null; }
  function diario(){ return S().diarios[M.mapaId]||[]; }
  function queros(){ var o={}; for(var k in M.quero) if((M.quero[k].mapa||"terra-mar")===M.mapaId) o[k]=M.quero[k]; return o; }
  function salvaLoc(){ try{ localStorage.setItem("tmm:loc",JSON.stringify(M.loc)); }catch(e){} }
  function cfg(){ var o=Object.assign({},PADRAO), s=online()?M.comp.cfg:M.cfgLocal; if(s) for(var k in s) if(s[k]>0 && !(KM_ANTIGO[k]!=null && s[k]===KM_ANTIGO[k])) o[k]=s[k]; o.kmLargura=defMapa().kmLargura||1000; return o; }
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
    lugares:function(){ return LUGARES.concat(Object.keys(M.comp.itens).map(function(k){ return M.comp.itens[k]; })).concat(priv()).filter(function(i){ return (i.tipo==="pin"||i.tipo==="texto") && i.nome; }).map(function(i){ return {id:i.id,nome:i.nome,cat:(CATS[i.cat]||CATS.nota).n,nota:i.nota||"",mapa:i.mapa||"terra-mar"}; }); },
    focar:function(id){
      var it=achar(id); if(!it) return false;
      var mp=it.mapa||"terra-mar"; if(mp!==M.mapaId && defMapa(mp) && defMapa(mp).id===mp) trocarMapa(mp);
      abrir();
      setTimeout(function(){ M.sel=id; if(it.x!=null) irPara(it.x,it.y,2); painel(); cartao(it.tipo==="pin"||it.tipo==="texto"); draw(); },120);
      return true;
    },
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
    if(!el.esc) return; var c=cfg(), kmPx=M.k*M.W/c.kmLargura, alvo=130/kmPx, pas=[0.5,1,2,5,10,20,50,100,200,500,1000], v=pas[0];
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
    var b=alvo.cloneNode(true); b.id="tmm-nav"; b.removeAttribute("aria-label"); b.setAttribute("data-on","0");   // o Mapa abre por cima: nunca fica "selecionado" no menu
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
