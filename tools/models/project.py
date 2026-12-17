"""Skapa ett UV-nät och en riggad kropp från originalet. Kör från projektroten."""
import numpy as np, xatlas, hero, pickle,sys
from pathlib import Path
out=Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
d=hero.build(57800)['body']
m=d['mesh']
print(m,flush=True)
# Håll isär öarna på alla mipnivåer som används i närbild.
a=xatlas.Atlas()
a.add_mesh(np.array(m.vertices,'f'),np.array(m.faces,'u4'))
p=xatlas.PackOptions();p.resolution=2048;p.padding=7;p.bilinear=True;p.rotate_charts=True
c=xatlas.ChartOptions();c.max_iterations=2
a.generate(c,p)
i,tri,uv=a[0]
print(a.width,a.height,a.chart_count,len(i),flush=True)
with (out/'atlas.pkl').open('wb') as dest: pickle.dump((d,i,tri,uv),dest)
