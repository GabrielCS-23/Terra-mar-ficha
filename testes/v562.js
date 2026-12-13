// v5.6.2: arte do herói em formato incomum (BMP, AVIF, SVG...) não some mais ao reabrir o app,
// e a arte perdida pelo filtro antigo volta sozinha a partir das cópias de segurança.
const {chromium}=require("playwright");const path=require("path"),fs=require("fs"),os=require("os");
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
(async()=>{
 // imagens de teste: BMP (formato que o filtro antigo descartava) e PNG
 const bmp=(()=>{const w=4,h=4,lin=w*3,tam=54+lin*h,b=Buffer.alloc(tam);b.write("BM");b.writeUInt32LE(tam,2);b.writeUInt32LE(54,10);b.writeUInt32LE(40,14);b.writeInt32LE(w,18);b.writeInt32LE(h,22);b.writeUInt16LE(1,26);b.writeUInt16LE(24,28);b.writeUInt32LE(lin*h,34);for(let i=54;i<tam;i+=3){b[i]=60;b[i+1]=40;b[i+2]=180;}return b;})();
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"v562-"));const arqBmp=path.join(dir,"arte.bmp");fs.writeFileSync(arqBmp,bmp);
 const urlBmp="data:image/bmp;base64,"+bmp.toString("base64");
 const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:1600,height:900}});const erros=[];
 await ctx.addInitScript(()=>{window.terramarDesktop={lerOnline:async()=>"{}",gravarOnline:async()=>true,gravarSessao:()=>{},assetsFaltando:async()=>[]};});
 const p=await ctx.newPage();p.on("pageerror",x=>erros.push(x.message));
 const abre=async()=>{await p.goto("file://"+path.join(__dirname,"../app/ficha.html"));await p.waitForFunction(()=>window.__terramarInst&&window.__terramarInst._pronto);await p.waitForTimeout(700);};
 const I=(f,a)=>p.evaluate(f,a);
 await abre();
 await I(()=>window.__terramarInst.setState({titulo:false,portal:false,tab:"identidade",nome:"Ana Lúcia",portraits:{},portrait:null}));await p.waitForTimeout(400);
 // 1) escolher uma arte em BMP: vira PNG/JPEG na hora
 const ins=await p.$$("input[type=file]");let usado=false;
 for(const i of ins){const ac=await i.getAttribute("accept")||"";if(/image/.test(ac)&&!usado){await i.setInputFiles(arqBmp);usado=true;}}
 await p.waitForTimeout(900);
 const fmt=await I(()=>(window.__terramarInst.state.portrait||"").slice(0,15));
 chk("arte em BMP é convertida ao escolher ("+fmt+")",/^data:image\/(png|jpeg)/.test(fmt));
 await p.waitForTimeout(2000);await abre();
 // o bug relatado: reabrir e entrar por "Continuar" (só sai do portal) — a arte tem que aparecer na ficha
 await I(()=>window.__terramarInst.setState({titulo:false,portal:false,tab:"identidade"}));await p.waitForTimeout(600);
 chk("ao reabrir e continuar, a foto aparece na ficha",await I(()=>!!window.__terramarInst.state.portrait&&!!document.querySelector('img[alt="Retrato do herói"]')));
 chk("e continua lá depois de reabrir o app",await I(()=>/^data:image\/(png|jpeg)/.test((window.__terramarInst.state.portraits||{})["Ana Lúcia"]||"")));
 // 2) sessão antiga com arte AVIF/BMP gravada direto: aceita ao reabrir
 await I(u=>{const s=JSON.parse(localStorage.getItem("terramar:ficha"));s.portraits={"Ana Lúcia":u};const j=JSON.stringify(s);const f=()=>{localStorage.setItem("terramar:ficha",j);localStorage.setItem("tmo:artesRecuperadas","5.6.2");};f();addEventListener("pagehide",f);},urlBmp);
 await abre();
 chk("arte guardada em BMP é aceita ao reabrir",await I(()=>/^data:image\/bmp/.test((window.__terramarInst.state.portraits||{})["Ana Lúcia"]||"")));
 // 3) o caso do bug: a arte sumiu da ficha, mas existe numa cópia de segurança de antes
 await I(async u=>{
   const s=JSON.parse(localStorage.getItem("terramar:ficha"));const antiga=JSON.parse(JSON.stringify(s));antiga.portraits={"Ana Lúcia":u,"Bruno":"data:image/png;base64,iVBORw0KGgo="};
   await window.__terramarBackups.guardar(JSON.stringify(antiga),"automático",false);
   s.portraits={};const j=JSON.stringify(s);const f=()=>{localStorage.setItem("terramar:ficha",j);localStorage.removeItem("tmo:artesRecuperadas");};f();addEventListener("pagehide",f);},urlBmp);
 await abre();
 await I(()=>window.__terramarInst.setState({titulo:false,portal:false}));
 await p.waitForFunction(()=>!!(window.__terramarInst.state.portraits||{})["Ana Lúcia"],null,{timeout:8000}).catch(()=>{});
 const rec=await I(()=>({ana:((window.__terramarInst.state.portraits||{})["Ana Lúcia"]||"").slice(0,15),bruno:!!(window.__terramarInst.state.portraits||{})["Bruno"],atual:(window.__terramarInst.state.portrait||"").slice(0,15),marca:localStorage.getItem("tmo:artesRecuperadas")}));
 chk("arte perdida volta sozinha da cópia de segurança, já convertida "+JSON.stringify(rec),/^data:image\/(png|jpeg)/.test(rec.ana)&&/^data:image\/(png|jpeg)/.test(rec.atual));
 chk("herói que não existe mais e arte PNG não são ressuscitados",!rec.bruno);
 chk("a recuperação fica marcada (roda uma vez só por versão)",rec.marca==="5.6.2");
 // (o app grava a ficha ao fechar; o teste regrava a dele por último)
 // apagar a arte depois disso: não volta ao reabrir
 await I(()=>window.__terramarInst.setState({portraits:{},portrait:null}));await p.waitForTimeout(2200);await abre();await p.waitForTimeout(3500);
 chk("arte apagada de propósito depois não volta",await I(()=>!(window.__terramarInst.state.portraits||{})["Ana Lúcia"]));
 chk("sem erros: "+erros.join(" | "),!erros.length);
 console.log(ok?"V5.6.2 OK":"V5.6.2 FALHOU");await br.close();process.exit(ok?0:1);
})();
