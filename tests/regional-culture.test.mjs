import test from 'node:test';import assert from 'node:assert/strict';
await import('../world/regional-culture.js');const C=globalThis.WindRegionalCulture;
test('ordinary skyline gaps remain open while every visible structural component owns a solid',()=>{
 for(const style of ['city','station','dome']){
  const parts=C.vista(style,i=>.2+i*.07);assert.ok(parts.length>8);
  for(const p of parts){assert.ok(Number.isFinite(p.x+p.y+p.z+p.w+p.h+p.d));if(p.solid){const c=C.bounds(p);assert.ok(c.hw>0&&c.hd>0&&c.top>c.bottom);}}
  if(style==='dome')continue;const x=style==='city'?-57.5:-36;
  assert.ok(parts.filter(p=>p.solid).every(p=>{const b=C.bounds(p);return Math.abs(x-b.x)>=b.hw||Math.abs(b.z)>=b.hd||b.bottom>=4||b.top<=1;}));
 }
});
test('courts, felt camps and orchard lanes reserve open riding centres and bounded footprints',()=>{
 for(const kind of ['court','camp','orchard','well','windbreak']){
  const p=C.build(kind,()=>0),radius=C.radius(kind);assert.ok(p.length>=10&&p.length<=80);
  for(const part of p.filter(p=>p.solid)){
   const b=C.bounds(part);assert.ok(Math.hypot(Math.abs(b.x)+b.hw,Math.abs(b.z)+b.hd)<radius+1);
   if(b.bottom<2.8&&b.top>.2)assert.ok(Math.abs(b.x)>b.hw+2,'Invisible centre barrier '+kind);
  }
 }
 const camp=C.build('camp');assert.ok(camp.some(p=>p.shape==='crown'&&!p.solid));assert.ok(camp.some(p=>p.shape==='cone'&&p.h===2.1));
 assert.ok(C.build('orchard').some(p=>p.shape==='ico'&&!p.solid));
});
test('quiet inspection is local and deliberate, and never applies while drawing or galloping',()=>{
 const sites=[{x:100,z:200,radius:26}],pos={x:100,z:210};
 assert.equal(C.resting(sites,pos,{braking:true,speed:4}),true);
 assert.equal(C.resting(sites,pos,{braking:false,speed:4}),false);
 assert.equal(C.resting(sites,pos,{braking:true,speed:20}),false);
 assert.equal(C.resting(sites,pos,{braking:true,speed:4,drawing:true}),false);
 assert.equal(C.resting(sites,{x:500,z:200},{braking:true,speed:0}),false);
 assert.equal(C.resting([],pos,{braking:true,speed:0}),false);
});
test('local vegetation and architecture plans stay deterministic across neighbouring rebuilds',()=>{
 const path={id:'mountain',length:10000},routes={paths:[path]},rail=x=>({x,z:0,y:0,tx:1,tz:0});
 const a=C.anchors(routes,rail),b=C.anchors(routes,rail);assert.deepEqual(a,b);assert.equal(a.length,6);assert.ok(a.some(s=>s.kind==='camp'));
 assert.deepEqual(C.build('court',()=>.2),C.build('court',()=>.2));assert.equal(C.vista('unknown'),null);
});
