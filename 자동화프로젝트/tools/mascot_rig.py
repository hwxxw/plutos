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
VARIANTS={"blue":(8,96,244),"sky":(98,164,255),"indigo":(36,52,150),"steel":(94,120,196),"navy":(24,34,94)}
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

# ── 의상: 물방울이 직접 입는 옷 (몸통 실루엣에 꼭 맞게 만든다) ──
OUTF=f"{OUT}/outfit"
os.makedirs(OUTF,exist_ok=True)
def save_rgba(name,alpha,rgb):
    rgba=np.zeros((H,W,4),np.uint8); rgba[...,:3]=np.clip(rgb,0,255).astype(np.uint8); rgba[...,3]=np.clip(alpha*255+0.5,0,255)
    Image.fromarray(rgba[y0:y1,x0:x1]).save(f"{OUTF}/{name}.png",optimize=True)
def soft_inside(e,scale):  # e: 타원 거리(1=경계), 1.5px 부드럽게
    return np.clip((1-e)*scale/1.5+0.5,0,1)
ell=lambda cx,cy,rx,ry:np.sqrt(((X-cx)/rx)**2+((Y-cy)/ry)**2)
# 후드티: 얼굴 구멍만 남기고 몸 전체(꼭지 포함)를 덮는다
FAB=np.array([42,59,143.]); RIM=np.array([28,40,108.]); POCK=np.array([56,78,170.]); STR=np.array([253,248,238.])
face=soft_inside(ell(627,650,315,245),245)
rim=soft_inside(ell(627,650,345,272),272)*(1-face)
hood_a=body*(1-face)
rgb=np.zeros((H,W,3))+FAB
rgb=rgb*(1-rim[...,None])+RIM*rim[...,None]
pocket=(Y>=955)&(Y<=1062)&(np.abs(X-627)<(150+(Y-955)*0.35))
rgb[pocket]=POCK
rgb[(Y>=955)&(Y<=962)&(np.abs(X-627)<150)]=RIM
hem=(Y>=1062)
rgb[hem]=RIM
for sx in (572,682):
    st=(np.abs(X-sx)<6)&(Y>=885)&(Y<=985)
    rgb[st]=STR
    ag=(X-sx)**2+(Y-990)**2<11**2
    rgb[ag]=STR
save_rgba("hoodie",hood_a,rgb)
save_rgba("hoodie_armL",sil*armL_lay,np.zeros((H,W,3))+FAB)
save_rgba("hoodie_armR",sil*armR_lay,np.zeros((H,W,3))+FAB)
save_rgba("hoodie_joints",sil*(disc(985,735,54)|disc(256,812,42)),np.zeros((H,W,3))+FAB)
# 셔츠: 입 아래 목선부터 몸통 아래까지 흰 셔츠 (단추·깃은 Mascot.tsx 에서 그린다)
neck=np.clip((Y-np.maximum(700,895-0.36*np.abs(X-627)))/1.5+0.5,0,1)  # V 넥
shirt_a=body*neck
srgb=np.zeros((H,W,3))+np.array([255,255,255.])
shade=np.clip((np.abs(X-627)-250)/200,0,1)[...,None]
srgb=srgb*(1-shade*0.12)+np.array([200,214,245.])*shade*0.12
save_rgba("shirt",shirt_a,srgb)
print("outfits ok")
