"""Baka skulpturens normaler och färgskikt på spelmodellens atlas."""
import numpy as np, pickle, sys, json, subprocess, trimesh
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
from scipy.ndimage import distance_transform_edt
from PIL import Image
from pathlib import Path
import hero
dest=Path(sys.argv[1]).resolve()
d,i,tri,uv=pickle.load(open(dest/'atlas.pkl','rb'))
size=2048
m=d['mesh']; P=np.asarray(m.vertices)[i];N=np.asarray(m.vertex_normals)[i]
def norm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-10)
def tangent():
    p=P[tri];t=uv[tri]
    a,b=p[:,1]-p[:,0],p[:,2]-p[:,0]
    u,v=t[:,1]-t[:,0],t[:,2]-t[:,0]
    det=np.sign(u[:,0]*v[:,1]-u[:,1]*v[:,0])[:,None]
    T=norm((a*v[:,1:]-b*u[:,1:])*det)
    B=norm((b*u[:,:1]-a*v[:,:1])*det)
    def average(data):
        sums=np.zeros_like(P)
        for k in range(3):np.add.at(sums,tri[:,k],data)
        return norm(sums)
    t=average(T)
    t=norm(t-N*(t*N).sum(1)[:,None])
    sign=np.where((np.cross(N,t)*average(B)).sum(1)<0,-1.,1.)
    return np.c_[t,sign]
T=tangent()
def write(key,v,typ='f'): np.asarray(v,dtype=typ).tofile(dest/key)
write('p',P);write('n',N);write('t',T);write('uv',uv);write('idx',tri,'u2')
write('j',np.c_[d['bidx'][i],np.zeros((len(i),2))],'u1')
write('w',np.c_[d['bw'][i],255-d['bw'][i],np.zeros((len(i),2))],'u1')
write('reg',d['regions'][i],'u1')
bones=d['skel'].bones
mat=[]
for b in bones:
    x=np.eye(4);x[:3,:3]=b['R'];x[:3,3]=b['pos'];mat.append(x)
nodes=[]
for b,x in zip(bones,mat):
    k=b['parent'];y=np.linalg.inv(mat[k])@x if k>=0 else x
    nodes.append(dict(name=b['name'],translation=y[:3,3].tolist(),rotation=Rotation.from_matrix(y[:3,:3]).as_quat().tolist()))
    if k>=0:nodes[k].setdefault('children',[]).append(len(nodes)-1)
write('bind',np.linalg.inv(np.asarray(mat)).transpose(0,2,1))
(dest/'desc.json').write_text(json.dumps(dict(nodes=nodes,lo=P.min(0).tolist(),hi=P.max(0).tolist())))
# Rita trianglarnas barycentriska koordinater i texturens bildplan.
ids=np.full((size,size),-1,'i');weights=np.zeros((size,size,3),'f')
for f,(a,b,c) in enumerate(uv[tri]*size-.5):
    u=b-a;v=c-a
    det=u[0]*v[1]-u[1]*v[0]
    if abs(det)<.00001:continue
    x0,y0=np.maximum(0,np.ceil(np.minimum(np.minimum(a,b),c))).astype(int)
    x1,y1=np.minimum(size-1,np.maximum(np.maximum(a,b),c)).astype(int)
    y,x=np.ogrid[y0:y1+1,x0:x1+1]
    y=y-a[1];x=x-a[0]
    l=(x*v[1]-y*v[0])/det;r=(y*u[0]-x*u[1])/det
    mask=(l>=0)&(r>=0)&(r+l<=1)
    ids[y0:y1+1,x0:x1+1][mask]=f
    weights[y0:y1+1,x0:x1+1][mask]=np.stack([1-l-r,l,r],axis=-1)[mask]
