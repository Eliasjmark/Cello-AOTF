// Samma relativa sökvägar i repots rot och i en fristående katalog för webbpublicering.
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const earlier=process.argv.includes('--v023')?'0.23':process.argv.includes('--v022')?'0.22':null;
const source=earlier?new URL('versions/'+earlier+'/',root):root;
const target=earlier?'build-'+earlier+'/':'build/';
const build=new URL(target,root);
await mkdir(build,{recursive:true});
const html=await readFile(new URL('index.html',source),'utf8');
for(const folder of ['art','fonts','lib','src','music','models','sounds']){
  await cp(new URL(folder,folder==='src'?source:root),new URL(folder,build),{recursive:true});
}
if(!earlier){
  const script=JSON.parse(await readFile(new URL('voices/script.json',root),'utf8'));
  await mkdir(new URL('voices/',build),{recursive:true});
  for(const row of script){
    const bytes=await readFile(new URL('voices/'+row.file,root));
    const encoded=row.file.endsWith('.b64');
    if(encoded)row.file=row.file.slice(0,-4);
    await writeFile(new URL('voices/'+row.file,build),encoded?Buffer.from(bytes.toString(),'base64'):bytes);
  }
  await writeFile(new URL('voices/script.json',build),JSON.stringify(script));
}
if(earlier)await cp(new URL("pack.bin",source),new URL("models/pack.bin",build));
for(const name of ['index.html','play.html'])await writeFile(new URL(name,build),html);
for(const name of ['.nojekyll','BILDSTIL.md'])await cp(new URL(name,root),new URL(name,build));
console.log('Webbversionen finns i '+target);
