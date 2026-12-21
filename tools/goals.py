"""Original soft relief icons for the six illustrated tiles. Optional: cairosvg, PIL, numpy, opencv-python."""
from pathlib import Path
from io import BytesIO
import cairosvg
import cv2 as cv
import numpy as np
from PIL import Image

cv.setNumThreads(2)
OUT = Path(__file__).resolve().parents[1] / 'public'
S = 5
W, H = 112*S, 104*S
y, x = np.mgrid[:H, :W].astype('f') / S

def blur(m, r):
    return cv.GaussianBlur(m,(0,0),r*S)

def mask(shape, transform):
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 112 104"><g transform="{transform}">{shape}</g></svg>'
    return np.asarray(Image.open(BytesIO(cairosvg.svg2png(bytestring=svg.encode()))).convert('RGBA'))[:,:,3].astype('f')/255

def ellipse(cx,cy,rx,ry=None):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry or rx}"/>'

def box(xx,yy,w,h,r):
    return f'<rect x="{xx}" y="{yy}" width="{w}" height="{h}" rx="{r}"/>'

def path(d, stroke=0):
    attr = f'stroke="black" stroke-width="{stroke}" fill="none" stroke-linecap="round" stroke-linejoin="round"' if stroke else ''
    return f'<path d="{d}" {attr}/>'

def start():
    global rgb,alpha
    rgb=np.zeros((H,W,3),'f')
    alpha=np.zeros((H,W),'f')
    for rx,ry,opacity in [(40,6,.16),(26,3,.32)]:
        a=np.exp(-((x-56)/rx)**2-((y-90)/ry)**2)*opacity
        paint(a,[25,48,74])

def paint(a,color):
    global rgb,alpha
    rgb=rgb*(1-a[:,:,None])+np.float32(color)*a[:,:,None]
    alpha=a+alpha*(1-a)

def clay(shape,color,r=4,t='',shadow=.33):
    m=mask(shape,t)
    if shadow:
        occlusion = blur(m,2.2)
        shade=cv.warpAffine(occlusion,np.float32([[1,0,1.3*S],[0,1,2.6*S]]),(W,H))
        rgb[:]*=1-shadow*shade[:,:,None]
    dist = cv.distanceTransform(np.uint8(m>.5),cv.DIST_L2,5)/S
    u = np.clip((dist-.05)/r,0,1)
    height = blur(np.sqrt(1-(1-u)**2)*r,.35 if r<3 else .52)
    dy, dx = np.gradient(height,1/S)
    norm=1/np.sqrt(1+dx**2+dy**2)
    face=(.62*dx+.75*dy+.42)*norm
    shine=np.clip((.33*dx+.48*dy+.81)*norm,0,1)**16
    rim=np.clip((-.78*dx-.15*dy+.28)*norm,0,1)**6
    top,left=np.nonzero(m>.5)
    grad=(x*S-left.min())/max(1,np.ptp(left))*.33+(y*S-top.min())/max(1,np.ptp(top))*.67
    color=np.frombuffer(bytes.fromhex(color),dtype='uint8').astype('f')
    lit=color*(.99+.32*face-.32*grad)[:,:,None]
    spec=np.clip(.37*shine+.18*rim+.22*(1-grad)+.32*np.maximum(face-.49,0),0,.9)
    paint(m, np.clip(lit+(255-lit)*spec[:,:,None],0,255))

def save(i):
    a=np.maximum(alpha[:,:,None],.001)
    rgba=np.concatenate([rgb/a,alpha[:,:,None]*255],axis=2)
    im=Image.fromarray(np.uint8(np.clip(rgba,0,255))).resize((336,312),Image.Resampling.LANCZOS)
    im.save(OUT/f'{i}.webp',method=6,quality=91)

