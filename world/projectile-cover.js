/* Swept projectile cover, indexed independently of riding intent and camera padding. */
(() => {
  const EPS=1e-10,finite=Number.isFinite;
  function axis(p,v,lo,hi,range){
    if(Math.abs(v)<EPS)return p>=lo-EPS&&p<=hi+EPS;
    let a=(lo-p)/v,b=(hi-p)/v;if(a>b){const t=a;a=b;b=t;}
    range[0]=Math.max(range[0],a);range[1]=Math.min(range[1],b);return range[0]<=range[1]+EPS;
  }
  function entry(box,padding){
    if(!box||![box.x,box.z,box.c,box.s,box.hw,box.hd,box.bottom,box.top].every(finite)||box.hw<0||box.hd<0||box.top<box.bottom)return null;
    const length=Math.hypot(box.c,box.s);if(Math.abs(length-1)>.001)return null;
    const c=box.c/length,s=box.s/length,hw=box.hw+padding,hd=box.hd+padding;
    const result={x:box.x,z:box.z,c,s,hw,hd,bottom:box.bottom-padding,top:box.top+padding,stamp:0,slope:0,roof:0,ramp:Boolean(box.ramp)};
    if(result.ramp){
      if(![box.base,box.rise,box.dir].every(finite)||box.hd<=0||box.rise<0||box.dir===0)return null;
      result.slope=(box.dir>0?1:-1)*box.rise/(2*box.hd);
      result.roof=box.base+box.rise*.5+padding*Math.sqrt(1+result.slope*result.slope);
    }
    result.rx=Math.abs(c)*hw+Math.abs(s)*hd;result.rz=Math.abs(s)*hw+Math.abs(c)*hd;return result;
  }
  function hit(box,a,b,limit,range){
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,x=(a.x-box.x)*box.c-(a.z-box.z)*box.s,z=(a.x-box.x)*box.s+(a.z-box.z)*box.c;
    const vx=dx*box.c-dz*box.s,vz=dx*box.s+dz*box.c;range[0]=0;range[1]=limit;
    if(!axis(x,vx,-box.hw,box.hw,range)||!axis(z,vz,-box.hd,box.hd,range)||!axis(a.y,dy,box.bottom,box.top,range))return Infinity;
    if(box.ramp){
      // The solid ramp ends at y = base + rise/2 + slope*z, leaving air above its low end.
      const p=a.y-box.roof-box.slope*z,v=dy-box.slope*vz;
      if(Math.abs(v)<EPS){if(p>EPS)return Infinity;}
      else if(v>0)range[1]=Math.min(range[1],-p/v);else range[0]=Math.max(range[0],-p/v);
      if(range[0]>range[1]+EPS)return Infinity;
    }
    return range[0]>=-EPS&&range[0]<=limit+EPS?Math.max(0,Math.min(limit,range[0])):Infinity;
  }
  function create({cellSize=128,padding=0}={}){
    if(!finite(cellSize)||cellSize<=0||!finite(padding)||padding<0)throw new RangeError('Invalid projectile cover dimensions');
    const grid=new Map(),entries=[],large=[],range=new Float64Array(2);
    let source=null,sourceLength=-1,queryStamp=0,dirty=true,queryA=null,queryB=null,queryLimit=1,best=Infinity;
    const stats={builds:0,queries:0,boxes:0,largeBoxes:0,cells:0,candidates:0,lastCandidates:0,lastCells:0};
    function set(boxes,force=false){
      boxes=boxes||[];if(!force&&!dirty&&source===boxes&&sourceLength===boxes.length)return;
      source=boxes;sourceLength=boxes.length;dirty=false;grid.clear();entries.length=large.length=0;stats.builds++;
      for(const box of boxes){const item=entry(box,padding);if(!item)continue;entries.push(item);
        const x0=Math.floor((item.x-item.rx)/cellSize),x1=Math.floor((item.x+item.rx)/cellSize),z0=Math.floor((item.z-item.rz)/cellSize),z1=Math.floor((item.z+item.rz)/cellSize);
        if((x1-x0+1)*(z1-z0+1)>1024){large.push(item);continue;}
        for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const key=x+','+z;let list=grid.get(key);if(!list){list=[];grid.set(key,list);}list.push(item);}
      }
      stats.boxes=entries.length;stats.largeBoxes=large.length;stats.cells=grid.size;
    }
    function test(item){
      if(item.stamp===queryStamp)return;item.stamp=queryStamp;stats.lastCandidates++;
      if(Math.max(queryA.y,queryB.y)<item.bottom||Math.min(queryA.y,queryB.y)>item.top)return;
      const at=hit(item,queryA,queryB,Math.min(queryLimit,best),range);if(at<best)best=at;
    }
    function fraction(a,b,limit=1){
      stats.queries++;stats.lastCandidates=stats.lastCells=0;
      if(!a||!b||!finite(a.x)||!finite(a.y)||!finite(a.z)||!finite(b.x)||!finite(b.y)||!finite(b.z)||!finite(limit)||limit<0)return Infinity;
      if(dirty)set(source,true);limit=Math.min(1,limit);
      if(++queryStamp>0x3fffffff){queryStamp=1;for(const item of entries)item.stamp=0;}
      queryA=a;queryB=b;queryLimit=limit;best=Infinity;const endX=a.x+(b.x-a.x)*limit,endZ=a.z+(b.z-a.z)*limit;
      const dx=b.x-a.x,dz=b.z-a.z,stepX=Math.sign(dx),stepZ=Math.sign(dz),deltaX=stepX?cellSize/Math.abs(dx):Infinity,deltaZ=stepZ?cellSize/Math.abs(dz):Infinity;
      let x=Math.floor(a.x/cellSize),z=Math.floor(a.z/cellSize);
      const lastX=Math.floor(endX/cellSize),lastZ=Math.floor(endZ/cellSize);
      let nextX=stepX?((x+(stepX>0?1:0))*cellSize-a.x)/dx:Infinity,nextZ=stepZ?((z+(stepZ>0?1:0))*cellSize-a.z)/dz:Infinity;
      for(const item of large)test(item);
      while(true){
        stats.lastCells++;const list=grid.get(x+','+z);if(list)for(const item of list)test(item);
        if(best===0||x===lastX&&z===lastZ||Math.min(nextX,nextZ)>Math.min(limit,best)+EPS)break;
        if(stats.lastCells>4096){for(const item of entries)test(item);break;}
        if(nextX<nextZ-EPS){x+=stepX;nextX+=deltaX;}
        else if(nextZ<nextX-EPS){z+=stepZ;nextZ+=deltaZ;}
        else{x+=stepX;z+=stepZ;nextX+=deltaX;nextZ+=deltaZ;}
      }
      stats.candidates+=stats.lastCandidates;return best;
    }
    return {set,fraction,invalidate(){dirty=true;},stats};
  }
  function terrainFraction(a,b,surface,{step=4,padding=.05,maxSteps=256}={}){
    if(!finite(step)||step<=0||!finite(padding)||padding<0||!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('Invalid terrain sweep dimensions');
    if(!a||!b||typeof surface!=='function'||![a.x,a.y,a.z,b.x,b.y,b.z].every(finite))return Infinity;
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,n=Math.max(1,Math.min(maxSteps,Math.ceil(Math.hypot(dx,dz)/step)));
    const gap=t=>a.y+dy*t-surface(a.x+dx*t,a.z+dz*t)-padding;
    let previous=gap(0);if(finite(previous)&&previous<=0)return 0;
    for(let i=1;i<=n;i++){
      const at=i/n,value=gap(at);
      if(finite(value)&&value<=0){
        let lo=(i-1)/n,hi=at;
        if(!finite(previous))return at;
        for(let j=0;j<8;j++){const mid=(lo+hi)/2,g=gap(mid);if(finite(g)&&g<=0)hi=mid;else lo=mid;}
        return hi;
      }previous=value;
    }return Infinity;
  }
  globalThis.WindProjectileCover=Object.freeze({create,terrainFraction});
})();
