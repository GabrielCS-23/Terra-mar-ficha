// v4.8.1: vantagem/desvantagem em todas as rolagens + aviso fixo + vídeo do player
const {chromium}=require("playwright");
(async()=>{
 const br=await chromium.launch();const c=await br.newContext({viewport:{width:1440,height:900}});
 await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 const p=await c.newPage();const erros=[];p.on("pageerror",x=>erros.push(x.message));p.on("console",m=>{if(m.type()==="error")erros.push("console "+m.text());});
 await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);
 let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
 await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));await p.waitForTimeout(1500);
 const R=(modo,fn)=>p.evaluate(([modo,src])=>{const I=window.__terramarInst;I.state.modoD20=modo;I.state.dano.cortante.dado="2d6";
   let seq=[];I.rnd=(f)=>seq.shift();I.__seq=(a)=>{seq=a.slice();};
   return (new Function("I",src))(I);},[modo,fn]);
 // 1) sorteio central
 chk("rndV vantagem fica o maior",await R("vantagem","I.__seq([2,7]);return I.rndV(8)")===7);
 chk("rndV desvantagem fica o menor",await R("desvantagem","I.__seq([2,7]);return I.rndV(8)")===2);
 chk("rndV normal rola uma vez",await R("normal","I.__seq([2,7]);return I.rndV(8)")===2);
 // 2) fórmula de habilidade/cura/dreno
 let r=await R("vantagem","I.__seq([1,6,2,5]);return I.rolarFormula('2d6')");chk("rolarFormula vantagem 2d6 → 11 ("+JSON.stringify(r)+")",r.total===11);
 r=await R("desvantagem","I.__seq([1,6,2,5]);return I.rolarFormula('2d6')");chk("rolarFormula desvantagem 2d6 → 3 ("+JSON.stringify(r)+")",r.total===3);
 // 3) desvio
 let t=await R("vantagem","I.__seq([2,7]);I.rolarDesvioRapido();return I.state.roll&&I.state.roll.total");chk("desvio vantagem → 7 ("+t+")",t===7);
 t=await R("desvantagem","I.__seq([2,7]);I.rolarDesvioRapido();return I.state.roll&&I.state.roll.total");chk("desvio desvantagem → 2 ("+t+")",t===2);
 // 4) ataque de combate (2d6): dado + base
 t=await R("vantagem","I.__seq([1,6,2,5]);I.atacarTipo('cortante');return I.state.roll&&I.state.roll.detail");chk("ataque vantagem usa 6 e 5 ("+t+")",/\(6 \+ 5/.test(t||""));
 t=await R("desvantagem","I.__seq([1,6,2,5]);I.atacarTipo('cortante');return I.state.roll&&I.state.roll.detail");chk("ataque desvantagem usa 1 e 2 ("+t+")",/\(1 \+ 2/.test(t||""));
 // 5) d20 nomeado não é aplicado em dobro
 t=await R("vantagem","I.__seq([3,17,99,99]);I.rollNamed('Teste',20,0);return I.state.roll&&I.state.roll.total");chk("d20 vantagem → 17, uma disputa só ("+t+")",t===17);
 // 6) rótulo marca o modo
 t=await R("vantagem","I.__seq([1,6,2,5]);I.atacarTipo('cortante');return I.state.roll.label");chk("rótulo do ataque marca vantagem ("+t+")",/vantagem/.test(t));
 t=await R("normal","I.__seq([4]);I.rolarDesvioRapido();return I.state.roll.label");chk("normal não marca ("+t+")",!/vantagem|desvantagem/.test(t));
 // 6b) o cartão mostra os dois valores de cada dado (prova do maior/menor)
 let pr=await R("vantagem","I.__seq([1,6,2,5]);I.atacarTipo('cortante');return I.state.roll.par");
 chk("ataque: cartão com 4 dados (2 pares) e escolhidos certos ("+JSON.stringify(pr&&pr.map(x=>x.valor+(x.escolhido?"*":"")))+")",pr&&pr.length===4&&pr[0].valor===1&&!pr[0].escolhido&&pr[1].valor===6&&pr[1].escolhido&&pr[2].valor===2&&!pr[2].escolhido&&pr[3].valor===5&&pr[3].escolhido);
 pr=await R("desvantagem","I.__seq([2,7]);I.rolarDesvioRapido();return I.state.roll.par");
 chk("desvio: cartão com par e o menor escolhido",pr&&pr.length===2&&pr[0].escolhido&&!pr[1].escolhido);
 pr=await R("normal","I.__seq([4]);I.rolarDesvioRapido();return I.state.roll.par");
 chk("normal: sem par no cartão",!pr);
 pr=await R("vantagem","I.__seq([3,4]);I.rolarDesvioRapido();I.__seq([9,9,9,9]);I.showRoll({label:'Outra',total:1,detail:''});return I.state.roll.par");
 chk("par não vaza para a próxima rolagem",!pr);
 await R("vantagem","I.__seq([1,6,2,5]);I.atacarTipo('cortante');return 1");await p.waitForTimeout(700);
 chk("cartão desenha 4 losangos",await p.evaluate(()=>document.body.innerText.toLowerCase().split("descartado").length-1===2));
 await p.screenshot({path:"/tmp/par-atk.png"});
 await R("desvantagem","I.state.dano.cortante.dado='8d6';I.__seq(Array.from({length:16},(_,i)=>1+(i*5)%6));I.atacarTipo('cortante');return 1");await p.waitForTimeout(700);
 await p.screenshot({path:"/tmp/par-8d6.png"});
 // 7) aviso fixo
 await p.evaluate(()=>{const I=window.__terramarInst;delete I.rnd;I.setState({modoD20:"vantagem"});});await p.waitForTimeout(500);
 chk("aviso de vantagem aparece",await p.evaluate(()=>{const e=document.getElementById("tmf-adv");return !!e&&/vantagem ativa/i.test(e.textContent)&&e.classList.contains("v")&&e.getBoundingClientRect().height>20;}));
 await p.screenshot({path:"/tmp/adv-v.png"});
 await p.evaluate(()=>window.__terramarInst.setState({modoD20:"desvantagem"}));await p.waitForTimeout(500);
 chk("aviso de desvantagem aparece",await p.evaluate(()=>{const e=document.getElementById("tmf-adv");return !!e&&/desvantagem ativa/i.test(e.textContent)&&e.classList.contains("d");}));
 await p.screenshot({path:"/tmp/adv-d.png"});
 await p.evaluate(()=>window.__terramarInst.setState({tab:"habilidades"}));await p.waitForTimeout(900);
 chk("aviso continua em outra aba",await p.evaluate(()=>!!document.getElementById("tmf-adv")));
 await p.click("#tmf-adv button");await p.waitForTimeout(600);
 chk("botão volta ao normal e some",await p.evaluate(()=>window.__terramarInst.state.modoD20==="normal"&&!document.getElementById("tmf-adv")));
 // 8) player: iframe do YouTube precisa ficar visível
 const q=await c.newPage();
 await q.addInitScript(()=>{window.YT={Player:function(alvo,o){const f=document.createElement("iframe");f.src="about:blank";alvo.parentNode.replaceChild(f,alvo);setTimeout(()=>o.events.onReady&&o.events.onReady(),10);this.getVideoData=()=>({});this.getDuration=()=>10;this.setVolume=()=>{};this.destroy=()=>{};}};});
 await q.goto("file://"+__dirname+"/../app/musica-player.html");
 await q.evaluate(()=>window.postMessage({tm:"musica",c:"load",tipo:"yt",ref:"dQw4w9WgXcQ"},"*"));
 await q.waitForTimeout(400);
 const vis=await q.evaluate(()=>{const f=document.querySelector("#yt iframe");if(!f)return "sem iframe";const cs=getComputedStyle(f),r=f.getBoundingClientRect();return cs.display+" "+Math.round(r.width)+"x"+Math.round(r.height);});
 chk("iframe do vídeo visível e preenchendo ("+vis+")",/^block \d{3,}x\d{3,}/.test(vis));
 chk("sem erros de página: "+erros.join(" | "),!erros.length);
 console.log(ok?"V4.8.1 OK":"V4.8.1 FALHOU");await br.close();process.exit(ok?0:1);
})();
