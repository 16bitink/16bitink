"""The lantern crab's four poses, cut out and set on one line: python3 -I prep.py <packages folder> <out folder>
Out come crab.webp and crab_n.webp, a 2 x 2 sheet: the body without legs, two loose legs, claws up, hidden.
Feet stand on the foot of each cell. src/play/crabLegs.ts knows where the legs lie on the sheet and where they join the body."""
import sys, os, runpy
here = os.path.dirname(os.path.abspath(__file__)); pk, out = sys.argv[1:3]
sys.argv = ['prep.py', pk, here, out, out]  # no jobs: only its tools
T = runpy.run_path(os.path.join(here, '../ice/prep.py')); np, Image = T['np'], T['Image']
CW, CH = 640, 360; FOOT = 4
# Where the middle of the shell is, and the scale that makes the shell equally wide in every pose.
POSES = ((0, 0, 320, .86), (0, 1, 320, .96), (1, 1, 322, .78))
im = Image.open(f'{here}/crab.png').convert('RGB'); rgb, a = T['cut'](im, True)
raw = np.asarray(im, dtype=float); paper = (raw.min(-1) > 236) & (np.ptp(raw, axis=-1) < 7)  # white paper shut in between the legs
paper[:185] = False; paper[CH:CH+185] = False; paper[:, CW:] = False; paper[:, 235:405] = False  # not the shine on shell and claws
a = a*(1-np.clip(T['gauss'](paper.astype(float), 1.2)*2.2, 0, 1)); rgb = T['bleed'](np.where(paper[..., None], 60, rgb), a)
whole = a.copy()  # with legs, to find the feet
# The left legs, cut along their edges on crab.png, and where each goes in the free cell: left, top, right, bottom on the photo, then x, y there.
LEGS = ((((120,160),(140,160),(180,177),(168,201),(143,201),(133,191),(127,188),(122,203),(113,212),(110,215),(108,228),(84,258),(79,262),(79,298),(60,298),(48,250),(60,212),(78,196),(100,168)), (48,156,216,300), (20, 20)),
        (((143,200),(170,197),(170,233),(152,231),(151,238),(147,252),(140,268),(127,282),(128,318),(100,302),(99,262),(109,238),(116,223),(125,211),(135,202)), (96,192,216,318), (300, 20)))
EDGE, UP = 164, 1.5  # the claw covers the legs from here on, so the last bit is drawn out behind it
SHELL = ((0,0),(128,0),(138,140),(179,176),(171,184),(167,196),(165,210),(165,226),(168,242),(168,360),(0,360))  # all that is leg, left of the claw
D = T['ImageDraw']
def inside(points, size, soft=.6):
    m = Image.new('L', (size[0]*4, size[1]*4)); D.Draw(m).polygon([(x*4, y*4) for x, y in points], fill=255)
    return T['gauss'](np.asarray(m.resize(size, Image.LANCZOS), dtype=float)/255, soft)
legs = []
for points, (l, t, r, b), at in LEGS:
    c, m = rgb[:CH, :CW].copy(), a[:CH, :CW]*inside(points, (CW, CH))
    for x in range(EDGE, r): c[:, x], m[:, x] = c[:, EDGE-1], m[:, EDGE-1]
    legs.append((T['rgba'](T['bleed'](c, m), m).crop((l, t, r, b)).resize((round((r-l)*UP), round((b-t)*UP)), Image.LANCZOS), at))
gone = inside(SHELL[1:] , (CW, CH)); gone[:, :120] = np.where(np.arange(CH)[:, None] > 152, 1, gone[:, :120])
gone[:150] = 0; a[:CH, :CW] *= (1-gone)*(1-gone[:, ::-1])
pic = T['rgba'](rgb, a); sheet = np.zeros((CH*2, CW*2, 4)); N = np.zeros((CH*2, CW*2, 3), np.uint8)
for cx, cy, mid, k in POSES:
    c = pic.crop((cx*CW, cy*CH, cx*CW+CW, cy*CH+CH)); ys = np.where((whole[cy*CH:cy*CH+CH, cx*CW:cx*CW+CW] > .5).any(1))[0]
    c = c.resize((round(CW*k), round(CH*k)), Image.LANCZOS); foot = round((ys.max()+1)*k); v = np.asarray(c, dtype=float)
    x0, y0 = round(CW/2-mid*k), CH-FOOT-foot; cell = np.zeros((CH, CW, 4))
    sx, sy = max(0, -x0), max(0, -y0); part = v[sy:min(v.shape[0], CH-y0), sx:min(v.shape[1], CW-x0)]
    cell[max(0, y0):max(0, y0)+part.shape[0], max(0, x0):max(0, x0)+part.shape[1]] = part
    print(cx, cy, 'top row', np.where((cell[..., 3] > 128).any(1))[0].min(), 'columns', np.where((cell[..., 3] > 128).any(0))[0][[0, -1]])
    z = T['gauss'](cell[..., 3]/255, 16)*70
    N[cy*CH:cy*CH+CH, cx*CW:cx*CW+CW] = np.asarray(T['normals'](z, T['gauss'](cell[..., :3].mean(-1), .7), .035)); sheet[cy*CH:cy*CH+CH, cx*CW:cx*CW+CW] = cell
for img, (x, y) in legs:
    v = np.asarray(img, dtype=float); h, w = v.shape[:2]; sheet[y:y+h, CW+x:CW+x+w] = v
    N[y:y+h, CW+x:CW+x+w] = np.asarray(T['normals'](T['gauss'](v[..., 3]/255, 9)*36, T['gauss'](v[..., :3].mean(-1), .7), .035))
small = lambda i: i.resize((1024, 576), Image.LANCZOS)
T['save'](small(Image.fromarray(sheet.clip(0, 255).astype(np.uint8))), 'crab'); T['save'](small(Image.fromarray(N)), 'crab_n', 88)
