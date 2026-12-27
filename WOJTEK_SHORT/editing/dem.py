# relieve real de Monte Cassino: Terrain Tiles (Mapzen/AWS). La abadía: 41.4900 N, 13.8140 E
import math,json,numpy as np,urllib.request as u,io,sys
from PIL import Image
from scipy.ndimage import map_coordinates
def go(n,lat,lon,lado,paso,z=14):
    N=int(lado/paso)+1;k=2**z*256;R=6378137;cx=(lon+180)/360*k;cy=(1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*k;m=2*math.pi*R*math.cos(math.radians(lat))/k
    g=(np.arange(N)-(N-1)/2)*paso;X,Z=np.meshgrid(cx+g/m,cy+g/m);x0,x1,y0,y1=[int(v//256) for v in(X.min(),X.max(),Z.min(),Z.max())];I=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256))
    for a in range(x0,x1+1):
        for b in range(y0,y1+1):
            t=np.asarray(Image.open(io.BytesIO(u.urlopen('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png'%(z,a,b),timeout=30).read())).convert('RGB')).astype(float);I[(b-y0)*256:(b-y0+1)*256,(a-x0)*256:(a-x0+1)*256]=t[...,0]*256+t[...,1]+t[...,2]/256-32768
    H=map_coordinates(I,[Z-y0*256,X-x0*256],order=1);H.astype('<f4').tofile('dem/%s.f32'%n);json.dump(dict(n=N,paso=paso,lat=lat,lon=lon),open('dem/%s.json'%n,'w'));print(n,N,H.min(),H.max(),'centro',H[N//2,N//2],'m/px',round(m,1))
go('cassino',41.4900,13.8140,9000,20)
