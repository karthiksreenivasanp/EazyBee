"""Build Prof. Hexa and the editable six-second lesson timelines.
Run python3 scripts/science-art.py, then rive design/hexa --verify.
--render also updates the static posters for accessibility and thumbnails.
"""
import math, os, subprocess, tempfile, sys, shutil
from pathlib import Path
project=Path('design/hexa')
art=Path('public/science/art')
art.mkdir(parents=True,exist_ok=True)
project.mkdir(parents=True,exist_ok=True)
def attr(**props):
    return ' '.join(f'{k}="{v}"' for k,v in props.items())
def shape(name,x,y,geo,col,rot=0,w=0):
    paint=f'<SolidColor colorValue="FF{col}"/>'
    paint=f'<Stroke thickness="{w}" cap="round" join="round">{paint}</Stroke>' if w else '<Fill>'+paint+'</Fill>'
    return f'<Shape name="{name}" x="{x}" y="{y}" rotation="{rot}">{geo}{paint}</Shape>'
def ellipse(x,y,a,b,c,r=0,name='Oval',stroke=0):
    return shape(name,x,y,f'<Ellipse width="{a}" height="{b}"/>',c,r,stroke)
def box(x,y,a,b,r,c,rot=0,name='Block',stroke=0):
    return shape(name,x,y,f'<Rectangle width="{a}" height="{b}" cornerRadiusTL="{r}"/>',c,rot,stroke)
def path(points,c,thick=0,corner=0,name='Path'):
    verts=''.join(f'<StraightVertex x="{x}" y="{y}" radius="{corner}"/>' for x,y in points)
    return shape(name,0,0,'<PointsPath isClosed="'+('false' if thick else 'true')+'">'+verts+'</PointsPath>',c,0,thick)
def star(x,y,s,c,n=4):
    return shape('Spark',x,y,f'<Star width="{s}" height="{s}" points="{n}" innerRadius=".4" cornerRadius="2"/>',c)
def layers(*shapes):
    return '\n'.join(reversed(shapes))
def ref(i):return f'0:{base+i}'
def group(i,x,y,name,*children,rot=0):
    return f'<Node name="{name}" id="{ref(i)}" x="{x}" y="{y}" rotation="{rot}">'+layers(*children)+'</Node>'
def keys(i,prop,points):
    values=''.join(f'<KeyFrameDouble frame="{t}" value="{v}" interpolationType="cubic"><CubicEaseInterpolator x1=".42" y1="0" x2=".58" y2="1"/></KeyFrameDouble>' for t,v in points)
    return f'<KeyedObject objectId="{ref(i)}"><KeyedProperty property="{prop}">{values}</KeyedProperty></KeyedObject>'
def speech_controls(graphic):
    import re
    bind='<DataBindContext sourcePathIds="0:10007-0:10010" propertyKey="17"/><DataBindContext sourcePathIds="0:10007-0:10011" propertyKey="16"/>'
    graphic,count=re.subn(r'<Node name="(?:Mouth|Beak|Smile)" [^>]+>',lambda m:m[0]+bind,graphic)
    assert count==1
    return graphic
def board(name,graphic,tracks='',width=360,height=320):
    return (name,base,graphic,tracks,width,height)

