"""Optional artwork source. python tools/atlas.py [ne_110m_admin_0_countries.shp]
Requires numpy, pillow (WebP), opencv-python and fiona. Natural Earth, 1:110m.
"""
from pathlib import Path
import sys, glob
import numpy as np
import cv2 as cv
from PIL import Image
import fiona
cv.setNumThreads(2)
OUT = Path(__file__).resolve().parents[1] / 'public'
source = sys.argv[1] if len(sys.argv) > 1 else glob.glob(sys.prefix + '/lib/python*/site-packages/geopandas/datasets/naturalearth_lowres/*.shp')[0]
coast = np.zeros((1800, 3600), np.uint8)
with fiona.open(source) as shapes:
    for feature in shapes:
        g = feature['geometry']
        for poly in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]:
            rings = [np.int32((np.array(r)[:, :2] + [180, -90]) * [10, -10]) for r in poly]
            cv.fillPoly(coast, rings, 255, cv.LINE_AA)
border = cv.morphologyEx(coast, cv.MORPH_GRADIENT, np.ones((3,3), np.uint8))

def blur(x, r):
    if r <= 6:
        return cv.GaussianBlur(x,(0,0),r)
    h,w = x.shape[:2]
    sub = cv.resize(x,(w//4,h//4),interpolation=cv.INTER_AREA)
    return cv.resize(cv.GaussianBlur(sub,(0,0),r/4), (w,h),interpolation=cv.INTER_CUBIC)

def tex(im,u,v):
    return cv.remap(im,u,v,cv.INTER_LINEAR,borderMode=cv.BORDER_WRAP).astype('f')/255

def rgb(r,g,b):
    return np.float32([r,g,b])

def layer(lum,color):
    return lum[:,:,None]*color

sl,cl = np.sin(np.radians(30)),np.cos(np.radians(30))
def disk(lon,lat):
    a,b = np.radians(lon-47),np.radians(lat)
    return np.array([np.sin(a)*np.cos(b), sl*np.cos(a)*np.cos(b)-cl*np.sin(b), cl*np.cos(a)*np.cos(b)+sl*np.sin(b)])

def transform(x,y,z):
    lat = np.arcsin(np.clip(sl*z-cl*y, -1,1))
    lon = np.arctan2(x,cl*z+sl*y)
    return np.degrees(lon)+47, np.degrees(lat)

def surface(lon,lat,shade):
    u,v = (lon+180)*10, (90-lat)*10
    land = tex(coast,u,v)
    edge = tex(blur(border,1.8),u,v)
    halo = tex(blur(border,10),u,v)
    dx = (lon/1.27+0.5)%1-.5
    dy = (lat/1.27+0.5)%1-.5
    dots = np.exp(-14*(dx*dx+dy*dy))
    light = .49 + .51*np.sin(np.radians(lon*4+lat*2))**2
    grid = .14*(np.exp(-(((lon+7.5)%15-7.5)/.15)**2)+np.exp(-(((lat+7.5)%15-7.5)/.15)**2))
    return layer(land*shade,rgb(3,30,44)) + layer((land*dots*(.74+.26*light)+.65*edge+1.35*halo+grid)*shade,rgb(60,187,180))

def save(x,name,q,alpha=None):
    im = Image.fromarray(np.uint8(np.clip(x,0,255)))
    if alpha is not None:
        im.putalpha(Image.fromarray(np.uint8(np.clip(alpha*255,0,255))))
        im = im.resize((840,840),Image.Resampling.LANCZOS)
    path = OUT/(name+'.webp')
    im.save(path,quality=q,method=6)
    while path.stat().st_size > 119900 and q>55:
        q-=2
        im.save(path,quality=q,method=6)
    print(path.name,path.stat().st_size,q)

def texture():
    a,b = np.meshgrid(np.linspace(-180,180,1408,dtype='f'),np.linspace(90,-90,704,dtype='f'))
    base = rgb(5,23,52) + layer(.5+.46*np.sin(np.radians(b)),rgb(0,24,26))
    save(base+surface(a,b,1),'map',75)

def hero():
    s=1536
    R=s*.362
    center=np.array([s*.5,s*.494])
    y,x=np.mgrid[:s,:s].astype('f')
    x,y=(x-center[0])/R,(y-center[1])/R
    d=np.hypot(x,y)
    z=np.sqrt(np.maximum(0,1-d*d))
    light = np.clip(.52-.51*y-.17*x,0,1)
    spec = np.exp(-((x+.38)**2+(y+.72)**2)/.16)
    image=rgb(2,11,38)+layer(light**2,rgb(0,41,46))+layer(spec,rgb(3,27,24))
    image+=surface(*transform(x,y,z),.27+.66*light+.5*spec)
    hot=.14+.68*light**3+.44*np.exp(-((x-.86)**2+(y-.44)**2)/.055)
    def rim(f):return np.exp(-np.abs(d-1)*f)
    image+=layer((1-z)**3,rgb(2,11,31))
    image*= (d<1)[:,:,None]
    image+=layer((rim(290)*1.6+rim(58)*.67+rim(13)*.43)*hot,rgb(36,226,255))
    image+=layer(rim(6)*light*.5,rgb(0,14,31))
    def coord(pt):return (center+pt[:2]*R).round().astype('i')
    trails=np.zeros_like(d)
    stars=np.zeros_like(d)
    hub=disk(51.4,35.7)
    rng=np.random.default_rng(41)
    def line(pts,power,width=2):
        pts=np.int32([coord(p) for p in pts])
        cv.polylines(trails,[pts],False,power,width,cv.LINE_8)
    def spark(pt,r,p):
        cv.circle(stars,tuple(coord(pt)),r,p,-1)
    for a,ry,rx in [(32,.58,1.2),(-29,.58,1.2),(-4,.54,1.25),(65,.42,1.18)]:
        v=np.linspace(-np.pi,np.pi,720)
        v1,v2=np.cos(v)*rx,np.sin(v)*ry
        c,h=np.cos(np.radians(a)),np.sin(np.radians(a))
        points=np.array([v1*c-v2*h,v1*h+v2*c]).T
        for u,p in enumerate(points[:-1]):
            if np.linalg.norm(p)>1.002:
                line([p,points[u+1]],.25+.1*np.cos(3*v[u]),1)
                if rng.random()<.004:spark(p,3,.75)
    for lon,lat,lift in [(-.12,51.5,.28),(13,52,.21),(2,48,.22),(30,60,.32),(37,55,.23),(77,28,.19),(116,40,.30),(104,1,.18),(121,31,.27),(100,13,.15),(90,55,.28),(127,37,.31),(69,42,.13),(46,24,.07),(31,30,.13),(36,-1,.21),(4,6,.11),(28,-26,.2),(78,11,.14),(-7,33,.16),(18,59,.30),(139,36,.29)]:
        other=disk(lon,lat)
        target=other[:2]
        if other[2]<.04:continue
        t=np.linspace(0,1,161)[:,None]
        bend=np.array([(target[0]-hub[0])*.34+rng.uniform(-.065,.065),-lift])
        path=hub[:2]*(1-t)+target*t+4*t*(1-t)*bend
        bright=float(rng.uniform(.35,.94))
        line(path,bright,1 if bright<.73 else 2)
        spark(other,int(3+bright*3),bright*1.25)
        if bright>.6:spark(path[rng.integers(30,140)],3,.95)
    hx,hy=hub[:2]
    for r,power in [(.063,.42),(.037,.78)]:
        cv.circle(trails,tuple(coord(hub)),int(r*R),power,2)
    spark(hub,12,2)
    image+=layer(blur(trails,.82),rgb(125,204,255))
    image+=layer(blur(trails,3.2)+blur(trails,12),rgb(16,141,186))
    image+=layer(blur(stars,1.2)*2,rgb(197,255,255))
    image+=layer(blur(stars,6)*3+blur(stars,15)*6,rgb(14,230,220))
    dist=np.hypot(x-hx,y-hy)
    image+=layer(np.exp(-dist*16)*1.5,rgb(8,252,218))
    image+=layer(np.exp(-np.abs(y-hy)*400-np.abs(x-hx)*9)+np.exp(-np.abs(x-hx)*500-np.abs(y-hy)*12),rgb(77,255,255))
    alpha=np.where(d<=1,1,np.minimum(1,np.max(image,axis=2)/200))
    save(image/np.maximum(alpha[:,:,None],.001),'earth',78,alpha)

if __name__=='__main__':
    texture()
    hero()
