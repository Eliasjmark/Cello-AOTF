// Två korsade, genomskinliga eldskikt. Bruset stiger medan lågornas bas stannar i härden.
import * as THREE from 'three';
export function flameSheet(time) {
  return new THREE.ShaderMaterial({
    uniforms:{time},transparent:true,side:THREE.DoubleSide,forceSinglePass:true,
    depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
    varying vec2 st;
    varying float seed;
    void main(){
      seed=dot(modelMatrix[3].xz,vec2(.31,.77));
      st=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    varying vec2 st;
    varying float seed;
    uniform float time;
    float hash(vec2 p){return fract(sin(dot(p,vec2(123.1,45.77)))*4375.3);}
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      float y=st.y;
      vec2 uv=vec2(st.x*6.+seed,y*3.-time*2.7);
      float n=.66*noise(uv)+.28*noise(uv*2.4)+.16*noise(uv*5.);
      float x=abs(st.x-.5+.13*y*sin(uv.y+seed+y*5.))*2.;
      float hot=1.-x*x-.92*y+(n-.55)*1.45-.27;
      float alpha=smoothstep(.01,.29,hot)*(1.-smoothstep(.72,1.,y))*smoothstep(0.,.12,y)*(1.-smoothstep(.76,1.,x));
      vec3 c=mix(vec3(2.4,.15,.008),vec3(5.,2.15,.24),smoothstep(.19,1.,hot));
      gl_FragColor=vec4(c,alpha*.67);
    }`
  });
}
