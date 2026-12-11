/* Keep coarse scenery outside the detail chunks that have actually been published. */
(() => {
  function createFootprint({chunkSize=480,capacity=16}={}) {
    if(!(chunkSize>0)||!Number.isInteger(capacity)||capacity<1)throw new RangeError('Invalid terrain footprint dimensions');
    const data=new Uint8Array(capacity*capacity*4);
    let originX=0,originZ=0,keys=new Set();
    function update(chunks) {
      const source=chunks&&typeof chunks.get==='function'&&typeof chunks.keys==='function'?chunks.keys():chunks;
      const next=new Set(),cells=[];
      let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
      for(const key of source||[]) {
        const values=String(key).split(','),x=Number(values[0]),z=Number(values[1]);
        if(values.length!==2||!Number.isInteger(x)||!Number.isInteger(z))throw new TypeError('Invalid detail chunk key: '+key);
        const canonical=x+','+z;if(next.has(canonical))continue;
        next.add(canonical);cells.push([x,z]);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
      }
      if(next.size===keys.size&&[...next].every(key=>keys.has(key)))return false;
      if(maxX-minX>=capacity||maxZ-minZ>=capacity)throw new RangeError('Published detail footprint exceeds mask capacity');
      let ox=originX,oz=originZ;
      if(cells.length&&(minX<ox||maxX>=ox+capacity||minZ<oz||maxZ>=oz+capacity)) {
        ox=Math.floor((minX+maxX-capacity+1)/2);oz=Math.floor((minZ+maxZ-capacity+1)/2);
      }
      // Commit the complete footprint together: removed chunks must reveal coarse ground again.
      data.fill(0);
      for(const [x,z] of cells){const i=((z-oz)*capacity+x-ox)*4;data[i]=data[i+1]=data[i+2]=data[i+3]=255;}
      originX=ox;originZ=oz;keys=next;return true;
    }
    function contains(x,z) {
      const a=Math.floor(x/chunkSize)-originX,b=Math.floor(z/chunkSize)-originZ;
      return a>=0&&a<capacity&&b>=0&&b<capacity&&data[(b*capacity+a)*4]===255;
    }
    return {update,contains,data,chunkSize,capacity,get originX(){return originX;},get originZ(){return originZ;},get count(){return keys.size;}};
  }
  function create(THREE,options={}) {
    const footprint=createFootprint(options),texture=new THREE.DataTexture(footprint.data,footprint.capacity,footprint.capacity,THREE.RGBAFormat,THREE.UnsignedByteType);
    texture.minFilter=texture.magFilter=THREE.NearestFilter;texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;
    texture.generateMipmaps=false;texture.flipY=false;texture.needsUpdate=true;
    const uniforms={wlDetailMask:{value:texture},wlDetailOrigin:{value:new THREE.Vector2()},wlDetailSize:{value:footprint.capacity},wlDetailChunkSize:{value:footprint.chunkSize}},attached=new WeakSet();
    function update(chunks) {
      if(!footprint.update(chunks))return false;
      uniforms.wlDetailOrigin.value.set(footprint.originX,footprint.originZ);texture.needsUpdate=true;return true;
    }
    function attach(material) {
      if(attached.has(material))return material;
      attached.add(material);
      const previous=material.onBeforeCompile,cacheKey=material.customProgramCacheKey?.()||'';
      material.onBeforeCompile=function(shader,renderer) {
        if(previous)previous.call(this,shader,renderer);
        Object.assign(shader.uniforms,uniforms);
        shader.vertexShader='varying vec2 wlDetailWorldXZ;\n'+shader.vertexShader;
        shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','wlDetailWorldXZ=(modelMatrix*vec4(transformed,1.0)).xz;\n#include <project_vertex>');
        shader.fragmentShader='uniform sampler2D wlDetailMask;uniform vec2 wlDetailOrigin;uniform float wlDetailSize;uniform float wlDetailChunkSize;varying vec2 wlDetailWorldXZ;\n'+shader.fragmentShader;
        shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
          vec2 wlDetailCell=floor(wlDetailWorldXZ/wlDetailChunkSize)-wlDetailOrigin;
          if(all(greaterThanEqual(wlDetailCell,vec2(0.0)))&&all(lessThan(wlDetailCell,vec2(wlDetailSize)))){
            if(texture2D(wlDetailMask,(wlDetailCell+vec2(0.5))/wlDetailSize).r>0.5)discard;
          }`);
      };
      material.customProgramCacheKey=()=>cacheKey+'|wind-detail-footprint-v1';material.needsUpdate=true;return material;
    }
    return {update,attach,footprint,texture,uniforms,dispose:()=>texture.dispose()};
  }
  globalThis.WindTerrainMask=Object.freeze({createFootprint,create});
})();
