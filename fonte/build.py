#!/usr/bin/env python3
"""Monta ficha.html (app) = ficha original + ganchos online + online.js. Uso: python3 build.py"""
import json,sys
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))           # roda de qualquer pasta
_APP='app' if os.path.isdir('app') else os.path.join('..','app')   # no repositório: fonte/ ao lado de app/
ORIG=os.path.join(_APP,'ficha.original.html'); SAIDA=os.path.join(_APP,'ficha.html')
h=open(ORIG,encoding='utf8').read()
a='<script type="__bundler/template">';i=h.find(a)+len(a);j=h.find('</script>',i)
t=json.loads(h[i:j])
def troca(velho,novo):
    global t
    assert t.count(velho)==1,('nao achei/duplicado',velho[:60],t.count(velho))
    t=t.replace(velho,novo)
troca('window.terramarDesktop.gravarSessao){','window.terramarDesktop.gravarSessao && !window.__terramarAlheio){')
troca('        localStorage.setItem("terramar:ficha", bruto);','        if(!window.__terramarAlheio) localStorage.setItem("terramar:ficha", bruto);')
# sincronização sai do autosave: dispara em toda atualização, logo após o histórico
troca('    this.marcarHistorico();\n    clearTimeout(this._auto);','    this.marcarHistorico();\n    try{ var __c = window.__terramarCliente; if(__c && __c.mudou && this._pronto) __c.mudou(); }catch(e){}\n    clearTimeout(this._auto);')
troca('      window.__terramarAviso = (msg)=>this.say(String(msg), true);','      window.__terramarInst = this;\n      window.__terramarAviso = (msg)=>this.say(String(msg), true);')
# campo em foco recebe alterações remotas se a pessoa não está digitando
troca('if(!(k in m) || document.activeElement===el) return;','if(!(k in m) || (document.activeElement===el && !window.__terramarLiberar)) return;')
troca('    this.setState({roll:o});\n    this.logRoll(','    this.setState({roll:o});\n    try{ if(window.__terramarRolagem) window.__terramarRolagem(o); }catch(e){}\n    this.logRoll(')
# --- v3.6: aplicar ficha vinda da mesa substitui de verdade (antes, foto removida voltava: o saneador mantinha a anterior)
troca('img: (typeof v.img==="string" && /^data:image\\//.test(v.img)) ? v.img : base.img,','img: (typeof v.img==="string" && /^data:image\\//.test(v.img)) ? v.img : (window.__terramarExato ? null : base.img),')
troca('      },{...s.portraits}) : s.portraits,','      },window.__terramarExato ? {} : {...s.portraits}) : s.portraits,')
troca('/^data:image\\//.test(d.mapaImg)) ? d.mapaImg : s.mapaImg,','/^data:image\\//.test(d.mapaImg)) ? d.mapaImg : (window.__terramarExato ? null : s.mapaImg),')
troca('/^data:image\\//.test(d.mmDesenho)) ? d.mmDesenho : s.mmDesenho,','/^data:image\\//.test(d.mmDesenho)) ? d.mmDesenho : (window.__terramarExato ? null : s.mmDesenho),')
# --- v3.6: ficha do outro jogador abre sobre uma base em branco (antes, campos vazios herdavam os do mestre, e ao voltar o nome do outro ficava na ficha do mestre)
troca('    selToken:null, mapMode:"mover"\n  };\n\n  _f = {};','    selToken:null, mapMode:"mover"\n  };\n  _branco = (()=>{ try{ return JSON.parse(JSON.stringify(this.state)); }catch(e){ return null; } })();\n\n  _f = {};')
troca('      return out;\n    };\n    const s = this.state;\n','      return out;\n    };\n    let s = this.state;\n    if(window.__terramarExato && this._branco){ s = {...this.state}; const __L=["heroes","night","tema","volMusica","uiZoom","mapaPriv"]; Object.keys(this.dadosFicha()).forEach(k=>{ if(__L.indexOf(k)<0 && k in this._branco) s[k]=JSON.parse(JSON.stringify(this._branco[k])); }); }\n')
# --- fase 1: correções ---
# seta dos selects: atributo sc-camel-view-box dentro de data-URL nunca é convertido -> SVG inválido
_v="data:image/svg+xml;utf8,&lt;svg xmlns='http://www.w3.org/2000/svg' sc-camel-view-box='0 0 12 12' fill='none' stroke='%238a6a33' stroke-width='1.6' stroke-linecap='round'&gt;&lt;path d='M2 4.5L6 8.5 10 4.5'/&gt;&lt;/svg&gt;"
assert t.count(_v)>=1
# ';' dentro do style quebra o parser de estilos do template (URL truncada -> ERR_INVALID_URL) e o atributo viewBox nao era convertido
t=t.replace(_v,"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='none' stroke='%238a6a33' stroke-width='1.6' stroke-linecap='round'%3E%3Cpath d='M2 4.5L6 8.5 10 4.5'/%3E%3C/svg%3E")
# nova ficha começa realmente vazia: nome único, sem retrato herdado, sem foto do mapa tático
troca('        const nome = "Novo aventureiro";\n','        let nome = "Novo aventureiro"; { let n=2; const usados=new Set(this.state.heroes.map(h=>h.nome)); usados.add(this.state.nome); while(usados.has(nome) || (this.state.portraits && this.state.portraits[nome])) nome = "Novo aventureiro "+(n++); }\n')
troca('habs:[], itens:[], historia:"", desvioManual:"", portrait:null, log:[],','habs:[], itens:[], historia:"", desvioManual:"", portrait:null, log:[],\n          mapaImg:null, mapaZoom:100, mapaGrade:55, mapaRot:0, mapaX:50, mapaY:50, bonusTreino:0, bonusTipo:true, racaSorteada:null, desvioSorteado:"", forja:null, formaIbins:null,')
# mapa: campo privado na ficha (não sincroniza; entra na exportação)
troca('    mapaImg:null, mapaZoom:100, mapaGrade:55, mapaRot:0, mapaX:50, mapaY:50, editor:null,','    mapaImg:null, mapaZoom:100, mapaGrade:55, mapaRot:0, mapaX:50, mapaY:50, editor:null, mapaPriv:[], fog:[], fogOn:false, tReg:{mover:false,soNaVez:false},')
troca('      mapaImg:s.mapaImg, mapaZoom:s.mapaZoom, mapaGrade:s.mapaGrade, uiZoom:s.uiZoom,','      mapaImg:s.mapaImg, mapaZoom:s.mapaZoom, mapaGrade:s.mapaGrade, uiZoom:s.uiZoom, mapaPriv:s.mapaPriv, fog:s.fog, fogOn:s.fogOn, tReg:s.tReg,')
troca('      mapaGrade: num(d.mapaGrade, s.mapaGrade, 100),',"""      mapaGrade: num(d.mapaGrade, s.mapaGrade, 100),
      mapaPriv: Array.isArray(d.mapaPriv) ? d.mapaPriv.slice(0,300).filter(i=>i && typeof i==="object" && typeof i.id==="string" && ["pin","trilha","livre","area","texto"].includes(i.tipo)).map(i=>{
        const f=v=>Math.max(0,Math.min(1,+v||0)), tx=(v,m)=>typeof v==="string"?v.slice(0,m):"";
        const o={id:i.id.slice(0,24), mapa:(typeof i.mapa==="string"&&/^[a-z0-9-]{2,24}$/.test(i.mapa))?i.mapa:"terra-mar", tipo:i.tipo, nome:tx(i.nome,60), nota:tx(i.nota,600), cor:/^#[0-9a-f]{6}$/i.test(i.cor)?i.cor:"#d8b46a", vis:"priv", de:{id:"eu",nome:"Você"}, ts:num(i.ts,0,9e15)};
        if(i.tipo==="pin"||i.tipo==="texto"){ o.x=f(i.x); o.y=f(i.y); o.cat=["cidade","vila","porto","templo","perigo","missao","tesouro","grupo","nota"].includes(i.cat)?i.cat:"nota"; }
        else o.pts=(Array.isArray(i.pts)?i.pts:[]).slice(0,500).map(q=>[f(q&&q[0]),f(q&&q[1])]);
        return o; }).filter(o=>!o.pts||o.pts.length>=2) : s.mapaPriv,""")
