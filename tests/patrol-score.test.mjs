import test from 'node:test';import assert from 'node:assert/strict';
await import('../world/patrol-score.js');const score=globalThis.WindPatrolScore;
test('small patrols use distinct sky heights and retain aerial alternatives to unsafe ground sites',()=>{
 for(let cycle=0;cycle<12;cycle++){
  const p=score.plan(cycle);assert.ok(p.total>=6&&p.total<=7);assert.equal(p.sky+(p.sentry?1:0),p.total);
  assert.equal(p.slots.length,p.sky);assert.ok(new Set(p.slots.map(s=>s.height)).size>=2);
  assert.ok(p.slots.some(s=>s.depth< -50));assert.ok(p.altitude+p.slots[1].height>=85);
  const fallback=score.plan(cycle,false);assert.equal(fallback.sky,p.total);assert.equal(fallback.slots.length,p.total);
 }
});
test('landscape departures keep their sky phrase inside a shorter vertical view',()=>{
 const portrait=score.plan(1,true,.46),landscape=score.plan(1,true,2.16);
 assert.ok(landscape.altitude<portrait.altitude*.65);assert.equal(landscape.total,portrait.total);
 assert.deepEqual(landscape.slots.map(s=>s.depth),portrait.slots.map(s=>s.depth));
 assert.ok(landscape.slots[1].height>=40);assert.ok(score.loft(3,false,1,landscape.skyScale).lift<score.loft(3,false,1).lift);
});
test('lofted missiles land at the same frozen aim at different frame rates',()=>{
 for(const flight of [2.4,3,4])for(const ground of [false,true])for(const fps of [20,60,120]){
  const a=score.loft(flight,ground,1);let y=0,v=a.lift,time=0;
  while(time<flight-1e-8){const dt=Math.min(1/fps,flight-time);y+=v*dt+.5*a.gravity*dt*dt;v+=a.gravity*dt;time+=dt;}
  assert.ok(Math.abs(y)<1e-8);assert.ok(a.lift*flight/2+.5*a.gravity*(flight/2)**2>40);
 }
});
test('bounded salvos leave a bow answer and alternate their open side',()=>{
 assert.equal(score.mayLaunch({ahead:450,salvos:0}),true);assert.equal(score.mayLaunch({ahead:320,salvos:1}),true);
 for(const ahead of [210,520])assert.equal(score.mayLaunch({ahead,salvos:0}),false);
 assert.equal(score.mayLaunch({ahead:400,salvos:3}),false);assert.equal(score.gap(0),-score.gap(1));
 assert.ok(score.salvoGap+score.cueTime>1.8);assert.equal(score.tailFade(12),0);
});

test('cruise paths weave without changing their frozen endpoint across frame rates',()=>{
 for(const fps of [20,60,120])for(const flight of [2.7,3.5,4.2]){
  let y=0,x=0,t=0;const a={},b={};let high=0,wide=0;
  while(t<flight-1e-8){const dt=Math.min(1/fps,flight-t);score.cruise(t,flight,36,12,a);score.cruise(t+dt,flight,36,12,b);y+=b.y-a.y;x+=b.side-a.side;t+=dt;high=Math.max(high,y);wide=Math.max(wide,Math.abs(x));}
  assert.ok(Math.abs(x)<1e-8&&Math.abs(y)<1e-8);assert.ok(high>35&&wide>5);
 }
 const p=score.plan(1);assert.ok(p.slots.some(s=>p.altitude+s.height<40));assert.ok(p.slots.some(s=>p.altitude+s.height>150));
});

