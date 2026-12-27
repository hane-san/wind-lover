import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const context=vm.createContext({});
for(const file of ['featured-routes','tokyo-coast','tokyo-bay','tokyo-vista']){
  vm.runInContext(fs.readFileSync(new URL('../world/'+file+'.js',import.meta.url),'utf8'),context);
}
const {WindTokyo:bay,WindRoutes:routes}=context,path=bay.install(routes);
const normal={set(x,y,z){assert.ok(Number.isFinite(x+y+z));return this;},normalize(){return this;}};
const deck=(x,z,y)=>bay.ground({n:normal},x,z,y);

test('the mapped bay keeps the harbour and spiral over water and the market, forts and studios on land',()=>{
  for(const [x,z] of [[322,395],[-342,283],[1060,982]])assert.equal(bay.land(x,z),false);
  for(const [x,z] of [[2280,-490],[2840,-1090],[1070,699],[1190,1680]])assert.equal(bay.land(x,z),true);
  assert.equal(bay.install(routes),path);
  assert.equal(routes.paths.filter(p=>p.id==='tokyo-bay').length,1);
  assert.equal(routes.definitions.length,6);
  assert.ok(path.closed&&path.length>14900&&path.length<14950);
  assert.deepEqual(path.points[0],path.points.at(-1));
  for(const [id,s] of Object.entries(bay.starts)){
    assert.equal(bay.area(s),id);
    const p=routes.at(path,s);
    assert.ok(Math.abs(deck(p.x,p.z,p.y+1).h-p.y-.14)<.001);
  }
});

test('all segments retain both running margins, grade, forward continuity and the same deck',()=>{
  let prev=path.segments.at(-1);
  for(const g of path.segments){
    assert.ok(g.tx*prev.tx+g.tz*prev.tz>.99&&Math.abs(g.grade)<.055&&g.length<12);
    for(const offset of [-14.7,0,14.7]){
      const x=g.a.x+offset*g.a.nx,z=g.a.z+offset*g.a.nz;
      const q=bay.near(x,z,g.a.y+1.14);
      assert.ok(q.d<=14.71&&Math.abs(q.y-g.a.y)<.15);
      const surface=deck(x,z,g.a.y+1.14);
      assert.ok(!surface.water&&Math.abs(surface.h-g.a.y-.14)<.15);
    }
    prev=g;
  }
});

test('the same coordinates on Shibaura carry two distinct decks even during a jump',()=>{
  for(const delta of [-10,0,10])for(const jump of [1.14,4,7]){
    const x=bay.X-205+delta,z=189;
    const high=deck(x,z,49+jump).h,low=deck(x,z,17+jump).h;
    assert.ok(high>48&&low<18&&low>16);
    assert.ok(bay.near(x,z,49+jump).s<8100);
    assert.ok(bay.near(x,z,17+jump).s>8900);
  }
});

test('crossing the sunset span and spiral is quiet and the light joins up across the lap seam',()=>{
  assert.equal(bay.quiet(950),false);
  for(let s=6100;s<9600;s+=20)assert.ok(bay.quiet(s));
  assert.equal(bay.nightAt(path.length),bay.nightAt(0));
  assert.equal(bay.nightAt(11000),1);
  const road=bay.near(bay.X+322,395,53),eye={x:road.cx+road.nx*31,z:road.cz+road.nz*31};
  bay.frame(road,eye);
  assert.ok(Math.hypot(eye.x-road.cx,eye.z-road.cz)<17);
});
