# Mochila y bolsa Shark con volumen, a partir de las vistas de la guía. Cuatro piezas: mochila, tirantes sueltos, tirantes puestos y bolsa
import sys; sys.path.insert(0,'/tmp/claude-0/s/937931644716/scratchpad/forja')
from ropa import *; import cuerpo as CU
Q=O+'../lam/q/b4-'; T=O+'../taller/'
ATW,ATH=2048,1100; POS={'mochila-frente':(0,0),'mochila-espalda':(700,0),'mochila-perfil':(1400,0),'bolsa-frente':(0,540),'bolsa-espalda':(700,540),'bolsa-lado':(1280,540)}; EV=.52
# siluetas del cuerpo (sin asas), en píxeles de la vista
mw=lambda y:np.where(y<430,338*(1-np.clip((430-y)/328,0,1)**2.5)**(1/2.5),np.interp(y,[430,620,930,975,1000],[338,344,340,325,285]))
pf=lambda y:np.interp(y,[102,130,200,330,600,960,1000],[165,110,62,28,8,10,45]); PB=384.
bw=lambda y:np.interp(y,[286,300,340,400,480,560,760,900,945,968],[30,100,170,220,256,276,287,285,268,230])
def cuad(a,valid,nombre):
    """tela limpia: sin la tinta del borde, extendida hacia fuera"""
    f=a[:,:,:3]; l=f.astype(float)@[.3,.59,.11]; d=nd.distance_transform_edt(valid); ok=(d>7)&~((d<15)&(l<46)); return CB.relleno(f,ok)
