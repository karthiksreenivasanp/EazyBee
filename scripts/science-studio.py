"""Blender 5. Run from the project root with --background --factory-startup --python.
Build 5 editable character scenes, the observatory and 240 speech actions.
Export our own Python art and Blender keyframes to a small Canvas player.
"""
import bpy,json,math,sys,xml.etree.ElementTree as ET
from pathlib import Path
root=Path('public/science')
output=Path(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'dist/EazyBee-Field-Club.blend').resolve()
g={'__name__':'studio'}
for script in ['art','valley']:exec(Path(f'scripts/science-{script}.py').read_text(),g)
def num(x,k,default=0):return round(float(x.get(k,default)),4)
def build(s):
    label,_,graphic,motion,W,H=s
    groups={}
    for obj in ET.fromstring('<timeline>'+motion+'</timeline>'):
        prop=obj[0]
        groups.setdefault(obj.get('objectId'),{})[prop.get('property')]=[[num(pt,'frame')/2,num(pt,'value')] for pt in prop]
    def vector(node):
        x,y,r=[num(node,k) for k in ['x','y','rotation']]
        if node.tag=='Node':
            key=node.get('name')
            if key=='Smile' and label.endswith('Explain'):key='jaw'
            return [key,x,y,r,groups.get(node.get('id'),{}),[vector(c) for c in reversed(node)]]
        geo,style=node
        colour=style[0].get('colorValue')[2:]
        stroke=num(style,'thickness')
        a,b=num(geo,'width')/2,num(geo,'height')/2
        if geo.tag=='Ellipse':shape=['o',a,b]
        elif geo.tag=='Rectangle':shape=['b',a,b,min(a,b,num(geo,'cornerRadiusTL'))]
        elif geo.tag=='Star':
            n=int(geo.get('points'))
            shape=['p',1,[[round(a*math.sin(i*math.pi/n)*(.4 if i%2 else 1),2),round(-a*math.cos(i*math.pi/n)*(.4 if i%2 else 1),2)] for i in range(2*n)]]
        else:shape=['p',num(geo[0],'radius'),[[num(v,'x'),num(v,'y')] for v in geo]]
        return [x,y,r,colour,stroke,shape]
    return [W,H,[vector(c) for c in reversed(ET.fromstring('<art>'+graphic+'</art>'))]]
art={s[0]:build(s) for s in g['boards']+g['students']+g['experiments']+[g['valley']]}
assert len(art)==94
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
mat={}
def material(col):
    if col in mat:return mat[col]
    m=mat[col]=bpy.data.materials.new(col)
    rgb=[int(col[i:i+2],16)/255 for i in range(0,6,2)]
    m.diffuse_color=tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in rgb)+(1.,)
    m.use_nodes=True
    n=m.node_tree.nodes
    emit=n.new('ShaderNodeEmission')
    emit.inputs[0].default_value=m.diffuse_color
    m.node_tree.links.new(emit.outputs[0],n.get('Material Output').inputs[0])
    return m
def vertices(geo,open_line):
    def arc(x,y,a,b,start,count):
        return [(x+a*math.cos(math.pi*i/24),y+b*math.sin(math.pi*i/24)) for i in range(start,start+count)]
    tag,a,b,*rr=geo
    if tag=='o':return arc(0,0,a,b,0,48)
    if tag=='b':
        t=rr[0]
        if not t:return [(-a,-b),(a,-b),(a,b),(-a,b)]
        return sum((arc(sx*(a-t),sy*(b-t),t,t,k*12,13) for k,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)])),[])
    if not a or len(b)<3:return b
    out=[]
    for i,c in enumerate(b):
        if open_line and i in [0,len(b)-1]:out.append(c);continue
        def end(q):
            dist=math.dist(q,c) or .01
            return [c[k]+(q[k]-c[k])*min(a/dist,.48) for k in range(2)]
        u,v=end(b[i-1]),end(b[(i+1)%len(b)])
        for j in range(6):
            t=j/5
            out.append([(1-t)**2*u[k]+2*(1-t)*t*c[k]+t*t*v[k] for k in range(2)])
    return out
def place(name,data,x,y,z=0,r=0,parent=None):
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    obj.parent=parent;obj.location=(x,-y,z);obj.rotation_euler.z=-r
    return obj
def curve(data,parent):
    global depth
    x,y,r,col,t,geo=data
    line=bool(t and geo[0]=='p')
    points=vertices(geo,line)
    d=bpy.data.curves.new('Ink','CURVE')
    d.dimensions='2D' if not t else '3D'
    if t:d.bevel_depth=t/2;d.bevel_resolution=1;d.use_fill_caps=True
    else:d.fill_mode='BOTH'
    path=d.splines.new('POLY');path.points.add(len(points)-1)
    path.points.foreach_set('co',[v for a,b in points for v in (a,-b,0,1)])
    path.use_cyclic_u=not line;d.materials.append(material(col))
    depth+=.07
    obj=place('Ink '+col,d,x,y,depth,r,parent)
    if t:obj.scale.z=.002
