"""The hilltop science club. Drawn in the shared flat art coordinate system."""
base=18000
def panorama():
    a=[];tracks=[]
    def move(i,x0,y0,name,parts,**motion):
        a.append(group(i,x0,y0,name,*parts))
        for prop,values in motion.items():tracks.append(keys(i,prop,values))
    sky='74DFFF'
    a.extend([B(420,208,844,422,0,sky),O(444,300,1750,454,'97EBFF'),O(419,378,1530,480,'C6F5FD')])
    for size,col in [(150,'FFF8C3'),(124,'FFDA60')]:a.append(O(159,108,size,size,col))
    for i,(x,y,s) in enumerate([(72,156,1.3),(308,91,.7),(446,158,1.25),(756,92,1.17),(800,187,1.6)]):
        move(i+1,x,y,'Cumulus',[B(0,0,158*s,24*s,12*s,white),O(-38*s,-8*s,50*s,49*s,white),
          O(-7*s,-15*s,68*s,67*s,white),O(33*s,-7*s,43*s,39*s,white),B(64*s,27*s,63*s,9*s,5*s,white)],
          x=[(0,x),(180,x+22+i*3),(360,x)])
    for x,y,r in [(75,182,188),(239,215,130),(475,184,170),(850,163,205)]:
        a.extend([P([(x-r,327),(x,y-34),(x+r,327)],'65CEC9',0,34),
          P([(x-r,327),(x,y-22),(x-r*.23,327)],'9DE7D6',0,16)])
    a.extend([O(576,399,1153,379,'2FB4A1'),O(782,359,623,211,'75D874'),O(186,375,685,277,'69D479')])
    def turbine(i,x,y,s):
        a.extend([P([(x-9*s,314),(x-3*s,y),(x+3*s,y),(x+9*s,314)],white),O(x,314,58*s,8,'299984')])
        blades=[]
        for n in range(3):
            t=n*2*math.pi/3
            blades.append(P([(s*(u*math.cos(t)-v*math.sin(t)),s*(v*math.cos(t)+u*math.sin(t))) for u,v in [(-4,0),(-11,-35),(-1,-87),(5,-21),(2,0)]],white,0,3))
        move(i,x,y,'Wind rotor',blades+[O(0,0,23*s,23*s,'31A1AF'),O(0,0,13*s,13*s,'FFE75E')],rotation=[(0,0),(360,math.pi*2)])
    turbine(10,358,211,.66);turbine(11,765,196,.94)
    def tree(x,y,s):
        a.extend([B(x,y-26*s,14*s,64*s,6*s,'975D41'),B(x,y-s*84,66*s,127*s,s*33,'119882'),
            B(x-s*7,y-s*98,s*49,s*94,s*24,'2BC985'),O(x-s*15,y-s*115,9*s,22*s,'84E67A',.26)])
    for x,y,s in [(42,332,.98),(86,320,.65),(415,321,.53),(695,318,.62),(818,342,.77)]:tree(x,y,s)
    # Stepped observatory, curved enamel dome and elevation bearing.
    a.extend([O(412,436,1228,291,'9BE458'),O(172,418,594,220,'C1ED60'),O(579,314,278,32,'64C452'),
      B(569,252,198,118,13,'E97E42'),B(561,250,181,111,8,'FFCE54'),B(556,248,149,106,9,'FFE689'),
      B(569,222,210,22,11,'FFA338'),O(569,199,192,177,'0A7193'),O(558,195,164,171,'129BBD'),
      O(545,188,108,156,'38C9CB'),B(562,218,199,37,0,'FFCB50'),
      B(564,207,229,20,10,'235279'),B(564,199,230,17,8,white),B(563,196,208,7,3,'C7ECFC'),
      O(531,143,25,10,'A1FBF5',-.65),O(514,160,9,9,'A1FBF5')])
    scope=[B(43,0,110,28,7,'1D5572'),B(82,0,109,40,10,'FF744B'),B(83,-9,89,8,3,'FFA767'),
           B(133,0,23,56,8,'1A4263'),B(143,0,9,37,4,'81FCF8'),B(45,0,11,44,5,white),O(0,0,54,54,'1A5870'),O(0,0,37,37,'FFCD41'),O(-4,-5,11,11,white)]
    move(13,577,163,'Telescope',scope,rotation=[(0,-.51),(74,-.51),(154,-.88),(240,-.88),(316,-.51),(360,-.51)])
    for x in [507,625]:
        a.extend([B(x,260,38,51,17,white),B(x,260,27,39,13,'217D9B'),B(x-4,254,8,19,4,'7AE9EE',.28),B(x,283,51,8,4,'F28939')])
    a.extend([B(566,274,60,81,27,white),B(566,280,48,79,24,'224D73'),O(580,280,7,7,honey),
      B(566,307,83,11,5,'DC8551'),B(566,315,96,10,5,'FFF3B5'),star(566,227,27,'F56847',5),
      P([(531,318),(610,318),(482,355),(335,384),(471,420),(175,420),(266,365),(406,345)],'FFE495',0,9)])
    for i in range(30):
        x=(i*137)%849;y=325+i*23%78
        if abs(x-(590-(y-315)*4))<110:continue
        a.append(O(x,y,8+i%4*4,5,'73CD46',-.1))
    for i,x in enumerate([0,143,702,828]):
        a.append(O(x,452,299,182 if i!=1 else 111,'21AC72'))
        for d in [-1,1]:
            a.extend([O(x+d*33,385,45,106,'119675',d*.9),O(x+d*18,372,35,79,'46CF77',d*.48)])
    for j,(x,y,c) in enumerate([(63,355,white),(123,390,'FF8355'),(742,368,white),(790,385,'FF8355')]):
        petals=[O(math.sin(t)*14,-47+math.cos(t)*14,21,23,c) for t in [i*math.pi/3 for i in range(6)]]
        move(15+j,x,y+47,'Daisy',[B(0,-22,7,44,3,'188560'),*petals,O(0,-47,22,22,'FFBC22')],rotation=[(k*60,(-1)**(j+k)*.17) for k in range(7)])
    return board('Valley',L(*a),''.join(tracks),840,416)
valley=panorama()
