"""36 lesson artboards. Executed by science-art.py inside its drawing context."""
O=ellipse
B=box
P=path
L=layers
green='4DB868';dark='228769';lime='95D849';blue='36ADEB';sky='9FE4FF'
red='FF615B';orange='FF9836';brown='985539';tan='D78A56';cloud='F5FCFF';violet='8A66DD'
def line(x,y,u,v,c,w=6):return P([(x,y),(u,v)],c,w)
def leaf(x,y,d,c=green):
    return L(O(x,y,65,31,c,d*.52),line(x-22,y-12*d,x+21,y+11*d,dark,3))
def sprout(x,y):
    return L(P([(x,y),(x-5,y-32),(x+6,y-77)],dark,8,15),leaf(x-27,y-43,1),leaf(x+25,y-68,-1,lime))
def flower(x,y):
    return L(*[O(x+40*math.cos(i*math.pi/4),y+40*math.sin(i*math.pi/4),58,36,white,i*math.pi/4) for i in range(8)],O(x,y,54,54,honey),O(x-6,y-6,18,10,'FFEF79',-.35))
def water(x,y):
    return L(B(x,y,95,123,14,white),B(x,y+17,83,78,9,blue),B(x-26,y,10,82,5,'B8EFFF'))
def rock(x,y,c=navy):
    return L(P([(x-46,y+20),(x-44,y-8),(x-19,y-34),(x+20,y-34),(x+46,y+2),(x+38,y+24)],c,0,9),
             P([(x-43,y-6),(x-16,y-32),(x+20,y-33),(x+3,y-6)],'606689',0,4))
