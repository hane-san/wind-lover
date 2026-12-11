import test from 'node:test';import assert from 'node:assert/strict';
await import('../world/featured-routes.js');await import('../world/route-guidance.js');const R=globalThis.WindRoutes;
const branch=R.addConnection('branch-check',[{x:-17000,z:0,y:20},{x:-16000,z:0,y:20}],'steppe');
const parent=R.addConnection('parent-check',[{x:-17000,z:-1000,y:20},{x:-16000,z:0,y:20},{x:-15000,z:1000,y:20}],'steppe');
const crossing=R.addConnection('crossing-check',[{x:-16500,z:-1200,y:20},{x:-16500,z:1200,y:20}],'steppe');
const N=globalThis.WindRouteGuidance.install(R);
test('look-ahead crosses a real shared junction continuously, instead of stopping at the endpoint',()=>{
 const a=N.ahead(branch,branch.length-200,500),b=N.ahead(branch,branch.length-199,499);
 assert.equal(a.path.id,parent.id);assert.ok(Math.hypot(a.x+16000,a.z)>290);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-7);assert.ok(a.tx>0&&a.tz>0);
 const edge=N.ahead(branch,100,400,-1);assert.ok(edge.extended&&edge.x< -17000&&edge.tx<0);
});
test('a crossing and subpixel nearest-distance noise cannot rotate the selected road under the rider',()=>{
 for(const dx of [-.1,0,.1]){const r=N.choose(-16500+dx,0,{preferred:branch.id,y:20.14,yaw:Math.PI/2,steer:0});assert.equal(r.path.id,branch.id);}
 assert.notEqual(N.choose(-16500,0,{preferred:branch.id,y:20.14,yaw:0,steer:.8}).path.id,branch.id);
 assert.equal(N.choose(-16500,0,{preferred:branch.id,y:200,yaw:Math.PI/2}),null);
});
test('a sampler dodge retains its occupied corridor until a deliberate branch or departure',()=>{
 const wide={path:{id:'wide'},d:12,half:34,y:20,tx:1,tz:0},fork={path:{id:'fork'},d:2,half:28,y:20,tx:.8,tz:.6};
 const guide=globalThis.WindRouteGuidance.install({paths:[],candidates:()=>[wide,fork]});
 const options={preferred:'wide',y:20.14,yaw:Math.PI/2,steer:.8};
 assert.equal(guide.choose(0,0,options),fork);
 assert.equal(guide.choose(0,0,{...options,keepCorridor:true}),wide);
 assert.equal(guide.choose(0,0,{...options,preferred:'fork',keepCorridor:true}),fork);
 wide.d=35;assert.equal(guide.choose(0,0,{...options,keepCorridor:true}),fork);
 assert.equal(guide.choose(0,0,{...options,y:200,keepCorridor:true}),null);
});
test('physical surfaces retain a wide road shoulder when a nearer narrow branch has ended',()=>{
 const wide={path:{id:'wide'},d:30,half:34,y:20},narrow={path:{id:'narrow'},d:29,half:28,y:20.2};
 const guide=globalThis.WindRouteGuidance.install({paths:[],candidates:()=>[narrow,wide]});
 assert.equal(guide.surface(10,20,20.14),wide);
 narrow.d=28.4;assert.equal(guide.surface(10,20,20.34),narrow);
 assert.equal(guide.surface(10,20,20.34,0),wide);
 wide.d=35;assert.equal(guide.surface(10,20,20.14,0),null);
});
test('physical deck selection follows the feet at a layered crossing and never lifts from underneath',()=>{
 const low={path:{id:'lower'},d:0,half:22,y:20},high={path:{id:'upper'},d:0,half:22,y:40};
 const guide=globalThis.WindRouteGuidance.install({paths:[],candidates:()=>[high,low]});
 assert.equal(guide.surface(0,0,20.14),low);assert.equal(guide.surface(0,0,40.14),high);
 assert.equal(guide.surface(0,0,19.3),low);assert.equal(guide.surface(0,0,19.1),null);
 assert.equal(guide.surface(0,0),high);assert.equal(guide.surface(0,0,Infinity),high);
 low.d=23;high.d=23;assert.equal(guide.surface(0,0,40.14),null);
});
test('physical surface queries accept a zero-height floor and reject invalid foot coordinates',()=>{
 const floor={path:{id:'zero'},d:0,half:22,y:0};
 const guide=globalThis.WindRouteGuidance.install({paths:[],candidates:()=>[floor]});
 assert.equal(guide.surface(0,0,0),floor);assert.equal(guide.surface(0,0,-.7),floor);
 for(const feet of [NaN,-Infinity])assert.equal(guide.surface(0,0,feet),null);
 assert.equal(guide.surface(NaN,0,0),null);assert.equal(guide.surface(0,Infinity,0),null);
});
