import cv2, numpy as np
im=cv2.imread('diag3.png',0)
circ=np.load('circles.npy')
white=(im>170).astype(np.uint8)
n,lab=cv2.connectedComponents(white,connectivity=4)
print('components',n)
def clock_pt(cx,cy,r,a):
    t=np.radians(a); return cx+r*np.sin(t), cy-r*np.cos(t)
def label_at(x,y):
    xi,yi=int(round(x)),int(round(y)); return lab[yi,xi]
step=0.5
# body label: most common white label on ring 0.45R
body={}
for k,(cx,cy,R) in enumerate(circ,1):
    cnt={}
    for a in np.arange(0,360,step):
        x,y=clock_pt(cx,cy,0.5*R,a); l=label_at(x,y)
        if white[int(round(y)),int(round(x))]: cnt[l]=cnt.get(l,0)+1
    body[k]=max(cnt,key=cnt.get); print('wheel',k,'body label',body[k],'size',int((lab==body[k]).sum()),'ring counts',sorted(cnt.items(),key=lambda t:-t[1])[:3])
def runs(mask):
    n=len(mask); res=[]
    if mask.all(): return [(0,360,360)]
    if not mask.any(): return []
    start=int(np.argmin(mask)); m=np.roll(mask,-start); i=0
    while i<n:
        if m[i]:
            j=i
            while j<n and m[j]: j+=1
            res.append((((i+start)%n)*step,((j-1+start)%n)*step,(j-i)*step)); i=j
        else: i+=1
    return res
for k,(cx,cy,R) in enumerate(circ,1):
    print('--- wheel',k)
    for f in (0.72,0.8,0.88,0.94):
        st=[]
        for a in np.arange(0,360,step):
            x,y=clock_pt(cx,cy,f*R,a); xi,yi=int(round(x)),int(round(y))
            st.append(white[yi,xi] and lab[yi,xi]!=body[k])
        rr=runs(np.array(st))
        print(' ring %.2fR non-body white runs:'%f,[(round(a),round(b),round(w)) for a,b,w in rr if w>=6])
