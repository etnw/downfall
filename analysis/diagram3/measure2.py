import cv2, numpy as np
im=cv2.imread('diag3.png',0)
dark=(im<110).astype(np.uint8)
hubs={1:(532,316),2:(660,532),3:(466,676),4:(694,812),5:(398,954)}
# refine hub centre: centroid of the hub ring via hough local search
refined={}
for k,(x,y) in hubs.items():
    sub=cv2.GaussianBlur(im,(5,5),0)
    c=cv2.HoughCircles(sub,cv2.HOUGH_GRADIENT,1,20,param1=120,param2=25,minRadius=30,maxRadius=40)
    best=min(c[0],key=lambda t:(t[0]-x)**2+(t[1]-y)**2)
    refined[k]=(float(best[0]),float(best[1]),float(best[2]))
print('hubs',refined)
ys,xs=np.nonzero(dark)
for k,(x,y,hr) in refined.items():
    d=np.hypot(xs-x,ys-y)
    h,_=np.histogram(d,bins=np.arange(0,260,1))
    # strongest peaks beyond the hub
    idx=[i for i in range(70,250) if h[i]==max(h[i-2:i+3]) and h[i]>0]
    top=sorted(idx,key=lambda i:-h[i])[:5]
    print(k,'peaks (r,count):',[(i,int(h[i])) for i in top])
