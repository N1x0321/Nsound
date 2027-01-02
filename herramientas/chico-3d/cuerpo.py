# Cuerpo 3D del chico: prendas como volúmenes continuos con la silueta del dibujo, manos y cuello humanos (MakeHuman CC0), zapatillas esculpidas
import sys; sys.path.insert(0,'/tmp/claude-0/s/937931644716/scratchpad/mh'); sys.path.insert(0,'/tmp/claude-0/s/937931644716/scratchpad/forja')
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage.measure import marching_cubes
import bl; from pieza import *; from lienzos import trae,limpia; import mh
O='/tmp/claude-0/s/937931644716/scratchpad/forja/'; AX=136.; ANG=np.radians(24); HOM=np.array([38.,120.,0.])   # hombro; los brazos se modelan separados 30°
HUESOS={'cadera':(None,0,262,-2),'cintura':('cadera',0,222,-1),'pecho':('cintura',0,168,0),'cuello':('pecho',0,103,-4),'cabeza':('cuello',0,90,-1)}
for s,L in ((-1,'A'),(1,'B')): HUESOS.update({'brazo'+L:('pecho',s*38,120,0),'ante'+L:('brazo'+L,s*58,181,0),'mano'+L:('ante'+L,s*61.5,241,3),'dedos'+L:('mano'+L,s*62,258,5),'muslo'+L:('cadera',s*22,268,-2),'pierna'+L:('muslo'+L,s*27,336,-4),'pie'+L:('pierna'+L,s*31,410,-10)})
def abre(P,s):
    """del dibujo (brazo caído) a la pose de modelado (brazo abierto)"""
    c,n=np.cos(ANG),np.sin(ANG); x=P[...,0]-s*HOM[0]; y=P[...,1]-HOM[1]; Q=np.array(P,float); Q[...,0]=s*HOM[0]+x*c+s*y*n; Q[...,1]=HOM[1]-s*x*n+y*c; return Q
def cierra(P,s):
    c,n=np.cos(ANG),np.sin(ANG); x=P[...,0]-s*HOM[0]; y=P[...,1]-HOM[1]; Q=np.array(P,float); Q[...,0]=s*HOM[0]+x*c-s*y*n; Q[...,1]=HOM[1]+s*x*n+y*c; return Q
def tramos(v):
    i=np.where(np.diff(np.concatenate([[0],v.astype(int),[0]])))[0]; return [(a/2,b/2) for a,b in zip(i[::2],i[1::2]) if b-a>6]
suav=lambda v,s=1.6: nd.gaussian_filter1d(np.asarray(v,float),s)
class Medidas:
    def __init__(m,r):
        F,Z=trae(f'{r}-j12',2.007)[:,:,3]>128,trae(f'{r}-0',2.007)[:,:,3]>128; ys=np.arange(100,246); iz=[];de=[]
        for y in ys: t=tramos(F[int(y*2)]); iz.append(132-t[0][0]); de.append(t[-1][1]-132)
        m.ys=ys; m.fuera=suav((np.array(iz)+np.array(de))/2)           # borde exterior del brazo
        yl=np.arange(276,400); I=[];E=[]
        for y in yl:
            t=[q for q in tramos(Z[int(y*2)]) if q[1]>70 and q[0]<196]; a,b=(t[0],t[-1]) if len(t)>1 else ((t[0][0],131.),(133.,t[0][1])); E.append(((132-a[0])+(b[1]-132))/2); I.append(((132-a[1])+(b[0]-132))/2)
        m.yl=yl; m.pi=suav(I); m.pe=suav(E)
def seccion(P,y,x,z,w,f,b,e):
    """distancia aproximada a una prenda hecha de secciones horizontales"""
    Y=P[...,1]; X=P[...,0]-np.interp(Y,y,x); Z=P[...,2]-np.interp(Y,y,z); W=np.interp(Y,y,w); D=np.where(Z>0,np.interp(Y,y,f),np.interp(Y,y,b)); k=(np.abs(X/W)**e+np.abs(Z/D)**e)**(1/e); d=(k-1)*np.minimum(W,D)*.92; t=np.maximum(y[0]-Y,Y-y[-1]); return np.where(t>0,np.sqrt(np.maximum(d,0)**2+t**2),np.maximum(d,t))