troca('mapaImg:null, mapaZoom:100, mapaGrade:55, mapaRot:0, mapaX:50, mapaY:50, bonusTreino:0,','mapaImg:null, mapaZoom:100, mapaGrade:55, mapaRot:0, mapaX:50, mapaY:50, mapaPriv:[], fog:[], fogOn:false, tReg:{mover:false,soNaVez:false}, bonusTreino:0,')
troca('  sistema:{t:"Opções",g:"XI",s:"Preferências de aparência, salvamento e auditoria do sistema."}\n};\n','  sistema:{t:"Opções",g:"XI",s:"Preferências de aparência, salvamento e auditoria do sistema."}\n};\ntry{ window.__terramarDados = {RACAS,CLASSE_LINHAS,CLASSES_UNICAS,ORIGENS,DIVINDADES,ENGRAMAS,ST_INFO,DANO_INFO,AT_INFO,ARMADURA_INFO,RAR_INFO,NACOES,TAB_META,TABS}; }catch(e){}\n')
troca('        {tecla:"Ctrl + K", acao:"Anotação rápida de qualquer aba"},','        {tecla:"Ctrl + K", acao:"Anotação rápida de qualquer aba"},\n        {tecla:"/  ou  Ctrl + Shift + F", acao:"Busca geral: habilidade, item, lugar ou regra"},\n        {tecla:"Ctrl + Shift + B", acao:"Backups e versões da ficha"},')
troca('      mapaGrade: num(d.mapaGrade, s.mapaGrade, 100),\n','      mapaGrade: num(d.mapaGrade, s.mapaGrade, 100),\n      fog: Array.isArray(d.fog) ? [...new Set(d.fog.map(n=>Math.round(+n)).filter(n=>n>=0&&n<96))] : s.fog,\n      fogOn: typeof d.fogOn==="boolean" ? d.fogOn : s.fogOn,\n      tReg: (d.tReg && typeof d.tReg==="object") ? {mover:!!d.tReg.mover, soNaVez:!!d.tReg.soNaVez} : s.tReg,\n')
troca('        aliado: typeof (t&&t.aliado)==="boolean" ? t.aliado : true\n      })) : s.tokens,','        aliado: typeof (t&&t.aliado)==="boolean" ? t.aliado : true,\n        dono: (t && typeof t.dono==="string" && t.dono) ? t.dono.slice(0,20) : null\n      })) : s.tokens,')
troca('Ficha de personagem · Versão 2.0 · Edição Áurea','Ficha de personagem · Versão 4.1 · Edição Áurea')
troca('_sistema:"fabulas-terra-mar", _versao:3,','_sistema:"fabulas-terra-mar", _versao:4, _app:"4.1.0",')
troca('    if(!d || typeof d!=="object" || d._sistema!=="fabulas-terra-mar") return false;\n    const num =','    if(!d || typeof d!=="object" || d._sistema!=="fabulas-terra-mar") return false;\n    try{ if(window.__terramarMigrar) d = window.__terramarMigrar(d).d; }catch(err){}\n    const num =')
exec(open('patches42.py',encoding='utf8').read())
exec(open('patches43.py',encoding='utf8').read())
exec(open('patches44.py',encoding='utf8').read())
exec(open('patches45.py',encoding='utf8').read())
exec(open('patches46.py',encoding='utf8').read())
exec(open('patches47.py',encoding='utf8').read())
exec(open('patches48.py',encoding='utf8').read())
exec(open('patches49.py',encoding='utf8').read())
exec(open('patches50.py',encoding='utf8').read())
exec(open('patches51.py',encoding='utf8').read())
exec(open('patches52.py',encoding='utf8').read())
exec(open('patches53.py',encoding='utf8').read())
exec(open('patches54.py',encoding='utf8').read())
exec(open('patches55.py',encoding='utf8').read())
exec(open('patches56.py',encoding='utf8').read())
exec(open('patches57.py',encoding='utf8').read())
exec(open('patches58.py',encoding='utf8').read())
exec(open('patches59.py',encoding='utf8').read())
exec(open('patches60.py',encoding='utf8').read())
exec(open('patches61.py',encoding='utf8').read())
import os
if os.environ.get('DUMP'): open('/tmp/tpl.txt','w',encoding='utf8').write(t)
js=open('tema.js',encoding='utf8').read()+open('granblue.js',encoding='utf8').read()+open('celular.js',encoding='utf8').read()+open('selects.js',encoding='utf8').read()+open('core-part.js',encoding='utf8').read()+open('ui-novo.js',encoding='utf8').read()+open('mapa.js',encoding='utf8').read()+open('extras.js',encoding='utf8').read()+open('busca.js',encoding='utf8').read()+open('tatica2.js',encoding='utf8').read()+open('musica.js',encoding='utf8').read()+open('relogio.js',encoding='utf8').read()+open('recompensas.js',encoding='utf8').read()+open('clima.js',encoding='utf8').read()+open('sistema.js',encoding='utf8').read()+open('limites.js',encoding='utf8').read()+open('rapido.js',encoding='utf8').read()+open('fluido.js',encoding='utf8').read()
open('online.js','w',encoding='utf8').write(js)
assert '</script>' not in js
troca('</body></html>','<script>\n'+js+'\n</script>\n</body></html>')
novo=json.dumps(t,ensure_ascii=False).replace('</','<\\/')
assert json.loads(novo.replace('<\\/','</'))==t
saida=h[:i]+'\n  '+novo+'\n  '+h[j:]
exec(open('posbuild.py',encoding='utf8').read())
open(SAIDA,'w',encoding='utf8').write(saida)
print('ok',len(t),'->',SAIDA)