test('regional patrols adapt to the skyline without increasing the number or changing frozen trajectories',()=>{
 for(const region of ['canyon','mountain','lake','city'])for(const aspect of [.46,2.16]){
  const p=score.plan(3,true,aspect,region),base=score.plan(3,true,aspect);
  assert.equal(p.total,base.total);assert.equal(p.sentry,base.sentry);assert.deepEqual(p.slots.map(x=>x.depth),base.slots.map(x=>x.depth));
  assert.ok(p.slots.every(x=>Number.isFinite(x.height+x.side)&&Math.abs(x.side)<=60));assert.ok(p.altitude+p.slots[0].height>10);
 }
 assert.ok(score.plan(0,true,.5,'canyon').altitude<score.plan(0).altitude);
});
test('new missile ribbons keep a committed dodge lane, bounded size and a readable stagger',()=>{
 for(const pattern of [9,10,11])for(const gap of [-7,7]){
  const p=score.flourish(pattern,gap);assert.ok(p.length>15&&p.length<60);assert.ok(p.some(q=>q.delay>0));
  for(const q of p){assert.ok(Math.abs(q.x-gap)>5.5||Math.abs(q.y)>2.5);assert.ok(Math.abs(q.x)<=60&&Math.abs(q.y)<15&&q.delay>=0&&q.delay<1);}
 }
});

test('six Central patrol signatures vary their shapes and motion without frantic target jitter',()=>{
 const names=new Set(),shapes=new Set();
 for(let cycle=0;cycle<6;cycle++){
  const p=score.plan(cycle,true,.46,'mountain',true);names.add(p.profile);shapes.add(JSON.stringify(p.slots));
  assert.ok(p.total>=6&&p.total<=7&&p.closing>=22&&p.closing<=24.5);
  const out={};for(let i=0;i<p.sky;i++)for(let t=0;t<15;t+=.125){
   const a=score.slot(p,i,t,360,{}),b=score.slot(p,i,t+.01,360,out);assert.equal(b,out);
   assert.ok(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/.01<4);
   assert.ok(Math.abs(a.x)<65&&a.y+p.altitude>20&&Math.abs(a.z)<110);
   assert.deepEqual(score.slot(p,i,t,360,{}),a);
  }
 }
 assert.equal(names.size,6);assert.equal(shapes.size,6);
 const a=score.plan(0,true,.46,'mountain',true),b=score.plan(0,true,.46,'lake',true);assert.notEqual(a.profile,b.profile);
 const baseline=score.plan(0);assert.equal(baseline.profile,'patrol');assert.equal(score.slot(baseline,0,0,690).x,-42);
});
test('each regional patrol opens differently and traverses all twelve figures over four encounters',()=>{
 const first=new Set();
 for(const route of ['desert','lake','charyn','mountain','silk','astana']){
  const bars=Array.from({length:4},(_,i)=>score.phrase(route,i));
  for(const bar of bars)assert.equal(bar.length,score.limit);
  first.add(bars[0][0]);
  assert.deepEqual(bars.flat().sort((a,b)=>a-b),Array.from({length:12},(_,i)=>i));
  assert.deepEqual(score.phrase(route,4),bars[0]);
  assert.notEqual(score.phrase(route,0),bars[0]);
 }
 assert.equal(first.size,6);
});

test('the open side stays on the road near either verge',()=>{
 for(const half of [12,14,19,34])for(const salvo of [0,1,2]){
  for(let offset=-half;offset<=half;offset+=.5){
   const gap=score.gap(salvo,offset,half);
   assert.equal(Math.abs(gap),7);
   assert.ok(Math.abs(gap+offset)<=half-2);
  }
 }
});
test('hollow figures commit a centre line without filling the saddle-height gap',()=>{
 for(const gap of [-7,7]){
  const ring=Array.from({length:30},(_,i)=>({
   x:32*Math.cos(i*Math.PI/15),y:1+11*Math.sin(i*Math.PI/15),delay:0
  }));
  for(const figure of [ring,...[9,10,11].map(p=>score.flourish(p,gap))]){
   const line=score.corridor(figure,gap);
   assert.ok(line.length<=figure.length);
   assert.ok(line.some(p=>p.x===0&&p.y===0));
   assert.ok(line.every(p=>Math.abs(p.x-gap)>5.5||Math.abs(p.y)>2.5));
  }
 }
});
