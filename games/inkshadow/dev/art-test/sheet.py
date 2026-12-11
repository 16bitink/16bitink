import glob,os
from PIL import Image
rows=[]
for ch in('flint','rat'):
    for d in sorted(glob.glob(f'{ch}/Idle/animations/*/east')):
        fr=[Image.open(f) .convert('RGBA') for f in sorted(glob.glob(d+'/frame_*.png'))]
        rows.append((f'{ch}/{d.split("/")[3]}',fr))
S=3;W=max(len(f) for _,f in rows)*64*S+160;H=sum(f[0].height*S+8 for _,f in rows)
im=Image.new('RGBA',(W,H),(236,224,196,255))
from PIL import ImageDraw
dr=ImageDraw.Draw(im);y=0
for n,fr in rows:
    dr.text((4,y+4),n,fill=(40,30,20,255))
    for i,f in enumerate(fr): im.alpha_composite(f.resize((f.width*S,f.height*S),0),(160+i*64*S,y))
    y+=fr[0].height*S+8
im.convert('RGB').save('sheet.png');print(im.size,[(n,len(f),f[0].size) for n,f in rows])
