import numpy as np,json,struct
# glTF mínimo con piel: attrs={'POSITION':..,'NORMAL':..}, idx, huesos=[(nombre,padre,pos_mundo)]
def glb(ruta,attrs,idx,huesos=None,extra=None):
    B=bytearray(); bv=[]; ac=[]
    def mete(a,tipo,comp,target=None,mm=False):
        while len(B)%4: B.append(0)
        bv.append({'buffer':0,'byteOffset':len(B),'byteLength':a.nbytes,**({'target':target} if target else {})}); B.extend(a.tobytes()); d={'bufferView':len(bv)-1,'componentType':comp,'count':len(a) if tipo!='SCALAR' else a.size,'type':tipo}
        if mm: d['min']=a.min(0).tolist(); d['max']=a.max(0).tolist()
        ac.append(d); return len(ac)-1
    at={}
    for k,a in attrs.items():
        a=np.asarray(a); at[k]=mete(a.astype(np.uint8),'VEC4',5121,34962) if k=='JOINTS_0' else mete(a.astype(np.float32),{2:'VEC2',3:'VEC3',4:'VEC4'}[a.shape[1]],5126,34962,k=='POSITION')
    idx=np.asarray(idx).ravel(); i=mete(idx.astype(np.uint32),'SCALAR',5125,34963); g={'asset':{'version':'2.0','generator':'Nsound'},'meshes':[{'primitives':[{'attributes':at,'indices':i}]}],'nodes':[{'mesh':0,'name':'malla'}],'scene':0,'scenes':[{'nodes':[0]}]}
    if huesos:
        P={n:np.array(p) for n,_,p in huesos}; ix={n:k+1 for k,(n,_,_) in enumerate(huesos)}; ib=np.zeros((len(huesos),16),np.float32)
        for k,(n,pa,p) in enumerate(huesos): g['nodes'].append({'name':n,'translation':(P[n]-(P[pa] if pa else 0)).tolist()}); m=np.eye(4,dtype=np.float32); m[:3,3]=-P[n]; ib[k]=m.T.ravel()
        for n,pa,_ in huesos:
            if pa: g['nodes'][ix[pa]].setdefault('children',[]).append(ix[n])
        g['skins']=[{'joints':list(ix.values()),'inverseBindMatrices':mete(ib,'MAT4',5126),'skeleton':1}]; g['nodes'][0]['skin']=0; g['scenes'][0]['nodes']=[0]+[ix[n] for n,pa,_ in huesos if not pa]
    while len(B)%4: B.append(0)
    g['bufferViews']=bv; g['accessors']=ac; g['buffers']=[{'byteLength':len(B)}]; 
    if extra: g['asset']['extras']=extra
    j=json.dumps(g,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(ruta,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(B))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(B),0x004E4942)+bytes(B))
def normales(V,F):
    n=np.zeros_like(V); f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for k in range(3): np.add.at(n,F[:,k],f)
    return n/np.maximum(1e-9,np.linalg.norm(n,axis=1,keepdims=True))
