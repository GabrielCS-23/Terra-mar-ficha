const {chromium}=require("playwright");
const falhas=[];const ok=(c,m)=>{if(!c)falhas.push(m);};
(async()=>{
 const br=await chromium.launch();const c=await br.newContext({viewport:{width:1440,height:900}});
 await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 const p=await c.newPage();const erros=[];p.on("pageerror",e=>erros.push(String(e)));
 await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));
 await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto&&window.__terramarBackups);
 await p.evaluate(()=>window.__terramarInst.setState({titulo:false,portal:false}));
 const T=async(f,a)=>p.evaluate(f,a);
 // 1) ficha v2 (sem stMax) abre sem perder nada
 const v2={_sistema:"fabulas-terra-mar",_versao:2,nome:"Velha Guarda",raca:"Humano",classe:"Guerreiro",origem:"Fazendeiro",
  attrs:{"Força":33,"Destreza":21,"Inteligência":14,"Percepção":17,"Carisma":9},
  st:{vida:67,fadiga:45,sede:80,fome:20,sanidade:99,calor:50,frio:61,doencas:100},
  treino:{vida:3,fadiga:0,sede:0,fome:0,sanidade:0,calor:0,frio:0,doencas:0},
  pv:12,pvMax:40,pa:5,paMax:22,historia:"Nasci em Porto Bruto.",
  habs:[{nome:"Golpe",desc:"x"}],itens:[]};
 let r=await T(d=>{const I=window.__terramarInst;const ok=I.aplicarFicha(d);const s=I.state;return {ok,nome:s.nome,attrs:s.attrs,st:s.st,stMax:s.stMax,pv:s.pv,pvMax:s.pvMax,pa:s.pa,historia:s.historia,habs:s.habs.length,treino:s.treino.vida};},v2);
 ok(r.ok,"v2 não abriu");ok(r.nome==="Velha Guarda","nome");ok(r.attrs["Força"]===33&&r.attrs["Carisma"]===9,"attrs");
 ok(r.st.vida===67&&r.st.doencas===100,"st");
 ok(r.stMax.vida===60&&r.stMax.fadiga===40&&r.stMax.sede===80&&r.stMax.fome===20&&r.stMax.sanidade===80&&r.stMax.doencas===100,"stMax derivado "+JSON.stringify(r.stMax));
 ok(r.pv===12&&r.pvMax===40&&r.pa===5,"pv/pa");ok(r.historia==="Nasci em Porto Bruto.","historia");ok(r.habs===1,"habs");ok(r.treino===3,"treino");
 // 2) exportação atual carrega versão 4 e reabre idêntica
 const ex=await T(()=>{const I=window.__terramarInst;const d=I.dadosFicha();return {v:d._versao,a:d._app};});
 ok(ex.v===7&&ex.a==="5.5.0","carimbo de versão "+JSON.stringify(ex));
 // 3) ficha de versão futura: abre, avisa
 const fut=Object.assign({},v2,{_versao:9,nome:"Do Futuro",campoNovo:{x:1}});
 r=await T(d=>{const I=window.__terramarInst;const ok=I.aplicarFicha(d);return {ok,nome:I.state.nome,m:window.__terramarMigrar(d)};},fut);
 ok(r.ok&&r.nome==="Do Futuro","futura abre");ok(r.m.nova===true&&r.m.de===9,"marca como mais nova");
 // 4) lixo no _versao
 for(const v of [undefined,null,"abc",-5,0,2.7,"3"]){
  const m=await T(v=>{const d={_sistema:"fabulas-terra-mar",nome:"X"};if(v!==undefined)d._versao=v;const m=window.__terramarMigrar(d);return {de:m.de,para:m.para,ok:!!m.d};},v);
  ok(m.ok&&m.para===7||m.de>7,"versão lixo "+v+" → "+JSON.stringify(m));
 }
 const m45=await T(()=>{const m=window.__terramarMigrar({_sistema:"fabulas-terra-mar",_versao:4,habs:[{nome:"A",lv:40},{nome:"B",lv:0},{nome:"C",lv:3}]});return m.d.habs.map(h=>[h.lv,h.danoTipo||"—",h.alvo]);});
 ok(JSON.stringify(m45)==='[[5,"—","si"],[1,"—","si"],[3,"—","si"]]',"migração limita nível a 5 "+JSON.stringify(m45));
 const m67=await T(()=>{const m=window.__terramarMigrar({_sistema:"fabulas-terra-mar",_versao:6,habs:[{nome:"A",cura:"2d6",danoTipo:"—",dano:"—",alvo:"todos",efTipo:"fogo"},{nome:"B",curaPA:"1d4",dano:"3",alvo:"aliado"},{nome:"C",dano:"1d8",danoTipo:"Cortante",alvo:"si",cura:"9"}]});return m.d.habs.map(h=>[h.danoTipo,h.dano,h.alvo,"cura" in h||"efTipo" in h]);});
 ok(JSON.stringify(m67)==='[["PV","2d6","5",false],["PA","3","1",false],["Cortante","1d8","si",false]]',"migração 6→7: cura vira tipo PV/PA, alvo vira 1–5 "+JSON.stringify(m67));
 ok((await T(()=>window.__terramarMigrar({a:1}).de))===0,"não-ficha");
 ok((await T(()=>window.__terramarMigrar(null).de))===0,"null");
 // 5) backups: criar, listar, restaurar
 await T(()=>window.__terramarInst.aplicarFicha({_sistema:"fabulas-terra-mar",_versao:4,nome:"Ficha A",attrs:{"Força":40,"Destreza":10,"Inteligência":10,"Percepção":10,"Carisma":10},habs:[{nome:"H1",desc:""}]}));
 await p.keyboard.press("Control+Shift+B");
 await p.waitForSelector("#tmx-bk");
 await p.click("#tmx-bk button.p");  // criar backup
 await p.waitForFunction(()=>document.querySelectorAll("#tmx-bk .r").length>=1);
 await T(()=>window.__terramarInst.aplicarFicha({_sistema:"fabulas-terra-mar",_versao:4,nome:"Ficha B",attrs:{"Força":11,"Destreza":10,"Inteligência":10,"Percepção":10,"Carisma":10}}));
 await p.evaluate(()=>{const b=[...document.querySelectorAll("#tmx-bk .r button")].find(b=>b.textContent==="Restaurar");b.click();});
 await p.waitForTimeout(100);
 ok(await T(()=>window.__terramarInst.state.nome)==="Ficha B","restaurar exige segundo clique");
 await p.evaluate(()=>{const b=[...document.querySelectorAll("#tmx-bk .r button")].find(b=>/Confirmar restaura/.test(b.textContent));b.click();});
 await p.waitForFunction(()=>window.__terramarInst.state.nome==="Ficha A");
 r=await T(()=>({f:window.__terramarInst.state.attrs["Força"],h:window.__terramarInst.state.habs.length}));
 ok(r.f===40&&r.h===1,"restaurou conteúdo "+JSON.stringify(r));
 // a restauração guardou cópia de B
 const lista=await T(async()=>(await window.__terramarBackups.listar()).map(x=>x.nome+"|"+x.motivo));
 ok(lista.some(x=>x.startsWith("Ficha B|antes de restaurar")),"cópia de segurança antes de restaurar "+lista);
 // 6) importar com confirmação
 await p.evaluate(()=>{window.__imp=null;});
 await p.setInputFiles('#tmx-bk input[type=file]',{name:"v2.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(v2))});
 await p.waitForSelector("#tmx-bk .pv");
 ok(await T(()=>window.__terramarInst.state.nome)==="Ficha A","importar não aplica antes de confirmar");
 ok(/v2/.test(await p.textContent("#tmx-bk .pv"))&&/v[4567]/.test(await p.textContent("#tmx-bk .pv")),"prévia mostra versões");
 await p.evaluate(()=>{[...document.querySelectorAll("#tmx-bk .pv button")].find(b=>/Confirmar/.test(b.textContent)).click();});
 await p.waitForFunction(()=>window.__terramarInst.state.nome==="Velha Guarda");
 await p.waitForTimeout(150);
 const l2=await T(async()=>(await window.__terramarBackups.listar()).map(x=>x.nome+"|"+x.motivo));
 ok(l2.some(x=>/^Ficha A\|antes de importar/.test(x)),"cópia antes de importar "+l2);
 ok(l2.some(x=>/arquivo original v2/.test(x)),"original v2 guardado "+l2);
 // arquivo inválido
 await p.setInputFiles('#tmx-bk input[type=file]',{name:"x.json",mimeType:"application/json",buffer:Buffer.from('{"a":1}')});
 await p.waitForTimeout(150);
 ok(!(await p.$("#tmx-bk .pv")),"não-ficha não gera prévia");
 await p.setInputFiles('#tmx-bk input[type=file]',{name:"y.json",mimeType:"application/json",buffer:Buffer.from('{quebrado')});
 await p.waitForTimeout(150);
 ok(!(await p.$("#tmx-bk .pv")),"json quebrado não gera prévia");
 // 7) reset gera backup
 await p.keyboard.press("Escape");
 const antes=(await T(async()=>(await window.__terramarBackups.listar()).length));
 await T(()=>window.__terramarInst.setState({tab:"sistema"}));
 await p.waitForTimeout(700);
 // chama o fluxo real do reset (2 cliques)
 for(let i=0;i<2;i++){ await T(()=>{const b=[...document.querySelectorAll("button")].find(b=>/resetar ficha|confirmar reset/i.test(b.textContent));if(!b)throw new Error("sem botão reset");b.click();}); await p.waitForTimeout(150); }
 await p.waitForTimeout(300);
 const l3=await T(async()=>(await window.__terramarBackups.listar()).map(x=>x.motivo));
 ok(l3.some(x=>/antes de apagar/.test(x)),"backup antes do reset "+l3);
 // 8) poda
 await T(async()=>{for(let i=0;i<30;i++) await window.__terramarBackups.guardar(JSON.stringify({nome:"p"+i}),"automático",false);});
 const n=await T(async()=>(await window.__terramarBackups.listar()).filter(x=>!x.manual).length);
 ok(n<=20,"poda automáticos "+n);
 ok(!erros.length,"erros de página: "+erros.join(" | "));
 console.log(falhas.length?"FALHAS:\n"+falhas.join("\n"):"MIGRAÇÃO E BACKUP OK");
 await br.close();process.exit(falhas.length?1:0);
})();
