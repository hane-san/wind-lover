/* Short cached weapon transients: sharp attacks, smooth edges and bounded audio-clock voices. */
(() => {
  const lengths={geometry:.18,kinetic:.13,launch:.55,flyby:.16,impact:.32,acquire:.24,bowdraw:.26,bow:.26,bowhit:.95,windreturn:.66};
  const fracturePulse=u=>u>0?Math.min(1,u/.002)*Math.exp(-u*95):0;
  function create(context,destination){
    const cache=new Map(),voices=new Set();let serial=0,lastFly=-10;
    function buffer(kind,variant){
      const key=kind+variant;if(cache.has(key))return cache.get(key);
      const length=lengths[kind]||.18,b=context.createBuffer(1,Math.ceil(length*context.sampleRate),context.sampleRate),d=b.getChannelData(0);
      let seed=7291+variant*137+Object.keys(lengths).indexOf(kind)*1973,lo=0,phase=0,air=0,body=0;
      for(let i=0;i<d.length;i++){
        seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const n=(seed>>>0)/2147483648-1,t=i/context.sampleRate;
        lo+=.12*(n-lo);const hi=n-lo,attack=Math.min(1,t/.0018),release=Math.min(1,(length-t)/.009);
        let v=0;
        // Broad air and a dry string snap replace the old pitched, plucked note.
        if(kind==='bowdraw')v=(lo*.62+hi*.025)*Math.sin(Math.PI*t/length)**2*(.8+.2*Math.sin(t*110));
        else if(kind==='bow'){
          air+=(1-Math.exp(-2*Math.PI*(2700-1700*Math.min(1,t/length))/context.sampleRate))*(n-air);
          body+=(1-Math.exp(-2*Math.PI*390/context.sampleRate))*(n-body);
          v=(air-body)*1.65*Math.min(1,t/.012)*Math.exp(-t*15)+(lo-body)*.28*Math.exp(-t*35);
        }
        // A short broad crack, low body and breaking metal: bash, rather than an electronic chirp.
        else if(kind==='bowhit'){
          body+=.025*(n-body);air+=.19*(n-air);
          const fracture=fracturePulse(t-.034)+fracturePulse(t-.067)+fracturePulse(t-.106)+fracturePulse(t-.17)*.8+fracturePulse(t-.245)*.6;
          phase+=2*Math.PI*(43+variant*3+74*Math.exp(-t*25))/context.sampleRate;
          const secondary=t>.13?Math.min(1,(t-.13)/.012)*Math.exp(-(t-.13)*13):0;
          v=hi*.46*Math.exp(-t*105)+(air-body)*1.85*Math.exp(-t*29)+body*3.6*Math.exp(-t*6.5)
            +Math.sin(phase)*.98*Math.min(1,t/.007)*Math.exp(-t*8)+(air-lo)*fracture*.8+(lo-body)*secondary*1.25;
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
        d[i]=v*attack*release;
      }
      // The longer blast adds body without clipping when several fragments overlap.
      const ceiling=kind==='bowhit'?1.7:.9;let peak=0;for(const v of d)peak=Math.max(peak,Math.abs(v));if(peak>ceiling)for(let i=0;i<d.length;i++)d[i]*=ceiling/peak;
      cache.set(key,b);return b;
    }
    function play(kind,{gain=1,pan=0,at=context.currentTime}={}){
      if(kind==='flyby'){if(at-lastFly<.09)return false;lastFly=at;}
      if(voices.size>=24)return false;
      const source=context.createBufferSource(),level=context.createGain(),panner=context.createStereoPanner?.(),b=buffer(kind,serial++%3),now=Math.max(context.currentTime,at);
      source.buffer=b;level.gain.setValueAtTime(Math.max(0,Math.min(1,gain))*.62,now);source.connect(level);
      if(panner){panner.pan.value=Math.max(-.85,Math.min(.85,pan));level.connect(panner);panner.connect(destination);}else level.connect(destination);
      const voice={source,level,panner};voices.add(voice);source.onended=()=>{voices.delete(voice);source.disconnect();level.disconnect();panner?.disconnect();};
      source.start(now);source.stop(now+b.duration+.01);return true;
    }
    function stop(){const now=context.currentTime;for(const v of voices){v.level.gain.cancelScheduledValues(now);v.level.gain.setTargetAtTime(0,now,.002);try{v.source.stop(now+.009);}catch(_){}}}
    function warm(){for(const kind of Object.keys(lengths))for(let variant=0;variant<3;variant++)buffer(kind,variant);}
    return {play,stop,warm,get voices(){return voices.size;},get cached(){return cache.size;}};
  }
  globalThis.WindWeaponAudio=Object.freeze({create});
})();
