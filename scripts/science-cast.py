"""Sunlight club. Flat cut-paper shapes, big eye masks and distinct silhouettes."""
pupils=['Pip','Zuri','Rafi','Noor','Kavi','Tara']
faculty=['','Flora','Orbit','Mira','Jay']
# Skin, shade, hair, reflected light, jacket, piping, accent
palette=[
 ('BD704A','A6573C','443361','694D8C','FF784E','E55236','FFCF33'),
 ('905138','783D32','272953','48477A','19CEAC','009F90','FFD138'),
 ('E29965','BF6646','332B57','625290','458AF4','2662BE','FFCF30'),
 ('FFBD83','F78E63','582544','753854','FC607D','C83464','FFD138'),
 ('B26942','93482F','292955','534380','FFB315','D97821','E9FFFF'),
 ('E99766','CC6749','322552','574988','995CEF','6A41B8','FFD541'),
 ('D17B4A','B15938','40315F','645386','FFAF1D','EC791A','0AB293'),
 ('975738','7C392B','332451','614478','35CD90','0F9A75','FFDE56'),
 ('F39E64','DA744F','512B66','81509E','6960DC','4235A0','FFCB31'),
 ('BB6644','9C4437','2E2B56','4F488A','E6F8FF','9DDADA','05B697'),
 ('965139','78362A','432240','733554','278DDE','2150AF','FFD336')]
