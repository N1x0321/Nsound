# Beagle y terrier: malla libre de Mint (CC0) aligerada, con esqueleto y pesos de Blender, y pelaje repintado en colores planos
import sys; sys.path.insert(0,'/tmp/claude-0/s/937931644716/scratchpad/forja'); sys.path.insert(0,'/tmp/claude-0/s/937931644716/scratchpad/mh')
import bpy,bmesh,numpy as np; from PIL import Image; from scipy import ndimage as nd; from glb import glb; from pieza import esfera,uni
S='/tmp/claude-0/s/937931644716/scratchpad/'
def J(p,l,pe,cu,ca,o,c1,c2,h,co,mu,ms,ro,cv,pt): 
    d=dict(cadera=(None,p),lomo=('cadera',l),pecho=('lomo',pe),cuello=('pecho',cu),cabeza=('cuello',ca),cola=('cadera',c1),colaB=('cola',c2))
    for s,L in((-1,'A'),(1,'B')):
        m=lambda q:(s*q[0],q[1],q[2]); d.update({'oreja'+L:('cabeza',m(o)),'hombro'+L:('pecho',m(h)),'codo'+L:('hombro'+L,m(co)),'mano'+L:('codo'+L,m(mu)),'muslo'+L:('cadera',m(ms)),'rodilla'+L:('muslo'+L,m(ro)),'corva'+L:('rodilla'+L,m(cv)),'pata'+L:('corva'+L,m(pt))})
    return d
PE=dict(
 beagle=dict(src='beagle-dog',J=J((0,.33,-.20),(0,.33,-.05),(0,.32,.08),(0,.39,.125),(0,.50,.17),(.068,.545,.17),(0,.375,-.275),(0,.48,-.315),(.083,.27,.09),(.085,.175,.078),(.083,.065,.088),(.072,.29,-.215),(.078,.205,-.215),(.082,.13,-.30),(.083,.03,-.285)),
   pal=[(246,242,238),(206,134,70),(38,33,36)],ojo=(.046,.532),n=9500),
 terrier=dict(src='jack-russell-terrier',J=J((0,.27,-.18),(0,.27,-.04),(0,.26,.08),(0,.335,.115),(0,.445,.165),(.048,.505,.17),(0,.315,-.235),(0,.40,-.285),(.073,.22,.095),(.075,.15,.09),(.072,.05,.092),(.062,.225,-.185),(.068,.165,-.175),(.070,.10,-.25),(.070,.022,-.225)),
   pal=[(247,245,243),(196,120,72),(46,36,38)],ojo=(.036,.452),n=9500))
PUN=dict(cabeza=(0,-.01,.13),colaB=(0,.12,.02),oreja=(.02,-.12,.03),mano=(0,-.05,.03),pata=(0,-.02,.03),lomo=None)
def pinta(src,pal,mancha=None):
    """colores planos con borde limpio: cada punto toma el color de tinta más cercano, con votación suave de sus vecinos"""
    a=np.array(Image.open(S+f'mint/perros/{src}-diffuse.png').convert('RGB')).astype(float); P=np.array(pal,float); l=a@[.3,.59,.11]; sa=np.ptp(a,2); C=[]
    for p in P: lp=p@[.3,.59,.11]; sp=np.ptp(p); C.append(np.exp(-(((l-lp)/46)**2+((sa-sp)/46)**2)))
    C=np.stack([nd.gaussian_filter(c,3.2) for c in C],-1); i=C.argmax(-1); out=P[i]; 
    if mancha is not None: # mancha del costado, pintada sobre la malla
        V,F,U=mancha; X,Y,Z=V.T; d=((Z+.045)/.042)**2+((Y-.245)/.058)**2; sel=(d[F].min(1)<1.6)&(np.abs(X[F]).mean(1)>.03)
        for f in F[sel]:
            u=U[f]*2048; x0,y0=np.floor(u.min(0)).astype(int)-1; x1,y1=np.ceil(u.max(0)).astype(int)+2; yy,xx=np.mgrid[max(0,y0):min(2048,y1),max(0,x0):min(2048,x1)]; A,B,C_=u; de=(B[1]-C_[1])*(A[0]-C_[0])+(C_[0]-B[0])*(A[1]-C_[1]); 
            if abs(de)<1e-9: continue
            a1=((B[1]-C_[1])*(xx-C_[0])+(C_[0]-B[0])*(yy-C_[1]))/de; b1=((C_[1]-A[1])*(xx-C_[0])+(A[0]-C_[0])*(yy-C_[1]))/de; c1=1-a1-b1; w=np.stack([a1,b1,c1],-1).clip(-.1,1.1); den=(a1>-.12)&(b1>-.12)&(c1>-.12); q=w@V[f]; e=((q[...,2]+.045)/.042)**2+((q[...,1]-.245)/.058)**2; m=den&(e<1+.18*np.sin(6*np.arctan2(q[...,1]-.245,q[...,2]+.045))); out[yy[m],xx[m]]=P[2]
    im=Image.fromarray(nd.gaussian_filter(out,(1.1,1.1,0)).astype(np.uint8)); return im.resize((1024,1024),Image.LANCZOS)
