// Six original instrumental pieces. Each phrase has its own pulse, answer and
// rest. Bars 17–24 open up the high register for environmental sounds.
export const ISLAND_TRACKS = Object.freeze([
  {id:'last-ferry',title:'渡し舟の灯が消えるまで',taste:'宿場の笛と琴、駆ける三拍子',bpm:108,meter:3,
    root:48,lead:'reed',echo:'zither',energy:'quiet',steps:[0,1.5,2,3,4.5,6,7,8,9.5,10],
    tune:[12,14,15,19,22,19,17,12,14,10],bass:[0,-5,-2,-7],chord:[0,5,7,14],pulse:[0,2],roll:[0,.5,1.5,2.5]},
  {id:'green-light',title:'北の湖を渡る光',taste:'白樺の向こうで鍵盤と弦が呼び交わす',bpm:106,meter:4,
    root:41,lead:'keys',echo:'air',energy:'quiet',steps:[0,2.5,3.5,5,7,8.5,10,12,13.5],
    tune:[26,24,17,21,19,14,16,12,19],bass:[0,-3,-5,2],chord:[0,7,12,16],pulse:[0,2.5],roll:[.5,2,3.5]},
  {id:'salt-and-silk',title:'帆を張れ、南の風',taste:'島の撥弦と裏拍で跳ねる低音',bpm:136,meter:4,
    root:45,lead:'lute',echo:'glass',energy:'brave',steps:[0,.75,1.25,2,3.5,4.75,5.5,6,7,8,9,9.75,11.25,12,14.5],
    tune:[16,17,23,24,28,24,23,19,17,16,12,16,17,23,19],bass:[0,-5,-1,-5],chord:[0,4,7,11],pulse:[0,1.75,2.5,3.5],roll:[0,1.5,2.25,3.75]},
  {id:'stone-steps',title:'石段に星が降る',taste:'森に響く二つの木琴と深い太鼓',bpm:112,meter:4,
    root:43,lead:'wood',echo:'reed',energy:'quiet',steps:[0,.5,1.5,2,3,4,4.5,5,6.5,8,9.5,10.5,12,13,14],
    tune:[19,24,21,26,19,17,14,19,21,24,26,29,26,21,17],bass:[0,-2,-5,-7],chord:[0,7,14,17],pulse:[0,1.5,3],roll:[.25,1,1.75,2.75,3.5]},
  {id:'runway-lights',title:'滑走路の向こうの夜市',taste:'ネオンを追うシンセと切れのあるドラム',bpm:144,meter:4,
    root:42,lead:'warm',echo:'keys',energy:'brave',steps:[.5,1,1.75,3,3.5,4,6.5,7,8.5,9,10.5,11.75,13,14],
    tune:[15,19,22,26,24,22,19,17,15,14,10,12,14,19],bass:[0,-4,-2,-5],chord:[0,3,7,10],pulse:[0,1.5,2,2.75],roll:[0,.5,1.25,2,2.5,3.25]},
  {id:'cloud-spine',title:'雲の峰を越える旗',taste:'峠で重なる角笛と独奏弦、疾走する三拍子',bpm:111,meter:3,
    root:46,lead:'fiddle',echo:'horn',energy:'brave',steps:[0,.5,1,2.5,3,4,5.5,6,6.5,7.5,9,10.5],
    tune:[7,12,14,15,22,19,17,15,14,12,10,14],bass:[0,-2,-4,-5],chord:[0,7,10,15],pulse:[0,1,1.5,2.5],roll:[0,.5,1,1.5,2,2.5]}
].map(t=>Object.freeze({...t,bars:32,arrangement:'riding'})));

export function buildIslandScore(id){
  const t=ISLAND_TRACKS.find(track=>track.id===id);
  if(!t)throw new RangeError('Unknown island theme '+id);
  const {meter,root,bars,lead,echo,chord}=t,beats=meter*bars,events=[];
  const add=(beat,duration,note,voice,velocity,pan=0)=>{
    if(beat<beats)events.push({beat,duration:Math.min(duration,beats-beat),midi:root+note,voice,velocity,pan});
  };
  const gallop=t.energy==='brave';
  for(let bar=0;bar<bars;bar++){
    const at=bar*meter,part=Math.floor(bar/4),base=t.bass[Math.floor(bar/2)%4];
    const open=part===4||part===5,final=bar===31;
    if(bar%2===0){
      add(at,2*meter-.1,base,'drone',.045);
      for(const j of [1,2,3])add(at+.06*j,2*meter-.4,base+chord[j],j===2?'pad':'bowed',.032,(j-2)*.45);
    }
    if(!final&&part!==4){
      for(const beat of t.pulse){
        add(at+beat,.32,base+(beat===0?-12:-5),'bass',gallop?.085:.056);
        if(beat===0||gallop)add(at+beat,.12,0,'kick',beat===0?.080:.049);
      }
      add(at+meter-1,.13,0,lead==='warm'?'snare':'tom',.052,.13);
      if(gallop)for(let i=0;i<meter;i++)add(at+i+.5,.08,0,'hat',.024,-.25);
    }
    if(!final&&part!==5)for(const [i,beat] of t.roll.entries()){
      const degree=chord[(i+bar%2)%4];
      add(at+beat,.28,base+degree+(lead==='wood'?12:0),lead==='wood'?'wood':lead==='warm'?'pluck':'zither',open?.032:.044,i%2?.34:-.34);
    }
    if(bar%4!==0)continue;
    const response=part===2||part===5;
    for(const [i,beat] of t.steps.entries()){
      if(part===4&&i%3||part===7&&beat>meter*2.7)continue;
      const n=(i+(part===3?3:0))%t.tune.length;
      const note=t.tune[n]+(part%2&&i>=t.tune.length/2?-5:0);
      const length=(t.steps[i+1]??4*meter)-beat;
      add(at+beat,Math.min(length*.88,2.2),note,response?echo:lead,.115,response?.15:-.07);
      if(part===6&&i%3===0)add(at+beat+.25,.78,note-12,echo,.067,.26);
    }
  }
  events.sort((a,b)=>a.beat-b.beat);
  return {...t,totalBeats:beats,seconds:beats*60/t.bpm,events};
}
