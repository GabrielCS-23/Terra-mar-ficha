import json, glob, os, sys
from PIL import Image
import numpy as np
D=sys.argv[1] if len(sys.argv)>1 else "/tmp/aud"
def lum(a):
    a=a/255.0; a=np.where(a<=0.03928,a/12.92,((a+0.055)/1.055)**2.4)
    return 0.2126*a[...,0]+0.7152*a[...,1]+0.0722*a[...,2]
res={"contraste":[],"cortes":{},"sobre":{},"semNome":{},"imgs":{},"ruim":{},"fora":{}}
for js in sorted(x for x in glob.glob(D+"/*.json") if not x.endswith("contraste.json")):
    nome=os.path.basename(js)[:-5]; d=json.load(open(js))
    if "erro" in d: print("ERRO",nome,d); continue
    im=np.asarray(Image.open(D+"/"+nome+".png").convert("RGB")).astype(float); L=lum(im); H,W=L.shape
    for t in d["textos"]:
        x0,y0=int(max(0,t["x"])),int(max(0,t["y"])); x1,y1=int(min(W,t["x"]+t["w"])),int(min(H,t["y"]+t["h"]))
        if x1-x0<3 or y1-y0<3: continue
        dentro=L[y0:y1,x0:x1]
        g=3; X0,Y0,X1,Y1=max(0,x0-g),max(0,y0-g),min(W,x1+g),min(H,y1+g)
        anel=np.concatenate([L[Y0:y0,X0:X1].ravel(),L[y1:Y1,X0:X1].ravel(),L[y0:y1,X0:x0].ravel(),L[y0:y1,x1:X1].ravel()])
        if anel.size<4: continue
        fundo=np.median(anel)
        lo,hi=np.percentile(dentro,2),np.percentile(dentro,98)
        txt = lo if abs(lo-fundo)>abs(hi-fundo) else hi
        c=(max(txt,fundo)+0.05)/(min(txt,fundo)+0.05)
        lim=2.2 if (t["fs"]>=15 or (t["fs"]>=13 and str(t["fw"]) in ("700","800","900","bold"))) else 2.8
        if c<lim: res["contraste"].append((round(c,2),nome,t["s"],t["t"],t["fs"],(x0,y0,x1,y1)))
    for k in ["cortes","sobre","semNome","imgs","ruim","fora"]:
        for it in d[k]:
            key=json.dumps({a:b for a,b in it.items() if a not in ("sw","cw","pct")},ensure_ascii=False)
            res[k].setdefault(key,[]).append(nome)
res["contraste"].sort()
print("== CONTRASTE baixo:",len(res["contraste"]))
agr={}
for c,nome,s,t,fs,box in res["contraste"]:
    agr.setdefault((s,t),[]).append((c,nome))
for (s,t),v in sorted(agr.items(),key=lambda kv:min(x[0] for x in kv[1]))[:int(os.environ.get("MAX","60"))]:
    print(f"  {min(x[0] for x in v):.2f} [{len(v)}x] {s} «{t}» em: {', '.join(sorted(set(n for _,n in v)))[:120]}")
for k in ["ruim","semNome","imgs","fora","cortes","sobre"]:
    print("==",k,len(res[k]))
    for key,ns in list(res[k].items())[:int(os.environ.get("MAXK","25"))]:
        print("  ",key[:170],"→",len(ns),"telas:",", ".join(sorted(set(ns)))[:110])
json.dump({"contraste":res["contraste"]},open(D+"/contraste.json","w"))
