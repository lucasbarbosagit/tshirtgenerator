# Recorta um desenho de prancha antiga em papel claro para `public/figures`.
# uso: python scripts/cut-plate.py <origem> <saida.webp> <lado maior> "x,y x,y ..." [vazar]
# O contorno, em fracoes da imagem, isola o desenho dos vizinhos; o papel sai
# sozinho. O tom vem do canal mais claro, para o vermelho nao virar preto.
# "vazar" abre os vaos de papel cercados pelo desenho, como entre galhos.
# Precisa de Pillow e numpy.
import sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
src,out,side=sys.argv[1],sys.argv[2],int(sys.argv[3])
im=Image.open(src).convert('RGB');W,H=im.size
pts=[(float(x)*W,float(y)*H) for x,y in (p.split(',') for p in sys.argv[4].split())]
lasso=Image.new('L',im.size,0);ImageDraw.Draw(lasso).polygon(pts,fill=255)
a=np.asarray(im).astype(np.float32)/255
inside=np.asarray(lasso)>0
paper=np.percentile(a[inside],88,0)
diff=np.abs(np.asarray(im.filter(ImageFilter.GaussianBlur(W/1400))).astype(np.float32)/255-paper).max(2)
m=Image.fromarray(((diff>.1)&inside).astype('uint8')*255)
r=max(1,round(W/900))
for _ in range(r):m=m.filter(ImageFilter.MaxFilter(3))
for _ in range(r+3):m=m.filter(ImageFilter.MinFilter(3))
# de fora para dentro: vao claro dentro do desenho continua sendo desenho
pad=Image.new('L',(W+2,H+2),0);pad.paste(m,(1,1));ImageDraw.floodfill(pad,(0,0),128)
solid=np.asarray(pad)[1:-1,1:-1]!=128
# so o maior bloco
lab=Image.fromarray(solid.astype('uint8')*255);best=None
for y in range(0,H,12):
    for x in range(0,W,12):
        if lab.getpixel((x,y))==255:
            ImageDraw.floodfill(lab,(x,y),128);b=np.asarray(lab)==128
            if best is None or b.sum()>best.sum():best=b
            lab.paste(1,mask=Image.fromarray(b.astype('uint8')*255))
if 'vazar' in sys.argv[5:]:
    gap=best&(np.abs(a-paper).max(2)<.09)
    g=Image.fromarray(gap.astype('uint8')*255).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(7))
    best&=np.asarray(g)==0
al=np.asarray(Image.fromarray(best.astype('uint8')*255).filter(ImageFilter.GaussianBlur(W/1600))).astype(np.float32)/255
al=np.clip((al-.4)/.35,0,1)
t=a.max(2);lo,hi=np.percentile(t[best],[2,98]);t=np.clip((t-lo)/(hi-lo),0,1)
ys,xs=np.nonzero(al>.1);box=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
o=Image.fromarray((np.dstack([t,t,t,al])*255).astype('uint8'),'RGBA').crop(box)
o.thumbnail((side,side),Image.LANCZOS);o.save(out,quality=86,method=6)
print(o.size)
