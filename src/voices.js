// Ett avbrott ogiltigförklarar även en hämtning som ännu inte hunnit avkodas.
const catalog=new Map(),buffers=new Map();
const key=(who,text)=>(who||'Narrator').toLowerCase()+'\n'+text;
let active=null,level=1;
export const ready=fetch('voices/script.json').then(r=>r.json()).then(rows=>{
  for(const row of rows)catalog.set(key(row.who,row.text),row);
}).catch(()=>{});
export function volume(v){
  level=Math.min(1.25,Math.max(0,v));
  if(!level)stop();
  else if(active?.gain)active.gain.gain.value=level;
}
export function stop(){
  const prev=active;active=null;
  prev?.controller.abort();
  if(prev?.source){
    const t=prev.source.context.currentTime;
    prev.gain.gain.setTargetAtTime(0,t,.008);
    prev.source.stop(t+.045);
  }
}
async function clip(ctx,file,signal){
  if(buffers.has(file))return buffers.get(file);
  const res=await fetch('voices/'+file,{signal});
  if(!res.ok)throw Error(file);
  const data=file.endsWith('.b64')?Uint8Array.from(atob(await res.text()),c=>c.charCodeAt(0)).buffer:await res.arrayBuffer();
  const audio=await ctx.decodeAudioData(data);
  if(buffers.size>=12)buffers.delete(buffers.keys().next().value);
  buffers.set(file,audio);
  return audio;
}
export function available(who,text){return level>0&&catalog.has(key(who,text));}
export function say(sfx,who,text){
  stop();
  const ctx=sfx?.ctx;
  if(!text||!ctx||!level||sfx.muted||ctx.state!=='running')return false;
  const row=catalog.get(key(who,text));
  if(!row)return false;
  const line=active={who:row.who.toLowerCase(),row,loading:performance.now(),controller:new AbortController()};
  const timer=setTimeout(()=>line.controller.abort(),6000);
  clip(ctx,row.file,line.controller.signal).then(buffer=>{
    if(active!==line)return;
    const source=line.source=ctx.createBufferSource(),gain=line.gain=ctx.createGain();
    source.buffer=buffer;gain.gain.value=level;
    line.meter=ctx.createAnalyser();line.meter.fftSize=512;
    line.data=new Float32Array(512);
    source.connect(line.meter).connect(gain).connect(sfx.master);
    source.onended=()=>{if(active===line)active=null;source.disconnect();line.meter.disconnect();gain.disconnect();};
    source.start();
  }).catch(()=>{if(active===line)active=null;}).finally(()=>clearTimeout(timer));
  return true;
}
export function playing(){return !!active?.source;}
export function pending(){
  return !!active&&(active.source?active.source.context.state==='running':performance.now()-active.loading<2400);
}
export function mouth(id){
  if(!active?.meter||active.who!==id)return null;
  active.meter.getFloatTimeDomainData(active.data);
  let sum=0;
  for(const sample of active.data)sum+=sample*sample;
  return Math.min(1,Math.sqrt(sum/512)*6.8);
}
