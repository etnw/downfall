import cv2, numpy as np
im=cv2.imread('diag3.png',0)
circ=np.load('circles.npy')
def clock(cx,cy,x,y):  # degrees clockwise from 12 o'clock (screen coords)
    return np.degrees(np.arctan2(x-cx,-(y-cy)))%360
def sample(cx,cy,r,step=0.5):
    out=[]
    for a in np.arange(0,360,step):
        t=np.radians(a)
        x=cx+r*np.sin(t); y=cy-r*np.cos(t)
        xi,yi=int(round(x)),int(round(y))
        out.append(im[yi,xi] if 0<=yi<im.shape[0] and 0<=xi<im.shape[1] else 255)
    return np.array(out)
def runs(mask,step=0.5):
    # circular runs of True
    n=len(mask); res=[]
    if mask.all(): return [(0,360)]
    if not mask.any(): return []
    start=np.argmin(mask)  # begin at a False
    m=np.roll(mask,-start); i=0
    while i<n:
        if m[i]:
            j=i
            while j<n and m[j]: j+=1
            res.append((((i+start)%n)*step,((j-1+start)%n)*step,(j-i)*step)); i=j
        else: i+=1
    return res
for k,(cx,cy,R) in enumerate(circ,1):
    print('--- wheel',k)
    for f in (0.55,0.7,0.85):
        s=sample(cx,cy,R*f)
        rr=runs(s<110)
        print(' ring %.2fR dark runs (start,end,width deg):'%f,[(round(a),round(b),round(w)) for a,b,w in rr if w>=2])