def une(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h),h
def malla(f,caja,paso):
    g=[np.arange(a,b+paso,paso) for a,b in caja]; G=np.stack(np.meshgrid(*g,indexing='ij'),-1); v,t,_,_=marching_cubes(f(G),0,spacing=(paso,)*3); return v+np.array([a for a,_ in caja]),t
def alisa(V,F,n=3,l=.5):
    import scipy.sparse as sp
    m=len(V); i=np.r_[F[:,0],F[:,1],F[:,2],F[:,1],F[:,2],F[:,0]]; j=np.r_[F[:,1],F[:,2],F[:,0],F[:,0],F[:,1],F[:,2]]; A=sp.coo_matrix((np.ones(len(i)),(i,j)),(m,m)).tocsr(); A.data[:]=1; d=np.asarray(A.sum(1)).ravel()
    for _ in range(n):
        for q in (l,-l*1.04): V=V+q*(A@V/d[:,None]-V)
    return V
# --- vistas del atlas del cuerpo: frente, espalda, perfil (528×912 cada una) ---
def uvF(P): return np.stack([P[:,0]*2+264,P[:,1]*2],-1)
def uvB(P): return np.stack([528+264-P[:,0]*2,P[:,1]*2],-1)
def mete(C,V,F,N,D,lado,Lx,pesos,grosor=1.,tinte=None,sesgo=None):
    """V: posición; D: punto del dibujo de cada vértice; frente o espalda por triángulo; lado: peso del perfil, Lx: su píxel"""
    nz=N[F].mean(1)[:,2]-(0 if sesgo is None else 2*(sesgo[F].mean(1)>.5)); cara=(nz>0).astype(int); P_=[];F_=[]; tot=0
    for c in (0,1):
        f=F[cara==c]; 
        if not len(f): continue
        u,i=np.unique(f,return_inverse=True); uv=(uvF if c else uvB)(D[u]); C.mete(V[u],i.reshape(-1,3),N[u],uv,np.c_[Lx[u],lado[u]],None if tinte is None else tinte[u],{k:v[u] for k,v in pesos.items()},grosor=grosor if np.ndim(grosor)==0 else grosor[u])
