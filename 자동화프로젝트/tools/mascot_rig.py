import numpy as np, os
from PIL import Image
from scipy import ndimage as ndi
SRC="/home/user/plutos/자동화프로젝트/remotion/public/character/mascot.png"
OUT="/home/user/plutos/자동화프로젝트/remotion/public/character/rig"
os.makedirs(OUT,exist_ok=True)
im = np.asarray(Image.open(SRC).convert("RGB")).astype(float)
H,W,_=im.shape
cream=np.array([253,248,238.]); blue=np.array([8,96,244.])
v=blue-cream
a=np.clip(((im-cream)@v)/(v@v),0,1)
solid=a>0.5
lab,n=ndi.label(~solid)
ext = lab==lab[0,0]
ext_d = ndi.binary_dilation(ext,iterations=3)
sil = np.where(ext_d, a, 1.0)          # silhouette alpha, holes filled
smile_m = ndi.binary_dilation(lab==4,iterations=3)
smile = np.where(smile_m, 1-a, 0.0)    # cream smile alpha
Y,X=np.mgrid[0:H,0:W]
armR_own = (X>992)&(Y>600)&(Y<791)
disc=lambda cx,cy,r:(X-cx)**2+(Y-cy)**2<r*r
armR_lay = armR_own|disc(985,735,55)
armL_own = (X<244)&(Y>763)&(Y<940)
armL_lay = armL_own|disc(256,812,55)
legL_own = (X>=330)&(X<=553)&(Y>1092)
legL_lay = legL_own|disc(498,1078,58)
legR_own = (X>=667)&(X<=900)&(Y>1092)
legR_lay = legR_own|disc(722,1078,58)
body = sil*~(armR_own|armL_own|legL_own|legR_own)
x0,y0,x1,y1=100,50,1160,1220
# 등장인물 색 — 같은 캐릭터를 색만 바꿔 여러 인물로 쓴다
VARIANTS={"blue":(8,96,244),"sky":(98,164,255),"indigo":(36,52,150)}
def save(name,alpha,col):
    rgba=np.zeros((H,W,4),np.uint8); rgba[...,3]=np.clip(alpha*255+0.5,0,255)
    cols=VARIANTS.items() if col is None else [("",col)]
    for vn,c in cols:
        rgba[...,:3]=c
        d=f"{OUT}/{vn}" if vn else OUT
        os.makedirs(d,exist_ok=True)
        Image.fromarray(rgba[y0:y1,x0:x1]).save(f"{d}/{name}.png",optimize=True)
B=None; C=(253,248,238)
save("body",body,B); save("smile",smile,C)
save("armR",sil*armR_lay,B); save("armL",sil*armL_lay,B)
save("legL",sil*legL_lay,B); save("legR",sil*legR_lay,B)
print("ok",x1-x0,y1-y0)
joints = sil*(disc(985,735,54)|disc(256,812,42)|disc(498,1080,40)|disc(722,1080,40))
save("joints",joints,B)
print("joints ok")
