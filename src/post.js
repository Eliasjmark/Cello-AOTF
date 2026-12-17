// Linjärt scenljus → glöd i kvartsupplösning → djup, optik, ACES och sRGB.
import * as THREE from 'three';
const vertexShader=`
varying vec2 v;
void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}
`;
const glow=`
varying vec2 v;
uniform sampler2D source;
uniform vec2 px;
void main(){
  vec3 c=vec3(0.);
  for(int j=0;j<4;j++) {
    vec2 shift=vec2(float(j%2)-.5,float(j/2)-.5);
    vec3 b=texture2D(source,v+shift*px*2.).rgb;
    c+=min(b,vec3(10.))*smoothstep(.72,2.,max(b.r,max(b.b,b.g)));
  }
  gl_FragColor=vec4(.25*c,1.);
}
`;
const finish=`
#include <packing>
varying vec2 v;
uniform sampler2D source,depthTex,glowTex;
uniform vec2 px,lightUV,velocity;
uniform float zNear,zFar,aspect,proj,focus,shafts,clock,under,bloom;
uniform bool ao,ink,retro;
uniform vec3 tint;
float depthAt(vec2 p){return -perspectiveDepthToViewZ(texture2D(depthTex,p).r,zNear,zFar);}
vec3 sampleAt(vec2 p){return texture2D(source,p).rgb;}
float luma(vec3 x){return dot(sqrt(max(x,vec3(0.))),vec3(.299,.587,.114));}
// Kantens lokala riktning, med gräns för hur långt filtret får gå.
vec3 fxaa(vec3 c) {
  float a=luma(sampleAt(v-px)),b=luma(sampleAt(v+vec2(px.x,-px.y)));
  float d=luma(sampleAt(v+vec2(-px.x,px.y))),e=luma(sampleAt(v+px));
  float hi=max(luma(c),max(max(a,b),max(d,e))),lo=min(luma(c),min(min(a,b),min(d,e)));
  if(hi-lo<max(.025,.11*hi)) return c;
  vec2 slope=vec2(d+e-a-b,a+d-b-e);
  vec2 dir=clamp(slope/(min(abs(slope.x),abs(slope.y))+.03125*(a+b+d+e)+.008),-6.,6.)*px;
  vec3 inner=(sampleAt(v-dir/6.)+sampleAt(v+dir/6.))*.5;
  vec3 outer=inner*.5+.25*(sampleAt(v-.5*dir)+sampleAt(v+.5*dir));
  return luma(outer)<lo||luma(outer)>hi?inner:outer;
}
vec3 pointAt(vec2 p,float z){return vec3((p*2.-1.)*vec2(aspect,1.)/proj,-1.)*z;}
void main(){
  float z=depthAt(v);
  vec3 c=sampleAt(v);
  vec2 q=v-.5;
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  if(!retro) {
    c=fxaa(c);
    float coc=focus>0.?min(6.,abs(1.-focus/max(z,.1))*4.):0.;
    if(coc>1.||length(velocity)>.0005){
      vec3 sum=c; float wt=1.;
      for(int i=0;i<8;i++){
        float x=float(i)/7.;
        vec2 p=v+(x-.5)*velocity+vec2(cos(x*16.8),sin(x*16.8))*sqrt(x)*coc*px;
        float k=step(z*.85,depthAt(p));
        sum+=sampleAt(p)*k;wt+=k;
      }
      c=sum/wt;
    }
  }
  vec3 p0=pointAt(v,z);
  vec3 n=normalize(cross(dFdx(p0),dFdy(p0)));
  if(ao&&z<70.){
    float occ=0.;
    vec2 unit=vec2(cos(noise*6.28),sin(noise*6.28));
    for(int i=0;i<12;i++){
      unit=mat2(-.737,.676,-.676,-.737)*unit;
      float radius=(float(i)+1.)/12.;
      vec2 s=v+unit*px*clamp(.42*proj/z/px.y,3.,48.)*radius;
      vec3 delta=pointAt(s,depthAt(s))-p0;
      float len=length(delta);
      occ+=max(0.,dot(delta,n)-.012)/max(.001,len)*(1.-smoothstep(.1,1.15,len));
    }
    c*=1.-min(.56,occ*.18)*(1.-smoothstep(30.,70.,z));
  }
  if(ink){
    vec2 off=vec2(px.x,0.);
    float next=max(max(depthAt(v+off),depthAt(v-off)),max(depthAt(v+px-off),depthAt(v-px+off)));
    c*=1.-.72*smoothstep(.03,.13,(next-z)/z)*(1.-smoothstep(45.,115.,z));
  }
  if(!retro){
    vec3 halo=texture2D(glowTex,v).rgb*.2;
    for(int i=0;i<8;i++){
      float a=float(i)*2.39996;
      halo+=texture2D(glowTex,v+vec2(cos(a),sin(a))*px*(4.+float(i)*2.3)).rgb*.1;
    }
    c+=halo*bloom;
    if(shafts>.0){
      vec2 dir=lightUV-v;
      float vis=0.;
      for(int i=0;i<12;i++){
        vec2 t=v+dir*(float(i)+noise)*.051;
        vis+=smoothstep(90.,400.,depthAt(t));
      }
      c+=tint*shafts*(vis/12.)*exp(-3.2*length(dir))*smoothstep(0.,22.,z);
    }
    if(under>0.){
      float a=v.x+v.y*.23;
      float rays=pow(.5+.5*sin(a*43.+sin(clock*.47+a*21.)*2.),4.);
      c=c*vec3(.52,.88,.98)+vec3(.014,.16,.22)*(.32+.45*rays)*v.y*smoothstep(.1,12.,z);
    }
    vec2 edge=q*px*dot(q,q)*1.6;
    c.r=mix(c.r,sampleAt(v+edge).r,.21);
    c.b=mix(c.b,sampleAt(v-edge).b,.21);
  }
  c*=1.-.32*smoothstep(.08,.57,dot(q,q));
  gl_FragColor=vec4(max(c,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(noise-.5)*.009;
}
`;

