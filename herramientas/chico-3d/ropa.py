# Las once ropas del chico en 3D. Unidades: píxeles de juego (230,5 = 1 m), x a la derecha de la imagen, y hacia abajo (444 = suelo), z hacia delante
import sys; sys.path.insert(0,'/tmp/claude-0/s/937931644716/scratchpad/forja')
from cuerpo import *; import cuerpo as CU, cabeza2 as CB, bl; from saca import saca; from PIL import ImageDraw
from zapatos import TIL,E
K=1/6.69; AXP=133.5    # eje del perfil de la cabeza en el lienzo
HUESOS={k:v for k,v in HUESOS.items()}
for s,L in ((-1,'A'),(1,'B')): HUESOS['dedos'+L]=('mano'+L,s*62,257,5); HUESOS['puntas'+L]=('dedos'+L,s*61,265.5,5)
SPEC=dict(
 rayo=dict(hem=249,gafas='gafaS',cuello='redondo',cadena=1), base=dict(hem=248,cuello='chaqueta',col=0x1d1c1f,bolso=1), sudadera=dict(hem=242,reloj=1,cuello='capuchaB',col=0x232224,gorra=1,cadena=1,cruz=1,bolso=1),
 bomber=dict(hem=232,cuello='capuchaA',gorra=1,llavero=1), vaquera=dict(hem=232,cuello='capuchaA',gorra=1,llavero=1), cuero=dict(hem=247,cuello='chaqueta',col=0x1d4a3f),
 elegante=dict(hem=226,cuello='camisa',col=0xf4f4f6,reloj=1), paja=dict(hem=252,cuello='camisa',col=0x9fc8ea,sombrero=1,manga=212), rayas=dict(hem=255,cuello='camisa',col=0x85858c,manga=171,cadena=1),
 verano=dict(hem=250,gafas='gafaS',cuello='redondo',manga=172,gorra=1,corto=353), abrigo=dict(hem=238,cuello='chaqueta',col=0xd9d2c3,falda=362))
FIN=dict(rayo=403,base=403,cuero=403,sudadera=412,abrigo=403); ALTA={'rayo','base','cuero','abrigo'}; TELA={'vaquera','rayas','abrigo'}   # telas con dibujo: en los costados sigue el dibujo, no un tono
PI=hexa(0xf7c6a3)
def limpia(d):
    """color de la tela sin la tinta del contorno, y los huecos rellenos con un degradado suave (sin vetas)"""
    m=d[:,:,3]>200; f=d[:,:,:3].astype(float); l=f@[.3,.59,.11]; dis=nd.distance_transform_edt(m); w=nd.gaussian_filter(m.astype(float),11)+1e-6; med=nd.gaussian_filter(np.where(m,l,0.),11)/w; ok=(dis>3)&~((dis<17)&(l<med*.66)); ok=nd.binary_opening(ok,iterations=1); ac=np.zeros(f.shape); pe=np.zeros(l.shape)
    for g,k in((2.5,1.),(9,.05),(30,.002),(90,.00004)): ac+=k*np.stack([nd.gaussian_filter(np.where(ok,f[:,:,c],0.),g) for c in range(3)],-1); pe+=k*nd.gaussian_filter(ok.astype(float),g)
    e=ac/np.maximum(pe,1e-12)[:,:,None]; k=np.clip(nd.distance_transform_edt(ok)/2.5,0,1)[:,:,None]; return (f*k+e*(1-k)).clip(0,255).astype(np.uint8)
