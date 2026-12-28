import test from 'node:test';
import assert from 'node:assert/strict';
import '../world/nearby-solids.js';

test('all rotated corners and camera sweeps remain covered across negative tile edges',()=>{
  const index=WindNearbySolids.create();
  const boxes=Array.from({length:100},(_,i)=>({
    x:((i*37)%21-10)*128-.001,z:((i*31)%19-9)*128+.001,hw:i+1,hd:i%13+2
  }));
  for(const [i,b] of boxes.entries())for(const sign of [-1,1]){
    const x=b.x+Math.cos(i)*b.hw-Math.sin(i)*b.hd+sign*64;
    const z=b.z+Math.sin(i)*b.hw+Math.cos(i)*b.hd-sign*64;
    const hits=index.near(boxes,x,z,64);
    assert.ok(hits.includes(b));
    assert.ok(hits.length<boxes.length);
    assert.deepEqual(hits,boxes.filter(box=>hits.includes(box)));
  }
  assert.equal(index.near(boxes,1,2,65),boxes);
});

test('replacement batches, additions, removals and large platforms cannot leave stale solids',()=>{
  const index=WindNearbySolids.create(),box={x:0,z:0,hw:2,hd:5},far={...box,x:700};
  const boxes=[far];
  assert.deepEqual(index.near([box],0,0),[box]);
  assert.deepEqual(index.near(boxes,0,0),[]);
  boxes.push(box);
  assert.deepEqual(index.near(boxes,0,0),[box]);
  boxes.pop();
  assert.deepEqual(index.near(boxes,0,0),[]);
  boxes.push({...box,hw:20000});
  assert.equal(index.near(boxes,0,0),boxes);
  boxes.pop();
  assert.deepEqual(index.near(boxes,0,0),[]);
});
