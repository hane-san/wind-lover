/* A distant defence patrol draws a readable phrase across the sky, then yields to the bow. */
(() => {
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const profiles=[
    {name:'echelon',closing:22,sway:2,heave:1.8,slots:[[-42,-40,-100],[0,80,20],[42,38,-36],[-24,-26,-60],[24,104,35],[-58,54,60],[58,4,-10]]},
    {name:'crescent',closing:23,sway:3.2,heave:3,slots:[[-50,-24,-85],[-27,26,-35],[0,86,30],[27,26,-35],[50,-24,-85],[-14,100,40],[14,50,-5]]},
    {name:'chevron',closing:24,sway:3.6,heave:2.4,slots:[[-42,-34,-96],[0,88,24],[42,-12,-96],[-23,40,-42],[23,58,-42],[-55,96,45],[55,26,12]]},
    {name:'stair',closing:22.5,sway:2.2,heave:3.4,slots:[[-47,-36,-100],[-28,82,-10],[-8,2,-65],[14,54,12],[34,98,42],[53,26,-40],[0,-20,-82]]},
    {name:'split-wings',closing:24.5,sway:4,heave:2.2,slots:[[-45,-30,-90],[32,92,25],[-26,32,-35],[49,-18,-75],[-51,98,42],[24,38,-5],[0,4,-58]]},
    {name:'high-arc',closing:23,sway:3,heave:3,slots:[[-46,-38,-100],[0,96,28],[46,8,-70],[-28,52,-22],[29,72,-8],[-9,100,48],[55,34,-40]]}
  ];
  function plan(cycle=0,ground=true,aspect=.5,landscape='open',variety=false){
    const total=6+cycle%2,sentry=ground&&cycle>0&&cycle%3!==0,sky=total-(sentry?1:0);
    const skyScale=clamp(1/Math.max(.1,aspect),.58,1);
    const spread=landscape==='canyon'?.78:landscape==='mountain'?.86:landscape==='city'?.82:1;
    const altitude=({canyon:62,mountain:84,lake:82,city:88}[landscape]||76)*skyScale;
    const offset=({mountain:1,lake:2,steppe:3,city:4,canyon:5}[landscape]||0),variant=variety?((cycle+offset)%profiles.length+profiles.length)%profiles.length:-1,p=profiles[Math.max(0,variant)];
    return {total,sentry,sky,skyScale,altitude,profile:variety?p.name:'patrol',variant,closing:variety?p.closing:23,
      sway:variety?p.sway:0,heave:variety?p.heave:1.5,
      slots:Array.from({length:sky},(_,i)=>({side:p.slots[i][0]*spread,height:p.slots[i][1]*skyScale,depth:p.slots[i][2]}))};
  }
  function slot(score,i,clock,ahead=690,out={}){
    const a=score.slots[i%score.sky],variant=score.variant??-1,dive=i===0?clamp((250-ahead)/160,0,1)*18*score.skyScale:0;
    out.x=a.side+(score.sway||0)*Math.sin(clock*(.27+Math.max(0,variant)*.025)+i*.85);
    out.y=a.height-dive+Math.sin(clock*.7+i)*(score.heave??1.5);
    out.z=a.depth+(variant>=0?Math.sin(clock*.31+i*1.2)*3:0);
    // Each silhouette has its own slow manoeuvre. The caller freezes this clock during a cue.
    if(variant===1)out.x+=a.side*.05*Math.sin(clock*.26);
    if(variant===2)out.z+=4*Math.sin(clock*.29+i*.55);
    if(variant===3)out.y=a.height-dive+4*Math.sin(clock*.44-i*.7);
    if(variant===4)out.x+=Math.sign(a.side)*3*Math.sin(clock*.32);
    if(variant===5){out.y=a.height-dive+3.8*Math.sin(clock*.4+a.side*.024);out.z=a.depth+5*Math.sin(clock*.22+i*.8);}
    return out;
  }
  // Three separated readings overlap the bow, with clear recovery between permissions.
  const salvoGap=1.36,cueTime=.72,limit=3;
  // Each road has an opening motif. Over four encounters the rider sees all twelve
  // figures, with a different silhouette and a different gap on each beat.
  const motifs={
    desert:[0,1,5], mountain:[9,5,3], lake:[10,2,4],
    silk:[8,6,1], charyn:[11,3,9], astana:[7,4,6]
  };
  const sequence=[0,1,5,10,2,4,9,11,3,8,6,7];
  function phrase(route,cycle=0){
    const opening=motifs[route]||motifs.desert;
    // Retain the authored order of the opening, then deal the remaining figures.
    const bar=cycle%4;
    if(!bar)return opening.slice();
    return sequence.filter(id=>!opening.includes(id)).slice((bar-1)*limit,bar*limit);
  }
  function loft(flight,ground=false,index=0,scale=1){
    const height=(ground?120:70+(index%3)*16)*scale;
    return {lift:4*height/flight,gravity:-8*height/(flight*flight)};
  }
  function mayLaunch({ahead,salvos=0}){return ahead>220&&ahead<=515&&salvos<limit;}
  // Alternate the openings unless the next step would send a rider off the edge.
  function gap(salvos,offset=0,half=Infinity){
    const side=salvos%2?-1:1;
    return side*offset+7>half-2?-side*7:side*7;
  }
  // Keep the silhouette high in the sky, but leave a real opening at saddle
  // height. Bring one existing round down the centre of hollow figures.
  function corridor(points,opening){
    const figure=points.filter(p=>Math.abs(p.x-opening)>5.5||Math.abs(p.y)>2.5);
    let centre=null;
    for(const p of figure){
      if(!centre||Math.abs(p.x)+.16*Math.abs(p.y)+p.delay*4<
        Math.abs(centre.x)+.16*Math.abs(centre.y)+centre.delay*4)centre=p;
    }
    if(centre){centre.x=0;centre.y=0;}
    return figure;
  }
  // Keep the complete incoming pattern visible, whilst the aiming point stays frozen.
  const tailFade=index=>clamp(1-index/12,0,1)**1.4;
  // A frozen cruise corridor rises, weaves and dives back to its exact launch-time aim.
  function cruise(age,flight,height,sway,out={}){
    const u=clamp(age/Math.max(.1,flight),0,1),h=16*u*u*(1-u)*(1-u);
    out.y=height*h;out.side=sway*Math.sin(u*Math.PI*2)*h;return out;
  }
  function flourish(pattern,gap=7){
    const points=[],add=(x,y,delay)=>{if(Math.abs(x-gap)>5.5||Math.abs(y)>2.5)points.push({x,y,delay});};
    if(pattern===9)for(let row=0;row<2;row++)for(let k=-8;k<=8;k++)add(k*5.8,Math.abs(k)*.55,row*.38+Math.abs(k)*.008);
    if(pattern===10)for(let arm=0;arm<2;arm++)for(let k=0;k<25;k++){const u=k/24;add((u-.5)*88,Math.sin(u*Math.PI*2+arm*Math.PI)*9,arm*.28+k*.009);}
    if(pattern===11)for(let row=0;row<3;row++)for(let k=-6;k<=6;k++)add(k*6.6,Math.abs(k%3)*2,row*.30+(k+6)*.008);
    return points;
  }
  globalThis.WindPatrolScore=Object.freeze({plan,slot,loft,cruise,flourish,phrase,mayLaunch,gap,corridor,tailFade,salvoGap,cueTime,limit});
})();
