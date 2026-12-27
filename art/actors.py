"""Draw the expedition sprite cells at their native pixel resolution.

Coordinates are in pixels relative to the actor's ground pin. All gait contacts
are keyed, not derived by rotating or scaling an idle sprite.
"""
from PIL import Image, ImageDraw
from pathlib import Path
import json

SIZE = 56
PIN = (28, 54)
INK, SHADE, BLUE, SKY = '#18162c', '#252647', '#344466', '#526184'
GOLD, LIGHT = '#ffad32', '#fff297'
RUST, LEATHER, TAN, OCHRE = '#552534', '#903f24', '#c3652b', '#e99348'
WHITE, CREAM = '#fffbdf', '#ffd694'
faces = [
    ('#ac5034','#e5824c','#ffba77','#ffda99','#3e1927','#743225','#ac5022','#ed8330'),
    ('#53212e','#853629','#b25c3a','#df8752','#131129','#211934','#39305a','#604062'),
    ('#864033','#bb5b37','#ec9157','#ffc983','#24122a','#472138','#733531','#a05735'),
    ('#a33b1d','#d6671e','#f98d2a','#ffbd4a','#a33b1d','#d6671e','#f98d2a','#ffbd4a')
]
# Dedicated palette slots for garment dyes and suit lights.
jacket = ['#102649','#134674','#137caa','#32c7d4']
scarf = ['#8f152d','#d82724','#f64e23','#ff9231']
lamp = '#6ffbf4'
boot = '#713532'


def poly(c, *ps):
    d.polygon([(x+28,y+54) for x,y in zip(ps[::2],ps[1::2])], fill=c)


def r(c,x,y,w=1,h=1):
    d.rectangle((28+x,54+y,27+x+w,53+y+h), fill=c)


def line(c,*ps,w=1):
    d.line([(x+28,y+54) for x,y in zip(ps[::2],ps[1::2])], fill=c,width=w,joint='curve')


def oval(c,x,y,w,h):
    d.ellipse((28+x,54+y,27+x+w,53+y+h),fill=c)


def outlined(shape, x, y, *args):
    """Single pixel ink contour around a complete keyed silhouette."""
    before = img.copy()
    shape(x,y,*args)
    alpha = img.getchannel('A')
    for dx,dy in [(0,-1),(0,1),(-1,0),(1,0)]:
        before.paste(INK,(dx,dy,SIZE+dx,SIZE+dy),alpha)
    before.paste(img,(0,0),alpha)
    img.paste(before)


def curls(x,y):
    for i,(a,b,s) in enumerate([(-5,-1,7),(-4,-4,6),(1,-4,6),(4,0,5),(0,1,7)]):
        oval(h0,x+a,y+b,s,s)
        oval(h1,x+a+1,y+b,s-2,s-2)
        r(h2,x+a+1,y+b,2)
        if i==2:r(h3,x+a+2,y+b,2)


