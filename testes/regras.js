// Teste das regras de cálculo da ficha contra tabelas fixas (valores congelados, não recalculados).
const {chromium}=require("playwright");
const LIM=[28,92,197,345,538,778,1067,1407,1798,2242,2740,3292,3900,4565,5287,6067,6906,7804,8763,9783,10864,12007,13213,14482,15815,17212,18673,20200,21792,23450,25175,26967,28826,30753,32748,34812,36945,39147,41419,43761,46174,48657,51212,53838,56536,59306,62148,65063,68051,71112,74247,77456,80739,84097,87529,91036,94619,98277,102011];
const falhas=[];const ok=(c,m)=>{if(!c)falhas.push(m)};
(async()=>{
 const br=await chromium.launch();const c=await br.newContext({viewport:{width:1440,height:900}});
 await c.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 const p=await c.newPage();await p.goto("file://"+(process.argv[2]||__dirname+"/../app/ficha.html"));
 await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);
 const r=await p.evaluate((LIM)=>{
  const I=window.__terramarInst,out={erros:[]};
  const e=(c,m)=>{if(!c)out.erros.push(m)};
  // 1) curva de nível: cada limiar, um abaixo e no limiar
  for(let n=0;n<LIM.length;n++){
   const t=LIM[n]+150;
   const a=I.nivelDe(t-1).nivel,b=I.nivelDe(t).nivel;
   e(a===n+1,"nível em "+(t-1)+" esperado "+(n+1)+" veio "+a);
   e(b===n+2,"nível em "+t+" esperado "+(n+2)+" veio "+b);
  }
  e(I.nivelDe(0).nivel===1,"poder 0 deve ser nível 1");
  e(I.nivelDe(150).nivel===1,"poder 150 deve ser nível 1");
  e(I.nivelDe(99999999).nivel===60,"teto nível 60");
  e(I.nivelDe(99999999).pct==="100%","pct no teto");
  const f=I.nivelDe(150+LIM[0]-1);e(f.falta===1,"falta 1 para o nível 2, veio "+f.falta);
  // 2) poder: tabela de casos
  const base=JSON.parse(JSON.stringify({attrs:I.state.attrs,equip:I.state.equip,habs:I.state.habs,treino:I.state.treino}));
  const A=(v)=>Object.fromEntries(Object.keys(base.attrs).map(k=>[k,v]));
  const T=(v)=>Object.fromEntries(Object.keys(base.treino).map(k=>[k,v]));
  const eq=(o)=>({dano:0,pa:0,slots:0,stAlvo:"—",stBonus:0,atAlvo:"—",atBonus:0,...o});
  const casos=[
   {n:"em branco",attrs:A(10),equip:[],habs:[],treino:T(0),poder:150},
   {n:"attrs 20",attrs:A(20),equip:[],habs:[],treino:T(0),poder:300},
   {n:"treino conta x5",attrs:A(10),equip:[],habs:[],treino:T(2),poder:150+2*Object.keys(base.treino).length*5},
   {n:"equip dano+pa+slots*3 (x2)",attrs:A(10),equip:[eq({dano:10,pa:5,slots:2})],habs:[],treino:T(0),poder:150+(10+5+6)*2},
   {n:"bônus de status conta",attrs:A(10),equip:[eq({stAlvo:"Vida",stBonus:7})],habs:[],treino:T(0),poder:150+7*2},
   {n:"status inválido ignora",attrs:A(10),equip:[eq({stAlvo:"Nada",stBonus:7})],habs:[],treino:T(0),poder:150},
   {n:"atributo bônus conta",attrs:A(10),equip:[eq({atAlvo:"Força",atBonus:4})],habs:[],treino:T(0),poder:150+8},
   {n:"atributo '—' ignora",attrs:A(10),equip:[eq({atAlvo:"—",atBonus:4})],habs:[],treino:T(0),poder:150},
  ];
  const n5=Object.keys(base.attrs).length;e(n5===5,"esperava 5 atributos, tem "+n5);
  for(const k of casos){
   I.state.attrs=k.attrs;I.state.equip=k.equip;I.state.habs=k.habs;I.state.treino=k.treino;
   const P=I.poderParts().total;e(P===k.poder,k.n+": poder esperado "+k.poder+" veio "+P);
  }
  // habilidade = +10 cada
  I.state.attrs=A(10);I.state.equip=[];I.state.treino=T(0);I.state.habs=[{},{},{}];
  e(I.poderParts().total===180,"3 habilidades = +30, veio "+I.poderParts().total);
  // 3) modificador de atributo = floor(v/5)
  I.state.habs=[];
  for(const [v,m] of [[0,0],[4,0],[5,1],[9,1],[10,2],[49,9],[50,10],[5000,1000]]){
   I.state.attrs=A(v);const rows=I.renderVals().attrRows;
   for(const row of rows) e(row.mod==="+"+m,"mod de "+v+" esperado +"+m+" veio "+row.mod);
  }
  e(I.renderVals().attrTotal===5*5000,"soma de atributos");
  // 4) piso do degrau de status: alvo = min(100, nível+bônus)
  const sv=I.renderVals().statusRows;
  e(sv.every(x=>x.alvo<=100&&x.nivel>=20&&x.nivel<=100),"status fora dos limites");
  return out;
 },LIM);
 console.log(r.erros.length?r.erros.join("\n"):"REGRAS OK (nível ×118 limiares, poder, modificadores, status)");
 await br.close();process.exit(r.erros.length?1:0);
})();
