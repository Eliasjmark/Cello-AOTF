// Meshopt packar attribut och index var för sig. JSON kan hämtas direkt från en statisk webbserver.
import {MeshoptEncoder as encoder} from './meshopt_encoder.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
await encoder.ready;
for(const n of [34000,6400]){
  const pack=(kind,stride)=>{
    const data=readFileSync(process.argv[2]+'/'+kind+n),count=data.length/stride;
    return [count,Buffer.from(encoder.encodeGltfBuffer(data,count,stride,kind==='i'?'TRIANGLES':'ATTRIBUTES')).toString('base64')];
  };
  writeFileSync('models/reef-'+n+'.json',JSON.stringify({vertices:pack('v',16),indices:pack('i',4)}));
}
