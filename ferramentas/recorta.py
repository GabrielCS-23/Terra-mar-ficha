import json,sys
from PIL import Image, ImageDraw, ImageFont
D=sys.argv[1]; alvos=json.loads(sys.argv[2]); out=sys.argv[3]
c=json.load(open(D+"/contraste.json"))["contraste"]
f=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",13)
crops=[]
for tela,txt in alvos:
    hit=[x for x in c if x[1]==tela and x[3].startswith(txt)]
    if not hit: print("sem",tela,txt); continue
    cv,_,s,t,fs,(x0,y0,x1,y1)=hit[0]
    im=Image.open(D+"/"+tela+".png").convert("RGB")
    pad=40; b=(max(0,x0-pad*3),max(0,y0-pad),min(im.width,x1+pad*3),min(im.height,y1+pad))
    cr=im.crop(b); d=ImageDraw.Draw(cr); d.rectangle((x0-b[0]-2,y0-b[1]-2,x1-b[0]+2,y1-b[1]+2),outline=(255,0,255))
    crops.append((f"{tela} · {t[:40]} · {cv}",cr))
W=max(x.width for _,x in crops); H=sum(x.height+22 for _,x in crops)
o=Image.new("RGB",(min(W,1600),H),(30,30,30)); d=ImageDraw.Draw(o); y=0
for lab,cr in crops: d.text((4,y+3),lab,fill=(255,255,0),font=f); o.paste(cr,(0,y+20)); y+=cr.height+22
o.save(out); print(o.size)
