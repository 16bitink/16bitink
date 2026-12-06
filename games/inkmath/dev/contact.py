import sys
from PIL import Image
sz=sys.argv[1]; names=sys.argv[2].split(','); pre=sys.argv[3] if len(sys.argv)>3 else 'play-'
ims=[Image.open(f'dev/shots/{pre}{n}-{sz}.png') for n in names]
w,h=ims[0].size
k=len(ims); cols=min(k,5); rows=(k+cols-1)//cols
c=Image.new('RGB',(cols*w//2,rows*h//2))
for i,im in enumerate(ims):
    c.paste(im.resize((w//2,h//2)),((i%cols)*w//2,(i//cols)*h//2))
c.save(f'/tmp/claude-501/contact-{sz}.png')
