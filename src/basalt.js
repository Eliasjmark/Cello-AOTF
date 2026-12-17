import * as THREE from 'three';
// Rundslipade block med oregelbundna brottytor. Samma punkter på två sidor får samma förskjutning.
export function basalt(w,h,d) {
  const geo=new THREE.IcosahedronGeometry(1,3);
  const p=geo.attributes.position;
  const shape=x=>Math.sign(x)*Math.pow(Math.abs(x),.69);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r=.518+.046*Math.sin(13*x+y*4)*Math.cos(6*y-7*z)+.028*Math.cos(21*z-8*x);
    p.setXYZ(i,shape(x)*w*r,shape(y)*h*r,shape(z)*d*r);
  }
  geo.computeVertexNormals();
  return geo;
}
export function fissures(m,scale=2.15,ember=null){
  m.customProgramCacheKey=()=>'lava-'+scale;
  m.onBeforeCompile=sh=>{
    sh.uniforms.emberTint={value:ember||new THREE.Color(1,.115,.006)};
    sh.vertexShader='varying vec3 rockPos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrockPos=position;');
    sh.fragmentShader=`varying vec3 rockPos;
      uniform vec3 emberTint;
      vec3 cell(vec3 p){
        p=fract(p*vec3(.1031,.11369,.13787));
        p+=dot(p,p.yzx+19.19);
        return fract((p.xxy+p.yxx)*p.zyx);
      }\n`+sh.fragmentShader.replace('#include <emissivemap_fragment>',`
        vec3 p=rockPos*${scale.toFixed(2)}+.1*sin(rockPos.zxy*14.)+.035*sin(rockPos.yzx*35.);
        vec3 base=floor(p);
        float a=10.,b=10.;
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
          vec3 q=base+vec3(float(x),float(y),float(z));
          vec3 v=q+.14+.72*cell(q)-p;
          float d=dot(v,v);
          b=min(b,max(d,a));a=min(a,d);
        }
        float heat=.5+.5*sin(p.z*1.5+p.y+cos(p.x*3.1));
        float vein=(1.-smoothstep(.0,.032,b-a))*smoothstep(.2,.8,heat);
        totalEmissiveRadiance+=3.9*emberTint*(vein+.17*exp(-9.*(b-a))*heat);
        diffuseColor.rgb*=.46+min(.87,(b-a)*2.);
      `);
  };
}
