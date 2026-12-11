import test from 'node:test';
import assert from 'node:assert/strict';
await import('../world/terrain-mask.js');
const masks=globalThis.WindTerrainMask;
test('coarse terrain yields to exactly the published, half-open chunk footprints',()=>{
  const f=masks.createFootprint(),chunks=new Map([['0,0',{}],['-1,-1',{}]]);
  assert.equal(f.contains(20,20),false);assert.equal(f.update(chunks),true);
  for(const point of [[0,0],[479.999,479.999],[-.001,-.001],[-480,-480]])assert.equal(f.contains(...point),true);
  for(const point of [[480,10],[10,480],[-480.001,-1],[-1,0],[0,-1]])assert.equal(f.contains(...point),false);
  assert.equal(f.update(new Map([...chunks].reverse())),false);
});
test('detail published during a coarse build is hidden immediately and unloading reveals it again',()=>{
  const f=masks.createFootprint(),chunks=new Set(['0,0']);f.update(chunks);
  chunks.add('1,0');assert.equal(f.contains(600,100),false);f.update(chunks);assert.equal(f.contains(600,100),true);
  chunks.delete('0,0');f.update(chunks);assert.equal(f.contains(100,100),false);assert.equal(f.contains(600,100),true);
  f.update([]);assert.equal(f.count,0);assert.equal(f.contains(600,100),false);
});
test('origin shifts reuse the bounded mask while covering a complete grid with no stale cells',()=>{
  const f=masks.createFootprint(),data=f.data;f.update(['0,0']);
  const keys=[];for(let x=243;x<259;x++)for(let z=-24;z<-8;z++)keys.push(x+','+z);
  assert.equal(f.update(keys),true);assert.equal(f.count,256);assert.equal(f.data,data);assert.equal(f.data.length,1024);
  for(let x=243;x<259;x++)for(let z=-24;z<-8;z++)assert.equal(f.contains(x*480+240,z*480+240),true);
  assert.equal(f.contains(0,0),false);assert.equal(f.contains(242*480+240,-20*480),false);
  assert.throws(()=>f.update(['0,0','16,0']),RangeError);assert.equal(f.count,256);
});
test('shared material uniforms upload only when the published footprint changes',()=>{
  class Texture {constructor(data,width,height){this.image={data,width,height};this.version=0;}set needsUpdate(v){if(v)this.version++;}dispose(){this.disposed=true;}}
  class V2 {set(x,y){this.x=x;this.y=y;return this;}}
  const m=masks.create({DataTexture:Texture,Vector2:V2}),terrain={onBeforeCompile(){},customProgramCacheKey:()=>''},line={};
  const version=m.texture.version;m.attach(terrain);m.attach(line);m.attach(terrain);
  assert.equal(m.update(['0,0']),true);assert.equal(m.texture.version,version+1);assert.equal(m.update(['0,0']),false);assert.equal(m.texture.version,version+1);
  const shader=()=>({uniforms:{},vertexShader:'void main(){vec3 transformed=position;#include <project_vertex>}',fragmentShader:'void main(){#include <clipping_planes_fragment>}'}),a=shader(),b=shader();
  terrain.onBeforeCompile(a);line.onBeforeCompile(b);assert.equal(a.uniforms.wlDetailMask,b.uniforms.wlDetailMask);assert.equal(a.uniforms.wlDetailOrigin,b.uniforms.wlDetailOrigin);
  assert.ok(a.vertexShader.includes('modelMatrix*vec4(transformed,1.0)'));assert.ok(a.fragmentShader.includes('discard;'));
  m.dispose();assert.equal(m.texture.disposed,true);
});
