// Samma skelett och atlaser används i titelbilden, i världen och i mellansekvenserna.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
let template;
export async function loadSculpture(renderer){
  const textures=new KTX2Loader().setTranscoderPath('lib/three/addons/libs/basis/').setWorkerLimit(2).detectSupport(renderer);
  try{
    // Delarna bildar tillsammans den ursprungliga GLB-filen, utan omkodning.
    const parts=await Promise.all(Array.from({length:5},async (_,i)=>{
      const res=await fetch('models/cello.glb.part0'+i);
      if(!res.ok)throw Error('Missing model part '+i);
      return res.arrayBuffer();
    }));
    const data=await new Blob(parts).arrayBuffer();
    const glb=await new GLTFLoader().setKTX2Loader(textures).setMeshoptDecoder(MeshoptDecoder).parseAsync(data,'models/');
    template=glb.scene;
    await MeshoptSimplifier.ready;
  }catch(error){console.warn('Hero fallback',error);}
  finally{textures.dispose();}
}
export function sculpture(){
  if(!template)return null;
  const scene=clone(template),mesh=scene.getObjectByName('Cello');
  const bones=Object.fromEntries(mesh.skeleton.bones.map(b=>[b.name,b]));
  mesh.geometry=mesh.geometry.clone();
  mesh.frustumCulled=false;
  const m=mesh.material=mesh.material.clone();
  const dark={value:0},gust={value:0},phase={value:0};
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{dark,gust,phase});
    sh.vertexShader='uniform float gust,phase;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float hem=1.-smoothstep(.555,.925,position.y);
      transformed.z+=hem*gust*(.014*sin(phase*9.+position.x*27.)-.017);
      transformed.x+=hem*.008*gust*sin(phase*7.+position.z*16.);
    `);
    sh.fragmentShader='uniform float dark;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      if(diffuseColor.b>diffuseColor.r) diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.44,.49),dark);
    `).replace('#include <opaque_fragment>',`
      float skinMask=smoothstep(.35,.52,diffuseColor.r)*smoothstep(.13,.21,diffuseColor.g);
      float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      outgoingLight+=skinMask*(.024+.12*rim*rim)*vec3(1.,.254,.127);
      #include <opaque_fragment>`);
  };
  for(const b of mesh.skeleton.bones)b.quaternion.identity();
  return {mesh,bones,recolor:kind=>{dark.value=+(kind==='vengeful')},wind:(t,s)=>{phase.value=t;gust.value=s;}};
}

// Behåll samma UV-sömmar, ben och attribut. Bara triangellistan växlar med avståndet.
let coarse;
export function distances(sk,face){
  const g=sk.mesh.geometry,full=g.index;
  if(!sk.wind||!MeshoptSimplifier.supported)return ()=>{};
  coarse??=[.57,.31].map(f=>{
    const [indices]=MeshoptSimplifier.simplify(new Uint32Array(full.array),g.attributes.position.array,3,3*Math.floor(f*full.count/3),.028);
    return new THREE.BufferAttribute(new full.array.constructor(indices),1);
  });
  const levels=[full,...coarse];
  const strands=face.children.filter(o=>o.userData.solo&&o.isMesh);
  let prev=0;
  return (d,q)=>{
    const a=q===0?2.1:q===1?3.5:5.8,b=q===0?4.1:10;
    const k=d>b+(prev===2?-.4:.4)?2:d>a+(prev>0?-.2:.2)?1:0;
    if(prev!==k){g.setIndex(levels[k]);prev=k;}
    for(const o of strands)o.visible=k<2;
  };
}
