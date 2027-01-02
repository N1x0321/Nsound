# Cuerpo humano libre (MakeHuman, CC0): malla, forma de chico joven, huesos y pesos. Unidades: decímetros, y arriba, z delante
import numpy as np,json
D='/tmp/claude-0/s/937931644716/scratchpad/mh/'
def obj():
    V=[];T=[];F=[];g=''
    for l in open(D+'base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': V.append([float(x) for x in p[1:4]])
        elif p[0]=='vt': T.append([float(x) for x in p[1:3]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f' and g=='body': F.append([int(x.split('/')[0])-1 for x in p[1:]])
    return np.array(V),F
def target(V,n,w=1):
    for l in open(D+n+'.target'):
        if l[0]=='#' or not l.strip(): continue
        p=l.split(); V[int(p[0])]+=w*np.array([float(x) for x in p[1:4]])
def cuerpo():
    V,F=obj(); target(V,'caucasian-male-young'); target(V,'universal-male-young-averagemuscle-averageweight'); target(V,'male-young-averagemuscle-averageweight-idealproportions',.5); W=json.load(open(D+'default_weights.mhw'))['weights']; R=json.load(open(D+'default.mhskel')); J={k:V[v].mean(0) for k,v in R['joints'].items()}
    return V,F,W,R,J
def tri(F): return np.array([t for f in F for t in ((f[0],f[1],f[2]),(f[0],f[2],f[3])) ] if all(len(f)==4 for f in F) else [t for f in F for t in [(f[0],f[i],f[i+1]) for i in range(1,len(f)-1)]])
