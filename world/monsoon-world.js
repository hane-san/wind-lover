/* A compressed fictional journey, with original geometry inspired by regional landscapes. */
(() => {
 const CX=WindIslands.X,TAU=Math.PI*2,CELL=128;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
 const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
 const baseZones=[
  {id:'bay',name:'列島口・外港の運河',key:'azure',top:0x527fa6,hor:0xc9dfe1,ground:0x779c89,road:0x667b83,verge:0x9fafa3,track:18},
  {id:'edo',name:'夕暮れの田畑と江戸街道',key:'steppe',top:0x855881,hor:0xf0b576,ground:0x8c9c56,road:0xb29b6c,verge:0x899953,track:8},
  {id:'angkor',name:'環濠とアンコールの森',key:'fergana',top:0x507d7b,hor:0xd4dfbc,ground:0x54734b,road:0x9d9478,verge:0x81805c,track:13},
  {id:'khaosan',name:'カオサンとバンランプー',key:'village',top:0x554974,hor:0xd79d82,ground:0x9e9178,road:0x686578,verge:0xb29d87,track:19},
  {id:'donmueang',name:'ドンムアン・空港と高架',key:'azure',top:0x648eac,hor:0xe1d9bd,ground:0x839275,road:0x637680,verge:0x9baca3,track:20},
  {id:'straits',name:'マレーの入り江と石灰岩',key:'issyk',top:0x4093af,hor:0xc5e4d5,ground:0x62835a,road:0xc7b68b,verge:0xb9c39b,track:11},
 ];
 let atlas=null,zones=baseZones.concat(WindAtlas.additions.map(z=>({...z})));
 let path=null,plots=[],patches=[],patchGrid=new Map(),signAtlas=null;
 // Town plans use their own local metre scale, independent of the length of the journey.
 const townSpan=1572,galleryLength=townSpan*6;
 function siteAt(routes,s){
  const i=Math.min(5,Math.max(0,Math.floor(s/townSpan)));
  return routes.at(path,path.stops[baseZones[i].id]+(i===0?-300:0)+s-(i+.5)*townSpan);
 }
 function install(routes){
  if(path)return path;
  const {main,dock}=WindIslands.install(routes);
  path=main;atlas=WindAtlas.create(routes,path,dock,baseZones);zones=atlas.zones;
  const patch=(s,off,hw,hd,kind,floor,water=null,site=null)=>{const p=site||pose(routes,s,off),q={...p,hw,hd,kind,floor,water,c:Math.cos(p.yaw),sn:Math.sin(p.yaw)};patches.push(q);const reach=Math.hypot(hw+24,hd+24);for(let x=Math.floor((q.x-reach)/CELL);x<=Math.floor((q.x+reach)/CELL);x++)for(let z=Math.floor((q.z-reach)/CELL);z<=Math.floor((q.z+reach)/CELL);z++){const key=x+','+z;if(!patchGrid.has(key))patchGrid.set(key,[]);patchGrid.get(key).push(q);}return q;};
  // Flooded and dry fields sit beside the riding corridor, with real shallow floors and banks.
  for(let s=galleryLength*.182,i=0;s<galleryLength*.322;s+=96,i++)for(const side of [-1,1])for(let row=0;row<3;row++){
   const p=siteAt(routes,s),kind=(i+row)%4===0?'dry':(i+row)%3===0?'gold':'rice',floor=p.y-1.4-row*.35;
   plots.push(patch(s,side*(76+row*91),34,38,kind,floor,kind==='rice'?floor+.32:null));
  }
  // Level water bodies: canals, a bridge opening, the temple moat and the airport's drainage canal.
  for(let u=.035;u<.145;u+=.022)patch(galleryLength*u,-136,54,105,'canal',9,14);
  patch(galleryLength*.085,0,220,42,'bridge-water',4,14);
  for(const side of [-1,1]){patch(galleryLength*.411,300+side*136,26,210,'moat',17,20);patch(galleryLength*.411+side*190,300,110,26,'moat',17,20);}
  for(let u=.51;u<.65;u+=.035)patch(galleryLength*u,196,42,139,'city-canal',13,16);
  for(let u=.69;u<.80;u+=.025)patch(galleryLength*u,330,16,100,'drain',12,16);
  for(let s=galleryLength*.684;s<galleryLength*.817;s+=86)patch(s,-174,86,43,'apron',18.7);
  for(let s=galleryLength*.018;s<galleryLength*.16;s+=78)patch(s,-250,52,45,'quay',21);
  for(const p of atlas.waterPatches)patch(0,0,p.hw,p.hd,p.kind,p.floor,p.water,p);
  return path;
 }
 function near(x,z){return atlas.near(x,z);}
 function stage(x,z){return atlas.stage(x,z);}
 function local(p,x,z){const dx=x-p.x,dz=z-p.z;return{x:dx*p.c-dz*p.sn,z:dx*p.sn+dz*p.c};}
 function regionTerrain(id,p,x,z){
  const extra=atlas?.terrain(id,p,x,z);if(extra!==null&&extra!==undefined)return extra;
  const d=p.d,noise=Math.sin(x/133)*Math.sin(z/171)*1.2;
  if(id==='bay')return 21+noise;
  if(id==='edo')return 21+noise*.35+smooth(130,170,d)*(24+22*Math.sin(x/310)*Math.cos(z/340));
  if(id==='angkor')return 24+noise*.65+9*smooth(100,170,d)*Math.sin(x/570)**2;
  if(id==='khaosan'||id==='donmueang')return 19+noise*.16;
  return 30+smooth(80,170,d)*(78+72*Math.sin(x/170)**2+25*Math.cos(z/290))+noise;
 }
 function terrain(x,z){
  const depth=WindIslands.coast(x,z);
  if(depth< -115)return -42;
  const p=near(x,z);
  let h=0;
  for(const v of atlas.blendAt(x,z))h+=regionTerrain(v.zone.id,p,x,z)*v.w;
  h=mix(-42,h,smooth(-115,65,depth));
  for(const patch of patchGrid.get(Math.floor(x/CELL)+','+Math.floor(z/CELL))||[]){const a=local(patch,x,z),dx=Math.abs(a.x)-patch.hw,dz=Math.abs(a.z)-patch.hd,w=1-smooth(8,23,Math.max(dx,dz));if(w>0)h=mix(h,patch.floor,w);}
  return atlas.ground(h,x,z,p);
 }
 function waterAt(x,z){let top=null;for(const p of patchGrid.get(Math.floor(x/CELL)+','+Math.floor(z/CELL))||[]){if(p.water===null)continue;const q=local(p,x,z);if(Math.abs(q.x)<p.hw-1.5&&Math.abs(q.z)<p.hd-1.5)top=top===null?p.water:Math.max(top,p.water);}return top;}
 function colour(x,z,slope=0){
  const weights=atlas.blendAt(x,z),q=weights[0],a=atlas.previousColour(weights,'ground'),b=q.zone.ground,n=.94+.06*Math.sin(x/29)*Math.sin(z/41),rock=q.zone.id==='straits'?smooth(.15,.55,slope)*q.w:0;
  const result=[16,8,0].map((shift,k)=>mix(mix((a>>shift)&255,(b>>shift)&255,q.w)/255*n,[.58,.61,.53][k],rock));
  return result;
 }
 function pose(routes,s,off=0){const p=siteAt(routes,s);return{...p,x:p.x-p.tz*off,z:p.z+p.tx*off,yaw:Math.atan2(p.tx,p.tz)};}
 function signTexture(THREE){
  if(signAtlas)return signAtlas;const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');
  const labels=[['SOUTH PORT','SHIOKAZE'],['茶屋','街道'],['旅籠','夕暮れ'],['KHAO SAN','NIGHT MARKET'],['BANGLAMPHU','RIVERSIDE'],['NIGHT MARKET','FOOD & MUSIC'],['DON MUEANG','TERMINAL'],['STRAITS','COAST ROAD'],['KANAZAWA','RAIN & LATTICE'],['SHIKOKU','INDIGO RIVER'],['INNER ANGKOR','FOREST GALLERIES'],['RIVER TOWN','THAILAND'],['RYUKYU','VERMILLION TIDE'],['OKINAWA','CORAL COAST'],['NORTHERN LAKE','FOREST & CISE'],['HA GIANG','KARST HIGHLANDS']];
  for(let i=0;i<labels.length;i++){const x=(i%4)*256,y=Math.floor(i/4)*128;g.fillStyle=['#244b61','#715842','#59513b','#653b60','#285e63','#70523c','#2c5a6b','#4b6b57'][i%8];g.fillRect(x,y,256,128);g.strokeStyle='#d0b98c';g.lineWidth=3;g.strokeRect(x+6,y+6,244,116);g.fillStyle='#f5e6c0';g.textAlign='center';g.font='bold 28px sans-serif';g.fillText(labels[i][0],x+128,y+57,238);g.font='17px sans-serif';g.fillText(labels[i][1],x+128,y+91,235);}
  signAtlas=new THREE.CanvasTexture(c);signAtlas.anisotropy=2;return signAtlas;
 }
 function build({THREE,G,M,Merger,heightAt,addSolid,sky},parent,routes){
  const stone=new Merger(),glass=new Merger(),light=new Merger(),water=new Merger(),signs={p:[],uv:[]},stats={fields:plots.length,canals:patches.filter(p=>['canal','city-canal','drain'].includes(p.kind)).length,landformPatches:patches.length,trees:0,houses:0,shops:0,bridges:0,islands:0};
  const part=(geo,x,y,z,yaw,sx,sy,sz,col,bright=false)=>{
   if(sy>.6){const r=routes.nearest(x,z,null,1000),hw=geo===G.box?sx/2:sx,hd=geo===G.box?sz/2:sz;if(r?.path.realm==='monsoon'&&y-sy/2<r.y+26&&!safeBox(x,z,yaw,hw,hd))return false;}
   (bright?light:stone).add(geo,M(x,y,z,yaw,sx,sy,sz),col);return true;
  };
  const clear=(x,z,r=8)=>!routes.candidates(x,z).some(p=>p.d<p.half+r+5);
  const safeBox=(x,z,yaw,hw,hd)=>{if(atlas.nodes.some(n=>n.plaza&&Math.hypot(x-n.x,z-n.z)<82+Math.hypot(hw,hd)))return false;const c=Math.cos(yaw),sn=Math.sin(yaw);for(const a of [-hw,0,hw])for(const b of [-hd,0,hd]){const candidates=routes.candidates(x+c*a+sn*b,z-sn*a+c*b);if(candidates.some(p=>p.d<p.half+1))return false;}return true;};
  const solid=(x,z,yaw,hw,hd,bottom,top)=>{if(safeBox(x,z,yaw,hw,hd))addSolid(x,z,yaw,hw,hd,bottom,top);};
  const block=(p,w,h,d,col,y=heightAt(p.x,p.z),collision=true)=>{if(collision&&!safeBox(p.x,p.z,p.yaw,w/2,d/2))return false;part(G.box,p.x,y+h/2,p.z,p.yaw,w,h,d,col);if(collision)addSolid(p.x,p.z,p.yaw,w/2,d/2,y,y+h);return true;};
  const move=(p,right=0,forward=0)=>({...p,x:p.x+Math.cos(p.yaw)*right+Math.sin(p.yaw)*forward,z:p.z-Math.sin(p.yaw)*right+Math.cos(p.yaw)*forward});
  // Flush details share their wall's clearance and orientation. A single
  // double-sided face avoids five hidden faces and a new query per slat.
  const panel=(p,y,width,height,col,lit=false,end=false)=>{
   const dx=(end?Math.cos(p.yaw):Math.sin(p.yaw))*width/2;
   const dz=(end?-Math.sin(p.yaw):Math.cos(p.yaw))*width/2;
   const side=height/2;
   const v=(a,b)=>({x:p.x+a*dx,y:y+b*side,z:p.z+a*dz});
   const target=lit?light:stone,l=v(-1,-1),r=v(1,-1),a=v(-1,1),b=v(1,1);
   target.tri(l,r,a,col);target.tri(a,r,b,col);
  };
  const gable=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,-1,1,0,-1,0,1,-1,-1,0,1,1,0,1,0,1,1],3));g.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4,0,1,4,0,4,3]);g.computeVertexNormals();return g;})();
  const rice=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,0,0,0,-.5,0,0,.5,0,1,0],3));g.computeVertexNormals();return g;})();
  const frond=(()=>{const p=[],ix=[];for(let i=0;i<=8;i++){const u=i/8,w=Math.sin(u*Math.PI)*2.7;for(const side of [-1,1])p.push(side*w,3*Math.sin(u*Math.PI)-6*u*u,u*18);}for(let i=0;i<8;i++){const a=i*2;ix.push(a,a+2,a+1,a+1,a+2,a+3);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;})();
  const roof=(p,w,h,d,col,topCol)=>{if(!safeBox(p.x,p.z,p.yaw,w*.56,d*.58))return;const y=heightAt(p.x,p.z);block(p,w,h,d,col,y);part(gable,p.x,y+h,p.z,p.yaw,w*.56,h*.55,d*.58,topCol);solid(p.x,p.z,p.yaw,w*.56,d*.58,y+h,y+h*1.55);stats.houses++;};
  const tree=(p,h=24,palm=false)=>{if(atlas.nodes.some(n=>n.plaza&&Math.hypot(p.x-n.x,p.z-n.z)<105))return;if(!clear(p.x,p.z,palm?17:10))return;const y=heightAt(p.x,p.z);if(y<1)return;part(G.cyl,p.x,y+h/2,p.z,p.yaw,.65,h,.65,0x77694e);solid(p.x,p.z,0,.65,.65,y,y+h);stats.trees++;
   if(palm){for(let k=0;k<7;k++)part(frond,p.x,y+h,p.z,k/7*TAU,.9,.9,.9,k%2?0x365d43:0x477a50);}
   else {for(const [dx,dz,dy,r]of [[0,0,0,10],[-6,2,-3,8],[5,-4,-2,8]])part(G.ico,p.x+dx,y+h+dy,p.z+dz,p.yaw,r,r*.7,r,dy?0x48674a:0x557650);solid(p.x,p.z,0,14,14,y+h-9,y+h+7);}
  };
  const beam=(a,b,r,col)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),matrix=new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()),new THREE.Vector3(r,d.length(),r));stone.add(G.cyl,matrix,col);};
  const sign=(p,y,index,w=9,h=4)=>{const x=p.x,z=p.z,c=Math.cos(p.yaw)*w/2,s=-Math.sin(p.yaw)*w/2,verts=[[x-c,y-h/2,z-s],[x+c,y-h/2,z+s],[x-c,y+h/2,z-s],[x+c,y+h/2,z+s]],u=index%4*.25,v=1-Math.floor(index/4)*.25;
   for(const [i,uv]of [[0,[u,v-.25]],[1,[u+.25,v-.25]],[2,[u,v]],[2,[u,v]],[1,[u+.25,v-.25]],[3,[u+.25,v]]]){signs.p.push(...verts[i]);signs.uv.push(...uv);}
  };
  const quad=(p,hw,hd,y,col,merger=water)=>{const pts=[move(p,-hw,-hd),move(p,hw,-hd),move(p,-hw,hd),move(p,hw,hd)].map(q=>new THREE.Vector3(q.x,y,q.z));merger.tri(pts[0],pts[2],pts[1],col);merger.tri(pts[1],pts[2],pts[3],col);};
  // A single clipped surface per cell prevents transparent canal/moat rectangles overlapping.
  const waterCells=new Map(),cell=8;
  for(const p of patches.filter(p=>p.water!==null)){const r=Math.hypot(p.hw,p.hd);for(let ix=Math.floor((p.x-r)/cell);ix<=Math.floor((p.x+r)/cell);ix++)for(let iz=Math.floor((p.z-r)/cell);iz<=Math.floor((p.z+r)/cell);iz++){
    const corners=[[ix*cell,iz*cell],[(ix+1)*cell,iz*cell],[(ix+1)*cell,(iz+1)*cell],[ix*cell,(iz+1)*cell]],d=corners.map(([x,z])=>local(p,x,z));
    if(!d.some(q=>Math.abs(q.x)<p.hw+cell&&Math.abs(q.z)<p.hd+cell))continue;const key=ix+','+iz;if(!waterCells.has(key))waterCells.set(key,{candidates:[],corners});waterCells.get(key).candidates.push(p);
  }}
  const clipped=(p,corners)=>{
    let polygon=corners.map(([x,z])=>local(p,x,z));
    for(const [axis,side,edge]of [['x',1,p.hw-1.5],['x',-1,p.hw-1.5],['z',1,p.hd-1.5],['z',-1,p.hd-1.5]]){
      const next=[];for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length],da=side*a[axis]-edge,db=side*b[axis]-edge;if(da<=0)next.push(a);if((da<0)!==(db<0)){const t=da/(da-db);next.push({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)});}}polygon=next;if(!polygon.length)break;
    }return polygon;
  };
  const area=poly=>Math.abs(poly.reduce((v,p,i)=>{const q=poly[(i+1)%poly.length];return v+p.x*q.z-q.x*p.z;},0))/2;
  const split=(poly,a,b)=>{
    const inside=[],outside=[],distance=p=>(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x);
    for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],dp=distance(p),dq=distance(q);(dp>=0?inside:outside).push(p);if((dp>0&&dq<0)||(dp<0&&dq>0)){const t=dp/(dp-dq),v={x:mix(p.x,q.x,t),z:mix(p.z,q.z,t)};inside.push(v);outside.push(v);}}
    return{inside,outside};
  };
  const difference=(subject,clip)=>{let inside=subject;const result=[];for(let i=0;i<clip.length&&inside.length;i++){const halves=split(inside,clip[i],clip[(i+1)%clip.length]);if(halves.outside.length>=3&&area(halves.outside)>.00001)result.push(halves.outside);inside=halves.inside;}return result;};
  for(const {candidates,corners}of waterCells.values()){
    const used=[];for(const p of candidates.sort((a,b)=>b.water-a.water)){
      const polygon=clipped(p,corners).map(q=>move(p,q.x,q.z));if(polygon.length<3||area(polygon)<.00001)continue;
      let pieces=[polygon];for(const prior of used)pieces=pieces.flatMap(poly=>difference(poly,prior));used.push(polygon);
      for(const poly of pieces){const pts=poly.map(q=>new THREE.Vector3(q.x,p.water,q.z));for(let i=1;i<pts.length-1;i++)water.tri(pts[0],pts[i+1],pts[i],p.kind==='rice'?0x96aaa1:p.kind==='moat'?0x627f70:0x538e96);}
    }
  }
  stats.waterCells=waterCells.size;
  for(let i=0;i<plots.length;i++){
   const p=plots[i],base=p.floor;if(p.kind!=='rice')quad(p,p.hw-1,p.hd-1,base+.12,p.kind==='gold'?0xaba267:0x897154,stone);
   for(const side of [-1,1]){block(move(p,side*p.hw,0),1.4,.48,p.hd*2,0x7b864f,base);block(move(p,0,side*p.hd),p.hw*2,.48,1.4,0x7b864f,base);}
   if(p.kind!=='dry')for(let x=-25;x<=25;x+=6)for(let z=-29;z<=29;z+=6){const q=move(p,x,z);part(rice,q.x,base+(p.water!==null?.32:.15),q.z,p.yaw,1.3,p.kind==='gold'?1.25:.85,1.3,p.kind==='gold'?0xc0ae62:0x64844e);}
  }
  // Outer port canals, a broad bridge, dense glass skyline and a remembered dock crane.
  for(let s=galleryLength*.018,i=0;s<galleryLength*.16;s+=78,i++){
   for(const side of [-1,1]){const p=pose(routes,s,side*(side<0?250:96+(i%3)*48)),h=45+(i%5)*19,y=heightAt(p.x,p.z);if(!clear(p.x,p.z,35)||!safeBox(p.x,p.z,p.yaw,19,21))continue;block(p,36,h,40,0x6d929e,y);glass.add(G.box,M(p.x,y+h*.54,p.z,p.yaw,36.4,h*.82,40.4),0x91bbc6);for(let floor=8;floor<h;floor+=8)part(G.box,p.x,y+floor,p.z,p.yaw,36.8,.45,40.8,0xd0d8d0);}
  }
  const bridgeS=galleryLength*.085;for(const ds of [-100,100])for(const side of [-1,1]){const p=pose(routes,bridgeS+ds,side*39),y=heightAt(p.x,p.z),top=siteAt(routes,bridgeS+ds).y;block(p,4,Math.max(5,top-y),5,0xa5b7b2,y);}
  stats.bridges++;const crane=pose(routes,galleryLength*.125,-260),cy=heightAt(crane.x,crane.z);block(crane,6,70,6,0xb0bab0,cy);block(crane,96,3,4,0xb5bfb7,cy+67);block(move(crane,40),1,35,1,0x7e8c85,cy+32);
  sign(pose(routes,galleryLength*.04,45),36,0,12,5);
  // Edo: an unmarked earth lane, irrigation fields, thatched hamlets and roadside tea houses.
  for(let s=galleryLength*.19,i=0;s<galleryLength*.327;s+=165,i++){
   const side=i%2?1:-1,p=pose(routes,s,side*385);roof(p,21,7,17,0x8b7658,0x625d46);const q=pose(routes,s+28,side*393);roof(q,13,5,11,0x8d7f61,0x6a6149);tree(pose(routes,s-30,side*420),20);
  }
  for(const u of [.205,.29]){const p=pose(routes,galleryLength*u,70);roof(p,16,6,23,0x8e7658,0x5f5947);sign(move(p,-9),heightAt(p.x,p.z)+5,u<.25?1:2,5,5);}
  // Angkor: a green inland plain with sugar palms, forest crowns, moats and five lotus-bud towers.
  for(let s=galleryLength*.342,i=0;s<galleryLength*.495;s+=36,i++)for(const side of [-1,1])for(const off of [56,128,220,450]){if(side>0&&s>galleryLength*.37&&s<galleryLength*.455&&off>100&&off<450)continue;tree(pose(routes,s+(off%17),side*off),20+(i%5)*3,i%5===0);}
  const temple=pose(routes,galleryLength*.411,300),ty=24;block(temple,185,9,240,0x7d8469,ty-3);
  for(const level of [0,1,2])block(temple,160-level*35,5,205-level*40,0x8b9278,ty+6+level*5);
  for(const [dx,dz,h]of [[0,0,128],[-52,-62,87],[52,-62,87],[-52,62,87],[52,62,87]]){
   const p=move(temple,dx,dz),base=ty+21;block(p,27,h*.35,27,0x858d74,base);
   for(let j=0;j<7;j++){const r=(17-j*1.8)*(1+.14*Math.sin(j));part(G.taper8,p.x,base+h*.35+j*h*.078,p.z,p.yaw,r,h*.12,r,0x929a7f);solid(p.x,p.z,p.yaw,r,r,base+h*(.35+j*.078-.06),base+h*(.35+j*.078+.06));}
   for(const side of [-1,1])for(let j=0;j<3;j++){const q=move(p,side*14,(-1+j)*8);part(G.box,q.x,base+14,q.z,q.yaw,.5,15,3.5,0x566b52);}
  }
  for(const side of [-1,1]){const p=move(temple,side*78,0);block(p,13,14,224,0x7d886e,ty+6);part(gable,p.x,ty+20,p.z,p.yaw,8,5,114,0x8b967c);solid(p.x,p.z,p.yaw,8,114,ty+20,ty+25);}
  const entrance=pose(routes,galleryLength*.382),ey=siteAt(routes,galleryLength*.382).y;
  for(const side of [-1,1]){const p=move(entrance,side*54);block(p,30,33,23,0x8a9276,ey);}
  for(const side of [-1,1])for(const dir of [-1,1]){
   const cheek=move(entrance,side*54,dir*12);
   for(let j=-2;j<=2;j++){
    const inset=move(cheek,j*5.5);
    block(inset,3.9,21,1.52,j%2?0x606c50:0x48523f,ey+5,false);
    const cap=move(inset,0,dir*.56);
    part(G.taper8,cap.x,ey+27,cap.z,cap.yaw,2.6,3.2,1.48,0xafac82);
   }
   for(const [height,depth] of [[1,4],[4,2.7],[29,2.1],[32,3.9]])
    block(cheek,31,1.3,depth,0xa29f78,ey+height,false);
  }
  // Only these high beams span a road: 32m below them remain open, including the camera boom.
  const highBox=(p,w,h,d,y,col)=>{part(G.box,p.x,y+h/2,p.z,p.yaw,w,h,d,col);addSolid(p.x,p.z,p.yaw,w/2,d/2,y,y+h);};
  highBox(entrance,148,5,25,ey+33,0x929a7e);
  for(const [off,h,r]of [[0,43,20],[-37,24,12],[37,24,12]]){const p=move(entrance,off);for(let k=0;k<5;k++){const radius=r-k*r*.13,y=ey+38+k*h*.16;part(G.taper8,p.x,y+h*.10,p.z,p.yaw,radius,h*.20,radius,0x939b7f);addSolid(p.x,p.z,p.yaw,radius,radius,y,y+h*.20);}}
  // Bangkok: continuous shophouses, projecting signs, awnings, stalls and high lantern strings.
  for(let s=galleryLength*.508,i=0;s<galleryLength*.661;s+=39,i++)for(const side of [-1,1]){
   const p=pose(routes,s,side*62);if(!safeBox(p.x,p.z,p.yaw,14,19))continue;const y=heightAt(p.x,p.z),h=15+(i%3)*4,col=[0xc3987e,0x83aaa1,0xc1ac7f,0xa28fa3][i%4];block(p,26,h,36,col,y);stats.shops++;
   block(p,26.4,.7,36.4,0xc8c4a6,y+h);
   for(let floor=4;floor<h;floor+=5)for(const right of [-9,-3,3,9])panel(move(p,right,-18.13),y+floor,3.4,2.7,0x3e6268,false,true);
   const endSign=move(p,0,-18.7);sign(endSign,y+h-2,3+i%3,20,4);
   // pose offsets left of the tangent, so local right faces the street on the positive side.
   const face=(across,along=0)=>move(p,side*across,along);
   const neon=[0xff566e,0x56f6f2,0xffb434,0xbb85ff][(i+(side>0?2:0))%4];
   for(let floor=4;floor<h;floor+=5)for(let k=-1;k<=1;k++){
    const q=face(13.2,k*9),lit=(i+k+Math.floor(floor/5))%4===0;
    panel(q,y+floor,5.3,2.7,lit?0xffbe71:0x2a4559,lit);
    const sill=face(13.54,k*9);
    panel(sill,y+floor-1.4,5.94,.26,0xe1c3a0);
    panel(sill,y+floor,.18,2.69,0x514240);
   }
   const front=face(17);
   block(front,9,.6,31,[0xb54b46,0x298c84,0xc38842][i%3],y+6,false);
   for(let j=-3;j<=3;j++){
    const stripe=face(17,j*4.4);
    quad(stripe,4.5,.9,y+6.35,0xffdb9a,stone);
   }
   const rim=face(21.6);
   panel(rim,y+5.86,30.9,.51,neon,true);
   const shop=face(22,8);
   block(shop,4,2.5,6,0x8d795b,y);
   sign({...face(13.6),yaw:p.yaw+Math.PI/2},y+h-3,3+i%3,15,3.5);
   if(i%2===0){
    const blade=face(18,-12);
    block(blade,7.3,11,.65,neon,y+h-6,true);
    for(const k of [-1,1]){
     const post=face(18+3.68*k,-12);
     part(G.box,post.x,y+h-.5,post.z,p.yaw,.37,11.13,.78,neon,true);
     sign(face(18,-12+k*.4),y+h-.5,3+i%3,6.6,10.6);
    }
   }
   if(side===1&&i%3===0){let prev=null;for(let k=0;k<=10;k++){const q=pose(routes,s,-44+k*8.8),h=y+23-3*Math.sin(k/10*Math.PI),a=[q.x,h,q.z];if(prev)beam(prev,a,.065,0x5b514a);prev=a;if(k%2===0)part(G.ico,q.x,h-1,q.z,0,.8,1.2,.8,0xe9bd78,true);}for(const sd of [-1,1])block(pose(routes,s,sd*45),.4,24,.4,0x6b6c60,y);}
  }
  // Don Mueang: a parallel runway and elevated urban road, not another village street.
  for(let s=galleryLength*.684,i=0;s<galleryLength*.817;s+=86,i++){
   const runway=pose(routes,s,-174);block(runway,172,.3,86,0x65777a,18.7);for(const side of [-1,1]){const p=move(runway,side*72);quad(p,.3,40,19.08,0xd9d9c0,stone);}for(let k=-2;k<=2;k++){const p=move(runway,0,k*13);quad(p,1,4,19.1,0xe0dfc9,stone);}
   const via=pose(routes,s,184),gy=heightAt(via.x,via.z),y=40;block(via,23,2,89,0x9eaead,y,false);for(const side of [-1,1])block(move(via,side*9),2,y-gy,3,0x929f9a,gy);stats.bridges++;
   if(i%3===0){const p=pose(routes,s,255);block(p,65,12,125,0xc1cabc,19);glass.add(G.box,M(p.x,27,p.z,p.yaw,66,8,126),0x88a9ab);sign(move(p,-34),29,6,26,6);}
  }
  const tower=pose(routes,galleryLength*.74,130);block(tower,9,72,9,0xa6b4ad,19);block(tower,29,10,22,0x769da4,85);block(tower,2,15,2,0xa9b7b0,95);
  for(const u of [.71,.782]){const p=pose(routes,galleryLength*u,-195);block(p,5,5,48,0xd5d9cd,22);block(p,55,1,10,0xbdcfce,26);block(move(p,0,-18),2,14,9,0x8a6774,26);for(const side of [-1,1])block(move(p,side*2,-10),1.5,4,3,0x4c5655,19);block(move(p,0,16),1.4,4,2,0x4c5655,19);}
  // Coast: forested limestone escarpments above small coves, fishing huts and offshore stacks.
  for(let s=galleryLength*.84,i=0;s<galleryLength*.997;s+=65,i++){
   for(const side of [-1,1])tree(pose(routes,s,side*(68+i%3*23)),20+i%5,true);
   tree(pose(routes,s+20,210),24);if(i%4===0){const hut=pose(routes,s,-145);if(heightAt(hut.x,hut.z)>2)roof(hut,13,6,18,0x977b59,0x76684b);}
  }
  for(let i=0;i<9;i++){const p=pose(routes,galleryLength*(.844+i*.017),-420-(i%3)*150),y=-42,h=110+(i%4)*27,r=30+(i%3)*14;part(G.sediment,p.x,y+h/2,p.z,p.yaw,r,h,r*.7,0x778e81);solid(p.x,p.z,p.yaw,r,r*.7,y,y+h);part(G.half,p.x,y+h,p.z,0,r*.83,18,r*.56,0x4d7050);solid(p.x,p.z,0,r*.83,r*.56,y+h,y+h+18);stats.islands++;}
  // Coastal headlands sit ahead around the bends, so their rock faces enter the forward panorama.
  for(const [u,off,h,r]of [[.878,-112,115,27],[.932,-145,145,34],[.969,-105,100,25]]){const p=pose(routes,galleryLength*u,off),y=heightAt(p.x,p.z);part(G.sediment,p.x,y+h/2,p.z,p.yaw,r,h,r*.72,0x88978b);solid(p.x,p.z,p.yaw,r,r*.72,y,y+h);part(G.half,p.x,y+h,p.z,p.yaw,r*.83,12,r*.6,0x4e7454);solid(p.x,p.z,p.yaw,r*.83,r*.6,y+h,y+h+12);}
  WindIslandVista.build({THREE,G,M,Merger,parent,routes,atlas,path,stone,glass,light,beam,tree,move,part,block,roof,solid,sign,safeBox,heightAt,waterAt,stats,sky});
  WindSeaRoads.build({THREE,G,M,Merger,parent,routes,atlas,path,tree,heightAt,waterAt,stats,sky});
  atlas.build({THREE,G,M,Merger,parent,panel,stone,glass,light,water,part,block,move,roof,tree,sign,quad,beam,safeBox,heightAt,waterAt,addSolid,stats});
  const home=routes.at(path,155),gate={...home,x:home.x-home.tz*118,z:home.z+home.tx*118,yaw:Math.atan2(home.tx,home.tz)},gy=heightAt(gate.x,gate.z),torus=new THREE.TorusGeometry(10,.32,5,32);for(const side of [-1,1])block(move(gate,side*13),3,24,4,0x77b8af,gy);part(torus,gate.x,gy+12,gate.z,gate.yaw,1,1,1,0x75b9c6,true);torus.dispose();
  for(const [m,kind] of [[stone,'solid'],[glass,'glass'],[light,'lantern'],[water,'water']]){
   if(!m.p.length)continue;
   const mat=kind==='solid'?WindCoastalLight.masonry(THREE,sky):
    kind==='glass'?WindTokyo.patina(THREE,sky,true):
    kind==='water'?WindCoastalLight.canals(THREE,sky):
    new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
   const mesh=new THREE.Mesh(m.build(),mat);
   Object.assign(mesh.userData,{monsoon:true,sceneryKind:kind,sceneryStats:stats});parent.add(mesh);
  }
  if(signs.p.length){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(signs.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(signs.uv,2));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:signTexture(THREE),side:THREE.DoubleSide}));Object.assign(mesh.userData,{monsoon:true,sceneryKind:'signs',sceneryStats:stats});parent.add(mesh);}
  WindIslandVista.tile(THREE,parent);gable.dispose();rice.dispose();frond.dispose();
 }
 globalThis.WindMonsoon=Object.freeze({get zones(){return zones;},install,near,stage,terrain,waterAt,colour,build,pose,get atlas(){return atlas;},departure:id=>atlas.departure(id),surface:(x,z,feet)=>atlas?.surface(x,z,feet),plazaAt:(x,z)=>atlas?.plazaAt(x,z),guide:(P,s,dt)=>atlas?.guide(P,s,dt),reset:P=>atlas?.reset(P),weather:(x,z,t)=>atlas.weather(x,z,t),get path(){return path;},get plots(){return plots;},get patches(){return patches;},CX,galleryLength});
})();
