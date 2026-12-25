import test from 'node:test';
import assert from 'node:assert/strict';
import '../world/central-passage.js';
import '../world/route-guidance.js';

const {places,crossing,pose}=globalThis.WindPassage;
test('six distinct flocks reach the travel line just ahead of a galloping rider',()=>{
  const routes=Object.keys(places);
  assert.deepEqual(routes,['desert','mountain','lake','silk','astana','charyn']);
  assert.equal(new Set(routes.map(id=>places[id].bird)).size,routes.length);
  for(const id of routes)for(const yaw of [Math.PI/2,-Math.PI/2,.65])for(const speed of [39,44]){
    const start={x:15400,y:42,z:-3400},f=crossing(id,start,yaw,speed);
    const bird=pose(f,0,f.meet);
    const dx=bird.x-start.x,dz=bird.z-start.z;
    assert.ok(Math.abs(dx*f.fz-dz*f.fx)<1.21);
    const gap=dx*f.fx+dz*f.fz-speed*f.meet;
    assert.ok(gap>=5.99&&gap<15,id);
    assert.ok(bird.y>start.y+14);
    if(id==='lake')assert.equal(f.side,Math.sign(f.fx*(-5000-start.z)-f.fz*(15500-start.x)));
    start.z+=100;
    assert.deepEqual(pose(f,0,f.meet),bird);
    for(let i=0;i<f.p.count;i++){
      const a=pose(f,i,2.45),b=pose(f,i,2.5);
      assert.ok(Object.values(b).every(Number.isFinite));
      assert.ok(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)<1.3);
    }
  }
});

test('only the approaching fork is signposted and the arrow reverses on the return trip',()=>{
  const paths=['lake','desert','mountain'].map(parent=>({id:parent+'-roam',parent,closed:true,roaming:true,
    forks:[900,2800],branchSide:parent==='lake'?-1:1,length:2300}));
  const {fork}=globalThis.WindRouteGuidance.install({paths});
  for(const path of paths)for(const dir of [1,-1]){
    const yaw=dir*Math.PI/2,origin=path.forks[dir>0?0:1];
    const flat={d:5,half:22,nx:0,nz:1};
    const road=path.parent==='desert'?{...flat,loop:null}:{...flat,path:{id:path.parent}};
    const at=(gap,angle=yaw,base=road)=>fork({...base,s:origin-gap*dir},angle,origin-gap*dir);
    assert.deepEqual(at(75),{path,distance:75,side:path.branchSide*dir,entered:false});
    for(const h of [at(240),at(-150),at(45,0),at(10,yaw,{...road,d:26})])assert.equal(h,null);
    assert.equal(Boolean(at(-70)),path.parent!=='mountain');
    if(!road.path)assert.equal(at(30,yaw,{...road,loop:{a:900}}),null);
    const entered={...flat,path,s:dir>0?120:path.length-120};
    assert.deepEqual(fork(entered,yaw),{path,entered:true});
    assert.equal(fork(entered,-yaw),null);
  }
});
