import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Use the game's prepared network and height field, then intersect the triangles actually built
// at both detail resolutions. Comparing two analytical height functions misses road-edge spikes.
class Vector3 {
  constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}
  set(x,y,z){Object.assign(this,{x,y,z});return this;}
  normalize(){const n=Math.hypot(this.x,this.y,this.z)||1;this.x/=n;this.y/=n;this.z/=n;return this;}
}
class Colour {constructor(hex=0){this.r=((hex>>>16)&255)/255;this.g=((hex>>>8)&255)/255;this.b=(hex&255)/255;}}
const root=new URL('../',import.meta.url),read=p=>fs.readFileSync(new URL(p,root),'utf8');
const context=vm.createContext({THREE:{Vector3,Color:Colour},localStorage:{getItem:()=>null,setItem:()=>{}},matchMedia:()=>({matches:true}),window:{},document:{querySelector:()=>null},WindMonsoon:{}});
for(const name of ['featured-routes','route-guidance','tokyo-coast','tokyo-bay','nearby-solids'])vm.runInContext(read('world/'+name+'.js'),context);
const html=read('prototype/index.html'),prefix=html.slice(html.indexOf("'use strict';"),html.indexOf('// ---------------------------------------------------------------- renderer / scene'));
vm.runInContext(prefix+'const HOVER=1;globalThis.audit={heightAt,railY,railZ,TOURS,highway,deckAt,ground};})();',context);
const w=context.audit;
function terrain(x,z,step){
  const x0=Math.floor(x/step)*step,z0=Math.floor(z/step)*step,u=(x-x0)/step,v=(z-z0)/step;
  const a=w.heightAt(x0,z0),b=w.heightAt(x0+step,z0),c=w.heightAt(x0,z0+step),d=w.heightAt(x0+step,z0+step);
  return u+v<=1?a*(1-u-v)+b*u+c*v:b*(1-v)+c*(1-u)+d*(u+v-1);
}
function triangle(p,a,b,c){
  const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z,px=p.x-a.x,pz=p.z-a.z,det=bx*cz-cx*bz,u=(px*cz-cx*pz)/det,v=(bx*pz-px*bz)/det;
  return u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6?a.y+(b.y-a.y)*u+(c.y-a.y)*v:null;
}
const vertex=(p,off)=>({x:p.x+p.nx*off,y:p.y+.14,z:p.z+p.nz*off});
test('both detail grids stay beneath five lanes of every Central Asian road segment',()=>{
  let samples=0,worst=Infinity;
  for(const step of [12,480/56])for(const path of w.TOURS.paths)for(const seg of path.segments){
    const p=w.TOURS.at(path,seg.s+seg.length*.5),a=vertex(seg.a,seg.half),b=vertex(seg.a,-seg.half),c=vertex(seg.b,seg.half),d=vertex(seg.b,-seg.half);
    for(const off of [-seg.half+.5,-seg.half*.5,0,seg.half*.5,seg.half-.5]){
      const point={x:p.x-seg.tz*off,z:p.z+seg.tx*off},road=triangle(point,a,c,b)??triangle(point,b,c,d);
      if(road===null)continue;
      const clearance=road-terrain(point.x,point.z,step);samples++;worst=Math.min(worst,clearance);
      assert.ok(clearance>.10,JSON.stringify({path:path.id,step,s:p.s,off,clearance}));
    }
  }
  assert.ok(samples>65000,'Exercise every prepared road segment: '+samples);
  assert.ok(worst>.10);
});
test('cut-and-fill verges preserve distinct upper and lower decks at legacy bridges',()=>{
  let bridges=0;
  for(let x=0;x<=120000;x+=40){
    const z=w.railZ(x),hw=w.highway(x,z),cx=hw.cx,cz=hw.cz,deck=w.deckAt(cx,cz),rail=w.railY(x);
    if(hw.d>=3||rail-deck<=10)continue;
    const under=w.ground(cx,cz,deck+1.25).h,above=w.ground(x,z,rail+1.3).h;bridges++;
    assert.ok(Math.abs(under-deck-.25)<.02,JSON.stringify({x,under,deck}));
    assert.ok(Math.abs(above-rail-.16)<.02,JSON.stringify({x,above,rail}));
  }
  assert.ok(bridges>=14,'Exercise elevated crossings: '+bridges);
});
