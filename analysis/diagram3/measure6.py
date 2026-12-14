import cv2, numpy as np
im=cv2.imread('diag3.png',0)
circ=np.load('circles.npy')
dark=(im<110).astype(np.uint8)
n,lab,stats,cent=cv2.connectedComponentsWithStats(dark,connectivity=8)
cands=[]
for i in range(1,n):
    x,y,w,h,a=stats[i]
    if 250<a<1500 and 15<w<60 and 15<h<60:
        cnts,_=cv2.findContours((lab[y:y+h,x:x+w]==i).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
        hull=cv2.convexHull(cnts[0]); ha=cv2.contourArea(hull)
        sol=a/ha if ha>0 else 0
        if sol>0.85:
            cands.append((i,cent[i][0],cent[i][1],a,w,h,sol))
for c in cands: print('blob %d centroid (%.0f,%.0f) area %d bbox %dx%d solidity %.2f'%c)
def clock(cx,cy,x,y): return np.degrees(np.arctan2(x-cx,-(y-cy)))%360
print()
for c in cands:
    _,x,y=c[0],c[1],c[2]
    d=[(np.hypot(x-cx,y-cy)/R,k+1,clock(cx,cy,x,y)) for k,(cx,cy,R) in enumerate(circ)]
    d.sort()
    print('blob (%.0f,%.0f) nearest wheel %d: r/R=%.2f angle %.1f'%(x,y,d[0][1],d[0][0],d[0][2]))
