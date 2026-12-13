// Original Central Asian riding themes. Each line below is a two-bar phrase.
// Pitches are relative to the tonic, times are in beats, including pickups.
const pieces=[
  {id:'white-saddle',title:'白い峠に旗はなく',root:38,bpm:138,meter:4,bars:32,lead:'brass',
    taste:'138 BPM · 雪嶺に返る角笛と低弦',changes:[0,-4,3,-2,0,-4,5,-5, -4,-2,0,3,-4,5,-5,-5],
    lines:[
      [[0,19,1.4],[1.5,24,.42],[2,26,.86],[3,27,1.7],[5,26,.74],[6,24,1.35],[7.5,22,.4]],
      [[0,19,2.25],[2.5,15,.43],[3,17,.76],[4,22,1.3],[5.5,19,.47],[6,17,1.55]],
      [[0,12,.9],[1,19,.9],[2,24,1.5],[3.5,26,.41],[4,27,1.42],[5.5,31,.4],[6,29,1.32]],
      [[0,24,1.4],[1.5,22,.47],[2,17,1.6],[4,19,1.45],[5.5,20,.48],[6,19,1.3]],
      [[0,27,1.85],[2,24,.82],[3,22,.48],[3.5,24,.42],[4,26,2.5],[7,17,.9]],
      [[0,19,.92],[1,24,.9],[2,31,1.7],[4,34,1.3],[5.5,31,.4],[6,27,1.78]],
      [[0,32,1.5],[1.5,31,.42],[2,27,1.6],[4,29,2.4],[6.5,24,.44],[7,20,.8]],
      [[0,19,1.4],[1.5,17,.44],[2,14,1.45],[4,11,1.42],[5.5,14,.42],[6,19,1.25]],
    ]},
  {id:'sunken-bells',title:'湖底の鐘を追って',root:40,bpm:144,meter:3,bars:48,lead:'fiddle',
    taste:'144 BPM · 光る水面と三拍子の弦',changes:[0,0,-2,-2,-4,-4,3,-2, 5,5,0,0,-4,3,-2,-2, 3,3,-2,-2,-4,5,-5,-5],
    lines:[
      [[0,26,.72],[1,31,1.36],[2.5,29,.36],[3,26,1.4],[4.5,24,.45],[5,19,.74]],
      [[0,22,1.62],[2,17,.82],[3,14,1.9],[5,17,.84]],
      [[0,20,.7],[1,24,.72],[2,31,1.38],[3.5,32,.39],[4,31,1.4]],
      [[0,27,1.24],[1.5,26,.41],[2,22,.7],[3,17,1.45],[5,19,.84]],
      [[0,29,1.9],[2,32,.85],[3,36,1.12],[4.5,32,.42],[5,29,.84]],
      [[0,31,1.88],[2,26,.74],[3,24,1.9],[5,19,.8]],
      [[0,20,.9],[1,24,1.8],[3,27,.8],[4,31,1.43]],
      [[0,29,1.28],[1.5,26,.42],[2,22,.9],[3,17,2.5]],
      [[0,27,1.35],[1.5,31,.44],[2,34,1.5],[4,31,.72],[5,27,.78]],
      [[0,26,.8],[1,22,.82],[2,17,.8],[3,14,1.33],[4.5,17,.42],[5,19,.8]],
      [[0,20,1.8],[2,24,.9],[3,29,.92],[4,32,1.4]],
      [[0,31,1.5],[1.5,26,.4],[2,23,.8],[3,19,2.12]],
    ]},
  {id:'copper-swallow',title:'錆びた空を渡る燕',root:35,bpm:132,meter:4,bars:32,lead:'lute',
    taste:'132 BPM · 撥弦の跳ねる拍と砂塵の遠笛',changes:[0,-2,-4,-5,0,3,5,-5, 3,-2,0,0,-4,-2,-5,-5],
    lines:[
      [[0,24,.68],[.75,19,.6],[1.5,24,.4],[2,26,.4],[2.5,27,.8],[3.5,26,.38],[4,22,1.24],[5.5,17,.76],[6.5,14,.8],[7.5,17,.4]],
      [[0,20,.7],[.75,24,.65],[1.5,27,1.2],[3,20,.72],[4,19,.9],[5.5,14,.4],[6,11,1.3]],
      [[0,12,.65],[.75,19,.65],[1.5,24,.42],[2,27,.44],[2.5,31,1.3],[4,34,.68],[4.75,31,.66],[5.5,27,1.65]],
      [[0,29,.7],[1,24,.45],[1.5,20,1.3],[3,17,.9],[4,19,1.6],[6,14,.7],[7,11,.7]],
      [[0,15,1.4],[1.5,19,.4],[2,22,1.8],[4,26,1.1],[5.5,22,.84],[6.5,17,.92]],
      [[0,19,.69],[.75,24,.6],[1.5,26,.4],[2,27,1.4],[4,31,1.85],[6,26,.44],[6.5,24,.7]],
      [[0,32,1.36],[1.5,31,.42],[2,27,.88],[3,24,.78],[4,22,1.35],[5.5,26,.4],[6,29,1.37]],
      [[0,26,.65],[.75,23,.7],[1.5,19,.47],[2,14,1.3],[4,11,.7],[5,14,.68],[6,19,1.15]],
    ]},
];
export const RIDGE_TRACKS=Object.freeze(pieces.map(({lines,changes,...t})=>Object.freeze({...t,energy:'brave',arrangement:'riding'})));
export function buildRidgeScore(id){
  const index=pieces.findIndex(p=>p.id===id);
  if(index<0)throw new RangeError('Unknown riding theme '+id);
  const {lines,changes}=pieces[index],track=RIDGE_TRACKS[index],{bars,meter,root,bpm,lead}=track;
  const events=[],totalBeats=meter*bars,water=index===1,dust=index===2;
  const add=(beat,duration,key,voice,velocity,pan=0)=>events.push({beat,duration,midi:root+key,voice,velocity,pan});
  // The contrasting middle gives the road back to the wind for four bars.
  const harmony={0:[0,7,15,19],3:[3,10,19,22],5:[5,12,20,24],'-2':[-2,5,14,17],'-4':[-4,3,12,15],'-5':[-5,2,11,14]};
  for(let bar=0;bar<bars;bar++){
    const section=Math.floor(4*bar/bars),i=bar%(bars/4),t=bar*meter;
    const rest=section===2&&i<4,last=bar===bars-1;
    const chord=harmony[changes[bar%changes.length]],strength=rest?.57:section===3?1.15:1;
    add(t,meter-.14,chord[0],'drone',.048);
    for(let n=1;n<4;n++)add(t+.03*n,meter-.2,chord[n],'bowed',.024*strength,(n-2)*.47);
    const pulses=water?[0,1.5,2.5]:dust?[0,.75,1.5,2.5,3.5]:[0,1.5,2,3];
    if(!rest&&!last){
      pulses.forEach((u,k)=>add(t+u,.38,chord[k%3===2?1:0],'bass',k?.054:.082));
      add(t,.18,0,'kick',.165);
      add(t+(water?1.5:dust?2.5:2),.16,0,'kick',.1);
      if(!water||bar%2)add(t+(dust?1.5:1),.15,0,dust?'tom':'snare',.054);
      if(i%4===3)for(const u of [.75,.5,.25])add(t+meter-u,.14,0,'tom',.075);
    }
    const pattern=water?[1,3,2,1,2,3]:dust?[1,2,1,3,1,2,1,3]:[1,1,2,1,3,1,2,1];
    pattern.forEach((n,j)=>{
      if(last&&j>1||rest&&j%3!==0)return;
      const u=dust&&j%2?j*.5+.08:j*.5;
      add(t+u,.34,chord[n]+(water?12:0),water?'glass':dust?'wood':'pluck',strength*(j%3?.039:.073),j%2?.38:-.36);
      if(!rest&&!last&&j%2)add(t+u,.09,0,'hat',water?.013:.022);
    });
    if(bar%2)continue;
    const phrase=lines[bar/2%lines.length];
    const voice=section===2?(dust?'reed':water?'keys':'lute'):section===1&&dust?'fiddle':lead;
    for(const [u,n,len] of phrase){
      if(bar===bars-2&&u>=meter)continue;
      add(t+u,len,n,voice,voice==='lute'?.146:voice==='keys'?.115:.086,-.08);
      if((section===3||section===1&&!dust)&&len>=1.2)
        add(t+u+.045,len*.94,n-12,water?'brass':'fiddle',.048,.28);
      if(dust&&voice==='lute'&&len>1)add(t+u+.48,.58,n,'zither',.055,.35);
    }
  }
  events.sort((a,b)=>a.beat-b.beat);
  return {...track,events,totalBeats,seconds:totalBeats*60/bpm};
}
