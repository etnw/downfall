import cv2, numpy as np
im=cv2.imread('diag3.png',0)
dark=(im<110).astype(np.uint8)
ys,xs=np.nonzero(dark)
hubs={1:(534.5,316.5),2:(659.5,527.5),3:(465.5,677.5),4:(690.5,810.5),5:(399.5,951.5)}
guess={1:102,2:123,3:100,4:142,5:166}
def fit(px,py):
    A=np.c_[2*px,2*py,np.ones_like(px)]
    b=px**2+py**2
    s=np.linalg.lstsq(A,b,rcond=None)[0]
    cx,cy=s[0],s[1]; r=np.sqrt(s[2]+cx**2+cy**2); return cx,cy,r
res={}
for k,(x,y) in hubs.items():
    cx,cy,r=x,y,guess[k]
    for it in range(30):
        d=np.hypot(xs-cx,ys-cy)
        m=np.abs(d-r)<5
        if m.sum()<50: break
        # keep only well-supported angular sectors: use RANSAC-ish by tightening
        cx2,cy2,r2=fit(xs[m].astype(float),ys[m].astype(float))
        if abs(r2-r)>40 or np.hypot(cx2-cx,cy2-cy)>25: break
        cx,cy,r=cx2,cy2,r2
    d=np.hypot(xs-cx,ys-cy); m=np.abs(d-r)<4
    # angular coverage of supporting pixels
    ang=(np.degrees(np.arctan2(ys[m]-cy,xs[m]-cx))%360)
    cover=len(np.unique((ang//5).astype(int)))*5
    res[k]=(cx,cy,r)
    print(k,'centre (%.1f,%.1f) radius %.1f  support %d px, angular coverage %d deg'%(cx,cy,r,m.sum(),cover))
np.save('circles.npy',np.array([res[k] for k in sorted(res)]))