orig=trimesh.load(Path(hero.HERE)/'src/hero.ply',process=True)
R=Rotation.from_rotvec([0,-np.radians(23.5),0]).as_matrix().T@np.diag([-1.,1,1])
verts=(orig.vertices+[2.3,0,6.4])@R*.024+[0,.56,0]
hn=np.asarray(orig.vertex_normals)@R
tree=cKDTree(verts)
palette=np.array([[203,146,112],[55,30,22],[134,26,19],[46,69,87],[112,61,35],[62,35,25],[81,44,26],[86,42,19],[118,116,112],[159,110,48]],float)
rng=np.random.default_rng(8731)
base=np.zeros((size,size,3),'B');nor=base.copy();arm=base.copy()
iy,ix=np.where(ids>=0)
print('Täckta texlar',len(ix))
for j in range(0,len(ix),60000):
    yy,xx=iy[j:j+60000],ix[j:j+60000]
    t=tri[ids[yy,xx]];w=weights[yy,xx]
    interp=lambda a: (a[t]*w[:,:,None]).sum(1)
    p=interp(P);n=norm(interp(N));U=norm(interp(T)[:,:3]);V=np.cross(n,U)*T[t[:,0],3,None]
    dist,near=tree.query(p,6,workers=4)
    h=hn[near]
    coeff=np.maximum(0,(h*n[:,None,:]).sum(2))**3/(dist+.0006)**2
    fine=norm((h*coeff[:,:,None]).sum(1))
    # Blanda vikter över triangeln. Skär manschetter och midja efter benens lokala mått.
    labels=d['regions'][i[t]]
    masks=np.stack([(w*(labels==k)).sum(1) for k in range(len(palette))],axis=1)
    region=masks.argmax(1)
    ids2=d['bidx'][i[t]]
    weight=d['bw'][i[t]]/255
    def bone(k):return (w*((ids2[:,:,0]==k)*weight+(ids2[:,:,1]==k)*(1-weight))).sum(1)
    fore=bone(6)>.43
    upper=bone(5)>.39
    wrist=((p-mat[6][:3,3])@mat[6][:3,:3])[:,1]
    sleeve=((p-mat[5][:3,3])@mat[5][:3,:3])[:,1]
    region[(p[:,1]<.966)&~fore]=3
    region[(p[:,1]>=.966)&(p[:,1]<1.392)&~fore&~upper]=4
    region[upper]=np.where(sleeve[upper]<-.146,0,3)
    region[fore]=np.where((wrist[fore]<-.038)&(wrist[fore]>-.145),6,0)
    region[(p[:,1]>1.36)&(p[:,1]<1.476)]=4
    region[(p[:,1]>1.392)&(p[:,1]<1.476)&(np.abs(p[:,0])<.082)]=0
    x,y,z=(p-bones[2]['pos']).T*1000
    x,z=x*np.cos(.4)-z*np.sin(.4),z*np.cos(.4)+x*np.sin(.4)
    head=y>25
    region[head]=1
    skin=head&(y<201)&(z>22)&(np.abs(x)<84)&((y<171)|(z<121))
    region[skin]=0
    region[(y< -443)&(y> -865)&(np.abs(p[:,0])<.144)&(region==0)&(p[:,2]<.16)]=3
    skin=region==0;hide=np.isin(region,[4,5,6]);cloth=region==3;hair=region==1
    color=palette[region].copy()
    # Tråd längs fållen, sliten brons på handledsskyddet och lädrets kanter.
    hem=p[:,1]-.59-.011*np.sin(26*p[:,0])
    border=((np.abs(hem)<.005)|(np.abs(hem-.016)<.002))&cloth
    cuff=fore&((np.abs(wrist+.136)<.004)|(np.abs(wrist+.05)<.004))
    color[border]=[157,113,62];color[cuff]=[168,117,68]
    noise=rng.normal(size=len(x))
    grain=np.sin(x*.31+np.cos(y*.14))*np.sin(.46*y+z*.13)+np.sin(x*1.12+z*.66)*np.cos(y*.74)
    grain=grain*.46+noise*.54
    tone=np.cos(x*.06+y*.1)+np.sin(x*.087-z*.18)*np.sin(.15*y)
    color*=1+(grain*.067+tone*.028)[:,None]
    def gauss(X,Y,w,h):return np.exp(-((np.abs(x)-X)/w)**2-((y-Y)/h)**2)*skin
    blush=gauss(48,127,25,17)+gauss(0,114,15,12)*.72
    sockets=gauss(34,156,22,12)
    freckles=(noise>1.18)*gauss(38,134,42,13)
    color+=blush[:,None]*[12,-14,-9]+sockets[:,None]*[-57,-54,-43]+freckles[:,None]*[-41,-35,-32]
    color+=gauss(0,93,15,6)[:,None]*[-12,-38,-33]+gauss(0,78,18,4)[:,None]*[-22,-23,-16]
    color+=gauss(8,108,5,3)[:,None]*[-62,-49,-38]+gauss(0,154,8,26)[:,None]*[12,11,8]
    color+=hair[:,None]*np.sin(x*2+z*.77+y*.3)[:,None]*[9,7,5]
    weave=np.cos(3.2*y)*np.sin(2.4*(x+z))
    color+=cloth[:,None]*(weave*7+grain*5)[:,None]
    # Slitage på de kupiga partierna och dämpad ocklusion i lädrets skarvar.
    shade=(d['shade'][i[t]]*w).sum(1)/200
    color+=np.clip((shade-1)*65,-16,26)[:,None]*hide[:,None]
    scale=np.where(skin,.41,np.where(hide,.85,.67))
    fine=norm(n*(1-scale[:,None])+fine*scale[:,None])
    bump=np.where(skin,.022,np.where(cloth,.12,.081))
    tangent=norm(np.stack([(fine*U).sum(1)+grain*bump,(fine*V).sum(1)+noise*bump,(fine*n).sum(1)],axis=-1))
    rough=np.array([.56,.52,.76,.83,.49,.59,.56,.64,.34,.33])[region]+grain*.052
    metal=np.where((region>=8)|cuff,.78,.0)
    ao=np.clip(.93+.71*(shade-1)-sockets*.21,.38,1.)
    base[yy,xx]=np.clip(color,0,255)
    nor[yy,xx]=np.clip((tangent+1)*127.5,0,255)
    arm[yy,xx]=np.clip(np.c_[ao,rough,metal]*255,0,255)
# Fyll även marginalen runt varje UV-ö så att sömmarna inte blir svarta.
indices=distance_transform_edt(ids<0,return_distances=False,return_indices=True)
for name,data in [('hide',base),('relief',nor),('finish',arm)]:
    path=dest/(name+'.png')
    Image.fromarray(data[tuple(indices)]).save(path)
    subprocess.run(['basisu','-ktx2','-uastc','-uastc_level','0','-mipmap','-max_threads','5','-file',str(path),'-output_file',str(dest/(name+'.ktx2'))]+(['-linear'] if name!='hide' else []),check=True)