EJE=np.array([[100,152],[135,155],[160,157],[186,156],[210,151],[230,143],[246,139]],float); EST={}; PN=np.array([[255,118,160],[300,118,160],[340,126,163],[380,127,165],[414,128,165]],float)
def sudadera(C,M,hem=249.,manga=None):
    T=np.array([[96,15,12,13],[99,19,13.5,16],[103,25.5,16.5,20],[108,32,20.5,24],[114,37.5,23.5,27],[122,41,26,28.5],[135,43,27.5,29],[165,43.5,28,28],[195,44.5,28.5,27],[min(216,hem-14),45.6,29.3,28],[hem-9,46.4,30,29],[hem-3,45,28.6,28.2],[hem,43.8,27.6,27.2]],float)
    ya=np.arange(109,246.); fu=np.interp(ya,M.ys,M.fuera); an=np.interp(ya,[109,114,120,135,160,185,205,220,229,236,246],[9,12,13.4,13.6,13.3,13.3,13,12.4,11.6,9.2,8.6]); cx=fu-an; cz=np.interp(ya,[109,150,246],[-1,0,4])
    if manga: q=ya<=manga; ya,fu,an,cz=ya[q],fu[q],an[q]*np.interp(ya[q],[130,manga],[1,1.14 if manga<190 else 1.]),cz[q]; cx=fu-an
    def f(P,det=False):
        d=seccion(P,T[:,0],T[:,0]*0,T[:,0]*0,T[:,1],T[:,2],T[:,3],2.5); pes=np.zeros(P.shape[:-1]); lad=np.zeros(P.shape[:-1])
        for s in (-1,1):
            Q=cierra(P,s); b=seccion(Q,ya,s*cx,cz,an,an*1.12,an*1.16,2.15); d,h=une(b,d,11.); pes=np.where(h>pes,h,pes); lad=np.where(h>.02,s,lad)
        return (d,pes,lad) if det else d
    EST['f']=f
    V,F=malla(f,((-156,156),(92,hem+3),(-42,42)),1.55); V=alisa(V,F,2); V,F=bl.cuadros(V,F,4200,2); N=funde(V,F); g=f(V)*0
    _,w,s=f(V,True); D=V.copy(); S=np.where(V[:,0]<0,-1,1); Q=np.where((S<0)[:,None],cierra(V,-1),cierra(V,1)); D=V*(1-w[:,None])+Q*w[:,None]; Nd=N.copy(); R=np.where((S<0)[:,None],cierra(V+N,-1)-cierra(V,-1),cierra(V+N,1)-cierra(V,1)); Nd=uni(N*(1-w[:,None])+R*w[:,None])
    # dirección: que N apunte hacia fuera
    if ((V-[0,170,0])*N).sum(1).mean()<0: N=-N; Nd=-Nd
    y=D[:,1]; lx=np.stack([1056+2*(np.interp(y,EJE[:,0],EJE[:,1])-(D[:,2]-np.interp(y,ya,cz))*.95),y*2],-1); la=suave(Nd[:,0]*S,.3,.62)*suave(w,.5,.85); Dx0=D[:,0].copy(); t36=np.interp(y,T[:,0],T[:,1]); z36=np.maximum(8,.55*np.where(D[:,2]>0,np.interp(y,T[:,0],T[:,2]),np.interp(y,T[:,0],T[:,3]))); k36=suave(y,140,160)*(w<.5)*(np.abs(D[:,0])>35); D[:,0]=np.where(k36>0,np.sign(D[:,0])*((1-k36)*np.abs(D[:,0])+k36*(35-15*np.clip(1-np.abs(D[:,2])/(z36*1.75),0,1))),D[:,0])
    c=suave(y,196,240); m=suave(y,170,212)*(1-c); p=1-c-m; a=suave(w,.02,.96); e=suave(y,169,195); h=suave(y,236,247)*.5; A=(S<0).astype(float); B=1-A
    pes={'pecho':p*(1-a),'cintura':m*(1-a),'cadera':c*(1-a),'brazoA':a*A*(1-e),'anteA':a*A*e*(1-h),'manoA':a*A*e*h,'brazoB':a*B*(1-e),'anteB':a*B*e*(1-h),'manoB':a*B*e*h}; ti=None; lat=EST.get('lat'); ori=np.abs(Dx0); al=suave(ori,31,35.2)*(1-suave(w,.3,.62))*suave(y,118,134)
    bi=w*suave(-Nd[:,0]*S,.35,.75)*suave(y,122,134); xc=np.interp(y,[115,130,150,180,246],[43,48,50.5,51,51]); a_=np.abs(D[:,0]); fo=np.interp(y,ya,fu); inn=np.interp(y,ya,fu-2*an); D[:,0]=np.where((w>.5)&(inn<xc)&(y>112),np.sign(D[:,0])*(xc+np.maximum(0,a_-inn)*(fo-xc)/np.maximum(fo-inn,1)),D[:,0])
    if EST.get('puno',246)<245: D=D.copy(); D[:,1]=np.where(w>.5,np.interp(y,[0,205,246],[0,205,EST['puno']-2.5]),y)
    if lat is not None: cf=np.stack([np.interp(y,lat[0],lat[1][:,k]) for k in range(3)],1); cb=np.stack([np.interp(y,lat[0],lat[2][:,k]) for k in range(3)],1); m=suave(Nd[:,2],-.25,.25)[:,None]; mf=np.stack([np.interp(y,lat[0],lat[3][:,k]) for k in range(3)],1); mb=np.stack([np.interp(y,lat[0],lat[4][:,k]) for k in range(3)],1); W_=(w>.5)[:,None]; ti=np.c_[np.where(W_,(mf*m+mb*(1-m))*.9,cf*m+cb*(1-m)),np.maximum(al,bi)]
    mete(C,V,F,N,D,la,lx,pes,1.,ti,None if lat is not None else al)
