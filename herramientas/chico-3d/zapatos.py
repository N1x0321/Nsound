# Recortes nítidos de las zapatillas (frente, perfil, talón) a 5 px por píxel de juego, sin pantalón y con el color extendido sin tinta del borde
import numpy as np,sys,json
from PIL import Image
from scipy import ndimage as nd
S='/tmp/claude-0/s/937931644716/scratchpad/'; E=5; N='rayo base sudadera bomber vaquera cuero elegante paja rayas verano abrigo'.split()
TIL={'F':(66,386,54,58,1590,4),'P':(92,394,78,50,1590,300),'B':(90,394,46,50,1590,556)}   # x,y,w,h en px de juego; posición en el atlas
def red():
    import ncnn
    n=ncnn.Net(); n.opt.num_threads=4; M=S+'esr/z/models/realesrgan-x4plus-anime'; n.load_param(M+'.param'); n.load_model(M+'.bin'); return ncnn,n
def sube(R,a):
    ncnn,n=R; a=np.pad(a,((6,6),(6,6),(0,0)),'edge').astype(np.float32)/255; q=np.ascontiguousarray(a.transpose(2,0,1)); ex=n.create_extractor(); ex.input('data',ncnn.Mat(q).clone()); _,o=ex.extract('output'); return (np.array(o).transpose(1,2,0)[24:-24,24:-24].clip(0,1)*255).astype(np.uint8)
def fuente(r,k):
    """imagen RGBA, escala px/juego y ancla del dibujo k"""
    if k=='B': h=Image.open(S+f'ropa/{"rayo" if r=="abrigo" else r}.webp').convert('RGBA'); return h.crop((2*264,3*456,3*264,4*456)),1.,(132,444)
    c={'F':0,'P':8}[k]; h=Image.open(S+f'fondos/hq/a_{r}.webp').convert('RGBA'); return h.crop(((c%6)*440,(c//6)*760,(c%6)*440+440,(c//6)*760+760)),700/418.5,(220,740)
def tejas(r,R):
    O={}
    for k,(x,y,w,h,_,_) in TIL.items():
        im,e,(ax,ay)=fuente(r,k); b=[round(v) for v in ((x-132)*e+ax,(y-444)*e+ay,(x+w-132)*e+ax,(y+h-444)*e+ay)]; q=im.crop(b); bg=Image.new('RGBA',q.size,(22,13,17,255)); bg.alpha_composite(q); g=sube(R,np.array(bg.convert('RGB'))); al=np.array(q.getchannel('A').resize((g.shape[1],g.shape[0]),Image.BICUBIC)); t=Image.fromarray(np.dstack([g,al])).resize((w*E,h*E),Image.LANCZOS); a=np.array(t).astype(int); m=a[:,:,3]>150; f=a[:,:,:3]; lum=f@np.array([.3,.59,.11])
        # pantalón: lo que se parece al color de la pernera y cuelga de arriba
        ref=np.array(im.crop([round(v) for v in ((x-132+w*.35)*e+ax,(372-444)*e+ay,(x-132+w*.65)*e+ax,(384-444)*e+ay)]).convert('RGB')).reshape(-1,3); pr=np.median(ref,0); d=np.abs(f-pr).sum(2); pan=(d<(95 if pr.mean()<90 else 70))&m; pan=nd.binary_opening(pan,iterations=5); l,n=nd.label(pan); top=set(np.unique(l[:int(.36*h*E)]))-{0}; 
        if r!='verano': pan=np.isin(l,list(top)); pan=nd.binary_dilation(pan,iterations=6); cor={'base':(394,401,402),'cuero':(392,401,402)}.get(r,(999,)*3)['FPB'.index(k)]; pan[int(max(0,(cor-y)*E)):]=False; m&=~pan
        # fuera tinta del borde
        bor=nd.distance_transform_edt(m)<7; val=m&~(bor&(lum<95)); val=nd.binary_opening(val,iterations=1); 
        # fuera del zapato: promedio suave de los colores vecinos claros, sin vetas
        lim=np.median(lum[val])*.62; bueno=val&(lum>lim); ac=np.zeros(f.shape); pe=np.zeros(lum.shape)
        for sg,w in ((4,1.),(12,.06),(40,.002),(120,.00004)):
            ac+=w*np.stack([nd.gaussian_filter(np.where(bueno,f[:,:,c],0.),sg) for c in range(3)],-1); pe+=w*nd.gaussian_filter(bueno.astype(float),sg)
        ext=ac/np.maximum(pe,1e-12)[:,:,None]; k_=np.clip(nd.distance_transform_edt(val)/3,0,1)[:,:,None]; O[k]=(f*k_+ext*(1-k_)).clip(0,255).astype(np.uint8)
    if not np.isfinite(O['B']).all() or O['B'].mean()<12: c=np.median(O['P'][150:200,250:300].reshape(-1,3),0); O['B'][:]=c; O['B'][-34:-28]=c*.35
    return O
if __name__=='__main__':
    R=red(); L=sys.argv[1:] or N; C=Image.new('RGB',(900,300*len(L)))
    base=tejas('base',R)['P'].astype(float).sum(2)
    for n,r in enumerate(L):
        T=tejas(r,R); x=0
        if r in('rayo','abrigo'): # la caña alta: las líneas de tinta de la otra Jordan sobre el cuero de esta
            y1=int((420-394)*E); z=T['P']; c=np.median(z[y1+20:y1+80,190:300].reshape(-1,3),0); k=np.clip((150-base)/90,0,1)[:,:,None]; w=np.clip((y1+10-np.arange(z.shape[0]))/16,0,1)[:,None,None]*(np.arange(z.shape[1])>150)[None,:,None]; n_=c*(1-k)+np.array([30,20,20])*k; T['P']=(z*(1-w)+n_*w).astype(np.uint8)
        for k,a in T.items(): np.save(S+f'forja/zap-{r}-{k}.npy',a); C.paste(Image.fromarray(a),(x,300*n)); x+=a.shape[1]+10
    C.save(S+'forja/zap.png')
