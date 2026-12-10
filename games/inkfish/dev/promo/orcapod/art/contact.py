"""Line-up of the cut sprites at real length. Run from this folder: python3 contact.py"""
import os
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__))
FT=[("newborn",7.5),("juvenile",15),("sprouter",20),("mother",22),("bull",26),("grandma",21),("pair",22),("salmon",3)]
PXFT=30; GAP=30; PADX=30
def make(bg,name):
    ims=[(Image.open(f"{H}/cut/{k}.png").convert("RGBA"),ft) for k,ft in FT]
    sc=[(im.resize((round(ft*PXFT),round(im.height*ft*PXFT/im.width)),Image.LANCZOS)) for im,ft in ims]
    W=sum(i.width for i in sc)+GAP*(len(sc)-1)+2*PADX; Hh=max(i.height for i in sc)+120
    c=Image.new("RGBA",(W,Hh),bg); x=PADX
    for i in sc:
        c.alpha_composite(i,(x,Hh-60-i.height)); x+=i.width+GAP
    c.convert("RGB").save(f"{H}/{name}"); print(name,c.size)
make((0x1f,0x6f,0xb5,255),"contact.png"); make((255,255,255,255),"lineup-white.png")
