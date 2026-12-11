/* Continuous concrete spans and metric, image-free lining: no stretched or missing UVs. */
(() => {
  function span(merger,a,b,lo,hi,bottom,top,colour,capStart=true,capEnd=true){
    const p=(v,side,up)=>({x:v.x+v.nx*side,y:v.y+up,z:v.z+v.nz*side});
    const al=p(a,lo,bottom),ar=p(a,hi,bottom),bl=p(b,lo,bottom),br=p(b,hi,bottom),
      Al=p(a,lo,top),Ar=p(a,hi,top),Bl=p(b,lo,top),Br=p(b,hi,top);
    const quad=(p,q,r,s)=>{merger.tri(p,q,r,colour);merger.tri(q,s,r,colour);};
    quad(Al,Ar,Bl,Br);quad(al,bl,ar,br);quad(al,Al,bl,Bl);quad(Ar,ar,Br,br);
    const cap=(v,range,end)=>{
      if(!range)return;const l=Array.isArray(range)?range[0]:lo,h=Array.isArray(range)?range[1]:hi;
      const L=p(v,l,bottom),R=p(v,h,bottom),Lt=p(v,l,top),Rt=p(v,h,top);
      if(end)quad(R,L,Rt,Lt);else quad(L,R,Lt,Rt);
    };
    cap(a,capStart,false);cap(b,capEnd,true);
  }
  function bounds(a,b,lo,hi,bottom,top){
    const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz),s=dx/length,c=dz/length;
    let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
    for(const v of [a,b])for(const off of [lo,hi]){
      const x=v.x+v.nx*off,z=v.z+v.nz*off,u=x*c-z*s,w=x*s+z*c;
      minX=Math.min(minX,u);maxX=Math.max(maxX,u);minZ=Math.min(minZ,w);maxZ=Math.max(maxZ,w);
    }
    const x=(minX+maxX)/2,z=(minZ+maxZ)/2;
    return {x:x*c+z*s,z:-x*s+z*c,yaw:Math.atan2(s,c),hw:(maxX-minX)/2,hd:(maxZ-minZ)/2,bottom:Math.min(a.y,b.y)+bottom,top:Math.max(a.y,b.y)+top};
  }
  function create(THREE){
    const material=new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x20272b});
    material.extensions={derivatives:true};
    material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 wlLiningPosition;varying vec3 wlLiningNormal;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        wlLiningPosition=(modelMatrix*vec4(transformed,1.0)).xyz;
        wlLiningNormal=normalize(mat3(modelMatrix)*objectNormal);`);
      shader.fragmentShader='varying vec3 wlLiningPosition;varying vec3 wlLiningNormal;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 lp=wlLiningPosition;float footprint=max(length(dFdx(lp)),length(dFdy(lp))),detail=1.0-smoothstep(.08,.65,footprint);float wall=1.0-abs(normalize(wlLiningNormal).y);
        float grain=sin(dot(lp,vec3(2.91,1.73,4.07)))*sin(dot(lp,vec3(.79,2.31,-1.37)));
        float bloom=.5+.5*sin(lp.x*.17+lp.z*.23+sin(lp.y*.19));
        float streak=smoothstep(.42,.94,sin(lp.x*.47+lp.z*.31+sin(lp.x*.07-lp.z*.11)));
        float deposit=bloom*streak*wall*(.65+.35*sin(lp.y*.21));
        float form=1.0-smoothstep(.025,.10,abs(fract(lp.y/3.2)-.5)*3.2);
        diffuseColor.rgb*=.96+grain*.018*detail-deposit*.16-form*.035*wall*detail;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.49,.45),deposit*.10);`);
    };
    material.customProgramCacheKey=()=> 'wind-metric-concrete-v1';return material;
  }
  globalThis.WindTunnelLining=Object.freeze({span,bounds,create});
})();
