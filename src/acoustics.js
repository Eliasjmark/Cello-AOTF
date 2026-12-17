// En gemensam efterklang per rumstyp, med korta, syntetiska stereosvar.
// Ljudet placeras i kamerans koordinater. Menyer och musik går direkt till sina vanliga bussar.
export class Acoustics {
  constructor(ctx,output){
    this.ctx=ctx;
    this.output=output;
    this.rooms=new Map();
    this.sources=new Set();
    this.room='field';
    this.under=false;
  }
  reverb(){
    if(this.rooms.has(this.room))return this.rooms.get(this.room);
    const c=this.ctx,[duration,level,lag]={
      cave:[1.85,.29,.041], hall:[1.22,.21,.023], field:[.29,.061,.055], water:[.61,.14,.012]
    }[this.room];
    const v=c.createConvolver(),g=c.createGain();
    const response=c.createBuffer(2,Math.ceil(duration*c.sampleRate),c.sampleRate);
    let seed=1329;
    for(let i=0;i<2;i++){
      const data=response.getChannelData(i);
      for(let j=Math.floor(c.sampleRate*lag);j<data.length;j++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        data[j]=(seed/2147483648-1)*Math.pow(1-j/data.length,3.8);
      }
    }
    v.buffer=response;
    g.gain.value=level;
    v.connect(g).connect(this.output);
    this.rooms.set(this.room,v);
    return v;
  }
  locate(point,source,gain){
    if(!this.camera||this.sources.size>=10||!this.ctx.createPanner)return false;
    const c=this.ctx,n=c.createPanner();
    n.panningModel='HRTF';
    n.distanceModel='inverse';
    n.refDistance=6;
    n.rolloffFactor=.67;
    const voice={n,point:point.clone(),local:point.clone()};
    this.place(voice);
    this.sources.add(voice);
    let out=n;
    gain.connect(n);
    if(this.under){
      out=c.createBiquadFilter();out.type='lowpass';out.frequency.value=830;n.connect(out);
    }
    out.connect(this.output);
    out.connect(this.reverb());
    source.addEventListener('ended',()=>{this.sources.delete(voice);n.disconnect();if(n!==out)out.disconnect();},{once:true});
    return true;
  }
  place({n,point,local}){
    local.copy(point).applyMatrix4(this.camera.matrixWorldInverse);
    if(n.positionX){
      n.positionX.value=local.x;n.positionY.value=local.y;n.positionZ.value=local.z;
    }else n.setPosition(local.x,local.y,local.z);
  }
  update(camera,area,under){
    this.camera=camera;
    this.under=under;
    this.room=under?'water':area?.id==='cave'?'cave':area?.indoor?'hall':'field';
    for(const src of this.sources)this.place(src);
  }
}