def atlas():
    A=Image.new('RGB',(ATW,ATH),(60,40,30))
    for n,(X,Y) in POS.items():
        a=np.array(Image.open(Q+n+'.png').convert('RGBA')); h,w=a.shape[:2]; y,x=np.mgrid[0:h,0:w]
        if n in('mochila-frente','mochila-espalda'): v=np.abs(x-w/2)<mw(y)
        elif n=='mochila-perfil': v=(x>pf(y))&(x<PB)
        elif n=='bolsa-lado': v=np.abs(x-290)<bw(y)
        else: c,hw,y0,y1=(697,592,292,955) if n=='bolsa-frente' else (565,540,284,890); v=(np.abs(x-c)<hw)&(y>y0)&(y<y1)
        v&=a[:,:,3]>200; A.paste(Image.fromarray(cuad(a,v,n)).resize((int(w*EV),int(h*EV)),Image.LANCZOS),(X,Y))
    # banda de tirante: damero con ribete
    t=np.zeros((90,1000,3),np.uint8); yy,xx=np.mgrid[0:90,0:1000]; k=((xx//20+yy//20)%2)[:,:,None]; t[:]=np.where(k>0,[140,93,67],[82,51,39]); t[:9]=t[-9:]=[46,44,46]; t[9:11]=t[-11:-9]=[24,17,17]; A.paste(Image.fromarray(t),(0,1008)); return A
def pu(n,x,y): X,Y=POS[n]; return np.stack([X+x*EV,Y+y*EV],-1)
redondea=lambda a,b,r:np.minimum(np.maximum(a+r,b+r),0)+np.hypot(np.maximum(a+r,0),np.maximum(b+r,0))-r
GR,TI=hexa(0x343336),hexa(0x232225)
def cinta2(C,P,W,ancho,gr,tira=None,col=None,pesos='raiz',u0=0.,grosor=.8):
    """correa plana: P eje, W dirección del ancho; tira = usa el damero"""
    P=np.asarray(P,float); W=uni(W); t=uni(np.gradient(P,axis=0)); W=uni(W-t*(W*t).sum(1,keepdims=True)); N=np.cross(t,W); n=len(P); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; V=[];NN=[];U=[]
    for k,(a,b) in enumerate(((-1,1),(1,1),(1,-1),(-1,-1))): V.append(P+W*a*ancho/2+N*b*gr/2); NN.append(uni(N*b+W*a*.55)); U.append(np.stack([u0+s*6.2,np.full(n,1008+(6 if a<0 else 84))],1))
    V=np.stack(V,1).reshape(-1,3); NN=np.stack(NN,1).reshape(-1,3); U=np.stack(U,1).reshape(-1,2); F=rejilla(n,4,True); e=4*(n-1); F=np.vstack([F,[[0,1,2],[0,2,3],[e,e+1,e+2],[e,e+2,e+3]]]); ti=None
    if tira: m=np.tile([0,0,1,1],n); ti=np.c_[np.broadcast_to(GR*.8,(len(V),3)),m]
    C.mete(V,F,NN,U if tira else None,None,ti if tira else (GR if col is None else col),pesos,grosor=grosor)
def spl(P,n): from scipy.interpolate import splprep,splev; tk,_=splprep(np.array(P,float).T,s=0,k=min(3,len(P)-1)); return np.stack(splev(np.linspace(0,1,n),tk),1)
def mochila(C):
    k=.112; c=349.; yb=1000.; hz=lambda y:(PB-pf(y))/2
    def f(P):
        x=P[...,0]/k; y=yb+P[...,1]/k; z=P[...,2]/k; ho=np.interp(y,[330,1000],[0,0]); return redondea(np.abs(x)-mw(y),np.maximum(np.abs(z-(hz(y)-192))-hz(y),np.maximum(102-y,y-1000)),34)*k*.8
    V,F,N=sdf_malla(C,f,((-42,42),(-104,3),(-24,28)),1.5,5200,lis=(.4,2)); x,y,z=V[:,0]/k,yb+V[:,1]/k,V[:,2]/k; fr=N[:,2]>-.05; la=suave(np.abs(N[:,0]),.62,.84); uf=np.where(fr[:,None],pu('mochila-frente',c+x,y),pu('mochila-espalda',c-x,y+12)); ul=pu('mochila-perfil',np.clip(PB-6-(z+192),8,PB-6),y); ar=suave(-N[:,1],.55,.8)*(y<330); ab=suave(N[:,1],.6,.85); tt=np.maximum(ar,ab); C.mete(V,F,N,uf,np.c_[ul,la],np.c_[np.where((ab>ar)[:,None],hexa(0x4a2f24),hexa(0x6b4634)),tt],'raiz')
    h=np.linspace(np.pi,0,15); cinta2(C,np.stack([np.cos(h)*17.5,-100.5-np.sin(h)*12,np.full(15,-6.)],1),np.tile([0,0,1.],(15,1)),4.6,1.9)
    for s in(-1,1): v,fa,n=tubo_curva([(s*2.4,-99,11),(s*3.0,-95.5,14.5),(s*3.4,-91,16.6)],[.9,.8,1.1],6); C.mete(v,fa,n,tinte=hexa(0x8a8b90),pesos='raiz',grosor=.35)
def sueltos(C):
    for s in(-1,1):
        P=spl([(s*13,-96,-15),(s*14.5,-99,-24),(s*16.5,-88,-38),(s*18.5,-66,-42),(s*20,-44,-36),(s*21,-27,-26)],26); cinta2(C,P,np.tile([1.,0,0],(26,1)),8.4,1.9,True); P=spl([(s*21,-29,-27),(s*23,-20,-23),(s*25,-9,-20),(s*25.5,-1.2,-24)],10); cinta2(C,P,np.tile([1.,0,0],(10,1)),3.4,.8,col=TI); P=spl([(s*20.5,-32,-29),(s*25,-22,-22),(s*28,-12,-17)],8); cinta2(C,P,np.tile([1.,0,0],(8,1)),3.4,.8,col=TI); v,fa,nn=tubo_curva([(s*18.2,-29,-28.5),(s*24,-29,-28.5)],[1.9,1.9],6); C.mete(v,fa,nn,tinte=hexa(0x4a4a4e),pesos='raiz',grosor=.6)
def puestos(C,f):
    """tirantes ajustados al pecho, en coordenadas del cuerpo"""
    g=lambda P:uni(np.stack([f(P+np.eye(3)[k]*.5)-f(P-np.eye(3)[k]*.5) for k in range(3)],-1))
    for s in(-1,1):
        P=spl([(s*15,116,-34),(s*19,104,-27),(s*24,98,-10),(s*27,100,6),(s*29,112,24),(s*30,132,32),(s*31.5,152,34),(s*34,170,32)],40); n0=None
        for it in range(14): d=f(P); n0=g(P); w=np.clip(np.arange(40)/5-.4,0,1); P=P-n0*((d-1.7)*w*.8)[:,None]; P=np.stack([nd.gaussian_filter1d(P[:,k],.9,mode='nearest') for k in range(3)],1)
        t=uni(np.gradient(P,axis=0)); cinta2(C,P,np.cross(n0,t),8.6,2.,True,u0=40,grosor=.9)
        e=P[-1]; R=spl([tuple(e-t[-1]*2),(s*39,186,24),(s*42,196,6),(s*39,202,-16),(s*32,204,-32)],20)
        for it in range(12): d=f(R); n1=g(R); w=np.ones(20); w[-4:]=np.linspace(.7,0,4); R=R-n1*((d-1.1)*w*.8)[:,None]; R=np.stack([nd.gaussian_filter1d(R[:,k],.8,mode='nearest') for k in range(3)],1)
        t1=uni(np.gradient(R,axis=0)); cinta2(C,R,np.cross(n1,t1),3.8,.9,col=TI); v,fa,nn=tubo_curva([tuple(e-np.cross(n0[-1],t[-1])*3.6+n0[-1]*.8),tuple(e+np.cross(n0[-1],t[-1])*3.6+n0[-1]*.8)],[1.9,1.9],6); C.mete(v,fa,nn,tinte=hexa(0x515156),pesos='raiz',grosor=.6)
def bolsa(C):
    k=.0925; yb=968.; HX=560.
    f=lambda P:redondea(np.abs(P[...,2]/k)-bw(yb+P[...,1]/k),np.maximum(np.abs(P[...,0]/k)-HX,np.maximum(286-(yb+P[...,1]/k),P[...,1]/k)),30)*k*.8
    V,F,N=sdf_malla(C,f,((-55,55),(-65,3),(-29,29)),1.5,5200,lis=(.4,2)); x,y,z=V[:,0]/k,yb+V[:,1]/k,V[:,2]/k; la=suave(np.abs(N[:,0]),.6,.82); fr=N[:,2]>0
    # el frente se reparte por la curva de arriba, como en el dibujo
    uf=np.where(fr[:,None],pu('bolsa-frente',697+x*592/HX*.985,y),pu('bolsa-espalda',565-x*540/HX*.985,y*606/676+22)); ul=pu('bolsa-lado',290+z*np.sign(N[:,0]),y); ab=suave(N[:,1],.6,.85); C.mete(V,F,N,uf,np.c_[ul,la],np.c_[np.broadcast_to(hexa(0x4a2f24),(len(V),3)),ab],'raiz')
    for s in(-1,1):
        h=np.linspace(np.pi,0,17); P=np.stack([np.cos(h)*17,-57-np.sin(h)**.8*30,s*(13.5-np.sin(h)*11.5)],1); P=np.vstack([[-17,-47,s*19.5],P,[17,-47,s*19.5]]); v,fa,n=tubo_curva(P,1.9,8); C.mete(v,fa,n,tinte=GR,pesos='raiz',grosor=.8)
        for q in(-1,1): cinta2(C,np.array([(q*17,-52,s*17.2),(q*17,-46,s*20.8),(q*17,-41,s*23.2)]),np.tile([1.,0,0],(3,1)),6.2,1.1,col=TI,grosor=.6)
        v,fa,n=esfera((s*(HX*k+1.6),-40,0),(1.5,2.6,1.6),6,8); C.mete(v,fa,n,tinte=hexa(0x8a8b90),pesos='raiz',grosor=.4)
if __name__=='__main__':
    atlas().save(T+'bolsos3d.png'); M=Medidas('rayo'); CU.EST={}; D=Cuerpo(); S=SPEC['rayo']; LZ['rayo']=lienzo('rayo')
    try: sudadera(D,M,S['hem'])
    except Exception as e: print('aviso',e)
    H=[('raiz',None,(0,0,0))]; at_=np.array([ATW,ATH])
    for n,fn in(('mochila',mochila),('tirantes-sueltos',sueltos),('bolsa',bolsa)): C=Cuerpo(); fn(C); saca(C,T+'b3-'+n+'.glb',1/230.5,np.zeros(3),at_)
    C=Cuerpo(); puestos(C,CU.EST['f']); saca(C,T+'b3-tirantes-puestos.glb',1/230.5,np.array([0,168,0]),at_)
