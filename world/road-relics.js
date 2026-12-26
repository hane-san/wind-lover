// Surveyed road chainage and signed offsets. These are compressed interpretations,
// including imagined ruins, rather than claims about the order of real landmarks.
(function (root) {
  const sites = [
    ['desert',680,-116,'fort','アヤズ・カラの土塁','Ayaz Qalʼa','砂丘の上に三重の土の城壁'],
    ['mountain',620,-116,'lift','峠の架空索道','Төө-Ашуу','草原を渡る、止まった赤い搬器'],
    ['lake',680,-116,'bulls','七頭の牡牛','Жети-Өгүз','湖の南に連なる七つの赤い岩峰'],
    ['astana',380,116,'tree','生命の樹','Бәйтерек','白い枝に抱かれた黄金の卵'],
    ['charyn',470,116,'castles','城の谷','Қамалдар аңғары','水と風が砂岩に刻んだ城塞の列'],
    ['silk',920,-105,'court','瑠璃の広場','Samarqand','青いタイルの大門と学舎の二層回廊'],
    ['desert-roam',180,155,'hoist','廃線の積替駅','Qizilqum','錆びた門型クレーンと砂に沈む貨車'],
    ['mountain-roam',720,-115,'inn','石の隊商宿','Таш-Рабат','天山の石造宿をかたどった丸屋根'],
    ['lake-roam',60,-155,'crown','天窓の丘','Түндүк','ユルタの天窓を仰ぐ湖畔の牧草地'],
    ['silk-roam',240,155,'tower','砂色の大塔','Buxoro','焼き煉瓦に浮かぶ幾何学の帯']
  ].map(([path,step,off,kind,name,local,note])=>({path,step,off,kind,name,local,note}));

  function branch(candidates,track,feet,yaw,steer){
    for(const r of candidates){
      if(!r.path.roaming||r.d>r.half-1||Math.abs(feet-r.y) > 2.5)continue;
      const parent=r.path.parent==='desert'?'rail':r.path.parent;
      if(track!==parent&&track!==r.path.id)continue;
      const alignment=r.tx*Math.sin(yaw)+r.tz*Math.cos(yaw);
      const dir=Math.sign(alignment);
      if(Math.abs(alignment)<.84||steer*dir*r.path.branchSide<=.7)continue;
      const into=dir>0?r.s:r.path.length-r.s;
      if(into>8&&into<145)return r;
    }
    return null;
  }

  function anchor(site, routes, railZ, railZd) {
    const def=routes.definitions.find(d=>d.id===site.path);
    const path=routes.paths.find(p=>p.id===site.path);
    const departure=def?.rail?def.x:path.length*(path.roaming ? .5 : def.start??(path.id==='lake' ? .53 : .025));
    const s=site.step+departure;
    const a=def?.rail?{x:s,z:railZ(s),tx:1,tz:railZd(s)}:routes.at(path,s);
    return {...site,s,x:a.x-a.tz*site.off,z:a.z+a.tx*site.off,
      yaw:Math.atan2(a.tx,a.tz)-Math.sign(site.off)*.38};
  }

  function build({THREE,G,M,Merger,material,routes,railZ,railZd,ground,clear,parent,colliders}) {
    const active=[];
    for(const site of sites){
      const a=anchor(site,routes,railZ,railZd);
      if(!clear(a.x,a.z,67))continue;
      const m=new Merger(),base=M(0,0,0),c=Math.cos(a.yaw),s=Math.sin(a.yaw);
      const y=ground(a.x,a.z);
      const world=(x,z)=>[a.x+c*x+s*z,a.z-s*x+c*z];
      const bed=(x,z)=>ground(...world(x,z))-y;
      const part=(g,...args)=>m.part(base,g,...args);
      const box=(...args)=>part(G.box,...args);
      function solid(x,z,w,d,lo,hi){
        const [wx,wz]=world(x,z);
        colliders.push({x:wx,z:wz,c,s,hw:w*.5,hd:d*.5,bottom:y+lo,top:y+hi,relic:a.kind});
      }
      function wall(x,z,w,d,lo,hi,col){
        box(x,(lo+hi)/2,z,w,hi-lo,d,col);
        solid(x,z,w,d,lo,hi);
      }
      function bar(x1,y1,z1,x2,y2,z2,r,col){
        const v=new THREE.Vector3(x2-x1,y2-y1,z2-z1),h=v.length();
        const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
        m.add(G.box,new THREE.Matrix4().compose(new THREE.Vector3((x1+x2)/2,(y1+y2)/2,(z1+z2)/2),q,new THREE.Vector3(r,h,r)),col);
      }
      const blue=0x246785,teal=0x24a3a5,lime=0xeee1bd,iron=0x444853,rust=0x995338,gold=0xd29947;
      const sides=[-1,1];
      function circle(n,fn){
        for(let i=0;i<n;i++){const t=i*Math.PI*2/n;fn(Math.sin(t),Math.cos(t),t,i);}
      }
      function dome(x,h,z,r,col){
        part(G.half,x,h,z,r,r*1.12,r,col);
        part(G.cyl,x,h-.25,z,r+.45,.8,r+.45,lime);
        circle(12,(u,v)=>bar(x+u*r,h,z+v*r,x+.7*u*r,h+.8*r,z+.7*v*r,.42,0x78baba));
        part(G.cone,x,h+1.25*r,z,.7,r*.5,.7,gold);
      }
      function spire(x,z,h,r){
        const bottom=Math.min(-5,bed(x,z)-5);
        part(G.taper8,x,(h+bottom)*.5,z,r,h-bottom,r,0xbf8b59);
        solid(x,z,r*1.65,r*1.65,bottom,h+6);
        for(let j=0;j<9;j++){
          const R=r*(1-.34*(h*j/9-bottom)/(h-bottom))+.24;
          part(G.cyl,x,h*j/9,z,R,j%3===2?1.65:.6,R,j%3===2?blue:0xe6b677);
          part(G.cyl,x,h*j/9+1,z,R,.35,R,lime);
        }
        part(G.cyl,x,h+2,z,r,6,r,0xddb37c);
        circle(12,(u,v,t)=>box(x+u*r*.97,h+2,z+v*r*.97,r*.25,3.6,.4,iron,t));
        part(G.cyl,x,h+5,z,r*1.08,1.2,r*1.08,teal);
        part(G.cone,x,h+7,z,r,3,r,0xac764b);
      }
      if(a.kind==='bulls'||a.kind==='castles'){
        const bulls=a.kind==='bulls';
        const colours=bulls?[0x993f2f,0xb55838,0x9d4433,0xc67450,0xae4f37]:[0xb06b4a,0xcf8051,0x9c5135,0xdf9862,0xb46439];
        const heights=bulls?[39,58,71,66,88,63,37]:[71,104,52,45,83,72,54];
        heights.forEach((h,i)=>{
          const x=14*(i-3),z=5*Math.sin(3.8*i),r=bulls?10:9;
          // Overlap each ledge vertically. The thinner pale beds follow the same tilt.
          const foot=Math.min(-12,bed(x,z)-10);
          part(G.taper8,x,(foot+h*.41)/2,z,16,h*.41-foot,25,colours[i%5]);
          solid(x,z,19,31,foot,.32*h);
          for(let j=0;j<8;j++){
            const t=j/8,b=(.28+.72*t)*h,k=bulls?1.23-t*.58:1.13-.52*t+.19*Math.sin(j*2.2+i);
            const X=x+(bulls?4*t:Math.sin(j+i)),Z=z+3*t;
            part(G.sediment,X,b+.037*h,Z,r*k,.128*h,16*k,colours[(j+i%2)%5],.06*i,0,bulls?-.095:.016);
            if(j===2||j===6)part(G.sediment,X,b,Z,r*k*1.04,1.25,16.5*k,0xe1a277,.06*i,0,bulls?-.095:.016);
          }
          solid(x,z,r*1.35,20,.32*h,h);
          if(bulls)part(G.half,x+4,h-2,z+3,7,6+i%4,10,colours[i%5]);
          else part(G.taper8,x,h,z+2,8,5,11,0x924728);
        });
        for(let i=0;i<26;i++){
          const x=45*Math.sin(i*2.31),z=-24-10*Math.sin(i*7),r=1.5+(i*13%9)*.52;
          part(G.ico,x,bed(x,z),z,r*1.3,r,r,colours[i%5]);
          if(bulls&&i%3===1)part(G.cone,x,bed(x,z)+5,z,2.2,15,2.2,0x355542);
        }
      }else if(a.kind==='fort'){
        for(let j=0;j<3;j++){
          const r=53-10*j,b=j*11;
          part(G.sediment,0,b+2,0,r,19,r*.78,[0xb78046,0xc18e53,0xae6a38][j]);
          solid(0,0,1.5*r,1.12*r,b-8,b+11);
          for(let i=-4;i<=4;i++){
            const x=i*r*.185,h=12+(Math.sin(i*14+j*11)+1)*3;
            if(i||j!==2)wall(x,-r*.51,.19*r,6,b+4,b+h,0xcf9253);
            if(i%2===0&&i)part(G.taper8,x,b+11,-r*.55,r*.099,2*h-17,r*.099,0xbe7840);
          }
          for(const k of sides)wall(k*r*.72,0,5,.97*r,b+6,b+16,0xc18145);
        }
        wall(-9,4,16,12,30,56,0xd69d5d);
        wall(5,4,14,11,30,50,0xbc743b);
        for(let j=0;j<6;j++)box(-16+j*2.7,56,4,1.5,2+j%3,12,0xd69d5d);
      }else if(a.kind==='tree'){
        const white=0xf5eee0;
        part(G.taper8,0,3,0,21,18,21,white);
        solid(0,0,28,28,-6,12);
        part(G.cyl,0,43,0,5,67,5,0x58a0b4);
        solid(0,0,11,11,12,77);
        circle(18,(u,v,t,i)=>{
          bar(u*15,6,v*15,u*7,45,v*7,1.25,white);
          bar(u*7,45,v*7,u*15,70,v*15,1.35,white);
          bar(u*15,70,v*15,u*27,88+6*Math.cos(t*6),v*27,1.15,white);
          bar(u*7,45,v*7,Math.sin(t+.7)*15,70,Math.cos(t+.7)*15,.64,0xb7d1d2);
        });
        for(const [h,r] of [[31,10],[45,7],[63,13],[76,19]])part(G.crown,0,h,0,r,10,r,white);
        const globe=new THREE.SphereGeometry(20,24,16);
        part(globe,0,93,0,1,1,1,0xffbc3d);
        for(let i=-2;i<=2;i++)part(G.crown,0,93+i*6,0,Math.sqrt(400-36*i*i)*.95,3,Math.sqrt(400-36*i*i)*.95,0xffdd74);
        solid(0,0,34,34,73,112);
        globe.dispose();
      }else if(a.kind==='court'||a.kind==='inn'){
        const court=a.kind==='court',col=court?0xd7a870:0x85776a,h=court?38:19;
        // Protect an actual central passage all the way through the gate.
        const lo=Math.min(-10,...[-44,0,44].map(x=>bed(x,0)-6));
        for(const k of sides){
          wall(k*11,0,8,10,lo,h,col);
          wall(k*30,3,30,8,lo,h*.54,col);
          if(court)spire(k*46,3,44,4.5);
          else part(G.cyl,k*45,6,3,5,20,5,col);
          for(let j=0;j<5;j++)for(let n=0;n<(court?2:1);n++){
            const x=k*(18+j*5.8),b=n*9;
            box(x,b+4,-1.22,4.5,6,.65,court?blue:iron);
            part(G.half,x,b+7,-1.22,2.26,2,.38,court?blue:iron);
            box(x,b+3.4,-1.6,2.9,5.2,.24,0x363944);
            part(G.scenicArch,x,b+7,-1.65,2.35,2.1,1,lime);
          }
          if(court){
            box(k*11,h*.5,-5.22,6,h-3,.5,blue);
            for(let j=0;j<7;j++)box(k*11,4+j*5,-5.58,2.8,2.8,.36,j%2?teal:lime,0,0,.785);
          }
        }
        wall(0,0,14,10,h*.70,h,col);
        part(G.scenicArch,0,h*.70,-5.32,7,h*.23,7,court?teal:lime);
        if(court){
          for(const k of sides)box(k*7,h*.35,-5.48,.52,h*.7,.5,teal);
          for(let i=0;i<13;i++)box(-12+2*i,h-1,-5.91,1,1,.4,lime,0,0,.785);
        }
        box(0,h-1,-5.4,31,2,.8,court?teal:col);
        // The two side halls leave a clear line through the iwan.
        for(const side of sides){
          wall(side*23,21,24,19,lo,h*.85,col);
          dome(side*23,h*.85,21,11,court?teal:0x9c8d7a);
        }
        if(!court){
          for(const side of sides)for(let j=0;j<5;j++){
            box(side*11,2+j*3,-5.3,7,.45,.85,0x665c53);
          }
        }
      }else if(a.kind==='tower'){
        spire(0,0,68,10);
        wall(24,8,26,22,-7,13,0xcc995c);
        dome(24,13,8,10,teal);
      }else if(a.kind==='crown'){
        for(const [x,z,r] of [[0,0,11],[35,12,6],[-28,-16,7]]){
          const b=bed(x,z);
          part(G.cyl,x,b+1,z,r,6,r,0xeaddc5);
          part(G.cone,x,b+6,z,r+.5,5,r,lime);
          for(const h of [1,3.7])part(G.cyl,x,b+h,z,r+.14,.46,r+.14,0x9d4838);
          box(x,b+2,z-r,2,4,.45,iron);
          solid(x,z,1.6*r,1.6*r,b-3,b+5);
        }
        // An openwork roof crown with two crossing sets of bowed spars.
        for(const k of sides)wall(17*k,12,3,3,-6,35,rust);
        for(const z of [11,13])part(G.crown,0,43,z,19,21,19,0xbd592b,0,Math.PI/2);
        for(const i of [-6,0,6])for(const k of sides){
          bar(i,43+k*18,12,i,43,5,1.45,gold);
          bar(k*18,43+i,12,0,43+i,5,1.45,gold);
        }
      }else {
        const lift=a.kind==='lift',h=lift?63:39;
        for(const k of sides){
          const x=k*41;
          wall(x,0,10,14,-10,6,0x888178);
          for(const d of sides){
            wall(x,d*5,2,2,6,h,iron);
            for(let j=0;j<6;j++)bar(x,6+(h-6)*j/6,d*5,x,6+(h-6)*(j+1)/6,-d*5,.85,rust);
          }
          box(x,h,0,6,3,21,iron);
        }
        for(const d of sides){
          for(const k of sides)bar(k*42,h,7*d,0,h-4,7*d,lift?.4:1.7,iron);
          if(!lift)box(0,h+4,d*7,104,3,2,rust);
          const x=d*(d<0?18:6),b=h-12;
          box(x,b+5,d*7,1,10,1,iron);
          box(x,b,d*7,9,7,6,lift?0xcb3a23:0xcd8426);
          box(x,b+1,d*7,9.2,2.7,6.2,0x263e52);
          for(const k of sides)box(x+k*2,b+1,d*7,.35,3,6.4,lime);
          if(!lift)wall(d*14,0,22,7,-5,6,d>0?rust:0x476365);
        }
      }
      const mesh=new THREE.Mesh(m.build(),material);
      mesh.position.set(a.x,y,a.z);mesh.rotation.y=a.yaw;
      mesh.userData.relic=a;parent.add(mesh);active.push(a);
    }
    return active;
  }
  root.WindRelics={sites,build,anchor,branch};
})(globalThis);
