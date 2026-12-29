/* A compact fictional atlas: cultural landscapes connected by a freely chosen web of roads. */
(() => {
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
 const additions=[
  {id:'kanazawa',name:'雨と格子、現代金沢',key:'azure',top:0x727b96,hor:0xdec5b2,ground:0x829477,road:0x8e9290,verge:0xb0afa0,track:15},
  {id:'shikoku',name:'四国・藍の川と山の集落',key:'fergana',top:0x5b8b9d,hor:0xc5dcc7,ground:0x57754b,road:0xa89b76,verge:0x7c935b,track:12},
  {id:'ainu',name:'北の森と湖、アイヌ文化の景色',key:'karakol',top:0x6c8ca1,hor:0xd9d6d7,ground:0x738764,road:0xa39a7a,verge:0x82936e,track:11},
  {id:'hagiang',name:'ハジャン・蒼い川と岩の高原',key:'tianshan',top:0x648b9d,hor:0xd3c9b0,ground:0x637c54,road:0xa39d8b,verge:0x8c9c76,track:13},
  {id:'inner',name:'アンコールの奥、根と回廊',key:'fergana',top:0x526f78,hor:0xc5cfac,ground:0x4f6e45,road:0x99906f,verge:0x72825b,track:12},
  {id:'thai',name:'タイの水郷と夕映えの塔',key:'village',top:0x985f93,hor:0xf2ba85,ground:0x87946a,road:0xb3a282,verge:0x9da883,track:15},
  {id:'ryukyu',name:'琉球・赤瓦と曲がる城壁',key:'aktau',top:0x6e74a6,hor:0xe5b98f,ground:0x809060,road:0xbda77c,verge:0x9eab75,track:12},
  {id:'okinawa',name:'沖縄・珊瑚の海と港町',key:'issyk',top:0x3d9fbd,hor:0xc4e9dc,ground:0x86aa71,road:0xc9ba90,verge:0xa9c592,track:13},
 ];
 function create(routes,main,dock,oldZones){
  const zones=oldZones.concat(additions).map(z=>({...z,...WindRegionalAtmosphere.profiles[z.id]}));
  const {nodes,roads,bridge}=WindIslands.connect(routes,main,dock,zones);
  const junctions=nodes.filter(n=>n.edges.length>2);
  function near(x,z){
   // Only the road on the ground shapes the relief under the high flyover.
   const p=routes.nearest(x,z,null,170);
   const r=p?.path===bridge&&p.s<3800||p?.path===WindTokyo.path?routes.nearest(x,z,null,170,false,false,main.id):p;
   if(!r)return {path:main,d:200,y:24,side:200,s:0};
   r.side=(x-r.cx)*r.nx+(z-r.cz)*r.nz;
   return r;
  }
  // Terrain vertices only need the three weights. Keep their scratch
  // arrays private and copy values out for district and weather snapshots.
  const distances=new Float64Array(4),order=new Int32Array(4);
  const localWeights=Array.from({length:3},()=>({zone:null,w:0,index:0}));
  function blendAt(x,z){
   distances.fill(Infinity);
   for(let i=0;i<zones.length;i++){
    const q=zones[i],dx=x-q.x,dz=z-q.z,d=dx*dx+dz*dz;
    if(d>distances[3])continue;
    let j=3;
    while(j>0&&d<=distances[j-1]){
     distances[j]=distances[j-1];order[j]=order[j-1];j--;
    }
    distances[j]=d;order[j]=i;
   }
   const edge=Math.sqrt(distances[3])/1000;
   let sum=0;
   for(let i=0;i<3;i++){
    const item=localWeights[i],v=edge-Math.sqrt(distances[i])/1000;
    item.index=order[i];item.zone=zones[order[i]];
    item.w=Math.max(.0000001,v*v*v*v);sum+=item.w;
   }
   for(const item of localWeights)item.w/=sum;
   return localWeights;
  }
  function previousColour(weights,key){
   const [,b,c]=weights,denom=Math.max(.000001,1-weights[0].w);
   let value=0;
   for(let shift=0;shift<=16;shift+=8){
    value|=Math.round((((b.zone[key]>>shift)&255)*b.w+((c.zone[key]>>shift)&255)*c.w)/denom)<<shift;
   }
   return value;
  }
  function stage(x,z){
   const weights=blendAt(x,z).map(item=>({...item}));
   const [first,b,c]=weights,blend=first.w,previous={...b.zone};
   for(const key of ['top','hor','ground','road','verge'])previous[key]=previousColour(weights,key);
   for(const key of ['ruts','track'])previous[key]=(b.zone[key]*b.w+c.zone[key]*c.w)/Math.max(.000001,1-blend);
   return {...first.zone,index:first.index,previous,blend,weights};
  }
  const squares=junctions.filter(n=>n.plaza);
  function plazaAt(x,z){let best=null,d=Infinity;for(const n of squares){const r=Math.hypot(x-n.x,z-n.z);if(r<96&&r<d){best=n;d=r;}}return best;}
  function surface(x,z,feet=Infinity){
   // The narrower branch must not hide the wider parent road's shoulder at a fork.
   let best=null,score=Infinity;
   for(const r of routes.candidates(x,z)){
    if(r.path.realm!=='monsoon'||r.d>r.half+.5||feet<r.y-.8)continue;
    const rank=Number.isFinite(feet)?Math.abs(feet-r.y-.14):-r.y;
    if(rank<score){best=r;score=rank;}
   }return best;
  }
  function ground(h,x,z,p){
   for(const n of junctions)if(n.plaza&&Math.abs(x-n.x)<145&&Math.abs(z-n.z)<145){
    h=mix(h,n.y-.45,1-smooth(104,145,Math.hypot(x-n.x,z-n.z)));
   }
   // Cut the slopes away from the whole riding corridor. Leave water under spans.
   const weight=1-smooth(p.path.segments[0].half+16,p.path.segments[0].half+49,p.d);
   return mix(h,p.y-.85,weight*smooth(p.y-26,p.y-10,h));
  }
  function departure(id){
   if(id==='crossing'||id==='return'){
    const dir=id==='crossing'?1:-1,p=routes.at(bridge,dir===1?85:bridge.length-155);
    return {...p,yaw:Math.atan2(p.tx*dir,p.tz*dir)};
   }
   const node=nodes.find(n=>n.id===id),edge=node.edges[0];
   const approach={bay:450,edo:355,angkor:550,straits:580,khaosan:540,donmueang:540,inner:400,thai:460,ryukyu:425,shikoku:385};
   const dir=node.ring?1:-edge.dir;
   const p=routes.at(edge.path,edge.s-dir*(approach[id]??320));
   return {...p,yaw:Math.atan2(p.tx*dir,p.tz*dir)};
  }
  function terrain(id,p,x,z){const q=zones.find(q=>q.id===id),d=Math.hypot(x-q.x,z-q.z),wave=Math.sin(x/95)*Math.cos(z/113);
   if(id==='kanazawa')return 23+wave*.65;
   if(id==='shikoku'){const v=(x-q.x)*.7+(z-q.z)*.7;return 18+145*smooth(70,350,Math.abs(v))+wave*12;}
   if(id==='ainu')return 25+wave*1.5+22*smooth(190,470,d);
   if(id==='hagiang'){const v=(x-q.x)*.75-(z-q.z)*.66;return 12+240*smooth(75,330,Math.abs(v))+45*Math.sin(z/85)**2*smooth(100,310,Math.abs(v));}
   if(id==='inner')return 25+wave*4+12*smooth(130,430,d);
   if(id==='thai')return 18+wave*.3;
   if(id==='ryukyu')return 27+wave*2+40*smooth(90,300,d);
   if(id==='okinawa')return mix(24+wave,-38,smooth(100,340,(x-q.x)*.5-(z-q.z)*.85));
   return null;
  }
  const weather=(x,z,t)=>WindRegionalAtmosphere.weather(stage(x,z),t);
  const waterPatches=[];
  const pond=(id,dx,dz,hw,hd,water,yaw=0)=>{const n=nodes.find(n=>n.id===id);waterPatches.push({x:n.x+dx,z:n.z+dz,yaw,hw,hd,water,floor:water-3,kind:id+'-water'});};
  pond('kanazawa',175,0,18,160,24,.35);pond('ainu',58,-212,120,85,27,-.266);
  pond('shikoku',-76,-185,160,28,21,-.39);pond('hagiang',185,-30,26,260,17,.35);
  pond('inner',-155,-20,35,170,23,.25);pond('thai',130,80,45,210,18,.35);
  pond('ryukyu',-150,-80,70,35,30,-.1);pond('okinawa',-205,70,140,110,20,-1.24);
  function build(ctx){
   const {THREE,G,M,Merger,parent,panel,stone,glass,light,part,block,move,roof,tree,sign,quad,beam,safeBox,heightAt,waterAt,addSolid,stats}=ctx;
   const labelIndex={kanazawa:8,shikoku:9,inner:10,thai:11,ryukyu:12,okinawa:13,ainu:14,hagiang:15};
   const frame=n=>({...n,yaw:n.yaw});
   const sites=(n,r=155,count=18)=>Array.from({length:count},(_,i)=>{const a=i/count*Math.PI*2+.27,q=frame(n);return move(q,Math.cos(a)*(r+i%3*22),Math.sin(a)*(r+i%3*22));}).filter(p=>safeBox(p.x,p.z,p.yaw,28,30)&&stage(p.x,p.z).id===n.id&&(waterAt(p.x,p.z)===null||heightAt(p.x,p.z)>=waterAt(p.x,p.z)));
   const plazas=new Merger(),rims=[];
   for(const n of junctions.filter(n=>n.plaza)){
    const q=stage(n.x,n.z),first=plazas.p.length;
    const grass=new THREE.Color(q.previous.ground).lerp(new THREE.Color(q.ground),q.blend);
    const dirt=new THREE.Color(q.previous.road).lerp(new THREE.Color(q.road),q.blend);
    plazas.add(G.cyl,M(n.x,n.y-.48,n.z,0,82,1.15,82),dirt);
    for(let i=first;i<plazas.p.length;i+=3){
     const radius=Math.hypot(plazas.p[i]-n.x,plazas.p[i+2]-n.z);
     rims.push(grass.r,grass.g,grass.b,radius/82);
    }
    for(let i=0,count=0;i<16&&count<3;i++){const angle=i/16*Math.PI*2,p=move(frame(n),Math.sin(angle)*105,Math.cos(angle)*105);if(!safeBox(p.x,p.z,p.yaw,2,2))continue;const id=n.id;if(!labelIndex[id])break;block(p,1.1,3,1.1,0xa1a78c);sign(p,heightAt(p.x,p.z)+4,labelIndex[id],9,3);count++;}
   }
   const floorGeo=plazas.build();
   floorGeo.setAttribute('rim',new THREE.Float32BufferAttribute(rims,4));
   const floor=new THREE.Mesh(floorGeo,WindCoastalLight.junction(THREE,ctx.sky));
   floor.userData.monsoon=true;floor.userData.sceneryKind='plazas';floor.userData.surface='atlas-plaza';parent.add(floor);
   const nBy=id=>nodes.find(n=>n.id===id);
   for(const p of sites(nBy('kanazawa'))){roof(p,21,9,24,0x9d856b,0x545e63);const y=heightAt(p.x,p.z);for(let k=-4;k<=4;k++){const a=move(p,-11,k*2.3);part(G.box,a.x,y+5,a.z,a.yaw,.25,7,.24,0x54463b);}if(Math.sin(p.x)>0){const q=move(p,7,-16);block(q,18,13,16,0xa6b9b7);glass.add(G.box,M(q.x,y+9,q.z,q.yaw,18.4,7,16.4),0x91b9c2);}}
   const art=sites(nBy('kanazawa'),225,16)[0];if(art){const y=heightAt(art.x,art.z);part(G.cyl,art.x,y+5,art.z,0,44,10,44,0xc5d1cb);addSolid(art.x,art.z,0,44,44,y,y+10);part(G.cyl,art.x,y+11,art.z,0,45,1.5,45,0xe0ded1);sign(move(art,0,-47),y+7,8,17,5);}
   for(const id of ['shikoku','hagiang']){const n=nBy(id);for(const p of sites(n,205,22)){roof(p,16,6,18,id==='shikoku'?0x8c7c5f:0xa2987b,0x5d6555);tree(move(p,25),23);}
    for(let k=0;k<7;k++){
     const p=move(frame(n),(k%2?1:-1)*(220+k%3*35),-220+k*70),y=heightAt(p.x,p.z);
     const h=id==='hagiang'?150+k%3*45:90+k%3*24,r=30+k%3*12;
     if(!safeBox(p.x,p.z,p.yaw,r,r))continue;
     WindIslandVista.limestone(stone,p,y,r,r*.75,h,10,id);
     addSolid(p.x,p.z,p.yaw,r,r*.75,y,y+h);
    }
   }
   const northern=nBy('ainu');for(const p of sites(northern,145,22)){roof(p,15,5,19,0x877b59,0x9a8f68);const y=heightAt(p.x,p.z);block(move(p,0,12),7,3,5,0x8b805d,y);}
   for(const n of [northern,nBy('shikoku'),nBy('hagiang')])for(let i=0;i<44;i++){const a=i/44*Math.PI*2,p=move(frame(n),Math.cos(a)*(120+i%4*25),Math.sin(a)*(120+i%4*25));if(!safeBox(p.x,p.z,p.yaw,12,12))continue;const y=heightAt(p.x,p.z),h=19+i%7;
    if(n.id==='ainu'){part(G.cyl,p.x,y+h/2,p.z,0,.45,h,.45,0xd8dace);addSolid(p.x,p.z,0,.45,.45,y,y+h);for(let j=0;j<4;j++)part(G.box,p.x,y+3+j*4,p.z,0,.95,.18,.95,0x576860);part(G.ico,p.x,y+h,p.z,0,9,6,9,0x769374);}
    else tree(p,23+i%7);
   }
   const inner=nBy('inner');for(const p of sites(inner,145,26)){const y=heightAt(p.x,p.z);block(p,19,12,21,0x7d8869,y);for(let k=0;k<3;k++){const q=move(p,(k-1)*6,-11);block(q,2,13,3,0x68785d,y);}
    const q=move(p,0,7);tree(q,30);for(const side of [-1,1])beam([q.x,y+24,q.z],[p.x+side*10,y,p.z],.65,0x786f52);
   }
   const tha=nBy('thai');for(const p of sites(tha,160,24)){roof(p,17,7,25,0xada17d,0x9e6954);tree(move(p,24),23,true);}
   const wat=sites(tha,230,22)[0];if(wat){const y=heightAt(wat.x,wat.z);block(wat,38,12,42,0xc4b17c,y);for(let k=0;k<5;k++){const r=16-k*2.7;part(G.taper8,wat.x,y+16+k*8,wat.z,wat.yaw,r,10,r,0xb2995f);addSolid(wat.x,wat.z,wat.yaw,r,r,y+11+k*8,y+21+k*8);}}
   const ryu=nBy('ryukyu');for(const p of sites(ryu,155,24)){roof(p,20,6,22,0xc4b797,0xa7634c);const y=heightAt(p.x,p.z);for(const side of [-1,1])block(move(p,side*15),3,2.5,30,0xb2b49b,y);tree(move(p,22),22,true);}
   const castle=sites(ryu,235,26)[0];if(castle){const y=heightAt(castle.x,castle.z);for(let k=0;k<3;k++)block(castle,92-k*17,9,65-k*10,0xb9bda6,y+k*9);const q={...castle};roof(q,38,16,42,0xac5644,0xb86a4d);sign(move(q,0,-25),y+10,12,18,5);}
   const oki=nBy('okinawa');for(const p of sites(oki,165,22)){roof(p,18,6,24,0xc2c3aa,0xb46f56);const y=heightAt(p.x,p.z);if(Math.sin(p.z)>0)block(move(p,14),15,16,19,0xc1d1c7,y);tree(move(p,25),22,true);}
   for(let i=0;i<7;i++){const p=move(frame(oki),205+i*24,-150+i%3*45),y=heightAt(p.x,p.z);if(safeBox(p.x,p.z,p.yaw,12,12)){part(G.ico,p.x,y+4,p.z,0,12,8,9,0xc5c9ad);addSolid(p.x,p.z,0,12,9,y,y+12);}}
   const heroSite=(n,r=30)=>[98,-98,145,-145].map(x=>move(frame(n),x,n.ring?-96:95)).find(p=>safeBox(p.x,p.z,p.yaw,r,r)&&(waterAt(p.x,p.z)===null||heightAt(p.x,p.z)>=waterAt(p.x,p.z)));
   // Landmarks sit ahead of each arrival, so choosing a district reveals its character immediately.
   const modern=heroSite(nBy('kanazawa'),26);if(modern){const y=heightAt(modern.x,modern.z);block(modern,32,65,28,0xb4c6c6,y);glass.add(G.box,M(modern.x,y+38,modern.z,modern.yaw,32.3,43,28.3),0x89b2bf);for(let k=0;k<7;k++)block(modern,33,.6,29,0xd4c9a6,y+10+k*8);sign(move(modern,0,-16),y+20,8,25,7);}
   const entrance=(n,kind)=>{
    const line=n.edges[0],at=routes.at(line.path,line.s+(n.ring?-1:line.dir)*175);
    const p={...at,yaw:Math.atan2(at.tx,at.tz)},y=p.y,ruin=kind==='ruin';
    const col=ruin?0x77816a:0x962e21,trim=ruin?0xb39f79:0xf4be62;
    const course=(h,w,t,d,c)=>part(G.box,p.x,y+h,p.z,p.yaw,w,t,d,c);
    for(const side of [-1,1]){
     const q=move(p,side*49);
     if(!block(q,18,34,26,col,y))continue;
     // Paint both approaches on the existing piers. Keep their inner edges clear.
     for(const face of [-1,1]){
      const wall=move(q,0,face*13.05);
      panel(wall,y+3,18,6,ruin?0x525d4d:0x71695d,false,true);
      for(const h of [6,29,32])panel(wall,y+h,18,.85,trim,false,true);
      for(const x of [-6,0,6]){
       panel(move(wall,x),y+17.5,4.3,21,ruin?0x606a52:0xc24a32,false,true);
       panel(move(wall,x+1.4,face*.05),y+17.5,.42,21,trim,false,true);
      }
     }
    }
    course(36,116,5,28,col);addSolid(p.x,p.z,p.yaw,58,14,y+33.5,y+38.5);
    course(34.2,117,.8,29,trim);
    if(ruin){
     course(38.5,119,1.6,30,0x647356);
     for(let k=0;k<5;k++){
      const r=20-k*2.6;
      part(G.taper8,p.x,y+42+k*7,p.z,p.yaw,r,10,r,0x939e7d);
      part(G.cyl,p.x,y+40+k*7,p.z,p.yaw,r+.3,1.5,r+.3,0x6a7259);
      addSolid(p.x,p.z,p.yaw,r,r,y+37+k*7,y+47+k*7);
     }
     for(const side of [-1,1])for(let k=0;k<3;k++){
      const q=move(p,side*45),r=12-k*3;
      part(G.taper8,q.x,y+42+k*5,q.z,q.yaw,r,7,r,0x7f896c);
      addSolid(q.x,q.z,q.yaw,r,r,y+38.5+k*5,y+45.5+k*5);
     }
    }else{
     // A single hipped roof. The red tile courses kick up at the corners
     // and converge on a short pale ridge, with a dark lining underneath.
     const sections=[[-19,38.1,61],[-19,39,61],[-10,41.4,54],[0,47,42],
                     [10,41.4,54],[19,39,61],[19,38.1,61]];
     const roofPoint=([z,h,w],u)=>({...move(p,w*u,z),y:y+h+2.8*Math.abs(u)**6*Math.abs(z)/19});
     for(let i=0;i<24;i++){
      const u=i/12-1,v=(i+1)/12-1;
      for(let j=0;j<sections.length;j++){
       const a=sections[j],b=sections[(j+1)%sections.length];
       const l=roofPoint(a,u),r=roofPoint(a,v),m=roofPoint(b,u),t=roofPoint(b,v);
       const colour=j===6?0x603727:j===0||j===5?0xf1c68a:i%2?0xc3502c:0xae4526;
       stone.tri(l,m,r,colour);stone.tri(r,m,t,colour);
      }
     }
     for(const side of [-1,1]){
      const centre={...move(p,side*53,0),y:y+41};
      for(let i=0;i<sections.length;i++){
       stone.tri(centre,roofPoint(sections[i],side),roofPoint(sections[(i+1)%sections.length],side),0xa23a23);
      }
      const tip=move(p,side*42);
      part(G.box,tip.x,y+48,tip.z,p.yaw,3,4,3,0xf3c576);
      panel(move(p,0,side*14.05),y+36.6,16,3.4,0x253f36,false,true);
      for(const x of [-5,0,5])panel(move(p,x,side*14.13),y+36.6,1.6,2.1,trim,false,true);
     }
     course(47,86,1.4,2.5,0xefd0a0);
     addSolid(p.x,p.z,p.yaw,61,19,y+38.1,y+42);
     addSolid(p.x,p.z,p.yaw,54,10,y+42,y+47.7);
    }
   };
   entrance(nBy('inner'),'ruin');entrance(nBy('ryukyu'),'red');
   const high=heroSite(nBy('thai'),30);if(high){const y=heightAt(high.x,high.z);block(high,32,14,35,0xc3b189,y);for(let k=0;k<7;k++){const r=17-k*2;part(G.taper8,high.x,y+19+k*8,high.z,high.yaw,r,12,r,0xbc9d65);addSolid(high.x,high.z,high.yaw,r,r,y+13+k*8,y+25+k*8);}}
   const beacon=heroSite(nBy('okinawa'),20);if(beacon){const y=heightAt(beacon.x,beacon.z);part(G.cyl,beacon.x,y+23,beacon.z,0,7,46,7,0xdce5d8);addSolid(beacon.x,beacon.z,0,7,7,y,y+46);part(G.cyl,beacon.x,y+47,beacon.z,0,9,4,9,0xb96656);addSolid(beacon.x,beacon.z,0,9,9,y+45,y+49);}
   // A broad suspension-style riding bridge over the emerald river, with cables outside the dodge space.
   const gorge=roads.find(p=>p.id==='atlas-inland');
   for(const side of [-1,1]){let previous=null;for(let i=0;i<=12;i++){const s=110+i*15,p=routes.at(gorge,s),x=p.x-p.tz*side*34,z=p.z+p.tx*side*34,h=p.y+13+7*Math.abs(i/12-.5)*2,a=[x,h,z];if(previous)beam(previous,a,.12,0x766950);previous=a;if(i%3===0){const q={...p,x,z,yaw:Math.atan2(p.tx,p.tz)};block(q,1.1,21,1.1,0x857455,p.y);}}
   }
   const lake=nBy('ainu');for(const side of [-1,1]){const p=move(frame(lake),side*65,-130);if(safeBox(p.x,p.z,p.yaw,12,12)){const y=heightAt(p.x,p.z);for(let i=0;i<3;i++){const q=move(p,i*5,0);part(G.cyl,q.x,y+17,q.z,0,.5,34,.5,0xe2e4d8);addSolid(q.x,q.z,0,.5,.5,y,y+34);part(G.ico,q.x,y+34,q.z,0,8,8,8,0x73967c);}}}
   // A dusk post-town along the original rural road, kept outside every new crossroads.
   for(let s=main.stops.edo-420,i=0;s<main.stops.edo+90;s+=43,i++){
    const p=routes.at(main,s);
    for(const side of [-1,1]){
     const q={...p,x:p.x-p.tz*side*65,z:p.z+p.tx*side*65,yaw:Math.atan2(p.tx,p.tz)};
     if(!safeBox(q.x,q.z,q.yaw,15,18))continue;
     roof(q,17,6,25,0x8d7255,0x5e5748);
     const y=heightAt(q.x,q.z),front=move(q,side*8.74);
     block(front,3.6,.43,26,0x483937,y+4.91,false);
     for(let k=-2;k<=2;k++){
      const screen=move(front,0,k*4.3);
      panel(screen,y+2.96,3.67,2.76,k===0?0x4a3529:0xe6934e,k!==0&&i%3!==0);
      const rail=move(screen,side*.14);
      panel(rail,y+2.9,3.7,.17,0x493327);
      panel(rail,y+2.94,.19,2.77,0x493327);
     }
     const lamp=move(front,side*1.36,-9);
     part(G.ico,lamp.x,y+3.84,lamp.z,0,.64,.98,.64,0xff863b,true);
     sign(move(q,side*9.8,-12),y+5,i%2?1:2,5,3);
    }
   }
   stats.atlasNodes=nodes.length;stats.atlasRoads=roads.length;stats.regions=zones.length;
  }
  function drawMap(svg,position){
   const X=WindIslands.X,k=.0245,x=v=>366+v*k,z=v=>81+v*k;
   const el=(tag,attrs,parent=svg)=>{
    const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,v]of Object.entries(attrs))n.setAttribute(key,String(v));
    parent.append(n);return n;
   };
   svg.replaceChildren();svg.setAttribute('viewBox','0 0 500 475');
   svg.setAttribute('aria-label','東京湾からマレー半島へ。地名を選んで出発');
   for(let i=0;i<2;i++)for(const [r,...line]of WindIslands.shores){
    el('polyline',{points:line.map(([a,b])=>x(a)+','+z(b)).join(' '),fill:'none',stroke:i?'#465d50':'#3a5a58','stroke-linecap':'round','stroke-linejoin':'round','stroke-width':2*r*k+(i?0:8)});
   }
   const text=(x,y,str,size,colour,parent=svg,align='middle')=>{
    const e=el('text',{x,y,fill:colour,'font-size':size,'text-anchor':align,stroke:'#193338','stroke-width':3,'paint-order':'stroke','stroke-linejoin':'round'},parent);e.textContent=str;
   };
   for(const rings of WindTokyoCoast){
    const d=rings.map(line=>'M'+line.map(([a,b])=>x(a)+','+z(b)).join('L')+'Z').join('');
    el('path',{d,fill:'#465d50','fill-rule':'evenodd'});
   }
   text(26,32,'N ↑',14,'#8fc3bf');text(141,105,'東 シ ナ 海',15,'#8cbabb');text(343,404,'南 シ ナ 海',16,'#8cbabb');
   for(const path of [WindTokyo.path,main,...roads])el('polyline',{
    points:path.points.filter((p,i)=>i%5===0||i===path.points.length-1).map(p=>x(p.x-X)+','+z(p.z)).join(' '),
    fill:'none',stroke:path===bridge?'#efab65':path.closed?'#ead7ae':'#9ec5b2','stroke-width':path===bridge?4:path.closed?2.5:1.8});
   const labels={toyosu:['東京湾・豊洲',-17,-3],crossing:['潮風大橋',-18,4],bay:['外港',17,6],edo:['江戸',19,19],angkor:['アンコール',15,19],khaosan:['カオサン',0,31],donmueang:['空港',0,-20],straits:['マレー半島',3,32],kanazawa:['金沢',-2,-20],shikoku:['四国',18,13],ainu:['北の湖',0,-21],hagiang:['ハジャン',0,-21],inner:['遺跡の奥',18,1],thai:['タイ水郷',-2,31],ryukyu:['琉球',18,7],okinawa:['沖縄',16,6]};
   for(const id in labels){
    const p=id==='toyosu'?WindTokyo.path.points[0]:id==='crossing'?routes.at(bridge,1350):zones.find(q=>q.id===id);
    const [str,dx,dy]=labels[id],u=x(p.x-X),v=z(p.z);
    const g=el('g',{'data-atlas-warp':id,role:'button',tabindex:0,'aria-label':str+'から出発',style:'cursor:pointer'});
    el('circle',{cx:u,cy:v,r:15,fill:'transparent'},g);
    el('circle',{cx:u,cy:v,r:8,fill:'#193338',stroke:id==='crossing'?'#ffb66e':'#ffdfab','stroke-width':2.5},g);
    text(u+dx,v+dy,str,16,'#fff5dd',g,dx>10?'start':dx< -10?'end':'middle');
   }
   el('circle',{cx:x(position.x-X),cy:z(position.z),r:5.5,fill:'#fff',stroke:'#28a69f','stroke-width':2,'pointer-events':'none'});
  }
  function reset(P){P.atlasTurn=null;P.atlasNodeLock=null;}
  function choice(P,reach){
   let best=null;
   for(const n of junctions){
    const dx=n.x-P.pos.x,dz=n.z-P.pos.z;
    if(n===P.atlasNodeLock||Math.abs(dx)>reach||Math.abs(dz)>reach||Math.abs(P.pos.y-n.y)>16)continue;
    const d=Math.hypot(dx,dz),ahead=dx*Math.sin(P.yaw)+dz*Math.cos(P.yaw);
    if(d>reach||ahead< -8||best&&best.d<d)continue;
    const exits=[];
    for(const e of n.edges){
     const p=routes.at(e.path,e.s+e.dir*65),yaw=Math.atan2(p.tx*e.dir,p.tz*e.dir);
     const angle=Math.atan2(Math.sin(yaw-P.yaw),Math.cos(yaw-P.yaw));
     if(Math.abs(angle)<2.70)exits.push({e,angle});
    }
    exits.sort((a,b)=>Math.abs(a.angle)-Math.abs(b.angle));
    if(exits.length)best={n,d,ahead,exits};
   }
   return best;
  }
  function hint(P){
   if(P.atlasTurn)return null;
   const c=choice(P,210);
   if(!c)return null;
   const exit=c.exits.find(a=>a.e.path.id!==P.routeTrack&&Math.abs(a.angle)>.29);
   if(!exit)return null;
   return {side:-Math.sign(exit.angle),distance:Math.max(0,c.d-85),path:{name:exit.e.path===bridge?'潮風大橋・'+(exit.e.dir>0?'列島へ':'東京へ'):exit.e.to.name}};
  }
  function guide(P,steer,dt){
   if(P.braking){reset(P);return false;}
   if(P.atlasNodeLock&&Math.hypot(P.pos.x-P.atlasNodeLock.x,P.pos.z-P.atlasNodeLock.z)>150)P.atlasNodeLock=null;
   if(!P.atlasTurn){
    const c=choice(P,95);
    if(!c)return false;
    const {n,d,exits}=c,held=Math.abs(steer)>.62&&P.hold>.52;
    let edge=held&&exits.find(v=>v.e.path.id!==P.routeTrack&&v.angle*steer<-.16)?.e;
    // A feeder ends here. Carry speed onto the most natural road when the reins are neutral.
    const arriving=n.edges.some(e=>!e.path.closed&&e.path.id===P.routeTrack);
    if(!edge&&arriving&&d<41)edge=exits[0].e;
    if(!edge)return false;
    P.atlasTurn={node:n,edge};P.atlasNodeLock=n;
   }
   const {node,edge}=P.atlasTurn;
   const d=Math.hypot(node.x-P.pos.x,node.z-P.pos.z);
   const u=routes.at(edge.path,edge.s+edge.dir*18),dx=P.pos.x-node.x,dz=P.pos.z-node.z;
   const along=(dx*u.tx+dz*u.tz)*edge.dir,off=Math.abs(dx*u.tz-dz*u.tx);
   if(d>145||along>75&&off<edge.path.segments[0].half-1){
    P.routeTrack=edge.path.id;P.routeOffset=0;P.atlasTurn=null;return false;
   }
   const look=Math.min(130,Math.max(12,along+33,48-off*.62));
   const target=routes.at(edge.path,edge.s+edge.dir*look),goal=Math.atan2(target.x-P.pos.x,target.z-P.pos.z);
   const angle=Math.atan2(Math.sin(goal-P.yaw),Math.cos(goal-P.yaw));
   P.yaw+=clamp(angle*4,-1.48,1.48)*dt;P.reinVergeScale=.1;
   P.assistLean=mix(P.assistLean,clamp(-angle*.4,-.3,.3),1-Math.exp(-8*dt));return true;
  }
  return{zones,nodes,roads,waterPatches,build,hint,bridge,near,stage,blendAt,previousColour,ground,plazaAt,surface,departure,terrain,weather,guide,reset,drawMap};
 }
 globalThis.WindAtlas=Object.freeze({create,additions});
})();
