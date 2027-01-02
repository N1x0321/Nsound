# Dibujos limpios de la cabeza: cara sin gafas ni flequillo (esas piezas van en volumen) y pelo sin fondo
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
V='/tmp/claude-0/s/937931644716/scratchpad/esr/v/'
def extiende(a,m): i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); return a[i[0],i[1]]
def pol(sz,*ps):
    im=Image.new('L',sz); d=ImageDraw.Draw(im)
    for p in ps: d.polygon(p,fill=255)
    return np.array(im)>0
F=np.array(Image.open(V+'rayo-cabF.png'))[:,:,:3]; P=np.array(Image.open(V+'rayo-cabP.png'))[:,:,:3]; sF=(960,800); sP=(1080,800)
piel=np.median(F[435:455,520:560].reshape(-1,3),0); castano=np.median(P[420:440,690:715].reshape(-1,3),0); print('piel',piel,'castaño',castano,'pelo',np.median(F[190:200,420:560].reshape(-1,3),0),np.median(P[150:170,560:640].reshape(-1,3),0))
from scipy.ndimage import gaussian_filter
def liso(c,sh): return np.broadcast_to(np.array(c,float),(*sh,3)).copy()
def pega(base,src,m,bl=1.5): w=gaussian_filter(m.astype(float),bl)[:,:,None]; return base*(1-w)+src*w
def trazo(base,src,m,ref): # solo lo que se aparta del tono liso (los trazos)
    d=np.abs(src.astype(float)-ref).sum(2); return pega(base,src,m&(d>26),.8)
caraF=liso(piel,F.shape[:2])
for q in ([(366,286),(472,286),(472,314),(440,313),(366,305)],[(503,286),(604,286),(604,305),(560,313),(503,314)],[(470,384),(506,384),(506,432),(464,432)],[(436,450),(540,450),(540,494),(436,494)]): caraF=trazo(caraF,F,pol(sF,q),piel)
caraP=liso(piel,P.shape[:2]); caraP[pol(sP,[(566,0),(566,250),(585,300),(600,345),(606,358),(606,360),(640,352),(690,352),(704,390),(694,430),(682,462),(672,470),(690,486),(700,505),(1080,560),(1080,0)])]=castano
ce=pol(sP,[(618,366),(640,353),(668,350),(692,362),(702,384),(700,410),(690,436),(680,462),(664,470),(640,466),(626,462),(634,440),(630,420),(604,396),(606,378)]); q=P.copy(); air=pol(sP,[(640,386),(668,390),(676,404),(668,430),(652,470),(624,470),(624,452),(644,420)]); q[air]=piel*.86; 

claro=np.median(F[190:200,420:560].reshape(-1,3),0)*.5+np.median(P[150:170,560:640].reshape(-1,3),0)*.5
B=np.array(Image.fromarray(np.array(Image.open(V+'rayo-espalda.png'))[60:300,380:680]).resize((500,400),Image.LANCZOS))[:,:,:3]
def pelo(src,zona,dentro,lim):
    """tu pelo pintado: color dentro, tono liso fuera de la silueta, y recorte (alfa) por el borde dibujado"""
    a=src.astype(float); lum=a@[.3,.59,.11]; pi=(np.abs(a-piel).sum(2)<62)|((a[:,:,0]>225)&(a[:,:,2]>120)&(lum>185)&(lum<222)); z=pol(src.shape[1::-1],zona); den=pol(src.shape[1::-1],dentro); cl=(lum>lim)&~pi&z; cl=nd.binary_opening(cl,iterations=1)|(den); l,n=nd.label(cl); g=np.argmax(np.bincount(l.ravel())[1:])+1; cl=l==g; cl=nd.binary_fill_holes(cl); al=nd.binary_dilation(cl,iterations=5)&~(pi&~cl); rgb=np.where((z&nd.binary_dilation(cl,iterations=6))[:,:,None],a,0); return a,al,z,den
def compone(src,zona,dentro,lim,borde):
    a,al,z,den=pelo(src,zona,dentro,lim); col=liso(claro,src.shape[:2]); lum=a@[.3,.59,.11]; usa=pol(src.shape[1::-1],borde); w=gaussian_filter(usa.astype(float),2)[:,:,None]; out=col*(1-w)+a*w; arriba=np.arange(src.shape[0])[:,None]<np.array(dentro)[:,1].mean(); al=al|(arriba&~usa)|(arriba); return np.dstack([out,gaussian_filter(al.astype(float),.8)*255])
peloF=compone(F,[(285,60),(700,60),(700,300),(640,318),(612,300),(345,300),(330,318),(285,300)],[(330,205),(400,190),(480,185),(560,188),(640,205),(600,150),(480,125),(370,150)],108,[(322,232),(314,214),(338,180),(360,142),(404,112),(482,100),(556,112),(612,146),(638,186),(655,214),(648,240),(655,268),(640,276),(610,268),(560,262),(480,266),(380,272),(335,278),(318,268),(326,244)])
peloP=compone(P,[(385,95),(840,95),(840,350),(790,352),(700,330),(560,290),(440,308),(385,320)],[(430,225),(520,215),(640,222),(770,250),(740,180),(600,145),(470,175)],108,[(412,246),(432,200),(470,166),(520,142),(600,132),(680,140),(735,172),(778,206),(796,258),(790,290),(788,330),(740,328),(700,318),(640,300),(560,290),(470,300),(412,292)])
b0=np.median(B[190:200,200:300].reshape(-1,3),0); B=(B*(claro/b0)).clip(0,255)
peloB=compone(B,[(52,40),(448,40),(448,372),(52,372)],[(120,240),(250,262),(390,240),(390,170),(250,110),(120,160)],100,[(100,190),(110,140),(150,112),(220,95),(330,98),(390,132),(408,185),(405,240),(412,300),(385,345),(250,358),(110,325),(92,260)])
O='/tmp/claude-0/s/937931644716/scratchpad/forja/'
for n,a in dict(caraF=caraF,caraP=caraP,peloF=peloF,peloP=peloP,peloB=peloB).items(): Image.fromarray(a.astype(np.uint8)).save(O+n+'.png')
c=Image.new('RGB',(1700,420),(40,160,90)); x=0
for a,q in ((peloF,(280,60,700,330)),(peloP,(380,95,850,365)),(peloB,(0,0,500,400))): i=Image.fromarray(a.clip(0,255).astype(np.uint8)).crop(q); c.paste(i,(x,0),i); x+=q[2]-q[0]+20
c.save(O+'limpio.png'); Image.fromarray(B.astype(np.uint8)).save(O+'B.png')
