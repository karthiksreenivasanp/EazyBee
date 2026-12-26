"""Workshops are separate six-second demonstrations, one per material."""
trials=['nail','wood','rubber','clip','sand','sugar','salt','chalk','tea','stones','iron','pebbles','setup4','setup6','setup9']
def bench(id):
    bg,air=setting('c6s1','DAF2FF')
    tracks=[air]
    parts=[bg]
    def key(n,prop,p):tracks.append(keys(n,prop,p))
    def add(n,x,y,label,*art):parts.append(group(n,x,y,label,*art))
    def smallStone(x,y):
        return L(P([(x-13,y+6),(x-8,y-8),(x+5,y-11),(x+13,y-3),(x+13,y+6)],'4A5075',0,4),
                 line(x-6,y-6,x+3,y-8,'878DB6',3))
    def sandbed():
        return L(O(210,194,278,34,'FFA437'),*[O(210+math.sqrt(i)*13*math.cos(i*2.4),189+math.sqrt(i)*1.6*math.sin(i*2.4),10,7,['F3A53C','E68A3D','FFDB77'][i%3]) for i in range(103)])
    if id.startswith('setup'):
        parts.extend([O(211,203,278,26,'A8D5EC'),B(212,197,312,13,6,'EFAE63')])
        if id=='setup4':
            parts.extend([B(176,166,76,12,5,'536481',.42),B(136,151,11,39,5,'536481',.42),
              P([(225,158),(277,158),(277,177),(213,177),(213,165),(262,165)],'58748D',6,8)])
            add(5,210,91,'Magnet',magnet(0,0),B(-40,13,4,18,2,white),B(-25,13,4,18,2,white),line(-40,5,-25,21,white,4),P([(40,5),(26,5),(26,12),(40,12),(40,21),(26,21)],white,4,2))
        elif id=='setup6':
            parts.extend([B(204,114,133,156,22,'7DAAD2'),B(204,112,123,146,19,white),B(204,134,110,93,14,blue),O(204,90,110,13,sky),B(205,40,147,14,7,white),B(165,132,9,72,4,'B1ECFF'),*[B(246,110+i*21,15,4,2,white) for i in range(3)]])
            add(5,286,70,'Spoon',B(41,-16,109,13,6,'405B77',-.42),O(0,0,65,27,'6286AB',-.39),O(-4,-3,47,14,'A8CADF',-.39))
        else:
            parts.extend([B(211,135,105,105,20,'81BADB'),B(210,135,95,95,16,white),B(210,148,81,54,10,'B1E2F5')])
            add(5,210,63,'Filter',P([(-113,-17),(113,-17),(12,49),(12,68),(-12,68),(-12,49)],'6686AF',0,6),P([(-92,-12),(92,-12),(0,49)],white),*[O(-55+22*i,3,22,11,dark,.5*i) for i in range(6)])
        key(5,'rotation',[(0,-.09),(72,.09),(188,-.05),(256,.15),(360,-.09)])
        for j in range(4):
            add(j+8,[91,307,119,329][j],[70,134,107,63][j],'Glint',star(0,0,26 if j%2 else 18,'FFB126' if j%2 else white))
            key(j+8,'opacity',[(0,.22),(39+j*27,1),(123+j*25,.11),(274+j*13,1),(360,.22)])
    elif id in ['sand','sugar','salt','chalk']:
        chalk=id=='chalk'
        soluble=id in ['sugar','salt']
        x=210
        parts+= [O(x,214,221,22,'8AC2DC'),B(x,125,181,184,22,'86BDDD'),
            B(x,123,170,176,19,'F8FFFF'),B(x,145,157,124,15,'229ADE'),
            B(x,138,157,115,15,'37B5EE'),O(x,85,156,18,'83DBFF')]
        if chalk:
            add(65,x,145,'Cloudiness',B(0,0,155,119,12,'97D6EC'))
            key(65,'opacity',[(0,0),(49,0),(106,.89),(170,.8),(287,.24),(335,.08),(360,0)])
        for j in range(5):
            parts.append(B(269,100+20*j,19 if j%2==0 else 10,3,2,'CBEDFF'))
        # Tilt the measuring spoon. Grains start in the bowl, spread and then fade or settle.
        add(5,212,32,'Pour',B(78,-9,138,12,6,'536790',-.13),O(0,0,76,29,'687E9D'),O(-5,-4,64,17,'BBD5EC'))
        key(5,'rotation',[(0,0),(18,.08),(56,-.5),(109,-.38),(150,0),(360,0)])
        key(5,'x',[(0,212),(87,212),(156,497),(319,497),(360,212)])
        col={'sand':'B85A1F','sugar':'FFECA6','salt':'FFFFFF','chalk':'F3FEFF'}[id]
        for i in range(28):
            n=10+i
            x=210+int(20*math.sin(i*40))
            y=26-i%4*3
            dt=26+i%9*4
            target=152+(i*17)%118
            end=201-i%3*(3 if chalk else 6)
            r=5 if chalk else 8
            add(n,x,y,'Grain',B(0,0,r,r,2,col,i*.62))
            key(n,'x',[(0,x),(dt,x),(dt+44,207+18*math.sin(i)),(dt+71,210+48*math.cos(i)),(dt+112,210-51*math.sin(i)),(dt+169,target),(331,target),(360,x)])
            key(n,'y',[(0,y),(dt,y),(dt+40,90+i%5*3),(dt+80,167-i%7*9),
                       (dt+119,106+i%5*16),(dt+(247 if chalk else 168),end if not soluble else 131),(335,end),(360,y)])
            key(n,'opacity',[(0,1),(dt+93,1),(dt+141,0),(346,0),(360,1)] if soluble else [(0,1),(315,1),(340,0),(347,0),(360,1)])
        for i in range(6):
            n=50+i
            add(n,156+i*20,189,'Water current',O(0,0,8,8,'96E6FF',stroke=2))
            key(n,'y',[(0,187),(46+i*5,178),(115+i*7,92),(150+i*8,186),(242+i*6,90),(360,187)])
            key(n,'opacity',[(0,0),(44,.2),(74,1),(111+i*7,0),(155+i*8,0),(215,1),(242+i*6,0),(360,0)])
        parts+= [B(145,144,9,94,4,'A4EAFF'),B(146,87,9,10,4,white),B(x,40,200,12,6,white),B(x,50,180,4,2,'97D3EF')]
    elif id in ['iron','nail','clip','wood','rubber']:
        yes=id in ['iron','nail','clip']
        parts+=[B(210,203,361,17,8,'C97C4E'),B(210,197,364,13,6,'FFBC72')]
        if id=='iron':parts.append(sandbed())
        add(5,210,46,'Magnet',magnet(0,0),B(-40,13,4,18,2,white),B(-25,13,4,18,2,white),
           line(-40,5,-25,21,white,4),P([(40,5),(26,5),(26,12),(40,12),(40,21),(26,21)],white,4,2))
        key(5,'y',[(0,46),(77,95),(126,95),(198,45),(305,45),(360,46)])
        if id=='iron':
            for j in range(9):
                add(10+j,153+14*j,0,'Iron filing',B(0,0,8,22,3,'465274',.3*math.sin(j)))
                key(10+j,'y',[(0,184),(60+j*4,184),(83+j*4,143),(126,143),(198,94),(301,94),(349,184),(360,184)])
        else:
            art={'wood':L(B(0,0,133,31,9,'B5612F'),B(0,-5,133,26,9,'E09547'),line(-47,-5,9,-5,'C87739',4),O(44,-6,17,11,'B96435')),
            'nail':L(B(0,0,104,14,4,'556A86'),B(-53,0,13,42,4,'435074'),P([(46,-7),(66,0),(46,7)],'556A86'),B(0,-4,97,4,2,'97B8C6')),
            'rubber':L(B(0,0,97,43,10,'DC4564'),B(0,-6,97,38,10,'FF7896'),B(0,-5,42,40,3,'FFF5D4'),B(-8,-6,5,33,2,'FFD170')),
            'clip':L(P([(-37,-18),(47,-18),(47,20),(-49,20),(-49,-6),(31,-6),(31,7),(-33,7)],'546A90',8,10))}[id]
            add(10,210,170,'Test object',art)
            if yes:key(10,'y',[(0,170),(81,170),(100,145),(126,145),(198,95),(295,95),(344,170),(360,170)])
        for j in [-1,1]:
            add(21+j,210+95*j,151,'Observe',star(0,0,25,honey) if yes else line(0,0,26*j,0,orange,6))
            key(21+j,'opacity',[(0,0),(92,0),(106,1),(134,0),(360,0)])
    elif id=='tea':
        parts.extend([B(210,178,118,77,15,'86B3CE'),B(210,177,109,69,11,white)])
        add(5,210,205,'Collected tea',B(0,-26,99,52,9,'D4722F'),B(-37,-28,7,27,4,'FFA25C'))
        key(5,'scaleY',[(0,.05),(60,.1),(260,1),(315,1),(360,.05)])
        parts.extend([P([(90,29),(330,29),(224,110),(224,138),(196,138),(196,110)],'759AC3',0,5),P([(104,33),(316,33),(210,108)],white)])
        add(6,210,98,'Tea draining',P([(-83,-55),(83,-55),(0,0)],'E69947'))
        key(6,'scaleX',[(0,1),(241,.1),(311,.1),(360,1)])
        key(6,'scaleY',[(0,1),(241,.1),(311,.1),(360,1)])
        for j in range(8):
            add(10+j,146+18*j,49,'Caught leaf',O(0,0,23,10,'286F4F',.57*j))
            key(10+j,'y',[(0,49),(210,89-abs(3.5-j)*10),(315,89-abs(3.5-j)*10),(360,49)])
        for j in range(6):
            t=23+37*j
            add(20+j,210,120,'Drip',O(0,0,11,15,'D4722F'))
            key(20+j,'y',[(0,122),(t,122),(t+31,196-j*8),(360,194)])
            key(20+j,'opacity',[(0,0),(t,0),(t+7,1),(t+30,1),(t+33,0),(360,0)])
    elif id=='stones':
        parts.extend([O(210,144,341,123,'EB8C36'),O(210,137,340,115,'FFC252'),
            *[O(210+math.sqrt(j)*12*math.cos(j*2.4),135+math.sqrt(j)*4*math.sin(j*2.4),24,11,'FFF8DD',.41*j) for j in range(147)]])
        for i in range(2):
            t=23+i*109;x=150+118*i;y=148-i*30
            add(5+i,x,y,'Stone',smallStone(0,0))
            key(5+i,'y',[(0,y),(t+29,y),(t+96,37),(321,37),(360,y)])
            add(10+i,x,y,'Pinch',B(0,-73,65,90,27,'D57D51'),B(0,-83,75,39,9,'6974D1'),
                B(-19,-28,19,62,9,'F4A56A',-.12),B(20,-28,20,66,10,'F4A56A',.14))
            key(10+i,'y',[(0,-22),(t,-22),(t+29,y),(t+96,37),(320,37),(360,-22)])
            key(10+i,'scaleX',[(0,1.55),(t+19,1.5),(t+29,1),(321,1),(360,1.55)])
    else:
        parts.append(B(210,210,308,14,7,'CE7B3C'))
        add(5,210,66,'Sieve',P([(-156,-29),(-133,26),(133,26),(156,-29)],'52708A',12,9),
          *[B(x,22,9,15,4,'DFF6FF') for x in range(-125,130,15)],*[smallStone(-103+i*29,11) for i in range(8)])
        key(5,'x',[(t,210+(17 if t%30 else -17) if 15<=t<240 else 210) for t in range(0,361,15)])
        for i in range(50):
            t=17+i*4
            add(i+10,97+(i*17)%232,60,'Sand grain',O(0,0,9,9,'DC8E2D' if i%2 else 'FFA83B'))
            key(i+10,'y',[(0,49+i%3*8),(t,49+i%3*8),(t+53,200-i%4*6),(318,200-i%4*6),(360,49+i%3*8)])
            key(i+10,'opacity',[(0,1),(318,1),(334,0),(351,0),(360,1)])
    return board(id,L(*parts),''.join(tracks),420,240)
experiments=[]
for trial in trials:
    base=13000+len(experiments)*100
    experiments.append(bench(trial))
