import cv2, numpy as np
im=cv2.imread('diag3.png',0)
circ=np.load('circles.npy')
slots={1:[145.0],2:[103.3,223.3,343.3],3:[90.0,270.0],4:[85.3,175.3,265.3,355.3],5:[50.2,122.2,194.2,266.2,338.2]}
arrow={1:358.8,2:46.3,3:315.2,4:51.2,5:313.4}
white=(im>170).astype(np.uint8)
# slot depth: walk inward from the rim along each slot centre ray until a dark pixel (the slot wall end)
print('slot depth (fraction of R from rim to inner end of slot), along centre ray:')
for k,(cx,cy,R) in enumerate(circ,1):
    ds=[]
    for a in slots[k]:
        t=np.radians(a); depth=None
        for r in np.arange(R*1.0,0,-1):
            x=cx+r*np.sin(t); y=cy-r*np.cos(t)
            if im[int(round(y)),int(round(x))]<110:
                # first dark pixel going inward from the rim might be the rim stroke itself; skip first 0.9R..1.05R only if at start
                if r<R*0.97: depth=r; break
        ds.append(round(depth/R,2) if depth else None)
    print(' wheel',k,'inner end at r/R =',ds)
print()
names={1:'wheel 1',2:'wheel 2',3:'wheel 3',4:'wheel 4',5:'wheel 5'}
links=[(1,2),(2,3),(2,4),(3,4),(3,5),(4,5)]
print('centre to centre links (angle clockwise from 12 o clock, from upper to lower wheel):')
for a,b in links:
    (x1,y1,r1),(x2,y2,r2)=circ[a-1],circ[b-1]
    d=np.hypot(x2-x1,y2-y1); ang=np.degrees(np.arctan2(x2-x1,-(y2-y1)))%360
    back=(ang+180)%360
    print(' %d->%d dist %.1f, sum of radii %.1f, rim gap %.1f px (%.2f of the smaller radius); angle %d->%d = %.1f, %d->%d = %.1f'%(a,b,d,r1+r2,d-r1-r2,(d-r1-r2)/min(r1,r2),a,b,ang,b,a,back))
# scale
R5=circ[4][2]; print()
s=100/(2*R5)
print('scale so wheel 5 diameter = 100: factor %.4f'%s)
for k,(cx,cy,R) in enumerate(circ,1):
    print(' wheel %d: diameter %.1f  centre rel. wheel 1 (x right, y down): (%.1f, %.1f)'%(k,2*R*s,(cx-circ[0][0])*s,(cy-circ[0][1])*s))
print(' slot linear width ~52 px ->',round(52*s,1),'; hub outer radius ~35 px ->',round(35*s,1))
# overlay
col=cv2.cvtColor(im,cv2.COLOR_GRAY2BGR)
for k,(cx,cy,R) in enumerate(circ,1):
    cv2.circle(col,(int(cx),int(cy)),int(R),(0,0,255),2)
    cv2.circle(col,(int(cx),int(cy)),4,(0,0,255),-1)
    for a in slots[k]:
        t=np.radians(a); cv2.line(col,(int(cx),int(cy)),(int(cx+R*1.05*np.sin(t)),int(cy-R*1.05*np.cos(t))),(255,0,0),2)
    t=np.radians(arrow[k]); cv2.line(col,(int(cx),int(cy)),(int(cx+R*1.1*np.sin(t)),int(cy-R*1.1*np.cos(t))),(0,160,0),2)
    cv2.putText(col,str(k),(int(cx)-60,int(cy)+10),cv2.FONT_HERSHEY_SIMPLEX,1.2,(0,0,255),3)
cv2.imwrite('overlay.png',col)
