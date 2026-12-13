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
  function terrain(material,grain,enabled){
    material.onBeforeCompile=shader=>{
      shader.uniforms.grain=grain;shader.uniforms.fieldLight=enabled;
      shader.vertexShader='varying vec3 land;varying float grade;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nland=position;grade=1.0-normal.y;');
      shader.fragmentShader='varying vec3 land;varying float grade;uniform sampler2D grain;uniform float fieldLight;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(fieldLight>.5){
          // Large pools of light continue across valley, steppe and desert.
          // A sheared second projection keeps steep rock faces from smearing.
          vec2 aspect=vec2(land.x+.53*land.z,land.z-.49*land.x)+land.y*vec2(.36,-1.07);
          vec3 fold=texture2D(grain,aspect/650.).rgb;
          float light=texture2D(grain,land.xz/4730.+.042*fold.rb).r;
          diffuseColor.rgb*=mix(vec3(.75,.81,.92),vec3(1.09,1.06,1.),smoothstep(.16,.8,light+.22*(fold.r-.5)));
          diffuseColor.rgb*=.91+.18*fold.b;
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
            vec3 base=diffuseColor.rgb;
            vec3 grass=mix(vec3(.46,.58,.27),vec3(.85,.69,.37),smoothstep(.27,.76,tuft+.2*(grit-.5)));
            float swale=smoothstep(.38,.73,.54*fold.r+.31*mist+.15*grit);
            vec3 fields=mix(base,grass,.46);
            fields=mix(fields,vec3(.24,.43,.23),swale*.48);
            fields*=mix(vec3(.78,.87,.87),vec3(1.12,1.06,.98),smoothstep(.16,.75,light));
            float coast=1.-smoothstep(-17.,-9.,land.y+tuft*3.);
            fields=mix(fields,vec3(.94,.82,.63)*(.76+.35*grit),coast*lake);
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
            diffuseColor.rgb=mix(base,cover,max(pass,lake));
          }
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
  globalThis.WindPanorama=Object.freeze({texture,weave,lake,contains,nearLake,terrain,weather,road});
})();
