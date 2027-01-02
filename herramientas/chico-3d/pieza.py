# Piezas de malla: se acumulan en un Cuerpo con posición, normal, dibujo (uv), segundo dibujo (uv2+peso), tinte y huesos
import numpy as np
def suave(x,a,b): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def uni(v): v=np.asarray(v,float); return v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))
def lerp(T,x): T=np.asarray(T,float); return np.interp(x,T[:,0],T[:,1])
def normales(V,F):
    n=np.zeros_like(V); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for k in range(3): np.add.at(n,F[:,k],f)
    return uni(n)
def funde(V,F,eps=1e-4):
    """normales suaves aunque haya vértices repetidos en las costuras"""
    k=np.round(V/eps).astype(np.int64); _,inv=np.unique(k,axis=0,return_inverse=True); inv=inv.ravel(); n=np.zeros((inv.max()+1,3)); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for j in range(3): np.add.at(n,inv[F[:,j]],f)
    return uni(n)[inv]
def rejilla(n,m,cierra=False):
    """caras de una rejilla n×m (filas×columnas)"""
    i,j=np.meshgrid(np.arange(n-1),np.arange(m-1 if not cierra else m),indexing='ij'); i=i.ravel(); j=j.ravel(); J=(j+1)%m; a=i*m+j; b=(i+1)*m+j; c=(i+1)*m+J; d=i*m+J; return np.concatenate([np.stack([a,b,c],1),np.stack([a,c,d],1)])
class Cuerpo:
    def __init__(s): s.P=[];s.N=[];s.U=[];s.L=[];s.T=[];s.W=[];s.F=[];s.G=[];s.H=[];s.n=0
    def mete(s,V,F,N=None,uv=None,uv2=None,tinte=None,pesos='cabeza',grosor=1.,vuelta=True,hondo=0.):
        """uv en píxeles de atlas; tinte rgb 0-1 (sRGB) o None; pesos = hueso o {hueso: array}; grosor del contorno"""
        V=np.asarray(V,float); F=np.asarray(F,int); m=len(V); N=funde(V,F) if N is None else uni(N)
        if vuelta is True:
            g=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); mal=(g*(N[F].sum(1))).sum(1)<0; F=F.copy(); F[mal]=F[mal][:,[0,2,1]]
        s.P.append(V); s.N.append(N); s.U.append(np.zeros((m,2)) if uv is None else np.broadcast_to(uv,(m,2)).astype(float)); s.L.append(np.zeros((m,3)) if uv2 is None else np.asarray(uv2,float)); s.T.append(np.c_[np.ones((m,3)),np.zeros(m)] if tinte is None else np.asarray(tinte,float) if np.ndim(tinte)==2 and np.shape(tinte)[1]==4 else np.c_[np.broadcast_to(np.asarray(tinte,float),(m,3)),np.ones(m)]); s.W.append({pesos:np.ones(m)} if isinstance(pesos,str) else pesos); s.F.append(F+s.n); s.H.append(np.broadcast_to(np.asarray(hondo,float),(m,)).copy()); s.G.append(np.broadcast_to(np.asarray(grosor,float),(m,)).copy()); s.n+=m
def hexa(h): return np.array([(h>>16&255),(h>>8&255),(h&255)])/255
def tubo_curva(P,r,seg=8,tapas=True,aplana=None):
    """tubo a lo largo de puntos P con radio r (número o lista)"""
    P=np.asarray(P,float); r=np.broadcast_to(r,(len(P),)).astype(float); t=uni(np.gradient(P,axis=0)); u=np.array([0,0,1.]) if abs(t[0][2])<.8 else np.array([1.,0,0]); V=[]; NN=[]
    for p,d,q in zip(P,t,r):
        u=uni(u-d*(u@d)); w=np.cross(d,u); a=np.linspace(0,2*np.pi,seg,endpoint=False); V.append(p+q*(np.cos(a)[:,None]*u+np.sin(a)[:,None]*w*(aplana or 1))); NN.append(np.cos(a)[:,None]*u*(aplana or 1)+np.sin(a)[:,None]*w)
    V=np.concatenate(V); NN=np.concatenate(NN); F=rejilla(len(P),seg,True)
    if tapas: n=len(V); V=np.vstack([V,P[0]-t[0]*r[0]*.4,P[-1]+t[-1]*r[-1]*.4]); a=np.arange(seg); b=(a+1)%seg; F=np.vstack([F,np.stack([np.full(seg,n),a,b],1),np.stack([np.full(seg,n+1),a+n-seg,b+n-seg],1)]); NN=np.vstack([NN,-t[0],t[-1]])
    return V,F,NN
def esfera(c,r,n=10,m=14):
    a=np.linspace(0,np.pi,n); b=np.linspace(0,2*np.pi,m,endpoint=False); V=np.array([[np.sin(x)*np.cos(y),-np.cos(x),np.sin(x)*np.sin(y)] for x in a for y in b]); return V*np.asarray(r)+np.asarray(c),rejilla(n,m,True),V
