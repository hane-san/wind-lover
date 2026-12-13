/* Regional close scenery and visible component solids, shared by rendering and collision. */
(() => {
  const part=(shape,x,y,z,w,h,d,colour,solid=true,ry=0,rx=0,rz=0)=>({shape,x,y,z,w,h,d,colour,solid,ry,rx,rz});
  function bounds(p){
    const round=p.shape!=='box',hw=round?p.w:p.w/2,hd=round?p.d:p.d/2;
    return {x:p.x,z:p.z,yaw:p.ry||0,hw,hd,bottom:p.shape==='half'?p.y:p.y-p.h/2,top:p.shape==='half'?p.y+p.h:p.y+p.h/2};
  }
  function vista(style,noise=()=>.5,floor=()=>0){
    const p=[],add=(...a)=>p.push(part(...a)),wall=0xb5a28b;
    // Each block sits on its own plinth. Carry the wall down the slope within
    // the same solid so the passages between neighbouring buildings stay open.
    const base=(x,z,w,d)=>{
      let lo=Infinity,hi=-Infinity;
      for(const a of [-.5,0,.5])for(const b of [-.5,0,.5]){
        const y=floor(x+a*w,z+b*d);lo=Math.min(y,lo);hi=Math.max(y,hi);
      }
      return {foot:lo-1.6,y:hi};
    };
    // Thin façade details are two triangles, batched with the building.
    const panel=(x,y,z,w,h,colour,ry=0)=>add('panel',x,y,z,w,h,1,colour,false,ry);
    if(style==='city'){
      for(let i=0;i<7;i++){
        const h=16+Math.floor(noise(i)*6)*3.5,z=Math.sin(i)*20,x=(i-3)*23;
        const {foot,y}=base(x,z,15,22),top=y+h;
        const plaster=[0xcec6ac,0xb2b5ad,0xc6ad95,0xb6b9b3][i%4],paint=[0x5a817f,0x9a6550,0x678199][i%3];
        add('box',x,(top+foot)/2,z,15,top-foot,22,plaster);
        add('box',x,(foot+y+2)/2,z,15.15,y+2-foot,22.15,0x716c63,false);
        add('box',x,top-.55,z,15.7,1.1,22.7,0x746e61,false);
        add('box',x+2,top+1.35,z-3,6,2.7,7,0x958c7f);
        for(const side of [-1,1]){
          const face=z+11.05*side,turn=side===1?0:Math.PI;
          panel(x-5,y+h*.5,face,2.6,h-4,paint,turn);
          panel(x,y+1.4,z+11.1*side,2.1,2.8,0x393e3d,turn);
          panel(x+7.55*side,y+h*.5,z,4,h-4,paint,side*Math.PI/2);
          for(let f=4;f<h-1.5;f+=3.5){
            const t=noise(i*211+f);
            for(const a of [-5,-1.5,3.6]){
              panel(x+a,y+f,z+11.16*side,a===3.6?5:1.9,1.92,
                a===-5||t<.23?0x34404a:t<.7?0x50626b:0x73858b,turn);
            }
            panel(x+3.6,y+f-.86,z+11.25*side,5.3,.83,t<.4?paint:0x908679,turn);
            for(const a of [-6,0,6])panel(x+7.63*side,y+f,z+a,2.75,1.9,0x45535a,side*Math.PI/2);
          }
        }
      }
    }else if(style==='jailoo'){
      for(const [x,z,r] of [[-32,0,4],[-15,14,3.8],[2,4,4.3],[21,-13,4.5],[34,6,3.7]]){
        const {foot,y}=base(x,z,r*2,r*2);
        if(y-foot>3)continue;
        const ground=floor(x,z),eave=ground+2.65;
        add('cyl',x,(foot+eave)/2,z,r,eave-foot,r,0xded6c0);
        add('cone',x,eave+.91,z,r+.22,1.84,r+.22,0xf0e8d5);
        for(const dy of [.5,2.25])add('cyl',x,ground+dy,z,r+.05,.16,r+.05,0x974944,false);
        add('cyl',x,eave+1.68,z,.67,.28,.67,0x57473b,false);
        add('box',x,ground+1,z-r,1.31,2,.18,0x5e4132,false);
      }
    }else if(style==='station'){
      // Leave a broad entrance centred on -36. On a cross slope the rider
      // can drift several metres between the approach and the platform.
      for(const x of [-58,-14,10,34,58]){
        const {foot,y}=base(x,0,21,18);
        add('box',x,(y+22+foot)/2,0,21,y+22-foot,18,wall);
        add('box',x,y+22.7,0,23,1.4,21,0x597878);
        add('box',x,y+20,0,21.3,1.4,18.3,0x847460,false);
        for(const side of [-1,1]){
          const turn=side===1?0:Math.PI;
          for(const k of [-1,0,1]){
            panel(x+k*6,y+12,side*9.06,4,10,0x665a49,turn);
            panel(x+k*6,y+12,side*9.14,3,8,0x354750,turn);
            panel(x+k*6,y+13,side*9.23,3,.45,0x998367,turn);
            panel(x+side*10.6,y+12,k*5,2.5,8,0x455357,side*Math.PI/2);
          }
          panel(x,y+3,side*9.1,4,6,0x473e32,turn);
        }
      }
      const {foot,y}=base(74,0,8,8);
      add('cyl',74,(y+68+foot)/2,0,4,y+68-foot,4,0x948976);
      add('cyl',74,y+72,0,9,9,9,0x75837e);
      add('cone',74,y+78,0,9.4,3,9.4,0x675648,false);
    }else if(style==='dome'){
      add('box',0,24,0,64,48,38,wall);add('box',0,50,-20,72,8,10,0x7eaaa9);
      for(const side of [-1,1]){add('box',side*28,48,-22,12,96,10,0xb6ac96);add('cyl',side*44,65,-10,4,130,4,wall);add('half',side*44,133,-10,5,10,5,0x668f94);}
      add('half',0,48,9,25,32,25,0x5c8d9a);add('box',0,25,-19.1,24,42,.2,0x485853,false);
    }else return null;
    return p;
  }
  function anchors(routes,railSample){
    const sites=[];
    const list={mountain:[[.11,'camp'],[.72,'court'],[.88,'camp']],lake:[[.16,'orchard'],[.62,'orchard']],
      silk:[[.14,'court'],[.43,'orchard'],[.79,'court']],astana:[[.06,'camp'],[.80,'well']],charyn:[[.23,'windbreak'],[.67,'windbreak']]};
    for(const [id,stops]of Object.entries(list)){
      const path=routes.paths.find(p=>p.id===id);if(!path)continue;
      stops.forEach(([fraction,kind],i)=>sites.push({id:id+':'+i,route:id,kind,s:path.length*fraction,path,side:id==='lake'?-1:i%2?1:-1}));
    }
    [76300,80400,84200].forEach((x,i)=>sites.push({id:'desert:'+i,route:'desert',kind:i===1?'well':'court',s:x,sample:railSample,side:i%2?1:-1}));
    return sites;
  }
  function build(kind,floor=()=>0){
    const p=[],add=(...a)=>p.push(part(...a)),stone=kind==='windbreak'?0xb18e70:0xafaa92;
    const box=(x,z,w,h,d,c=stone,y=0,solid=true)=>add('box',x,floor(x,z)+y+h/2,z,w,h,d,c,solid);
    if(kind==='court'){
      for(const side of [-1,1]){
        box(side*14,0,2.4,5,34);box(side*10.5,-17,11,5,2.4);box(side*10.5,17,11,5,2.4);
        for(const z of [-11,0,11])add('cyl',side*9.5,floor(side*9.5,z)+2,z,.45,4,.45,0xb9af99);
        box(side*11,0,6.5,.65,31,0xc5b59a,4.3);
        box(side*14,0,.1,.65,31,0x618a8d,3.1,false);
      }
      box(0,-17,32,1.25,3,0xc4b393,5.2);box(0,17,12,1,3,0xbca98e,5.2);
      for(const side of [-1,1]){box(side*14,-17,3.2,7,3.2);add('half',side*14,floor(side*14,-17)+7,-17,2,1.8,2,0x6f9999);}
    }else if(kind==='camp'){
      for(const [x,z]of [[-10,-5],[10,7]]){
        const f=floor(x,z);add('cyl',x,f+1.5,z,4.6,3,4.6,0xded6bf);add('cone',x,f+4.05,z,4.9,2.1,4.9,0xeee5cf);
        add('cyl',x,f+2.1,z,4.65,.13,4.65,0x934f43,false);add('crown',x,f+5.18,z,1.1,.28,1.1,0x6e6556,false);
        box(x,z-4.61,1.5,2.4,.12,0x665143,0,false);
        for(let i=0;i<10;i++){const a=i*Math.PI/5;add('box',x+Math.sin(a)*4.66,f+2.1,z+Math.cos(a)*4.66,.35,.30,.03,i%2?0xe2d6b6:0x6c4940,false,a);}
      }
      const x=11,z=-14,f=floor(x,z);
      for(let i=0;i<10;i++){const a=i*Math.PI/5;add('cyl',x+Math.sin(a)*3.9,f+1.35,z+Math.cos(a)*3.9,.10,2.7,.10,0x967d58);}
      add('crown',x,f+4.3,z,1,.16,1,0x9c8058,false);
      for(let i=0;i<8;i++){const a=i*Math.PI/4;add('box',x+Math.sin(a)*2,f+3.5,z+Math.cos(a)*2,.13,.13,4.4,0x9b805c,false,a,-.38);}
      box(11,-17.9,3,1.6,.04,0x934b41,.4,false);
    }else if(kind==='orchard'){
      for(const side of [-1,1])for(const z of [-10,3,15]){
        const x=side*10,f=floor(x,z),h=4.6+(z+10)*.025;
        add('cyl',x,f+1.6,z,.28,3.2,.28,0x796b54);add('ico',x,f+h,z,3.5,3.4,3.5,side<0?0x7d9167:0x939d64,false);
        for(let i=0;i<5;i++)add('ico',x+Math.sin(i*2.1)*2.9,f+h+Math.cos(i*1.7)*1.4,z+Math.cos(i*2.1)*2.9,.14,.14,.14,0xcb9a5b,false);
      }
      for(const side of [-1,1])for(const z of [-15,-5,5,15])box(side*15,z,.6,1.4,.6,0x9b987e);
      for(const side of [-1,1])box(side*15,0,.24,.20,30,0x918970,.8);
    }else{
      const f=floor(-9,0);add('cyl',-9,f+.55,0,1.7,1.1,1.7,stone);add('cyl',-9,f+1.16,0,1.95,.18,1.95,0xc0ad8e);
      for(const side of [-1,1])box(side*12,0,1.2,1.45,23,stone);
      for(const [x,z]of [[-14,-13],[14,12],[-15,14]]){
        add('cyl',x,floor(x,z)+.7,z,.09,1.4,.09,0x897f62);
        add('ico',x,floor(x,z)+1.8,z,1.7,1.2,1.5,kind==='windbreak'?0x7e8665:0x929772,false);
      }
    }
    return p;
  }
  const radius=kind=>kind==='court'?25:kind==='camp'?26:kind==='orchard'?26:23;
  function createReserve(boxes,cell=128){
    const grid=new Map(),large=[],stats={boxes:0,queries:0,lastCandidates:0},entries=[];let stamp=0;
    for(const b of boxes){
      if(![b.x,b.z,b.c,b.s,b.hw,b.hd].every(Number.isFinite))continue;
      const item={...b,stamp:0},rx=Math.abs(b.c)*b.hw+Math.abs(b.s)*b.hd,rz=Math.abs(b.s)*b.hw+Math.abs(b.c)*b.hd;
      const x0=Math.floor((b.x-rx)/cell),x1=Math.floor((b.x+rx)/cell),z0=Math.floor((b.z-rz)/cell),z1=Math.floor((b.z+rz)/cell);entries.push(item);
      if((x1-x0+1)*(z1-z0+1)>1024){large.push(item);continue;}
      for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(item);}
    }
    stats.boxes=entries.length;
    function clear(x,z,margin=14){
      if(!Number.isFinite(x+z+margin)||margin<0)return false;
      stats.queries++;stats.lastCandidates=0;if(++stamp>0x3fffffff){stamp=1;for(const e of entries)e.stamp=0;}
      const blocked=e=>{if(e.stamp===stamp)return false;e.stamp=stamp;stats.lastCandidates++;
        const dx=x-e.x,dz=z-e.z,u=Math.max(0,Math.abs(dx*e.c-dz*e.s)-e.hw),v=Math.max(0,Math.abs(dx*e.s+dz*e.c)-e.hd);return u*u+v*v<margin*margin||u===0&&v===0;};
      for(const e of large)if(blocked(e))return false;
      for(let a=Math.floor((x-margin)/cell);a<=Math.floor((x+margin)/cell);a++)for(let b=Math.floor((z-margin)/cell);b<=Math.floor((z+margin)/cell);b++){
        const list=grid.get(a+','+b);if(list)for(const e of list)if(blocked(e))return false;
      }return true;
    }
    return {clear,stats};
  }
  function resting(sites,position,{braking=false,speed=0,drawing=false}={}){
    return Boolean(braking&&!drawing&&speed<12&&sites.some(s=>Math.hypot(position.x-s.x,position.z-s.z)<s.radius+36));
  }
  globalThis.WindRegionalCulture=Object.freeze({part,bounds,vista,anchors,build,radius,resting,createReserve});
})();
