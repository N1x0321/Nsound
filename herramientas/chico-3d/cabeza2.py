# Cabeza del chico sacada de las siluetas de frente y de perfil de su dibujo. Unidades: píxeles del dibujo grande (6,69 por píxel de juego)
import sys; sys.path.insert(0,'/tmp/claude-0/s/937931644716/scratchpad/forja')
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.spatial import Delaunay
from skimage.measure import marching_cubes
from matplotlib.path import Path
from pieza import *; import bl
O='/tmp/claude-0/s/937931644716/scratchpad/forja/'; V_=O+'../esr/v/'; CX,EAR=487,650
VIS={'caraF':((297,60,677,560),(0,0),1),'caraP':((380,95,860,600),(390,0),1),'peloF':((280,60,700,330),(0,515),1),'peloP':((380,95,850,365),(430,515),1),'gafa':((-160,300,160,410),(1030,0),2),'oreja':((610,335,730,475),(1030,230),2),'cuello':((0,0,740,104),(1030,520),1.35),'peloB':((0,0,500,400),(744,790),.56)}
PIEL,RAPADO,SOMBRA=hexa(0xf8c6a3),hexa(0x65432a),hexa(0xd08a6c)
def suave2(a,b,x): return suave(x,a,b)
# ---------------------------------------------------------------- texturas
def relleno(a,val,sig=((3,1.),(10,.05),(34,.002),(110,.00004))):
    ac=np.zeros(a.shape); pe=np.zeros(val.shape); f=a.astype(float)
    for s,w in sig: ac+=w*np.stack([nd.gaussian_filter(np.where(val,f[:,:,c],0.),s) for c in range(3)],-1); pe+=w*nd.gaussian_filter(val.astype(float),s)
    e=ac/np.maximum(pe,1e-12)[:,:,None]; k=np.clip(nd.distance_transform_edt(val)/2,0,1)[:,:,None]; return (f*k+e*(1-k)).clip(0,255).astype(np.uint8)
def pol(sz,p): z=Image.new('L',sz); ImageDraw.Draw(z).polygon([tuple(q) for q in p],fill=1); return np.array(z)>0
OREJA=np.array([(4,328),(14,319),(28,315),(42,318),(54,329),(62,346),(63,364),(57,383),(46,400),(33,414),(19,423),(6,425),(0,414),(-1,392),(0,352)],float)   # (hacia atrás, alto)
GAFA=np.array([(0,327),(14,326),(24,320.5),(37,315),(62,311),(94,308),(124,307.5),(146,310.5),(153,313.5),(154.5,319),(151,328),(143,336.5),(137,345),(131,362),(122,379),(108,391),(90,396.5),(67,397),(47,392.5),(33,381.5),(24,366),(18,354),(11,349),(0,347)],float)   # montura Ray-Ban Meta Wayfarer
BASEPELO=np.array([191,145,97.])
def pelolimpio(n,y1):
    """del pelo dibujado quedan el tono y los brillos; los trazos de tinta los pone la forma"""
    q=np.array(Image.open(O+n+'.png').convert('RGBA')); l=q[:,:,:3].astype(float); d=np.abs(l-BASEPELO).sum(2); br=(l.sum(2)>BASEPELO.sum()+70)&(l[:,:,2]<175)&(l[:,:,0]<250)&(np.arange(len(q))[:,None]<y1)&(q[:,:,3]>235)&nd.binary_erosion(q[:,:,3]>235,iterations=14); br=nd.binary_opening(br,iterations=1); w=nd.gaussian_filter(br.astype(float),.9)[:,:,None]; return (BASEPELO*(1-w)+np.array([224,184,122.])*w).astype(np.uint8)
