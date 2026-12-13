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

test('permanent prop reservations use exact local boxes and bounded nearby candidates',()=>{
 const boxes=[{x:0,z:0,c:Math.SQRT1_2,s:Math.SQRT1_2,hw:20,hd:3}];
 for(let i=0;i<5000;i++)boxes.push({x:1000+i*140,z:2000,c:1,s:0,hw:10,hd:10});
 const reserve=C.createReserve(boxes);
 assert.equal(reserve.clear(0,0,1),false);assert.equal(reserve.clear(70,0,4),true);assert.ok(reserve.stats.lastCandidates<3);
 assert.equal(reserve.clear(NaN,0),false);
 for(let x=-40;x<=40;x+=4)for(let z=-40;z<=40;z+=4){
  const b=boxes[0],u=Math.max(0,Math.abs(x*b.c-z*b.s)-b.hw),v=Math.max(0,Math.abs(x*b.s+z*b.c)-b.hd),expected=!(Math.hypot(u,v)<5||u===0&&v===0);
  assert.equal(reserve.clear(x,z,5),expected);
 }
});

test('individual foundations follow sloping terrain without closing the lanes',()=>{
  const floor=(x,z)=>.18*x-.27*z;
  for(const style of ['city','station']){
    const parts=C.vista(style,()=>.5,floor);
    const blocks=parts.filter(p=>p.solid&&p.shape==='box'&&p.h>15);
    assert.equal(blocks.length,style==='city'?7:5);
    if(style==='station')for(const p of blocks)assert.ok(Math.abs(p.x+36)-p.w/2>10);
    for(const p of blocks){
      const b=C.bounds(p);
      for(const side of [-1,1])for(const end of [-1,1]){
        const h=floor(b.x+side*b.hw,b.z+end*b.hd);
        assert.ok(b.bottom<h&&b.top>h+15);
      }
      for(const side of [-1,1])assert.ok(parts.some(q=>q.shape==='panel'&&!q.solid&&
        Math.abs(q.x-b.x)<b.hw&&(q.z-b.z)*side>b.hd&&q.y<b.top));
    }
  }
});

test('summer pasture shelters match the size of the nearby felt camps and avoid cliffs',()=>{
  const huts=C.vista('jailoo').filter(p=>p.solid&&p.shape==='cyl');
  assert.equal(huts.length,5);
  for(const hut of huts){
    assert.ok(hut.w>=3.5&&hut.w<=4.6);
    assert.ok(C.bounds(hut).top<3);
  }
  assert.equal(C.vista('jailoo',()=>.5,(x,z)=>.7*z).length,0);
  const blocks=C.vista('city',()=>.99).filter(p=>p.solid&&p.h>15);
  assert.equal(blocks.length,7);
  assert.ok(blocks.every(p=>C.bounds(p).top<36));
});
