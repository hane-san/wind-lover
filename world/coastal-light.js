// The same periodic, mipmapped field as the lake. Only red is a continuous
// noise field. Green is independent per texel and is reserved for small details.
(() => {
  'use strict';
  // A shoulder in the highlights retains warm colour instead of clipping
  // all three channels to white. The disc itself is added after the clouds.
  const compress=colour=>`{
    float peak=max(${colour}.r,max(${colour}.g,${colour}.b));
    float excess=max(0.,peak-.70);
    ${colour}*=1.-excess*excess/((.30+excess)*max(peak,.70));
  }`;
  const sky=`
    float dusk=mix(evening,islandAir.y,localSky);
    float dark=mix(night,islandAir.z,localSky);
    float tower=mix(.48,islandAir.x,localSky);
    float glow=pow(s,6.);
    vec2 wind=vec2(.0014,.00051)*clock+cameraPosition.xz*.000012;
    vec2 view=d.xz/(h+.21);
    vec2 p=view*mix(.146,.082,cloudForm)+wind;
    vec2 sunward=normalize(sunDir.xz+vec2(.001))*.013;
    float low=texture2D(grain,p).r;
    vec2 curl=mat2(.8,-.6,.6,.8)*p*2.9+low*.067+wind*.44;
    float tuft=texture2D(grain,curl).r;
    float fine=texture2D(grain,p*8.1+tuft*.062+wind).r;
    float side=texture2D(grain,p+sunward).r;
    float billows=.58*low+.29*tuft+.13*fine;
    float bank=smoothstep(.025,.14,h)*(1.-smoothstep(.12,.26+.48*tower,h));
    float base=.736-.37*cloudCover-bank*(.048+.054*tower);
    float edge=billows-base;
    float opacity=smoothstep(-.06,.066,edge)*smoothstep(.008,.11,h);
    float rim=smoothstep(-.075,.02,edge)*(1.-smoothstep(.016,.108,edge));
    float sunlit=clamp(.43+.81*h+.98*(low-side)+.44*(fine-.5)-.92*max(0.,edge),0.,1.);
    vec3 amber=mix(vec3(1.,.91,.73),vec3(1.,.40,.17),dusk);
    vec3 silver=mix(vec3(1.,.99,.91),amber,dusk*.76+.18*glow);
    vec3 shade=mix(mix(top,hor,.48)*vec3(.74,.82,.94),cloudColour,.24);
    vec3 cloud=mix(shade,silver,sunlit*(.98-.76*dark));
    cloud+=rim*mix(vec3(.14,.16,.18),amber*.44,dusk)*(.52+glow)*(1.-.61*dark);
    cloud+=amber*glow*(.13+.23*dusk);
    // Detached high streaks and a band of scattered light below the rain.
    vec2 high=mat2(.86,.51,-.51,.86)*view*vec2(.045,.32)+wind*1.9;
    float veil=smoothstep(.45,.84,texture2D(grain,high+low*.045).r);
    c*=mix(vec3(1.),vec3(.64,.91,1.08),smoothstep(.04,.73,h)*(1.-dark));
    c+=amber*(.18+.46*glow)*dusk*exp(-abs(h-.084)*11.)*(1.-dark*.53);
    c+=vec3(.74,.35,.17)*pow(s,60.)*(1.-dark*.84);
    c=mix(c,silver,.34*veil*smoothstep(.012,.26,h)*(1.-dark*.76));
    if(islandAir.w*localSky>.01){
      float arc=.38+.11*sin(4.*d.x+clock*.063)+.1*(low-.5);
      float ray=texture2D(grain,d.xz*vec2(1.7,.21)+wind).r;
      c+=vec3(.05,.69,.51)*exp(-abs(h-arc)*9.)*islandAir.w*localSky*(.24+ray);
    }
    cloudOpacity=opacity*.96;
    c=mix(c,cloud,cloudOpacity);
    ${compress('c')}
    c+=vec3(1.,.88,.62)*(1.-smoothstep(.022,.028,length(d-normalize(sunDir))))*(1.-cloudOpacity*.91)*(1.-dark*.92);
    c=mix(hor,c,smoothstep(0.,.045,h));`;

  const ground=`
    vec2 coast=land.xz-vec2(180000.,0.)+land.y*vec2(.36,-.79);
    float meadow=texture2D(grain,coast/545.).r;
    float slope=texture2D(grain,coast/88.+meadow*.077).r;
    float sprig=texture2D(grain,coast/vec2(7.,18.)+slope*.4).b;
    float bluff=smoothstep(.08,.38,grade+.23*(slope-.5));
    float ledge=texture2D(grain,vec2(coast.x*.002,land.y*.012+meadow*.12+slope*.04)).r;
    vec3 turf=diffuseColor.rgb*(.65+.39*meadow+.27*slope+.16*sprig);
    turf+=vec3(.068,.076,.003)*smoothstep(.56,.78,sprig*.63+meadow*.37);
    diffuseColor.rgb=mix(turf,diffuseColor.rgb*vec3(.94,.88,.82)*(.52+.67*ledge+.24*slope),bluff);
    float sand=1.-smoothstep(1.4,8.,land.y+(sprig-.5)*3.);
    float tide=1.-smoothstep(.04,1.95,land.y+slope*.68);
    vec3 shore=mix(vec3(.84,.72,.49),vec3(.45,.45,.33),tide)*(.87+.23*sprig);
    diffuseColor.rgb=mix(diffuseColor.rgb,shore,sand*(1.-bluff)*smoothstep(3630.,4670.,land.z));
    diffuseColor.rgb*=.88+.21*texture2D(grain,coast/2700.+coastClock*.00095).r;`;

  // Store only the six corners of each surfaced strip whilst building. Leave
  // the attribute at zero on signs, stays, kerbs and lines in the same batch.
  function tag(m,...corners){
    (m.strips??=[]).push([m.p.length/3-6,corners]);
  }
  function deck(T,m){
    const geo=m.build(),values=new Float32Array(geo.attributes.position.count*4);
    const edges=new Uint8Array(values.length);
    for(const [first,corners] of m.strips||[]){
      let index=first*4;
      for(const v of corners){
        values.set(v,index);
        if(v.edge)edges.set(v.edge,index);
        index+=4;
      }
    }
    geo.setAttribute('lane',new T.BufferAttribute(values,4));
    geo.setAttribute('shoulder',new T.BufferAttribute(edges,4,true));
    return geo;
  }

  // Metres across and along the route remain continuous through all batch
  // boundaries. The same function shades both sides of the verge, so the
  // noise can cross the actual mesh boundary without a straight cut.
  const surface=`
    vec2 p=laneData.xy;
    vec3 weather=texture2D(grain,p*vec2(.032,.009)).rgb;
    vec3 gravel=texture2D(grain,p*.28).rgb;
    float grit=texture2D(grain,p*1.21).r;
    float fine=1.-smoothstep(.08,.6,length(fwidth(p)));
    float coarse=1.-smoothstep(.34,1.25,length(fwidth(p)));
    vec3 base=diffuseColor.rgb;
    float earth=laneData.z-1.,stone=laneData.w;
    if(laneData.z>.5){
      // Tracks waver on compacted soil. Scattered chalk and dark grit become
      // a single tone in the distance before they can crawl under the rider.
      float furrow=abs(abs(p.x+.47*(weather.r-.5))-4.32);
      float rut=(1.-smoothstep(.09,1.17,furrow))*(.18+.18*gravel.r);
      float fleck=smoothstep(.71,.88,grit*.62+gravel.b*.38);
      vec3 dirt=base*vec3(1.13,1.015,.86)*(.78+.39*weather.r+.21*gravel.r-rut);
      dirt*=1.+(.43*(grit-.5)+.36*(gravel.g-.5)+.29*fleck)*fine;
      dirt+=vec3(.072,.049,.02)*smoothstep(.5,.79,weather.r+gravel.r*.2);
      // Offset courses of laterite, dark joints with a worn catching edge.
      vec2 slab=p/vec2(2.35,1.42)+.054*(gravel.rr-.5);
      slab.x+=mod(floor(slab.y),2.)*.5;
      vec2 uv=fract(slab);
      vec2 join=min(uv,1.-uv)*vec2(2.35,1.42);
      float gap=min(join.x,join.y);
      float joint=(1.-smoothstep(.015,.073,gap))*coarse;
      float lip=smoothstep(.01,.073,uv.y)*(1.-smoothstep(.074,.13,uv.y))*fine;
      float face=texture2D(grain,(floor(slab)+.5)/256.,-4.).g;
      vec3 masonry=base*(.81+.28*weather.r+.19*gravel.r+.22*coarse*(face-.5)+.16*lip-.39*joint);
      masonry=mix(masonry,vec3(.27,.39,.14),smoothstep(.57,.83,gravel.r+.2*joint)*.48);
      float tar=texture2D(grain,p*vec2(.121,.023)).r;
      float seam=1.-smoothstep(.015,.095,abs(mod(p.y,22.)-11.));
      vec3 sealed=base*(.80+.29*weather.r+.13*gravel.b+.16*(grit-.5)-.26*fine*seam);
      float wet=rain*smoothstep(.41,.78,.59*tar+.29*weather.r+.12*gravel.r);
      vec3 eye=normalize(coastEye-vCoast);
      float sheen=wet*pow(1.-abs(eye.y),2.);
      float light=pow(max(0.,dot(reflect(-eye,vec3(0.,1.,0.)),normalize(coastSun))),13.);
      float fringe=smoothstep(1.7,12.,abs(p.x));
      vec3 neon=mix(vec3(.025,.54,.66),vec3(1.,.27,.076),smoothstep(.34,.68,weather.r));
      float ripple=texture2D(grain,p*vec2(.053,.43)).r;
      vec3 gleam=coastHaze*(.105+.34*light)+market*fringe*neon*(.24+.42*ripple);
      vec3 road=sealed*(1.-earth-stone)+stone*masonry+dirt*earth;
      float irregular=.22+1.85*earth+.55*stone;
      float spread=irregular*(.47+.34*weather.r)+min(2.,fwidth(p.x));
      float bristle=1.62*(weather.r-.5)+.86*(gravel.r-.5)+.87*(grit-.5)*fine;
      float margin=abs(p.x)-vShoulder.a*32.+bristle*irregular;
      float bank=smoothstep(-spread,spread,margin)*step(.01,vShoulder.a);
      float grass=smoothstep(.36,.72,.58*weather.r+.42*gravel.r);
      vec3 turf=vShoulder.rgb*(.62+.33*weather.r+.24*gravel.r+.19*grit+.14*grass);
      turf+=vec3(.047,.092,-.037)*grass*earth;
      float loose=4.*bank*(1.-bank);
      turf=mix(turf,road*.85,loose*(.26+.48*gravel.r));
      diffuseColor.rgb=mix(road,turf,bank);
      totalEmissiveRadiance+=sheen*gleam*(1.-earth-.6*stone)*(1.-bank);
    }else{
      diffuseColor.rgb*=.81+.24*texture2D(grain,vCoast.xz*.032+vCoast.y*.042).r;
    }`;

  // Use a different scale and direction on each face. In particular the
  // courses of the galleries stay level even when a building is rotated.
  const facade=`
    vec3 n=abs(vCoastNormal);
    vec3 local=vCoast-vec3(180000.,0.,0.);
    bool wall=n.y<.39;
    vec2 panel=wall?vec2(n.x>n.z?local.z:local.x,local.y):local.xz;
    vec3 pigment=diffuseColor.rgb;
    vec3 wear=texture2D(grain,panel*vec2(.037,.013)).rgb;
    float chisel=texture2D(grain,panel*.37).r;
    float detail=1.-smoothstep(.36,1.44,length(fwidth(panel)));
    float green=pigment.g-pigment.r;
    if(green>.062&&pigment.g>pigment.b+.04){
      // Canopy flecks catch the upper light under a cool leaf shadow.
      float leaf=texture2D(grain,(local.xz+local.y*.54)*.114).r;
      diffuseColor.rgb*=.77+.53*leaf+.21*wear.r;
      diffuseColor.rgb+=vec3(.12,.145,.021)*smoothstep(.38,.88,leaf)*max(0.,vCoastNormal.y);
    }else if(wall&&green>-.06&&pigment.g>pigment.b+.026){
      vec2 course=panel/vec2(2.24,1.04);
      course.x+=.5*mod(floor(course.y),2.);
      vec2 joints=abs(fract(course)-.5);
      float mortar=smoothstep(.42,.50,max(joints.x,joints.y))*detail;
      float tone=texture2D(grain,(floor(course)+.5)/256.,-3.).g;
      diffuseColor.rgb*=.76+.34*wear.r+.22*chisel-.31*mortar+.20*detail*(tone-.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.34,.13),.62*smoothstep(.59,.85,wear.r+.22*mortar));
    }else{
      float board=abs(fract(panel.x*1.42)-.5);
      float line=smoothstep(.37,.5,board)*detail;
      float tiles=fract(panel.y*1.58);
      float row=(1.-smoothstep(.0,.21,tiles))*detail;
      diffuseColor.rgb*=.80+.27*wear.r+.15*chisel-(wall?.18*line:.14*line+.23*row);
      if(!wall)diffuseColor.rgb+=vec3(.08,.034,.007)*row*(1.-line);
    }`;

  function material(T,sky,route){
    const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    mat.customProgramCacheKey=()=>route?'coast-track':'coast-facade';
    mat.extensions={derivatives:true};
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{grain:sky.grain,coastHaze:sky.hor,coastEye:sky.coastEye,coastSun:sky.sunDir,rain:sky.rain,market:sky.market});
      const shared='varying vec3 vCoast;'+(route?'varying vec4 laneData,vShoulder;':'varying vec3 vCoastNormal;');
      shader.vertexShader=shared+(route?'attribute vec4 lane,shoulder;':'')+'\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvCoast=(modelMatrix*vec4(position,1.)).xyz;'+(route?'laneData=lane;vShoulder=shoulder;':'vCoastNormal=normal;'));
      shader.fragmentShader=shared+'uniform sampler2D grain;uniform vec3 coastHaze,coastSun,coastEye;uniform float rain,market;\n'+
        shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(route?surface:facade)).replace('#include <tonemapping_fragment>',
          compress('gl_FragColor.rgb')+'\n#include <tonemapping_fragment>');
    };
    return mat;
  }
  // Canals, the temple moat and flooded paddies draw their colour from the
  // same horizon as the sea, with tighter ripples and quieter highlights.
  // There is no preferred track direction at a fork. Sample in the same
  // world frame as the meadow and let the turf break up the outer rim.
  function junction(T,sky){
    const mat=new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
    mat.customProgramCacheKey=()=>'coast-junction';
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{grain:sky.grain,coastClock:sky.clock});
      const shared='varying vec4 vRim; varying vec2 vJunction;';
      shader.vertexShader=shared+'attribute vec4 rim;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvRim=rim;vJunction=position.xz-vec2(180000.,0.);');
      shader.fragmentShader=shared+'uniform sampler2D grain; uniform float coastClock;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          float weather=texture2D(grain,vJunction*.032).r;
          vec3 gravel=texture2D(grain,vJunction*.28).rgb;
          float grit=texture2D(grain,vJunction*1.21).r;
          float bank=smoothstep(.38,.88,vRim.w+.39*(weather-.5)+.21*(gravel.r-.5));
          vec3 soil=diffuseColor.rgb*vec3(1.06,1.,.9)*(.68+.36*weather+.17*gravel.r+.19*grit);
          vec3 grass=vRim.rgb*(.64+.37*weather+.23*gravel.r+.16*grit);
          diffuseColor.rgb=mix(soil,grass,bank)*(.88+.21*texture2D(grain,vJunction/2700.+coastClock*.00095).r);
        `).replace('#include <tonemapping_fragment>',compress('gl_FragColor.rgb')+'\n#include <tonemapping_fragment>');
    };
    return mat;
  }

  function canals(T,sky){
    const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:42,specular:0x7c939c,transparent:true,opacity:.94,side:T.DoubleSide});
    mat.customProgramCacheKey=()=>'coast-canals';
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{grain:sky.grain,haze:sky.hor,coastSun:sky.sunDir,tide:sky.clock});
      shader.vertexShader='varying vec3 vCanal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvCanal=position;');
      shader.fragmentShader='varying vec3 vCanal;uniform sampler2D grain;uniform vec3 haze,coastSun;uniform float tide;\n'+
        shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          vec2 p=vCanal.xz-vec2(180000.,0.);
          float wave=texture2D(grain,p*vec2(.013,.051)+vec2(.004,.013)*tide).r;
          float ripple=texture2D(grain,p*vec2(.132,.049)-vec2(.008,.003)*tide).r;
          vec3 eye=normalize(vCanal-cameraPosition);
          float grazing=pow(1.-abs(eye.y),3.);
          float strip=pow(max(0.,dot(vec3(eye.x,-eye.y,eye.z),normalize(coastSun))),45.);
          diffuseColor.rgb*=.61+.39*wave;
          totalEmissiveRadiance+=haze*(.19+grazing*.37)*(.63+.52*ripple);
          totalEmissiveRadiance+=vec3(1.,.69,.36)*strip*smoothstep(.47,.73,.51*wave+.49*ripple);
        `);
    };
    return mat;
  }
  globalThis.WindCoastalLight={sky,canals,junction,ground,tag,deck,road:(T,s)=>material(T,s,true),masonry:(T,s)=>material(T,s,false)};
})();
