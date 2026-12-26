// One reusable articulated airframe. The light, arrow target and missile source
// all share the same world-space socket, even when banking around a bend.
(function(root){
  const profiles=[
    {name:'砂海の隼',paint:0xac5031,trim:0xffcd76,fold:.21,sweep:.31,patterns:[6,10,5]},
    {name:'天山の大鷲',paint:0x1d6879,trim:0xb9f2ee,fold:.13,sweep:.05,patterns:[7,8,9]},
    {name:'草原の火の鳥',paint:0x444187,trim:0xffae5c,fold:.27,sweep:.22,patterns:[11,6,0]}
  ];
  function profile(route){
    return profiles[route==='desert'||route==='silk'?0:route==='mountain'||route==='lake'?1:2];
  }
  function due(style,cycle,hull){
    return hull>=2&&(style==='hunt'?cycle%2===0:style==='journey'&&cycle%3===1);
  }
  function create({THREE:T,scene,Merger,G,M}){
    const group=new T.Group(),base=M(0,0,0);
    scene.add(group);group.visible=false;
    const ink=0x172738,brass=0xe2a151,bone=0xf1dfb8,steel=0x324c62;
    const skin=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:22,side:T.DoubleSide});
    function hull(parent,make){
      const m=new Merger();
      make((g,...args)=>m.part(base,g,...args));
      const mesh=new T.Mesh(m.build(),skin);parent.add(mesh);return mesh;
    }
    const enamel=new T.MeshPhongMaterial({flatShading:true,shininess:35,side:T.DoubleSide});
    const trim=new T.MeshBasicMaterial(),amber=new T.MeshBasicMaterial({color:0xff562b});
    const hot=new T.MeshBasicMaterial({color:0xfff7af});
    function fit(parent,geo,x,y,z,w,h,d,mat,r=0){
      const mesh=new T.Mesh(geo,mat);
      mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=r;parent.add(mesh);return mesh;
    }
    function optic(parent,x,y,z,r){
      const obj=new T.Group();parent.add(obj);obj.position.set(x,y,z);
      fit(obj,G.ico,0,0,2,r*1.45,r*1.45,r,skinWithColour);
      fit(obj,G.crown,0,0,-.5,r*1.07,r,r*1.07,trim).rotation.x=Math.PI/2;
      const lamp=fit(obj,G.ico,0,0,-1,r,r,r*.48,amber);
      fit(obj,G.box,0,0,-r*.63,r*.88,r*.88,.85,hot,Math.PI/4);
      return {obj,lamp};
    }
    const skinWithColour=new T.MeshPhongMaterial({color:ink,flatShading:true});
    const body=hull(group,p=>{
      p(G.ico,0,0,0,17,12,27,ink);
      p(G.ico,0,6,-6,12,9,19,bone);
      p(G.ico,0,3,-19,6,5,12,brass);
      p(G.cone,0,-.4,-26,3,9,3,brass,0,-2.9);
      for(const side of [-1,1]){
        p(G.box,side*8,4,-16,12,2.2,4,ink,side*.2,0,side*.37);
        p(G.ico,side*8,7,4,8,8,23,steel,side*.26);
        p(G.cone,side*10,13,3,3,19,3,brass,0,.65,-side*.4);
        for(let j=0;j<3;j++)p(G.ico,side*(8-j*3),-2+j,24-j*4,4,2,18,j===1?brass:ink,side*(.32-j*.13));
      }
    });
    const core=optic(body,0,-6,-19,8);
    const wings=[-1,1].map(side=>{
      const hinge=new T.Group();group.add(hinge);hinge.position.set(side*9,1,0);
      const wing=hull(hinge,p=>{
        p(G.ico,side*22,0,0,32,7,15,steel,side*.02);
        p(G.box,side*23,2,-6,48,3,6,brass,side*.035);
        for(let i=0;i<7;i++){
          const x=14+i*8,y=i<4?1:(i-4)*3;
          p(G.ico,side*x,y,6,12,4.8,19-i*.4,i%2?steel:ink,side*(.24+i*.11),0,side*.24);
          p(G.ico,side*(x+4),y+.75,-7,9,4,4,bone,0,0,side*.24);
          p(G.box,side*(x+4),y-.4,-10,6,1.2,1.5,brass,0,0,side*.24);
        }
        for(let i=0;i<4;i++){
          p(G.ico,side*(60+i*4),8+i*3,11-i*6,24-i*2,2.2,5,i%2?brass:ink,side*(.42-i*.17),0,side*.36);
        }
      });
      fit(wing,G.ico,side*33,2,-8,27,4,7,enamel,side*.06);
      const port=optic(wing,side*34,-3,-14,6.6);
      const flap=hull(wing,p=>{
        for(let i=0;i<4;i++)p(G.box,side*(32+2*i),-3,-10,1.1,11,1.8,ink,0,0,side*.12);
      });
      return {side,hinge,wing,port,flap};
    });
    // Each regional frame has its own outline as well as its own volley order.
    const swept=hull(body,p=>{
      for(const side of [-1,1]){
        p(G.ico,side*16,10,11,5,2.4,28,brass,side*.7,0,-side*.25);
        p(G.ico,side*10,14,0,3,12,4,ink,0,.55,-side*.65);
      }
    });
    const crown=hull(body,p=>{
      for(let j=-2;j<=2;j++){
        p(G.ico,j*5,14-Math.abs(j),6,3,15,5,j%2?brass:bone,0,.25,-j*.37);
      }
    });
    const halo=fit(core.obj,G.crown,0,0,.1,13,9,13,hot);
    halo.rotation.x=Math.PI/2;
    let owner=null,kind=null;
    function clear(){
      group.visible=false;owner=null;
    }
    function start(f,fx,fz){
      owner=f;kind=profile(f.route);group.visible=true;
      group.rotation.set(0,Math.atan2(fx,fz),0,'YXZ');
      enamel.color.set(kind.paint);trim.color.set(kind.trim);
      f.giant=kind.name;f.score.closing=18;f.score.altitude=70*f.score.skyScale+7;
      f.phrase=kind.patterns;f.pat=f.phrase[0];
      f.drones=wings.map(w=>{
        const d=new T.Vector3();d.wing=w.side;
        w.node=d;w.wing.position.set(0,0,0);w.wing.rotation.z=0;w.wing.visible=true;
        w.port.obj.visible=true;w.flap.visible=true;w.broken=0;return d;
      });
      f.launchers=f.drones.slice();f.n=f.drones.length;
      core.obj.visible=false;
      swept.visible=kind===profiles[0];crown.visible=kind===profiles[2];
      pose(f,0,fx,fz);
    }
    function pose(f,dt,fx,fz){
      if(f!==owner)return;
      const angle=Math.atan2(fx,fz)-group.rotation.y;
      group.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-3*dt));
      group.rotation.z=.055*Math.sin(f.age*1.12);
      group.position.copy(f.pos);group.position.y+=2*Math.sin(f.age*.93);
      for(const w of wings){
        const broken=!f.drones.includes(w.node);
        w.hinge.rotation.y=-w.side*kind.sweep;
        w.hinge.rotation.z=w.side*(kind.fold+Math.sin(f.age*1.45)*.12);
        w.flap.visible=w.port.obj.visible=!broken;
        if(broken){
          // A severed wing loses lift, then fragments before reaching the road.
          w.broken+=dt;const u=Math.min(1,w.broken/1.05);
          w.wing.rotation.z=-w.side*u*.78;w.wing.position.set(w.side*12*u,-14*u*u,15*u);
          w.wing.visible=u<1;
        }else{
          w.port.lamp.material=f.cue||f.flash?hot:amber;
          w.port.obj.getWorldPosition(w.node);
        }
      }
      if(core.obj.visible){
        const radius=13+1.2*Math.sin(f.age*5);
        halo.scale.set(radius,9,radius);
        core.lamp.material=f.cue||f.flash?hot:amber;
        core.obj.getWorldPosition(f.drones[0]);
      }
    }
    function strike(f,d){
      if(owner!==f)return;
      if(!d.wing){clear();return 'destroyed';}
      const wing=wings.find(w=>w.node===d);
      wing.port.obj.visible=false;
      if(f.n)return 'wing';
      core.obj.visible=true;
      const centre=core.obj.getWorldPosition(new T.Vector3());
      f.drones.push(centre);f.n=1;f.launchers=null;f.fireT=Math.max(f.fireT,1.2);
      f.cue=null;f.sourceReady=false;f.sourceCheckT=0;
      return 'core';
    }
    return {start,pose,clear,strike,group};
  }
  root.WindWarden={create,profile,due};
})(globalThis);
