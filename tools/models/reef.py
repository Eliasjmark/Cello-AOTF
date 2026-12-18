"""Bygg hajmannens två detaljnivåer från Elias källskulptur. Kör från projektroten."""
import trimesh, fast_simplification as fs, numpy as np,subprocess,tempfile
from pathlib import Path
src=trimesh.load('tools/models/src/water.ply')
with tempfile.TemporaryDirectory() as d:
 for n in (34000,6400):
  v,f=fs.simplify(src.vertices,src.faces,target_count=n)
  m=trimesh.Trimesh(v,f,process=False)
  # Normalerna följer källans yta. Ljusare buk, mörkare rygg och spetsar.
  from scipy.spatial import cKDTree
  _,idx=cKDTree(src.vertices).query(v,k=4)
  norm=src.vertex_normals[idx].mean(axis=1)
  norm/=np.maximum(1e-7,np.linalg.norm(norm,axis=1,keepdims=True))
  x,y,z=v.T
  t=np.clip(.39+1.83*z-.53*y+.083*np.sin(56*y+16*x),0,1)[:,None]
  rgb=[34,62,81]+t*[142,148,133]
  rgb[(y>.35)&(y<.56)&(z>.23)&(abs(x)<.14)&(norm[:,1]**2>.14)]=[227,219,186]
  data=np.zeros((len(v),16),dtype=np.uint8)
  data[:,:6]=(v*30000).astype('<i2').view(np.uint8).reshape(-1,6)
  data[:,6:9]=(norm*126).astype(np.int8).view(np.uint8)
  data[:,9:12]=rgb
  data.tofile(d+'/v'+str(n));f.astype('<u4').tofile(d+'/i'+str(n))
 subprocess.run(['node','tools/models/reef.mjs',d],check=True)
