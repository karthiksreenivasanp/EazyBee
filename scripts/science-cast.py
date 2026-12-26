"""The field club. Hand-drawn silhouettes in local coordinates, inking under each fill."""
pupils=['Pip','Zuri','Rafi','Noor','Kavi','Tara']
faculty=['','Flora','Orbit','Mira','Jay']
# Skin, shade, hair, reflected light, jacket, piping, accent
palette=[
 ('B86B42','8F462E','332236','644058','F2783F','A2442A','FFCE55'),
 ('81462F','602E28','291E28','553044','20AB96','127772','FFB337'),
 ('C87946','9C4B2D','281F2C','53374B','3C75D7','24428C','F1AC22'),
 ('F6AA70','DA7146','52233B','763D56','EC5965','AD344B','FFE281'),
 ('A35936','803921','302630','603D42','EDA72D','A75522','E9FFFF'),
 ('E59664','B75932','372234','654153','8156B1','473875','FFD541'),
 ('BC6942','98452F','342432','69404A','ED9941','AE5322','256878'),
 ('8D4D37','693029','281C26','473043','5EA469','326450','FFE285'),
 ('DC8551','B45635','463957','725D86','485794','292D63','FCB34A'),
 ('C67443','994B35','292239','553952','FFF5D8','9FCFCB','178570'),
 ('9D5534','713025','45262B','754044','347F98','20516A','FFE77C')]
