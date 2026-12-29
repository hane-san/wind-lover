// East is +x, south is +z. Distances are compressed and the crossings are fictional.
// The bay retains its surveyed shoreline. All other shores share this description
// between the riding surface, the relief, and the travelling map.
(() => {
  const X=WindTokyo.X;
  const shores=[
    [710,[-3820,5570],[-2150,5090],[-330,4510],[1410,4470]],
    [970,[-2740,5590],[-1380,5880],[60,5590],[1460,5440]],
    [635,[-2840,6150],[-1640,6670]],
    [780,[3350,4730],[3870,4320],[4690,4610]],
    [500,[2840,5130],[3400,4650],[4070,5290]],
    [580,[-4520,7650],[-3660,7460],[-3140,7650]],
    [435,[-5070,9500],[-4860,8980]],
    [350,[-6400,11050],[-5630,10670],[-5440,10310]],
    [190,[-4930,10280],[-4800,10140]],
    [135,[-6780,10260],[-6580,10120]],
    [1580,[-13300,8400],[-11500,8200],[-9630,7840]],
    [1640,[-13100,9530],[-11700,10200],[-9180,10360],[-8970,11300]],
    [1240,[-13500,10000],[-13040,11550],[-11950,12040]],
    [790,[-12620,11950],[-12300,13300],[-11610,14900],[-11100,15020]],
    [360,[-8300,7830],[-7200,7160]],
    [490,[-5790,6500],[-5640,6050]],
    [200,[-6900,6600],[-6500,6400]],
    [115,[-3890,8850],[-3670,8760]],
    [155,[1610,3200],[1950,2980]],
    [120,[-460,3130],[-610,3070]]
  ];
  const segments=[];
  for(const [r,...points] of shores)for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z;
    segments.push({x:x+X,z,dx,dz,r,inv:1/(dx*dx+dz*dz)});
  }
  // Only segments within the 300 m coastal band can change the result.
  // Terrain uses the full list. Baking the water texture reuses local lists.
  function coast(x,z,local=segments){
    let h=-300;
    for(const a of local){
      const u=x-a.x,v=z-a.z;
      if(Math.abs(u)>Math.abs(a.dx)+a.r+300||Math.abs(v)>Math.abs(a.dz)+a.r+300)continue;
      const t=Math.max(0,Math.min(1,(u*a.dx+v*a.dz)*a.inv));
      h=Math.max(h,a.r-Math.sqrt((u-t*a.dx)**2+(v-t*a.dz)**2));
    }
    h+=49*Math.sin(z/126)*Math.sin(x/153)+23*Math.cos(x/59+z/87)+11*Math.sin(z/28-x/43);
    // The west-facing limestone headland sits directly above a sheltered inlet.
    if(z>12000&&x-X< -11500){
      const dz=z-13500;
      const edge=x-X+12283-dz*.49+dz*dz*.00019+14*Math.sin(dz/107);
      h=Math.min(h,edge*2.3+Math.max(0,Math.abs(dz)-750)*3);
    }
    return h;
  }

  // Sample the same shoreline as the terrain, once per atlas. Stored as
  // signed distances over a 512 m band. Texel centres and x/z axes match
  // the local coordinates of the water plane in the harbour group.
  function soundings(){
    const width=536,height=328,step=40,left=-15424,top=3296;
    const data=new Uint8Array(width*height*4),tile=16;
    for(let j=0;j<height;j+=tile)for(let i=0;i<width;i+=tile){
      const x=X+left+i*step,z=top+j*step,span=tile*step;
      const local=segments.filter(a=>{
        const r=a.r+300;
        return Math.min(a.x,a.x+a.dx)-r<=x+span&&Math.max(a.x,a.x+a.dx)+r>=x&&
          Math.min(a.z,a.z+a.dz)-r<=z+span&&Math.max(a.z,a.z+a.dz)+r>=z;
      });
      // Empty tiles are already zero, decoded as deep water.
      if(!local.length)continue;
      for(let v=j;v<Math.min(j+tile,height);v++)for(let u=i;u<Math.min(i+tile,width);u++){
        const d=coast(X+left+(u+.5)*step,top+(v+.5)*step,local);
        data[4*(u+v*width)]=Math.max(0,Math.min(255,Math.round(128+d*.5)));
      }
    }
    return {width,height,left,top,step,data};
  }

  // Intermediate waypoints control the skyline and the approach to each town.
  const circuit=[
    [-200,5800,23,'landing'],[-950,6075,27,'bay'],[-2010,6500,21,'edo'],
    [-2820,6790,27,'posttown'],[-3270,7280,54],[-3860,7440,54,'shikoku'],[-4400,7760,72],
    [-4580,8400,65],[-4930,9230,38,'ryukyu'],[-5120,9840,52],
    [-5800,10780,26,'okinawa'],[-6660,11120,51],[-7460,11460,49],
    [-8580,11420,26,'angkor'],[-9300,11620,26],[-10100,12620,54],
    [-10880,14100,34],[-11260,14680,24],[-11760,14640,31],
    [-12220,13500,62,'straits'],[-12820,12570,24],[-13070,11500,20,'khaosan'],
    [-13170,10420,21],[-12850,9440,21,'donmueang'],[-12440,8640,27],
    [-11470,8280,68],[-10750,7690,97],[-9710,7800,88,'hagiang'],
    [-8910,7990,106],[-7980,7410,58],[-7030,7210,47],[-5740,6400,48],
    [-4630,6020,66],[-3340,5350,28,'kanazawa'],[-2150,4870,57],
    [-1310,4570,43],[-210,4300,19],[1420,4330,35],[2390,4610,55],
    [3480,4430,30,'ainu'],[4050,4640,33],[3970,5140,40],
    [3150,5480,41],[1970,5520,58],[830,5630,27]
  ];
  const point=([x,z,y,id])=>({x:X+x,z,y,id});
  const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
  function road(anchors,closed=false){
    const points=[],marks={};
    const tangent=i=>{
      const n=anchors.length,a=anchors[closed?(i+n-1)%n:Math.max(0,i-1)],c=anchors[closed?(i+1)%n:Math.min(n-1,i+1)];
      const d=dist(a,c);
      return {x:(c.x-a.x)/d,z:(c.z-a.z)/d};
    };
    for(let k=0;k<anchors.length-(closed?0:1);k++){
      const a=anchors[k],b=anchors[(k+1)%anchors.length],u=tangent(k),v=tangent(k+1);
      const d=dist(a,b),steps=Math.ceil(d/11);
      if(a.id)marks[a.id]=points.length;
      for(let j=0;j<steps;j++){
        const t=j/steps,r=1-t;
        const f=axis=>a[axis]+(b[axis]-a[axis])*t*t*(3-2*t)+d*r*t*(r*u[axis]-t*v[axis]);
        const h=Math.min(1,Math.max(0,(t*d-(a.id?110:0))/(d-(a.id?110:0)-(b.id?110:0))));
        points.push({x:f('x'),z:f('z'),y:a.y+(b.y-a.y)*h*h*(3-2*h)});
      }
    }
    const {x,z,y}=closed?points[0]:anchors.at(-1);
    points.push({x,z,y});
    return {points,marks};
  }
  function install(routes){
    const bay=WindTokyo.install(routes),{points,marks}=road(circuit.map(point),true);
    const main=routes.addCircuit('monsoon',points);
    Object.assign(main,{region:'monsoon',realm:'monsoon',name:'列島・南海周遊路',stops:{}});
    for(const seg of main.segments)seg.half=34;
    for(const [id,i]of Object.entries(marks))main.stops[id]=main.segments[i].s;
    // A long flyover passes above the north coast road before descending into the port.
    const dock=routes.at(bay,WindTokyo.fork);
    return {main,dock};
  }
  function connect(routes,main,dock,zones){
    const nodes=[],roads=[],byId={};
    function node(id,p,ring=null){
      const zone=zones.find(z=>z.id===id),name=zone?.name||({landing:'列島口',odaiba:'お台場',posttown:'江戸宿場'})[id];
      if(zone)Object.assign(zone,{x:p.x,z:p.z,y:p.y});
      const n={...zone,id,name,x:p.x,z:p.z,y:p.y,mainS:p.s,ring,edges:[],plaza:false};
      nodes.push(n);byId[id]=n;return n;
    }
    for(const [id,s]of Object.entries(main.stops))node(id,routes.at(main,s),main);
    function loop(ring,list){
      list.forEach((n,i)=>{for(const dir of [1,-1])n.edges.push({path:ring,dir,to:list[(i+dir+list.length)%list.length],s:n.mainS});});
    }
    loop(main,nodes);
    const port=node('odaiba',dock,WindTokyo.path);
    loop(WindTokyo.path,[port]);
    node('thai',point([-11440,10400,22]));
    node('inner',point([-9570,9930,28]));
    function link(id,from,to,via=[],width=25){
      const a=byId[from],b=byId[to],{points}=road([a,...via.map(point),b]);
      const path=routes.addRoad('atlas-'+id,points,'monsoon');
      Object.assign(path,{realm:'monsoon',atlas:true,nodes:[a,b],name:b.name});
      for(const s of path.segments)s.half=width;
      roads.push(path);
      a.edges.push({path,dir:1,to:b,s:0});b.edges.push({path,dir:-1,to:a,s:path.length});
      for(const n of [a,b])n.plaza=n!==port;
      return path;
    }
    const bridge=link('crossing','odaiba','landing',[[941,1960,16],[773,2770,63],[700,3690,88],[535,4820,73],[-90,5370,25]],17);
    bridge.name='潮風大橋';
    link('inland','shikoku','kanazawa',[[-3740,6540,41]]);
    link('post','posttown','kanazawa',[[-2900,6020,45]]);
    link('coral','okinawa','inner',[[-6750,10480,54],[-8400,10290,34]]);
    link('mekong','hagiang','inner',[[-9430,8620,72],[-9780,9280,42]]);
    link('temples','inner','angkor',[[-9090,10620,28]]);
    link('canals','inner','thai',[[-10460,9950,24]]);
    link('delta','thai','khaosan',[[-12290,10880,21]]);
    link('runway','thai','donmueang',[[-11900,9760,21]]);
    link('gulf','thai','straits',[[-11390,11630,24],[-11640,12630,45]]);
    for(const n of nodes){
      const e=n.edges[0],p=routes.at(e.path,e.s);
      n.yaw=Math.atan2(p.tx*e.dir,p.tz*e.dir);
    }
    return {nodes,roads,bridge};
  }
  globalThis.WindIslands={install,connect,coast,soundings,shores,X};
})();