export class Post {
  constructor(r) {
    this.renderer=r;
    const type=r.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.rt=new THREE.WebGLRenderTarget(1,1,{type});
    this.rt.depthTexture=new THREE.DepthTexture(1,1);
    this.small=new THREE.WebGLRenderTarget(1,1,{type,depthBuffer:false});
    this.scene=new THREE.Scene();
    this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const vec=()=>new THREE.Vector2();
    this.values={source:this.rt.texture,depthTex:this.rt.depthTexture,glowTex:this.small.texture,
      px:vec(),lightUV:vec(),velocity:vec(),tint:new THREE.Color(),under:0,focus:0,shafts:0,
      zNear:0,zFar:1,aspect:1,proj:1,clock:0,bloom:0,retro:false,ao:true,ink:false};
    const uniforms=Object.fromEntries(Object.entries(this.values).map(([k,value])=>[k,{value}]));
    const pass=fragmentShader=>new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthWrite:false,depthTest:false});
    this.filter=pass(glow);
    this.mat=pass(finish);
    this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.mat);
    this.quad.frustumCulled=false;
    this.scene.add(this.quad);
    this.size=vec();
    this.prev=new THREE.Vector3();
    this.dir=new THREE.Vector3();
  }
  render(scene,camera,opt={}) {
    const r=this.renderer,s=this.settings||{},a=this.values;
    r.getDrawingBufferSize(this.size);
    const w=this.size.x,h=this.size.y;
    this.rt.setSize(w,h);
    this.small.setSize(Math.max(1,w>>2),Math.max(1,h>>2));
    a.px.set(1/w,1/h);
    a.zNear=camera.near; a.zFar=camera.far;
    a.aspect=camera.aspect; a.proj=camera.projectionMatrix.elements[5];
    a.retro=!!opt.pixel; a.ao=!!s.ao&&!a.retro; a.ink=!!s.outlines&&!opt.title;
    a.focus=camera.userData.focus||0;
    a.clock=this.time||0;
    a.under=opt.title?0:+!!this.under;
    a.bloom=opt.title?.28:.34;
    a.shafts=0;
    camera.getWorldDirection(this.dir);
    a.velocity.set(0,0);
    if(s.blur&&this.prev.distanceTo(this.dir)<.14){
      const diff=this.prev.sub(this.dir).applyQuaternion(camera.quaternion.clone().invert());
      a.velocity.set(diff.x/a.aspect,diff.y).multiplyScalar(.42).clampLength(0,.026);
    }
    this.prev.copy(this.dir);
    if(!opt.title&&s.volume&&this.sun&&this.dir.dot(this.sun)>.4){
      const p=this.sun.clone().add(camera.position).project(camera);
      a.lightUV.set(.5+.5*p.x,.5+.5*p.y);
      a.shafts=this.power;
    }
    for(const k in a)this.mat.uniforms[k].value=a[k];
    r.toneMappingExposure=opt.title?1.05:this.exposure||1;
    r.setRenderTarget(this.rt);
    r.render(scene,camera);
    if(!a.retro){
      this.quad.material=this.filter;
      r.setRenderTarget(this.small);
      r.render(this.scene,this.cam);
    }
    this.quad.material=this.mat;
    r.setRenderTarget(null);
    r.render(this.scene,this.cam);
  }
}
