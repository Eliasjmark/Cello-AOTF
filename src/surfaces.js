// Kartorna delas av hela världen. Geometrin, skärbara tuvor och kollisionsytorna är oberoende av laddningen.
import * as THREE from 'three';

const library = new Map(), loader = new THREE.TextureLoader();
function photo(name, srgb = true) {
  if (!library.has(name)) library.set(name, loader.loadAsync('art/' + name + '.jpg').then(t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }));
  return library.get(name);
}

const sets = {
  aerial_grass_rock: ['grass'],
  aerial_sand: ['sand','sandRock'],
  snow_field_aerial: ['snow','snowFlat'],
  rock_boulder_dry: ['rock','rockTop','cliff'],
  rough_wood: ['wood','woodDark','floor','barn'],
  forrest_ground_01: ['dirt'],
  grey_plaster: ['plaster'],
  stone_wall: ['brick','cobble'],
  roof_tiles_14: ['thatch','roofBrown','roofGreen','roofRed','roofBlue'],
};
const ground = ['grass','sand','snow','rockTop'];
const assigned = new WeakMap(), dry = new Map(), pending = new Map();
const maps = id => Promise.all(['Diffuse','nor_gl','arm'].map(k => photo(id+'-'+k,k==='Diffuse')));
export function prepare(M) {
  for (const [id,keys] of Object.entries(sets)) for (const key of keys) assigned.set(M[key],{id,key});
  for (const key of ['iron','ironWall','ironFloor','gold','copper','goldPlate']) {
    M[key].metalness = .78;
    M[key].roughness = key.startsWith('iron') ? .46 : .28;
  }
  M.window.color.multiplyScalar(2.5);
  M.lamp.color.multiplyScalar(3);
  M.glow.color.multiplyScalar(3.5);
  M.thatch.map=M.roofBrown.map;
  M.thatch.color.setRGB(1.68,1.45,1.22);
  for(const key of ['ironFloor','ironWall']){M[key].color.setRGB(2.42,2.51,2.64);M[key].metalness=.48;M[key].roughness=.61;}
  M.wood.color.set(0xd4ad89);
  M.plaster.color.set(0xffeed9).multiplyScalar(1.45);
  M.grass.color.set(0xb3ce8b);
  M.sand.color.set(0xffdfaa);
  M.snow.color.set(0xd5e9ff);
}

