"""Derive metre-scale track centre lines from municipal AV and swissALTI3D."""
from extract import *
world=np.load('world.npy',mmap_mode='r')
core=np.frombuffer(zlib.decompress(open('assets/center.bin','rb').read()),dtype='<i2').reshape(-1,3200).cumsum(1)/50
def sample(grid,x,z):
 i,j=math.floor(x),math.floor(z)
 a,b=x-i,z-j
 return (1-b)*((1-a)*grid[j,i]+a*grid[j,i+1])+b*((1-a)*grid[j+1,i]+a*grid[j+1,i+1])
def ground(x,z):
 if -995<x<590 and -490<z<695:return sample(core,(x+1000)*2-.5,(z+500)*2-.5)+.025
 return sample(world,(x+7199)/2,(z+4599)/2)-650
def pack(k,l):
 n=round(l.length)
 pts=np.array([l.interpolate(i/n,normalized=True).coords[0] for i in range(n+1)])
 heights=np.array([ground(x,z) for x,z in pts])
 if k==0:
  heights[576:1491]=np.interp(np.arange(576,1491),[576,591,1313,1490],[heights[576],97.8,40.15,heights[1490]])
 # Smooth terrain samples and constrain the grade. Preserve common switch ends.
 a=np.arange(-9,10)
 weights=np.exp(-.5*(a/3.75)**2)
 smooth=np.convolve(np.pad(heights,9,mode='edge'),weights/weights.sum(),'valid')
 smooth[0]=heights[0];smooth[-1]=heights[-1]
 for _ in range(2):
  for i in range(1,n):smooth[i]=np.clip(smooth[i],smooth[i-1]-.081,smooth[i-1]+.081)
  for i in range(n-1,0,-1):smooth[i]=np.clip(smooth[i],smooth[i+1]-.081,smooth[i+1]+.081)
 arr=np.rint(np.column_stack([pts[:,0],smooth,pts[:,1]])*100).astype(int)
 return np.diff(arr,axis=0,prepend=np.zeros((1,3),int)).flatten().tolist()
out=dict(sections=[pack(i,l) for i,l in enumerate(segments)],names=names,stops=[np.round(distances(route(i)),2).tolist() for i in range(2)])
json.dump(out,open('assets/railway.json','w'),ensure_ascii=False,separators=(',',':'))