HB=dict(rayo=263,base=256,sudadera=257,bomber=250,vaquera=250,cuero=259,elegante=242,paja=270,rayas=271,verano=263)   # donde acaba la prenda en la espalda de la guía
PUNO={}
def lienzo(r):
    L=lambda n:trae(f'{r}-{n}',2.007); S=SPEC[r]; hem=int(S['hem']); h=(hem+1)*2; x=np.arange(528); ax=np.abs(x-264); cero,esp,P=L('0'),L('esp'),L('8'); y=np.arange(912)/2
    sy=np.interp(y,[0,97,hem,300,456],[7,104,HB[r],302,456]) if r in HB else np.interp(y,[0,97,240,456],[7,104,240,456]); E=esp[np.clip((sy*2).round().astype(int),0,911)]   # la espalda, llevada a las medidas del cuerpo
    solo=r in('paja','abrigo'); B=E.copy() if solo else L('j14')
    if not solo and r!='base':
        g=lambda d:(lambda q:np.median(q[q[:,:,3]>200][:,:3],0))(d[380:int(hem*2)-40,264-60:264+60]); k=g(B)/np.maximum(g(E),1); k=k if np.abs(k-1).max()<.35 and g(B).mean()>95 else np.ones(3); z=E[:h].astype(float); z[:,:,:3]=np.clip(z[:,:,:3]*k,0,255); E[:h]=z.astype(np.uint8)
    t=ax<=93; B[196:,t]=E[196:,t]; B[500:]=E[500:]; F=cero.copy() if solo else L('j12'); F[h:]=cero[h:]
    if r=='paja': # la camisa de pie está girada: se endereza fila a fila
        ys=np.arange(200,h+6); q=ys/2+np.interp(ys/2,[100,256],[6,2]); iz,ce,de=[np.interp(q,[100,120,150,170,190,200,210,220,230,240,250,258],v) for v in([99,101,102.5,103.5,102.5,101.5,99.5,97.5,96.5,95.5,95,95],[133,132,129,127,126,125,124,123,123,123,123,123],[160,168,170.5,172.5,173,172,170,168.5,166.5,164.5,163,163])]; G=np.zeros_like(F)
        for yy,qq,a0,c0,d0 in zip(ys,q,iz,ce,de): u=np.arange(-46,46.5,.5); sx=np.where(u<0,c0+u/46*(c0-a0-1.5),c0+u/46*(d0-1.5-c0)); G[yy,264-92:264-92+len(u)]=F[min(911,int(qq*2)),np.clip((sx*2).astype(int),0,527)]
        F=G; F[h+6:]=E[h+6:,::-1]
    if solo: # mangas: el brazo bajado de la guía, a los dos lados
        m=(y[:,None]>112)&(y[:,None]<250)&(x[None,:264]<264-92); iz=E[:,:264]
        for d in(F,B): d[:,:264][m]=iz[m]; d[:,264:][m[:,::-1]]=iz[:,::-1][m[:,::-1]]
    q=PIEL(F[400:500,:,:3].astype(int))&(ax>92)[None,:]; c=np.where(q.sum(1)>8)[0]; PUNO[r]=(200+c[0]/2 if len(c) and not S.get('manga') else 246)
    if r in('elegante','sudadera'): F[int(PUNO[r]*2)-5:500,ax>92,3]=0; B[int(PUNO[r]*2)-5:500,ax>92,3]=0; P[462:500,2*120:2*170,3]=0   # sin reloj pintado: va en volumen
    if r=='paja': q=PIEL(F[190:300,:,:3].astype(int))&(ax[None,:]>2*np.interp(np.arange(95,150,.5),[98,106,122,140],[19,17,10,5])[:,None]); F[190:300,:,3][nd.binary_dilation(q,iterations=4)]=0
    for d in(F,B): # manos y piel fuera
        for y0,y1,c in((200,500,ax>92),(h,(S.get('corto') or 400)*2,ax<400)): q=PIEL(d[y0:y1,:,:3].astype(int))&c[None,:]; d[y0:y1,:,3][nd.binary_dilation(q,iterations=6)]=0
        if S.get('manga'): d[(S['manga']-2)*2:500,ax>93,3]=0
    if r=='abrigo': # entre los faldones, el pantalón en sombra
        im=Image.fromarray(F); q=ImageDraw.Draw(im); q.polygon([(261,470),(266,470),(286,742),(241,742)],fill=(104,96,82,255)); q.line([(261,462),(241,742)],fill=(40,34,30,255),width=3); q.line([(266,462),(286,742)],fill=(40,34,30,255),width=3); F=np.array(im)
    f=lambda d:(lambda q:np.median(q[q[:,:,3]>200][:,:3],0))(d[560:700,2*90:2*120]); a1,b1=f(F),f(B)
    if np.abs(a1-b1).max()<60: z=B[h:800,ax<=110]; z[:,:,:3]=np.clip(z[:,:,:3]*(a1/np.maximum(b1,1)),0,255); B[h:800,ax<=110]=z
    if r=='rayo': # los símbolos de la manga van de lado, nítidos; de frente y de espaldas sobran sus restos
        for d in(F,B):
            for x0,x1 in((56,86),(178,208)): d=sinpintar(d,(x0,120,x1,246),lambda f:f.min(2)>62)
    if r=='rayo': F=sinpintar(F,(117,109,147,127),lambda f:(f.sum(2)/3>72)&(np.ptp(f,2)<22))
    return F,B,P
def tonos(F,B,hem,liso=1):
    """tono de la tela por alturas, para los costados"""
    ys=np.arange(112,hem-11,3); o=[]
    for d,cc in((F,0),(B,0),(F,1),(B,1)):
        f=[]
        for y in ys: q=d[y*2-3:y*2+4,np.r_[2*97:2*104] if not cc and d is F else np.r_[2*98:2*114,2*150:2*166] if not cc else np.r_[2*70:2*82,2*182:2*194]]; q=q[q[:,:,3]>200][:,:3]; f.append(np.median(q,0) if len(q)>20 else (f[-1] if f else [90,90,90]))
        f=np.array(f,float); o.append((nd.median_filter(f,(3,1)) if liso is None else np.broadcast_to(np.median(f[5:-2],0),f.shape))/255)
    return (ys,*o)
def limpia2(d):
    """rellena brazos, cuerpo y escote por separado, para que un color no invada al otro"""
    ax=np.abs(np.arange(528)-264); t=ax<=93; a=d.copy(); a[:,~t,3]=0; b=d.copy(); b[:,t,3]=0; A,B,R=limpia(a),limpia(b),limpia(d); y=np.arange(912)[:,None,None]; e=d.copy(); e[150:250,ax<=46,3]=0; q=PIEL(e[150:250,:,:3].astype(int)); e[150:250,:,3][nd.binary_dilation(q,iterations=7)]=0; E=limpia(e); T_=t[None,:,None]; R=np.where((y>180)&(y<236)&(ax>36)[None,:,None],E,R); return np.where((y>236)&(y<498),np.where(T_,A,B),R)
LZ={}
def atlas(r):
    F,B,P=LZ[r] if r in LZ else lienzo(r); A=np.zeros((2048,2048,4),np.uint8); A[:,:,3]=255; A[:912,:528,:3]=limpia2(F); A[:912,528:1056,:3]=limpia2(B)
    p=P.copy(); m=PIEL(p[400:800,:,:3].astype(int)); 
    if not SPEC[r].get('corto'): p[400:800,:,3][nd.binary_dilation(m,iterations=5)]=0
    A[:912,1056:1584,:3]=limpia(p)
    for k,(x,y,w,h,px,py) in TIL.items():
        t=np.load(O+f'zap-{r}-{k}.npy'); A[py:py+h*E,px:px+w*E,:3]=t
    im=Image.fromarray(A); im.paste(CB.atlas(SPEC[r].get('gafas','gafaN')),(0,912)); im.paste(teja_paja(),(1034,1600)) if SPEC[r].get('sombrero') else 0; im.paste(logo_gorra(),(1034,1640)) if SPEC[r]['cuello']=='capuchaA' else 0; return im
