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
          vec3 colour=mix(blue,hor,.16*grazing+.13*ripple);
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
  globalThis.WindPanorama=Object.freeze({texture,weave,lake,contains,nearLake,road});
})();
