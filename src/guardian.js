// Fyra frivilliga motståndare följer spelets vanliga regler för träff, parering och död.
import * as T from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {fissures} from './basalt.js';
import {form,fleece} from './anatomy.js';

const reef=new Map();
function shark(n){
  if(!reef.has(n))reef.set(n,(async()=>{
    const r=await fetch('models/reef-'+n+'.json');
    if(!r.ok)throw Error('Missing reef model');
    const data=await r.json();await MeshoptDecoder.ready;
    function decode([count,src],stride,mode){
      const out=new Uint8Array(count*stride);
      MeshoptDecoder.decodeGltfBuffer(out,count,stride,Uint8Array.from(atob(src),c=>c.charCodeAt(0)),mode);
      return out;
    }
    const v=decode(data.vertices,16,'ATTRIBUTES'),indices=decode(data.indices,4,'TRIANGLES');
    const p=[],norm=[],col=[],int=new Int16Array(v.buffer),signed=new Int8Array(v.buffer),color=new T.Color();
    for(let i=0;i<v.length;i+=16){
      for(let j=0;j<3;j++){p.push(int[i/2+j]/30000);norm.push(signed[i+6+j]/126);}
      color.setRGB(v[i+9]/255,v[i+10]/255,v[i+11]/255,T.SRGBColorSpace);col.push(color.r,color.g,color.b);
    }
    const g=new T.BufferGeometry();
    for(const [k,a] of Object.entries({position:p,normal:norm,color:col}))g.setAttribute(k,new T.Float32BufferAttribute(a,3));
    g.setIndex(new T.BufferAttribute(new Uint32Array(indices.buffer),1));return g;
  })());
  return reef.get(n);
}

export function guardian(e,index,area){
  const root=e.model.root,group=new T.Group(),limbs=[],rings=[];
  for(const child of root.children)child.visible=false;
  root.add(group);root.scale.setScalar(1);
  const surface=(color,emissive=0)=>new T.MeshStandardMaterial({color,roughness:.79,emissive});
  const hide=surface([0x564744,0xae6332,0x446482,0xe8dfce][index]);
  const dark=surface([0x28252b,0x59311b,0x203141,0x302a25][index]);
  const eye=surface(0xffbf55,index===3?0x301c14:0xff5106);
  function piece(p,m,x,y,z,w,h,d){
    const o=new T.Mesh(form(w,h,d,undefined,index===0?.092:.024),m);
    o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;
  }
  if(index===0){fissures(hide,3.8);fissures(dark,4.1);}
  if(index===1){
    for(let i=0;i<10;i++){
      const r=1.28-i*.043;
      const shell=piece(group,i%2?hide:dark,0,.03+i*.24,0,r,.59,r);
      rings.push(shell);
      piece(shell,hide,0,.12,-r*.49,.14,.67,.34).rotation.x=-.57;
    }
    const mouth=piece(rings.at(-1),dark,0,0,.32,1.08,1.12,.56);
    const ivory=surface(0xe4cc99);
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9;
      piece(mouth,ivory,Math.cos(a)*.39,Math.sin(a)*.39,.23,.095,.35,.15).rotation.z=a+Math.PI*.5;
    }
  }else if(index===3){
    const body=piece(group,hide,0,.96,0,1.28,1.42,2.1);
    fleece(body,4300,.13);
    const head=piece(group,hide,0,1.26,.98,.85,.85,.96);fleece(head,1000,.065);
    piece(head,hide,0,-.125,.48,.55,.44,.55);
    piece(head,dark,0,-.05,.7,.25,.16,.13);
    for(const side of [-1,1]){
      piece(head,hide,.32*side,.36,0,.24,.31,.22);
      piece(head,dark,.228*side,.058,.427,.084,.085,.097);
      for(const end of [-1,1]){
        const limb=piece(group,hide,side*.38,.59,end*.65,.46,1.05,.52);
        piece(limb,hide,0,-.46,.11,.44,.28,.62);
        fleece(limb,425,.085);limbs.push(limb);
      }
    }
  }else{
    const chest=piece(group,hide,0,1.61,0,1.6,1.41,.94);
    piece(chest,dark,0,.94,0,.78,.85,.78);
    for(const s of [-1,1]){
      piece(chest,eye,s*.15,1,.4,.21,.062,.1).rotation.z=s*.28;
      const arm=piece(chest,hide,s*.94,-.09,0,.59,1.12,.81);limbs.push(arm);
      piece(arm,dark,0,-.64,.16,.61,.8,.69);
      piece(group,dark,s*.38,.51,0,.68,1.04,.85);
      piece(group,dark,s*.39,.138,.11,.73,.32,1.13);
      for(let j=0;j<3;j++)piece(group,hide,s*(.17+.19*j),.126,.54,.24,.23,.36);
      piece(chest,hide,s*.29,1.08,.32,.54,.13,.31).rotation.z=s*.37;
      for(let j=0;j<6;j++)piece(arm,j%2?hide:dark,.066*s,.36-.16*j,.17,.74,.28,.84).rotation.z=s*.25;
      for(let i=0;i<5;i++)piece(chest,i===1?eye:dark,s*.37,.38-i*.18,.37,.77,.24,.29).rotation.z=s*.25;
    }
    if(index===2){
      area.loadReef=()=>area.recruit??=Promise.all([6400,34000].map(shark)).then(([lo,hi])=>{
        group.clear();limbs.length=0;
        const lod=new T.LOD(),m=new T.MeshStandardMaterial({vertexColors:true,roughness:.42});
        for(const [g,d] of [[hi,0],[lo,16]]){
          const mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;lod.addLevel(mesh,d,.11);
        }
        lod.scale.setScalar(2.62);group.add(lod);e.reefLoaded=true;
      }).catch(()=>{area.recruit=null;});
    }
  }
  e.animateGuardian=(phase,walk)=>{
    if(!walk&&e.state!=='dead')e.snapToGround(true);
    const hit=e.state==='strike'||e.state==='charge',warn=e.state==='windup'||e.state==='rear';
    group.rotation.x=e.state==='dead'?Math.min(1.49,e.st*2):hit?.21:warn?-.15:.021*Math.sin(phase);
    group.position.y=.045*Math.abs(Math.sin(phase))*walk;
    group.scale.y=1+.016*Math.sin(phase*1.6);
    hide.emissive.setHex(warn?0x873409:e.flash>0?0xad6244:0);
    limbs.forEach((v,i)=>v.rotation.x=hit?-.93:warn?-.36:Math.sin(phase)*walk*.51*[1,-1,-1,1][i]);
    rings.forEach((v,i)=>{v.position.x=i*.033*Math.sin(phase-i*.17);v.position.z=i*i*.004*(hit?3:1);});
  };
}