def portrait(who,pose):
    j=(pupils+faculty).index(who)
    skin,shade,hair,gloss,coat,trim,accent=palette[j]
    adult=j>=6
    light='FFF8E5';ink='2C1D26'
    cheers=pose in ('Cheer','Win');talk=pose=='Explain';listen=pose=='Focus';think=pose=='Think'
    w=4.4
    def oval(x,y,a,b,c,r=0,t=w):
        return L(O(x,y,a+t*2,b+t*2,ink,r),O(x,y,a,b,c,r))
    def box(x,y,a,b,n,c,r=0,t=w):
        return L(B(x,y,a+2*t,b+2*t,n+t,ink,r),B(x,y,a,b,n,c,r))
    def poly(p,c,r=5,t=w):return L(P(p,ink,t*2,r),P(p,c,0,r))
    def stroke(p,c=ink,t=4):return P(p,c,t,3)
    def both(f):return L(f(-1),f(1))
    track=[]
    def k(i,prop,pts):track.append(keys(i,prop,pts))
    # Boots and cuffs, satchel, bent sleeves and neckerchief.
    def boot(d):
        return group(40+d,d*23,48,'Step',box(0,17,29,47,11,'343654',-.13*d),
          box(3*d,33,28,20,5,'FFF4D6'),B(3*d,33,28,5,1,accent),
          box(7*d,48,45,23,10,trim),B(6*d,56,44,7,4,ink),B(3*d,42,19,4,2,light))
    pack=L(box(-40,-1,43,94,15,'995133',-.21),B(-54,2,12,44,5,'DF8F4D',-.21),box(-51,-29,23,43,10,'60C8CA',-.25),box(-56,-52,18,9,3,light,-.25,3))
    coatbase=box(0,1,93,109,30,coat)
    jacket=L(coatbase,B(1,47,92,16,7,trim),stroke([(1,-24),(1,49)],trim,4),
        both(lambda d:L(B(d*29,22,22,24,6,trim),B(d*29,13,26,6,3,light),O(d*29,23,4,4,light))),
        B(-33,-9,15,77,6,'713A2C',-.23),box(-32,-5,19,14,4,'FFBD3F',-.23,2),B(-32,-5,9,4,2,'713A2C',-.23),
        both(lambda d:poly([(0,-24),(d*39,-44),(d*26,-3),(0,-19)],light,3,2.4)),
        box(20,-11,21,21,10,accent,0,2),star(20,-11,17,'FFFFFF',5))
    scarf=L(poly([(-21,-31),(-45,-22),(-75,-32),(-62,-44),(-88,-52),(-32,-56)],accent),
        box(0,-38,80,24,12,accent),B(-5,-32,50,6,3,'FFFFFF' if j==9 else trim),
        oval(-30,-29,19,19,accent,0,3))
    def arm(d):
        reach=cheers or (d==1 and not listen and not think)
        angles=[-.9,.77,1.01,.6,1.02,.8,.94,.3,-.92,-.6,-1,-.9] if reach else [-1,-1.1,-.73,-.81,-1,-.77,-.88,-1,-.95,-.82,-.95,-1]
        if talk and d==-1:angles=[-1,-.63,.06,-.16,-.53,-.6,.24,.1,-.39,-.5,.5,-1]
        if think and d==1:angles=[-1,.55,1.42,1.46,1.38,1.46,1.36,1.45,1.35,1.47,1.42,-1]
        k(30+d,'rotation',[(t,round(-d*a,3)) for t,a in zip([0,20,36,54,72,94,116,157,194,245,302,360],angles)])
        return group(30+d,48*d,-12,'Wave',box(21*d,0,59,30,14,coat),B(d*23,8,37,9,4,trim),
           oval(61*d,0,32,27,skin),oval(55*d,-10,13,19,skin,d*.48,3),O(58*d,-4,19,14,skin),
           box(42*d,0,15,35,6,light,0,3),stroke([(66*d,-4),(75*d,-3)],shade,2.3))
    # A turned face with a loose fringe. Every learner has their own silhouette.
    def eye(d):
        close=cheers or (pose=='Wink' and d==1)
        glasses=j in (0,4,6,9)
        lens=oval(0,0,52,50,'FFE1BB',0,4) if glasses else ''
        iris=L(O(0,0,21,30,ink),O(-3,-6,7,8,white),O(2,8,9,5,gloss))
        pupil=stroke([(-10,4),(0,-4),(10,4)],ink,6) if close else iris
        k(15+d,'x',[(0,1),(22,5),(71,3),(143,-4),(196,-4),(215,4),(301,5),(330,1),(360,1)])
        if not close:k(15+d,'scaleY',[(0,1),(68,1),(73,.07),(78,1),(196,1),(201,.08),(207,1),(336,1),(340,.05),(345,1),(360,1)])
        k(21+d,'y',[(0,-32),(21,-40 if d==1 or think else -33),(88,-34),(126,-32),(201,-39),(260,-33),(315,-36),(360,-32)])
        return group(12+d,8+d*29,4,'Expression',lens,
          group(15+d,1,0,'Look',pupil),B(-16,-14,5,13,2,white,.57) if glasses else '',
          group(21+d,0,-32,'Brow',B(0,0,24,7 if j!=10 else 11,4,hair,d*(-.31 if think else .12))))
    behind=oval(-5,-8,151,148,hair)
    bangs=L(O(-32,-43,93,39,hair,-.43),O(34,-50,79,34,hair,.35),O(-45,-49,44,9,gloss,-.45))
    if j in (0,7):
        behind=L(behind,both(lambda d:L(oval(-6+d*58,-36,70,77,hair),oval(-2+d*75,-58,54,56,hair),
           O(-6+d*79,-64,26,12,gloss,-.31*d),B(-4+d*59,-48,15,48,6,accent,-.32*d))))
        bangs=L(*[O(-60+i*26,-47-9*math.sin(i*.59),44,45,hair) for i in range(6)],O(-36,-62,31,9,gloss,-.33),
            B(54,-38,8,29,4,accent,.56),B(62,-34,5,20,2,accent,.56))
    if j in (1,9):
        behind=L(behind,oval(-35,-72,73,53,hair,-.2),B(-61,-60,93,10,4,accent,.54),
            B(-92,-79,10,12,4,'FD8660',.54),O(-36,-82,41,11,gloss,-.22))
        bangs=L(bangs,O(10,-28,7,7,'B91F45'),both(lambda d:oval(-4+d*72,34,13,19,accent,0,2)))
    if j==2:
        bangs=L(bangs,oval(-6,-62,146,74,coat),B(-5,-46,149,28,13,coat),
             box(30,-42,140,16,8,accent,.02),star(5,-69,34,light,5))
    if j==3:
        behind=L(B(0,0,179,198,80,ink),B(0,0,171,190,80,trim))
        bangs=L(O(-31,-50,113,47,coat,-.49),O(39,-50,91,39,coat,.53),
            poly([(-83,24),(-64,51),(65,90),(-25,102),(-85,75)],coat,9,3),
            poly([(77,25),(62,51),(-57,91),(15,101),(84,72)],'FB8985',10,3),star(56,77,20,light,5))
    if j==4:
        bangs=L(bangs,poly([(-55,-60),(-68,-89),(-21,-77),(6,-98),(15,-74),(64,-87),(49,-66),(2,-43)],hair),
         both(lambda d:L(box(-3+76*d,0,29,54,13,trim),B(-3+81*d,0,19,43,9,coat),B(-3+82*d,-3,7,22,3,light))))
    if j==5:
        behind=L(behind,both(lambda d:L(oval(d*63,36,41,91,hair,-.16*d),B(d*69,59,37,14,7,accent))))
        bangs=L(bangs,O(0,-49,81,45,hair),star(52,-43,37,accent,5))
    if j==6:
        # Field naturalist. Soft canvas hat, enamel leaf pin, round frames.
        behind=L(behind,oval(-50,15,93,88,hair),oval(42,18,76,79,hair))
        bangs=L(bangs,box(-6,-69,123,64,29,'F5BD62',-.07),B(-5,-57,126,19,6,trim,-.07),
           box(-4,-48,187,21,10,'FFE19C',-.07),B(-32,-50,78,5,2,light,-.07),
           oval(36,-66,23,20,accent,0,3),O(41,-69,7,15,'B4EDA7',.6),
           both(lambda d:oval(-4+d*71,32,13,15,accent,0,2)))
    if j==8:
        bangs=L(bangs,oval(-11,-66,142,69,coat),oval(42,-94,31,30,accent),
          box(-6,-49,154,28,13,trim),star(35,-48,27,accent,5),B(-27,-78,44,6,3,gloss,-.13))
    if j==10:
        bangs=L(bangs,oval(-5,-70,129,47,hair,-.24),O(-17,-78,63,9,gloss,-.24))
    face=L(both(lambda d:oval(-2+68*d,14,29,33,skin,0,3)),
      box(0,0,133,132,59,shade), B(3,-6,129,132,56,skin),
      both(lambda d:L(O(7+d*46,30,25,12,shade),O(9+d*47,29,5,4,'FFA985'))),
      B(8,0,16,6,3,ink) if j in (0,4,6,9) else '',
      O(8,24,14,9,shade),stroke([(6,17),(12,22),(9,23)],ink,2.5))
    if j==10:face=L(face,B(4,49,120,54,26,hair),both(lambda d:O(12+d*15,35,41,21,hair,d*.15)))
    mouth=L(oval(0,0,21,17,ink,0,1),O(0,4,12,6,coral)) if think or listen else L(
        P([(-19,-7),(18,-7),(14,7),(1,14),(-13,8)],ink,0,6),B(0,-4,26,4,2,light),O(0,6,18,7,'FA7373'))
    lips=group(25,10,40 if j!=10 else 51,'Smile',mouth)
    if not talk:k(25,'scaleY',[(0,.8),(28,1),(78,.78),(108,.32),(165,.9),(216,.68),(278,1),(360,.8)])
    head=group(9,0,-95,'Head',behind,face,bangs,eye(-1),eye(1),lips)
    k(9,'rotation',[(0,-.04),(27,-.2 if think else .088),(78,.02),(123,-.07),(191,-.03),(220,-.1),(280,0),(317,.04),(360,-.04)])
    for d in [-1,1]:
        k(40+d,'rotation',[(0,-.04*d),(41,(-.4 if cheers else -.11)*d),(110,-.04*d),(291,-.05*d),(360,-.04*d)])
    fig=group(5,180,202,'Field club',boot(-1),boot(1),pack,jacket,scarf,head,arm(-1),arm(1))
    k(5,'y',[(0,202),(13,206),(32,185 if cheers else 197),(54,204),(99,199),(147,204),(218,199),(315,204),(360,202)])
    if cheers or pose=='Wink':
        for i in range(10):
            x=180+(1 if i%2 else -1)*(109+(i*13)%45)
            t=4+(i%5)*9
            fig=group(50+i,x,52+(i*39)%128,'Stars',star(0,0,29,[honey,'16AD9B','FA7853'][i%3],5))+'\n'+fig
            k(50+i,'y',[(0,221),(t,207),(t+27,40+i*12),(t+113,321),(360,321)])
            k(50+i,'rotation',[(0,0),(t+113,6.28),(360,6.28)])
            k(50+i,'opacity',[(0,0),(t,0),(t+11,1),(t+72,1),(t+101,0),(360,0)])
    fig='<Node name="Frame" x="18" y="30" scaleX=".9" scaleY=".9">'+fig+'</Node>'
    return board(who+pose,fig,''.join(track))
