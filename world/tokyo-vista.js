// Tokyo Bay at the end of the evacuation. Static meshes are local to the bay.
// One shared noise texture drives broken windows, salt, tarmac and the tide.
(() => {
  'use strict';
  const bay=WindTokyo,labels=[],signs=[];
  const ease=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
  const nightAt=s=>ease(7480,9750,s)*(1-ease(11900,bay.path.length,s));
  function light({sky,scene,renderer,hemi,sun},s,blend=1){
    // Preserve the approaching island light while the sky above the port recedes.
    const fadeBack=[];
    if(blend<1){
      for(const v of [sky.top,sky.hor,sky.bot,sky.cloudColour,sky.sunDir,sky.sunCol]){
        const before=v.value.clone();fadeBack.push(()=>v.value.lerp(before,1-blend));
      }
      for(const obj of [hemi.color,hemi.groundColor,sun.color,sun.position]){
        const before=obj.clone();fadeBack.push(()=>obj.lerp(before,1-blend));
      }
      for(const [obj,key] of [[scene.fog,'near'],[scene.fog,'far'],[hemi,'intensity'],[sun,'intensity'],
        ...[sky.evening,sky.night,sky.stars,sky.cloudForm,sky.cloudCover].map(v=>[v,'value'])]){
        const before=obj[key];fadeBack.push(()=>obj[key]=before+(obj[key]-before)*blend);
      }
    }
    const fade=1-ease(11900,bay.path.length,s);
    const dusk=ease(1400,6100,s)*fade,night=nightAt(s);
    const mix=(a,b,c)=>(a+(b-a)*dusk)*(1-night)+c*night;
    const colour=(out,a,b,c)=>out.setRGB(mix(a[0],b[0],c[0]),mix(a[1],b[1],c[1]),mix(a[2],b[2],c[2]));
    colour(sky.top.value,[.035,.30,.54],[.095,.115,.31],[.023,.032,.114]);
    colour(sky.hor.value,[1,.84,.68],[1,.52,.34],[.43,.36,.52]);
    colour(sky.bot.value,[.25,.4,.49],[.405,.31,.41],[.12,.14,.25]);
    colour(sky.cloudColour.value,[.94,.85,.79],[.85,.42,.38],[.32,.23,.43]);
    sky.evening.value=.24+.64*dusk;sky.night.value=night;sky.stars.value=night*.94;
    sky.cloudForm.value=.48;sky.cloudCover.value=.43-.12*dusk;
    sky.sunDir.value.set(-.932,.34-.244*dusk-.16*night,-.37).normalize();
    sky.sunCol.value.setRGB(1,.84-.17*dusk,.54).multiplyScalar(1-.95*night);
    scene.fog.near=160;scene.fog.far=3850-450*night;
    hemi.color.setRGB(.91,.94,1);hemi.groundColor.setRGB(.4,.36,.45);
    hemi.intensity=.89-.29*night;
    sun.color.setRGB(1,.78-.27*dusk,.56-.21*dusk);
    sun.position.copy(sky.sunDir.value);sun.position.y+=.28;sun.intensity=.88-.78*night;
    for(const apply of fadeBack)apply();
    scene.fog.color.copy(sky.hor.value);renderer.setClearColor(scene.fog.color);
  }
  let shallows;
  function sea(T,sky){
    if(!shallows){
      const {data,width,height,left,top,step}=WindIslands.soundings();
      const depth=new T.DataTexture(data,width,height,T.RGBAFormat);
      depth.magFilter=depth.minFilter=T.LinearFilter;
      depth.needsUpdate=true;
      shallows={depth:{value:depth},extent:{value:new T.Vector4(left,top,width*step,height*step)}};
    }
    const mat=new T.ShaderMaterial({
      uniforms:{...shallows,reef:sky.reef,noiseMap:sky.grain,haze:sky.hor,zenith:sky.top,lightDir:sky.sunDir,clock:sky.clock,night:sky.night},
      vertexShader:`varying vec3 v;varying vec2 p;
        void main(){p=position.xz;vec4 world=modelMatrix*vec4(position,1.);v=world.xyz-cameraPosition;
          gl_Position=projectionMatrix*viewMatrix*world;}`,
      fragmentShader:`uniform sampler2D noiseMap,depth;uniform vec4 extent;uniform vec3 haze,zenith,lightDir;uniform float clock,night,reef;
        varying vec3 v;varying vec2 p;
        void main(){
          vec3 d=normalize(v);float dist=length(v);
          vec2 drift=vec2(.003,.009)*clock;
          vec2 wave=texture2D(noiseMap,p*vec2(.005,.021)+drift).rb;
          float ripple=texture2D(noiseMap,p*vec2(.012,.066)-drift*.83).r;
          float a=wave.x*.55+ripple*.45;
          vec3 sea=mix(vec3(.067,.239,.308),vec3(.125,.097,.21),night);
          sea=mix(sea,vec3(.024,.48,.57),reef*(.54+.36*a));
          vec2 uv=(p-extent.xy)/extent.zw;
          // At the northern join the surveyed port uses its own coastline.
          float within=smoothstep(3500.,3740.,p.y)*step(0.,uv.x)*step(max(uv.x,uv.y),1.);
          float metres=texture2D(depth,uv).r*510.-256.;
          float nearBank=within*smoothstep(-196.,-20.,metres+33.*(wave.x-.5));
          float sand=nearBank*smoothstep(-110.,6.,metres+45.*(a-.5));
          vec3 shoal=mix(vec3(.078,.41,.41),vec3(.048,.74,.71),reef);
          sea=mix(sea,shoal,nearBank*(.36+.53*reef)*(1.-.57*night));
          sea+=sand*vec3(.15,.13,.05)*(.5+ripple)*(1.-night);
          vec3 sky=mix(haze,zenith,pow(clamp(-d.y+.23*(a-.5),.0,1.),.46));
          vec3 c=mix(sea,sky,.12+.46*pow(1.+d.y,4.))*(.72+.54*a);
          float facing=pow(max(0.,dot(normalize(d.xz),normalize(lightDir.xz))),32.);
          float sun=pow(max(0.,dot(vec3(d.x,-d.y,d.z),lightDir)),48.);
          c+=vec3(1.,.57,.27)*(1.-night)*facing*(.15+sun*(.25+1.85*smoothstep(.5,.68,a)));
          c+=vec3(.25,.25,.21)*smoothstep(.64,.81,wave.y)*exp(-dist*.0028);
          float breaker=metres+(a-.5)*23.+4.4*sin(clock*.74+p.x*.018+p.y*.011);
          float foam=1.-smoothstep(1.3,6.8,abs(mod(breaker+4.,26.)-13.));
          c+=foam*sand*smoothstep(.34,.79,ripple)*(.25+.2*reef)*(1.-night)*exp(-dist*.0028);
          gl_FragColor=vec4(mix(c,haze,smoothstep(180.,3650.,dist)),1.);
        }`
    });
    return new T.Mesh(new T.PlaneGeometry(46000,46000).rotateX(-Math.PI/2),mat);
  }
  function patina(T,sky,windows){
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    mat.extensions={derivatives:true};
    mat.customProgramCacheKey=()=>windows?'bay-facades':'bay-salt';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.grain=sky.grain;
      shader.uniforms.night=sky.night;shader.uniforms.reflectedSky=sky.hor;
      shader.vertexShader='varying vec3 bayLocal,bayNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n bayLocal=position;bayNormal=normal;');
      shader.fragmentShader='uniform sampler2D grain;uniform float night;uniform vec3 reflectedSky;varying vec3 bayLocal,bayNormal;\n'+
        shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          vec3 n=abs(bayNormal);bool wall=n.y<.45;
          vec2 p=wall?vec2(n.x>n.z?bayLocal.z:bayLocal.x,bayLocal.y):bayLocal.xz;
          vec3 grime=texture2D(grain,p*vec2(.016,.009)).rgb;
          float salt=texture2D(grain,p*.21).r;
          diffuseColor.rgb*=.69+.30*grime.r+.20*salt;
          // Narrow damp joints in the quays, cut by the oblique grid of reclaimed plots.
          if(!wall&&abs(bayLocal.y-5.)<.01){
            vec2 street=mat2(.815,.58,-.58,.815)*p;
            vec2 kerb=abs(mod(street,108.)-54.);
            float paving=1.-smoothstep(4.,6.,min(kerb.x,kerb.y));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.26,.27),paving*.76);
            diffuseColor.rgb*=.69+.56*grime.b;
          }
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.117,.07),.37*smoothstep(.51,.78,grime.b*.83+salt*.17));
          ${windows?`
            if(wall){
              vec2 cell=p/vec2(3.8,3.5);
              vec2 f=abs(fract(cell)-.5);
              float mask=(1.-smoothstep(.32,.42,f.x))*(1.-smoothstep(.22,.32,f.y));
              mask*=1.-smoothstep(.65,2.,length(fwidth(cell)));
              float pane=texture2D(grain,(floor(cell)+.5)/256.).g;
              float glint=smoothstep(.63,.89,pane)*smoothstep(.39,.68,grime.r);
              vec3 glass=mix(vec3(.06,.084,.123),vec3(.39,.5,.54),pane*grime.r);
              float reflection=smoothstep(.38,.83,grime.r)*(.24+.16*pane);
              glass+=mix(vec3(.09,.34,.49),reflectedSky,.62)*reflection;
              diffuseColor.rgb=mix(diffuseColor.rgb,glass,mask);
              totalEmissiveRadiance+=mask*vec3(.98,.47,.14)*glint*(.36+.9*night);
            }` : ''}
        `);
    };
    return mat;
  }
  function build({THREE:T,G,M,Merger,canvasTex,sky,colliders},parent,routes){
    let seed=91784;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const asphalt=WindCoastalLight.road(T,sky),salt=patina(T,sky,false),windows=patina(T,sky,true),lamps=new T.MeshBasicMaterial({vertexColors:true});
    const cream=0xd3cbbc,slate=0x404554,red=0xb54e36,teal=0x477876,iron=0x634947,amber=0xffbb60;
    const {path,starts,X}=bay;
    const V=(x,y,z)=>new T.Vector3(x,y,z),up=V(0,1,0);
    const root=new T.Group();root.position.x=X;parent.add(root);
    function publish(mesh,id){mesh.userData.tokyo=id;root.add(mesh);}
    function finish(m,id,mat=salt){if(m.p.length)publish(new T.Mesh(m.build(),mat),id);}
    const glow=new Merger(),m=new Merger();
    const box=(m,x,y,z,w,h,d,col,ry=0,rx=0,rz=0)=>m.add(G.box,M(x,y,z,ry,w,h,d,rx,rz),col);
    function beam(m,a,b,w,col,d=w){
      const axis=b.clone().sub(a),centre=a.clone().lerp(b,.5),len=axis.length();
      m.add(G.box,new T.Matrix4().compose(centre,new T.Quaternion().setFromUnitVectors(up,axis.normalize()),V(w,len+.035,d)),col);
    }
    function quad(m,a,b,c,d,col){m.tri(a,b,c,col);m.tri(a,c,d,col);}
    const solid=(x,z,w,d,y,h,yaw=0)=>colliders.push({x:x+X,z,c:Math.cos(yaw),s:Math.sin(yaw),hw:w/2,hd:d/2,bottom:y,top:y+h});
    publish(sea(T,sky),'tide');
    for(const rings of WindTokyoCoast){
      const outline=rings.map(r=>r.map(([x,z])=>new T.Vector2(x,z)));
      const faces=T.ShapeUtils.triangulateShape(outline[0],outline.slice(1));
      const points=outline.flat().map(p=>V(p.x,5,p.y));
      for(const [a,b,c]of faces)m.tri(points[a],points[c],points[b],0x687554);
      for(const ring of rings)ring.forEach(([x,z],i)=>{
        const [u,v]=ring[(i+1)%ring.length];
        quad(m,V(x,-.7,z),V(u,-.7,v),V(u,5,v),V(x,5,z),0x595450);
        beam(m,V(x,5,z),V(u,5,v),.72,0xaba494);
      });
    }
    const point=s=>routes.at(path,s);
    const via=(p,o,y=0)=>V(p.x-X+o*(p.nx??-p.tz),p.y+.14+y,p.z+o*(p.nz??p.tx));
    // No terrain mesh under the carriageway. Split it into short batches for frustum culling.
    let road=new Merger();
    for(const g of path.segments){
      const {a,b,s,index:i}=g;
      const bridge=s>=starts.coil-799&&s<starts.coil;
      function strip(l,h,r,k,col){quad(road,via(a,l,h),via(b,l,h),via(b,r,k),via(a,r,k),col);}
      strip(15.5,0,-15.5,0,0x484950);
      const startL=[15.5,s,1,0],startR=[-15.5,s,1,0],endL=[15.5,s+g.length,1,0],endR=[-15.5,s+g.length,1,0];
      WindCoastalLight.tag(road,startL,endL,endR,startL,endR,startR);
      strip(-16,-1.85,16,-1.85,slate);
      strip(-.1,.024,.1,.024,0xe7a057);
      for(const side of [-1,1]){
        if(side<0&&Math.abs(s-bay.fork)<47)continue;
        strip(side*15.5,0,side*15.5,.98,0xb7a99a);
        strip(side*15.5,.98,side*16,.98,0xd5cbb6);
        strip(side*16,.98,side*16,-1.85,0x716969);
        strip(side*13.23,.025,side*13.49,.025,0xd8cdba);
        if(i%2===0)strip(side*6.3,.025,side*6.54,.025,0xc8c0b6);
        if(i%3===0){
          const v=via(a,side*15.47,1.13);
          box(road,v.x,v.y,v.z,.31,.45,.31,iron);
          box(glow,v.x,v.y+.04,v.z,.35,.14,.35,side<0?0xffb96a:0xabc6b6);
        }
        if(i%8===0&&(!bridge||side<0)){
          const base=via(a,side*15.78),stem=via(a,side*15.78,10.4),tip=via(a,side*12.7,11.5);
          beam(road,base,stem,.21,iron);
          beam(road,stem,tip,.18,iron);
          box(i%5?glow:road,tip.x,tip.y,tip.z,1.85,.23,.65,i%5?amber:slate,Math.atan2(g.tx,g.tz));
        }
      }
      if(i%6===0){
        const yaw=Math.atan2(g.tx,g.tz);
        const q=via(a,0,-1.99);
        // Keep the descending road's entire envelope clear underneath the upper flyover.
        if(!bridge&&!(s>starts.coil+135&&s<starts.coil+205)&&a.y>7.2){
          box(road,q.x,q.y/2,q.z,6.2,q.y,4.8,0x999086,yaw);
          box(road,q.x,q.y-1.1,q.z,28,2.3,4,0x887e76,yaw);
        }
      }
      if(i%80===79||g===path.segments.at(-1)){publish(new T.Mesh(WindCoastalLight.deck(T,road),asphalt),'causeway');road=new Merger();}
    }
    // White portals, fan hangers, anchorages and the long disused lower railway deck.
    const dx=1/Math.hypot(1,.39),dz=.39*dx;
    const span=(u,o,y)=>V(322+dx*u-dz*o,y,395+dz*u+dx*o);
    const girder=(u,o,y,w,d,h,col,mesh=m)=>{
      const p=span(u,o,y);box(mesh,p.x,y,p.z,w,h,d,col,-Math.atan(.39));
      if(y-h/2>55||Math.abs(o)-d/2>16)solid(p.x,p.z,w,d,y-h/2,h,-Math.atan(.39));
    };
    girder(0,0,43,812,39,1.9,slate);
    for(const sign of [-1,1]){
      const u=sign*285;
      girder(u,0,3,32,69,10,0x686366);
      girder(u,0,38,12,54,7,cream);
      for(const h of [88,116])girder(u,0,h,7,46,5,cream);
      for(const o of [-22,22]){
        girder(u,o,65,9,6.4,122,0xe2dfd4);
        girder(u,o,23,12,9,40,0xaba5a3);
        girder(u,o,123,9.7,7.2,3,0xb8bab8);
        girder(u,o,126.5,1.4,1.4,1.35,0xff4931,glow);
        girder(sign*411,o,28,29,11,58,0x978f8a);
        for(let i=0;i<8;i++)girder(u,o,53+i*8,9.25,6.55,.42,0x887978);
      }
      for(const side of [-1,1]){
        beam(m,span(u,side*19,119),span(u,-side*19,90),1.2,cream);
        beam(m,span(u,side*19,86),span(u,0,75),1.4,cream);
      }
    }
    const sag=u=>Math.abs(u)<=285?62+61*(u/285)**2:123-66*(Math.abs(u)-285)/126;
    for(const side of [-1,1]){
      const o=side*19;
      for(let j=-411;j<411;){
        const k=Math.min(j< -285?-285:j<285?285:411,j+15);
        beam(m,span(j,o,sag(j)),span(k,o,sag(k)),1.08,cream);
        beam(m,span(j,o,51),span(j,o,sag(j)),.32,cream);
        beam(m,span(j,o,43),span(k,o,51),.65,0x989a99);
        beam(m,span(j,o,51),span(k,o,51),1.6,0xb6aaa0);
        beam(m,span(j,o,51),span(j,side*15,51),.78,slate);
        j=k;
      }
    }
    // Lettering is painted on physical signs. English transliterations survive font fallback.
    function signboard(s,label,latin,colour=0x235850){
      const p=point(s),yaw=Math.atan2(-p.tx,-p.tz),at=via(p,0,13.6);
      for(const side of [-1,1])beam(m,via(p,16.3*side,-2),via(p,16.3*side,14),.58,iron);
      beam(m,via(p,-16.5,14),via(p,16.5,14),.68,iron);
      const tex=canvasTex(768,192,(ctx,w,h)=>{
        ctx.fillStyle='#'+colour.toString(16);ctx.fillRect(0,0,w,h);ctx.strokeStyle='#e5d7b0';
        ctx.lineWidth=5;ctx.strokeRect(11,11,w-22,h-22);ctx.fillStyle='#f7e4ba';
        ctx.font='bold 87px sans-serif';ctx.fillText('↑',36,124);
        ctx.textAlign='center';ctx.font='bold 69px sans-serif';ctx.fillText(label,425,99,580);
        ctx.font='bold 36px sans-serif';ctx.fillText(latin,425,154,570);
        ctx.fillStyle='rgba(67,39,29,.36)';
        for(let i=0;i<135;i++)ctx.fillRect(rand()*w,rand()*h,rand()*12,rand()*26);
      });
      labels.push(tex);
      const board=new T.Mesh(new T.BoxGeometry(20,5,.45),new T.MeshBasicMaterial({map:tex,color:0xd5c8bd}));
      board.material.transparent=true;signs.push(board);board.position.copy(at);board.rotation.y=yaw;publish(board,'sign');
    }
    for(const [s,label,latin,c]of [[87,'豊 洲 市 場','TOYOSU  MARKET'],[1450,'有 明','ARIAKE'],
      [3480,'台 場','DAIBA'],[4360,'↖ 潮風大橋','SHIOKAZE   /   ISLANDS'],[5660,'虹 の 橋','RAINBOW  BRIDGE'],[9310,'晴 海 埠 頭','HARUMI  PIER'],[14140,'新 豊 洲','SHIN-TOYOSU']])signboard(s,label,latin,c);
    const reserved=[];
    function reserve(x,z,r){reserved.push({x,z,r});}
    function lot(s,side){
      const p=point(s),q=via(p,side);
      return [q.x,q.z,Math.atan2(p.tx,p.tz)];
    }
    // Toyosu's green roofs, loading bays and the rusting overhead transit line.
    for(const s of [620,840,1060,1270,1460]){
      for(const side of [-1,1]){
        const [x,z,yaw]=lot(s,side*88);
        if(!bay.land(x,z)||bay.near(x+X,z)?.d<75||s===620&&side===1)continue;
        reserve(x,z,125);
        const B=M(x,5,z,yaw),h=s===1270?36:23;
        m.part(B,G.box,0,h/2,0,93,h,140,0xa19888);
        solid(x,z,93,140,5,h,yaw);
        m.part(B,G.box,0,h-5,0,94,5,141,0x384454);
        m.part(B,G.box,0,10,0,106,1.5,144,teal);
        for(let i=-4;i<=4;i++){
          m.part(B,G.box,side*46.6,4,i*15,1,8,11,0x423f43);
          m.part(B,G.box,side*47,h-6,i*15,1.6,10,1.1,cream);
          m.part(B,G.box,0,h+1.8,i*15,96,1.6,15.5,teal,0,-.32);
          m.part(B,G.box,0,h+1,i*15+7,94,5,.65,0x4c5b60);
        }
      }
    }
    function tram(start,end,o){
      for(let s=start;s<end;s+=16){
        const a=point(s),b=point(s+16),p=point(s+8);
        const y=23+.009*(s-start),pt=(q,w,h)=>via(q,w,h-q.y);
        if((s-start)%64===0){
          beam(m,pt(a,o,1),pt(a,o,y),3.8,0x887b71);
          beam(m,pt(a,o-5,y-2),pt(a,o+5,y-2),2.5,cream);
        }
        if(s>end-55&&s<end-17)continue;
        for(const w of [-2.1,2.1]){
          beam(m,pt(a,o+w,y),pt(b,o+w,y+.144),2,0xa29a8a);
          beam(m,pt(a,o+w,y+1),pt(b,o+w,y+1.144),.5,iron);
        }
        if(s<end-154||s>=end-58)continue;
        const v=pt(p,o,y+4.2),B=M(v.x,v.y,v.z,Math.atan2(p.tx,p.tz));
        m.part(B,G.box,0,0,0,5.4,5.3,15.6,cream);
        m.part(B,G.box,0,-1.35,0,5.48,1.24,15.7,red);
        m.part(B,G.box,0,.55,0,5.49,1.65,15.75,slate);
        for(let i=-2;i<=2;i++)m.part(B,G.box,0,.55,i*2.75,5.57,1.67,.31,cream);
      }
    }
    tram(0,560,-30);tram(2640,3160,34);tram(11840,12480,-32);
    function crane(x,z,yaw,broken){
      reserve(x,z,53);
      const B=M(x,4,z,yaw),v=(a,b,c)=>V(a,b,c).applyMatrix4(B);
      for(const side of [-1,1]){
        for(const o of [-1,1])beam(m,v(o*16,-5,side*11),v(o*10,38,side*10),3.4,red);
        beam(m,v(-33,40,side*10),v(34,40,side*10),3.4,red);
        beam(m,v(-14,40,side*10),v(2,74,side*10),2.6,red);
        beam(m,v(2,74,side*10),v(24,41,side*10),2.1,cream);
        const tip=broken?v(61,12,side*10):v(86,55,side*10);
        beam(m,v(34,40,side*10),tip,2.9,red);
        beam(m,v(2,74,side*10),tip,.54,iron);
        beam(m,v(2,74,side*10),v(-32,40,side*10),.54,iron);
      }
      m.part(B,G.box,0,39,0,50,2.5,24,red);
      m.part(B,G.box,-22,45,0,13,8,18,cream);
      m.part(B,G.box,-22,46,0,13.2,3,18.2,slate);
      m.part(B,G.box,2,73,0,4,4,24,red);
      glow.part(B,G.box,2,76,0,1,1,1,amber);
      if(!broken){
        for(const o of [-6,6])beam(m,v(57,49,o),v(57,18,o),.42,iron);
        m.part(B,G.box,57,16,0,7,6,22,0x8f5835);
      }
    }
    for(const [s,o] of [[1510,132],[1960,-109],[2120,-120],[2520,134],[2740,120],[2940,107],[9890,110],[10150,118],[11660,125]]){
      const [x,z,yaw]=lot(s,o);crane(x,z,yaw+(o>0?0:Math.PI),s===2120||s===2940);
    }
    // Silver observation globe lodged in an open, half-stripped broadcasting frame.
    const orb=new T.SphereGeometry(1,22,14);
    function broadcast(x,z){
      reserve(x,z,163);
      const B=M(x,5,z,-.39);
      for(let i=-4;i<=4;i++){
        const h=i===4?72:i===3?106:123;
        if(i< -1||i>1){
          m.part(B,G.box,i*23,h/2,0,22,h,53,0xb7b3ac);
          for(let j=16;j<h;j+=8)m.part(B,G.box,i*23,j,0,22.5,4,54,slate);
          for(const k of [-7,1,8])m.part(B,G.box,i*23+k,h/2,0,1.5,h+11*rand(),56,cream);
        }
        m.part(B,G.box,i*23,13,0,23,26,56,0x969594);
      }
      for(const y of [41,63,100,120]){
        m.part(B,G.box,-6,y,0,158,5,45,0xc8c0ac);
        m.part(B,G.box,-6,y+2,0,159,2,46,slate);
      }
      for(const i of [-3,-2,2])m.part(B,G.box,i*24,77,-30,6,123,6,cream);
      m.part(B,orb,-4,88,-27,21,21,21,0xbfced1);
      for(const y of [-13,-5,5,13]){
        const r=Math.sqrt(444-y*y);
        m.part(B,G.cyl,-4,88+y,-27,r,.42,r,0x808687);
      }
      m.part(B,G.cyl,-4,88,-27,21.1,4,21.1,slate);
      for(const j of [-1,1])m.part(B,G.cyl,-4,88+j*9,-27,19.36,1.1,19.36,cream);
      m.part(B,G.box,-76,137,0,1.6,38,1.6,red);
      glow.part(B,G.box,-76,157,0,2,2,2,0xff4b28);
      solid(x,z,206,57,5,123,-.39);
    }
    broadcast(1190,1680);
    // A broken wheel beyond the beach, the exhibition halls, and a lattice tower inland.
    function wheel(x,z){
      reserve(x,z,104);
      const B=M(x,78,z,.62),p=(i,o)=>V(65*Math.cos(i*Math.PI/24),65*Math.sin(i*Math.PI/24),o).applyMatrix4(B);
      for(const o of [-5,5]){
        for(let i=0;i<48;i++){
          if(i>3&&i<11)continue;
          beam(m,p(i,o),p(i+1,o),1.65,red);
          if(i%2===0)beam(m,V(x,78,z),p(i,o),.62,cream);
          if(o>0&&i%3!==0){const v=p(i,0);box(m,v.x,v.y-4,v.z,4.2,6,5,i%2?cream:teal);}
        }
        for(const side of [-1,1])beam(m,V(side*31,-73,o*3).applyMatrix4(B),V(x,78,z),4,cream);
      }
      box(m,x,78,z,14,14,14,red);
    }
    wheel(1405,1840);
    // Shōwa district heating plant at the old gas works. A spherical holder is
    // still legible between the silo ribs and the striped flues at Shin-Toyosu.
    function gasWorks(x,z){
      const B=M(x,5,z,.58);
      reserve(x,z,107);
      m.part(B,G.cyl,0,3,0,48,6,48,0x877b6e);
      m.part(B,orb,0,50,0,34,34,34,0x78a6a1);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        const pt=(s,h)=>V(Math.cos(s)*37,h,Math.sin(s)*37).applyMatrix4(B);
        beam(m,pt(a,2),pt(a,57),1.4,iron);
        beam(m,pt(a,6),pt(a+Math.PI/6,34),.89,red);
        for(const h of [33,55])beam(m,pt(a,h),pt(a+Math.PI/6,h),1.3,red);
      }
      m.part(B,G.cyl,0,50,0,34.2,2,34.2,cream);
      m.part(B,G.cyl,0,81,0,15,2,15,slate);
      for(const side of [-1,1]){
        const sx=side*42;
        for(let i=0;i<(side<0?12:8);i++)
          m.part(B,G.cyl,sx,i*10+5,-51,6-i*.29,10.3,6-i*.29,i<4?0x74665c:i%2?red:cream);
        m.part(B,G.cyl,sx,52,-51,6.5,.9,6.5,iron);
        glow.part(B,G.box,sx,side<0?121:81,-51,1.6,1.6,1.6,0xff6a39);
      }
      solid(x,z,77,77,5,85);
    }
    gasWorks(2810,-1173);
    // Painted enamel on the surviving storefronts. Set into a street-facing fascia.
    const stores=[['湾岸食堂','港 湯'],['東雲電器','豊洲冷蔵'],['港湾運輸','公営市場'],
      ['台場劇場','喫茶 夕凪'],['台場商店街','東京湾汽船'],['芝浦倉庫','港湾食堂'],['晴海劇場','大衆酒場']];
    function row(s,o,i){
      const [x,z,yaw]=lot(s,o),B=M(x,5,z,yaw+(o>0?0:Math.PI));
      reserve(x,z,66);
      for(let k=-2;k<=2;k++){
        const h=10+rand()*9;
        m.part(B,G.box,0,h/2,k*18,22,h,17.6,[0xaa9883,0x8c7265,teal,0x9b8770,0x99877a][k+2]);
        m.part(B,G.box,0,h+.32,k*18,23,.75,18,slate);
        m.part(B,G.box,11.2,2.7,k*18,1,5.4,15,0x3a373a);
        m.part(B,G.box,13,5.8,k*18,5,.46,17,k%2?red:teal,0,0,-.15);
        m.part(B,G.box,11,8,k*18,.68,2.9,16,slate);
        for(let j=-2;j<=2;j++)m.part(B,G.box,11.5,8,k*18+3*j,.6,3.1,.41,cream);
        if(k%2===0){
          m.part(B,G.box,4,h+3,k*18,9,6,12,iron);
          m.part(B,G.box,3,h+9,k*18,.19,9,.2,iron);
          m.part(B,G.box,3,h+12,k*18,.19,.25,6,iron);
        }
      }
      solid(x,z,23,90,5,17,yaw);
      for(const k of [-1,1]){
        const tex=canvasTex(512,128,(ctx,w,h)=>{
          ctx.fillStyle=k===1?'#943630':'#2c5556';ctx.fillRect(0,0,w,h);
          ctx.font='bold 92px serif';ctx.fillStyle='#ffde9e';ctx.textAlign='center';
          ctx.fillText(stores[i][(k+1)/2],256,97,480);
          ctx.fillStyle='#492e246b';
          for(let j=0;j<158;j++)ctx.fillRect(rand()*w,rand()*h,rand()*9,rand()*34);
        });
        labels.push(tex);
        const mesh=new T.Mesh(new T.BoxGeometry(24,6,.64),new T.MeshBasicMaterial({map:tex,color:0xe6c9a3}));
        mesh.position.copy(V(11.6,14,k*21).applyMatrix4(B));
        mesh.rotation.y=yaw+(o>0?Math.PI*.5:-Math.PI*.5);publish(mesh,'fascia');
      }
    }
    for(const [i,pair]of [[120,53],[190,-69],[705,-30],[3810,50],[4050,48],[9330,-48],[12500,52]].entries())row(...pair,i);
    function wires(start,n,offset){
      let last;
      for(let j=0;j<=n;j++){
        const a=point(start+j*33),pole=via(a,offset,0);
        pole.y=5;
        if(!bay.land(pole.x,pole.z)){last=null;continue;}
        box(m,pole.x,12,pole.z,.48,15,.48,iron);
        const ends=[-2.3,2.3].map(o=>via(a,offset+o,18-a.y));
        beam(m,...ends,.2,iron);
        if(last)for(const i of [0,1]){
          const u=ends[i],v=last[i],mid=u.clone().lerp(v,.5);mid.y-=1.6;
          beam(m,u,mid,.088,0x302f36);beam(m,mid,v,.088,0x302f36);
        }
        last=ends;
      }
    }
    wires(15,12,24);wires(610,17,22);wires(3680,22,23);wires(9180,18,-23);wires(12100,16,25);
    // Reclaimed land has parks, quay-side paving and unlit streets below the motorway.
    // Only place street furniture on actual dry land and outside both approaches to Daiba.
    for(let s=0;s<path.length;s+=13){
      if(s>5920&&s<9040)continue;
      for(const o of [-1,1]){
        const p=point(s),q=point(s+13),v=via(p,o*23);
        if(!bay.land(v.x,v.z)||!bay.land(q.x-X-o*q.tz*26,q.z+o*q.tx*26))continue;
        const corner=(a,w)=>via(a,o*w,4.97-a.y);
        quad(m,corner(p,17),corner(q,17),corner(q,27),corner(p,27),s>4490&&s<5750?0xa59277:0x545359);
        if(s%39!==0)continue;
        const B=M(v.x,5,v.z,Math.atan2(p.tx,p.tz));
        for(let j=0;j<6;j++){
          const h=.4+rand()*2.4;
          m.part(B,G.ico,rand()*6-3,h*.35,j*1.9,1+rand()*2,h,2.3,j%2?0x797c41:0x534f30);
        }
      }
    }

    for(const x of [3200,3310])for(const z of [1130,1240]){
      reserve(x,z,86);
      m.add(G.taper,M(x,55,z,.17,74,53,74,Math.PI),0xaaa39a);
      box(m,x,21,z,38,37,38,slate,.95);
    }
    const tx=-1280,tz=-2060;
    for(let k=0;k<12;k++){
      const leg=(i,j,h)=>V(tx+i*(3+46*(1-h/12)**2),5+h*21,tz+j*(3+46*(1-h/12)**2));
      for(const i of [-1,1])for(const j of [-1,1]){
        const col=k>5&&k%2?cream:red;
        beam(m,leg(i,j,k),leg(i,j,k+1),4,col);
        beam(m,leg(i,j,k),leg(-i,j,k+1),1.8,col);
        beam(m,leg(i,j,k),leg(i,-j,k+1),1.8,col);
      }
    }
    for(const h of [150,250]){
      const w=h===150?44:19;
      box(m,tx,h,tz,w,18,w,red);box(glow,tx,h+3,tz,w+1,5,w+1,amber);
    }
    for(let j=0;j<9;j++)box(m,tx,261+8*j,tz,4,9,4,j%2?cream:red);
    // Orbital relay ruins over the return crossing. Split rings and faded enamel fins.
    const ring=new T.TorusGeometry(1,.034,6,52,5.41);
    function relay(s,side){
      const [x,z,yaw]=lot(s,side);
      reserve(x,z,124);
      const B=M(x,0,z,yaw-.42);
      m.part(B,G.cyl,0,8,0,61,19,61,0x77726c);
      m.part(B,G.taper8,0,42,0,35,61,35,0x948e7e);
      for(let j=0;j<18;j++){
        const a=j*Math.PI/9,h=20+rand()*15;
        m.part(B,G.box,30*Math.sin(a),48,30*Math.cos(a),5,h,7,j%4?cream:red,a);
      }
      m.part(B,G.cyl,0,70,0,45,9,45,slate);
      m.part(B,G.cyl,0,77,0,49,6,49,cream);
      m.part(B,orb,0,123,0,15,15,15,red);
      m.part(B,ring,0,123,0,62,62,62,0xdbb670,.07,.32,1.45);
      m.part(B,ring,0,123,0,53,53,53,cream,1.44,.54,.94);
      m.part(B,G.box,0,97,0,5,37,5,cream);
      m.part(B,G.crown,0,123,0,32,8,32,0xae8c57,0,.41);
      glow.part(B,G.cyl,0,72,0,45.2,1.2,45.2,amber);
    }
    relay(11530,-170);relay(2370,245);
    function ship(x,z,yaw){
      const B=M(x,0,z,yaw,1,1,1,.097,.28);
      m.part(B,G.box,0,2,0,28,11,122,iron);
      m.part(B,G.box,0,7,0,28.5,2,123,red);
      m.part(B,G.box,0,14,32,24,14,35,cream);
      m.part(B,G.box,0,19,32,25,3,36,slate);
      m.part(B,G.cyl,0,26,44,4,15,4,red);
      m.part(B,G.box,0,27,15,.7,35,.7,iron);
      for(let j=0;j<3;j++)m.part(B,G.box,0,9,-46+18*j,21,4,14,teal);
    }
    ship(550,-350,1.18);ship(951,1043,-1.12);ship(-605,650,.57);ship(1785,639,.72);
    function grove(x,z,k){
      const h=5+7*rand();
      m.add(G.cyl,M(x,5+h*.31,z,0,.48,h*.64,.48),0x443632);
      m.add(G.ico,M(x,5+h*.79,z,rand(),h*.52,h*.45,h*.45),k%2?0x6b7745:0x475f40);
    }
    // Keep the old fort islands forested, with an open sandy strip on the north beach.
    for(const [cx,cz]of [[595,694],[1075,708]])for(let i=0;i<220;i++){
      const x=cx+rand()*245-120,z=cz+rand()*215-105;
      if(bay.land(x,z))grove(x,z,i);
    }
    for(let i=0;i<280;i++){
      const s=4640+rand()*1110;
      const [x,z]=lot(s,-23-rand()*26);
      if(bay.land(x,z))grove(x,z,i);
    }
    for(let i=0;i<420;i++){
      const s=rand()*path.length;
      if(s>5400&&s<9250)continue;
      const [x,z]=lot(s,(rand()>.5?1:-1)*(23+rand()*11));
      if(bay.land(x,z))grove(x,z,i);
    }
    // Harbour stacks and canal-side warehouses.
    for(let i=0;i<145;i++){
      const s=1850+rand()*1340,o=(rand()>.5?1:-1)*(38+rand()*46);
      const [x,z,yaw]=lot(s,o);
      if(!bay.land(x,z))continue;
      const h=4+4*Math.floor(rand()*3);
      box(m,x,5+h/2,z,5,h,16,[teal,red,cream,iron][i%4],yaw);
      for(const v of [-7.6,7.6])box(m,x+v*Math.sin(yaw),5+h/2,z+v*Math.cos(yaw),5.2,h,.32,slate,yaw);
      solid(x,z,5,16,5,h,yaw);
    }
    finish(m,'landmarks');finish(glow,'beacons',lamps);
    const blocks=new Map();
    const shadows=new Merger();
    // A soft, low contact patch under each building, entirely outside the riding area.
    function shadeFoot(B,w,d){
      const corner=(u,v,pad)=>V((w/2+pad)*u,.06,(d/2+pad)*v).applyMatrix4(B);
      const corners=[[-1,-1],[-1,1],[1,1],[1,-1]];
      for(let i=0;i<4;i++){
        const a=corners[i],b=corners[(i+1)%4];
        quad(shadows,corner(...a,0),corner(...b,0),corner(...b,5),corner(...a,5),0x161620);
      }
    }
    for(let x0=-2680;x0<4190;x0+=112)for(let z0=-3110;z0<2850;z0+=116){
      const x=x0+rand()*27,z=z0+rand()*25;
      if(!bay.land(x,z)||rand()<.22||x>300&&x<1530&&z>250&&z<1320)continue;
      if(reserved.some(p=>(x-p.x)**2+(z-p.z)**2<(p.r+48)**2))continue;
      const w=35+rand()*36,d=31+rand()*42,r=Math.hypot(w,d)/2;
      if((bay.near(x+X,z)?.d??Infinity)<r+34||routes.nearest(x+X,z,null,r+30,false,false,'atlas-crossing'))continue;
      if(![[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>bay.land(x+a*r,z+b*r)))continue;
      const key=Math.floor(x/660)+','+Math.floor(z/660);
      if(!blocks.has(key))blocks.set(key,new Merger());
      const b=blocks.get(key),yaw=x>450?.625:0;
      const h=15+rand()**1.7*(z> -1050&&x>400?52:174),c=[0xb3a495,0x867975,0xa6a6a5,0x748283,0x857d76][Math.floor(rand()*5)];
      box(b,x,h/2+5,z,w,h,d,c,yaw);
      solid(x,z,w,d,5,h,yaw);
      shadeFoot(M(x,5,z,yaw),w,d);
      const B=M(x,5+h,z,yaw);
      if(rand()<.59){
        brokenRoof(b,B,w,d,c);
      }else{
        b.part(B,G.box,0,1,0,w+1,2,d+1,c);
        b.part(B,G.box,0,6,0,w*.43,8,d*.4,slate);
      }
    }
    function brokenRoof(b,B,w,d,c){
      // Sheared storeys, exposed rebar and a stairwell still standing.
      b.part(B,G.box,w*.28,6,0,w*.42,12,d,c);
      for(let j=0;j<5;j++){
        const h=2+rand()*15;
        b.part(B,G.box,-w*.39,h/2,d*(j/5-.4),1.3,h,1.3,iron);
      }
      b.part(B,G.box,-w*.18,5,0,w*.55,1.8,d,c,0,0,.31);
    }
    for(const block of blocks.values())finish(block,'skyline',windows);
    finish(shadows,'foundations',new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.31,side:T.DoubleSide,depthWrite:false}));
    WindIslandVista.tile(T,root,true);
    orb.dispose();ring.dispose();
  }
  // Fade overhead boards before the follow camera crosses them at saddle height.
  function clearView(rider,eye){
    for(const m of signs){
      const dx=m.position.x+bay.X-rider.x,dz=m.position.z-rider.z;
      const along=dx*Math.sin(m.rotation.y)+dz*Math.cos(m.rotation.y);
      const a=along+(rider.x-eye.x)*Math.sin(m.rotation.y)+(rider.z-eye.z)*Math.cos(m.rotation.y);
      m.material.opacity=ease(3,13,Math.max(Math.min(along,a),-Math.max(along,a)));
      m.visible=m.material.opacity>0;
    }
  }
  function dispose(){signs.length=0;for(const tex of labels)tex.dispose();labels.length=0;}
  Object.assign(bay,{build,light,patina,dispose,clearView,nightAt});
})();