def portrait(who,pose):
    j=(pupils+faculty).index(who)
    skin,shade,hair,gloss,coat,trim,accent=palette[j]
    adult=j>=6
    light='FFFFFF';ink='292441'
    cheers=pose in ('Cheer','Win');talk=pose=='Explain';listen=pose=='Focus';think=pose=='Think'
    def oval(x,y,a,b,c,r=0,t=0):return O(x,y,a,b,c,r)
    def box(x,y,a,b,n,c,r=0,t=0):return B(x,y,a,b,n,c,r)
    def poly(p,c,r=5,t=0):return P(p,c,0,r)
    def stroke(p,c=ink,t=4):return P(p,c,t,5)
    def both(f):return L(f(-1),f(1))
    track=[]
    def k(i,prop,pts):track.append(keys(i,prop,pts))
    # Oversize sneakers and sleeves read even at toolbar size.
    def boot(d):
        return group(40+d,d*24,44,'Step',B(0,15,32,58,14,'343564',-.08*d),
          B(3*d,40,31,20,6,white),B(7*d,51,50,27,13,trim),B(8*d,60,52,10,5,accent),
          B(3*d,45,17,6,3,light))
    pack=B(-40,-1,59,95,26,trim,-.16) if not adult else ''
    jacket=L(B(0,4,108,120,43,coat),B(0,49,106,25,12,trim),B(0,18,7,65,3,trim),
      B(27,18,32,34,9,accent),star(27,17,25,white,5),B(-29,23,31,11,5,trim))
    scarf=L(B(0,-31,95,29,14,accent),poly([(-18,-33),(-53,-26),(-68,14),(-34,8)],accent,8),
      B(-31,-26,32,31,12,accent))
    if j==9:scarf=L(B(0,-24,55,43,15,accent),both(lambda d:poly([(d*40,-37),(d*8,15),(d*6,-33)],white)))
    def arm(d):
        reach=cheers or (d==1 and not listen and not think)
        angles=[-.9,.77,1.01,.6,1.02,.8,.94,.3,-.92,-.6,-1,-.9] if reach else [-1,-1.1,-.73,-.81,-1,-.77,-.88,-1,-.95,-.82,-.95,-1]
        if talk and d==-1:angles=[-1,-.63,.06,-.16,-.53,-.6,.24,.1,-.39,-.5,.5,-1]
        if think and d==1:angles=[-1,.55,1.42,1.46,1.38,1.46,1.36,1.45,1.35,1.47,1.42,-1]
        k(30+d,'rotation',[(t,round(-d*a,3)) for t,a in zip([0,20,36,54,72,94,116,157,194,245,302,360],angles)])
        return group(30+d,43*d,-9,'Wave',B(20*d,0,72,39,19,coat),
           B(42*d,0,20,40,10,trim),O(65*d,0,40,36,skin),O(60*d,-14,17,24,skin,d*.48))
    # Each pupil and its white eye mask blink together.
    def eye(d):
        close=cheers or (pose=='Wink' and d==1)
        glasses=j in (0,6,9)
        lens=B(0,0,61,66,28,'33285B' if j!=0 else trim) if glasses else ''
        iris=L(B(0,0,43,53,22,white),B(2,2,22,32,11,ink),O(-2,-5,9,9,white))
        pupil=stroke([(-13,6),(-8,-2),(0,-5),(8,-2),(13,6)],white if glasses else ink,8) if close else iris
        k(15+d,'x',[(0,1),(22,5),(71,3),(143,-4),(196,-4),(215,4),(301,5),(330,1),(360,1)])
        if not close:k(15+d,'scaleY',[(0,1),(68,1),(73,.07),(78,1),(196,1),(201,.08),(207,1),(336,1),(340,.05),(345,1),(360,1)])
        k(21+d,'y',[(0,-31),(21,-37 if d==1 or think else -30),(88,-31),(126,-30),(201,-36),(260,-31),(315,-33),(360,-31)])
        return group(12+d,6+d*(31 if glasses else 24),3,'Expression',lens,
          group(15+d,1,0,'Look',pupil),
          group(21+d,0,-31,'Brow',B(0,0,26,9 if j!=10 else 14,5,hair,d*(-.31 if think else .12))))
    behind=oval(-5,-8,162,149,hair)
    bangs=L(O(-31,-46,100,49,hair,-.43),O(32,-49,85,47,hair,.35),O(-45,-49,44,9,gloss,-.45))
    if j==7:
        behind=L(behind,both(lambda d:L(oval(-6+d*58,-36,70,77,hair),oval(-2+d*75,-58,54,56,hair),
           O(-6+d*79,-64,26,12,gloss,-.31*d),B(-4+d*59,-48,15,48,6,accent,-.32*d))))
        bangs=L(*[O(-60+i*26,-47-9*math.sin(i*.59),44,45,hair) for i in range(6)],O(-36,-62,31,9,gloss,-.33),
            B(54,-38,8,29,4,accent,.56),B(62,-34,5,20,2,accent,.56))
    if j==9:
        behind=L(behind,oval(-35,-72,73,53,hair,-.2),B(-61,-60,93,10,4,accent,.54),
            B(-92,-79,10,12,4,'FD8660',.54),O(-36,-82,41,11,gloss,-.22))
        bangs=L(bangs,O(10,-28,7,7,'B91F45'),both(lambda d:oval(-4+d*72,34,13,19,accent,0,2)))
    if j==0:
        behind=L(behind,O(-67,-50,81,80,hair),O(64,-55,74,70,hair))
        bangs=L(B(0,-52,145,54,24,hair,-.05),B(-45,-43,13,35,6,accent,.44),B(-27,-45,9,26,4,white,.44))
    if j==1:
        behind=L(behind,O(-48,-48,81,88,hair),O(3,-65,90,80,hair),O(55,-52,78,81,hair))
        bangs=L(B(0,-54,149,33,14,accent),O(53,-55,39,40,coat),star(53,-55,30,white,5))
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
    face=L(both(lambda d:O(-2+70*d,13,35,36,skin)),
      B(0,2,147,147,62,shade),B(0,3,146,130,57,skin),
      both(lambda d:O(5+d*52,32,21,12,shade)),
      B(6,0,20,9,4,trim if j==0 else '33285B') if j in (0,6,9) else '',
      O(7,24,16,10,shade))
    if j==10:face=L(face,B(2,47,137,72,33,hair),both(lambda d:O(10+d*15,35,41,21,hair,d*.15)))
    mouth=L(oval(0,0,22,20,ink),O(0,6,13,7,'FE6B86')) if think or listen else L(
        P([(-24,-9),(24,-9),(20,6),(12,13),(0,16),(-12,13),(-20,6)],ink,0,7),
        B(0,-5,33,9,4,white),O(0,9,21,10,'FF6A84'))
    lips=group(25,8,44 if j!=10 else 56,'Smile',mouth)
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