def machine(name,bank):
    global base
    base={'Professor':10000,'Scenes':11000,'Students':12000,'Workbench':15000}[name]
    nodes=[];transitions=[];states=[];anims=[]
    width,height=bank[0][-2:]
    for i,(clip,b,artwork,tracks,_,_) in enumerate(bank):
        if name=='Professor' and clip.endswith('Explain'):artwork=speech_controls(artwork)
        # Each timeline reveals its drawing group and runs its object tracks.
        nodes.append(f'<Node name="{clip}" id="{ref(20+i)}" opacity="{1 if i==0 else 0}">{artwork}</Node>')
        for j in range(len(bank)):
            tracks+=f'<KeyedObject objectId="{ref(20+j)}"><KeyedProperty property="opacity"><KeyFrameDouble frame="0" value="{int(i==j)}"/></KeyedProperty></KeyedObject>'
        transitions.append(f'''<StateTransition stateToId="0:{b+3}"><TransitionViewModelCondition opValue="equal">
        <TransitionPropertyViewModelComparator><BindablePropertyNumber>
        <DataBindContext sourcePathIds="{ref(7)}-{ref(8)}" propertyKey="636"/></BindablePropertyNumber></TransitionPropertyViewModelComparator>
        <TransitionValueNumberComparator value="{i}"/></TransitionViewModelCondition></StateTransition>''')
        states.append(f'<AnimationState x="{350+i%6*210}" y="{(i//6)*150}" id="0:{b+3}" animationId="0:{b+4}"/>')
        anims.append(f'<LinearAnimation id="0:{b+4}" name="{clip}" duration="360" loopValue="loop">{tracks}</LinearAnimation>')
    props=values=''
    if name=='Professor':
        for i,param,value in [(10,'jaw',.18),(11,'lipWidth',.88)]:
            props+=f'<ViewModelPropertyNumber name="{param}" id="{ref(i)}"/>'
            values+=f'<ViewModelInstanceNumber propertyValue="{value}" viewModelPropertyId="{ref(i)}"/>'
    return f"""
<Artboard name="{name}" isComponent="true" styleId="{ref(6)}" x="{(base-10000)//2}" width="{width}" height="{height}" id="{ref(1)}" defaultStateMachineId="{ref(2)}" viewModelId="{ref(7)}" viewModelInstanceId="{ref(9)}">
<LayoutComponentStyle id="{ref(6)}" name="Canvas"/>
{''.join(nodes)}
<StateMachine name="Play {name}" id="{ref(2)}"><StateMachineLayer name="Motion">
<AnyState x="100" y="180">{''.join(transitions)}</AnyState><ExitState x="100" y="-120"/>
<EntryState><StateTransition stateToId="0:{bank[0][1]+3}"/></EntryState>
{''.join(states)}
</StateMachineLayer></StateMachine>
{''.join(anims)}
</Artboard>
<ComponentAsset artboardId="{ref(1)}" name="{name}"/>
<ViewModel defaultInstanceId="{ref(9)}" name="{name}" id="{ref(7)}">
<ViewModelPropertyNumber name="scene" id="{ref(8)}"/>{props}
<ViewModelInstance exports="true" name="Default" id="{ref(9)}"><ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="{ref(8)}"/>{values}</ViewModelInstance>
</ViewModel>"""
navy='303359';ink='432B23';honey='FFCA29';coral='FF755E';white='FFFFFF'
O=ellipse;B=box;P=path;L=layers
def line(x,y,u,v,c,w=6):return P([(x,y),(u,v)],c,w)
exec(Path('scripts/science-cast.py').read_text())
moods=['Welcome' ,'Cheer','Think','Explain','Wink','Focus']
moods=[who+m for who in ['', 'Flora', 'Orbit','Mira','Jay'] for m in moods]
boards=[]
for idx,mood in enumerate(moods):
    base=idx*100
    who=next(w for w in faculty[1:] if mood.startswith(w)) if not mood in ['Welcome','Cheer','Think','Explain','Wink','Focus'] else ''
    boards.append(portrait(who,mood[len(who):]))
exec(Path('scripts/science-plates.py').read_text())

students=[]
for child in pupils:
    for action in ['Hi','Win']:
        base=(len(boards)+len(students))*100
        students.append(portrait(child,action))

exec(Path('scripts/science-bench.py').read_text())

def write():
    sheets=[machine('Professor',boards[:len(moods)]),machine('Scenes',boards[len(moods):]),machine('Students',students),machine('Workbench',experiments)]
    (project/'scene.rml').write_text('<Rive version="1" kind="fragment">\n'+'\n'.join(sheets)+'\n</Rive>\n')
def run(*args,**kw):
    subprocess.run(args,check=True,**kw)
def render():
    run('rive',project,'--verify')
    ff=os.environ.get('FFMPEG','ffmpeg')
    with tempfile.TemporaryDirectory() as tmp:
        commands=''.join(f'data scene={plates.index(name)}\nadvance 2\nscreenshot {art}/{name}.png\n' for name in plates)
        if '--bees' not in sys.argv:
            run('rive',project,'--artboard=Scenes','--viewport=840x480','--fit=contain','--commands',input=commands,text=True)
        if '--plates' in sys.argv:return
        for i,mood in enumerate(moods+[s[0] for s in students if s[0].endswith('Hi')]):
            cast='Professor' if i<len(moods) else 'Students'
            scene=i if i<len(moods) else (i-len(moods))*2
            out=art/(mood.lower()+'-still.webp')
            run('rive',project,'--artboard='+cast,'--data=scene='+str(scene),'--viewport=720x640','--fit=contain','--advance=30','--screenshot='+tmp+'/still.png')
            run(ff,'-y','-loglevel','error','-i',tmp+'/still.png','-vf','format=rgba,colorkey=0x1d1d1d:0.012:0.085,scale=396:352:flags=lanczos,format=bgra','-frames:v','1','-c:v','libwebp','-lossless','1',out)
if __name__=='__main__':
    write()
    if '--render' in sys.argv:render()