def head(x,y,back,blink,lift):
    if who==1:curls(x-4,y-10)
    oval(h0,x-10,y-10,21,20)
    oval(h1,x-9,y-10,19,15)
    if not back:
        # Ear, brow, chin and a near-profile eye in three value groups.
        poly(s0,x-6,y-3,x+8,y-5,x+10,y-2,x+10,y+1,x+11,y+3,x+10,y+4,
            x+10,y+6,x+8,y+8,x-1,y+8,x-4,y+6,x-6,y+4)
        poly(s1,x-4,y-2,x+8,y-5,x+9,y+2,x+10,y+3,x+9,y+6,x+7,y+7,x,y+7,x-3,y+4)
        poly(s2,x-1,y+1,x+7,y-5,x+9,y+3,x+11,y+3,x+9,y+4,x+9,y+6,x+4,y+7,x,y+5)
        r(s3,x+3,y+2,2,2)
        r(s3,x+9,y+2,2,1)
        r(s0,x-7,y,5,5)
        r(s2,x-6,y,3,4)
        r(s1,x-6,y+1,2,2)
        line(h0,x+3,y-2,x+6,y-1,x+8,y-1,w=2)
        if not blink:
            r(WHITE,x+4,y,4,4)
            r(INK,x+6,y,3,4)
            r('#27ae71' if who==0 else '#b46631',x+6,y+3,2)
            r(WHITE,x+6,y)
        else: r(h0,x+4,y+2,5)
        line(h0,x+6,y+5,x+8,y+5,x+9,y+4)
        if who==0:
            for a,b in [(0,5),(1,6),(3,6),(4,7),(7,7),(8,6)]:r(s0,x+a,y+b)
        if who==1:r(GOLD,x-6,y+4,2,2)
    if who==0:
        poly(h0,x-11,y+3,x-9,y-2,x-12,y-3,x-8,y-7,x-10,y-9,x-5,y-9,
             x-2,y-13,x,y-11,x+5,y-13,x+5,y-10,x+10,y-12,x+10,y-9,x+12,y-10,
             x+11,y-6,x+8,y-3,x+9,y-1,x+6,y-3,x+1,y,x+2,y-3,x-3,y+2,x-5,y-1,x-7,y-1,x-8,y+4)
        poly(h1,x-10,y-4,x-6,y-6,x-8,y-8,x-3,y-8,x-2,y-11,x,y-9,x+4,y-12,x+4,y-9,
             x+9,y-11,x+8,y-8,x+11,y-9,x+8,y-5,x+5,y-5,x+3,y-3,x+4,y-6,x-3,y-1,x-3,y-4,x-8,y)
        poly(h2,x-8,y-4,x-3,y-8,x+2,y-9,x+4,y-11,x,y-6,x+6,y-9,x+9,y-10,
             x+5,y-6,x+10,y-8,x+7,y-5,x+6,y-6,x+2,y-6,x-2,y-3,x,y-6,x-5,y-4)
        line(h3,x-6,y-6,x-3,y-8,x,y-8)
        line(h3,x+2,y-7,x+5,y-9,x+8,y-10)
        line(h3,x+7,y-5,x+10,y-7)
        r(OCHRE,x+3,y-11,2)
        if back:
            poly(h1,x-8,y-2,x+9,y-2,x+8,y+3,x+5,y+1,x+6,y+5,x+3,y+3,x+1,y+6,x-1,y+4,x-6,y+6)
            line(h2,x-7,y,x-4,y+1,x-1,y)
            r(h2,x+3,y+1,2)
    else:
        if who==2:
            curls(x-6,y-6)
            curls(x+3,y-7)
            if back:curls(x-2,y)
            else:r(h1,x-4,y-6,8,4)
        band = [OCHRE,GOLD,LIGHT] if who==1 else [BLUE,jacket[2],jacket[3]]
        line(band[0],x-8,y+1,x-7,y-5,x-3,y-10,x+4,y-11,x+8,y-8,w=3)
        line(band[1],x-8,y,x-7,y-5,x-3,y-9,x+2,y-11,x+6,y-10,w=2)
        line(band[2],x-5,y-7,x-2,y-10,x+3,y-11)
        if who==1:
            line(h2,x-2,y-3,x+1,y-6,x+5,y-6)
            if not back:line(h0,x,y-6,x-3,y-2,x-2,y+1)
        else:
            for a in ([-10,8] if back else [-9]):
                oval(BLUE,x+a-1,y-3,9,9)
                oval(jacket[2],x+a-1,y-3,7,8)
                oval(jacket[1],x+a,y-2,5,6)
                r(GOLD,x+a+2,y,2,3)
                r(jacket[3],x+a,y-3,4)
    if lift:r(s3,x+10,y+6)


