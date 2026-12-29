import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
// The optional circuit must not alter other tests' installed Central Asian network.
const context=vm.createContext({});
for(const file of ['featured-routes','regional-atmosphere','tokyo-coast','tokyo-bay','archipelago','island-vista','monsoon-atlas','monsoon-world'])vm.runInContext(readFileSync(new URL('../world/'+file+'.js',import.meta.url),'utf8'),context);
const R=context.WindRoutes,M=context.WindMonsoon,before=R.paths.length,path=M.install(R);
test('the 45km island circuit installs once with a closed 68m corridor and twelve regions',()=>{
 assert.equal(R.paths.length,before+12);assert.equal(M.install(R),path);assert.equal(R.paths.length,before+12);assert.ok(path.length>45000&&path.length<46000);
 assert.equal(path.closed,true);assert.deepEqual(path.points[0],path.points.at(-1));assert.equal(path.realm,'monsoon');
 const seen=new Set();for(let s=0;s<path.length;s+=11){const p=R.at(path,s),r=R.nearest(p.x,p.z),stage=M.stage(p.x,p.z);seen.add(stage.id);assert.equal(r.path,path);assert.ok(r.d<1e-6);assert.equal(r.half,34);assert.ok(Math.abs(r.grade)<.10);assert.ok(Number.isFinite(M.terrain(p.x,p.z)));}
 assert.ok(seen.size>=12);
});
test('short-region palettes blend across every seam, including the loop seam',()=>{
 const colour=(q,key)=>[16,8,0].map(b=>((q.previous[key]>>b)&255)*(1-q.blend)+((q[key]>>b)&255)*q.blend);
 for(let i=0;i<6;i++){const a=R.at(path,path.length*i/6-.01),b=R.at(path,path.length*i/6+.01),qa=M.stage(a.x,a.z),qb=M.stage(b.x,b.z);for(const key of ['top','hor'])for(let c=0;c<3;c++)assert.ok(Math.abs(colour(qa,key)[c]-colour(qb,key)[c])<.01);}
});
test('the coast slopes below the water rather than sharing a coplanar ocean floor',()=>{
 const {WindIslands:I}=context;
 for(const [r,...line]of I.shores){
  const [u,v]=line[0];assert.ok(I.coast(I.X+u,v)>0);
  for(let angle=0;angle<6.28;angle+=.2){
   const x=I.X+u+r*Math.cos(angle),z=v+r*Math.sin(angle),h=M.terrain(x,z);
   assert.ok(Number.isFinite(h)&&Math.abs(h-M.terrain(x+.001,z))<.04);
  }
 }
 for(const s of [900,1200,1600]){
  const p=R.at(M.atlas.bridge,s);
  assert.ok(M.terrain(p.x,p.z)<-30&&p.y>45);
 }
});
test('farms, inland plains and coastal escarpments have different physical geography',()=>{
 assert.equal(M.plots.length,84);assert.deepEqual(new Set(M.plots.map(p=>p.kind)),new Set(['rice','gold','dry']));
 const fields=M.plots.filter(p=>{const r=M.near(p.x,p.z);return r.d>r.path.segments[0].half+50&&M.atlas.nodes.filter(n=>n.plaza).every(n=>Math.hypot(p.x-n.x,p.z-n.z)>145)});assert.ok(fields.length>=30);for(const p of fields)assert.ok(Math.abs(M.terrain(p.x,p.z)-p.floor)<.01);
 const coast=M.pose(R,M.galleryLength*.9,500),sea=M.pose(R,M.galleryLength*.9,-500),delta=M.pose(R,M.galleryLength*.6,500),forest=M.pose(R,M.galleryLength*.4,500);
 const n=M.atlas.nodes.find(n=>n.id==='hagiang'),samples=[];for(let x=-280;x<=280;x+=35)for(let z=-280;z<=280;z+=35){const px=n.x+x,pz=n.z+z;if(M.stage(px,pz).id==='hagiang')samples.push(M.terrain(px,pz));}assert.ok(Math.max(...samples)-Math.min(...samples)>100);assert.ok(Number.isFinite(M.terrain(delta.x,delta.z)+M.terrain(forest.x,forest.z)));
 const heights=path.points.map(p=>p.y);assert.ok(Math.max(...heights)-Math.min(...heights)>39);
 assert.ok(M.patches.some(p=>p.kind==='bridge-water'));assert.ok(M.patches.filter(p=>p.kind==='moat').length===4);
});

test('local canals and paddies share their rendered water level with physical ground queries',()=>{
 for(const p of M.patches.filter(p=>p.water!==null))assert.ok(M.waterAt(p.x,p.z)>=p.water);
 for(const p of M.plots.filter(p=>p.kind==='dry'))assert.equal(M.waterAt(p.x,p.z),null);
});

test('the shoal texture samples the physical coast at texel centres',()=>{
 const I=context.WindIslands,{data,width,height,step,left,top}=I.soundings();
 assert.equal(data.length,4*width*height);
 for(const [r,...points] of I.shores)for(const [x,z] of points){
  assert.ok(x-r-300>=left&&x+r+300<=left+width*step);
  assert.ok(z+r+300<=top+height*step);
 }
 let sea=0,land=0;
 for(let j=0;j<height;j+=11)for(let i=0;i<width;i+=7){
  const d=I.coast(I.X+left+(i+.5)*step,top+(j+.5)*step);
  const off=4*(i+width*j);
  const metres=data[off]*2-256;
  if(d< -215)assert.ok(metres< -214);
  else assert.ok(Math.abs(metres-Math.min(254,d))<=1.001);
  if(d>0&&d<110)land++;
  if(d<0&&d>-110)sea++;
 }
 assert.ok(land>20&&sea>20);
});
test('the three limestone profiles stay inside their rotated footprints and have closed summits',()=>{
 const profiles=new Set();
 for(const kind of ['straits','shikoku','hagiang']){
  const p={x:167856.5,z:13770,yaw:1.23},c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const vertices=[],edges=new Map(),id=new Map();
  const index=v=>{if(!id.has(v)){id.set(v,vertices.length);vertices.push(v);}return id.get(v);};
  context.WindIslandVista.limestone({tri(a,b,c){
   for(const [u,v] of [[a,b],[b,c],[c,a]]){
    const i=index(u),j=index(v),key=Math.min(i,j)+','+Math.max(i,j);
    assert.notEqual(i,j);edges.set(key,(edges.get(key)||0)+1);
   }
  }},p,-42,36,28,145,12,kind);
  for(const v of vertices){
   const x=v.x-p.x,z=v.z-p.z;
   assert.ok(Math.abs(x*c-z*s)<=36&&Math.abs(x*s+z*c)<=28);
   assert.ok(v.y>=-45&&v.y<=115);
  }
  assert.ok(vertices.some(v=>v.y===115));
  for(const [edge,count] of edges){
   const [a,b]=edge.split(',').map(i=>vertices[i]);
   assert.equal(count,a.y===-45&&b.y===-45?1:2);
  }
  profiles.add(vertices.map(v=>v.x.toFixed(2)).join(','));
 }
 assert.equal(profiles.size,3);
});
