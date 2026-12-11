import test from 'node:test';import assert from 'node:assert/strict';
await import('../world/tunnel-lining.js');const lining=globalThis.WindTunnelLining;
const collector=()=>({triangles:[],tri(a,b,c){this.triangles.push([a,b,c]);}});
const sample=(x,y,z,nx=0,nz=1)=>({x,y,z,nx,nz});
function normal([a,b,c]){const u={x:b.x-a.x,y:b.y-a.y,z:b.z-a.z},v={x:c.x-a.x,y:c.y-a.y,z:c.z-a.z};return{x:u.y*v.z-u.z*v.y,y:u.z*v.x-u.x*v.z,z:u.x*v.y-u.y*v.x};}
test('sloping lining is closed, finite and outward facing, including its underside',()=>{
 const m=collector();lining.span(m,sample(0,10,0),sample(24,12,0),-32,32,26.05,27.35,0);
 assert.equal(m.triangles.length,12);
 for(const [i,tri]of m.triangles.entries()){
  assert.ok(tri.every(v=>Number.isFinite(v.x+v.y+v.z)));const n=normal(tri);assert.ok(Math.hypot(n.x,n.y,n.z)>1);
  if(i<2)assert.ok(n.y>0);else if(i<4)assert.ok(n.y<0);else if(i<6)assert.ok(n.z<0);else if(i<8)assert.ok(n.z>0);else if(i<10)assert.ok(n.x<0);else assert.ok(n.x>0);
 }
});
test('curved adjacent lining spans share their complete boundary without internal end faces',()=>{
 const a=sample(0,10,0),b=sample(24,11,2,-.12,.9927738917),c=sample(48,12,5,-.16,.9871170143),first=collector(),next=collector();
 lining.span(first,a,b,-31.7,-30.3,0,26.05,0,true,false);lining.span(next,b,c,-31.7,-30.3,0,26.05,0,false,true);
 assert.equal(first.triangles.length,10);assert.equal(next.triangles.length,10);
 const keys=m=>new Set(m.triangles.flat().map(v=>[v.x,v.y,v.z].join(','))),left=keys(first),right=keys(next),shared=[...left].filter(v=>right.has(v));
 assert.equal(shared.length,4);
 assert.equal(first.triangles.filter(tri=>tri.every(p=>right.has([p.x,p.y,p.z].join(',')))).length,0);
});
test('gallery-to-full-roof transitions cap only the exposed overhang',()=>{
 const a=sample(0,0,0),b=sample(24,1,0),m=collector();lining.span(m,a,b,-32,32,26,27,0,[-8.4,32],false);
 const cap=m.triangles.slice(8);assert.equal(cap.length,2);assert.ok(cap.flat().every(v=>v.z>=-8.4&&v.z<=32&&v.x===0));
});

await import('../world/featured-routes.js');
test('cover bounds include every rendered corner on all curved/sloping shelter segments',()=>{
 const routes=globalThis.WindRoutes,path=routes.paths.find(p=>p.id==='mountain');let corners=0;
 for(const seg of path.segments){const mode=routes.tunnel((seg.a.x+seg.b.x)/2);if(!mode)continue;
  const spans=[[-seg.half-3.7,-seg.half-2.3,0,26.05]];
  if(mode==='tunnel')spans.push([seg.half+2.3,seg.half+3.7,0,26.05]);
  if(routes.hasPanel(seg))spans.push([-seg.half-4,mode==='gallery'?-seg.half*.3:seg.half+4,26.05,27.35]);
  for(const [lo,hi,bottom,top]of spans){const box=lining.bounds(seg.a,seg.b,lo,hi,bottom,top),c=Math.cos(box.yaw),s=Math.sin(box.yaw);
   for(const p of [seg.a,seg.b])for(const side of [lo,hi])for(const height of [bottom,top]){
    const x=p.x+p.nx*side-box.x,z=p.z+p.nz*side-box.z,y=p.y+height;corners++;
    assert.ok(Math.abs(x*c-z*s)<=box.hw+1e-7&&Math.abs(x*s+z*c)<=box.hd+1e-7&&y>=box.bottom-1e-7&&y<=box.top+1e-7,JSON.stringify({s:seg.s,side,height}));
   }
  }
 }
 assert.ok(corners>1500);
});
