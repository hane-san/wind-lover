import { RIDING_TRACKS } from './quiet-score.mjs?v=20261228-coast';
const brave=new Set(RIDING_TRACKS.filter(t=>t.energy==='brave').map(t=>t.id));
// Visits and complete musical phrases choose songs; menus and boundary noise never churn playback.
export const ROUTE_POOLS = Object.freeze({
  desert: ['copper-swallow','rust-horizon','last-caravan','copper-mirage','forgotten-siding','dune-riders','railbound-heart','saffron-riders','seven-red-cliffs','steppe-signal'],
  mountain: ['white-saddle','blue-viaduct','last-caravan','tian-shan-pass','snowlight','tian-shan-charge','dune-riders','pass-of-thunder','seven-red-cliffs','turquoise-cavalcade'],
  lake: ['sunken-bells','glass-current','blue-viaduct','issyk-dawn','shoreline-afterglow','skyward-current','tian-shan-charge','turquoise-cavalcade','seven-red-cliffs','cities-in-the-wind'],
  steppe: ['white-saddle','last-caravan','blue-viaduct','jailoo-wind','felt-and-stars','dune-riders','tian-shan-charge','steppe-signal','saffron-riders','pass-of-thunder'],
  city: ['sunken-bells','rust-horizon','glass-current','forgotten-siding','shoreline-afterglow','railbound-heart','skyward-current','cities-in-the-wind','steppe-signal','turquoise-cavalcade'],
  'monsoon-crossing':['windward-span','salt-and-silk','outrigger','quay-radio','runway-swallow','bay-glass'],
  'monsoon-bay':['bay-glass','quay-radio','reef-after-rain','runway-swallow','skyward-current','glass-current'],
  'monsoon-edo':['crows-at-dusk','last-ferry','field-fire','rain-on-lattice','birch-lake','vermillion-tide'],
  'monsoon-angkor':['stone-and-rain','rain-gate','lotus-stone','roots-of-the-sky','birch-lake','straits-tide'],
  'monsoon-khaosan':['khaosan-afterlight','canal-flare','river-neon','lotus-stone','stone-and-rain','straits-tide'],
  'monsoon-donmueang':['runway-swallow','runway-lights','bay-glass','rain-on-lattice','skyward-current','river-neon'],
  'monsoon-straits':['straits-tide','salt-and-silk','outrigger','reef-after-rain','river-neon','lotus-stone'],
  'monsoon-kanazawa':['rain-on-lattice','green-light','bay-glass','crows-at-dusk','sunset-reins','birch-lake'],
  'monsoon-shikoku':['indigo-gorge','cloud-spine','sunset-reins','birch-lake','rain-on-lattice','karst-eagle'],
  'monsoon-inner':['roots-of-the-sky','stone-steps','rain-gate','lotus-stone','birch-lake','straits-tide'],
  'monsoon-thai':['river-neon','runway-lights','canal-flare','stone-and-rain','lotus-stone','straits-tide'],
  'monsoon-ryukyu':['vermillion-tide','salt-and-silk','sunset-reins','crows-at-dusk','straits-tide','reef-after-rain'],
  'monsoon-okinawa':['reef-after-rain','outrigger','straits-tide','vermillion-tide','river-neon','bay-glass'],
  'monsoon-ainu':['birch-lake','green-light','rain-on-lattice','straits-tide','roots-of-the-sky','sunset-reins'],
  'monsoon-hagiang':['karst-eagle','cloud-spine','indigo-gorge','stone-and-rain','roots-of-the-sky','straits-tide'],
});
export function chooseRouteTrack(region, previous, random = Math.random) {
  const pool = ROUTE_POOLS[region] || ROUTE_POOLS.steppe;
  const candidates = pool.filter(id => id !== previous);
  return candidates[Math.min(candidates.length - 1, Math.max(0, Math.floor(random() * candidates.length)))];
}
export function createRoutePlaylist(music, { storage, random = Math.random } = {}) {
  if (storage === undefined) try { storage = globalThis.localStorage; } catch {}
  const key = 'windlover.route-music.v1';
  let automatic = true;
  try { automatic = storage?.getItem(key) !== 'manual'; } catch {}
  let region = null, rotating=0,pendingRegion=null;const history=[music.state.track];
  function nextTrack(){
    const pool=ROUTE_POOLS[region]||ROUTE_POOLS.steppe;
    // The bay keeps its two selections. Elsewhere a local theme opens into
    // a second piece and an answering arrangement before the theme returns.
    if(region?.startsWith('monsoon-')){
      const cycle=pool.slice(0,region==='monsoon-bay'?2:3);
      const id=cycle[(cycle.indexOf(music.state.track)+1)%cycle.length];
      history.push(id);if(history.length>4)history.shift();return id;
    }
    // Establish a regional gallop before the first stretch of quieter music.
    // On a return visit avoid the saved song and let the normal rotation take over.
    if(history.length===1&&pool[0]!==music.state.track){
      history.push(pool[0]);return pool[0];
    }
    const recent=new Set(history.slice(-3).concat(music.state.track));
    let choices=pool.filter(id=>!recent.has(id));
    const lastBrave=brave.has(music.state.track),quietPair=history.length>=2&&history.slice(-2).every(id=>!brave.has(id));
    const balanced=choices.filter(id=>lastBrave?!brave.has(id):quietPair?brave.has(id):true);
    if(balanced.length)choices=balanced;
    const id=choices.length?choices[Math.min(choices.length-1,Math.max(0,Math.floor(random()*choices.length)))]:chooseRouteTrack(region,music.state.track,random);
    history.push(id);if(history.length>4)history.shift();return id;
  }
  const isSampler=id=>Boolean(id?.startsWith('monsoon-'));
  const themes={crossing:'windward-span',bay:'bay-glass',edo:'crows-at-dusk',angkor:'stone-and-rain',khaosan:'khaosan-afterlight',donmueang:'runway-swallow',straits:'straits-tide',kanazawa:'rain-on-lattice',shikoku:'indigo-gorge',inner:'roots-of-the-sky',thai:'river-neon',ryukyu:'vermillion-tide',okinawa:'reef-after-rain',ainu:'birch-lake',hagiang:'karst-eagle'};
  async function sampleChange(boundary=false){
    if(rotating&&!boundary)return false;
    rotating++;const requested=region;
    try{
      let id=boundary?themes[region?.slice(8)]:null;
      if(id===music.state.track){if(pendingRegion===requested)pendingRegion=null;return false;}
      if(!id)id=nextTrack();
      else {history.push(id);if(history.length>4)history.shift();}
      const changed=await music.select(id,{fade:3});
      if(pendingRegion===requested)pendingRegion=null;return changed;
    }finally{rotating--;}
  }
  function enter(next, force = false) {
    if (!next || (!force && region === next)) return Promise.resolve(false);
    const fromSampler=isSampler(region);region=next;
    if(isSampler(next)){
      pendingRegion=next;
      if(!automatic)return Promise.resolve(false);
      if(force||!fromSampler)return sampleChange(true);
      // A stable boundary queues the new scene's theme; tick applies the minimum musical dwell.
      return Promise.resolve(false);
    }
    pendingRegion=null;
    return automatic ? music.select(nextTrack(),{fade:2.4}) : Promise.resolve(false);
  }
  async function tick({active=true,phase='scenic',moving=true}={}){
    if(!automatic||!region||!active||rotating||music.state.status!=='playing')return false;
    const info=music.inspect();
    // An outgoing piece may have reached its rotation age. Never apply that
    // age to its replacement in the fraction of a second before it starts.
    if(info.playingTrack && info.playingTrack!==music.state.track)return false;
    if(isSampler(region)){
      if(!moving)return false;
      const age=info.playingSeconds;
      if(pendingRegion&&age>=14)return sampleChange(true);
      if(!pendingRegion&&age>=38)return sampleChange(false);
      return false;
    }
    if(!['scenic','release'].includes(phase))return false;
    if(!(info.playingSeconds>=Math.max(55,info.duration-.9)))return false;
    rotating++;
    try{return await music.select(nextTrack(),{fade:2.4});}finally{rotating--;}
  }
  function setAutomatic(value) {
    automatic = Boolean(value);
    try { storage?.setItem(key, automatic ? 'auto' : 'manual'); } catch {}
    return automatic && region ? enter(region, true) : Promise.resolve(true);
  }
  return { enter, tick, setAutomatic, get automatic() { return automatic; }, get region() { return region; },get history(){return history.slice();},get pendingRegion(){return pendingRegion;} };
}
