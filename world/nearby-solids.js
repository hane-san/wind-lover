// Fixed scenery is published together with its colliders. Each cell includes
// a margin for a galloping rider, the chase camera and the next hoof landing.
(() => {
  const size=128, margin=64, empty=Object.freeze([]);
  function create(){
    let source=null,length=0,fallback=false;
    const cells=new Map();
    function rebuild(boxes){
      source=boxes;length=boxes.length;cells.clear();fallback=false;
      for(const box of boxes){
        // The sum covers rotated corners as well as the original broad tests.
        const extent=box.hw+box.hd+margin;
        const x0=Math.floor((box.x-extent)/size),x1=Math.floor((box.x+extent)/size);
        const z0=Math.floor((box.z-extent)/size),z1=Math.floor((box.z+extent)/size);
        // Avoid unbounded indexing if a future map publishes a vast platform.
        if(!Number.isFinite(extent)||(x1-x0+1)*(z1-z0+1)>1024){
          cells.clear();fallback=true;return;
        }
        for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
          const key=i*65536+j;
          let local=cells.get(key);
          if(!local)cells.set(key,local=[]);
          local.push(box);
        }
      }
    }
    function near(boxes,x,z,reach=0){
      if(reach>margin)return boxes;
      if(source!==boxes||length!==boxes.length)rebuild(boxes);
      if(fallback)return boxes;
      return cells.get(Math.floor(x/size)*65536+Math.floor(z/size))||empty;
    }
    return {near};
  }
  globalThis.WindNearbySolids={create};
})();