// Två skalor bryter upp upprepningen på stora ytor. Jord och sten kommer fram i sänkor och branter.
function terrain(m,key,dirt,rock) {
  m.customProgramCacheKey = () => 'terrain-'+key;
  m.onBeforeCompile = sh => {
    sh.uniforms.soil = {value:dirt};
    sh.uniforms.rock = {value:rock};
    sh.vertexShader = 'varying float slope;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n slope=1.0-abs(normal.y);');
    sh.fragmentShader = 'uniform sampler2D soil,rock; varying float slope;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
      vec2 p = vMapUv;
      vec3 fine = texture2D(map,p).rgb;
      vec3 broad = texture2D(map,mat2(.137,.078,-.078,.137)*p).rgb;
      float farMix = smoothstep(7.,58.,length(vViewPosition));
      vec3 stone = texture2D(rock,p*.75).rgb;
      vec3 baseGround = mix(fine,broad,.16+.52*farMix);
      ${key==='grass' ? `
        float patchWeight = .48+.19*sin(p.x*1.78+p.y)+.22*cos(p.y*2.6-p.x)+.16*sin(p.y*5.7+p.x*4.);
        baseGround=mix(baseGround,texture2D(soil,p*1.45).rgb*vec3(1.9,1.3,1.),smoothstep(.59,.91,patchWeight-broad.g*.5));
      ` : ''}
      diffuseColor.rgb=mix(diffuseColor.rgb*baseGround,stone,smoothstep(.04,.31,slope));`);
  };
}
async function loadSurface(m,{id,key}) {
  const [albedo,normal,arm] = await maps(id);
  if (ground.includes(key)) {
    const [soil,rock] = await Promise.all([photo('forrest_ground_01-Diffuse'),photo('rock_boulder_dry-Diffuse')]);
    terrain(m,key,soil,rock);
  }
  Object.assign(m,{map:albedo,normalMap:normal,roughnessMap:arm,metalnessMap:arm,aoMap:arm,aoMapIntensity:.78,metalness:1});
  m.normalScale.setScalar(key==='snow' ? .55 : .86);
  dry.set(m,1);
  m.needsUpdate = true;
}

export function streamArea(root) {
  const used = new Set();
  root.traverse(o => {
    if (assigned.has(o.material)) used.add(o.material);
  });
  return Promise.all([...used].map(m => {
    if (!pending.has(m)) pending.set(m,loadSurface(m,assigned.get(m)).catch(e => {
      pending.delete(m);
      console.warn('Material fallback',e);
    }));
    return pending.get(m);
  }));
}

export function wetness(k) {
  for (const [m,r] of dry) m.roughness=r*(1-.64*k);
}

export async function atmosphere(renderer) {
  const [clear,storm] = await Promise.all(['kloppenheim_06_puresky','overcast_soil_puresky'].map(id=>photo(id)));
  // Liten förfiltrerad spegelhimmel. Använd samma panoraman som himmelsvalvet, med ljusare sol i reflexen.
  const generator = new THREE.PMREMGenerator(renderer);
  const bake = t => {
    const c=document.createElement('canvas');
    c.width=512; c.height=256;
    const ctx=c.getContext('2d');
    ctx.drawImage(t.image,0,0,512,256);
    const pixels=ctx.getImageData(0,0,512,256).data;
    const data=new Uint16Array(pixels.length);
    for(let i=0;i<data.length;i++) {
      const v=pixels[i]/255;
      data[i]=THREE.DataUtils.toHalfFloat(i%4===3 ? 1 : v**2.2+v**18*3);
    }
    const hdr=new THREE.DataTexture(data,512,256,THREE.RGBAFormat,THREE.HalfFloatType);
    hdr.mapping=THREE.EquirectangularReflectionMapping;
    hdr.flipY=true;
    hdr.needsUpdate=true;
    const env=generator.fromEquirectangular(hdr);
    hdr.dispose();
    return env.texture;
  };
  const day=bake(clear), grey=bake(storm);
  generator.dispose();
  return {clear,storm,day,grey};
}

// Relief och glans följer skulpturens egna färgregioner, även i en pose med böjda armar.
export function portrait(m, scale=1) {
  m.customProgramCacheKey=()=> 'portrait-'+scale;
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 restPos;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrestPos=position*'+scale.toFixed(3)+';');
    sh.fragmentShader='varying vec3 restPos;\n'+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 dye=diffuseColor.rgb;
        float skin=smoothstep(.25,.55,dye.r)*smoothstep(.028,.12,dye.r-dye.g);
        float steel=smoothstep(.06,.19,dye.b)*smoothstep(.962,1.05,dye.b/max(.001,dye.r));
        float hide=(1.-skin)*smoothstep(.008,.09,dye.r-dye.b);
        vec2 st=(restPos.xy+restPos.z*vec2(.31,.43))*5.;
        float grain=fract(52.982*fract(dot(floor(st*1.8),vec2(.06711,.005837))));
        float thread=sin(st.x*2.)*cos(st.y*2.);
        float pattern=mix(thread*.45,grain*2.-1.,max(hide,skin))*(1.-steel*.95);
        diffuseColor.rgb*=mix(vec3(.82,.85,.98),vec3(1.03,.86,.72),skin+hide)* (1.+pattern*.18*(1.-skin*.7));
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(.77-.31*hide-.50*steel+.14*pattern,.16,.94);`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        metalnessFactor=clamp(.06+steel*.84+hide*.19,0.,.94);`);
  };
  return m;
}
