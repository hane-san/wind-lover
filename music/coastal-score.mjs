// Original four-bar calls and replies. Times are measured in quarter beats.
// A sustained bass links the last phrase to the opening without a silent bar.
export const COASTAL_TRACKS = [
  {id:'quay-radio',title:'最後の埠頭放送',taste:'潮に錆びた電気ピアノと遠いトランペット',bpm:114,meter:4,energy:'quiet',
   root:42,lead:'keys',reply:'brass',arp:'glass',scale:[0,2,3,5,7,9,10],
   changes:[0,3,5,3,2,1,4,0],pulse:[0,7,10,14],roll:[2,6,9,13],
   call:[[0,7],[6,9],[9,10],[14,8],[20,7],[27,5],[31,4],[38,2],[41,4],[47,7],[53,6],[58,4]],
   answer:[[2,4],[10,6],[14,7],[21,9],[28,8],[33,6],[42,5],[46,4],[56,0]]},
  {id:'windward-span',title:'潮風大橋、翼をひらけ',taste:'吊り橋を駆ける弦と金管の応答',bpm:142,meter:4,energy:'brave',
   root:45,lead:'fiddle',reply:'horn',arp:'pluck',scale:[0,2,3,5,7,8,10],
   changes:[0,5,2,6,3,5,6,0],pulse:[0,3,6,10,12],roll:[0,2,4,7,8,11,14],
   call:[[0,4],[3,7],[6,8],[8,9],[13,11],[18,9],[21,8],[24,7],[30,6],[32,4],[36,5],[39,7],[43,8],[46,7],[52,4],[57,2],[60,1]],
   answer:[[0,0],[6,4],[12,7],[16,5],[22,2],[25,4],[33,6],[39,7],[42,9],[48,11],[54,8],[58,7]]},
  {id:'field-fire',title:'野火と一番星',taste:'暮れゆく畦道に残る笛と三弦の余韻',bpm:104,meter:3,energy:'quiet',
   root:43,lead:'reed',reply:'lute',arp:'zither',scale:[0,2,3,5,7,8,10],
   changes:[0,4,3,0,5,3,4,0],pulse:[0,8],roll:[0,3,7,9],
   call:[[0,11],[5,10],[9,9],[15,7],[20,4],[24,6],[27,7],[31,9],[37,7],[42,6]],
   answer:[[1,2],[4,4],[8,6],[11,4],[18,2],[23,4],[26,7],[30,6],[33,4],[40,0]]},
  {id:'rain-gate',title:'雨季の石門',taste:'雨粒のような木琴、低い太鼓と森を渡る笛',bpm:128,meter:4,energy:'brave',
   root:38,lead:'wood',reply:'reed',arp:'lute',scale:[0,2,3,5,7,9,10],
   changes:[0,3,1,0,6,4,3,0],pulse:[0,5,8,11,14],roll:[1,4,6,10,13,15],
   call:[[0,9],[2,11],[5,8],[7,9],[11,7],[14,4],[16,7],[19,8],[24,11],[26,12],[29,11],[34,9],[39,8],[42,7],[48,4],[51,7],[55,6],[59,4]],
   answer:[[0,7],[7,8],[13,11],[20,12],[26,8],[34,9],[43,7],[49,6],[55,4]]},
  {id:'canal-flare',title:'運河を走るネオン',taste:'跳ねるベースと夜市のシンセ、裏拍の金属音',bpm:136,meter:4,energy:'brave',
   root:41,lead:'warm',reply:'keys',arp:'wood',scale:[0,2,3,5,7,9,10],
   changes:[0,2,3,1,6,3,2,0],pulse:[0,3,7,8,13],roll:[2,5,10,14],
   call:[[1,2],[4,6],[6,4],[10,7],[15,9],[18,8],[23,6],[26,4],[30,7],[35,9],[38,11],[42,8],[47,7],[50,4],[54,3],[61,2]],
   answer:[[0,9],[4,8],[7,6],[10,9],[16,5],[19,7],[22,8],[27,4],[33,2],[36,6],[40,7],[46,9],[51,10],[55,9],[58,7]]},
  {id:'outrigger',title:'水平線を縫う舟',taste:'波に揺れる六拍の撥弦と風のコーラス',bpm:108,meter:3,energy:'brave',
   root:46,lead:'lute',reply:'air',arp:'keys',scale:[0,2,4,5,7,9,10],
   changes:[5,3,0,4,1,3,6,5],pulse:[0,4,6,10],roll:[0,2,5,6,8,11],
   call:[[0,5],[3,7],[6,9],[8,11],[12,12],[15,9],[20,7],[23,5],[26,4],[29,7],[31,9],[36,8],[39,7],[44,4]],
   answer:[[0,7],[6,5],[10,4],[14,2],[20,5],[25,7],[30,11],[36,9],[41,5]]}
].map(t=>Object.freeze({...t,arrangement:'riding',bars:32}));

export function buildCoastalScore(t){
  const {meter,scale,root,bars}=t,events=[],totalBeats=bars*meter;
  const pitch=degree=>root+scale[(degree%7+7)%7]+12*Math.floor(degree/7);
  const add=(beat,duration,degree,voice,velocity,pan=0)=>{
    events.push({beat,duration:Math.min(duration,totalBeats-beat),midi:pitch(degree),voice,velocity,pan});
  };
  const drive=t.energy==='brave',market=t.id==='canal-flare';
  for(let section=0;section<8;section++){
    const start=section*meter*4,quiet=section===4,returning=section===6;
    const reply=[1,3,4,7].includes(section);
    const line=reply?t.answer:t.call;
    for(let i=0;i<line.length;i++){
      const [tick,degree]=line[i];
      if((quiet&&i%2)||(section===7&&tick>=meter*12))continue;
      const at=start+tick/4,span=((line[i+1]?.[0]??meter*16)-tick)/4;
      const variation=section===2&&i>=line.length/2?2:section===5?-3:0;
      const note=degree+variation;
      add(at,Math.min(2.4,span*.85),note+7,reply?t.reply:t.lead,quiet?.083:.125,reply?.12:-.08);
      if(returning&&i%3===0)add(at+.125,.67,note,t.reply,.062,.29);
    }
    for(let bar=0;bar<4;bar++){
      const at=start+bar*meter;
      const degree=t.changes[(section*2+(bar>>1))%8];
      const bass=degree>=4?degree-7:degree;
      if(bar%2===0){
        add(at,meter*2-.12,bass,'drone',.055);
        for(const [i,n] of [4,9,11].entries())add(at+.05*i,meter*2-.25,bass+n,i===1?'bowed':'pad',.034,(i-1)*.37);
      }
      if(section===7&&bar===3)continue;
      if(!quiet){
        for(const tick of t.pulse){
          const beat=at+tick/4;
          add(beat,.34,bass+(tick===0?-7:tick%2?0:-3),'bass',drive?.09:.057);
          if(!tick||drive)add(beat,.14,0,'kick',tick===0?.091:.056);
        }
        add(at+meter-1,.14,0,market?'snare':'tom',.061,.12);
        if(drive)for(let i=0;i<meter;i++)add(at+i+.5,.09,0,'hat',.025,-.28);
      }
      for(const [i,tick] of t.roll.entries()){
        if(quiet&&i%2)continue;
        add(at+tick/4,.31,bass+[7,11,9,14,11,9][(i+bar)%6],t.arp,quiet?.033:.051,i%2?.37:-.37);
      }
    }
  }
  events.sort((a,b)=>a.beat-b.beat);
  return {...t,events,totalBeats,seconds:totalBeats*60/t.bpm};
}
