// Huvud, kraftigare käke för vuxna och ansiktsrörelser på de ledade byborna.
import * as THREE from 'three';
export function face(head,M,o){
  const hood=o.hairStyle==='hood', long=o.hairStyle==='long';
  const w=o.beard?.18:long?.153:.164;
  const ball=(parent,m,x,y,z,rx,ry,rz)=>{
    const g=new THREE.SphereGeometry(1,14,10);
    g.scale(rx,ry,rz);
    const part=new THREE.Mesh(g,m);
    part.position.set(x,y,z);
    parent.add(part);
    return part;
  };
  M.skin.flatShading=false;M.skin.roughness=.66;
  M.hair.flatShading=false;
  const skull=ball(head,M.skin,0,.224,0,w,.214,.174);
  const pos=skull.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),z=pos.getZ(i),x=pos.getX(i);
    if(y<-.04){pos.setX(i,x*(1+(y+.04)*1.75));pos.setZ(i,z-y*.32);}
    if(z>.05)pos.setZ(i,pos.getZ(i)+.026*(1-Math.exp(-x*x*160))-.012*Math.exp(-y*y*750));
  }
  skull.geometry.computeVertexNormals();
  const browMat=new THREE.MeshStandardMaterial({color:o.hair||0x382119});
  const hoodMat=hood?new THREE.MeshStandardMaterial({color:o.hood||0x34405a,roughness:.94}):M.hair;
  const eyes=[],brows=[];
  for(const sign of [-1,1]){
    ball(head,M.skin,w*sign,.214,-.004,.026,.046,.026);
    const eye=new THREE.Group();
    eye.position.set(sign*.066,.23,.157);
    eye.rotation.y=sign*.23;
    head.add(eye);
    ball(eye,M.white,0,0,0,.039,.017,.013);
    ball(eye,M.eye,0,0,.009,.015,.016,.009);
    ball(eye,M.white,-.004,.006,.017,.0033,.0033,.002);
    eyes.push(eye);
    const brow=ball(head,browMat,sign*.066,.268,.163,.047,.009,.009);
    brow.rotation.y=sign*.32;
    brow.userData.solo=true;
    brows.push(brow);
    if(o.hairStyle!=='bald'){
      for(let j=0;j<6;j++){
        const lock=ball(head,M.hair,sign*(w-.027+j*.003),.325-j*.008,.061-j*.031,.035,.086+j*.009,.077);
        lock.rotation.x=.22+j*.04;
      }
    }
    if(hood||long){
      const lock=ball(head,hoodMat,sign*(w+.023),.21,-.019,hood?.066:.044,.256,.18);
      lock.rotation.z=sign*.095;
    }
  }
  ball(head,M.skin,0,.2,.17,.019,.052,.025);
  ball(head,M.skin,0,.167,.187,.024,.016,.019);
  const lip=ball(head,M.lip,0,.123,.173,.04,.008,.01);
  lip.userData.solo=true;
  if(o.hairStyle!=='bald'){
    ball(head,hoodMat,0,.384,-.018,w+.046,hood?.144:.096,.218);
    ball(head,hoodMat,0,.24,-.113,w+.04,long?.405:.203,.138);
    if(o.hairStyle==='bun')ball(head,M.hair,0,.4,-.23,.103,.105,.1);
    if(hood){
      const hoodEdge=new THREE.Mesh(new THREE.TorusGeometry(.181,.01,6,36,Math.PI),M.extra);
      hoodEdge.position.set(0,.255,.161);
      hoodEdge.scale.y=.8;
      head.add(hoodEdge);
    }
  }
  return (time,emotion,speaking)=>{
    const blink=1-.96*Math.pow(Math.max(0,Math.sin(time*1.63)),260);
    eyes.forEach(e=>e.scale.y=blink*(emotion==='hurt'?.63:emotion==='lie'?.08:1));
    brows.forEach((b,i)=>b.rotation.z=(i?1:-1)*(emotion==='hurt'?-.34:speaking?-.16+.12*Math.sin(time*4):-.075));
    lip.scale.y=speaking?1+1.4*Math.abs(Math.sin(time*11)*Math.cos(time*4.8)):1;
    lip.position.y=.124-(lip.scale.y-1)*.005;
  };
}