def pantalon(C,M,fin=403.,hem=249.):
    t0=min(226,hem-8); corto=fin<380; yc=fin if corto else 386; yb=300 if corto else 330
    P0=np.array([[t0,42,25.5,26.5],[240,44.5,27,28.5],[255,46,27.5,30],[270,46.5,27,30.5],[284,45,25,29]],float); y=M.yl; cx=(M.pe+M.pi)/2; w=(M.pe-M.pi)/2; q=y<=yc; ya=np.r_[262,268,yb+(y[q]-yb)*np.where(y[q]>yb,(fin-yb)/(yc-yb),1)]; cx=np.r_[cx[0]-.6,cx[0]-.3,cx[q]]; w=np.r_[w[0],w[0],w[q]]; cz=np.interp(ya,[262,336,397],[-2,-4,-9.5]); g=np.interp(ya,[262,300,fin],[26,26.5,27]) if corto else np.interp(ya,[262,300,340,372,392,403] if fin<408 else [262,300,340,380,405,fin],[25,22.5,20,19.5,18.5,16] if fin<408 else [25.5,23,21.5,21,20.5,19.5]); g=g*(.55+.45*w/suav(w,14)); w=w*(1 if corto else .935)
    def f(P,det=False):
        d=seccion(P,P0[:,0],P0[:,0]*0,P0[:,0]*0-1,P0[:,1],P0[:,2],P0[:,3],2.45); h=np.zeros(P.shape[:-1])
        for s in (-1,1): b=seccion(P,ya,s*cx,cz,w,g,g*1.07,2.25); d,q=une(b,d,5.); h=np.maximum(h,q)
        return (d,h) if det else d
    V,F=malla(f,((-64,64),(t0-3,fin+3),(-38,36)),1.5); V=alisa(V,F,2); V,F=bl.cuadros(V,F,3200,2); N=funde(V,F)
    if EST.get('desde'): F=F[(V[F][:,:,1]>EST['desde']).all(1)]
    if ((V-[0,300,0])*N)[:,1:].sum(1).mean()<0: N=-N
    S=np.where(V[:,0]<0,-1,1); Y=V[:,1]; a,b=np.interp(Y,PN[:,0],PN[:,1]),np.interp(Y,PN[:,0],PN[:,2]); gz=np.interp(Y,ya,g); lx=np.stack([1056+2*((a+b)/2-np.clip((V[:,2]-np.interp(Y,ya,cz))/gz,-1,1)*(b-a)*.46),(np.interp(Y,[240,266,fin],[252,274,fin-3]) if corto else np.interp(Y,[240,268,316,fin],[250,278,325,384]))*2],-1); la=suave(N[:,0]*S,.45,.82)*suave(Y,280,296); Dp=V.copy(); Dp[:,1]=np.where(Y>yb,yb+(Y-yb)*((yc-3 if corto else 383)-yb)/(fin-yb),Y)
    m=suave(Y,250,286); e=suave(Y,320,352); q=suave(Y,392,404)*.4; A=(S<0).astype(float); pes={'cadera':1-m}
    for L,k in (('A',A),('B',1-A)): pes['muslo'+L]=m*k*(1-e); pes['pierna'+L]=m*k*e*(1-q); pes['pie'+L]=m*k*e*q
    ti=None
    if EST.get('pierna') is not None:
        den=suave(-N[:,0]*S,.5,.82)*suave(Y,288,302); ti=np.c_[np.broadcast_to(EST['pierna']*.66,(len(V),3)),den]
        if EST.get('sinperfil'): fu=suave(N[:,0]*S,.42,.7); ti=np.c_[EST['pierna']*np.where(den>fu,.66,.95)[:,None],np.maximum(den,fu)]; la=la*0
    if EST.get('liso') is not None: q=suave(Y,366,371); ti=np.c_[np.broadcast_to(EST['liso'],(len(V),3)),np.maximum(1-q,suave(np.abs(N[:,0]),.5,.8))]; la=la*0
    mete(C,V,F,N,Dp,la,lx,pes,1.,ti)