def pack(x,y,back):
    w=11 if back else 8
    r(INK,x-w//2-1,y-1,w+2,13)
    r(RUST,x-w//2,y,w,11)
    r(LEATHER,x-w//2,y,w-1,10)
    r(TAN,x-w//2,y,w-1,4)
    r(OCHRE,x-w//2+1,y,w-3,1)
    r(RUST,x-w//2,y+4,w)
    r(GOLD,x-1,y+3,3,3)
    r(RUST,x,y+4)
    r(INK,x-w//2+1,y+7,w-2,4)
    r(TAN,x-w//2+2,y+7,w-4,3)
    r(LEATHER,x-w//2+2,y+8,w-4,2)
    r(lamp,x-w//2-1,y+1,2,2)


def leg(hip,knee,foot,dark,back):
    a,b=hip
    x,y=foot
    px,py=knee
    col,lit=(SHADE,BLUE) if dark else (BLUE,SKY)
    line(INK,a,b,px,py,x,y,w=7)
    line(col,a,b,px,py,x,y,w=5)
    r(lit,px,py-1,3,2)
    r(INK,x-3,y-3,6,6)
    r(INK,x-3,y-1,7 if back else 9,4)
    r(RUST,x-2,y-2,5,4)
    r(boot,x-2,y-1,5 if back else 7,3)
    r(TAN if not dark else LEATHER,x-2,y-3,5,2)
    r(OCHRE if not dark else TAN,x+1,y,2 if back else 3)
    r(SHADE if dark else RUST,x-2,y+1,5 if back else 7)


def arm(shoulder,elbow,hand,dark=False):
    x,y=hand
    a,b=shoulder
    p,q=elbow
    line(INK,a,b,p,q,x,y,w=7)
    line(jacket[0],a,b,p,q,x,y,w=5)
    line(jacket[1 if dark else 2],a,b-1,p+1,q,x,y,w=3)
    r(jacket[2 if dark else 3],a-1,b-1,3,2)
    r(INK,x-3,y-2,7,5)
    r(INK,x-2,y-3,5,7)
    r(RUST,x-2,y-2,5,5)
    r(LEATHER,x-2,y-2,4,4)
    r(TAN,x-1,y-2,4,2)
    r(s2,x+2,y-1,2,2)
    if not dark:r(GOLD,x-2,y-2,2,1)


def cloth(x,y,n,back=False):
    if not back:
        t=[0,-1,-2,-2,-1,0,1,1][n%8] - (2 if 8<=n<=18 else 0)
        poly(INK,x-4,y-2,x-14,y+t-4,x-20,y+t-2,x-17,y+t,x-19,y+t+3,x-13,y+t+2,x-7,y+3)
        poly(scarf[1],x-5,y-1,x-14,y+t-3,x-18,y+t-2,x-15,y+t,x-17,y+t+2,x-12,y+t+1,x-6,y+2)
        line(scarf[3],x-17,y+t-2,x-14,y+t-3,x-9,y+t-2)
    poly(INK,x-8,y-2,x+7,y-2,x+8,y+2,x+3,y+6,x-6,y+3)
    poly(scarf[0],x-7,y-2,x+6,y-2,x+7,y+2,x+3,y+5,x-5,y+2)
    poly(scarf[1],x-7,y-1,x+6,y-2,x+7,y+1,x+3,y+4,x-5,y+1)
    line(scarf[2],x-7,y-2,x+1,y,x+6,y-1,w=2)
    line(scarf[3],x+1,y+1,x+6,y-1)


# Front foot, front knee, near fist, near elbow. The other limbs are four
# beats ahead. Foot at y=-3 is a planted boot; y=-11 is a tucked recovery.
stride=[
    ((9,-3),(7,-10),(-11,-18),(-8,-18)),
    ((5,-3),(6,-9),(-8,-14),(-8,-17)),
    ((0,-3),(3,-9),(-3,-13),(-6,-16)),
    ((-6,-4),(-1,-9),(4,-15),(-2,-16)),
    ((-10,-7),(-6,-10),(9,-19),(2,-16)),
    ((-8,-11),(0,-11),(11,-22),(5,-18)),
    ((-3,-10),(6,-13),(6,-19),(0,-15)),
    ((4,-6),(9,-12),(-6,-16),(-6,-17))
]
# Rear view. Each half-stride transfers the load to a different hand. In
# world space the four successive grip contacts sit on one rung.
grips = [(-12,-39),(-12,-37),(-12,-35),(-12,-33),(-12,-31),(-13,-29),(-15,-32),(-14,-36)]
steps = [(-5,-13),(-6,-11),(-6,-9),(-6,-7),(-6,-5),(-6,-3),(-7,-6),(-7,-10)]


def person(n):
    climb = 32<=n<=39
    run = 8<=n<=15
    swim = 40<=n<=47
    crouch = n in (20,21,52,53)
    push = 48<=n<=51
    i=n%8
    j=(n+4)%8
    small=3 if who==2 else 0
    x=([0,-1,-1,-1,0,1,1,1][i] if climb else 2 if run or push else 0)
    hip= -15 + small
    if run:hip+=[0,1,0,-1,-2,0,0,-1][i]
    if n in (1,2,5,6):hip+=1
    if climb:hip-=1
    if n==19:hip+=4
    if crouch:hip+=6
    if n==23:hip+=7
    if n in (26,27):x+=3
    if n in (22,23):x-=4
    if swim:hip+=2
    neck=hip-10+small+(3 if crouch or n in (19,23) else 0)
    face=(x+(0 if climb else 3 if run or push or crouch else 1),neck-8+(2 if n==23 else 0))
    if 4<=n<=7:face=(x+1,neck-9)
    f,k,u,e=((-5,-3),(-3,-8),(-5,hip+1),(-6,hip-4))
    g,l,v,z=((4,-3),(5,-8),(9,hip),(7,hip-4))
    if run or swim or push:
        f,k,u,e=stride[i if not push else i*2]
        g,l,v,z=stride[j if not push else (i*2+4)%8]
        if small:
            u=(u[0],u[1]+4)
            v=(v[0],v[1]+4)
    if n==16:f,k,g,l,u,v=(-6,-6),(-2,-10),(5,-9),(8,-15),(-11,-19),(10,-30)
    if n==17:f,k,g,l,u,v=(-7,-9),(-5,-12),(5,-8),(9,-15),(-13,-21),(13,-24)
    if n==18:f,k,g,l,u,v=(-6,-6),(-6,-10),(4,-4),(7,-9),(-12,-25),(13,-21)
    if n==19 or crouch:
        f,k,g,l,u,e=(-6,-3),(-1,-5),(6,-3),(7,-8),(0,-5),(-4,-8)
        if n==21:f,k,g,l,u=(-6,-3),(0,-5),(12,-3),(8,-6),(-9,-5)
    if n==22:f,k,g,l,u,v=(-6,-4),(-5,-10),(5,-6),(4,-11),(-13,-22),(8,-18)
    if n==23:f,k,g,l,u,v=(-8,-3),(-2,-5),(7,-3),(6,-7),(-8,-3),(6,-4)
    if 24<=n<=27:
        u,e=[((-9,-24),(-10,-18)),((9,-31),(2,-24)),((17,-20),(9,-21)),((14,-13),(7,-17))][n-24]
        v=(9,-17)
    if n in (28,29,52,53):u,e,v=(13+x,neck+3),(4+x,neck+4),(11+x,neck+2)
    if n in (30,31):u,e,v=(-10,neck-5),(-10,neck+2),(11,neck-5)
    if n==54:u,e=(9,neck-3),(1,neck+6)
    if n==55:v,z=(10,neck-11),(11,neck-4)
    if push:u,e,v=(14,-19),(4,-16),(15,-22)
    if climb:
        f,g=steps[j],(-steps[i][0],steps[i][1])
        k,l=(f[0]-2,f[1]-5),(g[0]+2,g[1]-5)
        u,v=grips[i],(-grips[j][0],grips[j][1])
        e,z=(u[0]-1,(neck+u[1])//2+3),(v[0]+1,(neck+v[1])//2+3)
    if swim:
        f,k,g,l=(-12,-9),(-7,-10),(-8,-5),(-4,-9)
        u= [(12,-20),(14,-15),(10,-12),(0,-10),(-9,-13),(-11,-21),(-5,-30),(6,-29)][i]
    leg((2,hip),l,g,True,climb)
    leg((-2,hip),k,f,False,climb)
    arm((x+4,neck+4),z,v,True)
    poly(INK,x-6,neck,x+6,neck,x+7,hip+2,-6,hip+2)
    poly(jacket[0],x-5,neck+1,x+5,neck+1,x+6,hip+1,-5,hip+1)
    poly(jacket[1],x-4,neck+2,x+5,neck+2,x+5,hip-1,-3,hip)
    r(jacket[2],x+4,neck+2,2,hip-neck-3)
    r(jacket[3],x+4,neck+3,1,3)
    r(RUST,-5,hip,11,2)
    r(GOLD,2,hip,3,2)
    r(LEATHER,3,hip+1)
    packPin=(x if climb else x-8,neck+1)
    if not climb:pack(*packPin,False)
    if climb:arm((x-4,neck+4),e,u)
    outlined(head,*face,climb,n in (3,22,23),n==4)
    cloth(x,neck,n,climb)
    if climb:pack(*packPin,True)
    else:arm((x-4,neck+4),e,u)
    return [face,u,v,f,g,packPin]


def shibaFace(x,y,back,blink):
    for i in [-8,4]:
        poly(s0,x+i,y-3,x+i,y-11,x+i+1,y-12,x+i+6,y-5,x+i+6,y)
        poly(s3,x+i+1,y-4,x+i+1,y-10,x+i+5,y-5)
        if not back:poly(RUST,x+i+2,y-4,x+i+2,y-8,x+i+4,y-5)
    oval(s1,x-9,y-7,20,16)
    oval(s2,x-8,y-7,18,13)
    line(s3,x-4,y-6,x+3,y-7,x+5,y-6)
    if back:return
    poly(CREAM,x-7,y+1,x,y+4,x+4,y+1,x+12,y+1,x+11,y+6,x+6,y+8,x-1,y+8)
    poly(WHITE,x-4,y+3,x+1,y+5,x+5,y+2,x+12,y+1,x+10,y+5,x+6,y+7,x+1,y+7)
    r(INK,x+10,y,4,3)
    r(BLUE,x+11,y,2)
    line(INK,x+5,y+4,x+7,y+5,x+10,y+4)
    r(CREAM,x+1,y-4,3,2)
    r(CREAM,x+7,y-4,2)
    for a in [2,8]:
        if not blink:
            r(INK,x+a,y-1,2,3)
            r(WHITE,x+a,y-1)
        else:r(INK,x+a,y,3)


def shiba(n):
    climb=32<=n<=39
    i,j=n%8,(n+4)%8
    squat=n in (19,20,21,23,52,53)
    trot=8<=n<=18 or 40<=n<=51
    y=-13+(4 if squat else (1 if n in [1,2,6,7] else 0))
    if trot:y+=[0,1,0,-1,-2,0,0,-1][i]
    a=11 if n not in (22,23) else 7
    face=(a,y-8+(3 if squat else 0))
    if n in (30,31,55):face=(a-2,y-11)
    if n in (24,25,26,29):face=(a+3,y-5)
    if climb:face=(0,-28)
    paws=[]
    for b in range(4):
        front=b>=2
        k=i if b in (0,3) else j
        x=6 if front else -9
        px=x+(stride[k][0][0]//2 if trot else b%2*4-2)
        py=-3 if not trot else -3+(stride[k][0][1]+3)//2
        if climb:
            px,py=grips[k] if front else steps[k]
            if b%2==0:px=-px
            x=5 if b%2==0 else -5
            if front:py+=6
        if n in (16,17,18):px+=3 if front else -3
        base=-21 if climb and front else y
        line(INK,x,base,px,py,w=6)
        line(s2 if b%2 else s0,x,base,px,py,w=4)
        r(INK,px-2,py-1,6,4)
        r(WHITE if b%2 else CREAM,px-1,py-1,4,3)
        paws.append((px,py))
    oval(s0,-5 if climb else -13,-23 if climb else y-6,11 if climb else 24,16 if climb else 13)
    if not climb:
        oval(CREAM,-11,y-5,21,11)
        oval(s2,-12,y-6,22,9)
        r(s3,-7,y-6,8)
        r(WHITE,5,y,4,4)
    outlined(shibaFace,*face,climb,n in (3,22,23))
    cloth(0 if climb else 7,-19 if climb else y,n,climb)
    t=-2 if climb else -16
    q=-9 if climb else y-6+(1 if n in (0,1,5) else -1)
    oval(INK,t-6,q-6,13,13)
    oval(s1,t-5,q-5,11,11)
    oval(s3,t-4,q-5,9,9)
    oval(s2,t-4,q-3,9,9)
    oval(s0,t-3,q-2,7,6)
    oval(CREAM,t-2,q-3,7,6)
    oval(WHITE,t-1,q-3,5,4)
    r(LEATHER,t,q,2)
    return [face,paws[3],paws[2],paws[1],paws[0],(0,-20 if climb else y-5)]


if __name__=='__main__':
    atlas=Image.new('RGBA',(SIZE*8,SIZE*7*4))
    pins=[]
    for who in range(4):
        s0,s1,s2,s3,h0,h1,h2,h3=faces[who]
        frames=[]
        for n in range(56):
            img=Image.new('RGBA',(SIZE,SIZE))
            d=ImageDraw.Draw(img)
            frames.append(shiba(n) if who==3 else person(n))
            alpha=img.getchannel('A')
            cell=Image.new('RGBA',img.size)
            for dx,dy in [(-1,0),(1,0),(0,-1),(0,1)]:
                cell.paste(INK,(dx,dy,SIZE+dx,SIZE+dy),alpha)
            cell.paste(img,(0,0),alpha)
            atlas.paste(cell,(n%8*SIZE,(who*7+n//8)*SIZE))
        pins.append(frames)
    atlas.save('public/game/crew.png',optimize=True)
    Path('src/game').mkdir(parents=True,exist_ok=True)
    Path('src/game/pins.json').write_text(json.dumps(pins,separators=(',',':'))+'\n')