def perro(nom):
    D=PE[nom]; z=np.load(S+f'mint/perros/{D["src"]}.npz'); P,T,Lp,U=z['P'],z['T'],z['L'],z['U']; B=lambda p:(p[0],-p[2],p[1])
    bpy.ops.wm.read_factory_settings(use_empty=True); m=bpy.data.meshes.new('p'); m.from_pydata([B(p) for p in P.tolist()],[],T.tolist()); uv=m.uv_layers.new(name='UV'); uv.data.foreach_set('uv',U[Lp.ravel()].astype(np.float32).ravel()); m.update(); o=bpy.data.objects.new('p',m); bpy.context.collection.objects.link(o); bm=bmesh.new(); bm.from_mesh(m); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bm.to_mesh(m); bm.free(); bpy.context.view_layer.objects.active=o; o.select_set(True)
    d=o.modifiers.new('d','DECIMATE'); d.ratio=D['n']/len(T); bpy.ops.object.modifier_apply(modifier='d')
    A=bpy.data.armatures.new('a'); ao=bpy.data.objects.new('a',A); bpy.context.collection.objects.link(ao); bpy.context.view_layer.objects.active=ao; o.select_set(False); ao.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); H=D['J']; hijo={p:n for n,(p,_) in H.items() if p and n not in('cola',)}
    for n,(p,c) in H.items():
        e=A.edit_bones.new(n); e.head=B(c); k=n.rstrip('AB') if n[:4]!='cola' else n
        if n=='cadera': t=H['lomo'][1]
        elif n=='lomo': t=H['pecho'][1]
        elif n=='pecho': t=H['cuello'][1]
        elif n=='cuello': t=H['cabeza'][1]
        elif n=='cola': t=H['colaB'][1]
        elif k in PUN and PUN[k]: s=-1 if n[-1]=='A' else 1; q=PUN[k]; t=(c[0]+(s*q[0] if k=='oreja' else q[0]),c[1]+q[1],c[2]+q[2])
        else: t=H[hijo[n]][1]
        e.tail=B(t)
    for n,(p,_) in H.items():
        if p: A.edit_bones[n].parent=A.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active=ao; r=bpy.ops.object.parent_set(type='ARMATURE_AUTO'); nom_=list(H); W=np.zeros((len(o.data.vertices),len(nom_))); gi={g.index:g.name for g in o.vertex_groups}
    for v in o.data.vertices:
        for g in v.groups: W[v.index,nom_.index(gi[g.group])]=g.weight
    print(nom,r,'sin peso',int((W.sum(1)<1e-4).sum()),'de',len(W)); V=np.array([v.co for v in o.data.vertices]); V=np.stack([V[:,0],V[:,2],-V[:,1]],1); vacio=W.sum(1)<1e-4
    if vacio.any(): from scipy.spatial import cKDTree; i=cKDTree(V[~vacio]).query(V[vacio])[1]; W[vacio]=W[~vacio][i]
    o.data.calc_loop_triangles(); F=np.array([t.vertices for t in o.data.loop_triangles]); L=np.array([t.loops for t in o.data.loop_triangles]); Uv=np.array([q.uv for q in o.data.uv_layers[0].data]); nv=np.zeros_like(V); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); [np.add.at(nv,F[:,k],fn) for k in range(3)]; nv=uni(nv)
    key=np.c_[F.ravel(),(Uv[L.ravel()]*4096).round().astype(int)]; u,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); vi=F.ravel()[ix]; uvv=Uv[L.ravel()][ix]; G=inv.reshape(-1,3); pos=V[vi]; nor=nv[vi]; w=W[vi]; n=len(vi); tin=np.zeros((n,4)); uu=np.c_[uvv[:,0],1-uvv[:,1]]
    # brillo de los ojos
    for s in(-1,1):
        x,y=s*D['ojo'][0],D['ojo'][1]; c=V[(np.hypot(V[:,0]-x,V[:,1]-y)<.008)&(V[:,2]>.15)]; 
        if not len(c): print('sin ojo'); continue
        ev,ef,en=esfera((x+s*.001-.003*0,y+.004,c[:,2].max()+.0005),(.0042,.0046,.0026),6,8); q=np.zeros((len(ev),len(nom_))); q[:,nom_.index('cabeza')]=1; G=np.vstack([G,ef+len(pos)]); pos=np.vstack([pos,ev]); nor=np.vstack([nor,en]); uu=np.vstack([uu,np.zeros((len(ev),2))]); tin=np.vstack([tin,np.tile([1,1,1,1],(len(ev),1))]); w=np.vstack([w,q])
    lad=np.c_[np.zeros(len(pos)),np.ones(len(pos)),np.zeros(len(pos))]; lad[n:,1]=0; oi=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,oi,1); ww/=ww.sum(1,keepdims=True); g=np.cross(pos[G[:,1]]-pos[G[:,0]],pos[G[:,2]]-pos[G[:,0]]); mal=(g*nor[G].sum(1)).sum(1)<0; G[mal]=G[mal][:,[0,2,1]]
    glb(S+f'taller/c3-{nom}.glb',dict(POSITION=pos,NORMAL=nor,TEXCOORD_0=uu,_DIBUJO=uu,_TINTE=tin,_LADO=lad,JOINTS_0=np.where(ww>0,oi,0),WEIGHTS_0=ww),G,[(k,p,c) for k,(p,c) in H.items()]); pinta(D['src'],D['pal'],(P,T,None) if 0 else ((pos[:n],G[(G<n).all(1)],uu[:n]) if nom=='terrier' else None)).save(S+f'taller/c3-{nom}.png'); print(nom,len(pos),'vértices',len(G),'triángulos')
if __name__=='__main__':
    for n in sys.argv[1:] or PE: perro(n)
