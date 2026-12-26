"""Flat colour scenic layers shared by the 36 lessons and practical work."""
def mix(a,b,t):
    return ''.join(f'{round(int(a[i:i+2],16)*(1-t)+int(b[i:i+2],16)*t):02X}' for i in (0,2,4))
def setting(name,bg):
    ch=int(name[1:].split('s')[0])
    tracks=''
    darken=mix(bg,'4487A5',.16)
    light=mix(bg,white,.52)
    c=lambda factor:mix(bg,'176786',factor)
    under=[B(210,120,442,252,0,bg)]
    if ch==12:
        # Dust ribbons and a distant ridge, with the stars on the foreground layer.
        under.extend([O(307,-4,670,108,'373471',-.43),O(349,40,556,20,'423576',-.43),
          P([(-4,244),(0,212),(46,191),(72,204),(119,194),(202,229),(301,204),(378,193),(421,209),(424,244)],'1C2351',0,8)])
    elif (ch in [1,2,10,11] or name in ['c5s3','c8s3','c9s3']) and name!='c11s3':
        # Haze, hills, leaf silhouettes and two moving wisps
        desert=name=='c2s3'
        far='FFDB8A' if desert else mix(bg,'63C3B3',.35)
        near='F7C373' if desert else mix(bg,'2CA884',.43)
        under.extend([O(225,-23,624,353,light),O(188,-13,489,288,mix(light,bg,.54)),
                      O(-65,221,696,175,far,-.18),O(446,239,540,181,near,.19)])
        for j,(x,y) in enumerate([(28,65),(384,87)]):
            under.append(group(70+j,x,y,'Passing cloud',B(0,0,97,17,9,white),O(9,-9,40,33,white),O(-15,-6,27,24,white)))
            tracks+=keys(70+j,'x',[(0,x),(171,x+(-22 if j else 28)),(360,x)])
        if not desert and name not in ['c8s3','c9s3']:
            for d in [-1,1]:
                x=210+d*208
                under.extend([O(x,222,81,105,near,.22),O(x-d*25,218,35,92,mix(near,'278B76',.29),d*.68),
                    O(x-d*48,232,27,72,near,d*1.02),
                    *[O(x-d*(5+i*8),177+i*14,5+i,6+i,light) for i in range(3)]])
    else:
        # Table with front lip, backlit window, slim wall shelf and sample bottles.
        under+=[B(210,86,336,202,28,light),B(210,84,320,192,24,mix(bg,white,.18)),
           B(125,74,19,232,9,light,.55),B(154,70,6,238,3,light,.55),
           B(395,120,97,9,4,darken),B(26,120,99,9,4,darken)]
        for i,x in enumerate([13,46,378,406]):
            y=116
            h=[29,41,30,53][i]
            under.extend([B(x,y-h/2,19,h,6,light),B(x,y-h,12,11,2,c(.24)),
                   B(x,y-h*.28-2,15,h*.5,4,mix(bg,['24C794','678CEE','EA9363','B06ADD'][i],.36))])
        under.extend([B(210,213,450,76,3,darken),B(210,185,444,16,2,c(.11)),B(210,173,447,7,3,white),
                    O(210,207,270 if name!='c4s3' else 340,22,c(.26)),B(39,215,52,5,3,light),B(383,198,46,5,3,light)])
    return L(*under),tracks
