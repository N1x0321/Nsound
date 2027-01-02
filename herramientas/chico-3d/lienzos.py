# Lienzos canónicos de la ropa: frente, espalda y perfil en píxeles del juego ×2 (528×912), con el color extendido fuera del borde
import numpy as np,json,sys
from PIL import Image
from scipy import ndimage as nd
Q='/tmp/claude-0/s/937931644716/scratchpad/lam/q/'; S2=2.0
def trae(n,esc):
    """lámina n (esc = px de lámina por px de juego) → lienzo canónico con el ancla en (132,444)"""
    im=Image.open(Q+n+'.png').convert('RGBA'); j=json.load(open(Q+n+'.json')); k=S2/esc; im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS); c=Image.new('RGBA',(528,912),(0,0,0,0)); c.alpha_composite(im,(0,0)) if False else None
    x,y=round(264-j['px']*k),round(888-j['py']*k); d=np.zeros((912,528,4),np.uint8); a=np.array(im); Y0,X0=max(0,y),max(0,x); Y1,X1=min(912,y+a.shape[0]),min(528,x+a.shape[1]); d[Y0:Y1,X0:X1]=a[Y0-y:Y1-y,X0-x:X1-x]; return d
def limpia(d,borde=7):
    m=nd.binary_erosion(d[:,:,3]>200,iterations=borde); i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); return d[:,:,:3][i[0],i[1]]
if __name__=='__main__':
    r=sys.argv[1] if len(sys.argv)>1 else 'rayo'; L={n:trae(f'{r}-{n}',2.007) for n in ('j12','j14','8','0','esp')}; C=Image.new('RGB',(528*5,912),(90,160,120))
    for i,(n,d) in enumerate(L.items()): q=Image.fromarray(d); C.paste(q,(i*528,0),q)
    from PIL import ImageDraw
    D=ImageDraw.Draw(C)
    for g in range(0,456,20): D.line((0,g*2,528*5,g*2),fill=(255,90,90) if g%100==0 else (160,200,130)); [D.text((i*528+2,g*2),str(g),fill=(255,255,0),font_size=15) for i in range(5)]
    for i in range(5):
        for g in range(0,264,20): D.line((i*528+g*2,0,i*528+g*2,912),fill=(255,90,90) if g%100==0 else (160,200,130)); D.text((i*528+g*2+1,890),str(g),fill=(255,255,0),font_size=13)
    C.save('/tmp/claude-0/s/937931644716/scratchpad/forja/lienzos.png'); print(C.size)
