const fs=require("fs"),os=require("os"),path=require("path"),assert=require("assert"),WebSocket=require("ws");
const {criarMesa}=require("../app/mesa.js");
const esp=ms=>new Promise(r=>setTimeout(r,ms));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"mm-"));
function cli(url,ent){return new Promise(res=>{const ws=new WebSocket("ws://"+url);const c={ws,msgs:[],papel:null,id:null};ws.on("message",(d,bin)=>{if(bin)return;const m=JSON.parse(String(d));c.msgs.push(m);if(m.t==="ok"){c.papel=m.papel;c.id=m.id;res(c);}});ws.on("open",()=>ws.send(JSON.stringify(Object.assign({t:"entrar",v:2},ent))));c.env=o=>ws.send(JSON.stringify(Object.assign({t:"mapa"},o)));c.mapa=()=>c.msgs.filter(m=>m.t==="mapa");});}
(async()=>{
 const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const M=await cli(url,{codigo:e.codigo,senha:e.senha,nome:"Mestre"}),A=await cli(url,{codigo:e.codigo,nome:"Ana"}),B=await cli(url,{codigo:e.codigo,nome:"Bia"});
 // jogador cria pin: todos veem
 A.env({k:"op",op:{a:"add",id:"pin1aaaa",item:{tipo:"pin",x:.2,y:.3,cat:"cidade",nome:"Porto",vis:"mestre"}}});await esp(150);
 let r=B.mapa().filter(m=>m.k==="op");assert(r.length===1&&r[0].op.item.vis==="grupo","jogador não pode criar secreto; vis virou grupo");
 // mestre cria secreto: jogador não vê
 M.env({k:"op",op:{a:"add",id:"seg1aaaa",item:{tipo:"pin",x:.5,y:.5,cat:"tesouro",nome:"Tesouro oculto",vis:"mestre"}}});await esp(150);
 assert(!B.mapa().some(m=>m.op&&m.op.item&&m.op.item.id==="seg1aaaa"),"secreto vazou");
 B.env({k:"pedir"});await esp(150);const est=B.mapa().filter(m=>m.k==="estado").pop();assert(est.mapa.itens.pin1aaaa&&!est.mapa.itens.seg1aaaa,"estado filtrado");
 // jogador B não edita pin de A; mestre edita
 B.env({k:"op",op:{a:"mod",id:"pin1aaaa",campos:{nome:"hack"}}});await esp(150);
 M.env({k:"pedir"});await esp(150);assert.strictEqual(M.mapa().filter(m=>m.k==="estado").pop().mapa.itens.pin1aaaa.nome,"Porto");
 B.env({k:"op",op:{a:"del",id:"pin1aaaa"}});await esp(150);M.env({k:"pedir"});await esp(100);assert(M.mapa().filter(m=>m.k==="estado").pop().mapa.itens.pin1aaaa,"B não apaga");
 // revelar segredo
 M.env({k:"op",op:{a:"mod",id:"seg1aaaa",campos:{vis:"grupo"}}});await esp(150);
 assert(B.mapa().some(m=>m.op&&m.op.a==="add"&&m.op.item.id==="seg1aaaa"),"revelado chegou como add");
 // esconder de novo
 M.env({k:"op",op:{a:"mod",id:"seg1aaaa",campos:{vis:"mestre"}}});await esp(150);
 assert(B.mapa().some(m=>m.op&&m.op.a==="del"&&m.op.id==="seg1aaaa"),"escondido chegou como del");
 // jogador não move grupo nem muda imagem
 A.env({k:"op",op:{a:"grupo",x:.1,y:.1}});await esp(100);M.env({k:"pedir"});await esp(100);assert.deepStrictEqual(M.mapa().filter(m=>m.k==="estado").pop().mapa.grupos,{});
 M.env({k:"op",op:{a:"grupo",x:.1,y:.1}});M.env({k:"op",op:{a:"grupo",x:.3,y:.1,registrar:true,modo:"carroca",km:100,h:40}});await esp(150);
 const g=B.mapa().filter(m=>m.op&&m.op.a==="grupo").pop().op;assert(g.mapa==="terra-mar"&&g.diario.length===1&&g.diario[0].km===100&&g.grupo.x===.3);
 // efêmeros
 A.env({k:"cur",x:.4,y:.4});A.env({k:"ping",x:.4,y:.4});A.env({k:"quero",x:.7,y:.7});await esp(150);
 assert(B.mapa().some(m=>m.k==="cur"&&m.de===A.id)&&B.mapa().some(m=>m.k==="ping")&&B.mapa().some(m=>m.k==="quero"&&m.x===.7));
 assert(!A.mapa().some(m=>m.k==="cur"),"eco do cursor");
 // quero some quando sai
 A.ws.close();await esp(300);assert(B.mapa().some(m=>m.k==="quero"&&m.de===A.id&&m.x===null),"quero limpo na saída");
 // cfg e validação
 M.env({k:"op",op:{a:"cfg",cfg:{kmLargura:1800,hDia:-3,kmSeta:5}}});await esp(150);
 assert.deepStrictEqual(B.mapa().filter(m=>m.op&&m.op.a==="cfg").pop().op.cfg,{kmSeta:5});
 M.env({k:"op",op:{a:"add",id:"lixoaaaa",item:{tipo:"trilha",pts:[[5,-1]]}}});await esp(100); // 1 ponto: rejeitado
 M.env({k:"op",op:{a:"add",id:"trilaaaa",item:{tipo:"trilha",pts:[[5,-1],[.5,.5]],cor:"red"}}});await esp(150);
 const tr=B.mapa().filter(m=>m.op&&m.op.a==="add"&&m.op.item.id==="trilaaaa").pop().op.item;assert(tr.pts[0][0]===1&&tr.pts[0][1]===0&&tr.cor==="#d8b46a");
 B.ws.send(JSON.stringify({t:"dig"}));await esp(150);assert(M.msgs.some(m=>m.t==="dig"&&m.nome==="Bia")&&!B.msgs.some(m=>m.t==="dig"),"digitando chega aos outros");

 // ---- vários mapas ----
 const cyrb=(str,seed)=>{let h1=0xdeadbeef^seed,h2=0x41c6ce57^seed;for(let i=0,ch;i<str.length;i++){ch=str.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677)}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return (4294967296*(2097151&h2)+(h1>>>0)).toString(36)};
 const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==","base64"),HASHPNG=(()=>{const u="data:image/png;base64,"+png.toString("base64");return cyrb(u,1)+cyrb(u,7)+u.length.toString(36)})(),cab=Buffer.from(JSON.stringify({hash:HASHPNG,mime:"image/png"})),top=Buffer.alloc(3);top[0]=1;top.writeUInt16BE(cab.length,1);
 B.ws.send(Buffer.concat([top,cab,png]),{binary:true});M.ws.send(Buffer.concat([top,cab,png]),{binary:true});await esp(200);
 B.env({k:"op",op:{a:"mapaAdd",id:"jogmapa1",nome:"x",hash:HASHPNG}});await esp(100);
 M.env({k:"op",op:{a:"mapaAdd",id:"ilhaleste",nome:"Ilha do Leste",hash:HASHPNG,kmLargura:900}});await esp(150);
 assert(B.mapa().some(m=>m.op&&m.op.a==="mapaAdd"&&m.op.mapa.id==="ilhaleste"&&m.op.mapa.kmLargura===900),"mapa novo chegou");
 assert(!B.mapa().some(m=>m.op&&m.op.mapa&&m.op.mapa.id==="jogmapa1"),"jogador não cria mapa");
 M.env({k:"op",op:{a:"add",id:"pinilha1",item:{tipo:"pin",mapa:"ilhaleste",x:.5,y:.5,cat:"porto",nome:"Porto da Ilha"}}});M.env({k:"op",op:{a:"grupo",mapa:"ilhaleste",x:.2,y:.2}});await esp(150);
 assert(B.mapa().filter(m=>m.op&&m.op.a==="add").pop().op.item.mapa==="ilhaleste");
 assert(B.mapa().filter(m=>m.op&&m.op.a==="grupo").pop().op.mapa==="ilhaleste");
 B.env({k:"cur",mapa:"ilhaleste",x:.1,y:.1});M.env({k:"foco",mapa:"ilhaleste"});await esp(150);assert(M.mapa().some(m=>m.k==="cur"&&m.mapa==="ilhaleste"));assert(B.mapa().some(m=>m.k==="foco"&&m.mapa==="ilhaleste"),"foco");
 B.env({k:"foco",mapa:"x"});await esp(100);
 M.env({k:"op",op:{a:"mapaMod",id:"terra-mar",kmLargura:7000}});M.env({k:"op",op:{a:"mapaMod",id:"ilhaleste",nome:"Ilha Leste"}});await esp(150);
 M.env({k:"op",op:{a:"mapaDel",id:"ilhaleste"}});await esp(150);
 M.env({k:"pedir"});await esp(150);const fin=M.mapa().filter(m=>m.k==="estado").pop().mapa;
 assert(!fin.mapas.ilhaleste&&!fin.itens.pinilha1&&!fin.grupos.ilhaleste&&fin.mapas["terra-mar"].kmLargura===7000,"apagar mapa leva itens junto");
 // persistência
 await esp(500);const j=JSON.parse(fs.readFileSync(path.join(dir,"mapa.json"),"utf8"));assert(j.itens.pin1aaaa&&j.itens.seg1aaaa&&j.grupos["terra-mar"].x===.3&&j.diarios["terra-mar"].length===1);
 console.log("MAPA SERVIDOR OK");process.exit(0);
})().catch(e=>{console.error("FALHOU",e);process.exit(1)});
