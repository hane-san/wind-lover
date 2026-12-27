// A fictional reconstruction road. Metres east and south of 139.76 E, 35.64 N.
// Keep the geography local, including on the GPU, away from the other journeys.
(() => {
  'use strict';
  const X=180000,half=15.5,coast=WindTokyoCoast,rows=new Map(),grid=new Map();
  const starts={},names={toyosu:'豊洲市場',ariake:'有明埠頭',odaiba:'お台場海浜公園',bridge:'レインボーブリッジ',coil:'芝浦ループ',harumi:'晴海埠頭'};
  const clamp=v=>Math.max(0,Math.min(v,1));
  function bucket(map,key,v){if(!map.has(key))map.set(key,[]);map.get(key).push(v);}
  let path;
  // Use the very same clipped polygons for the quay faces, land and water tests.
  function indexCoast(){
    for(const rings of coast)for(const ring of rings)ring.forEach(([x,z],i)=>{
      const [u,v]=ring[(i+1)%ring.length];
      if(z===v)return;
      for(let k=Math.floor(Math.min(z,v)/40);k<=Math.floor(Math.max(z,v)/40);k++)
        bucket(rows,k,{x,z,v,slope:(u-x)/(v-z)});
    });
  }
  function land(x,z){
    let inside=false;
    for(const e of rows.get(Math.floor(z/40))||[])
      if((z>e.z)!==(z>e.v)&&x<e.x+(z-e.z)*e.slope)inside=!inside;
    return inside;
  }
  function install(routes){
    if(path)return path;
    indexCoast();
    // Cubic sections with explicit tangents on the two decks of the spiral.
    const pts=[],marks={};
    let a=[3140,-1500,10];
    function mark(key){marks[key]=pts.length;}
    function curve(b,c,d){
      const dist=(u,v)=>Math.hypot(v[0]-u[0],v[1]-u[1]);
      const n=Math.ceil((dist(a,b)+dist(b,c)+dist(c,d))/8);
      for(let i=0;i<n;i++){
        const t=i/n,r=1-t,f=j=>r*r*r*a[j]+3*r*t*(r*b[j]+t*c[j])+t*t*t*d[j];
        pts.push({x:X+f(0),z:f(1),y:f(2)});
      }
      a=d;
    }
    mark('toyosu');
    curve([3010,-1370,10],[2950,-1050,7],[2740,-900,7]);
    curve([2400,-657,7],[2190,-640,7],[2310,-410,10]);
    curve([2370,-295,11.5],[2470,-160,16],[2530,-65,16]);
    mark('ariake');
    curve([2650,125,16],[2860,320,8],[2640,464,8]);
    curve([2420,608,8],[2070,845,17],[1790,1040,16]);
    mark('odaiba');
    curve([1510,1235,15],[1140,1510,8],[995,1610,8]);
    curve([820,1731,8],[762,1587,8],[895,1495,8]);
    curve([1120,1339,8],[1350,1180,10],[1575,1025,17]);
    curve([1800,870,24],[1598,712,30],[1510,580,34]);
    mark('bridge');
    curve([1290,250,44],[1060,550,51],[880,562,51]);
    curve([800,567.33,51],[756,564.26,52],[694,540.08,52]);
    curve([446,443.36,52],[198,346.64,52],[-50,249.92,52]);
    mark('coil');
    curve([-125,220.67,52],[-220,183.62,50],[-292,155.54,46]);
    const arc=Math.PI*1.5+Math.atan(.39),steps=96;
    for(let i=0;i<steps;i++){
      const t=i/steps,angle=arc*(1-t);
      pts.push({x:X-341.78+137*Math.cos(angle),z:283.18+137*Math.sin(angle),y:46-26*t});
    }
    a=[-204.78,283.18,20];
    curve([-204.78,110,13.6],[-212,-210,8],[-203,-480,8]);
    mark('harumi');
    curve([-194,-750,8],[10,-1230,25],[155,-1440,25]);
    curve([300,-1650,25],[710,-1445,22],[935,-1380,18]);
    curve([1160,-1315,14],[1390,-1680,9],[1745,-1980,9]);
    curve([2120,-2297,9],[2380,-2610,18],[2700,-2450,18]);
    curve([3170,-2215,18],[3490,-1850,10],[3140,-1500,10]);
    pts.push({...pts[0]});
    path=routes.addCircuit('tokyo-bay',pts);
    Object.assign(path,{realm:'monsoon',region:'monsoon-bay',name:'東京湾岸',landscape:'city'});
    for(const key in marks)starts[key]=path.segments[marks[key]].s;
    for(const seg of path.segments){
      seg.half=half;
      const x=Math.floor(seg.a.x/96),z=Math.floor(seg.a.z/96);
      for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++)bucket(grid,i*10000+j,seg);
    }
    return path;
  }
  function near(x,z,y){
    let best=Infinity,gBest=null,along=0;
    const list=grid.get(Math.floor(x/96)*10000+Math.floor(z/96));
    if(!list)return null;
    for(const g of list){
      const l=Math.max(0,Math.min(g.length,(x-g.a.x)*g.tx+(z-g.a.z)*g.tz));
      const cx=g.a.x+g.tx*l,cz=g.a.z+g.tz*l,h=g.a.y+l*g.grade;
      const d2=(x-cx)**2+(z-cz)**2;
      const score=d2+(Number.isFinite(y)?4*Math.max(0,Math.abs(y-h)-6)**2:0);
      if(score>=best)continue;
      best=score;gBest=g;along=l;
    }
    if(!gBest)return null;
    const g=gBest,cx=g.a.x+g.tx*along,cz=g.a.z+g.tz*along;
    return {cx,cz,d:Math.hypot(x-cx,z-cz),path,half,tx:g.tx,tz:g.tz,nx:-g.tz,nz:g.tx,
      grade:g.grade,s:g.s+along,segment:g,y:g.a.y+along*g.grade};
  }
  function height(x,z){return land(x-X,z)?5:0;}
  function surface(x,z){
    const g=near(x,z);
    return g&&g.d<16?g.y+.14:height(x,z);
  }
  function ground(out,x,z,y){
    const r=near(x,z,y),deck=r&&r.d<half+1&&!(y<r.y-3);
    out.h=deck?r.y+.14:height(x,z);
    out.n.set(deck?-r.grade*r.tx:0,1,deck?-r.grade*r.tz:0).normalize();
    out.water=out.h===0;out.roof=false;
    return out;
  }
  // The inside face of the visible crash barrier is the only limit on the deck.
  function parapet(p,road){
    const {pos,vel}=p,r=road||near(pos.x,pos.z,pos.y),half=r?.half;
    if(!r||r.d<half-2.5)return;
    const lateral=(pos.x-r.cx)*r.nx+(pos.z-r.cz)*r.nz,sign=Math.sign(lateral);
    const dx=sign*r.nx,dz=sign*r.nz,amount=clamp((Math.abs(lateral)-half+2.5)/1.7);
    const v=Math.max(0,vel.x*dx+vel.z*dz)*amount;
    vel.x-=v*dx;vel.z-=v*dz;
    const over=Math.max(0,Math.abs(lateral)-half+.8);
    if(over){
      pos.x-=dx*over;pos.z-=dz*over;
      const fwd=Math.sin(p.yaw)*r.tx+Math.cos(p.yaw)*r.tz;
      const a=Math.atan2(r.tx,r.tz)+(fwd<0?Math.PI:0)-p.yaw;
      p.yaw+=.22*Math.atan2(Math.sin(a),Math.cos(a));
    }
  }
  // Keep the boom inside the suspension cables whilst looking across the bay.
  // Ease into this limit on the straight approach, before reaching either tower.
  function frame(road,eye){
    if(!road)return;
    const approach=clamp(Math.min(road.s-starts.coil+970,starts.coil+150-road.s)/105);
    if(!approach)return;
    const o=(eye.x-road.cx)*road.nx+(eye.z-road.cz)*road.nz;
    const excess=(o-Math.max(-16.6,Math.min(16.6,o)))*approach*approach*(3-2*approach);
    eye.x-=excess*road.nx;eye.z-=excess*road.nz;
  }
  const flocks={weights:[[1010,698],[460,65],[1990,-725]].map(([x,z],index)=>({
    index,w:.19,zone:{id:'bay',x:X+x,z,y:index===2?-21:5}
  }))};
  const quiet=s=>(s>starts.odaiba+480&&s<starts.odaiba+1230)||
    (s>starts.bridge-450&&s<starts.harumi+70);
  function area(s){
    let id='toyosu';
    for(const k in starts)if(s>=starts[k])id=k;
    return id;
  }
  globalThis.WindTokyo={install,get path(){return path;},starts,names,area,fork:4510,X,land,near,ground,surface,height,parapet,frame,flocks,quiet};
})();
