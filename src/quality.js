// Samma reglage och lagrade värden i pausmenyn och på titelskärmen.
export const presets = ['Low','Medium','High','Ultra'];
export const automatic = (navigator.hardwareConcurrency || 4) <= 4 || matchMedia('(pointer:coarse)').matches ? 1 : 2;
const profiles=[
  [false,false,false,40,70],[true,false,true,65,85],[true,true,true,90,100],[true,true,true,100,100],
];
export function preset(i) {
  const [shadows,ao,volume,vegetation,scale]=profiles[i];
  return {quality:i,shadows,ao,volume,vegetation,scale};
}
export function qualityOptions(s,apply,sfx) {
  const options=[];
  function row(k,label,values,show) {
    const index=options.length+5;
    const adjust=d=>{
      const v=values[(values.indexOf(s[k])+d+values.length)%values.length];
      if(k==='quality') Object.assign(s,preset(v));
      sfx.play('slider');
      apply(k,v,index);
    };
    options.push({label:label+'<span class="val toggle">'+show(s[k])+'</span>',cls:'opt',adjust,run:()=>adjust(1)});
  }
  row('quality','Graphics preset',[0,1,2,3],v=>presets[v]);
  row('scale','Resolution',[50,60,70,80,85,90,100],v=>v+'%');
  row('vegetation','Grass density',[25,40,50,65,75,90,100],v=>v+'%');
  for(const [k,name] of [['ao','Ambient occlusion'],['volume','Light shafts'],['blur','Motion blur'],['adaptive','Adaptive resolution']])
    row(k,name,[false,true],v=>v?'On':'Off');
  row('difficulty','Difficulty',['Easy','Normal','Hard'],v=>v);
  return options;
}
