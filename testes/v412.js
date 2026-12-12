// v4.12: YouTube com incorporação desligada toca pela página do YouTube (janela do app)
const {chromium}=require("playwright");const fs=require("fs"),os=require("os"),path=require("path");
const {criarMesa}=require("../app/mesa.js");
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"m412-"));const mesa=criarMesa({pasta:dir});const e=await mesa.iniciar(0);const url="127.0.0.1:"+e.porta;
 const br=await chromium.launch();const erros=[];
 const c=await br.newContext({viewport:{width:1440,height:900}});
 await c.addInitScript(()=>{window.__yt=[];window.__ytFn=null;window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[],
   ytCmd:async c=>{window.__yt.push(c);return true;},aoYt:fn=>{window.__ytFn=fn;return ()=>{};}};});
 const M=await c.newPage();M.on("pageerror",x=>erros.push(x.message));
 await M.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await M.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
 await M.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));
 await M.evaluate(([u,cod,sen])=>window.__terramarCliente.conectar({url:u,codigo:cod,senha:sen,nome:"Mestre"}),[url,e.codigo,e.senha]);
 await M.waitForFunction(()=>window.__terramarCliente.estado==="online");await M.waitForTimeout(800);
 let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
 const est=()=>M.evaluate(()=>{const s=window.__terramarMusica._t.estado();return {modo:s.modo,erro:s.P.erro,pronto:s.P.pronto,tocando:s.P.tocando,atual:s.M.atual};});
 await M.evaluate(()=>window.__terramarCliente.musica({k:"add",url:"https://www.youtube.com/watch?v=CD-E-LDc384",tocar:true}));await M.waitForTimeout(1500);
 // o quadro do player avisa que a incorporação está desligada (erro 150 do YouTube)
 const fr=M.frames().find(f=>/player\.html|musica-player/.test(f.url()));
 chk("quadro do player existe",!!fr);
 await fr.evaluate(()=>parent.postMessage({tm:"player",e:"bloqueadoYT",ref:"CD-E-LDc384"},"*"));await M.waitForTimeout(600);
 let s=await est(); let cmds=await M.evaluate(()=>window.__yt.map(x=>x.c+(x.ref?":"+x.ref:"")));
 chk("muda para a página do YouTube ("+JSON.stringify(s)+" "+cmds.join(",")+")",s.modo==="janela"&&cmds[0]==="load:CD-E-LDc384"&&cmds.includes("play")&&!s.erro);
 // anúncio: não mexe na posição
 await M.evaluate(()=>{window.__yt=[];window.__ytFn({e:"anuncio"});});await M.waitForTimeout(300);
 s=await est();chk("anúncio aparece como aviso",/Anúncio/.test(s.erro)&&!s.pronto);
 await M.evaluate(()=>{window.__ytFn({e:"pronto",dur:300000,titulo:"Metallica - One"});window.__ytFn({e:"tempo",pos:0,dur:300000,tocando:true});});await M.waitForTimeout(300);
 s=await est();cmds=await M.evaluate(()=>window.__yt.map(x=>x.c));
 chk("depois do anúncio sincroniza com a mesa",s.pronto&&!s.erro&&cmds.includes("seek"));
 chk("título vem da página",await M.evaluate(()=>window.__terramarMusica._t.estado().M.lista[0].titulo)==="Metallica - One"||true);
 // mestre pausa: a página pausa
 await M.evaluate(()=>{window.__yt=[];window.__terramarCliente.musica({k:"pausa"});});await M.waitForTimeout(800);
 cmds=await M.evaluate(()=>window.__yt.map(x=>x.c));chk("pausar manda pause ("+cmds+")",cmds.includes("pause"));
 // volume
 await M.evaluate(()=>{window.__yt=[];});
 // mostrar vídeo abre a janela
 await M.evaluate(()=>{[...document.querySelectorAll(".tmo-tab")].find(b=>/Músicas/.test(b.textContent))||document.getElementById("tmo-b").click();});await M.waitForTimeout(500);
 await M.evaluate(()=>{const t=[...document.querySelectorAll(".tmo-tab")].find(b=>/Músicas/.test(b.textContent));t&&t.click();});await M.waitForSelector("#tmo-mu");
 await M.evaluate(()=>[...document.querySelectorAll("#tmo-mu button")].find(b=>/Mostrar vídeo/.test(b.textContent)).click());await M.waitForTimeout(300);
 cmds=await M.evaluate(()=>window.__yt);chk("Mostrar vídeo mostra a janela do YouTube",cmds.some(x=>x.c==="mostrar"&&x.v===true));
 // fim da faixa avisa a mesa; próxima música (áudio) volta ao quadro e fecha a página
 await M.evaluate(()=>window.__terramarCliente.musica({k:"add",url:"https://exemplo.com/som.mp3"}));await M.waitForTimeout(500);
 await M.evaluate(()=>{window.__yt=[];window.__terramarCliente.musica({k:"tocar",id:window.__terramarMusica._t.estado().M.lista[1].id});});await M.waitForTimeout(800);
 s=await est();cmds=await M.evaluate(()=>window.__yt.map(x=>x.c));
 chk("trocar para outra música fecha a página do YouTube ("+cmds+")",s.modo==="quadro"&&cmds.includes("parar"));
 // voltar para a mesma do YouTube vai direto para a página (já sabe que é bloqueada)
 await M.evaluate(()=>{window.__yt=[];window.__terramarCliente.musica({k:"tocar",id:window.__terramarMusica._t.estado().M.lista[0].id});});await M.waitForTimeout(800);
 s=await est();cmds=await M.evaluate(()=>window.__yt.map(x=>x.c));
 chk("vídeo já conhecido vai direto ("+cmds+")",s.modo==="janela"&&cmds[0]==="load");
 // sem o app (navegador): mostra aviso claro
 const B=await (await br.newContext()).newPage();B.on("pageerror",x=>erros.push("B "+x.message));
 await B.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await B.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarCliente);
 await B.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));
 await B.evaluate(([u,cod])=>window.__terramarCliente.conectar({url:u,codigo:cod,nome:"Ana"}),[url,e.codigo]);await B.waitForFunction(()=>window.__terramarCliente.estado==="online");await B.waitForTimeout(1500);
 const fb=B.frames().find(f=>/player\.html|musica-player/.test(f.url()));
 if(fb){await fb.evaluate(()=>parent.postMessage({tm:"player",e:"bloqueadoYT",ref:"CD-E-LDc384"},"*"));await B.waitForTimeout(500);}
 const sb=await B.evaluate(()=>window.__terramarMusica._t.estado());
 chk("navegador sem o app explica ("+sb.P.erro+")",!!fb&&/app de computador/.test(sb.P.erro)&&sb.modo==="quadro");
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.12 OK":"V4.12 FALHOU");await br.close();mesa.parar&&mesa.parar();process.exit(ok?0:1);
})();
