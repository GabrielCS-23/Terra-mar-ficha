const fs=require("fs"),os=require("os"),path=require("path");const {criarMesa}=require("../app/mesa.js");
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),"gc-"));fs.mkdirSync(dir+"/imagens");fs.mkdirSync(dir+"/fichas");
 const velho=Date.now()/1000-20*86400;
 for(const h of ["orfaantiga1234","usadaantiga1234","orfanova12345"]){fs.writeFileSync(`${dir}/imagens/${h}.png`,"x");}
 for(const h of ["orfaantiga1234","usadaantiga1234"])fs.utimesSync(`${dir}/imagens/${h}.png`,velho,velho);
 fs.writeFileSync(dir+"/fichas/j1.json",JSON.stringify({portraits:{a:"#b:usadaantiga1234"}}));
 fs.writeFileSync(dir+"/mesa.json",JSON.stringify({versao:2,jogadores:{j1:{id:"j1",nome:"A",token:"t",rev:1}},ini:{}}));
 const m=criarMesa({pasta:dir});await m.iniciar(0);const f=fs.readdirSync(dir+"/imagens").sort();
 console.log(f);const ok=JSON.stringify(f)===JSON.stringify(["orfanova12345.png","usadaantiga1234.png"]);console.log(ok?"GC OK":"GC FALHA");process.exit(ok?0:1)})();
