import numpy as np,sys; from pieza import *; sys.path.insert(0,'/tmp/claude-0/s/937931644716/scratchpad/mh'); from glb import glb
def saca(C,ruta,esc,origen,atlas,huesos=None):
    """px del dibujo (y hacia abajo) → metros (y hacia arriba)"""
    P=(np.concatenate(C.P)-origen)*esc*[1,-1,1]; N=uni(np.concatenate(C.N)*[1,-1,1]); F=np.concatenate(C.F)[:,[0,2,1]]; g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); ok=np.linalg.norm(g,axis=1)>1e-12; U=np.concatenate(C.U)/atlas; L=np.concatenate(C.L); T=np.concatenate(C.T).clip(0,1); G=np.concatenate(C.G); a={'POSITION':P,'NORMAL':N,'TEXCOORD_0':U,'_DIBUJO':L[:,:2]/np.asarray(atlas),'_TINTE':T,'_LADO':np.c_[L[:,2],G,np.concatenate(C.H)*esc]}
    if huesos:
        nom=[h[0] for h in huesos]; n=len(P); M=np.zeros((n,len(nom))); i=0
        for p,w in zip(C.P,C.W):
            for k,v in w.items(): M[i:i+len(p),nom.index(k)]+=v
            i+=len(p)
        o=np.argsort(-M,1)[:,:4]; w=np.take_along_axis(M,o,1); w/=w.sum(1,keepdims=True); a['JOINTS_0']=np.where(w>0,o,0); a['WEIGHTS_0']=w
    glb(ruta,a,F[ok],huesos); print(ruta.split('/')[-1],len(P),'vértices',int(ok.sum()),'triángulos')
