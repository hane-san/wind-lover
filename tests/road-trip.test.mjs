import test from 'node:test';
import assert from 'node:assert/strict';
import '../world/featured-routes.js';
import '../world/road-relics.js';
import '../world/sky-warden.js';

const {sites,branch,anchor}=globalThis.WindRelics;
const {due,profile}=globalThis.WindWarden;

test('ten different road discoveries, including all six departures',()=>{
  // The engine constructs three of the departure roads after terrain initialisation.
  // Use a straight fixture for those here. The browser harness uses the actual roads.
  const real=globalThis.WindRoutes;
  const paths=real.definitions.filter(d=>!d.rail).map(d=>real.paths.find(p=>p.id===d.id)??{id:d.id,length:9600});
  const routes={paths,definitions:real.definitions,at(path,s){
    if(typeof path==='string')path=paths.find(p=>p.id===path);
    return path.segments?real.at(path,s):{x:s,z:0,tx:1,tz:0};
  }};
  assert.equal(new Set(sites.map(a=>a.kind)).size,10);
  assert.equal(new Set(sites.map(a=>a.path)).size,10);
  for(const def of routes.definitions){
    const site=sites.find(a=>a.path===def.id);
    const point=anchor(site,routes,x=>.3*x,()=>.3);
    const road=def.rail?{x:point.s,z:point.s*.3}:routes.at(def.id,point.s);
    assert.ok(Number.isFinite(point.yaw));
    assert.ok(Math.hypot(road.x-point.x,road.z-point.z)>100);
    assert.ok(point.s>520);
  }
});

test('an overlapping detour accepts a held choice only on its deck and in its direction',()=>{
  const path={id:'lake-roam',parent:'lake',length:1200,branchSide:-1,roaming:true};
  const r={path,s:28,tx:1,tz:0,d:6,half:14,y:8};
  const at=(patch={},key='lake',feet=8.2,yaw=Math.PI/2,steer=-1)=>branch([{...r,...patch}],key,feet,yaw,steer);
  assert.equal(at()?.path,path);
  assert.equal(at({s:1170},'lake',8,-Math.PI/2,1)?.path,path);
  assert.equal(at({s:4}),null);
  assert.equal(at({s:940}),null);
  assert.equal(at({d:14}),null);
  assert.equal(at({},'lake',2),null);
  assert.equal(at({},'mountain'),null);
  assert.equal(at({},'lake',8,Math.PI/2,1),null);
  assert.equal(at({},'lake',8,Math.PI/2,-.6),null);
  assert.equal(at({},'lake',8,0),null);
});

test('wardens alternate with patrols and yield to low health or sightseeing',()=>{
  for(let cycle=0;cycle<12;cycle++){
    assert.equal(due('tour',cycle,3),false);
    assert.equal(due('journey',cycle,1),false);
    assert.equal(due('hunt',cycle,1),false);
    assert.equal(due('hunt',cycle,2),cycle%2===0);
    assert.equal(due('journey',cycle,3),cycle%3===1);
  }
  const types=new Set(['desert','lake','mountain','astana','silk','charyn'].map(profile));
  assert.equal(types.size,3);
  assert.equal(new Set([...types].map(p=>p.patterns[0])).size,3);
  for(const p of types)assert.equal(new Set(p.patterns).size,3);
});
