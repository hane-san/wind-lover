// Regional silhouettes and close landmarks. Local frames follow the approach
// road so a roof, beacon or ridge appears ahead before passing to one side.
(() => {
 // The outline of a weathered limestone buttress. Shared courses keep the
 // cracks continuous. Only the upper ledges recede from the broad base.
 function limestone(mesh,p,y,r,depth,h,crown,kind){
  const sea=kind==='straits',spine=kind==='hagiang';
  const phase=Math.sin(p.x*.072+p.z*.015)*3.14;
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),count=15;
  const levels=sea?[0,.07,.18,.49,.71,.86,.94,1]:[0,.14,.26,.53,.69,.82,.94,1];
  const widths=sea?[1,.93,.98,.89,.83,.75,.58,.40]:spine?[1,.92,.89,.79,.64,.55,.39,.21]:[1,.98,.89,.83,.72,.65,.55,.31];
  const tint=sea?[0x435355,0x718680,0x788d88,0x6e807a,0x9da190,0x787c61,0x52633e,0x38704a]:
   spine?[0x334c49,0x46634f,0x5b7162,0x7d8a77,0x63796c,0x54694a,0x366044,0x427454]:
   [0x354b40,0x40634d,0x4f6846,0x768772,0x7b8e79,0x637747,0x426749,0x4a744c];
  const apex={x:p.x+c*r*.21*Math.cos(phase),z:p.z-s*r*.21*Math.cos(phase),y:y+h+crown};
  let previous;
  for(let k=0;k<levels.length;k++){
   const ring=[],u=levels[k];
   for(let j=0;j<count;j++){
    const a=j*2*Math.PI/count;
    const crack=.5+.5*Math.sin(a*5+phase)*Math.cos(2*a-phase);
    const radius=widths[k]*(.96-.16*crack+.035*Math.sin(3*a+2*k));
    const localX=r*(Math.cos(a)*radius+.21*u*u*Math.cos(phase));
    const localZ=depth*(Math.sin(a)*radius+.13*u*u*Math.sin(phase));
    const fold=.54*Math.sin(a*3+phase)+.29*Math.cos(a+phase)+.17*Math.sin(7*a+k);
    ring.push({x:p.x+localX*c+localZ*s,z:p.z-localX*s+localZ*c,
     y:y+(k===0?-3:h*(u+(.046+.022*u)*fold-.07*u**4))});
   }
   for(let j=0;j<count;j++){
    const n=(j+1)%count;
    if(previous){
     const ledge=Math.cos(j*5.87+phase+k*.39),col=tint[ledge>.85&&k>3?Math.min(7,k+1):k-1];
     mesh.tri(previous[j],ring[j],previous[n],col);
     mesh.tri(previous[n],ring[j],ring[n],col);
    }
    if(k===levels.length-1)mesh.tri(ring[j],apex,ring[n],j%3?0x456d44:0x537f46);
   }
   previous=ring;
  }
 }
 function build({THREE:T,G,M,Merger,parent,routes,atlas,path,light,beam,tree,move,part,block,roof,solid,sign,safeBox,heightAt,waterAt,stats,sky}){
  const dx=WindIslands.X;
  let seed=11733;
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const at=(id,s,o)=>{
   const node=atlas.nodes.find(n=>n.id===id),e=node.edges[0],dir=node.ring?1:-e.dir;
   const q=routes.at(e.path,e.s+s*dir);
   return move({...q,yaw:Math.atan2(q.tx*dir,q.tz*dir)},o);
  };
  const clear=(p,w=10,d=w)=>heightAt(p.x,p.z)>1&&waterAt(p.x,p.z)===null&&safeBox(p.x,p.z,p.yaw,w,d);
  const lamp=(p,h,col,r=.8)=>light.add(G.ico,M(p.x,h,p.z,0,r,1.62*r,r),col);
  const drum=(g,p,y,r,h,c)=>part(g,p.x,y,p.z,p.yaw,r,h,r,c);
  const post=(p,y,h,r,c)=>drum(G.cyl,p,y+h/2,r,h,c);
  const cairn=(p,n,h,colour)=>{
   if(!clear(p,22))return;
   const y=heightAt(p.x,p.z);
   for(let i=0;i<n;i++){
    const r=19-i*1.65;
    drum(G.taper8,p,y+i*h+h*.36,r*.74,h,colour);
    drum(G.taper,p,y+(i+1)*h,r*1.34,h*.63,0x654d49);
    for(const side of [-1,1])lamp(move(p,side*r*.69),y+(i+.63)*h,0xffb85a,1);
   }
   drum(G.cone,p,y+n*h+11,2.2,25,0xd9ad68);
   solid(p.x,p.z,p.yaw,14,14,y,y+n*h+9);
  };
  // Coastal fishing craft. The triangular sails lean away from the mast.
  const sails=new Merger(),horizon=new Merger();
  for(const [id,count] of [['okinawa',11],['ryukyu',7],['straits',13],['shikoku',5]]){
   for(let i=0;i<count;i++){
    let p=at(id,(noise()-.4)*1900,(i%2?1:-1)*(240+noise()*690));
    if(WindIslands.coast(p.x,p.z)>-80||routes.nearest(p.x,p.z,null,90))continue;
    const scale=.6+noise()*.86,yaw=noise()*3.14,c=i%2?0xf1d4a3:0xc9744c;
    const v=(x,y)=>new T.Vector3(p.x+Math.sin(yaw)*x*scale,y*scale,p.z+Math.cos(yaw)*x*scale);
    sails.add(G.taper,M(p.x,scale,p.z,yaw,4*scale,3*scale,14*scale,Math.PI),0x654a3c);
    sails.add(G.cyl,M(p.x,11*scale,p.z,yaw,.22,22*scale,.22),0x685953);
    sails.tri(v(0,21),v(-10,4),v(0,3),c);sails.tri(v(.5,18),v(1,3),v(8,5),0xf4e4c8);
   }
  }
  // Broken volcanic skyline. Rings share vertices, with separate snow, rock
  // and woodland bands. Keep entire footprints clear of the nearest route.
  const mass=(x,z,r,h,top,base,snow=false)=>{
   x+=dx;
   if([path,...atlas.roads].some(p=>p.points.some(q=>Math.abs(q.x-x)<r+75&&Math.abs(q.z-z)<r+75)))return;
   const count=17,ring=(k,y)=>Array.from({length:count},(_,i)=>{
    const a=i/count*Math.PI*2,b=(.89+noise()*.18)*r*k;
    return new T.Vector3(x+Math.cos(a)*b,y*h+(noise()-.5)*h*k*.092-8,z+Math.sin(a)*b*.86);
   });
   let prior=ring(1,-.1);
   for(const [k,y,c]of [[.77,.29,base],[.44,.63,top],[.28,.77,top],[.12,.97,snow?0xd5dde1:top],[0,1,snow?0xf9e8cb:top]]){
    const next=ring(k,y);
    for(let i=0;i<count;i++){
     const j=(i+1)%count,col=new T.Color(c).multiplyScalar(.78+noise()*.25);
     horizon.tri(prior[i],next[i],prior[j],col);horizon.tri(prior[j],next[i],next[j],col);
    }
    prior=next;
   }
  };
  mass(-4580,6900,490,380,0x766c83,0x495864,true);
  mass(4150,3520,480,394,0x576572,0x345856,true);
  mass(-1800,3900,410,288,0x58636f,0x414e51,true);
  for(const [id,count,radius,height]of [['hagiang',47,164,320],['shikoku',31,141,193],['ainu',18,187,172],['straits',26,97,182],['ryukyu',11,87,96],['kanazawa',13,138,169]]){
   for(let i=0;i<count;i++){
    const p=at(id,(noise()-.5)*3350,(i%2?1:-1)*(420+noise()*760));
    mass(p.x-dx,p.z,radius*(.68+noise()*.66),height*(.61+noise()*.92),id==='hagiang'?0x647a77:0x496450,0x385445);
   }
  }
  // A recognisable post road, with dark umbrella pines, straw stacks,
  // divided shop fronts and a handful of lit paper lanterns.
  for(let i=0;i<30;i++){
   const p=at('edo',-550+i*44,(i%2?1:-1)*44);
   if(!clear(p,7))continue;
   const y=heightAt(p.x,p.z),h=9+noise()*8;
   post(p,y,h,.58,0x53483a);solid(p.x,p.z,p.yaw,.6,.6,y,y+h);
   for(let j=0;j<4;j++){
    const q=move(p,(j-1.5)*2.9,Math.cos(i+j)*3);
    part(G.ico,q.x,y+h+Math.sin(j)*3,q.z,i,5.8,2.9,5.2,j%2?0x324b3c:0x41583e);
   }
   if(i%3===0){
    const q=move(p,0,13),floor=heightAt(q.x,q.z);
    block(q,.39,4,.39,0x564239,floor);
    lamp(q,floor+4.4,0xff9449,.65);
   }
  }
  for(let i=0;i<12;i++){
   const p=at('edo',-440+i*67,(i%2?1:-1)*308);
   if(clear(p,7))drum(G.cone,p,heightAt(p.x,p.z)+4,6,10,0xc9a24e);
  }
  cairn(at('edo',350,-137),5,9,0xab7051);
  // A monumental timber gate on the approach to the station district.
  const gate=at('kanazawa',-157,84);
  if(clear(gate,37)){
   const y=heightAt(gate.x,gate.z);
   for(const side of [-1,1]){
    const p=move(gate,side*18);
    for(let k=0;k<10;k++){
     const a=move(p,Math.cos(k*.63)*6,Math.sin(k*.63)*6),b=move(p,Math.cos(k*.63+2)*6,Math.sin(k*.63+2)*6);
     beam([a.x,y,a.z],[b.x,y+31,b.z],1.5,0xa45b41);
    }
    solid(p.x,p.z,p.yaw,7,7,y,y+32);
   }
   // Recessed bronze slats pick up the light behind the timber fan.
   for(let i=-8;i<=8;i++){
    const p=move(gate,i*3.8);
    block(p,3.35,4,17,0x7b4539,y+29+.06*i*i,false);
    block(p,3.7,.86,18,0xc69a61,y+33+.06*i*i,false);
   }
  }
  // Birch and fir belts hug the northern lake. Southern villages use
  // terracotta roofs, low coral garden walls and ochre ridge tiles.
  for(let i=0;i<175;i++){
   const p=at('ainu',-1130+noise()*2500,(i%2?1:-1)*(65+noise()*328));
   if(!clear(p))continue;
   const y=heightAt(p.x,p.z),h=12+noise()*23;
   post(p,y,h*.64,.6,0x755849);solid(p.x,p.z,p.yaw,.64,.64,y,y+h);
   for(let j=0;j<3;j++)drum(G.cone,p,y+h*(.46+j*.19),h*(.32-.068*j),h*.56,[0x314c42,0x356053,0x487461][j]);
  }
  for(const id of ['okinawa','ryukyu'])for(let i=0;i<20;i++){
   const p=at(id,-610+i*62,(i%2?1:-1)*(72+noise()*36));
   if(!clear(p,18))continue;
   const y=heightAt(p.x,p.z);
   roof(p,19,7,21,0xd3bc93,0xaf5436);
   block(p,1.25,1,25,0xde976b,y+10.5,false);
   block(move(p,i%2?-15:15),1.2,2.8,29,0xad9f87,y);
   tree(move(p,0,18),17+noise()*6,true);
  }
  // Gateways set back into a grove, carved lower courses and hanging roots.
  for(const id of ['inner','angkor'])for(let i=0;i<28;i++){
   const p=at(id,-605+i*43,(i%2?1:-1)*(53+noise()*15));
   if(!clear(p,14))continue;
   const y=heightAt(p.x,p.z),h=12+noise()*16;
   block(p,13,h,17,0x655e4d,y);
   for(const k of [0,.55,.9,1])block(p,15,1.5,20,0x92856b,y+h*k,false);
   if(i%3===0){
    tree(p,h+15);
    for(let j=0;j<5;j++){
     const end=move(p,(j-2)*4,10);
     beam([p.x,y+h+6,p.z],[end.x,y,end.z],.61,0x9b906c);
    }
   }else drum(G.taper8,p,y+h+4,9,7,0x546144);
  }
  // Coloured festival lights pass overhead, leaving a wide, clear camera slot.
  for(let i=0;i<14;i++){
   const a=at('khaosan',-610+i*91,-46),b=at('khaosan',-610+i*91,46);
   if(!clear(a,2)||!clear(b,2))continue;
   const y=a.y+28;
   for(const p of [a,b])post(p,heightAt(p.x,p.z),y-heightAt(p.x,p.z),.22,0x775c54);
   let last=[a.x,y,a.z];
   for(let j=1;j<=14;j++){
    const p=move(a,92*j/14),h=y-4*Math.sin(Math.PI*j/14);
    beam(last,[p.x,h,p.z],.1,0x3e3549);last=[p.x,h,p.z];
    lamp(p,h-1,[0xffbf52,0xf65875,0x46d1db,0xf89e41][(j+i)%4],.85);
   }
  }
  for(let i=0;i<3;i++)cairn(at('thai',-105-i*58,90+i*39),4+i,11,0xdda744);
  for(let i=0;i<46;i++){
   const p=at('donmueang',-712+i*31,-79);
   lamp(p,p.y+1,i%5?0x66c6ff:0xff9633,.61);
  }
  // Narrow shopfronts on the station approach, with deep eaves and lit lattice screens.
  for(let i=0;i<12;i++)for(const side of [-1,1]){
   const p=at('kanazawa',-498+i*25,side*52);
   if(!clear(p,13)||!safeBox(p.x,p.z,p.yaw,12,13))continue;
   const y=heightAt(p.x,p.z),h=10+(i%4)*1.2;
   roof(p,18,h,20,i%2?0x987358:0x7d5744,0x414958);
   const front=move(p,-side*9.2);
   block(front,4,.7,22,0x444752,y+6,false);
   for(let j=-3;j<=3;j++){
    const a=move(front,0,j*2.5);
    block(a,.45,3.4,2.1,0x392f29,y+1,false);
    if((i+j)%3!==0)light.add(G.box,M(a.x,y+2.9,a.z,p.yaw,.49,2.6,1.32),0xb98550);
   }
  }
  // Tall forest borders the temple avenue and hangs over the old galleries.
  for(const id of ['angkor','inner'])for(let i=0;i<114;i++){
   const p=at(id,-860+noise()*872,(i%2?1:-1)*(84+noise()*190));
   if(!clear(p,17))continue;
   const h=18+noise()*30,y=heightAt(p.x,p.z);
   post(p,y,h,1.2,0x5a5042);solid(p.x,p.z,p.yaw,1.2,1.2,y,y+h);
   for(let k=0;k<3;k++){
    const q=move(p,Math.sin(k*2.1)*9,Math.cos(k*2.1)*8);
    part(G.ico,q.x,y+h-k*4,q.z,i,13,9,15,[0x516a3d,0x384c36,0x415937][k]);
   }
  }
  // Short guide posts echo the curve as the valley floor drops away.
  for(const id of ['shikoku','hagiang'])for(let i=0;i<45;i++){
   const p=at(id,-805+i*26,(i%2?1:-1)*36.5);
   if(!clear(p,1)||Math.abs(heightAt(p.x,p.z)-p.y)>2)continue;
   const y=heightAt(p.x,p.z);
   block(p,.8,2.8,.8,0xf5ebd1,y);
   block(p,.83,.81,.83,id==='shikoku'?0x40617a:0xb9513d,y+1.86,false);
  }
  // Split the skyline into small spatial batches along with other scenery.
  for(const [m,name] of [[sails,'sails'],[horizon,'ridge']])if(m.p.length){
   const mesh=new T.Mesh(m.build(),name==='ridge'?WindCoastalLight.masonry(T,sky):new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
   mesh.userData.sceneryKind=name;mesh.userData.monsoon=true;parent.add(mesh);
  }
 }

 // Avoid drawing an entire continent of leaves, windows and rafters on every
 // frame. Keep the triangles and materials intact and use local bounding spheres.
 function tile(T,parent,bay=false){
  for(const mesh of [...parent.children]){
   const split=bay?['landmarks','beacons'].includes(mesh.userData.tokyo):
     mesh.userData.monsoon&&mesh.userData.sceneryKind;
   if(!split||mesh.geometry.index)continue;
   const attrs=mesh.geometry.attributes,p=attrs.position.array,groups=new Map();
   for(let i=0;i<p.length;i+=9){
    const size=bay?720:1024,key=Math.floor(p[i]/size)*100+Math.floor(p[i+2]/size);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(i/3);
   }
   for(const indices of groups.values()){
    const geo=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(attrs)){
     const size=attr.itemSize*3,values=new Float32Array(indices.length*size);
     let j=0;
     for(const i of indices){
      const pos=i*attr.itemSize;
      for(let k=0;k<size;k++)values[j++]=attr.array[pos+k];
     }
     geo.setAttribute(name,new T.BufferAttribute(values,attr.itemSize));
    }
    geo.computeBoundingSphere();
    const part=new T.Mesh(geo,mesh.material);
    part.userData=mesh.userData;parent.add(part);
   }
   parent.remove(mesh);mesh.geometry.dispose();
  }
 }
 // The sea uses its own horizon shader. All other stationary batches
 // disappear only after the entire bounding sphere is beyond opaque fog.
 const staticViews=new WeakMap();
 function index(T,parent){
  const bounds=[];
  parent.updateMatrixWorld(true);
  parent.traverse(mesh=>{
   if(!mesh.isMesh||mesh.material.fog!==true||mesh.userData.tokyo==='sign')return;
   if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
   const sphere=mesh.geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
   bounds.push({mesh,verge:mesh.userData.verge,x:sphere.center.x,y:sphere.center.y,z:sphere.center.z,r:sphere.radius});
   mesh.matrixAutoUpdate=false;
  });
  staticViews.set(parent,{bounds,forward:new T.Vector3()});
 }
 function cull(parent,camera,far){
  const data=staticViews.get(parent);
  if(!data)return;
  const d=data.forward.set(0,0,-1).applyQuaternion(camera.quaternion),p=camera.position;
  const horizon=far+p.dot(d)+2;
  for(const b of data.bounds){
   b.mesh.visible=b.verge?(b.x-p.x)**2+(b.z-p.z)**2<(b.r+180)**2:
    b.x*d.x+b.y*d.y+b.z*d.z-b.r<horizon;
  }
 }
 globalThis.WindIslandVista={limestone,build,tile,index,cull};
})();
