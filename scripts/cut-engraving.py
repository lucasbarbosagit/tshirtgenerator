# Prepara uma gravura clara em fundo preto para `public/figures`: tira o fundo,
# amplia e separa as partes douradas em uma mascara, que recebe a cor da arte.
# uso: python scripts/cut-engraving.py <origem> <nome> <pasta de saida> [corte]
# "corte" (0.10 se nada for dito) sobe quando ha um brilho escuro atras do
# personagem: o que for mais apagado que isso sai com o fundo.
# Gera <nome>.webp, <nome>-accent.webp e uma prova em PNG. Precisa de Pillow e numpy.
import sys
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
src,name,out=sys.argv[1:4];CUT=float(sys.argv[4]) if len(sys.argv)>4 else .10
im=Image.open(src).convert('RGB');K=2.2
im=im.resize((round(im.width*K),round(im.height*K)),Image.LANCZOS)
im=im.filter(ImageFilter.UnsharpMask(3,130,2))
a=np.asarray(im).astype(np.float32)/255
edge=np.concatenate([a[:40].reshape(-1,3),a[-40:].reshape(-1,3),a[:,:20].reshape(-1,3)])
bg=np.median(edge,0);L=a.max(2)
# assunto: claro depois de um borrao leve, fechado e sem gravilha
soft=np.asarray(im.filter(ImageFilter.GaussianBlur(2.2)).convert('L')).astype(np.float32)/255
m=Image.fromarray(((soft>bg.max()+CUT)*255).astype('uint8'))
def grow(i,r):
    for _ in range(r):i=i.filter(ImageFilter.MaxFilter(3))
    return i
def shrink(i,r):
    for _ in range(r):i=i.filter(ImageFilter.MinFilter(3))
    return i
m=shrink(grow(m,9),7)
# so o maior bloco: solta o resto
w,h=m.size;p=m.load();best=None;lab=m.copy();n=0
arr=np.asarray(m);seen=np.zeros_like(arr)
keep=np.zeros((h,w),bool);cur=m.copy()
for y in range(0,h,8):
    for x in range(0,w,8):
        if cur.getpixel((x,y))==255:
            ImageDraw.floodfill(cur,(x,y),128);b=np.asarray(cur)==128;n=b.sum()
            if n>2500:keep|=b
            cur.paste(1,mask=Image.fromarray((b*255).astype('uint8')))
k=Image.fromarray((keep*255).astype('uint8'))
# buracos pequenos sao sombra do desenho; os grandes sao fundo de verdade
inv=Image.fromarray(((~keep)*255).astype('uint8'));
for y in range(0,h,8):
    for x in range(0,w,8):
        if inv.getpixel((x,y))==255:
            ImageDraw.floodfill(inv,(x,y),128);b=np.asarray(inv)==128
            touch=b[0].any() or b[-1].any() or b[:,0].any() or b[:,-1].any()
            if not touch and b.sum()<w*h*.02:keep|=b
            inv.paste(1,mask=Image.fromarray((b*255).astype('uint8')))
al=Image.fromarray((keep*255).astype('uint8')).filter(ImageFilter.GaussianBlur(3.5))
al=np.clip((np.asarray(al).astype(np.float32)/255-.35)/.4,0,1)
# niveis: o fundo do papel vira preto e o creme abre
lo=bg.max()+.02;c=np.clip((a-lo)/(.93-lo),0,1)
V=c.max(2);S=np.where(V>.02,(V-c.min(2))/np.maximum(V,.02),0)
S=np.asarray(Image.fromarray((np.clip(S,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)/255
mass=np.asarray(Image.fromarray(((S>.42)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(16))).astype(np.float32)/255
t=np.clip((S-.36)/.2,0,1)*np.clip((mass-.3)/.2,0,1);g=t*t*(3-2*t)
gray=V[...,None]*np.array([242,238,227])/255
base=gray*(1-g[...,None]);acc=np.clip(g*V*1.12,0,1)*al
ys,xs=np.nonzero(al>.1);box=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
B=Image.fromarray((np.dstack([base,al])*255).astype('uint8'),'RGBA').crop(box)
W=np.full(a.shape,255,'uint8');A=Image.fromarray(np.dstack([W,(acc*255).astype('uint8')]),'RGBA').crop(box)
B.save(f'{out}/{name}.webp',quality=84,method=6);A.save(f'{out}/{name}-accent.webp',quality=70,alpha_quality=80,method=6)
import os;print(B.size,os.path.getsize(f'{out}/{name}.webp'),os.path.getsize(f'{out}/{name}-accent.webp'))
s=Image.new('RGB',(1800,620))
for i,(f,col) in enumerate((('#4a4a4d','#dda83c'),('#f4f4f2','#c91d17'),('#7d1620','#6188ff'))):
    q=Image.new('RGB',B.size,f);q.paste(B,(0,0),B);q.paste(Image.new('RGB',B.size,col),(0,0),A);q.thumbnail((590,610));s.paste(q,(i*600,0))
s.save(f'{out}/{name}-prova.png')