def bowl(x,y,c):
    return L(O(x,y,118,46,c),*[O(x+(i%6-2.5)*16,y-5+(i//6-1)*12,14,10,'FEF3C9' if i%3 else orange,-.23) for i in range(18)],
        P([(x-62,y),(x+62,y),(x+37,y+49),(x-37,y+49)],c,0,13),B(x,y,121,9,4,white))
def spoon(x,y,c):return L(B(x,y+25,16,100,8,c),O(x,y-34,52,70,c),O(x-8,y-40,12,26,white,.3))
def tree(x,y):
    return L(B(x,y+28,23,89,10,brown),O(x,y-29,99,98,green),O(x-21,y-45,42,40,lime))
def raincloud(x,y,c=white):
    return L(B(x,y,143,52,26,c),O(x-25,y-20,65,65,c),O(x+19,y-24,78,78,c))
def starfield():return L(*[star(15+(i*79)%392,12+(i*61)%214,5+i%4*2,white) for i in range(32)])
def compass(x,y):
    return L(O(x,y,169,169,orange),O(x,y-5,155,155,honey),O(x,y-5,134,134,white),
             *[line(x+53*math.cos(i*math.pi/4),y-5+53*math.sin(i*math.pi/4),x+59*math.cos(i*math.pi/4),y-5+59*math.sin(i*math.pi/4),navy,4) for i in range(8)],
             P([(x-28,y+50),(x-13,y-9),(x+13,y+5)],navy),P([(x+28,y-55),(x-13,y-9),(x+13,y+5)],red),O(x,y-3,14,14,ink))
def magnet(x,y):
    return L(B(x,y+6,141,64,12,red),B(x+34,y+6,73,64,10,'3879D8'),B(x,y-18,130,6,3,'FFFFFF'))
def blockIce(x,y):return L(B(x,y,63,57,12,blue),B(x,y-6,63,50,12,sky),B(x-12,y-13,11,26,5,white,.62))
def temp(x,y):
    return L(B(x,y,36,151,18,white),O(x,y+59,54,54,white),B(x,y+21,14,80,7,red),O(x,y+60,36,36,red),*[line(x+21,y-58+i*16,x+33+(i%2)*8,y-58+i*16,navy,4) for i in range(7)])
def mountain(x,y):
    return L(P([(x-129,y),(x,y-140),(x+135,y)],'559BC1',0,13),P([(x-44,y-93),(x,y-140),(x+46,y-92),(x+10,y-103),(x-10,y-90)],white,0,6))
def lentils(x,y):
    return L(O(x,y,200,192,'E7974F'),O(x,y,179,177,'F8CA56'),*[O(x+(i**.5)*9.8*math.cos(i*2.4),y+(i**.5)*9.8*math.sin(i*2.4),14,13,navy if i in [9,21,30,48,50] else 'FFF18E' if i%3 else 'F3A328') for i in range(64)])
def loader():
    # Each scene is drawn in a 420 x 240 logical canvas. Declare back layers first.
    yield 'c1s1','D5F6DA',L(O(206,158,383,114,green,-.14),L(line(32,182,384,137,dark,7),*[line(x,186-x*.13,x+32,186-x*.13+d*(28 if x<290 else 16),'A7DE65',4) for x in [59,107,157,216,266,310] for d in [-1,1]]),*[L(O(x,y+3,23,19,'299E96'),O(x,y,22,18,sky),O(x-3,y-3,10,6,white,-.31)) for x,y in [(99,131),(145,183),(314,164)]],
        *[line(176+i*30,116,155+i*44,151,navy,7) for i in range(3)],O(264,115,74,62,navy),
        L(O(197,101,132,112,'C33445'),O(195,96,131,105,red),line(151,73,222,145,'D03940',4)),L(O(207,76,100,58,'FF7D68'),O(192,58,36,13,'FFBA96',-.28)),*[O(x,y,24,24,navy) for x,y in [(164,85),(218,65),(214,121)]],
        O(277,108,13,15,white),O(279,109,8,9,navy),line(276,96,302,74,navy,5),O(304,73,10,10,navy),star(113,54,29,'F7AC16'))
    yield 'c1s2','DCF5FF',L(*[L(P([(x-55,127),(x+55,127),(x+41,205),(x-41,205)],tan,0,10),B(x,132,121,24,7,brown),O(x,120,102,14,ink)) for x in [123,296]],sprout(296,120),O(117,115,26,16,tan,-.3),O(355,47,27,27,honey))
    yield 'c2s1','D7F6E6',L(line(256,138,256,258,dark,10),leaf(285,182,-1),flower(256,120),O(138,57,34,62,white,-.7),O(169,57,37,61,white,.45),O(153,95,109,76,honey),B(135,95,18,69,9,ink),B(159,95,15,74,7,ink),O(185,86,11,13,ink),O(190,103,14,8,coral))
    yield 'c2s2','DDF9E4',L(O(209,118,273,140,green,-.26),line(68,156,325,87,dark,8),*[line(x,173-x*.26,x+28,173-x*.26+d*(51 if 124<x<264 else 34), 'CDFF97',4) for x in range(105,286,33) for d in [-1,1]],star(330,155,32,honey))
    yield 'c2s3','FFECC0',L(O(341,55,59,59,orange),O(87,237,580,176,'F9CF70'),O(347,250,590,140,'F5BD53'),
        *[B(x,157,18,93,9,c) for x,c in [(155,brown),(238,brown),(139,tan),(224,tan)]],B(189,126,140,66,33,tan),O(190,104,73,86,tan),
        P([(242,126),(265,114),(283,55)],tan,34,18),O(300,55,67,33,tan),B(282,39,13,26,6,tan,-.4),O(295,50,7,8,ink),line(131,127,107,163,brown,7))
    yield 'c3s1','E0F4FF',L(B(232,90,42,179,21,navy,.65),O(210,124,208,68,navy),O(210,129,181,49,lime),P([(100,126),(320,126),(278,204),(142,204)],'667496',0,30),B(210,137,216,18,9,navy),leaf(142,81,1))
    yield 'c3s2','FFE4D6',L(O(210,120,262,211,white),O(210,120,236,185,'E8F3F7'),O(154,118,93,100,white),O(243,78,103,73,orange),*[O(212+i*15,78+8*math.sin(i),13,12,honey) for i in range(5)],O(259,157,100,66,green),*[O(x,y,24,19,red) for x,y in [(270,147),(223,162),(265,175)]])
    yield 'c3s3','E8E6FF',L(O(181,135,196,133,tan,-.23),O(181,123,193,130,'FFE49C',-.23),O(174,117,95,60,navy,-.24),O(209,108,45,48,navy),B(284,53,22,88,9,'8C76D7',.67),B(308,30,38,58,16,navy,.67),O(244,111,14,17,navy))
    yield 'c3s4','DDF6F1',L(bowl(141,93,'DF7B32'),bowl(278,93,'B34D41'),bowl(209,153,'4B9970'))
    yield 'c4s1','DFF0FF',L(magnet(210,75),*[B(155+i*30,136+(i%2)*12,15,55,7,'657C96',-.5+i*.37,stroke=5) for i in range(5)],star(312,113,24,honey))
    yield 'c4s2','DFF6FA',compass(210,121)
    yield 'c4s3','EEEAFE',L(magnet(107,121),magnet(313,121),P([(190,119),(204,129),(190,139)],navy,6),P([(229,119),(215,129),(229,139)],navy,6))
    yield 'c5s1','F4E7FF',L(B(210,124,277,79,12,honey),*[line(x,86,x,100+(i%5==0)*17,brown,4) for i,x in enumerate(range(90,340,12))],B(260,139,76,13,7,orange))
    yield 'c5s2','DFF1FF',L(B(204,160,277,60,9,honey),*[line(x,131,x,145+(i%5==0)*12,brown,3) for i,x in enumerate(range(85,335,12))],B(182,88,217,28,6,orange),B(87,88,30,28,5,red),B(105,88,15,28,2,'ACBBC6'),P([(290,74),(325,88),(290,102)],'F8CB98'),P([(313,83),(325,88),(313,93)],navy))
    yield 'c5s3','E0F6FF',L(P([(68,217),(100,32),(320,32),(352,217)],blue,15,9),line(138,33,163,169,brown),line(267,33,292,169,brown),B(227,171,153,26,11,red),B(227,165,153,12,6,'FF9C68'))
    yield 'c6s1','E2F7ED',L(*[spoon(121+i*88,112,c) for i,c in enumerate([tan,'8299AE',coral])])
    yield 'c6s2','E9E9FF',L(star(211,124,160,orange,5),B(210,120,191,178,16,'56B9EA',stroke=8),line(134,90,171,52,white,11),line(137,118,159,95,white,7))
    yield 'c6s3','DDF6FF',L(water(189,148),B(292,49,131,13,6,'718FAF',-.48),O(225,82,66,24,'718FAF',-.4),*[B(186+i%3*14,95+i*6,8,8,2,white,.14*i) for i in range(13)])
    yield 'c7s1','E3F1FF',L(water(129,132),blockIce(117,91),B(290,133,102,122,16,coral),O(289,75,100,25,'A8502B'),*[P([(x,55),(x+7,40),(x,23)],white,9,10) for x in [258,283,308]])
    yield 'c7s2','E1F4FF',L(B(211,121,218,59,28,white,-.41),B(328,70,63,59,22,blue,-.41),B(102,168,79,19,9,white,-.41),B(65,184,40,15,6,'708698',-.41),B(213,119,69,37,7,'8BD6CC',-.41),O(268,97,21,21,blue))
    yield 'c7s3','DDF6FA',temp(194,112)
    yield 'c8s1','D8F1FF',L(water(208,129),blockIce(191,102),*[O(x,90+i*33,13,19,blue) for x in [147,269] for i in range(3)])
    yield 'c8s2','D7F2FF',L(O(218,183,240,45,'8AD5FF'),blockIce(163,143),blockIce(251,149),blockIce(198,91),star(279,76,31,white))
    yield 'c8s3','BFE8FF',L(mountain(87,240),mountain(344,240),B(210,231,430,51,10,blue),raincloud(212,79),*[line(x,130,x-10,152,blue,7) for x in range(147,295,28)])
    yield 'c9s1','FFF0CD',lentils(210,119)
    yield 'c9s2','D8F7F3',L(B(210,181,141,76,32,white),O(210,155,138,32,tan),line(210,101,210,152,brown,12),P([(117,60),(303,60),(230,125),(190,125)],'81A0AC',0,12),B(274,60,330,12,6,navy),*[O(x,54,25,12,dark,.44*x) for x in range(150,290,23)])
    yield 'c9s3','C7EFFF',L(O(340,59,63,63,honey),B(211,199,440,138,4,blue),P([(40,201),(163,61),(292,201)],white,0,14),P([(175,209),(273,100),(373,209)],cloud,0,10),*[O(x,173+14*math.sin(x),11,8,sky) for x in range(98,247,27)])
    yield 'c10s1','E4F9DD',L(P([(93,192),(190,137),(298,68)],dark,7,9),*[O(115+i*23,143-i*15+d*19,17,52,green,1.48 if d==1 else -.26) for i in range(7) for d in [-1,1]],star(296,68,95,'FC73A7',14),O(295,68,32,32,honey))
    yield 'c10s2','E0F7FF',L(O(210,226,457,144,brown),B(214,156,39,23,10,tan,-.2),P([(221,153),(230,180),(215,210)],'FDE7BB',6,9),sprout(211,152))
    yield 'c10s3','C8F2FB',L(O(204,194,320,54,green),O(210,154,165,80,dark),O(210,138,110,103,lime),B(210,103,172,90,44,green),*[L(O(x,68,66,69,green),O(x,68,44,48,white),O(x,70,22,25,navy)) for x in [164,256]],P([(187,106),(209,118),(233,106)],ink,6,19),*[O(x,182,36,20,lime) for x in [161,258]])
    yield 'c11s1','D7F4FF',L(O(210,253,520,126,green),B(210,157,15,126,6,white),*[O(210+36*math.sin(a),94-36*math.cos(a),20,88,white,a) for a in [0,2.094,4.189]],O(210,94,29,29,blue),line(78,100,111,100,blue,6),line(88,117,131,117,blue,6))
    yield 'c11s2','CCF1FF',L(O(317,57,61,61,honey),mountain(223,222),O(205,245,550,201,lime),P([(220,161),(286,158),(160,240),(68,240)],blue,0,5),tree(97,127),tree(318,132))
    yield 'c11s3','FFE9CB',L(rock(154,149,ink),rock(256,162,navy),rock(211,92,ink))
    yield 'c12s1','252852',L(starfield(),P([(62,59),(114,65),(161,85),(202,118),(210,171),(296,183),(325,128),(202,118)],'778CE2',3),*[star(x,y,27,'FFE272') for x,y in [(62,59),(114,65),(161,85),(202,118),(210,171),(296,183),(325,128)]])
    yield 'c12s2','2F325D',L(starfield(),O(212,120,172,172,'EEF3F8'),*[O(x,y,r,r,'B9C9E1') for x,y,r in [(213,71,36),(171,103,26),(253,135,55),(182,174,29),(269,94,16)]])
    yield 'c12s3','272752',L(starfield(),O(210,121,337,84,'6651B1',-.41),O(210,121,250,65,'A587EE',-.41),O(210,121,156,56,'F4D7FF',-.41),O(210,121,54,54,'FFE699'),*[star(68+i*26,184-i*12+25*math.sin(i*5),11+i%4*2,white) for i in range(12)])

def motion(name,parts):
    # Slice in painter's order. Each group has a local pivot in the drawing.
    shapes=list(reversed(parts.splitlines()))
    if name=="c1s1":
        shapes=[shapes[0],L(*shapes[1:14]),*[L(*shapes[a:a+3]) for a in [14,17,20]],*shapes[23:28],L(*shapes[28:31]),L(*shapes[31:33]),*shapes[33:]]
    tracks=[]
    def animate(start,end,x,y,prop,values,label):
        targets=shapes[start:end]
        assert targets and all(targets), (name,start,end)
        n=10+len(tracks)
        chunk='<Node name="Artwork" x="'+str(-x)+'" y="'+str(-y)+'">'+L(*targets)+'</Node>'
        shapes[start]=group(n,x,y,label,chunk)
        for j in range(start+1,end):shapes[j]=''
        offset={'x':x,'y':y}.get(prop,0)
        tracks.append(keys(n,prop,[(t,v+offset) for t,v in values]))
    def move(a,b,x,y,prop,amount,label):
        animate(a,b,x,y,prop,[(0,0),(87,amount),(185,0),(263,amount*.6),(360,0)],label)
    def pulse(a,b,x,y,label,prop='scaleY',lo=.67):
        animate(a,b,x,y,prop,[(0,1),(97,lo),(188,1),(259,lo),(360,1)],label)
    if name=='c1s1':move(5,len(shapes)-1,0,0,'x',27,'Ladybird walking')
    elif name=='c1s2':pulse(6,11,296,120,'Seedling','scaleY',.18)
    elif name=='c2s1':move(13,len(shapes),0,0,'y',-27,'Hovering bee')
    elif name=='c2s2':
        for j in range(2,14):pulse(j,j+1,0,0,'Branch '+str(j),'opacity',.18)
    elif name=='c2s3':move(9,13,242,126,'rotation',.14,'Camel looking around')
    elif name=='c3s1':move(0,1,210,128,'rotation',-.62,'Pestle')
    elif name=='c3s2':pulse(9,len(shapes),256,155,'Vegetables','scaleX',.88)
    elif name=='c3s3':animate(6,7,0,0,'y',[(0,-32),(50,0),(180,0),(270,-32),(360,-32)],'Iodine drop')
    elif name=='c3s4':
        for j in range(3):animate(j*21,j*21+21,0,0,'y',[(0,0),(20+j*85,0),(52+j*85,-16),(90+j*85,0),(360,0)],'Grain bowl')
    elif name=='c4s1':
        for j in range(5):animate(3+j,4+j,0,0,'y',[(0,32),(24+j*6,32),(58+j*6,-4-(j%2)*10),(281,-4-(j%2)*10),(360,32)],'Clip')
    elif name=='c4s2':animate(11,14,210,118,'rotation',[(0,-1.4),(52,.6),(94,-.25),(136,.08),(177,0),(292,0),(360,-1.4)],'Compass needle')
    elif name=='c4s3':
        for j in range(2):move(j*3,j*3+3,0,0,'x',(1-2*j)*23,'Opposite poles')
    elif name=='c5s1':move(22,23,0,0,'x',-108,'Compare divisions')
    elif name=='c5s2':move(22,27,0,0,'x',21,'Move the pencil')
    elif name=='c5s3':
        for j in range(2):animate(j+1,j+2,138+129*j,33,'rotation',[(t,.36 if t%120==0 else 0) for t in range(0,361,60)],'Rope')
        animate(3,5,0,0,'x',[(t,-50 if t%120==0 else 0) for t in range(0,361,60)],'Seat')
        animate(3,4,0,0,'y',[(t,2.2 if t%60 else 0) for t in range(0,361,30)],'Arc')
    elif name=='c6s1':
        for j in range(3):move(j*3,j*3+3,121+j*88,111,'rotation',(1-2*(j%2))*.18,'Compare spoons')
    elif name=='c6s2':move(2,4,0,0,'x',78,'Light on glass')
    elif name=='c6s3':
        for j in range(13):
            t=j*9
            animate(j+5,j+6,0,0,'y',[(0,-19),(t+1,-19),(t+99,30),(300,30),(360,-19)],'Falling grain')
            # Nest a dissolve animation around the path.
            animate(j+5,j+6,0,0,'opacity',[(0,1),(t+50,1),(t+100,0),(310,0),(360,1)],'Dissolve')
    elif name=='c7s1':
        for j in range(3):move(8+j,9+j,0,0,'y',-15,'Warm mist')
    elif name=='c7s2':pulse(4,5,0,0,'Display','opacity',.32)
    elif name=='c7s3':pulse(2,3,194,172,'Liquid column','scaleY',1.46)
    elif name=='c8s1':
        for j in range(6):move(6+j,7+j,0,0,'y',12+j*3,'Outside droplet')
    elif name=='c8s2':
        for j,x in enumerate([163,251,198]):pulse(j*3+1,j*3+4,x,175,'Ice melting','scaleY',.48)
    elif name=='c8s3':
        for j in range(6):
            a=8+j
            animate(a,a+1,0,0,'y',[(t,((t+j*10)%60)*1.1) for t in range(0,361,5)],'Rain')
            animate(a,a+1,0,0,'opacity',[(t,min(1,((t+j*10)%60)/10,(55-((t+j*10)%60))/10)) for t in range(0,361,5)],'Droplet')
    elif name=='c9s1':
        for j in [9,21,30,48,50]:move(j+2,j+3,0,0,'x',112,'Pick out a stone')
    elif name=='c9s2':pulse(2,3,210,102,'Filtered tea','scaleX',.48)
    elif name=='c9s3':pulse(4,len(shapes),180,172,'Salt crystals','opacity',.06)
    elif name=='c10s1':
        for j in range(14):move(1+j,2+j,115+j//2*23,143-j//2*15,'rotation',.63 if j%2 else -.63,'Leaflet')
    elif name=='c10s2':
        animate(2,3,221,153,'scaleY',[(0,.04),(98,1),(316,1),(360,.04)],'Root emerges')
        animate(3,8,211,152,'scaleY',[(0,.02),(105,.02),(245,1),(300,1),(358,.02),(360,.02)],'Shoot grows')
    elif name=='c10s3':
        for j in [6,9]:animate(j,j+1,0,70,'scaleY',[(0,1),(60,1),(65,.03),(70,1),(236,1),(241,.03),(246,1),(360,1)],'Blink')
    elif name=='c11s1':animate(2,5,210,94,'rotation',[(0,0),(360,6.283185)],'Rotor')
    elif name=='c11s2':
        for a,x,y in [(5,97,127),(8,318,132)]: move(a,a+3,x,y+72,'rotation',.11,'Tree in the breeze')
    elif name=='c11s3':move(4,6,0,0,'y',-17,'Inspect coal')
    elif name=='c12s1':
        for j in range(7):
            t=15+j*32
            animate(j+33,j+34,0,0,'opacity',[(0,.24),(t,.24),(t+23,1),(308,1),(360,.24)],'Trace the pattern')
    elif name=='c12s2':move(32,38,0,0,'x',22,'Moon crossing the sky')
    elif name=='c12s3':move(32,len(shapes),210,121,'rotation',.36,'Galaxy')
    assert tracks,name
    return L(*shapes),''.join(tracks)

exec(Path('scripts/science-sets.py').read_text())
plates=[]
for index,(name,bg,parts) in enumerate(loader()):
    base=(index+len(moods))*100
    plates.append(name)
    graphic,tracks=motion(name,parts)
    under,air=setting(name,bg)
    boards.append(board(name,L(under,graphic),tracks+air,420,240))
assert len(set(plates))==36
