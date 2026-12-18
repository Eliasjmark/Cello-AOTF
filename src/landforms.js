// Eroderade berg. Tvärsnitten delar hörn så att raviner fortsätter över flera lager.
import * as T from 'three';
export function massif(B,x,y,z,r,h,mat,seed=1,steep=false){
  const n=steep?112:64,m=steep?36:20;
  const g=new T.PlaneGeometry(1,1,n,m),p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<=n;i++){
    const a=2*Math.PI*i/n, c=Math.cos(a),s=Math.sin(a);
    for(let j=0;j<=m;j++){
      const t=j/m,k=i+j*(n+1),q=a+.14*t+.03*Math.sin(13*t+seed);
      const rib=Math.abs(Math.sin(q*7+seed+Math.cos(5*q)))+.55*Math.abs(Math.sin(16*q+seed+3*t))+.24*Math.cos(32*q-8*t);
      const fade=steep?Math.min(1,t*3):1;
      const rad=r*(1-t**1.55)**.78*(1+fade*(.21*(rib-1)+.14*Math.sin(q*3+seed)+.04*Math.sin(42*t+Math.cos(q*4))));
      const peak=h*(t-.047+Math.sin(Math.PI*t)*(.12*Math.sin(5*q)+.07*rib+.015*Math.cos(20*a)));
      const X=rad*c+r*.14*t*Math.sin(seed),Z=rad*s*.93;
      p.setXYZ(k,X,peak,Z);uv.setXY(k,i/n*r,peak/5);
    }
  }
  g.computeVertexNormals();
  const rock=new T.Mesh(g,mat);rock.position.set(x,y,z);B.add(rock);return rock;
}

// Grövre spant och brustna bord. Lastluckan lämnas öppen mot kistan.
export function ship(B,g,M,SM){
  function beam(a,b,w,d,mat=M.woodDark){
    const from=new T.Vector3(...a),to=new T.Vector3(...b),dir=to.clone().sub(from);
    const mesh=new T.Mesh(new T.BoxGeometry(w,d,dir.length()+.045),mat);
    mesh.position.copy(from.lerp(to,.5));mesh.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir.normalize());g.add(mesh);
  }
  const point=(i,j,s)=>[s*(.28+2.03*Math.sin(j*.24))*(1-.91*Math.pow(i/7,4)),.1+.36*j+.63*(i/7)**4,i*.95];
  for(const s of [-1,1]){
    for(let i=-7;i<7;i++){
      for(let j=0;j<8;j++){
        if(j>2&&i*s>-5&&i*s<0&&j>3+Math.sin(i*3))continue;
        beam(point(i,j,s),point(i+1,j,s),.13,.345,j===7?M.woodDark:SM.hull);
      }
      for(let j=0;j<8;j+=2){
        const edge=k=>point(i,k,s).map((v,n)=>n===0?v*.91:v);
        if(i%2===0)beam(edge(j),edge(j+2),.2,.19);
      }
    }
    beam([0,8.85,1.5],[1.98*s,2.4,-2],.036,.036);
    beam([0,8.85,1.5],[.85*s,2.8,5.9],.036,.036);
    beam([0,7,-4],[1.2*s,2.95,-5],.036,.036);
  }
  beam([0,0,-6],[0,0,6],.44,.44);
  beam([0,0,-4],[.55,7,-4],.26,.26);
  beam([-3,8.47,1.5],[3,8.47,1.5],.15,.15);
  for(let i=0;i<5;i++){
    const cloth=new T.PlaneGeometry(1.055,3.8,6,11),p=cloth.attributes.position;
    for(let k=0;k<p.count;k++){
      const t=k/77, u=p.getX(k);
      p.setXYZ(k,u+.2*t,p.getY(k)+t**5*(.7*Math.sin(i*8)+.4*Math.cos(u*7+i)+.18*Math.sin(k*17)),.53*Math.sin(Math.PI*t)+.18*Math.sin(6*u+i)*t);
    }
    cloth.computeVertexNormals();B.put(g,new T.Mesh(cloth,SM.sail),(i-2)*1.04,6.48,1.5);
    B.put(g,new T.Mesh(new T.CylinderGeometry(.39,.39,1.05,12),M.wood),.48*Math.sin(i),1.25,i-1).rotation.x=.48*i;
  }
}
