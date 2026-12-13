import test from 'node:test';import assert from 'node:assert/strict';
await import('../world/central-sky.js');const sky=globalThis.WindCentralSky;
test('Central Asian regional skies stay finite, distinct and continuous while riding',()=>{
 const signatures=new Set();
 for(const region of ['desert','mountain','lake','city','steppe']){
  const a=sky.sample({region,clock:34,x:35000,z:220,height:260}),b=sky.sample({region,clock:34.016,x:35000.7,z:220.3,height:260});
  signatures.add(JSON.stringify(a.top));for(const key of ['top','hor','cloud'])for(let i=0;i<3;i++){assert.ok(a[key][i]>=0&&a[key][i]<=1);assert.ok(Math.abs(a[key][i]-b[key][i])<.001);}
  assert.ok(a.cover>=.12&&a.cover<=.64&&a.form>=.12&&a.form<=.86);
  const changes=[90,160,240,320].map(clock=>sky.sample({region,clock,x:35000,z:220,height:260}));assert.ok(Math.max(...changes.map(b=>Math.hypot(...a.hor.map((v,i)=>v-b.hor[i]))))>.06);
 }
 assert.equal(signatures.size,5);
});
test('cyclic weather seams remain continuous and lake night darkens the cloud layer',()=>{
 const before=sky.sample({region:'desert',clock:376-.001}),after=sky.sample({region:'desert',clock:376+.001});
 assert.ok(Math.hypot(...before.hor.map((v,i)=>v-after.hor[i]))<.00001);
 const day=sky.sample({region:'lake',night:0}),night=sky.sample({region:'lake',night:1});
 assert.ok(night.cloud.every((v,i)=>v<day.cloud[i]*.17));assert.ok(night.cover<=day.cover);assert.deepEqual(sky.sample({},{}),sky.sample());
 const out={};assert.equal(sky.sample({},out),out);assert.equal(sky.sample({clock:3},out).top,out.top);
});
await import('../world/central-panorama.js');
test('one repeatable mipmap source and a whole-tile surface span the lake',()=>{
 const {weave,contains}=globalThis.WindPanorama,map=weave();
 assert.deepEqual(weave(),map);
 assert.equal(map.length,256*256*4);
 let delta=0,seams=0;
 for(let j=0;j<256;j++){
  const offset=j*256*4;
  for(let i=0;i<255;i++)delta+=Math.abs(map[offset+i*4]-map[offset+i*4+4]);
  seams+=Math.abs(map[offset]-map[offset+255*4]);
 }
 assert.ok(delta>0&&seams<delta/255*2);
 for(let i=0;i<360;i++){
  const angle=i*Math.PI/180,x=15500+8000*Math.cos(angle);
  for(const width of [.9,1.19]){
   const z=(-5000+1250*Math.sin(angle))*width;
   assert.ok(contains(Math.floor(x/480),Math.floor(z/480)));
  }
 }
 assert.ok(!contains(24,0)&&!contains(67,-7));
});

test('road profiles separate the travelled lane from the riding margin even on detours',()=>{
 const {profile}=globalThis.WindPanorama;
 for(const id of ['lake','mountain','astana','silk','charyn','desert']){
  const [width,style,earth]=profile({id});
  assert.equal(style,id==='astana'?2:['lake','mountain'].includes(id)?0:1);
  assert.equal(width,({lake:4.4,mountain:4.15,astana:11.2,silk:3.7,charyn:3.1,desert:3.35})[id]);
  assert.ok(Number.isInteger(earth));
  assert.deepEqual(profile({id:id+'-roam',parent:id}),profile({id}));
 }
 assert.equal(profile({id:'pass-line',region:'desert'})[1],1);
});
