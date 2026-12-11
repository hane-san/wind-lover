/* Continuous regional light and two analytic cloud layers in the existing sky pass. */
(() => {
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
  const profiles={
    desert:{top:[.22,.43,.67],hor:[.90,.76,.57],cloud:[1,.93,.79],cover:.26,form:.22,offset:0},
    mountain:{top:[.19,.43,.65],hor:[.72,.84,.88],cloud:[.91,.96,1],cover:.48,form:.66,offset:.7},
    lake:{top:[.25,.52,.75],hor:[.77,.89,.94],cloud:[.97,.98,1],cover:.29,form:.45,offset:1.3},
    city:{top:[.27,.45,.65],hor:[.85,.79,.70],cloud:[1,.92,.84],cover:.40,form:.60,offset:2.1},
    steppe:{top:[.24,.47,.68],hor:[.83,.86,.78],cloud:[.97,.96,.90],cover:.38,form:.72,offset:2.8}
  };
  const moods=[{top:[0,.02,.04],hor:[.02,.03,.04],cloud:[0,0,0],cover:-.04},
    {top:[.12,-.03,.09],hor:[.07,-.04,-.07],cloud:[0,-.04,-.08],cover:.07},
    {top:[-.04,.035,.06],hor:[-.05,.01,.04],cloud:[-.04,0,.01],cover:.11},
    {top:[.08,.04,.12],hor:[.05,-.02,-.01],cloud:[0,-.02,-.01],cover:-.05}];
  function sample({region='steppe',clock=0,x=0,z=0,height=0,night=0}={},out={}){
    const p=profiles[region]||profiles.steppe,phase=((clock/94+x/19000+z/23000+p.offset)%4+4)%4,index=Math.floor(phase),u=phase-index,t=u*u*(3-2*u),a=moods[index],b=moods[(index+1)%4],n=clamp(night,0,1),high=clamp((height-180)/650,0,1);
    for(const key of ['top','hor','cloud']){
      const values=out[key]||(out[key]=[0,0,0]);
      for(let i=0;i<3;i++)values[i]=clamp((p[key][i]+mix(a[key][i],b[key][i],t)-(key==='top'?high*.045:0))*(key==='cloud'?mix(1,.16,n):1),0,1);
    }
    out.cover=clamp(p.cover+mix(a.cover,b.cover,t)-n*.10,.12,.64);
    out.form=clamp(p.form+.12*Math.sin(phase*Math.PI/2),.12,.86);out.phase=phase;return out;
  }
  globalThis.WindCentralSky=Object.freeze({sample});
})();