def zapatilla(C,s,alta=True):
    """perfil y planta de la Jordan 1 del dibujo"""
    AL=np.array([[0,5.5],[.05,11],[.14,15.5],[.28,19],[.40,26],[.52,37],[.62,46],[.78,48],[.90,47],[1,40]]); AN=np.array([[0,5],[.05,9.5],[.15,13],[.30,13.6],[.48,12],[.68,10.6],[.88,10.4],[1,7.5]]); AL=AL if alta else np.array([[0,5.5],[.05,11],[.14,15.5],[.28,19],[.40,24],[.52,29],[.66,31],[.80,30],[.92,31],[1,26]]); n,m=34,30; U=np.linspace(0,1,n)**.92; ang=np.radians(9)*s; V=[];D=[]
    for u in U:
        h=np.interp(u,AL[:,0],AL[:,1]); w=np.interp(u,AN[:,0],AN[:,1]); z=40-67*u
        for j in range(m):
            a=-np.pi/2+2*np.pi*j/m; c,t=np.cos(a),np.sin(a); y=3.2*(1+t) if t<0 else 3.2+(h-3.2)*t**.72; est=1-.22*np.clip((y-15)/30,0,1)-(.05 if y<1.2 else 0)+(.05 if 1.2<=y<8 else 0); x=w*est*np.sign(c)*abs(c)**.62; V.append([x,444-y,z]); D.append([u,y,a])
    V=np.array(V); D=np.array(D); F=rejilla(n,m,True); k=len(V); V=np.vstack([V,[0,444-3,41],[0,444-22,-28]]); D=np.vstack([D,[0,3,0],[1,22,0]]); i=np.arange(m); jn=(i+1)%m; F=np.vstack([F,np.stack([np.full(m,k),i,jn],1),np.stack([np.full(m,k+1),k-m+jn,k-m+i],1)]); N=funde(V,F); cen=np.stack([V[:,0]*0,np.maximum(444-D[:,1]*.5-4,410),np.clip(V[:,2],-16,28)],1)
    if ((V-cen)*N).sum(1).mean()<0: N=-N
    c,t=np.cos(ang),np.sin(ang); X,Z=V[:,0]*c+(V[:,2]+10)*t,-V[:,0]*t+(V[:,2]+10)*c-10; W=np.stack([X+s*31.5,V[:,1],Z],1); Nw=np.stack([N[:,0]*c+N[:,2]*t,N[:,1],-N[:,0]*t+N[:,2]*c],1)
    from zapatos import TIL,E
    def tj(k,x,y): x0,y0,w,h,px,py=TIL[k]; return np.stack([px+np.clip((x-x0)*E,2,w*E-3),py+np.clip((y-y0)*E,2,h*E-3)],-1)
    h=444-V[:,1]; z=V[:,2]; fr=tj('F',132-np.abs(W[:,0])*1.,441-.74*h-.40*(38-np.clip(z,-8,40))); ba=tj('B',113+V[:,0]*s*1.25,443-h*.95); pe=tj('P',96.5+66*D[:,0],443.2-h*.99); det=(N[:,2]<-.5)&(z<-14); arriba=np.maximum(0,-N[:,1]); la=1-np.maximum(suave(N[:,2]+arriba*.45,.34,.66)*suave(z,-6,2),0); la=np.where(det,1-suave(-N[:,2],.5,.8),la)
    C.mete(W,F,Nw,np.where(det[:,None],ba,fr),np.c_[pe,la],None,{'pie'+('A' if s<0 else 'B'):np.ones(len(W))})
_MH=None
def manos(C,tono):
    global _MH
    V,F,W,R,J=_MH=_MH or mh.cuerpo(); T=mh.tri(F); w=np.zeros(len(V)); dd=np.zeros(len(V))
    for b,l in W.items():
        if b.endswith('.L') and ('wrist' in b or 'metacarpal' in b or 'finger' in b):
            for v,p in l: w[int(v)]+=p; dd[int(v)]+=p*(('finger' in b) and not b.startswith('finger1'))
    k=w>.5; t=T[k[T].all(1)]; u=np.unique(t); m=-np.ones(len(V),int); m[u]=np.arange(len(u)); P=V[u]; t=m[t]; dd=dd[u]; o=J[R['bones']['wrist.L']['head']]; 
    med=J[R['bones']['finger3-1.L']['head']]; pun=J[R['bones']['finger3-3.L']['tail']]; ind=J[R['bones']['finger2-1.L']['head']]; men=J[R['bones']['finger5-1.L']['head']]
    ey=uni(med-o); ez=uni((ind-men)-((ind-men)@ey)*ey); ex=np.cross(ey,ez)   # ey hacia los dedos, ez hacia el pulgar
    L=np.stack([(P-o)@ex,(P-o)@ey,(P-o)@ez],1); esc=22.3; L*=esc; l=L[:,1]; fz=np.median(L[dd>.5][:,2]); q_=(dd>.3); L[:,2]=np.where(q_,fz+(L[:,2]-fz)*(1-.34*suave(l,8,30)),L[:,2]); palma=np.sign(np.median(L[dd>.9][:,0])) or 1
    for s in (-1,1):
        # palma hacia el muslo, dedos hacia abajo, pulgar delante
        q=np.stack([-s*palma*L[:,0]*np.sign(1),L[:,1],L[:,2]],1); D=np.stack([s*61.8+q[:,0],240.5+q[:,1],3.5+q[:,2]],1); N=funde(D,t); 
        if ((D-D.mean(0))*N).sum(1).mean()<0: N=-N
        A=abre(D,s); Na=uni(abre(D+N,s)-A); g='A' if s<0 else 'B'; C.mete(A,t,Na,tinte=tono,pesos={'mano'+g:1-dd,'dedos'+g:dd},grosor=.62)