# 0. Commissioned project
start()
t='translate(0 7) skewY(-6)'
clay(path('M41 38V25Q41 18 48 18H64Q71 18 71 25V38',8),'1f9e91',3.5,t)
clay(box(16,32,82,55,10),'158b82',8,t)
clay(box(13,33,80,55,9),'4cd6bd',6,t)
clay(path('M13 56V39Q13 30 23 30H84Q94 30 94 40V54Q94 61 86 62L56 65Q53 66 50 65L21 62Q13 61 13 56'),'67e2c7',6,t,.45)
clay(box(45,56,17,17,4),'1d827a',3,t)
clay(box(45,54,16,16,4),'f6f7ff',3,t)
save(0)
# 1. Funding
start()
for j in range(4):
    h=69-14*j
    clay(path(f'M14 {h}v10a25 9 0 0 0 50 0v-10Z'),'3386eb',5)
    clay(ellipse(39,h,25,9),'69b7ff',3,shadow=.1)
clay(ellipse(39,27,18,5),'388ee7',2.5,shadow=.02)
clay(ellipse(39,27.6,16.7,4.5),'65b2ff',2.5,shadow=.02)
t='rotate(-13 75 64)'
clay(ellipse(71,63,23,27),'1a6adf',5,t,.5)
clay(ellipse(77,63,22,27),'67c2ff',4,t,.1)
clay(ellipse(77,63,18,22.6),'2885ed',3,t,.13)
clay(path('M84 55C81 49 70 51 70 57C70 64 84 60 84 69C84 76 73 76 69 71M77 48V78',3.8),'efffff',1.8,t)
save(1)
# 2. Graduation
start()
clay(path('M24 45L25 70C25 90 85 90 85 70V45Z'),'8851d3',8)
top='M9 40Q4 37 10 34L50 17Q55 15 60 17L102 33Q108 36 102 39L60 58Q55 60 49 58Z'
clay(path(top),'6f3ab6',4,'translate(0 6)')
clay(path(top),'ad84fc',4,shadow=.1)
clay(path('M55 36L84 44Q93 46 93 51V68',4),'ffbe32',2)
clay(ellipse(55,35,6,3),'ffc63e',2)
clay(path('M93 64Q88 65 86 83Q92 88 101 83Q99 65 93 64'),'ffb324',4)
clay(ellipse(93,64,5,5),'ffce52',3)
save(2)
# 3. Partners
start()
for cx,cy,r,c in [(73,32,17,'ec823c'),(41,40,19,'ffad60')]:
    clay(box(cx-1.45*r,cy+.92*r,2.9*r,1.72*r,14),c,14,shadow=.45)
    clay(ellipse(cx,cy,r,r*1.08),c,r,shadow=.48)
save(3)
# 4. Postdoctoral research
start()
clay(box(19,78,74,13,6),'0b84bb',5)
clay(path('M58 32C93 34 89 76 62 78',14),'139ccd',7)
clay(box(15,61,48,8,3),'1e709e',3)
clay(box(44,70,28,15,6),'45c1e8',5)
clay(ellipse(71,45,12),'1689b9',7)
clay(ellipse(71,45,6),'d6f9ff',4)
t='rotate(29 47 32)'
clay(box(40,9,14,47,3),'246c98',3,t)
clay(box(34,15,26,31,5),'47cdf0',6,t)
clay(box(34,6,26,9,4),'1d95ca',4,t)
clay(box(37,42,20,7,3),'d5f6ff',3,t)
save(4)
# 5. International research
start()
clay(ellipse(56,51,39),'147ec6',39)
t='rotate(14 56 51)'
for d in ['M56 13 C29 18 29 84 56 89C83 84 83 18 56 13Z','M18 51H94M56 13V89','M24 31Q56 41 88 31M24 71Q56 61 88 71']:
    clay(path(d,3.5),'6ce6eb',1.7,t,.18)
clay(path('M18 57C-9 98 116 51 98 34Q96 31 90 31',4),'ffbe3a',2)
clay(ellipse(78,57,7),'fff2aa',6)
clay(ellipse(36,32,6),'ecffff',5)
save(5)
