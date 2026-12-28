/* Shared, periodic noise for the sky, the lake and the worn road surface. */
(() => {
  function weave(size=256){
    // Build periodic octaves only once. No calls into the simulation's random stream.
    let seed=79481;
    const field=new Float32Array(size*size),data=new Uint8Array(field.length*4);
    const ease=t=>t*t*(3-2*t);
    for(let period=8;period<=size;period*=2){
      const grid=new Float32Array(period*period);
      for(let i=0;i<grid.length;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        grid[i]=seed/4294967296-.5;
      }
      const weight=.68*Math.pow(8/period,.85);
      for(let y=0;y<size;y++){
        const v=y*period/size,j=Math.floor(v),b=ease(v-j),row=j*period,next=(j+1)%period*period;
        for(let x=0;x<size;x++){
          const u=x*period/size,i=Math.floor(u),a=ease(u-i),k=(i+1)%period,p=y*size+x;
          const noise=(grid[row+i]*(1-a)+grid[row+k]*a)*(1-b)+(grid[next+i]*(1-a)+grid[next+k]*a)*b;
          field[p]+=noise*weight;
          if(period===size){
            data[4*p]=Math.min(255,Math.max(0,(field[p]+.5)*255));
            data[4*p+1]=(noise+.5)*255;
            data[4*p+2]=Math.min(255,Math.max(0,(field[p]+.5+noise*.35)*255));
            data[4*p+3]=255;
          }
        }
      }
    }
    return data;
  }
  function texture(T){
    const map=new T.DataTexture(weave(),256,256,T.RGBAFormat);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=true;map.needsUpdate=true;
    return map;
  }
  // Shared whole-tile boundaries prevent both a coplanar overlap and a missing strip
  // as fine chunks arrive. The submerged far mesh remains below this surface.
  const west=14,east=51,north=-18,south=-5;
  function contains(cx,cz){return cx>=west&&cx<east&&cz>=north&&cz<south;}
  function nearLake(x,z,ch){
    return x>=west*ch-3900&&x<=east*ch+3900&&z>=north*ch-3900&&z<=south*ch+3900;
  }
  function lake(T,ch,water,sky){
    const geo=new T.PlaneGeometry((east-west)*ch,(south-north)*ch).rotateX(-Math.PI/2);
    const {grain,clock,sunDir,hor,evening,night}=sky;
    const material=new T.ShaderMaterial({
      uniforms:{grain,clock,sunDir,hor,evening,night},
      vertexShader:`
        varying vec3 world;
        void main(){
          vec4 p=modelMatrix*vec4(position,1.0);
          world=p.xyz;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        uniform sampler2D grain;
        uniform float clock,evening,night;
        uniform vec3 sunDir,hor;
        varying vec3 world;
        void main(){
          vec3 ray=world-cameraPosition;
          float dist=length(ray);
          if(dist>3850.0)discard;
          vec2 dir=ray.xz/max(0.001,length(ray.xz));
          vec2 drift=vec2(clock*.008,clock*.021);
          vec2 uv=world.xz*vec2(.0038,.015);
          float wave=texture2D(grain,uv+drift).r-.5;
          float chop=texture2D(grain,world.zx*vec2(.033,.012)-drift.yx).b-.5;
          float ripple=wave+.46*chop;
          float grazing=1.0-smoothstep(0.0,.24,abs(ray.y)/max(dist,1.0));
          vec3 blue=mix(vec3(.05,.56,.58),vec3(.09,.39,.59),grazing);
          blue=mix(blue,vec3(.27,.31,.49),evening);
          blue=mix(blue,vec3(.036,.098,.197),night);
          // Reconstruct the shoreline in the same basin coordinates as lakeE.
          float basin=mix(.9,1.12,smoothstep(8000.,18000.,world.x));
          basin=mix(basin,1.28,smoothstep(18000.,28000.,world.x));
          vec2 shore=vec2((world.x-15500.)/8000.,(world.z/basin+5000.)/1250.);
          float edge=dot(shore,shore)+.012*ripple;
          float shallows=smoothstep(.70,.97,edge);
          blue=mix(blue,vec3(.09,.73,.71),shallows*.68*(1.-evening));
          vec3 colour=mix(blue,hor,.11*grazing+.23*ripple);
          float breakers=smoothstep(.945,.99,edge)*(1.-smoothstep(.99,1.02,edge));
          colour+=vec3(.43,.45,.39)*breakers*(.52+ripple)*(1.-.87*night);
          float wind=texture2D(grain,world.xz/1450.+drift*.07).r;
          colour*=.84+.32*wind;
          vec2 dirLight=normalize(mix(sunDir.xz,vec2(-.84,-.54),night));
          float sun=max(0.0,dot(dir,dirLight));
          float path=pow(sun,48.0);
          float sparkle=smoothstep(.06,.29,ripple+.05*path);
          vec3 glint=mix(vec3(1.0,.83,.55),vec3(1.0,.49,.20),evening);
          glint=mix(glint,vec3(.43,.64,.92),night);
          colour+=glint*(.29*pow(sun,7.0)+path*(.24+.9*sparkle))*(.48+.52*evening);
          colour+=vec3(.088,.142,.17)*ripple*(1.0-.52*night);
          gl_FragColor=vec4(mix(colour,hor,smoothstep(1300.0,3800.0,dist)*.94),1.0);
        }`
    });
    const mesh=new T.Mesh(geo,material);
    mesh.position.set((west+east)*ch/2,water,(north+south)*ch/2);
    mesh.userData.surface='issyk-kul';mesh.visible=false;
    return mesh;
  }
  // The same noise follows the ground through chunk swaps. Rock seams follow height
  // and dip across the slope, while low meadows stay clear of the snow treatment.
  const groundCover=`
    vec3 groundCover(vec3 land,float grade,vec3 albedo){
      // Large pools of light continue across valley, steppe and desert.
      // A sheared second projection keeps steep rock faces from smearing.
      vec2 aspect=vec2(land.x+.53*land.z,land.z-.49*land.x)+land.y*vec2(.36,-1.07);
      vec3 fold=texture2D(grain,aspect/650.).rgb;
      float light=texture2D(grain,land.xz/4730.+.042*fold.rb).r;
      albedo*=mix(vec3(.75,.81,.92),vec3(1.09,1.06,1.),smoothstep(.16,.8,light+.22*(fold.r-.5)));
      albedo*=.91+.18*fold.b;
      // Mineral fans and wind-scoured strips on the drier ground.
      vec3 soil=texture2D(grain,aspect/41.).rgb;
      float sand=smoothstep(.045,.21,albedo.r-albedo.b)*(1.-smoothstep(.08,.35,grade));
      float wind=texture2D(grain,vec2(land.x+.4*land.z,land.z-.4*land.x)/vec2(89.,13.)+fold.r*.34).r;
      albedo*=1.+sand*(.16*(wind-.5)+.25*(soil.r-.5)+.12*(soil.g-.5));
      if((land.x>5500.&&land.x<26000.&&land.z< -1700.&&land.z> -9600.)||(land.x>31600.&&land.x<49100.)){
        float pass=smoothstep(31600.,33000.,land.x)*(1.-smoothstep(47300.,49100.,land.x));
        pass*=1.-smoothstep(1600.,2600.,land.z);
        float lake=smoothstep(5500.,7900.,land.x)*(1.-smoothstep(23500.,26000.,land.x))
          *smoothstep(-9600.,-7400.,land.z)*(1.-smoothstep(-3100.,-1700.,land.z));
        vec2 uv=land.xz+vec2(.33,.7)*land.y;
        float mist=texture2D(grain,uv/2240.).r;
        float tuft=texture2D(grain,uv/365.).r;
        float grit=texture2D(grain,uv/55.).b;
        vec2 fleck=texture2D(grain,uv/28.).gb;
        float shadow=smoothstep(.36,.68,mist+.29*(tuft-.5));
        vec3 base=albedo;
        vec3 grass=mix(vec3(.46,.58,.27),vec3(.85,.69,.37),smoothstep(.27,.76,tuft+.2*(grit-.5)));
        float swale=smoothstep(.38,.73,.54*fold.r+.31*mist+.15*grit);
        vec3 fields=mix(base,grass,.46);
        fields=mix(fields,vec3(.24,.43,.23),swale*.48);
        fields*=mix(vec3(.78,.87,.87),vec3(1.12,1.06,.98),smoothstep(.16,.75,light));
        float coast=1.-smoothstep(-17.,-9.,land.y+tuft*3.);
        float beach=lake*coast;
        float wet=1.-smoothstep(-17.95,-16.8,land.y+.5*(grit-.5));
        vec3 sandbank=mix(vec3(.94,.82,.63),vec3(.52,.48,.39),wet)*(.76+.35*grit);
        fields=mix(fields,sandbank,beach);
        fields*=1.+(.14+.18*beach)*(soil.r-.5)+.09*(soil.g-.5);
        float band=land.y*.14+land.z*.034-land.x*.026+tuft*7.+fold.r*5.;
        vec3 rock=mix(vec3(.28,.33,.40),vec3(.64,.56,.46),.35+.15*sin(band)+.33*(grit-.5)+.37*fold.b);
        float ice=smoothstep(350.,570.,land.y+100.*(mist-.5));
        vec3 snow=mix(vec3(.58,.72,.87),vec3(1.07,1.08,1.05),.38+.55*tuft+.16*grit);
        vec3 alpine=mix(fields,snow,ice);
        float cliff=smoothstep(.078,.34,grade+.16*(tuft-.5)+.15*(fold.b-.5));
        alpine=mix(alpine,rock*(.76+.44*fold.r),cliff);
        fields=mix(fields,rock,cliff*.78);
        vec3 cover=mix(fields,alpine,pass);
        cover*=mix(vec3(.77,.84,.94),vec3(1.06,1.04,.99),shadow)*(.92+.13*grit);
        cover*=.87+.14*fleck.x+.12*fleck.y;
        albedo=mix(base,cover,max(pass,lake));
      }
      return albedo;
    }`;
  function terrain(material,grain,enabled,sky){
    material.onBeforeCompile=shader=>{
      shader.uniforms.grain=grain;shader.uniforms.fieldLight=enabled;
      shader.uniforms.coastClock=sky.clock;shader.uniforms.coastal=sky.coastal;
      shader.vertexShader='varying vec3 land;varying float grade;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nland=position;grade=1.0-normal.y;');
      shader.fragmentShader='uniform float coastal,coastClock;varying vec3 land;varying float grade;uniform sampler2D grain;uniform float fieldLight;\n'+groundCover+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(fieldLight>.5){
          diffuseColor.rgb = groundCover(land,grade,diffuseColor.rgb);
        }else if(coastal>.5){
          ${WindCoastalLight.ground}
        }`);
    };
  }
  // Merged props keep world coordinates. Use the same mipmaps as the pasture,
  // with a finer pattern on foliage and long rain streaks on mineral surfaces.
  function weather(material,grain,enabled){
    material.customProgramCacheKey=()=>'central-weathering';
    material.onBeforeCompile=shader=>{
      shader.uniforms.grain=grain;shader.uniforms.fieldLight=enabled;
      shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nsite=position;');
      shader.fragmentShader='varying vec3 site;uniform sampler2D grain;uniform float fieldLight;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(fieldLight>.5){
          vec2 uv=vec2(site.x+.71*site.z,site.y+.36*site.z-.26*site.x);
          vec2 crossGrain=vec2(site.z-.53*site.x,site.y+.29*site.x);
          vec3 pores=.56*texture2D(grain,uv/3.7).rgb+.44*texture2D(grain,crossGrain/2.1).rgb;
          float stain=texture2D(grain,uv/vec2(9.,43.)).r;
          vec3 col=diffuseColor.rgb;
          float leaf=smoothstep(.014,.085,col.g-max(col.b,col.r));
          vec3 plaster=col*(.82+.22*stain+.14*pores.b);
          vec3 crown=col*(.63+.55*pores.r+.19*pores.b)
            +vec3(.064,.056,.01)*smoothstep(.51,.86,pores.r);
          diffuseColor.rgb=mix(plaster,crown,leaf);
        }`);
    };
  }
  function road(material,grain,enabled){
    material.onBeforeCompile=shader=>{
      shader.uniforms.grain=grain;shader.uniforms.wornRoad=enabled;
      shader.vertexShader='varying vec2 paving;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\npaving=(modelMatrix*vec4(position,1.0)).xz;');
      shader.fragmentShader='varying vec2 paving;uniform sampler2D grain;uniform float wornRoad;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(wornRoad>.5){
          vec3 fleck=texture2D(grain,paving/18.0).rgb;
          float wear=texture2D(grain,paving/98.0).r;
          diffuseColor.rgb*=1.0+.18*(wear-.5)+.13*(fleck.b-.5)+.13*(fleck.g-.5);
        }`);
    };
  }
  function garden(material,grain){
    material.customProgramCacheKey=()=>'journey-garden';
    material.onBeforeCompile=shader=>{
      shader.uniforms.grain=grain;
      shader.vertexShader='attribute vec4 plot;varying vec4 yard;varying vec2 soil;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nyard=plot;soil=position.xz;');
      shader.fragmentShader='varying vec4 yard;varying vec2 soil;uniform sampler2D grain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 grainMask=texture2D(grain,soil/9.).rgb;
        float row=abs(fract(yard.x*3.333+.5)-.5);
        float path=abs(yard.x+.16*sin(yard.y*4.+yard.w*8.))+.31*pow(max(0.,yard.y),2.);
        float limit=max(abs(yard.y),mix(path,abs(yard.x),yard.z));
        float ragged=limit+.37*(.5-grainMask.r)+.12*(.5-grainMask.g);
        diffuseColor.a=(1.-smoothstep(.62,1.02,ragged))*mix(.82*(1.-smoothstep(.41,1.,yard.y)),.89,yard.z);
        if(diffuseColor.a<.01)discard;
        float ridge=.86+.23*smoothstep(.08,.39,row);
        diffuseColor.rgb*=mix(1.,ridge,yard.z)*(.73+.36*grainMask.r+.18*grainMask.g);
      `);
    };
  }
  // Width of the travelled strip, independent of the wider dodgeable deck.
  // Codes distinguish asphalt, earthen tracks and the city boulevard.
  const profiles={
    lake:[4.4,0,0xafa17b],mountain:[4.15,0,0x819053],astana:[11.2,2,0xa69f82],
    silk:[3.7,1,0xc39e69],charyn:[3.1,1,0xa68455],desert:[3.35,1,0xcfb58a]
  };
  function profile(path){return profiles[path.parent||path.id]||profiles[path.region]||profiles.mountain;}
  function carriageway(material,grain){
    material.customProgramCacheKey=()=>'journey-carriageway-shoulders';
    material.onBeforeCompile=shader=>{
      shader.uniforms.grain=grain;
      shader.vertexShader='attribute vec4 course;attribute vec3 shoulder;attribute vec4 boundary;attribute vec3 earthTint;varying vec3 adjoining;varying float eyeDepth;varying vec4 limits;varying vec4 routeCoord;varying vec3 ballast;varying vec3 roadPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nadjoining=earthTint;eyeDepth=-(modelViewMatrix*vec4(position,1.)).z;limits=boundary;routeCoord=course;ballast=shoulder;roadPoint=position;');
      shader.fragmentShader='varying float eyeDepth;varying vec4 limits;varying vec4 routeCoord;varying vec3 ballast;varying vec3 roadPoint;varying vec3 adjoining;uniform sampler2D grain;\n'+groundCover+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 paving=roadPoint.xz;
        float d=abs(routeCoord.x),along=routeCoord.y,width=routeCoord.z;
        // Two overlapping shoulders must never draw grass over the other
        // carriageway. Split the shared space on its lateral bisector.
        if(abs(limits.z)<min(limits.w-1.,d+.35))discard;
        float track=1.-step(.45,abs(routeCoord.w-1.)),city=step(1.5,routeCoord.w);
        float nearView=1.-smoothstep(65.,220.,eyeDepth);
        vec3 grit=texture2D(grain,paving/14.).rgb;
        vec3 wash=texture2D(grain,paving/121.).rgb;
        float flow=texture2D(grain,vec2(routeCoord.x*.075,along*.008)).r;
        float age=.52*flow+.35*wash.r+.13*grit.b;
        float edge=d-width+(age-.5)*mix(.84,3.,track)+.27*(grit.b-.5);
        vec3 asphalt=diffuseColor.rgb*(.81+.25*age+.10*grit.g+.05*grit.b);
        float lane=mix(width*.46,1.76+3.5*floor(d/3.5),city);
        float rut=abs(abs(d-lane)-.82+(flow-.5)*(.22+track*.53));
        // The old road has been patched in strips. Worn joins and gravel
        // share the deck's metre coordinates and dissolve before aliasing.
        vec2 bay=vec2(routeCoord.x*.55,along*.14);
        vec2 tile=floor(bay);
        float repair=texture2D(grain,(tile+.5)/64.).r;
        vec2 seam=abs(fract(bay+.022*(grit.rb-.5))-.5);
        float tar=smoothstep(.62,.79,repair)*(1.-track)*nearView;
        asphalt*=1.+tar*(.135-.24*smoothstep(.432,.5,max(seam.x,seam.y)));
        float stone=texture2D(grain,paving/4.9).g;
        asphalt*=1.+nearView*(.14*(stone-.5)+track*.14*(grit.g-.5));
        asphalt*=1.-(.062+.083*track)*(.25+.75*nearView)*(1.-smoothstep(.08,.60,rut))*(.15+1.2*age);
        vec3 gravel=mix(ballast,asphalt,.42)*(.67+.34*wash.b+.32*grit.g+.12*grit.r);
        gravel*=1.+nearView*.44*(stone-.5);
        vec3 verge=ballast*(.62+.45*wash.r+.12*flow+.19*grit.b);
        vec3 surface=mix(asphalt,gravel,smoothstep(-.3-track,1.+track,edge));
        surface=mix(surface,verge,smoothstep(1.,6.5,edge+3.*(wash.b-.5)));
        float border=limits.x-d;
        // A weathered rim and expansion joints give the elevated stretches
        // depth cues. Feather open shoulders back into the surrounding soil.
        float bridge=limits.y;
        // Give a wide, traversable viaduct a human scale. Board seams, wet
        // margins and recessed drains live on the same surface as the road.
        float pavedSide=smoothstep(.7,2.6,edge)*bridge;
        float slab=1.-smoothstep(.025,.083,abs(mod(edge-.8,3.1)-1.55));
        float courseJoin=1.-smoothstep(.018,.10,abs(mod(along+6.,12.)-6.));
        float runnel=1.-smoothstep(.17,.36,abs(edge-1.16));
        float drain=runnel*(1.-smoothstep(.4,.57,abs(mod(along+1.,8.)-4.)));
        float wear=clamp(.52+.56*(wash.r-.5)+.2*(grit.g-.5),0.,1.);
        float dark=nearView*(.12*slab+.14*courseJoin+.47*drain)+.15*runnel;
        vec3 apron=mix(gravel,ballast,.43)*(.7+.49*wear+.23*(stone-.5));
        surface=mix(surface,apron*(1.-dark),pavedSide);
        // On the dirt tracks, wind gathers sand in the centre of the ruts.
        float drift=smoothstep(.29,.76,wash.r+.25*(flow-.5));
        float spine=1.-smoothstep(.2,1.15,abs(routeCoord.x+.44*(flow-.5)));
        surface=mix(surface,gravel,track*spine*drift*.55);
        float joint=1.-smoothstep(.05,.15,abs(mod(along,24.)-12.));
        float lip=1.-smoothstep(.27,.46,border);
        float strip=1.-smoothstep(.035,.105,abs(border-1.25));
        surface*=1.+bridge*(.17*lip+.14*strip-.095*joint*nearView);
        // Borrow the adjacent land's palette and the same patches of
        // shade at the outer edge. Keep the inner shoulder and deck distinct.
        float blend=(1.-smoothstep(.7,12.,border+(wash.b-.5)*min(border,5.)))*(1.-bridge);
        blend*=smoothstep(1.,5.,edge)*(1.-city);
        if(blend>0.)surface=mix(surface,groundCover(roadPoint,0.,adjoining*.98),blend);
        // Paint belongs to the surface. Fade narrow marks before they can shimmer.
        float dash=1.-smoothstep(1.65,1.92,abs(mod(along,11.)-5.5));
        float blur=.00145*max(eyeDepth,0.);
        float paint=max(1.-smoothstep(.037,.095+blur,abs(d-width+.52)),dash*(1.-smoothstep(.036,.10+blur,d)));
        if(city>.5){
          float lines=min(abs(d-3.5),abs(d-7.));
          paint=max(1.-smoothstep(.04,.1+blur,abs(d-.16)),max(1.-smoothstep(.04,.11+blur,abs(d-10.5)),dash*(1.-smoothstep(.04,.1+blur,lines))));
          float walk=smoothstep(2.,2.4,edge)*(1.-smoothstep(6.,6.4,edge));
          float kerb=1.-smoothstep(.08,.17,abs(edge-2.16));
          vec2 block=abs(fract(vec2(edge*.72,along*.61))-.5);
          float grout=smoothstep(.43,.5,max(block.x,block.y))*nearView;
          surface=mix(surface,vec3(.48,.50,.45)*(.8+.34*grit.r-.16*grout),walk);
          surface*=1.+.32*kerb*nearView;
          float soil=(1.-bridge)*smoothstep(5.9,10.,edge+1.3*(wash.b-.5));
          if(soil>0.)surface=mix(surface,groundCover(roadPoint,0.,adjoining*.98),soil);
        }
        float intact=smoothstep(.24,.55,age+.22*(grit.b-.5)+.3*(stone-.5));
        diffuseColor.rgb=mix(surface,vec3(.91,.87,.70),paint*(.24+.76*intact)*nearView*(1.-track)*.81);
      `);
    };
  }
  globalThis.WindPanorama=Object.freeze({texture,weave,lake,contains,nearLake,terrain,weather,road,profile,carriageway,garden});
})();
