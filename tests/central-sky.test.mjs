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
