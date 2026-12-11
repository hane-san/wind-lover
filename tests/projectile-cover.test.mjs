import test from 'node:test';
import assert from 'node:assert/strict';
await import('../world/projectile-cover.js');
const Cover=globalThis.WindProjectileCover;
const box=(x,z,hw=.1,hd=5,bottom=0,top=10,yaw=0)=>({x,z,hw,hd,bottom,top,c:Math.cos(yaw),s:Math.sin(yaw)});
const point=(x,y=2,z=0)=>({x,y,z});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);

test('a swept round cannot tunnel through a thin wall; cover order precedes a later rider contact',()=>{
 const cover=Cover.create();cover.set([box(5,0,.025)]);
 const t=cover.fraction(point(0),point(10));close(t,.4975);
 const riderContact=.9;assert.ok(t<riderContact);assert.equal(cover.fraction(point(0),point(10),.4),Infinity);
 close(cover.fraction(point(10),point(0)),.4975);
});
test('rotated boxes, overhead slabs and exact endpoints retain physical clearance',()=>{
 const cover=Cover.create();cover.set([box(0,0,1,4,0,8,Math.PI/4)]);
 close(cover.fraction(point(-10),point(10)),(10-Math.SQRT2)/20);
 assert.equal(cover.fraction(point(-10,9),point(10,9)),Infinity);
 cover.set([box(0,0,10,10,12,13)]);
 assert.equal(cover.fraction(point(-20,3),point(20,3)),Infinity);
 close(cover.fraction(point(0,0),point(0,20)),.6);
 cover.set([box(10,0,0,2,0,5)]);assert.equal(cover.fraction(point(0),point(10)),1);
 assert.equal(cover.fraction(point(10),point(10)),0);assert.equal(cover.fraction(point(9),point(9)),Infinity);
});
test('ramps retain their sloped solid wedge rather than an invisible full-height box',()=>{
 const cover=Cover.create(),ramp={...box(0,0,4,10,-2,10),ramp:true,base:0,rise:10,dir:1};cover.set([ramp]);
 assert.equal(cover.fraction({x:-10,y:5,z:-8},{x:10,y:5,z:-8}),Infinity);
 close(cover.fraction({x:-10,y:.5,z:-8},{x:10,y:.5,z:-8}),.3);
 close(cover.fraction({x:0,y:4,z:-20},{x:0,y:4,z:20}),.45);
 cover.set([{...ramp,dir:-1}]);close(cover.fraction({x:0,y:4,z:20},{x:0,y:4,z:-20}),.45);
});
test('inclusive grazing edges and grid-boundary corners cannot leak a projectile',()=>{
 const cover=Cover.create({cellSize:16});cover.set([box(16,16,1,1,0,4)]);
 close(cover.fraction(point(0,4,0),point(32,4,32)),15/32);
 close(cover.fraction(point(0,2,15),point(32,2,15)),15/32);
 assert.equal(cover.fraction(point(0,4.001,15),point(32,4.001,15)),Infinity);
});
test('stream publication and temporary appended walls rebuild the index without stale cover',()=>{
 const cover=Cover.create(),boxes=[];cover.set(boxes);assert.equal(cover.fraction(point(0),point(10)),Infinity);
 boxes.push(box(5,0));cover.set(boxes);assert.ok(cover.fraction(point(0),point(10))<1);const builds=cover.stats.builds;
 cover.set(boxes);assert.equal(cover.stats.builds,builds);
 boxes[0].x=30;cover.invalidate();assert.equal(cover.fraction(point(0),point(10)),Infinity);
 boxes.pop();cover.set(boxes);assert.equal(cover.fraction(point(0),point(10)),Infinity);
 cover.set([box(2,0)]);assert.ok(cover.fraction(point(0),point(10))<.3);
});
test('invalid cover is ignored and candidate work follows local cells rather than all solids',()=>{
 const cover=Cover.create({cellSize:32});const boxes=[box(12,0),box(NaN,0),{...box(2,0),hw:-1},{...box(2,0),c:0,s:0}];
 for(let i=0;i<5000;i++)boxes.push(box(1000+i*33,1000));cover.set(boxes);
 assert.equal(cover.stats.boxes,5001);assert.ok(cover.fraction(point(0),point(20))<1);
 assert.ok(cover.stats.lastCandidates<=1);assert.ok(cover.stats.lastCells<=2);
 assert.equal(cover.fraction(point(NaN),point(20)),Infinity);
 assert.throws(()=>Cover.create({cellSize:0}),RangeError);
});
test('one very large solid stays bounded in the spatial index and still blocks',()=>{
 const cover=Cover.create({cellSize:16});cover.set([box(0,0,10000,10000)]);
 assert.equal(cover.stats.largeBoxes,1);assert.equal(cover.stats.cells,0);
 assert.equal(cover.fraction(point(0),point(10)),0);assert.equal(cover.stats.lastCandidates,1);
});
test('grid traversal agrees with a single-bucket oracle across mixed rotated solids and ramps',()=>{
 let seed=17;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
 const boxes=Array.from({length:100},(_,i)=>{const b=box(1000+random()*1000,1000+random()*1000,1+random()*15,1+random()*30,0,10+random()*50,random()*Math.PI);return i%5?b:{...b,ramp:true,base:0,rise:b.top,dir:i%2?1:-1};});
 const indexed=Cover.create({cellSize:32}),oracle=Cover.create({cellSize:1e9});indexed.set(boxes);oracle.set(boxes);
 for(let i=0;i<500;i++){const a={x:500+random()*2000,y:random()*60,z:500+random()*2000},b={x:500+random()*2000,y:random()*60,z:500+random()*2000},expected=oracle.fraction(a,b),actual=indexed.fraction(a,b);if(expected===Infinity)assert.equal(actual,Infinity);else close(actual,expected);}
});
test('sampled terrain sweeps find an intervening ridge and preserve obstacle/contact ordering',()=>{
 const a=point(30,5),b=point(-20,5),ridge=x=>Math.abs(x-10)<3?10:-20;
 const t=Cover.terrainFraction(a,b,ridge);assert.ok(t>.33&&t<.35);assert.ok(t<.6);
 const after=Cover.terrainFraction(a,b,x=>Math.abs(x+10)<3?10:-20);assert.ok(after>.7&&after>.6);
 assert.equal(Cover.terrainFraction(point(0,5),point(10,5),()=>0),Infinity);
 close(Cover.terrainFraction(point(0,10),point(0,-10),()=>0,{padding:0}),.5);
 assert.equal(Cover.terrainFraction(point(0,-1),point(10,1),()=>0),0);
});
test('terrain sampling includes endpoints, bounds callback work and tolerates unavailable samples',()=>{
 assert.equal(Cover.terrainFraction(point(0,2),point(2,0),()=>0,{padding:0}),1);
 let calls=0;assert.equal(Cover.terrainFraction(point(0,5),point(100000,5),()=>{calls++;return 0;},{maxSteps:64}),Infinity);assert.equal(calls,65);
 assert.equal(Cover.terrainFraction(point(0,5),point(10,5),()=>NaN),Infinity);
 assert.throws(()=>Cover.terrainFraction(point(0),point(1),()=>0,{step:0}),RangeError);
});
