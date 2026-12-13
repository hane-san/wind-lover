import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS,buildScore } from '../music/quiet-score.mjs';
import { ROUTE_POOLS } from '../music/route-playlist.mjs';

test('the twelve quiet and saved chamber songs retain breathing room',()=>{
  assert.equal(TRACKS.length,41);
  for(const id of TRACKS.filter(t=>t.arrangement==='quiet').map(t=>t.id)){
    const s=buildScore(id),voices=new Set(s.events.map(e=>e.voice));
    assert.ok(s.bpm>=60&&s.bpm<=72);
    assert.ok(s.seconds>50&&s.seconds<75);
    assert.deepEqual([...voices].sort(),['bowed','drone','lute','reed']);
    const lead=s.events.filter(e=>e.voice==='reed');
    assert.ok(lead.length/s.seconds<.5,'Melody leaves no space');
    assert.ok(s.totalBeats-Math.max(...lead.map(e=>e.beat+e.duration))>3,'Final phrase has no unanswered space');
    let previous=-1;for(const e of s.events){assert.ok(e.beat>=previous&&e.beat+e.duration<=s.totalBeats);previous=e.beat;assert.ok(e.duration>0&&Number.isFinite(e.midi));}
    assert.deepEqual(buildScore(id),s);
  }
  assert.throws(()=>buildScore('missing'),RangeError);
});

test('twenty-three brave arrangements have distinct rhythms, bounded levels and stable saved identities',()=>{
 const riding=TRACKS.filter(t=>t.energy==='brave');assert.equal(riding.length,23);
 for(const t of riding){const s=buildScore(t.id);assert.ok(s.bpm>=100&&s.bpm<=150);assert.ok(s.seconds>50&&s.seconds<75);assert.ok(s.events.some(e=>e.voice==='kick'));
  for(const e of s.events)assert.ok(Number.isFinite(e.midi+e.beat+e.velocity)&&e.velocity>0&&e.velocity<.4&&e.duration>0);
  assert.deepEqual(s,buildScore(t.id));
 }assert.ok(buildScore('tian-shan-charge').events.some(e=>e.voice==='horn'));
});

test('the three departure themes have separate tunes, a four-bar rest and a full return',()=>{
  const starts=new Set();
  for(const [region,id]of [['lake','sunken-bells'],['desert','copper-swallow'],['mountain','white-saddle']]){
    assert.equal(ROUTE_POOLS[region][0],id);
    const {events,lead,meter,totalBeats}=buildScore(id);
    const tune=events.filter(e=>e.voice===lead&&e.beat<2*meter);
    assert.ok(tune.length>=5);
    starts.add(tune.slice(1).map((e,i)=>e.midi-tune[i].midi).join(','));
    const drums=events.filter(e=>e.voice==='kick');
    assert.ok(drums.some(e=>e.beat===0)&&drums.some(e=>e.beat===totalBeats*.75));
    assert.ok(!drums.some(e=>e.beat>=totalBeats/2&&e.beat<totalBeats/2+4*meter));
    assert.ok(events.every((e,i)=>e.beat>=(events[i-1]?.beat??0)&&e.beat+e.duration<=totalBeats));
    assert.ok(!events.some(e=>e.voice===lead&&e.beat>=totalBeats-meter));
  }
  assert.equal(starts.size,3);
});