def draw(nodes,parent=None):
    global jaw
    for node in nodes:
        if not isinstance(node[0],str):curve(node,parent);continue
        name,x,y,r,tracks,kids=node
        obj=place(name,None,x,y,0,r,parent)
        obj.empty_display_size=6
        if name=='Frame':obj.scale=(.9,.9,1)
        if name=='jaw':jaw=obj
        for prop,seq in tracks.items():
            if prop=='opacity':continue
            dest,idx,sign={'x':('location',0,1),'y':('location',1,-1),'rotation':('rotation_euler',2,-1),'scaleX':('scale',0,1),'scaleY':('scale',1,1)}[prop]
            for frame,value in seq:
                getattr(obj,dest)[idx]=value*sign
                obj.keyframe_insert(data_path=dest,index=idx,frame=frame+1)
        draw(kids,obj)
raw=json.loads((root/'speech-cues.js').read_text().split('cues=')[1].strip().rstrip(';'))
tracks={}
def speech(key,letters):
    act=bpy.data.actions.new('Voice • '+key[:-4])
    act.use_fake_user=True
    slot=act.slots.new('OBJECT','Speech')
    layer=act.layers.new('Mouth')
    strip=layer.strips.new(type='KEYFRAME')
    channels=strip.channelbag(slot,ensure=True)
    frames=[int(c,36) for c in letters]
    baked=[]
    for axis in (0,1):
        f=channels.fcurves.new(data_path='scale',index=axis)
        f.keyframe_points.add(len(frames))
        prev=0;coords=[]
        for i,code in enumerate(frames):
            h=code//6
            prev=.25*prev+.75*h if h else 0
            value=(.52+.118*(code%6) if h else .89) if axis==0 else (.16+.209*prev)
            coords.extend([i+1,value])
        f.keyframe_points.foreach_set('co',coords)
        for pt in f.keyframe_points:pt.interpolation='LINEAR'
        f.update()
        baked.append([round(f.evaluate(i+1)*100) for i in range(len(frames))])
    tracks[key]=''.join('%02x%02x'%pair for pair in zip(*baked))
    return act,slot
actions={k:speech(k,v) for k,v in raw.items()}
first=bpy.context.scene
for index,name in enumerate(['Explain','FloraExplain','OrbitExplain','MiraExplain','JayExplain','Valley']):
    label='Prof. '+(name[:-7] or 'Hexa') if name!='Valley' else 'Hilltop observatory'
    scene=first if not index else bpy.data.scenes.new(label)
    scene.name=label
    width,height,layers=art[name];depth=0
    scene.render.resolution_x=width*2;scene.render.resolution_y=height*2
    scene.render.resolution_percentage=100;scene.render.fps=30
    scene.render.engine='CYCLES';scene.cycles.samples=1;scene.cycles.use_denoising=False
    scene.view_settings.view_transform='Standard'
    scene.render.film_transparent=True
    cam=bpy.data.cameras.new('Flat camera');cam.type='ORTHO';cam.ortho_scale=width;cam.clip_end=3000
    scene.camera=place('Front',cam,width/2,height/2,1400)
    draw(layers)
    scene.frame_end=180
    if name!='Valley':
        file=(name[:-7].lower()+'-' if index else '')+'greeting.mp3'
        act,slot=actions[file]
        jaw.animation_data_create();jaw.animation_data.action=act;jaw.animation_data.action_slot=slot
        sound=scene.sequence_editor_create().strips.new_sound('Greeting',str((root/'voice'/file).resolve()),1,1)
        sound.sound.pack()
        scene.frame_end=len(raw[file])
    scene.frame_set(22);scene.frame_start=1
    print('BUILT',scene.name,len(scene.objects),flush=True)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active;space.region_3d.view_perspective='CAMERA'
        space.overlay.show_overlays=False;space.shading.type='SOLID';space.shading.light='FLAT';space.shading.color_type='MATERIAL'
output.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True)
(root/'animation.js').write_text('// Generated from original field club artwork and Blender actions.\nexport const art='+json.dumps(art,separators=(',',':'))+';\nexport const voiceTracks='+json.dumps(tracks,separators=(',',':'))+';\n')
for sc in (first,scene):
    sc.render.filepath=str(output.with_name(sc.name+'.png'))
    bpy.ops.render.render(scene=sc.name,write_still=True)
print('COMPLETE',len(art),len(tracks),flush=True)
