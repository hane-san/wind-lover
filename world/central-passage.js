/* Short flights across a quiet road. All positions stay in the landscape once
   a flock takes off. One shared mesh carries the articulated wings and tails. */
(() => {
  const places={
    desert:{name:'砂漠の廃線',bird:'サケイ',colour:0xb29264,span:.78,count:12,rate:5.3,flight:14,story:'錆びた貨車の窓に、砂色の翼が映る。'},
    mountain:{name:'オシュへの峠',bird:'イヌワシ',colour:0x553d2c,span:2.25,count:2,rate:1.5,flight:12,story:'雪嶺を背に、谷風に乗る二羽。'},
    lake:{name:'イシク・クル',bird:'ユリカモメ',colour:0xf1f2ea,span:1.08,count:11,rate:3.1,flight:9,story:'湖のほうから、白い翼が道を渡る。'},
    silk:{name:'隊商路',bird:'シュバシコウ',colour:0xeee7d9,span:2.08,count:5,rate:1.9,flight:10,neck:.46,story:'土壁の家々を越えて、長い脚が空に溶ける。'},
    astana:{name:'アスタナの草原',bird:'アネハヅル',colour:0xbcc3c8,span:1.72,count:9,rate:2.1,flight:12,neck:.39,story:'草の海の向こう、塔と同じ方角へ飛んでいく。'},
    charyn:{name:'シャリン峡谷',bird:'セーカーハヤブサ',colour:0x725641,span:1.22,count:3,rate:3.5,flight:18,story:'赤い岩壁の切れ目を、細い翼がすり抜ける。'}
  };
  const clamp=v=>Math.max(0,Math.min(1,v));
  function crossing(id,position,yaw,speed,serial=0){
    const p=places[id],fx=Math.sin(yaw),fz=Math.cos(yaw);
    const side=id==='lake'?Math.sign(fx*(-5000-position.z)-fz*(15500-position.x))||1:serial%2?1:-1;
    const vx=-side*p.flight*.74,vz=p.flight*.68,meet=3.55;
    // Start a little above the verge and cross a few metres ahead of the horse.
    const gallop=speed+Math.min(11,Math.max(0,(42-speed)*.65));
    const distance=Math.max(60,(gallop-vz)*meet+6);
    return {id,p,fx,fz,side,vx,vz,distance,meet,x:position.x+fx*distance,z:position.z+fz*distance,y:position.y,serial,age:0};
  }
  function pose(f,i,time,o={}){
    const {p,fx,fz,side,vx,vz}=f,wing=i%2?1:-1,rank=(i+1)>>1;
    const u=time-f.meet,seed=i*2.49+f.serial*.91,soar=f.id==='mountain'||f.id==='charyn';
    const spread=rank*wing*(soar?10:3.2);
    const ahead=vz*time-rank*3.3+spread*.62*side;
    const across=vx*u+spread+side*(Math.cos(u*.74)-1)*3+Math.sin(seed+time*.7)*1.2;
    o.x=f.x+fx*ahead-fz*across;o.z=f.z+fz*ahead+fx*across;
    o.y=f.y+(soar?22:14.5)+time*(soar?2:1.7)+Math.sin(seed+time*.97)*1.7+rank*.72;
    o.yaw=Math.atan2(fx*vz-fz*(vx-side*2.22*Math.sin(u*.74)),fz*vz+fx*(vx-side*2.22*Math.sin(u*.74)));
    o.bank=side*.22*Math.cos(u*.74)+Math.sin(seed+time*1.5)*.08;
    const beats=clamp((Math.sin(seed*.25+time*1.65)+.52)*2);
    o.flap=.08+Math.sin(time*p.rate*6.283+seed)*(soar?.22:.54)*beats;
    return o;
  }
  function create(THREE,scene){
    const positions=[],colours=[];
    const tint=new THREE.Color();
    function tri(a,b,c,shade){
      tint.setHex(shade);
      for(const v of [a,b,c]){positions.push(...v);colours.push(tint.r,tint.g,tint.b);}
    }
    // Half span = .5. A narrow wrist, separate outer primaries, tapered body and tail.
    for(const k of [-1,1]){
      const root=[0,0,.056],back=[0,0,-.059],wrist=[k*.278,.025,.084],elbow=[k*.21,.016,-.066];
      tri(root,wrist,elbow,0xfff9ef);tri(root,elbow,back,0xb6b1a5);
      tri(elbow,wrist,[k*.394,.016,-.047],0x88868a);
      for(let j=0;j<5;j++){
        tri(wrist,[k*(.5-j*.019),.009,-.005-j*.027],[k*(.38-j*.019),.012,-.012-j*.025],0x484750);
      }
      tri([0,-.025,0],[k*.041,0,-.17],[0,0,-.135],0x666574);
      tri([0,0,.155],[k*.035,.017,.012],[0,0,-.115],0xe0d6be);
      tri([0,0,.155],[k*.035,.017,.012],[0,-.028,-.065],0xaba596);
    }
    tri([0,0,.195],[.013,0,.12],[-.013,0,.12],0x57412a);
    for(const k of [-1,1])tri([k*.012,0,-.06],[k*.02,0,-.06],[k*.017,0,-.295],0x65462e);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
    const capacity=Math.max(...Object.values(places).map(p=>p.count));
    const wing=new THREE.InstancedBufferAttribute(new Float32Array(capacity),1);
    geo.setAttribute('wingLift',wing);
    const neck={value:0},mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,depthWrite:false});
    mat.onBeforeCompile=s=>{
      s.uniforms.longNeck=neck;
      s.vertexShader='attribute float wingLift; uniform float longNeck;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float a=abs(position.x);
        if(a>.05){
          float angle=wingLift*(a>.3?1.14:.8);
          transformed.y+=sin(angle)*a;
          transformed.x*=cos(angle);
        }else if(position.z>.10)transformed.z+=longNeck*.42;
        else if(position.z<-.25)transformed.z+=.17-longNeck*.42;
      `);
    };
    const mesh=new THREE.InstancedMesh(geo,mat,capacity),dummy=new THREE.Object3D(),o={};
    // r128 allocates instance colours from the live count at the first write.
    mesh.setColorAt(0,tint);
    mesh.name='central-passage';mesh.frustumCulled=false;mesh.visible=false;mesh.count=0;scene.add(mesh);
    let flight=null,serial=0,travel=0,earned=false;
    function clear(){flight=null;mesh.count=0;mesh.visible=false;serial=travel=0;earned=false;}
    function update(dt,id,position,yaw,speed,quiet,night,ground,cover,detour){
      if(!(dt>0))return;
      if(!quiet||!places[id]||night>.68){
        flight=null;mesh.visible=false;mesh.count=0;travel=0;return;
      }
      if(flight&&flight.id!==id){flight=null;mesh.visible=false;mesh.count=0;travel=0;}
      if(!flight){
        travel+=speed*dt;
        if(speed<15||travel<(serial===0||earned?14:detour?95:430))return;
        earned=false;flight=crossing(id,position,yaw,speed,serial++);
        // Sample the launch line once. Each wing also checks live terrain and cover.
        let floor=position.y;
        for(let i=-1;i<=1;i++)floor=Math.max(floor,ground(flight.x-flight.fz*25*i,flight.z+flight.fx*25*i));
        flight.y=floor;
        neck.value=flight.p.neck||0;
        tint.setHex(flight.p.colour);
        for(let i=0;i<flight.p.count;i++)mesh.setColorAt(i,tint);
        mesh.instanceColor.needsUpdate=true;
        mesh.userData.bird=flight.p.bird;
        mesh.userData.route=id;
        travel=0;
      }
      const f=flight,p=f.p;
      f.age+=dt;
      if(f.age>=7||f.age>1&&((f.x-position.x)*f.fx+(f.z-position.z)*f.fz+f.age*f.vz)< -25){flight=null;mesh.visible=false;mesh.count=0;return;}
      mat.opacity=clamp(Math.min(f.age*1.45,(7-f.age)*1.5))*(1-clamp((night-.38)/.3));
      let count=0;
      for(let i=0;i<p.count;i++){
        pose(f,i,f.age,o);
        const dx=o.x-position.x,dz=o.z-position.z;
        if(dx*f.fx+dz*f.fz< -20||o.y<ground(o.x,o.z)+2)continue;
        if(Number.isFinite(cover.fraction(o,o)))continue;
        dummy.position.set(o.x,o.y,o.z);dummy.rotation.set(-.08,o.yaw,o.bank,'YXZ');
        dummy.scale.setScalar(p.span*(1+.065*Math.sin(i*1.93)));dummy.updateMatrix();
        mesh.setMatrixAt(count,dummy.matrix);wing.setX(count++,o.flap);
      }
      mesh.count=count;mesh.visible=count>0;
      if(count)wing.needsUpdate=mesh.instanceMatrix.needsUpdate=true;
    }
    return {mesh,clear,update,reward(){earned=true;}};
  }
  globalThis.WindPassage=Object.freeze({places,crossing,pose,create});
})();