LENTE=np.array([(29,332),(37,326.5),(60,322.5),(92,320),(112,320),(120,323),(121.5,331),(117,349),(109,367),(99,378.5),(86,385),(66,386),(49,381.5),(38,371),(31.5,355),(28,341)],float)
def pinta_gafas(tono):
    from scipy.interpolate import splprep,splev
    e=8; im=Image.new('RGB',(320*e,110*e),(246,244,238) if tono=='gafaS' else (43,33,31)); d=ImageDraw.Draw(im); f=lambda P:[((x+160)*e,(y-300)*e) for x,y in P]; tk,_=splprep(np.vstack([LENTE,LENTE[:1]]).T,s=3,per=True); L=np.stack(splev(np.linspace(0,1,120),tk),1)
    for s_ in(-1,1):
        Q=L*[s_,1]; c=Q.mean(0); d.polygon(f(Q),fill=(14,10,12)); R=c+(Q-c)*np.array([.935,.905]); d.polygon(f(R),fill=(40,40,42)); m=Image.new('L',im.size,0); ImageDraw.Draw(m).polygon(f(R),fill=255); g=np.linspace(0,1,im.size[1])[:,None]; br=Image.new('L',im.size,0); x0=c[0]-46; ImageDraw.Draw(br).polygon(f([(x0-6,318),(x0+40,318),(x0+2,368),(x0-14,372)]),fill=150)
        im.paste(Image.new('RGB',im.size,(150,150,154)),(0,0),Image.fromarray((np.array(m).astype(int)*np.array(br)//255).astype(np.uint8)))
        if tono!='gafaS': d.line(f(np.vstack([c+(Q-c)*1.09,(c+(Q-c)*1.09)[:1]])),fill=(64,50,46),width=e)
    for s_ in(-1,1): # cámara (su izquierda) y led de captura (su derecha)
        cx,cy,r=s_*137.5,320.5,7.4; el=lambda q,c: d.ellipse([*f([(cx-q,cy-q)])[0],*f([(cx+q,cy+q)])[0]],fill=c); el(r,(13,11,14)); el(r*.72,(44,46,54)); el(r*.60,(12,12,17))
        if s_>0: el(r*.36,(38,44,70)); d.ellipse([*f([(cx-3.4,cy-3.6)])[0],*f([(cx-.9,cy-1.1)])[0]],fill=(196,206,226))
        else: el(r*.30,(150,154,164))
    Gf=np.vstack([GAFA,np.c_[-GAFA[-2:0:-1,0],GAFA[-2:0:-1,1]]]); tk,_=splprep(np.vstack([Gf,Gf[:1]]).T,s=1.5,per=True); G=np.stack(splev(np.linspace(0,1,260),tk),1); d.line(f(G),fill=(20,12,14),width=int(3.4*e)); return im.resize((640,220),Image.LANCZOS)
def atlas(tono='gafaS'):
    A=Image.new('RGBA',(2048,1024),(191,145,97,255))
    for k in('caraF','caraP'):
        c,p,_=VIS[k]; t=Image.open(O+k+'.png').convert('RGB')
        if k=='caraP': a=np.array(t); a[pol(t.size,[(606,362),(642,362),(636,378),(626,393),(618,390),(610,376)])]=RAPADO*255; a[pol(t.size,[(640,345),(720,345),(720,470),(694,468),(686,452),(676,440),(662,425),(650,400)])]=RAPADO*255; t=Image.fromarray(a)
        A.paste(t.crop(c),p)
    for k,y1 in(('peloF',212),('peloP',240)): c,p,_=VIS[k]; A.paste(Image.fromarray(pelolimpio(k,y1)).crop(c),p)
    A.paste(Image.fromarray(pelolimpio('peloB',230)).resize((280,224),Image.LANCZOS),(744,790)); A.paste(pinta_gafas(tono),VIS['gafa'][1])
    c,p,e=VIS['oreja']; a=np.array(Image.open(V_+'rayo-cabP.png').convert('RGB')); z=(a.shape[1],a.shape[0]); m=nd.binary_erosion(pol(z,[(636+x,y+35) for x,y in OREJA]),iterations=4); l=a.astype(int); m&=~((nd.distance_transform_edt(m)<7)&(l.sum(2)<380)); m&=~nd.binary_dilation(pol(z,[(638,396),(655,388),(670,392),(674,404),(668,418),(655,430),(648,457),(628,459),(626,440),(642,410)]),iterations=3); A.paste(Image.fromarray(relleno(a,m)).crop(c).resize((240,280),Image.LANCZOS),p)
    # cuello: sombra de la mandíbula, tendones y rapado de la nuca
    E=4; g,yy=np.meshgrid((np.arange(740*E)/(736*E)-.5)*2*np.pi,392+np.arange(104*E)/(102*E)*250); X=82*np.sin(g); Z=np.where(np.cos(g)>0,86,82)*np.cos(g); t=np.broadcast_to(PIEL,(*g.shape,3)).copy(); t[yy<np.interp(Z,[-40,-25,10,50,84],[430,442,470,534,590])-20*(X/82)**2]=SOMBRA
    for s_ in(-1,1): ten=np.abs(g-s_*np.interp(yy,[548,640],[.62,.34]))<np.interp(yy,[545,575,640],[0,.016,.012]); t[ten&(yy>548)]=hexa(0x9c5b45)
    nu=(np.cos(g)<-.30)&(yy<468+9*np.abs(((g*6)%1)-.5)*2-14*(np.abs(X)/82)**2); t[nu]=RAPADO; A.paste(Image.fromarray((t*255).astype(np.uint8)).resize((999,140),Image.LANCZOS),VIS['cuello'][1]); return A
def atB(X,Y): return np.stack([744+np.clip(X+247,2,498)*.56,790+np.clip(Y-4,2,398)*.56],-1)
def at(k,x,y): (x0,y0,x1,y1),(a,b),e=VIS[k]; return np.stack([a+(np.clip(x,x0+1,x1-1)-x0)*e,b+(np.clip(y,y0+1,y1-1)-y0)*e],-1)
# ---------------------------------------------------------------- volúmenes
def seccion(P,T,e=2.25):
    """T: filas Y, medio ancho, centro z, delante, detrás"""
    Y=P[...,1]; i=lambda c:np.interp(Y,T[:,0],T[:,c]); Z=P[...,2]-i(2); W=i(1); W=W if T.shape[1]<6 else W*(1-(1-i(5))*suave(-Z,-6,62)); D=np.where(Z>0,i(3),i(4)); k=(np.abs(P[...,0]/W)**e+np.abs(Z/D)**e)**(1/e); d=(k-1)*np.minimum(W,D)*.92; t=np.maximum(T[0,0]-Y,Y-T[-1,0]); return np.where(t>0,np.sqrt(np.maximum(d,0)**2+t**2),np.maximum(d,t))
def une(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def cono(P,a,b,r0,r1): ab=b-a; h=np.clip(((P-a)@ab)/(ab@ab),0,1); return np.linalg.norm(P-(a+h[...,None]*ab),axis=-1)-(r0+(r1-r0)*h)
def rejilla3(caja,p): g=[np.arange(a,b+p,p) for a,b in caja]; return np.stack(np.meshgrid(*g,indexing='ij'),-1)
def mc(d,caja,p): v,t,_,_=marching_cubes(d,0,spacing=(p,)*3); return v+np.array([a for a,_ in caja]),t
_c=np.array([[97,45,20,70,70],[112,84,20,120,85],[135,110,20,150,112],[170,128,20,174,132],[210,136,20,184,146],[260,139,20,188,153],[300,139,20,191,154],[320,138,20,187,151],[340,135,20,181,145],[360,131,20,179,135],[380,128,20,181,122],[400,125,20,184,108],[418,121,20,185,92],[432,117,30,175,28],[445,111,44,160,26],[460,103,58,145,26],[475,93,72,129,26],[490,81,88,110,26],[503,68,104,90,24],[515,52,122,66,22],[524,36,140,42,20],[531,19,154,16,14],[534.5,6,156,6,6]],float)
_n=np.array([[392,72,-6,50,80],[418,77,0,62,80],[440,80,6,72,79],[470,81,8,82,80],[530,82,4,88,86],[560,84,0,88,88],[600,95,-4,92,92],[650,120,-8,100,98]],float)
_c=np.c_[_c,np.interp(_c[:,0],[300,340,380,418,432],[1,.98,.86,.66,.9])]
def normal_(V,F,centro):
    N=funde(V,F); return N if ((V-centro)*N).sum(1).mean()>0 else -N
def rostro(C):
    caja=((-150,150),(92,540),(-150,245)); p=5.; P=rejilla3(caja,p); d=seccion(P,_c); nz=np.minimum(cono(P,np.array([0,340.,192]),np.array([0,399.,221]),9,11),cono(P,np.array([0,399.,221]),np.array([0,420.,196]),11,12)); d=une(d,nz,11); V,F=mc(d,caja,p)
    g=np.interp(V[:,1],[422,436,450,461,473,486,500,522],[0,-2,4,-3,4.5,-5,0,2])*np.exp(-(V[:,0]/38)**2)*(V[:,2]>120); V[:,2]+=g; V,F=bl.suaviza(V,F,.6,5,8000); N=normal_(V,F,[0,330,60])
    # labios y barbilla: el perfil del dibujo, solo en el centro
    el=uni(np.stack([V[:,0]/140,(V[:,1]-330)/270,(V[:,2]-45)/190],1)); abajo=suave(N[:,1],.62,.8)*(V[:,1]>420); f=suave(V[:,2],-40,40)*(1-abajo); Nl=uni(N*(1-.92*f[:,None])+el*.92*f[:,None]); nar=np.exp(-(V[:,0]/16)**2)*(V[:,1]>345)*(V[:,1]<418)*(V[:,2]>195); Nl=uni(Nl+N*nar[:,None]*.35)
    lado=suave(np.abs(V[:,0])/np.interp(V[:,1],_c[:,0],_c[:,1]),.86,.95); lado=np.where((V[:,2]<60)&(V[:,1]<430),1,lado); ti=np.c_[np.broadcast_to(SOMBRA,(len(V),3)),abajo]; fr=V[:,2]>150
    C.mete(V,F,Nl,at('caraF',CX-4+V[:,0],V[:,1]),np.c_[at('caraP',EAR-V[:,2],V[:,1]+35),lado],ti,'cabeza',grosor=np.where(fr&(V[:,1]>415)&(V[:,1]<505)&(np.abs(V[:,0])<60),.25,1.),hondo=6)
    # cuello
    caja=((-130,130),(386,655),(-125,115)); p=6.; P=rejilla3(caja,p); V,F=mc(seccion(P,_n,2.1),caja,p); V,F=bl.suaviza(V,F,.5,4,1500); N=normal_(V,F,[0,540,0]); y,z=V[:,1],V[:,2]; som_=None; cu=suave(y,455,560); aa=np.arctan2(V[:,0],z); cr=(np.ptp(aa[F],1)>np.pi); G=F.copy(); neg=np.unique(F[cr][aa[F[cr]]<0]); mp=np.arange(len(V)); mp[neg]=len(V)+np.arange(len(neg)); G[cr]=np.where(aa[F[cr]]<0,mp[F[cr]],F[cr]); V=np.vstack([V,V[neg]]); N=np.vstack([N,N[neg]]); aa=np.r_[aa,aa[neg]+2*np.pi]; F=G; y=V[:,1]; cu=suave(y,455,560)
    C.mete(V,F,N,at('cuello',(aa/np.pi*.5+.5)*736+2,np.clip((y-392)/250*102,1,102)),pesos={'cabeza':(1-cu)*.7,'cuello':.3+.7*cu-suave(y,590,640)*.5,'pecho':suave(y,590,640)*.5}); return
    som=y<np.interp(z,[-45,-30,10,50,97],[435,445,468,528,586])-22*(np.abs(V[:,0])/82)**2; nuca=(z<-28)&(y<467+np.minimum(0,(z+60))*0+6*np.cos(V[:,0]/14)); col=np.where(nuca[:,None],RAPADO,np.where(som[:,None],SOMBRA,PIEL)); cu=suave(y,455,560); C.mete(V,F,N,tinte=col,pesos={'cabeza':(1-cu)*.7,'cuello':.3+.7*cu-np.maximum(0,suave(y,590,640))*.5,'pecho':suave(y,590,640)*.5})
def placa(poly,paso,liso=.6):
    """relleno triangulado de un contorno: puntos 2D, triángulos y el orden del borde"""
    p=np.array(poly,float); q=np.vstack([p,p[:1]]); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; n=int(s[-1]/paso); t=np.linspace(0,s[-1],n,endpoint=False)
    from scipy.interpolate import splprep,splev
    tk,_=splprep(q.T,s=len(q)*liso,per=True); u=np.linspace(0,1,n,endpoint=False); B=np.stack(splev(u,tk),1); path=Path(B); x0,y0=B.min(0); x1,y1=B.max(0); G=np.stack(np.meshgrid(np.arange(x0,x1,paso),np.arange(y0,y1,paso)),-1).reshape(-1,2); G=G[path.contains_points(G)]; dist=np.min(np.linalg.norm(G[:,None]-B[None],axis=2),1); G=G[dist>paso*.55]; A=np.vstack([B,G]); T=Delaunay(A).simplices; T=T[path.contains_points(A[T].mean(1))]; return A,T,n
def lamina3(A,T,n,sup,gr):
    """da cuerpo a una placa: sup(A)→posición y normal; gr = grosor"""
    P,N=sup(A); V=np.vstack([P,P-N*gr]); F=np.vstack([T,T+len(A)]); i=np.arange(n); j=(i+1)%n; k=len(A); S=np.vstack([np.stack([i,j,j+k],1),np.stack([i,j+k,i+k],1)]); return V,F,S,N
def orejas(C,auricular=True):
    A,T,n=placa(OREJA,6.5); fi=np.radians(37); c=OREJA.mean(0)
    for s in(-1,1):
        def sup(a):
            d=np.min(np.linalg.norm(a[:,None]-A[None,:n],axis=2),1); h=5*np.sqrt(np.clip(d/9,0,1))-5.5*suave(d,10,24); u=a[:,0]; n0=np.array([s*np.cos(fi),0,np.sin(fi)]); P=np.stack([s*(121+u*np.tan(fi)),a[:,1],14-u],1)+n0*h[:,None]; return P,np.broadcast_to(n0,P.shape)
        V,F,S,N=lamina3(A,T,n,sup,9); m=len(A); Nr=np.vstack([N,-N]); r=uni(np.stack([s*(A[:,0]-c[0])*np.tan(fi),A[:,1]-c[1],-(A[:,0]-c[0])],1)); uv=at('oreja',636+A[:,0],A[:,1]+35); tb=np.c_[np.broadcast_to(PIEL*.93,(m,3)),np.ones(m)]; ti=np.vstack([np.zeros((m,4)),tb]); e=np.r_[np.arange(n),np.arange(n)+m]; Nr[e]=uni(Nr[e]*.5+np.vstack([r[:n],r[:n]])); C.mete(V,np.vstack([F,S]),Nr,np.vstack([uv,uv]),None,ti,'cabeza',grosor=.95,hondo=2)
        if auricular: n0=np.array([s*np.cos(fi),0,np.sin(fi)]); q=lambda u,y,o:np.array([s*(121+u*np.tan(fi)),y,14-u])+n0*o; v,f,nn=tubo_curva([q(27,352,3),q(23,361,6.5),q(16,376,7.5),q(9,395,7),q(4,412,6)],[8.5,9.5,7.6,6.6,6],9); C.mete(v,f,nn,tinte=hexa(0xf4f2ee),pesos='cabeza',grosor=.7)
def zg(x): return 208-77*(np.abs(x)/140)**2.2
def gafas(C,tono='gafaS'):
    col=hexa(0xf6f4ee) if tono=='gafaS' else hexa(0x2a211f); poly=np.vstack([GAFA,np.c_[-GAFA[-2:0:-1,0],GAFA[-2:0:-1,1]]]); A,T,n=placa(poly,4.5,.04)
    def sup(a): x=a[:,0]; dz=-77*2.2/140*np.sign(x)*(np.abs(x)/140)**1.2; return np.stack([x,a[:,1],zg(x)+4],1),uni(np.stack([-dz,0*x,np.ones_like(x)],1))
    V,F,S,N=lamina3(A,T,n,sup,11); m=len(A); uv=at('gafa',A[:,0],A[:,1]); bo=A[:n]; d=uni(np.roll(bo,-1,0)-np.roll(bo,1,0)); nb=np.stack([-d[:,1],d[:,0]],1); nb*=np.sign((nb*(bo-[0,350])).sum(1).mean()); nn=np.c_[nb,np.zeros(n)]; N1=N.copy(); N1[:n]=uni(nn+N[:n]*.55); N2=-N; N2[:n]=uni(nn-N[:n]*.55); C.mete(V,F,np.vstack([N1,N2]),np.vstack([uv,uv]),None,np.vstack([np.zeros((m,4)),np.c_[np.broadcast_to(col*.8,(m,3)),np.ones(m)]]),'cabeza',grosor=.85,hondo=1)
    i=np.arange(n); j=(i+1)%n; v=np.vstack([V[:n],V[m:m+n]]); C.mete(v,np.vstack([np.stack([i,j,j+n],1),np.stack([i,j+n,i+n],1)]),np.vstack([N1[:n],N2[:n]]),tinte=col,pesos='cabeza',grosor=.85,hondo=1)
    for s in(-1,1):
        L=np.array([(146,321,118),(148,321,96),(147,321,58),(145,322,18),(140,328,-10),(136,342,-30)],float); H=[12.5,12,11,10,8.2,5]; K=[]; NN=[]
        for (x,y,z),h in zip(L,H):
            for a,b,c,e in((-5,-1,-1,-.5),(4.5,-1,1,-.5),(4.5,1,1,.5),(-5,1,-1,.5)): K.append((s*(x+a),y+b*h,z)); NN.append((s*c,e,0))
        K=np.array(K); F=rejilla(len(L),4,True); F=np.vstack([F,[[0,1,2],[0,2,3]],[[20,21,22],[20,22,23]]]); C.mete(K,F,np.array(NN),tinte=col,pesos='cabeza',grosor=.85,hondo=1)
# ---------------------------------------------------------------- pelo
_h=np.array([[82,26,20,24,24],[86,50,20,52,50],[93,76,20,88,78],[104,98,20,122,98],[122,121,20,157,121],[142,138,20,181,138],[170,153,20,202,154],[200,163,20,212,167],[225,165,20,209,171],[250,163,20,203,171],[275,159,20,199,169],[310,151,20,196,162],[350,142,20,190,150]],float)
FR=[(356,258),(368,270),(374,250),(386,256),(398,253),(404,245),(416,250),(428,234),(446,262),(458,238),(464,270),(482,239),(494,224),(500,245),(518,220),(524,255),(548,220),(560,253),(572,235),(584,262),(596,247),(604,266),(614,254)]
PE=[(440,314),(446,310),(476,270),(482,292),(506,266),(512,289),(536,262),(545,262),(560,295),(574,280)]
def borde(X,Z):
    """altura a la que acaba la masa del pelo; por debajo cuelgan los dientes"""
    a=np.abs(np.arctan2(X,Z-20)); return np.interp(a,[0,.45,.8,1.15,1.6,2.1,2.6,3.15],[222,227,235,243,258,280,304,312])
def cap(a,Y,T=_h):
    i=lambda c:np.interp(Y,T[:,0],T[:,c]); s,c=np.sin(a),np.cos(a); e=2/2.15; return np.array([i(1)*np.sign(s)*abs(s)**e,Y,i(2)+(i(3) if c>0 else i(4))*np.sign(c)*abs(c)**e])
def ncap(P,T=_h):
    h=1.; f=lambda Q:seccion(Q,T,2.15); return uni(np.stack([f(P+np.eye(3)[k]*h)-f(P-np.eye(3)[k]*h) for k in range(3)],-1))
def mechones():
    """dientes de la silueta del dibujo, como tejas: nacen en el pelo, bajan pegados y acaban en punta hacia fuera"""
    r=np.random.default_rng(4); L=[]; g=np.radians
    def m(az,Yt,out=32,largo=58,gi=.0,gr=23.):
        t=cap(az,Yt); n1=ncap(t[None])[0]; yb=max(87.,Yt-largo); b=cap(az-gi,yb); n0=ncap(b[None])[0]; yc=Yt-largo*.38; c=cap(az-gi*.45,max(88,yc)); nc=ncap(c[None])[0]; L.append((b-n0*9,c+nc*3,t+n1*out*np.array([1,.25,1]),gr,uni(n0+nc+n1)))
    for s in(-1,1):
        for az,y,o in((90,229,33),(88,181,35),(92,134,33),(90,268,25),(60,205,27),(63,160,29),(66,246,24),(122,206,31),(118,156,32),(120,252,26),(150,180,33),(150,232,31),(148,134,30),(38,136,23),(28,176,15)): m(g(s*az+r.uniform(-4,4)),y+r.uniform(-4,4),o*r.uniform(.95,1.08),58,s*g(6)*r.choice([-1,1]))
    for az,y,o in((180,152,34),(178,208,34),(182,260,26),(4,150,20),(-9,192,14),(9,200,13)): m(g(az),y,o,56,g(7))
    # coronilla: nacen atrás y apuntan hacia delante y arriba, algo a un lado
    for X,Z,dx,dz,h in((6,10,-30,34,35),(70,-6,-30,30,33),(-62,16,-38,24,29),(26,70,-24,42,27),(-42,84,-30,38,24),(78,62,-16,46,22),(14,-52,-22,20,37),(-62,-48,-36,14,30),(74,-62,26,-6,32),(8,-100,-10,-34,31),(112,14,40,12,20),(-108,-8,-40,8,20)):
        f=lambda x,z:np.interp(np.hypot(x/152,(z-20)/172),[0,.3,.5,.7,.85,1],[84,90,98,112,127,160]); b=np.array([X,f(X,Z)+7,Z],float); c=np.array([X+dx*.55,f(X+dx*.55,Z+dz*.55)-4,Z+dz*.55]); t=np.array([X+dx*1.25,f(X+dx,Z+dz)-h,Z+dz*1.25]); L.append((b,c,t,24.,np.array([0,-1.,0])))
    return L
def flequillo():
    r=np.random.default_rng(9); L=[]; a=-np.pi
    while a<np.pi:
        q=abs(a); paso=np.interp(q,[0,.8,1.6,3.1],[.098,.11,.15,.17])*r.uniform(.86,1.16); c=a+paso/2; a+=paso; y0=float(borde(np.sin(c)*160,20+np.cos(c)*190)); largo=np.interp(abs(c),[0,.9,1.6,3.1],[40,39,31,21])*r.choice([.66,.9,1.05,1.3])*r.uniform(.92,1.08); T=cap(c+r.uniform(-.05,.05),y0+largo); B=cap(c,y0-26); M=cap(c+r.uniform(-.01,.02),y0+largo*.25); nb=ncap(B[None])[0]; nm=ncap(M[None])[0]; an=paso*np.interp(abs(c),[0,1.57,3.14],[205,178,172])*.60; L.append((B-nb*16,M-nm*3.5,T-nm*np.interp(abs(c),[0,1.2,3.1],[1,1,1]),an*1.2,nm))
    return L
def hoja(b,c,t,r,n0,k=6,q=7):
    """diente de sección redonda que se afila; curva suave de b a t pasando cerca de c"""
    h=np.linspace(0,1,q)[:,None]; P=(1-h)**2*b+2*h*(1-h)*(2*c-(b+t)/2)+h*h*t; d=uni(np.gradient(P,axis=0)); V=[]; a=np.linspace(0,2*np.pi,k,endpoint=False)
    for i in range(q): u=uni(n0-d[i]*(n0@d[i])); w=np.cross(d[i],u); rr=r*(1-h[i,0]**1.7)*(.72 if i==0 else 1); V.append(P[i]+rr*(np.cos(a)[:,None]*u*.8+np.sin(a)[:,None]*w*1.1))
    V=np.concatenate(V); F=rejilla(q,k,True); ce=np.repeat(P,k,0); g=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); mal=(g*((V-ce)[F].sum(1))).sum(1)<0; F[mal]=F[mal][:,[0,2,1]]; return V,F
def tela_pelo(C,V,F,N,ti,hondo,grosor=.95,vuelta=True):
    Nc=ncap(V); y=np.maximum(V[:,1],106+np.abs(V[:,0])*.06); C.mete(V,F,N,np.where((V[:,2]<20)[:,None],atB(V[:,0],y),at('peloF',CX-4+V[:,0]*.96,y)),np.c_[at('peloP',EAR-np.clip(V[:,2],-140,225),y+35),suave(np.abs(Nc[:,0]),.62,.82)],ti,'cabeza',grosor=grosor,hondo=hondo,vuelta=vuelta)
def pelo(C,corte=None,hasta=9.):
    p=3.2; caja=((-180,180),(70,352),(-165,250)); P=rejilla3(caja,p); d=np.maximum(seccion(P,_h,2.15),P[...,1]-borde(P[...,0],P[...,2])); d=d if corte is None else np.maximum(d,corte(P))
    V,F=mc(d,caja,p); V,F=bl.suaviza(V,F,.3,2,8500); N0=normal_(V,F,[0,190,20]); Nc=ncap(V); bb=borde(V[:,0],V[:,2]); abajo=suave(N0[:,1],.45,.8)*(V[:,1]>bb-9); N=uni(Nc*.8+N0*.2); N[abajo>.5]=N0[abajo>.5]; osc=hexa(0x7a4f2c); baja=suave(V[:,1],bb-52,bb-4)*.42; tela_pelo(C,V,F,N,np.c_[hexa(0x94613a)*(1-abajo[:,None])+osc*abajo[:,None],np.maximum(abajo,baja)],75.,np.where((abajo>.3)|(V[:,1]>bb-26),0,.95))
    for m in mechones():
        v,f=hoja(*m)
        if corte is not None and (corte(v)>3).any(): continue
        n=uni(ncap(v)*.8+np.array([m[4]])*.3); tela_pelo(C,v,f,n,None,60.,vuelta=False)
    for m in flequillo():
        v,f=hoja(*m,6,6)
        if abs(np.arctan2(m[2][0],m[2][2]-20))>hasta: continue
        if hasta<4: v=m[0]+(v-m[0])*[1,.8,1]
       
        g=np.repeat(np.linspace(0,1,6),6); n=uni(ncap(v)*.85+np.array([m[4]])*.3); ti=np.c_[np.broadcast_to(hexa(0x8a5733),(len(v),3)),.30+.34*suave(g,.3,1)]; tela_pelo(C,v,f,n,ti,np.where(g<.42,80.,1.5),np.where(g<.3,0,.8),False)
def cabeza(C,tono='gafaS',conpelo=True,auricular=True):
    rostro(C); orejas(C,auricular); gafas(C,tono); conpelo and pelo(C)
