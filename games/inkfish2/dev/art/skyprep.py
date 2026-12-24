# sky.png and ray.png in, textures out: python3 -I skyprep.py <packages folder> <photos folder> <out folder>, then cwebp.
import sys; sys.path.append(sys.argv[1]); import numpy as np; from PIL import Image
d,o=sys.argv[2:]
Image.open(d+'/sky.png').convert('RGB').save(o+'/sky.png')
im=np.asarray(Image.open(d+'/ray.png').convert('RGB'),float)
r,g,b=im[...,0],im[...,1],im[...,2]
ex=g-np.maximum(r,b)            # how green: the background is pure green
bg=np.median(im[:20,:20].reshape(-1,3),0); print('bg',bg)
full=bg[1]-max(bg[0],bg[2]); a=np.clip(1.12-ex/(full*.85),0,1); a=np.where(ex<full*.18,1,a)
rgb=im.copy(); rgb[...,1]=np.where(a<.99,np.minimum(g,np.maximum(r,b)*1.05),g)
out=np.dstack([rgb,a*255]).clip(0,255).astype(np.uint8)
ys,xs=np.where(a>.5); print(xs.min(),xs.max(),ys.min(),ys.max())
Image.fromarray(out,'RGBA').resize((512,512),Image.LANCZOS).save(o+'/ray.png')
c=Image.new('RGB',(1500,512),(30,10,60)); c.paste(Image.open(o+'/sky.png').resize((988,512)),(0,0)); q=Image.open(o+'/ray.png'); c.paste(q,(988,0),q); c.save(o+'/both.png')
