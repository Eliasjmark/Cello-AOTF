// Exportera hud, skelett och atlaser som en glTF-fil med inbyggda KTX2-bilder.
import {MeshoptEncoder as encoder} from './meshopt_encoder.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
await encoder.ready;
const read=key=>readFileSync(join(process.argv[2],key));
const {nodes,lo,hi}=JSON.parse(read('desc.json'));
const req=['EXT_meshopt_compression','KHR_texture_basisu'];
const gltf={asset:{version:'2.0',generator:'Cello Atelier'},extensionsUsed:req,extensionsRequired:req,
  scene:0,scenes:[{nodes:[0,nodes.length]}],nodes,accessors:[],bufferViews:[],buffers:[],images:[],textures:[]};
let size=0,raw=0;
const chunks=[], align=x=>(x+3)&~3;
function append(buf){
  const offset=size;
  chunks.push(buf,Buffer.alloc(align(buf.length)-buf.length));size+=align(buf.length);return offset;
}
function attr(name,type,stride,componentType=5126,extra={}){
  const data=read(name),count=data.length/stride,mode=name==='idx'?'TRIANGLES':'ATTRIBUTES';
  const enc=encoder.encodeGltfBuffer(data,count,stride,mode);
  const c={buffer:0,byteOffset:append(enc),byteLength:enc.length,count,byteStride:stride,mode};
  const v={buffer:1,byteOffset:raw,byteLength:data.length,extensions:{EXT_meshopt_compression:c}};
  if(name!=='idx'&&name!=='bind')v.byteStride=stride;
  raw+=align(data.length);
  const bufferView=gltf.bufferViews.push(v)-1;
  return gltf.accessors.push({bufferView,type,count,componentType,...extra})-1;
}
const attributes={POSITION:attr('p','VEC3',12,5126,{min:lo,max:hi}),NORMAL:attr('n','VEC3',12),
  TANGENT:attr('t','VEC4',16),TEXCOORD_0:attr('uv','VEC2',8),JOINTS_0:attr('j','VEC4',4,5121),
  WEIGHTS_0:attr('w','VEC4',4,5121,{normalized:true})};
const indices=attr('idx','SCALAR',2,5123);
gltf.meshes=[{primitives:[{attributes,indices,material:0}]}];
gltf.skins=[{joints:nodes.map((_,i)=>i),skeleton:0,inverseBindMatrices:attr('bind','MAT4',64)}];
nodes.push({mesh:0,skin:0,name:'Cello'});
for(const key of ['hide','relief','finish']){
  const data=read(key+'.ktx2');
  const bufferView=gltf.bufferViews.push({buffer:0,byteOffset:append(data),byteLength:data.length})-1;
  const source=gltf.images.push({mimeType:'image/ktx2',bufferView})-1;
  gltf.textures.push({extensions:{KHR_texture_basisu:{source}}});
}
gltf.materials=[{pbrMetallicRoughness:{baseColorTexture:{index:0},metallicRoughnessTexture:{index:2}},normalTexture:{index:1,scale:.82},occlusionTexture:{index:2}}];
gltf.buffers=[{byteLength:size},{byteLength:raw,extensions:{EXT_meshopt_compression:{fallback:true}}}];
const bin=Buffer.concat(chunks),json=Buffer.from(JSON.stringify(gltf)),text=Buffer.alloc(align(json.length),32);text.set(json);
const ints=(...v)=>Buffer.from(new Uint32Array(v).buffer);
const model=Buffer.concat([ints(0x46546c67,2,28+text.length+bin.length,text.length,0x4e4f534a),text,ints(size,0x004e4942),bin]);
const length=Math.ceil(model.length/5);
for(let i=0;i<5;i++)writeFileSync('models/cello.glb.part0'+i,model.subarray(i*length,(i+1)*length));
