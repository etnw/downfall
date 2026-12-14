import cv2, numpy as np
im=cv2.imread('diag3.png',0)
blur=cv2.GaussianBlur(im,(5,5),0)
# hubs: small concentric ring circles
c=cv2.HoughCircles(blur,cv2.HOUGH_GRADIENT,dp=1,minDist=60,param1=120,param2=30,minRadius=22,maxRadius=48)
print('hough hub candidates:')
if c is not None:
    for x,y,r in c[0][:20]: print(round(x),round(y),round(r))
