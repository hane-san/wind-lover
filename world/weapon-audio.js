/* Short cached weapon transients: sharp attacks, smooth edges and bounded audio-clock voices. */
(() => {
  const lengths={geometry:.18,kinetic:.13,launch:.55,flyby:.16,impact:.32,acquire:.24,bowdraw:.26,bow:.26,bowhit:.95,windreturn:.66,graze:.26};
  const fracturePulse=u=>u>0?Math.min(1,u/.002)*Math.exp(-u*95):0;
  function ring(u,hz,damping){
    return u>0?Math.sin(u*2*Math.PI*hz)*Math.min(1,u/.0014)*Math.exp(-u*damping):0;
  }
  function create(context,destination){
    const cache=new Map(),voices=new Set(),turn=Object.create(null);let lastFly=-10;
    function buffer(kind,variant){
      const key=kind+variant;if(cache.has(key))return cache.get(key);
      const length=lengths[kind]||.18,b=context.createBuffer(1,Math.ceil(length*context.sampleRate),context.sampleRate),d=b.getChannelData(0);
      let seed=7291+variant*137+Object.keys(lengths).indexOf(kind)*1973,lo=0,phase=0,air=0,body=0;
      const heavy=variant===2,rate=context.sampleRate;
      const decay=hz=>1-Math.exp(-2*Math.PI*hz/rate);
      const shell=decay(1950),bass=decay(202),mid=decay(660);
      let plate=0;
      for(let i=0;i<d.length;i++){
        seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const n=(seed>>>0)/2147483648-1,t=i/context.sampleRate;
        lo+=.12*(n-lo);const hi=n-lo,attack=Math.min(1,t/.0018),release=Math.min(1,(length-t)/.009);
        let v=0;
        // Broad air and a dry string snap replace the old pitched, plucked note.
        if(kind==='bowdraw')v=(lo*.62+hi*.025)*Math.sin(Math.PI*t/length)**2*(.8+.2*Math.sin(t*110));
        else if(kind==='bow'){
          air+=(1-Math.exp(-2*Math.PI*(2700-1700*Math.min(1,t/length))/context.sampleRate))*(n-air);
          body+=(1-Math.exp(-2*Math.PI*390/context.sampleRate))*(n-body);
          // A short tensile snap sits just ahead of the rush of air.
          const snap=fracturePulse(t-.002)+.36*fracturePulse(t-.018);
          v=(air-body)*1.55*Math.min(1,t/.009)*Math.exp(-t*15)+
            ((lo-body)*.65+hi*.34+Math.sin(t*(3450+120*variant))*.26)*snap;
        }
        else if(kind==='bowhit'){
          // Three events in one cached voice: arrow against armour, the
          // collapsing frame, then tumbling fragments. Frequencies above
          // the sub-bass keep the strike legible on small speakers.
          body+=bass*(n-body);air+=shell*(n-air);plate+=mid*(n-plate);
          const crack=fracturePulse(t)+.68*fracturePulse(t-.018);
          const note=heavy?176:215+variant*23;
          const metal=ring(t,note*5.2,34)*.39+ring(t-.004,note*8.7,53)*.23;
          const breakAt=heavy?.046:.028+variant*.005,u=Math.max(0,t-breakAt);
          phase+=2*Math.PI*((heavy?49:67)+109*Math.exp(-u*31))/rate;
          const thump=Math.min(1,u/.006)*Math.exp(-u*(heavy?7:10));
          const punch=thump*(.77*Math.sin(phase)+.31*Math.sin(phase*2.09)+body*2.75);
          const tear=(air-body)*1.13*fracturePulse(u)+(plate-body)*2.2*Math.exp(-u*15)*Math.min(1,u/.005);
          const chip=t-.079-variant*.006,fall=t-.157-variant*.011;
          const chips=fracturePulse(chip)+.83*fracturePulse(fall)+.58*fracturePulse(fall-.083)+.36*fracturePulse(fall-.18);
          const scatter=(air-plate)*1.17*chips+.23*ring(chip,1480+variant*133,23)
            +.16*ring(fall,790+variant*43,16)+.10*ring(fall-.083,2160-variant*73,21);
          v=crack*(hi*.55+(air-body)*1.28)+metal+punch+tear+scatter+
            ring(t-.012,note,16)*.48+(heavy?ring(fall,112,8)*.36:0);
          v=1.52*Math.tanh(v*.96);
        }
        else if(kind==='graze'){
          const gate=Math.min(1,t/.009)*Math.exp(-t*16);
          v=((hi*.09+lo*.56)*Math.exp(-t*5)+.22*Math.sin(2*Math.PI*(1140+variant*135-420*t)*t))*gate;
        }
        else if(kind==='windreturn'){
          // A quiet rising fifth behind the fracture, using the same cancellable voice pool.
          const u=Math.max(0,t-.045),pitch=2*Math.PI*660*(1+(variant-1)*.003);
          v=Math.sin(pitch*u)*.40*Math.min(1,u/.012)*Math.exp(-u*8);
          const answer=Math.max(0,u-.078);
          v+=Math.sin(pitch*1.5*answer)*.29*Math.min(1,answer/.016)*Math.exp(-answer*8);
        }
        else if(kind==='kinetic')v=hi*.54*Math.exp(-t*75)+lo*.80*Math.exp(-t*32)+Math.sin(t*650)*.20*Math.exp(-t*48);
        else if(kind==='geometry')v=hi*.40*Math.exp(-t*49)+Math.sin(t*1740)*.19*Math.exp(-t*36)+lo*.65*Math.exp(-t*28);
        else if(kind==='launch')v=lo*1.1*Math.exp(-t*7)+hi*.23*Math.exp(-t*18);
        else if(kind==='impact')v=lo*1.15*Math.exp(-t*16)+hi*.37*Math.exp(-t*42)+Math.sin(t*380)*.22*Math.exp(-t*23);
        else if(kind==='flyby')v=hi*.34*Math.sin(Math.PI*t/length)**2*Math.exp(-t*10);
        else{phase+=2*Math.PI*(960-t*1800)/context.sampleRate;v=(lo*.3+Math.sin(phase)*.11)*Math.sin(Math.PI*t/length)**2;}
        d[i]=i===d.length-1?0:v*attack*release;
      }
      // The longer blast adds body without clipping when several fragments overlap.
      const ceiling=kind==='bowhit'?1.52:.9;let peak=0;for(const v of d)peak=Math.max(peak,Math.abs(v));if(peak>ceiling)for(let i=0;i<d.length;i++)d[i]*=ceiling/peak;
      cache.set(key,b);return b;
    }
    function play(kind,{gain=1,pan=0,at=context.currentTime,finisher=false}={}){
      if(kind==='flyby'){if(at-lastFly<.09)return false;lastFly=at;}
      // Reserve the last few voices for a draw, warning or impact.
      const incidental=kind==='flyby'||kind==='impact'||kind==='graze';
      if(voices.size>=(incidental?18:24))return false;
      const next=turn[kind]||0;
      // Save the deep chassis fall for the final machine or exposed core.
      turn[kind]=(next+1)%(kind==='bowhit'?2:3);
      const variant=kind==='bowhit'&&finisher?2:next;
      const source=context.createBufferSource(),level=context.createGain(),panner=context.createStereoPanner?.(),b=buffer(kind,variant),now=Math.max(context.currentTime,at);
      source.buffer=b;level.gain.setValueAtTime(Math.max(0,Math.min(1,gain))*.62,now);source.connect(level);
      if(panner){panner.pan.value=Math.max(-.85,Math.min(.85,pan));level.connect(panner);panner.connect(destination);}else level.connect(destination);
      const voice={source,level,panner};voices.add(voice);source.onended=()=>{voices.delete(voice);source.disconnect();level.disconnect();panner?.disconnect();};
      source.start(now);source.stop(now+b.duration+.01);return true;
    }
    function stop(){lastFly=-10;const now=context.currentTime;for(const v of voices){v.level.gain.cancelScheduledValues(now);v.level.gain.setTargetAtTime(0,now,.002);try{v.source.stop(now+.009);}catch(_){}}}
    function warm(){for(const kind of Object.keys(lengths))for(let variant=0;variant<3;variant++)buffer(kind,variant);}
    return {play,stop,warm,get voices(){return voices.size;},get cached(){return cache.size;}};
  }
  globalThis.WindWeaponAudio=Object.freeze({create});
})();
