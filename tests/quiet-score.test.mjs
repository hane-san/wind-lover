import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS,buildScore } from '../music/quiet-score.mjs';
import { ROUTE_POOLS } from '../music/route-playlist.mjs';

test('the twelve quiet and saved chamber songs retain breathing room',()=>{
  assert.equal(TRACKS.length,53);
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

test('thirty brave arrangements have distinct rhythms, bounded levels and stable saved identities',()=>{
 const riding=TRACKS.filter(t=>t.energy==='brave');assert.equal(riding.length,30);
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
test('the six island pieces have separate lead phrases, rhythms and a place in the moving playlist',()=>{
 const scores=['last-ferry','green-light','salt-and-silk','stone-steps','runway-lights','cloud-spine'];
 const tunes=new Set(),rhythms=new Set(),leads=new Set();
 for(const id of scores){
  const s=buildScore(id);
  assert.ok(Object.entries(ROUTE_POOLS).some(([region,pool])=>region.startsWith('monsoon-')&&pool[1]===id));
  const line=s.events.filter(e=>e.voice===s.lead&&e.beat<s.meter*4);
  assert.ok(line.length>=8);
  tunes.add(line.map(e=>e.midi-line[0].midi).join(','));
  rhythms.add(line.map(e=>e.beat).join(','));leads.add(s.lead);
  for(const [i,e]of s.events.entries()){
   assert.ok(Number.isFinite(e.midi+e.duration+e.velocity+e.beat));
   assert.ok(e.beat>=(s.events[i-1]?.beat??0)&&e.duration>0&&e.beat+e.duration<=s.totalBeats);
  }
 }
 for(const set of [tunes,rhythms,leads])assert.equal(set.size,scores.length);
});

test('coastal calls and replies have distinct contours and are reachable in automatic play',()=>{
 const contours=new Set(),pulses=new Set();
 for(const id of ['quay-radio','windward-span','field-fire','rain-gate','canal-flare','outrigger']){
  const s=buildScore(id);
  assert.ok(Object.entries(ROUTE_POOLS).some(([region,pool])=>pool.slice(0,region==='monsoon-bay'?2:3).includes(id)));
  assert.ok(s.seconds>50&&s.seconds<72);
  for(const line of [s.call,s.answer]){
   contours.add(line.map(([,n])=>n-line[0][1]).join(','));
   pulses.add(line.map(([at])=>at).join(','));
  }
  for(const voice of [s.lead,s.reply])assert.ok(s.events.some(e=>e.voice===voice));
 }
 assert.equal(contours.size,12);assert.equal(pulses.size,12);
});
