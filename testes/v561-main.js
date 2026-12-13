// v5.6.1 (processo principal): a janela do YouTube (vídeos sem incorporação) com um Electron de mentira.
// Confere: reaproveitar a janela entre faixas, pausa ociosa ao parar, mudo durante anúncio, qualidade baixa
// quando escondida e o estado "carregando".
const Module=require("module"),path=require("path"),fs=require("fs"),os=require("os");
let ok=true;const chk=(n,v)=>{console.log(v?"ok  ":"FALHA",n);if(!v)ok=false;};
// objeto que aceita qualquer coisa (propriedades e chamadas viram ele mesmo)
const qq=()=>{const f=function(){return p;};const p=new Proxy(f,{get:(t,k)=>k==="then"?undefined:(k===Symbol.toPrimitive?()=>"":(k in t?t[k]:p)),apply:()=>p});return p;};
const handlers={},janelas=[];
let fakeYT=null; // a "página do YouTube" da janela escondida
class FakeWC{
  constructor(yt){this.yt=yt;this.enviados=[];this.mudo=false;this.ev={};this.session=qq();this.mainFrame=qq();}
  on(n,f){(this.ev[n]=this.ev[n]||[]).push(f);} once(n,f){this.on(n,f);}
  send(c,o){this.enviados.push(o);}
  setUserAgent(){} getUserAgent(){return "Mozilla/5.0 Chrome/126 Electron/31.0.0";}
  setWindowOpenHandler(){} setAudioMuted(v){this.mudo=v;} isDestroyed(){return false;}
  executeJavaScript(code){
    if(!this.yt) return Promise.resolve(null);
    const Y=fakeYT;
    if(/loadVideoById/.test(code)){ const id=/loadVideoById\("([^"]+)"\)/.exec(code)[1]; Y.vid=id; Y.st=3; Y.pos=0; Y.loads.push(id); return Promise.resolve(true); }
    if(/setPlaybackQualityRange/.test(code)){ Y.qual.push(/setPlaybackQualityRange\("([a-z]+)"/.exec(code)[1]); return Promise.resolve(null); }
    if(/pauseVideo/.test(code)){ Y.st=2; return Promise.resolve(null); }
    if(/playVideo/.test(code)){ Y.st=1; return Promise.resolve(null); }
    if(/setVolume/.test(code)){ return Promise.resolve(null); }
    if(/seekTo/.test(code)){ return Promise.resolve(null); }
    if(/movie_player/.test(code) && /getPlayerState/.test(code)){ // YT_LER
      if(!Y.vid) return Promise.resolve(null);
      return Promise.resolve({ad:Y.ad,st:Y.st,pos:Y.pos,dur:215000,vid:Y.vid,erro:"",titulo:"Faixa "+Y.vid,tocando:Y.st===1,carregando:Y.st===3,fim:false});
    }
    return Promise.resolve(null);
  }
}
class FakeBW{
  constructor(op){const yt=!!(op&&op.webPreferences&&op.webPreferences.partition==="persist:youtube");this.yt=yt;this.webContents=new FakeWC(yt);this.destruido=false;this.visivel=false;this.ev={};this.urls=[];janelas.push(this);}
  loadURL(u){this.urls.push(u);if(this.yt){const id=/v=([A-Za-z0-9_-]{11})/.exec(u)[1];fakeYT.vid=id;fakeYT.st=1;fakeYT.pos=0;fakeYT.paginas++;}return Promise.resolve();}
  loadFile(){return Promise.resolve();} on(n,f){(this.ev[n]=this.ev[n]||[]).push(f);} once(n,f){this.on(n,f);}
  isDestroyed(){return this.destruido;} destroy(){this.destruido=true;} show(){this.visivel=true;} hide(){this.visivel=false;} focus(){}
  removeMenu(){} setMenu(){} isMinimized(){return false;} restore(){} close(){} setTitle(){} maximize(){} setBounds(){} getBounds(){return {x:0,y:0,width:1,height:1};} isVisible(){return this.visivel;}
  static getAllWindows(){return janelas.filter(j=>!j.destruido);}
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"v561m-"));
const electron={
  app:Object.assign(qq(),{isPackaged:false,getPath:()=>tmp,getVersion:()=>"5.6.1",requestSingleInstanceLock:()=>true,on(){},quit(){},whenReady:()=>Promise.resolve()}),
  BrowserWindow:FakeBW, Menu:qq(), dialog:qq(), shell:qq(), screen:qq(), webFrameMain:qq(),
  ipcMain:{handle:(n,f)=>{handlers[n]=f;},on:(n,f)=>{handlers["on:"+n]=f;},removeHandler(){}},
  session:{defaultSession:qq(),fromPartition:()=>qq()}
};
const carregaOrig=Module._load;
Module._load=function(req,...r){ if(req==="electron") return electron; if(req==="electron-updater") throw new Error("sem updater"); return carregaOrig.call(this,req,...r); };
const espera=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  fakeYT={vid:null,st:-1,pos:0,ad:false,loads:[],qual:[],paginas:0};
  require(path.join(__dirname,"../app/main.js"));
  await espera(300);
  const principal=janelas.filter(j=>!j.yt).pop();
  const cmd=c=>handlers["yt:cmd"]({sender:principal.webContents},c);
  const ytJanelas=()=>janelas.filter(j=>j.yt);
  chk("o comando do YouTube existe",typeof handlers["yt:cmd"]==="function");
  // primeira faixa: abre a janela
  await cmd({c:"load",ref:"AAAAAAAAAAA",vol:60});await espera(1200);
  chk("primeira faixa abre uma janela do YouTube",ytJanelas().length===1&&fakeYT.paginas===1);
  const ev=()=>principal.webContents.enviados;
  chk("a faixa fica pronta e informa o tempo",ev().some(e=>e.e==="pronto")&&ev().some(e=>e.e==="tempo"));
  chk("escondida, a qualidade vai para 144p ("+fakeYT.qual.join(",")+")",fakeYT.qual.includes("tiny"));
  // segunda e terceira faixas: mesma janela, sem recarregar a página
  await cmd({c:"load",ref:"BBBBBBBBBBB",vol:60});await espera(700);
  await cmd({c:"load",ref:"CCCCCCCCCCC",vol:60});await espera(700);
  chk("outras faixas reaproveitam a mesma janela (janelas "+ytJanelas().length+", páginas "+fakeYT.paginas+", trocas "+fakeYT.loads.join(",")+")",ytJanelas().length===1&&fakeYT.paginas===1&&fakeYT.loads.join(",")==="BBBBBBBBBBB,CCCCCCCCCCC");
  // carregando
  fakeYT.st=3;principal.webContents.enviados.length=0;await espera(700);
  chk("enquanto o YouTube carrega, avisa carregando e não 'tocando'",ev().some(e=>e.e==="tempo"&&e.carregando===true&&e.tocando===false));
  fakeYT.st=1;
  // anúncio: muda na hora, volta o som depois
  fakeYT.ad=true;await espera(700);
  const w=ytJanelas()[0];
  chk("anúncio: a janela fica muda e a ficha é avisada",w.webContents.mudo===true&&ev().some(e=>e.e==="anuncio"));
  fakeYT.ad=false;await espera(700);
  chk("fim do anúncio: o som volta",w.webContents.mudo===false);
  // mostrar o vídeo sobe a qualidade; esconder volta a 144p
  fakeYT.qual.length=0;await cmd({c:"mostrar",v:true});await espera(100);
  chk("à mostra, qualidade boa ("+fakeYT.qual.join(",")+")",w.visivel&&fakeYT.qual.includes("large"));
  fakeYT.qual.length=0;await cmd({c:"mostrar",v:false});await espera(100);
  chk("escondida de novo, 144p",!w.visivel&&fakeYT.qual.includes("tiny"));
  // parar: pausa e mantém a janela (fecha só depois de ficar ociosa)
  await cmd({c:"parar"});await espera(200);
  chk("parar pausa sem fechar a janela",!w.destruido&&fakeYT.st===2);
  await cmd({c:"load",ref:"DDDDDDDDDDD",vol:60});await espera(700);
  chk("tocar de novo depois de parar volta na mesma janela",ytJanelas().length===1&&!w.destruido&&fakeYT.loads.includes("DDDDDDDDDDD"));
  console.log(ok?"V5.6.1 PRINCIPAL OK":"V5.6.1 PRINCIPAL FALHOU");process.exit(ok?0:1);
})().catch(e=>{console.log("FALHA erro:",e&&e.stack||e);process.exit(1);});
