# Green-screen photos of flying animals in, square textures out: python3 -I flyprep.py <packages folder> <photos folder> <out folder>
import sys; sys.path.append(sys.argv[1]); import numpy as np; from pathlib import Path; from PIL import Image
src,out=map(Path,sys.argv[2:4]); SIDE=512
sheet=Image.new('RGB',(SIDE*max(5,len(sys.argv)-4),SIDE),(40,60,120))
for i,name in enumerate(sys.argv[4:] or ['frillwing','frostwing','skyspear','cloakjaw','skimmer']):
    im=np.asarray(Image.open(src/f'{name}.png').convert('RGB'),float); r,g,b=im[...,0],im[...,1],im[...,2]
    ex=g-np.maximum(r,b); bg=np.median(im[:20,:20].reshape(-1,3),0); full=bg[1]-max(bg[0],bg[2])
    a=np.clip(1.12-ex/(full*.85),0,1); a=np.where(ex<full*.18,1,a)
    rgb=im.copy(); rgb[...,1]=np.where(a<.99,np.minimum(g,np.maximum(r,b)*1.05),g)
    cut=Image.fromarray(np.dstack([rgb,a*255]).clip(0,255).astype(np.uint8))
    ys,xs=np.where(a>.5); box=(xs.min()-6,ys.min()-6,xs.max()+7,ys.max()+7); w,h=box[2]-box[0],box[3]-box[1]
    s=max(w,h); sq=Image.new('RGBA',(int(s),int(s)),(0,0,0,0)); sq.paste(cut.crop(box),(int((s-w)//2),int((s-h)//2)))
    pic=sq.resize((SIDE,SIDE),Image.LANCZOS); pic.save(out/f'{name}.webp',quality=88,method=6); sheet.paste(pic,(SIDE*i,0),pic); print(name,w,h)
sheet.save(out/'sheet.png')
