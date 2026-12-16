from streetmap import houses
import numpy as np,zlib
import scipy.ndimage as nd
world=np.frombuffer(zlib.decompress(open('assets/center.bin','rb').read()),'<i2').reshape(2400,3200).cumsum(axis=1)/50
def ground(x,z):return world[int(2*z+1000),int(x*2+2000)]
ids,t=zip(*[(np.full(len(t),s),t) for s,k,t in houses(280)])
t=np.concatenate(t);ids=np.concatenate(ids);a,b,c=t.transpose(1,0,2);ab=b-a;ac=c-a
def ray(p,d):
 da=p-a
 with np.errstate(invalid='ignore',divide='ignore'):
  tmp=np.cross(d,ac);tmp2=np.cross(da,ab)
  det=(ab*tmp).sum(axis=1)
  s=(da*tmp).sum(axis=1)/det;w=(tmp2*d).sum(axis=1)/det
  dist=(ac*tmp2).sum(axis=1)/det
  r=np.where((dist>0)&(w+s<=1)&(s>=0)&(w>=0),dist,1e6);i=r.argmin()
 return r[i] if r[i]<1000 else 999,ids[i]
if __name__=='__main__':
 for x,z in [(-68,34),(-58,26),(-54,23),(-51,20),(-47,17),(-43,14),(-40,12),(-34,8),(-28,5),(-19,-1),(-8,-8),(0,-14),(-103,2),(-75,-22),(125,-9),(130,72),(-530,234),(-520,224),(-93,-79)]:
  p=np.array([x,ground(x,z)+1.67,z])
  def view(yaw,el=0):
    d=np.array([np.sin(yaw),np.tan(el),-np.cos(yaw)])
    return round(ray(p,d)[0],1)
  d=np.array([61.82,69,-41.06])-p
  print(x,z,p[1].round(2),[view(angle) for angle in (1.0,1.05,1.1,1.15,1.2)],'sides',view(1.-np.pi/2),view(1.+np.pi/2),'tower',ray(p,d),'moon',view(.91,.405))
