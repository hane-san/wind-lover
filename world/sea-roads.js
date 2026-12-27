// Continuous decks are present before the first frame. Split long roads into
// short batches so the camera only draws the spans entering the panorama.
(() => {
 function build({THREE:T,G,M,Merger,parent,routes,atlas,path,tree,heightAt,waterAt,stats,sky}){
  const mat=WindTokyo.patina(T,sky,false);
  const lamps=new Merger();
  const point=(p,o,h=0)=>new T.Vector3(p.x+(p.nx??-p.tz)*o,p.y+.14+h,p.z+(p.nz??p.tx)*o);
  const quad=(m,a,b,c,d,col)=>{m.tri(a,b,c,col);m.tri(a,c,d,col);};
  const box=(m,p,w,h,d,c,yaw=0)=>m.add(G.box,M(p.x,p.y,p.z,yaw,w,h,d),c);
  const beam=(m,a,b,w,col)=>{
   const v=b.clone().sub(a),rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());
   m.add(G.box,new T.Matrix4().compose(a.clone().lerp(b,.5),rot,new T.Vector3(w,a.distanceTo(b),w)),col);
  };
  function publish(m,id,material=mat){
   if(!m.p.length)return;
   const mesh=new T.Mesh(m.build(),material);
   mesh.userData.surface=id;mesh.userData.monsoon=true;parent.add(mesh);
  }
  const mix=(a,b,t)=>a+(b-a)*t;
  const cross=atlas.bridge;
  for(const road of [path,...atlas.roads]){
   const crossing=road===cross;
   let m=new Merger();
   function section(p){
    const q=atlas.stage(p.x,p.z),d=crossing?0:heightAt(p.x,p.z);
    const span=crossing||p.y>d+7;
    const weight=span?1:Math.max(0,(p.y-d-1)/6);
    const colour=(key,col)=>new T.Color(q.previous[key]).lerp(new T.Color(q[key]),q.blend).lerp(new T.Color(col),weight);
    return {span,y:d,id:q.id,track:mix(mix(q.previous.track,q.track,q.blend),crossing?14:19,weight),
     pave:colour('road',0x535861),edge:colour('verge',0x777679),
     wear:mix(q.previous.ruts,q.ruts,q.blend)*(1-weight)};
   }
   let prev=section(road.points[0]);
   for(const g of road.segments){
    const {a,b,half:w,index:i,s}=g,A=prev,B=section(b);
    prev=B;
    const x=(a.x+b.x)/2,z=(a.z+b.z)/2,yaw=Math.atan2(g.tx,g.tz);
    const plaza=atlas.plazaAt(x,z);
    const join=plaza&&Math.hypot(x-plaza.x,z-plaza.z)<85;
    const fork=crossing&&s<47;
    function strip(u,v,h,l,col){quad(m,point(a,u,h),point(b,u,h),point(b,v,l),point(a,v,l),col);}
    // All tracks share their boundary vertices. Fade wheel ruts into the sealed bridge.
    const band=(l,r,u,v,ca,cb)=>{
     // Run the first metres just under the Tokyo surface so the angled
     // branch fills both shoulders without coplanar triangles.
     const dip=d=>crossing?-.045*Math.max(0,1-d/55):0;
     const h=dip(s),k=dip(s+g.length);
     const a1=point(a,l,h),a2=point(a,r,h),b1=point(b,u,k),b2=point(b,v,k);
     for(const p of [a2,b2,a1,a1,b2,b1]){
      m.p.push(p.x,p.y,p.z);
      const c=p===a1||p===a2?ca:cb;m.c.push(c.r,c.g,c.b);
     }
    };
    if(!(road.atlas&&plaza&&Math.hypot(x-plaza.x,z-plaza.z)<57)){
     // The two roads share one level junction. Draw only the through road
     // over its centre, with the plaza infilling the approaches.

     const offsets=[-1,-.56,-.33,.33,.56,1];
     for(let j=0;j<5;j++){
      const u=offsets[j],v=offsets[j+1],k=j%2?.185:0;
      band(u*A.track,v*A.track,u*B.track,v*B.track,A.pave.clone().multiplyScalar(1-k*A.wear),B.pave.clone().multiplyScalar(1-k*B.wear));
     }
     for(const sign of [-1,1]){
      const near=sign>0?[A.track,w,B.track,w]:[-w,-A.track,-w,-B.track];
      band(...near,A.edge,B.edge);
     }
    }
    const elevated=A.span||B.span;
    g.rails=elevated&&!join&&!fork;
    if(g.rails){
     strip(-w,w,-2,-2,0x454c52);
     const metal=crossing?0xaf6448:0x63818a;
     for(const side of [-1,1]){
      const o=w*side;
      strip(o,o,-2,.32,0x8e8680);
      strip(o,o-side*.5,.32,.32,0xc8beab);
      strip(o,o,1.07,1.31,metal);
      strip(o-side*1.36,o-side*1.57,.035,.035,0xe9d5a8);
      box(m,point(a,o,.72),.31,1.39,.41,metal,yaw);
      if(i%4===0){
       box(lamps,point(a,o,1.5),.45,.39,.45,side<0?0xffc067:0xaadad1);
       if(crossing||i%8===0){
        const top=point(a,o,9),tip=point(a,o-side*2.3,10);
        beam(m,point(a,o),top,.18,0x525c5b);beam(m,top,tip,.2,0x525c5b);
        box(lamps,tip,1.7,.22,.54,0xffce85,yaw);
       }
      }
     }
     if(i%9===0&&!routes.candidates(x,z,70).some(r=>r.path!==road)){
      const base=Math.max(-4,A.y)-2;
      for(const side of [-1,1]){
       const v=point(a,side*w*.68,-1.6);
       beam(m,v,new T.Vector3(v.x,base,v.z),3.4,0x8c8684);
      }
      box(m,point(a,0,-3),w*1.8,2.7,5,0x68676a,yaw);
     }
    }
    if(!join&&!fork&&(elevated||['bay','khaosan','donmueang'].includes(A.id))&&i%3!==2)
     strip(-.13,.13,.036,.036,crossing?0xffb764:0xdfd9bf);
    if(!join&&!elevated&&i%3===0){
     const side=i%2?1:-1,v=point(a,side*(w+4+(i*37)%66));
     const palm=['straits','angkor','donmueang','thai','okinawa','ryukyu'].includes(A.id);
     if(!['bay','khaosan','edo'].includes(A.id)&&waterAt(v.x,v.z)===null&&heightAt(v.x,v.z)>2)
      tree({x:v.x,z:v.z,yaw},9+i%11,palm&&i%9===0);
    }
    if(i%96===95||i===road.segments.length-1){publish(m,'atlas-road');m=new Merger();}
   }
  }
  // Fan stays frame the horizon. The inner face of each pier and its stays
  // sit beyond the parapet so a rider can use the full width in either direction.
  const towers=new Merger();
  for(const s of [940,1520,2100]){
   const p=routes.at(cross,s),yaw=Math.atan2(p.tx,p.tz);
   const at=(o,h)=>point(p,o,h);
   for(const side of [-1,1]){
    const foot=at(side*24,-p.y-3),knee=at(side*21,48),top=at(side*13,132);
    beam(towers,foot,knee,6,0x995342);beam(towers,knee,top,5.6,0xd2b79b);
    box(towers,at(side*13,135),5.6,8,5.6,0xa64b32,yaw);
    box(lamps,at(side*13,139),1.4,1.8,1.4,0xff7142);
    for(const dir of [-1,1])for(let j=0;j<11;j++){
     const end=routes.at(cross,s+dir*(45+20*j));
     beam(towers,at(side*(19-j*.6),69+j*6.15),point(end,side*17.55,.25),.36,0xf1dcc2);
    }
   }
   box(towers,at(0,49),44,6,6,0xc1815d,yaw);
   box(towers,at(0,124),31,4,5,0xc29676,yaw);
   box(towers,at(0,-4),49,4,9,0x89706a,yaw);
  }
  stats.bridges++;publish(towers,'strait-towers');
  publish(lamps,'strait-lights',new T.MeshLambertMaterial({vertexColors:true,emissive:0x674128}));
 }
 globalThis.WindSeaRoads={build};
})();