# ------------------------------------------------------------------ prendas
def manga_corta(C,M,hasta,cu=False):
    """antebrazo desnudo bajo la manga corta"""
    ya=np.array([hasta-9,hasta,185,205,225,240,246],float); fu=np.interp(ya,M.ys,M.fuera); an=np.interp(ya,[160,175,190,210,230,246],[9.2,9.0,8.9,8.3,6.9,6.3]); base=np.interp(ya,M.ys,M.fuera)-np.interp(ya,[160,176,190,246],[14.5,13.2,10,8.4])
    for s in(-1,1):
        V=[];a=np.linspace(0,2*np.pi,16,endpoint=False); yy=np.linspace(hasta-9,246,16)
        for y in yy: w=np.interp(y,ya,an); V.append(np.stack([s*np.interp(y,ya,base)+w*np.sin(a),np.full(16,y),np.interp(y,[150,246],[0,4])+w*1.08*np.cos(a)],1))
        D=np.concatenate(V); F=rejilla(16,16,True); Nd=uni(np.concatenate([np.stack([np.sin(a),0*a,np.cos(a)],1)]*16)); A=abre(D,s); N=uni(abre(D+Nd,s)-A); g='A' if s<0 else 'B'; e=suave(D[:,1],169,195); h=suave(D[:,1],236,247)*.5; C.mete(A,F,N,tinte=PI,pesos={'brazo'+g:1-e,'ante'+g:e*(1-h),'mano'+g:e*h},grosor=.8)
def piernas(C,y0,y1=414):
    """pierna desnuda y calcetín"""
    for s in(-1,1):
        yy=np.sort(np.r_[np.linspace(y0,y1,14),377.95,378.05]); a=np.linspace(0,2*np.pi,16,endpoint=False); V=[];T=[]
        for y in yy: w=np.interp(y,[345,365,385,400,414],[10.6,10.9,9,8.4,9]); V.append(np.stack([s*np.interp(y,[345,414],[27.5,31])+w*np.sin(a),np.full(16,y),-9+w*1.08*np.cos(a)],1)); T+= [hexa(0xf4f3f0) if y>378 else PI]*16
        D=np.concatenate(V); g='A' if s<0 else 'B'; q=suave(D[:,1],392,410); C.mete(D,rejilla(16,16,True),np.concatenate([np.stack([np.sin(a),0*a,np.cos(a)],1)]*16),tinte=np.array(T),pesos={'pierna'+g:1-q,'pie'+g:q},grosor=.8)
def cinta(C,filas,cierra,tinte,pesos,gr=1.1,grosor=.8,hondo=0,uv=None):
    """tela con grosor a partir de filas de puntos (filas×columnas×3)"""
    G=np.asarray(filas,float); n,m=G.shape[:2]; V=G.reshape(-1,3); F=rejilla(n,m,cierra); N=funde(V,F); c=V.mean(0); N=N*np.sign(((V-c)*N)[:,[0,2]].sum(1).mean() or 1); W=np.vstack([V+N*gr/2,V-N*gr/2]); k=len(V); S=[F,F[:,[0,2,1]]+k]
    def tapa(i): j=np.roll(i,-1) if cierra and len(i)==m else i[1:]; i=i if cierra and len(i)==m else i[:-1]; S.append(np.stack([i,j,j+k],1)); S.append(np.stack([i,j+k,i+k],1))
    tapa(np.arange(m)); tapa(np.arange(m)+(n-1)*m)
    if not cierra: tapa(np.arange(n)*m); tapa(np.arange(n)*m+m-1)
    F=np.vstack(S); Nn=np.vstack([N,-N]); t=None if tinte is None else (np.broadcast_to(tinte,(k,3)) if np.ndim(tinte)==1 else tinte); pe=pesos if isinstance(pesos,str) else {q:np.r_[v,v] for q,v in pesos.items()}
    C.mete(W,F,Nn,None if uv is None else np.vstack([uv,uv]),None,None if t is None else np.vstack([t,t*.72]),pe,grosor=grosor,hondo=hondo)
