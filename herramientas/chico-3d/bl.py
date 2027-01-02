# Puente con Blender: suavizado, retopología en cuadrados y aligerado de una malla
import bpy,numpy as np,bmesh
def _pon(V,F):
    bpy.ops.wm.read_factory_settings(use_empty=True); m=bpy.data.meshes.new('m'); m.from_pydata([tuple(map(float,v)) for v in V],[],[tuple(map(int,f)) for f in F]); m.update(); o=bpy.data.objects.new('m',m); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); return o
def _saca(o):
    d=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(d); m=e.to_mesh(); m.calc_loop_triangles(); V=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',V); T=np.empty(len(m.loop_triangles)*3,int); m.loop_triangles.foreach_get('vertices',T); return V.reshape(-1,3).copy(),T.reshape(-1,3).copy()
def suaviza(V,F,lam=1.,it=6,decima=None,sub=0):
    """suavizado que conserva el volumen; decima = número de triángulos final"""
    o=_pon(V,F)
    if it: a=o.modifiers.new('s','LAPLACIANSMOOTH'); a.lambda_factor=lam; a.iterations=it; a.use_volume_preserve=True; a.use_normalized=True
    if decima and decima<len(F): d=o.modifiers.new('d','DECIMATE'); d.ratio=decima/len(F)
    if sub: u=o.modifiers.new('u','SUBSURF'); u.levels=sub
    return _saca(o)
def cuadros(V,F,n,suave=3):
    """retopología: malla pareja de n cuadrados que se dobla bien, pegada a la forma original"""
    o=_pon(V,F); bpy.ops.object.mode_set(mode='OBJECT'); r=bpy.ops.object.quadriflow_remesh(use_preserve_sharp=False,use_preserve_boundary=False,use_mesh_symmetry=False,mode='FACES',target_faces=int(n),seed=3); m=o.data
    if suave: a=o.modifiers.new('s','SMOOTH'); a.factor=.5; a.iterations=suave
    b=_pon(V,F) if False else None; V2,T=_saca(o); return V2,T