def sinpintar(d,caja,cond):
    x0,y0,x1,y1=[int(v*2) for v in caja]; q=d[y0:y1,x0:x1]; f=q[:,:,:3].astype(int); m=nd.binary_dilation(cond(f),iterations=3)&(q[:,:,3]>200); i=nd.distance_transform_edt(m,return_distances=False,return_indices=True); q[:,:,:3]=np.where(m[:,:,None],q[:,:,:3][i[0],i[1]],q[:,:,:3]); return d
PIEL=lambda f:(f[:,:,0]>165)&(f[:,:,0]-f[:,:,2]>35)&(f[:,:,1]>95)&(f[:,:,0]-f[:,:,1]>18)
def cuellocolgante(C,cadena=True,tono=(.17,.17,.18)):
    a=np.linspace(0,2*np.pi,37)[:-1]; a=np.r_[a,a[:1]]; c,s=np.cos(a),np.sin(a); V,F,N=tubo_curva(np.stack([s*17.2,102.5+np.where(c>0,c*5.5,c*3.5),-3+c*np.where(c>0,15.5,15)],1),2.5,8,False); D=V.copy(); mete(C,V,F,N,D,np.zeros(len(V)),np.zeros((len(V),2)),{'pecho':np.ones(len(V))},.8)
    if cadena:
        t=np.linspace(-1,1,33); x=np.sin(t*np.pi/2)*17; y=121-np.abs(t)**2.1*19; z=np.interp(y,[98,104,110,116,122],[9,17,23,27,30.2]); z=np.minimum(z,30.3)*np.sqrt(np.clip(1-(np.abs(x)/44)**2.6,0,1))+1.4; V,F,N=tubo_curva(np.stack([x,y,z],1),.85,6); C.mete(V,F,N,tinte=hexa(0xc9ccd4),pesos='pecho',grosor=.35)
def atlas(r,estampa=None):
    L=lambda n:trae(f'{r}-{n}',2.007); H=500; F=L('j12'); F[H:]=L('0')[H:]; B=L('j14'); B[H:]=L('esp')[H:]; P=L('8'); crema=np.median(P[846:866,2*130:2*150][...,:3].reshape(-1,3),0); F[2*388:2*400,:,:3]=np.where((F[2*388:2*400,:,:3].max(2)<90)[:,:,None]&(np.abs(np.arange(528)-264)[None,:,None]>40),crema,F[2*388:2*400,:,:3]); z=np.zeros(P.shape[:2],bool); z[2*400:2*422,2*127:2*168]=True; z&=~((P[:,:,:3].max(2)>120)&(np.arange(912)[:,None]>2*409))
    if estampa is not None: B=estampa(B)
    for d in (F,B): m=PIEL(d[H:818,:,:3].astype(int)); d[H:818,:,3][nd.binary_dilation(m,iterations=5)]=0
    # la espalda del pantalón, del mismo tono que el frente
    a1,b1=[np.median(d[560:740,2*90:2*120][d[560:740,2*90:2*120][:,:,3]>200][:,:3],0) for d in (F,B)]; B[H:800,:,:3]=np.clip(B[H:800,:,:3]*(a1/np.maximum(b1,1)),0,255)
    if r in ('rayo','sudadera'): F=sinpintar(F,(117,109,147,127),lambda f:(f.sum(2)/3>72)&(np.ptp(f,2)<22))
    A=np.zeros((912,1584,3),np.uint8); A[:,:528]=limpia(F); A[:,528:1056]=limpia(B); p=limpia(P); p[z]=crema; p[2*400:2*409,2*96:2*127]=crema; A[:,1056:]=p; A=np.concatenate([A,np.zeros((912,464,3),np.uint8)],1)
    from zapatos import TIL,E
    for k,(x,y,w,h,px,py) in TIL.items(): A[py:py+h*E,px:px+w*E]=np.load(O+f'zap-{r}-{k}.npy')
    return Image.fromarray(A)