def cuello_camisa(C,col,rayas=False,grande=0.,abierto=0.):
    """cuello vuelto: sube por la nuca, se abre en V por delante y cae sobre los hombros"""
    n=49; u=np.linspace(0,1,n); G=[]
    for a0,rx,rf,rb,yl,yb,yf in((.34,15.2,14.8,14.6,101.5,100.5,107),(1.02,15.7,15.6,15.4,91.8-grande,91.4-grande,98),(1.0,17.4,17.8,17.2,90.8-grande,90.4-grande,97.5),(.74,21.6+grande*.6,21.5,19.8,96.5,97.2,104.5),(.50+abierto,28.6+grande*.5,24.6+grande*.5,22.2,103.6,105.6,111.5)): a=a0+(2*np.pi-2*a0)*u; c,s_=np.cos(a),np.sin(a); G.append(np.stack([rx*s_,np.where(c>0,yl+(yf-yl)*c,yl+(yb-yl)*-c),-3+np.where(c>0,rf,rb)*c],1))
    G=np.stack(G); b=suave(G[...,1].ravel(),92,106); cl=np.broadcast_to(col,(len(G)*n,3)).copy()
    if rayas: j=np.tile(np.arange(n),5); cl[(j//2)%3==0]=hexa(0xb4b4ba)
    cinta(C,G,False,cl,{'pecho':.45+.55*b,'cuello':.55*(1-b)},1.2,hondo=.4)
def cuello_redondo(C,col):
    a=np.linspace(0,2*np.pi,41)[:-1]; c,s=np.cos(a),np.sin(a); G=np.stack([np.stack([rx*s,y+np.where(c>0,c*df,c*1.6),-3+c*np.where(c>0,rf,rb)],1) for rx,y,rf,rb,df in((16.3,100.5,14.5,13.6,7.5),(18.2,100.2,17,14.8,7.8),(19.8,103.,19.6,16.6,8.2))]); cinta(C,G,True,col,'pecho',1.2)
def sdf_malla(C,f,caja,p,n,tinte=None,uvs=None,pesos='cabeza',lis=(.5,4),grosor=1.,hondo=0.,orient=None):
    V,F=malla(f,caja,p); V,F=bl.suaviza(V,F,*lis,n); N=funde(V,F); h=.5; g=np.stack([f(V+np.eye(3)[k]*h)-f(V-np.eye(3)[k]*h) for k in range(3)],1); N=N*np.sign((g*N).sum(1).sum() or 1); return V,F,N
elip=lambda P,c,r:(np.linalg.norm((P-np.array(c))/np.array(r),axis=-1)-1)*min(r)
def gorra(C,estrecha=False):
    """gorra de béisbol: copa, visera curva y botón"""
    H=CB._h.copy(); H=np.array([[79,16,10,24,24],[83,42,10,56,54],[92,74,11,100,88],[108,104,13,142,117],[130,128,15,176,139],[160,147,17,200,155],[195,158,18,212,163],[230,161,18,214,166],[275,160,18,210,164]],float); k=K; e_=.93 if estrecha else 1.; H[:,[1,3,4]]*=e_; f=lambda P:CB.seccion(P/k-np.array([0,13.5/k,0]),H,2.12)*k
    corte=lambda P:P[...,1]-(13.5+k*np.interp(P[...,2]/k,[-150,-60,40,130,220],[318,300,270,243,232])); V,F,N=sdf_malla(C,lambda P:np.maximum(f(P),corte(P)),((-27,27),(24,64),(-26,38)),.85,3600,lis=(.35,2)); estrecha and logo(C,f); ab=suave(N[:,1],.5,.8)
    ne=hexa(0x26252a); cu=np.abs(((np.arctan2(V[:,0],V[:,2]-2.7)/(np.pi/3)+.5)%1)-.5)*np.hypot(V[:,0],V[:,2]-2.7); col=np.broadcast_to(ne,(len(V),3))*(1-.55*ab[:,None]); oj=(V[:,2]<-8)&(np.hypot(V[:,0]/7.2,(V[:,1]-57.4)/6.8)<1)&(V[:,1]<57.4); col[oj]=hexa(0x9a6a3d); col=np.where((cu<.34)[:,None]&~oj[:,None],col*.45,col); C.mete(V,F,N,tinte=col,pesos='cabeza',grosor=.95,hondo=2)
    C_=np.array([0,25.0,1.6]); v,fa,nn=esfera(C_,(2.3,1.3,2.3),6,12); C.mete(v,fa,nn,tinte=ne,pesos='cabeza',grosor=.6)
    am=.80 if estrecha else 1.12; a=np.linspace(-am,am,25); filas=[]
    for t in np.linspace(0,1,6): x=(23.2+t*2.6)*np.sin(a)*1.02; z=2.7+30.6*np.cos(a)**.9+t*21*np.cos(a)**1.5; y=47.6+3.4*(x/25)**2+t*3.2-np.sin(t*np.pi)*.6; filas.append(np.stack([x,y,z],1))
    G=np.stack(filas); n,m=G.shape[:2]; V=G.reshape(-1,3); F=rejilla(n,m); kk=len(V); W=np.vstack([V-[0,.75,0],V+[0,.75,0]]); N=np.vstack([np.tile([0,-1.,.25],(kk,1)),np.tile([0,1.,.1],(kk,1))]); bo=np.arange(m)+(n-1)*m; la=np.r_[np.arange(n)*m,bo,(np.arange(n)*m+m-1)[::-1]]; S=[F,F+kk]; i,j=la[:-1],la[1:]; S+=[np.stack([i,j,j+kk],1),np.stack([i,j+kk,i+kk],1)]; N[np.r_[bo,bo+kk]]=uni(N[np.r_[bo,bo+kk]]*.5+np.array([0,0,1.])); C.mete(W,np.vstack(S),N,tinte=np.vstack([np.broadcast_to(ne*1.05,(kk,3)),np.broadcast_to(ne*.5,(kk,3))]),pesos='cabeza',grosor=.95)
def logo_gorra():
    a=np.array(Image.open(O+'../esr/v/bomber-cabP.png').convert('RGB').crop((440,168,508,236)).resize((272,272),Image.LANCZOS)).astype(float).mean(2); m=np.clip((a-120)/90,0,1); im=Image.fromarray((m*255).astype(np.uint8)).transform((200,160),Image.AFFINE,(1.0,-.42,62,0,1.45,16),Image.BICUBIC); m=np.array(im)[:,:,None]/255.; c=np.array([38,37,42]); return Image.fromarray((c*(1-m)+np.array([244,243,240])*m).astype(np.uint8))
def logo(C,f):
    a=np.linspace(-.30,.30,9); y=np.linspace(32.5,44,7); A,Y=np.meshgrid(a,y); P=np.stack([40*np.sin(A),Y,2.7+40*np.cos(A)],-1).reshape(-1,3); d=uni(np.array([0,0,2.7])*[1,0,1]-P*[1,0,1]); 
    for _ in range(40): P=P+d*np.maximum(f(P),0)[:,None]*.8
    n=uni(-d+[0,-.25,0]); P=P+n*.25; u=(A.ravel()+.30)/.6; v=(Y.ravel()-32.5)/11.5; C.mete(P,rejilla(7,9),n,np.stack([1036+u*196,1642+v*156],1),pesos='cabeza',grosor=0)
def punos(C,M):
    col=[0x1d1c1f,0xf1eee6,0x1d1c1f,0xf1eee6,0x1d1c1f]; yy=np.linspace(232.5,246.5,6); a=np.linspace(0,2*np.pi,22)[:-1]; f=np.interp(np.arange(226,250),M.ys,M.fuera)
    for s_ in(-1,1):
        for c,y0,y1 in zip(col,yy[:-1],yy[1:]):
            V=[];N=[]
            for y,k in((y0,.0),(y0+.25,.55),((y0+y1)/2,.8),(y1-.25,.55),(y1,.0)): w=np.interp(y,[229,236,246],[11.8,9.9,9.3]); x=np.interp(y,[229,236,246],[np.interp(q,M.ys,M.fuera)-e for q,e in((229,11.6),(236,9.2),(246,8.6))]); V.append(np.stack([s_*x+(w+k)*np.sin(a),np.full(21,y),4+(w*1.14+k)*np.cos(a)],1)); N.append(np.stack([np.sin(a),0*a,np.cos(a)],1))
            D=np.concatenate(V); Nd=np.concatenate(N); A=abre(D,s_); C.mete(A,rejilla(5,21,True),uni(abre(D+Nd,s_)-A),tinte=hexa(c),pesos='ante'+('A' if s_<0 else 'B'),grosor=.7)
def corte_gorra(P): # en unidades de la cabeza grande: el pelo solo asoma bajo la gorra
    return (np.interp(P[...,2],[-150,-60,40,130,220],[300,282,252,236,230]))-P[...,1]
def teja_paja():
    """trenzado: arriba la copa (ángulo × alto), abajo el ala (ángulo × radio)"""
    w,h=1012,330; r=np.random.default_rng(3); y,x=np.mgrid[0:h,0:w]; im=np.zeros((h,w,3)); b=np.array([222,186,120.]); o=np.array([176,134,74.]); cl=np.array([240,212,152.]); im[:]=b
    for k in range(0,h,15): im[k:k+2]=o
    fila=y//15; z=(x+fila*13)%26; m=(z<2)&(y%15>1); im[m]=b*.86; m=(z>=8)&(z<11)&(y%15>4)&(y%15<9); im[m]=cl
    im*=(1+.05*np.sin(x*2*np.pi*4/988+fila*1.7)+.04*r.standard_normal((h//15+2,w//26+14))[fila,((x+fila*13)//26)%38])[:,:,None]; im[126:166]=[92,48,34]; im[126:128]=[40,20,16]; im[164:166]=[40,20,16]; return Image.fromarray(im.clip(0,255).astype(np.uint8))
def sombrero(C):
    H=np.array([[62,34,15,46,46],[67,92,15,112,104],[80,126,15,154,142],[110,146,15,182,166],[170,160,15,206,184],[215,166,15,222,192],[236,168,15,226,194]],float); f=lambda P:CB.seccion(P/K-np.array([0,13.5/K,0]),H,2.15)*K
    V,F,N=sdf_malla(C,f,((-28,28),(20,51),(-29,39)),.95,3000,lis=(.4,2)); an=np.arctan2(V[:,0],V[:,2]-2.2); cr=np.ptp(an[F],1)>np.pi; neg=np.unique(F[cr][an[F[cr]]<0]); mp=np.arange(len(V)); mp[neg]=len(V)+np.arange(len(neg)); G=F.copy(); G[cr]=np.where(an[F[cr]]<0,mp[F[cr]],F[cr]); V=np.vstack([V,V[neg]]); N=np.vstack([N,N[neg]]); an=np.r_[an,an[neg]+2*np.pi]; C.mete(V,G,N,np.stack([1034+(an/np.pi*.5+.5)*988+2,1600+np.clip((V[:,1]-22)/26.5*164,2,164)],1),pesos='cabeza',grosor=.95,hondo=2)
    n,m=14,73; a=np.linspace(-np.pi,np.pi,m); r=np.random.default_rng(8); rz_=1+.018*np.interp(a,np.linspace(-np.pi,np.pi,25),np.r_[r.uniform(-1,1,24),0]); G=[];U=[]
    for t in np.linspace(0,1,n): k=1+(rz_-1)*t**4; rx,rz=(23.5+t*23.5)*k,(31.5+t*19.5)*k; x,z=rx*np.sin(a),2.2+rz*np.cos(a); y=47.6-.9*np.sin(t*np.pi)+t**1.7*(2.2+5.2*np.sin(a)**2+1.1*np.cos(a)+.5*np.sin(3*a+1)); G.append(np.stack([x,y,z],1)); U.append(np.stack([1034+(a/np.pi*.5+.5)*988+2,np.full(m,1600+170+t*156)],1))
    V=np.concatenate(G); U=np.concatenate(U); F=rejilla(n,m); k=len(V); W=np.vstack([V-[0,.6,0],V+[0,.6,0]]); ou=np.tile(np.stack([np.sin(a),0*a,np.cos(a)],1),(n,1)); N=uni(ou*.16+[0,-1,0]); N2=-N; bo=np.arange(m)+(n-1)*m; N[bo]=uni(N[bo]+ou[bo]); N2[bo]=uni(N2[bo]+ou[bo]); i,j=bo[:-1],bo[1:]; C.mete(W,np.vstack([F,F+k,np.stack([i,j,j+k],1),np.stack([i,j+k,i+k],1)]),np.vstack([N,N2]),np.vstack([U,U]),None,np.r_[np.zeros((k,4)),np.c_[np.broadcast_to(hexa(0x9c7a46),(k,3)),np.full(k,.72)]],'cabeza',grosor=.95)
def capucha_arriba(C,r,col):
    """capucha puesta: cáscara continua sobre la cabeza que baja a los hombros, abierta por delante con su vuelta"""
    Y=[21,22.4,25.4,30,36,43,52,62,73,85,96,105,113]; W=[2.5,6.5,12,17.4,21.8,25.2,28.6,31.4,33,33,31,31.8,34.5]; Fz=[7,13,20,26.5,31,33.4,34,32.8,31,28.5,25.8,23.5,22]; Bz=[8,14,21,27,31.5,34,35.5,35.5,34,30.5,27.5,26.5,27]; T=np.array([Y,W,[1.5]*13,Fz,Bz],float).T; AB=([27.2,30,35,43,54,68,80,90,98,105],[1.5,7,13.6,19.4,22.4,22,18.6,12.5,6.5,1.5]); xb=lambda y:np.interp(y,*AB)
    def f(P): o=CB.seccion(P,T,2.1); Ti=T-np.array([[-2.2,2.5,0,2.5,2.5]]); Ti[:,[1,3,4]]=np.maximum(Ti[:,[1,3,4]],1.); i=CB.seccion(P,Ti,2.1); return np.maximum(np.maximum(o,-i),-np.maximum(np.abs(P[...,0])-xb(P[...,1]),8-P[...,2]))
    V,F,N=sdf_malla(C,f,((-40,40),(16,114),(-36,40)),1.25,6500,lis=(.5,4)); Tm=T-np.array([[-1.1,1.25,0,1.25,1.25]]); Tm[:,[1,3,4]]=np.maximum(Tm[:,[1,3,4]],1.); den=(CB.seccion(V,Tm,2.1)<0); b=suave(V[:,1],82,106); an=np.arctan2(V[:,0],V[:,2]-1.5); pe={'cabeza':1-b,'pecho':b*.75,'cuello':b*.25}; cost=np.abs(V[:,0])<.5
    t=np.c_[np.broadcast_to(col,(len(V),3))*np.where(den,.42,1)[:,None],np.ones(len(V))]
    if r=='vaquera': t[:,3]=den
    uv=np.stack([792-np.sign(an)*(np.pi-np.abs(an))*30,np.clip(V[:,1]*2+190,236,418)],1); C.mete(V,F,N,uv,None,t,pe,grosor=1.,hondo=1)
    y=np.r_[np.linspace(104.5,31,26),np.linspace(30,27.1,5)]; x=xb(y); x[-1]=.1; iz=np.stack([-x,y],1); P=np.vstack([iz,(iz*[-1,1])[::-1][1:]]); i=lambda c:np.interp(P[:,1],T[:,0],T[:,c]); z=1.5+i(3)*np.clip(1-np.abs(P[:,0]/i(1))**2.1,0,1)**(1/2.1); Q=np.c_[P,z-.6]; Q=np.stack([nd.gaussian_filter1d(Q[:,k],1.2,mode='nearest') for k in range(3)],1); v,fa,n=tubo_curva(Q,2.0,8); bb=suave(v[:,1],82,106); C.mete(v,fa,n,tinte=col*.86,pesos={'cabeza':1-bb,'pecho':bb*.75,'cuello':bb*.25},grosor=.8)
    a=np.linspace(.62,2*np.pi-.62,41); c,s_=np.cos(a),np.sin(a); v,fa,n=tubo_curva(np.stack([32.6*s_,107.5-2.2*c,-1+np.where(c>0,23.,27.2)*c],1),2.5,8); C.mete(v,fa,n,tinte=col*.84,pesos={'pecho':np.full(len(v),.85),'cuello':np.full(len(v),.15)},grosor=.85)   # tirilla del cuello
def capucha_bajada(C,col):
    def f(P):
        a=np.arctan2(P[...,0],P[...,2]+3); c=np.cos(a); R=np.interp(c,[-1,0,1],[22,23.5,18.5]); yc=np.interp(c,[-1,-.3,.4,1],[103,100,102,111]); r1=np.interp(c,[-1,-.4,.3,1],[9.5,8.5,6.2,3.8]); rr=np.hypot(P[...,0],(P[...,2]+3)); return np.hypot((rr-R)/1.05,(P[...,1]-yc)/1.0)-r1
    V,F,N=sdf_malla(C,f,((-36,36),(86,122),(-40,26)),1.1,4200,lis=(.5,4)); C.mete(V,F,N,tinte=col,pesos={'pecho':np.full(len(V),.8),'cuello':np.full(len(V),.2)},grosor=1.,hondo=1)
    for s in(-1,1): v,fa,nn=tubo_curva([(s*7,112,20),(s*8,120,26.5),(s*8.4,130,29.6),(s*8.2,139,30.6)],[.9,.9,.9,1.3],6); C.mete(v,fa,nn,tinte=hexa(0x3a393d),pesos='pecho',grosor=.5)
def falda(C,y1):
    """faldón del abrigo"""
    T=np.array([[222,44,0,29.5,30],[240,46.5,0,31,31.5],[262,49.5,0,32.5,33.5],[285,53,0,34,35.5],[310,55.5,0,35,36.5],[345,57.5,0,36,38],[y1-3,58.2,0,36.4,38.4],[y1,57.2,0,35.6,37.6]],float); V,F=malla(lambda P:CB.seccion(P,T,2.35),((-62,62),(219,y1+3),(-42,40)),1.9); V=alisa(V,F,2); V,F=bl.cuadros(V,F,2300,2); N=funde(V,F); N*=np.sign(((V-[0,290,0])*N)[:,[0,2]].sum(1).mean()); D=V.copy(); g=np.arctan2(V[:,0]/52,np.abs(V[:,2])/34)*47; D[:,0]=np.sign(g)*np.where(np.abs(g)<43,np.abs(g),np.maximum(86-np.abs(g),17)); S=np.where(V[:,0]<0,-1,1); b=suave(V[:,1],262,350)*.42; pes={'cadera':1-b,'musloA':b*suave(-V[:,0],-14,14),'musloB':b*suave(V[:,0],-14,14)}; ab=suave(N[:,1],.6,.85); mete(C,V,F,N,D,np.zeros(len(V)),np.zeros((len(V),2)),pes,1.,np.c_[np.broadcast_to(hexa(0x8f887a),(len(V),3)),ab])
def cadena(C,cruz=0,r=None):
    t=np.linspace(-1,1,33); x=np.sin(t*np.pi/2)*17; y=121-np.abs(t)**2.1*19; z=np.interp(y,[98,104,110,116,122],[9,17,22,26,28.6]); z=z*np.sqrt(np.clip(1-(np.abs(x)/44)**2.6,0,1))+.9; v,f,n=tubo_curva(np.stack([x,y,z],1),.8,6); g=hexa(0xd2d5dc); C.mete(v,f,n,tinte=g,pesos='pecho',grosor=.35)
    if cruz or r=='rayas':
        for a,b,q in(((0,121.5,30),(0,131,31),.9),((-2.9,124.6,30.4),(2.9,124.6,30.4),.9)) if cruz else (((0,121.5,30),(0,128,30.8),1.7),): v,f,n=tubo_curva([a,tuple((np.array(a)+b)/2),b],q,6); C.mete(v,f,n,tinte=g,pesos='pecho',grosor=.35)
def bolso(C,r):
    """bandolera apoyada en la cadera"""
    c=np.array([41.5,229,17.]); g=np.radians(54); R=np.array([[np.cos(g),0,np.sin(g)],[0,1,0],[-np.sin(g),0,np.cos(g)]]); q=np.array([9.5,15.,4.2]); f=lambda P:(lambda d:np.linalg.norm(np.maximum(d,0),axis=-1)+np.minimum(d.max(-1),0)-2.)(np.abs(P@R)-q+2.); V,F,N=sdf_malla(C,f,((-13,13),(-18,18),(-11,11)),1.1,900,lis=(.4,2)); L=V@R; col=hexa(0x39352f); t=np.broadcast_to(col,(len(V),3)).copy(); t[(np.abs(L[:,1]+5)<1)&(L[:,2]>2)]=hexa(0x17130f); t[(L[:,1]<-6)]*=1.16; C.mete(V+c,F,N,tinte=t,pesos={'cadera':np.full(len(V),.6),'cintura':np.full(len(V),.4)},grosor=.9); t=np.linspace(0,1,9)
    P=np.stack([np.interp(t,[0,1],[18,37]),np.interp(t,[0,1],[168,213]),np.interp(t,[0,.55,1],[29.3,29,23.5])],1); v,fa,n=tubo_curva(P,1.9,6,aplana=.45); C.mete(v,fa,n,tinte=hexa(0x2b2521),pesos={'pecho':1-suave(v[:,1],170,212),'cintura':suave(v[:,1],170,212)},grosor=.5)
def llavero(C):
    t=np.linspace(0,1,15); x=np.interp(t,[0,.5,1],[17,31,42]); y=233+np.sin(t*np.pi)*27+t*8; z=np.interp(t,[0,.5,1],[27.5,24,8])+2.4; v,f,n=tubo_curva(np.stack([x,y,z],1),.85,6); C.mete(v,f,n,tinte=hexa(0xaeb2ba),pesos={'cadera':np.full(len(v),1.)},grosor=.35)
def reloj(C):
    a=np.linspace(0,2*np.pi,15)[:-1]; V=[];N=[]
    for y in(234.5,239.5): D=np.stack([61.6+8.6*np.sin(a),np.full(14,y),4+9.6*np.cos(a)],1); V.append(D); N.append(np.stack([np.sin(a),0*a,np.cos(a)],1))
    D=np.concatenate(V); Nd=np.concatenate(N); A=abre(D,1); C.mete(A,rejilla(2,14,True),uni(abre(D+Nd,1)-A),tinte=hexa(0x1b1b1f),pesos='anteB',grosor=.6); v,f,nn=esfera((70.6,237,4),(1.6,3.6,3.6),7,12); A=abre(v,1); C.mete(A,f,uni(abre(v+nn,1)-A),tinte=hexa(0x2c2d33),pesos='anteB',grosor=.5)
# ------------------------------------------------------------------ manos con los dedos relajados
_mano=None
def manos(C,tono=PI):
    global _mano
    if _mano is None:
        V,F,W,R,J=mh.cuerpo(); T=mh.tri(F); w=np.zeros(len(V)); B=R['bones']; g={}
        for b,l in W.items():
            if b.endswith('.L') and ('wrist' in b or 'metacarpal' in b or 'finger' in b):
                a=g.setdefault(b,np.zeros(len(V)))
                for v,p in l: w[int(v)]+=p; a[int(v)]+=p
        k=w>.5; t=T[k[T].all(1)]; u=np.unique(t); m=-np.ones(len(V),int); m[u]=np.arange(len(u)); P=V[u]; t=m[t]; j=lambda n,q='head':J[B[n][q]]; o=j('wrist.L'); ey=uni(j('finger3-1.L')-o); z=j('finger2-1.L')-j('finger5-1.L'); ez=uni(z-(z@ey)*ey); ex=np.cross(ey,ez); loc=lambda p:np.stack([(p-o)@ex,(p-o)@ey,(p-o)@ez],-1)*21.5; L=loc(P); G={b[:-2]:a[u]/np.maximum(w[u],1e-6) for b,a in g.items()}; Jn={b:loc(j(b+'.L')) for b in G if 'finger' in b}
        pal=-np.sign(Jn['finger1-3'][0]-Jn['finger3-1'][0]) or 1; pal=-pal   # lado de la palma: hacia donde mira el pulgar
        pm=np.sign(Jn['finger1-2'][0]) or 1
        def gira(p,c,ang): q=p-c; s_,c_=np.sin(ang),np.cos(ang); return np.stack([q[...,0]*c_+q[...,1]*s_,-q[...,0]*s_+q[...,1]*c_,q[...,2]],-1)+c
        X=L.copy(); acc=np.zeros_like(L); tot=np.zeros(len(L))
        for d,(a1,a2,a3) in {2:(14,26,18),3:(19,32,22),4:(24,37,25),5:(28,40,26)}.items():
            c1,c2,c3=[Jn[f'finger{d}-{i}'].copy() for i in(1,2,3)]; md=(c3-c1)[2]/max((c3-c1)[1],.1); rec=lambda p:np.stack([p[...,0],p[...,1],p[...,2]-md*np.maximum(0,p[...,1]-c1[1])*.92],-1); c2,c3=rec(c2),rec(c3); Lr=rec(L); f1=lambda p:gira(p,c1,pm*np.radians(a1)); f2=lambda p:f1(gira(p,c2,pm*np.radians(a2))); f3=lambda p:f2(gira(p,c3,pm*np.radians(a3)))
            for i,f in((1,f1),(2,f2),(3,f3)): a=G[f'finger{d}-{i}'][:,None]; acc+=a*f(Lr); tot+=a[:,0]
        X=acc+L*(1-tot)[:,None]; zc=Jn['finger3-1'][2]; ded=sum(G[f'finger{d}-{i}'] for d in(2,3,4,5) for i in(1,2,3)); pun=sum(G[f'finger{d}-{i}'] for d in(2,3,4,5) for i in(2,3)); X[:,2]=zc+(X[:,2]-zc)*(1-.14*ded); _mano=(X,t,ded,pun,pm)
    X,t,ded,pun,pm=_mano
    for s in(-1,1):
        q=np.stack([-s*pm*X[:,0],X[:,1],X[:,2]],1); D=np.stack([s*62+q[:,0],240.5+q[:,1],3.2+q[:,2]],1); N=funde(D,t); N=N if ((D-D.mean(0))*N).sum(1).mean()>0 else -N; A=abre(D,s); Na=uni(abre(D+N,s)-A); g='A' if s<0 else 'B'; C.mete(A,t,Na,tinte=tono,pesos={'mano'+g:1-ded,'dedos'+g:ded-pun,'puntas'+g:pun},grosor=.62)
def cabezal(C,r):
    S=SPEC[r]; B=Cuerpo(); CB.rostro(B); CB.orejas(B); CB.gafas(B,S.get('gafas','gafaN'))
    if S.get('cuello')=='capuchaA': pass
    elif S.get('gorra'): pass   # bajo la gorra solo asoma el rapado, que ya va pintado en la cabeza
    elif S.get('sombrero'): CB.pelo(B,lambda P:212-P[...,1])
    else: CB.pelo(B)
    for i in range(len(B.P)):
        P=B.P[i]; C.P.append(np.stack([P[:,0]*K,13.5+P[:,1]*K,P[:,2]*K],1)); C.N.append(B.N[i]); C.U.append(B.U[i]+[0,912]); l=B.L[i].copy(); l[:,1]+=912; C.L.append(l); C.T.append(B.T[i]); C.W.append(B.W[i]); C.F.append(B.F[i]+C.n); C.G.append(B.G[i]); C.H.append(B.H[i]*K)
    C.n+=B.n
def chico(r,salida):
    S=SPEC[r]; C=Cuerpo(); M=Medidas(r if r!='abrigo' else 'elegante'); LZ[r]=lienzo(r); CU.EST=dict(lat=None if r in TELA else tonos(LZ[r][0],LZ[r][1],int(S['hem']),None if r=='base' else 1),pierna=(lambda q:np.median(q[q[:,:,3]>200][:,:3],0)/255)(LZ[r][0][600:700,2*88:2*124]),liso=hexa(0xb5aa95) if r=='abrigo' else None,puno=PUNO[r],desde=338 if r=='abrigo' else None,sinperfil=r not in('rayo','base','cuero','verano')); fin=S.get('corto') or FIN.get(r,413)
    sudadera(C,M,S['hem'],S.get('manga')); pantalon(C,M if r!='abrigo' else Medidas('rayo'),fin,S['hem']); manos(C)
    for s in(-1,1): zapatilla(C,s,r in ALTA)
    if S.get('manga'): manga_corta(C,M,S['manga'])
    if S.get('corto'): piernas(C,S['corto']-9)
    c=S['cuello']; q=LZ[r][0][228:262,2*100:2*112]; q=q[q[:,:,3]>200][:,:3]; tela=np.median(q,0)/255 if len(q) else PI; col=hexa(S['col']) if r in('elegante','base') else tela
    if c=='redondo': cuello_redondo(C,hexa(0x232226) if r=='rayo' else hexa(0xece5d3))
    elif c=='camisa': cuello_camisa(C,col,r=='rayas')
    elif c=='chaqueta': cuello_camisa(C,col,grande=1.5,abierto=.2)
    elif c=='capuchaB': capucha_bajada(C,col)
    elif c=='capuchaA': capucha_arriba(C,r,col)
    if S.get('gorra'): gorra(C,c=='capuchaA')
    if S.get('sombrero'): sombrero(C)
    if S.get('falda'): falda(C,S['falda'])
    if S.get('cadena'): cadena(C,S.get('cruz',0),r)
    if S.get('bolso'): bolso(C,r)
    if S.get('llavero'): llavero(C)
    if S.get('reloj'): reloj(C)
    if r=='base': punos(C,M)
    cabezal(C,r); atlas(r).save(salida+'.png'); hs=[]
    for n,(p,x,y,z) in HUESOS.items():
        q=np.array([x,y,z],float); q=abre(q,-1 if n[-1]=='A' else 1) if n[:-1] in('brazo','ante','mano','dedos','puntas') else q; hs.append((n,p,(q-[0,444,0])*[1/230.5,-1/230.5,1/230.5]))
    saca(C,salida+'.glb',1/230.5,np.array([0,444,0]),2048,hs)
if __name__=='__main__':
    for r in sys.argv[1:]: chico(r,'/tmp/claude-0/s/937931644716/scratchpad/taller/c3-'+r)
