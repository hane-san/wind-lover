import { TRACKS, buildScore } from './quiet-score.mjs?v=20261227-islands';
import { buildScore as buildArchiveScore } from './scores.mjs?v=20261022';
export { TRACKS, buildScore };

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const frequency = n => 440 * 2 ** ((n - 69) / 12);
const modulo = (a, b) => ((a % b) + b) % b;
const random = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let n = Math.imul(seed ^ seed >>> 15, 1 | seed); n ^= n + Math.imul(n ^ n >>> 7, 61 | n); return ((n ^ n >>> 14) >>> 0) / 4294967296; };

function envelope(context, at, duration, attack, release, peak, plucked = false) {
  const gain = context.createGain(), end = at + duration + release;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(peak, at + Math.min(attack, duration / 3));
  if (plucked) gain.gain.exponentialRampToValueAtTime(0.00001, end - 0.015);
  else {
    gain.gain.linearRampToValueAtTime(peak * 0.82, Math.max(at + attack, at + duration * 0.74));
    gain.gain.linearRampToValueAtTime(0.00001, end - 0.015);
  }
  gain.gain.linearRampToValueAtTime(0, end);
  return { gain, end };
}

function drum(context, destination, event, at, noise) {
  const kick = event.voice === 'kick', tom = event.voice === 'tom', hat = event.voice === 'hat';
  const env = envelope(context, at, hat ? 0.035 : 0.08, 0.003, hat ? 0.055 : 0.17, event.velocity, true);
  env.gain.connect(destination);
  if (kick || tom) {
    const osc = context.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(tom ? 170 : 145, at);
    osc.frequency.exponentialRampToValueAtTime(tom ? 67 : 43, at + 0.1);
    osc.connect(env.gain); osc.start(at); osc.stop(env.end + 0.01);
  } else {
    const source = context.createBufferSource(), filter = context.createBiquadFilter();
    source.buffer = noise; filter.type = 'highpass'; filter.frequency.value = hat ? 6500 : 1400;
    source.connect(filter); filter.connect(env.gain); source.start(at); source.stop(env.end + 0.01);
    if (!hat) {
      const body = context.createOscillator(), gain = context.createGain();
      body.type = 'triangle'; body.frequency.setValueAtTime(195, at); body.frequency.exponentialRampToValueAtTime(112, at + 0.12);
      gain.gain.value = 0.23; body.connect(gain); gain.connect(env.gain); body.start(at); body.stop(env.end + 0.01);
    }
  }
}

function note(context, destination, event, at, secondsPerBeat) {
  if (['reed','bowed','lute','drone','zither','wood'].includes(event.voice)) return quietNote(context,destination,event,at,secondsPerBeat);
  const pad = event.voice === 'pad', bass = event.voice === 'bass', pluck = ['glass','pluck','keys'].includes(event.voice);
  const duration = event.duration * secondsPerBeat, attack = event.voice==='fiddle'?.054:event.voice==='brass'?.065:event.voice==='horn'?.09:pad ? 0.65 : pluck ? 0.008 : 0.045, release = pad ? 1.6 : bass ? 0.095 : pluck ? 0.75 : 0.35;
  const env = envelope(context, at, duration, attack, release, event.velocity, pluck);
  const filter = context.createBiquadFilter(); filter.type = 'lowpass';
  filter.frequency.value = event.voice==='horn'?1800:pad ? 1600 : bass ? 500 : event.voice === 'pluck' ? 3300 : 6500;
  filter.Q.value = event.voice === 'pluck' ? 0.9 : 0.5;
  filter.connect(env.gain);
  const pan = context.createStereoPanner(); pan.pan.value = event.pan;
  env.gain.connect(pan); pan.connect(destination);
  const hz = frequency(event.midi);
  const oscillator = (type, ratio = 1, level = 1, cents = 0) => {
    const osc = context.createOscillator(), gain = context.createGain();
    osc.type = type; osc.frequency.value = hz * ratio; osc.detune.value = cents;
    gain.gain.value = level; osc.connect(gain); gain.connect(filter);
    osc.start(at); osc.stop(env.end + 0.02); return osc;
  };
  if(event.voice==='fiddle'||event.voice==='brass'){
    const string=event.voice==='fiddle',vibrato=context.createOscillator(),depth=context.createGain();
    vibrato.frequency.value=string?5.15:4.35;
    depth.gain.setValueAtTime(0,at);depth.gain.linearRampToValueAtTime(string?12:4,at+Math.min(.35,duration));
    vibrato.connect(depth);vibrato.start(at);vibrato.stop(env.end+.02);
    filter.frequency.setValueAtTime(780,at);
    filter.frequency.linearRampToValueAtTime(string?3350:2100,at+Math.min(.15,duration));
    filter.frequency.exponentialRampToValueAtTime(1050,env.end);
    for(const [type,ratio,level,cents] of [['triangle',1,.64,-3],['sawtooth',1,string?.25:.16,4],['sine',2,string?.094:.22,-1],['sine',3,.061,2]]){
      const osc=oscillator(type,ratio,level,cents);
      osc.detune.setValueAtTime(cents-(string?24:12),at);osc.detune.linearRampToValueAtTime(cents,at+.051);
      depth.connect(osc.detune);
    }
  }
  else if(event.voice==='horn'){oscillator('triangle',1,.65,-3);oscillator('sawtooth',1,.14,3);oscillator('sine',2,.09);}
  else if (pad) { oscillator('triangle', 1, 0.42, -7); oscillator('triangle', 1, 0.42, 7); oscillator('sine', 2, 0.08); }
  else if (bass) { oscillator('sine', 1, 0.78); oscillator('triangle', 1, 0.22); }
  else if (event.voice === 'keys' || event.voice === 'glass') {
    const carrier = oscillator('sine', 1, 0.8), modulator = context.createOscillator(), depth = context.createGain();
    modulator.type = 'sine'; modulator.frequency.value = hz * (event.voice === 'glass' ? 3.003 : 2.002);
    depth.gain.setValueAtTime(hz * (event.voice === 'glass' ? 0.32 : 0.7), at);
    depth.gain.exponentialRampToValueAtTime(hz * 0.01, at + Math.min(1.1, duration + release));
    modulator.connect(depth); depth.connect(carrier.frequency); modulator.start(at); modulator.stop(env.end + 0.02);
    oscillator('sine', 2, 0.1);
  } else if (event.voice === 'air') {
    const carrier = oscillator('sine', 1, 0.85); oscillator('sine', 2, 0.12);
    const vibrato = context.createOscillator(), depth = context.createGain();
    vibrato.frequency.value = 4.8; depth.gain.value = hz * 0.002;
    vibrato.connect(depth); depth.connect(carrier.frequency); vibrato.start(at); vibrato.stop(env.end + 0.02);
  } else if (event.voice === 'pluck') { oscillator('triangle', 1, 0.72); oscillator('sine', 2, 0.18); oscillator('sine', 3, 0.06); }
  else { oscillator('triangle', 1, 0.75); oscillator('sine', 1, 0.18, 4); oscillator('sine', 2, 0.07); }
}

function quietNote(context,destination,event,at,secondsPerBeat){
  const kind=event.voice,pluck=['lute','zither','wood'].includes(kind),hz=frequency(event.midi);
  const duration=event.duration*secondsPerBeat,release=kind==='wood'?.65:kind==='zither'?1.7:pluck?2:kind==='reed'?1.2:2.4;
  const env=envelope(context,at,duration,kind==='wood'?.008:kind==='zither'?.012:pluck?.018:kind==='reed'?.20:.85,release,event.velocity,pluck);
  const filter=context.createBiquadFilter(),pan=context.createStereoPanner();
  filter.type='lowpass';filter.frequency.value=kind==='drone'?480:kind==='bowed'?1250:kind==='reed'?2200:kind==='zither'?3300:kind==='wood'?3800:2600;filter.Q.value=.45;
  filter.connect(env.gain);env.gain.connect(pan);pan.pan.value=event.pan;pan.connect(destination);
  const harmonics=kind==='zither'?[[1,.64],[2,.24],[3,.08],[4,.03]]:kind==='wood'?[[1,.73],[2.76,.18],[5.4,.045]]:kind==='reed'?[[1,.72],[2,.2],[3,.055]]:kind==='lute'?[[1,.7],[2,.19],[3,.07]]:[[1,.54],[1.002,.32],[2,.075]];
  for(const [ratio,level]of harmonics){
    const osc=context.createOscillator(),gain=context.createGain();osc.type=kind==='bowed'?'triangle':'sine';osc.frequency.value=hz*ratio;gain.gain.value=level;
    osc.connect(gain);gain.connect(filter);osc.start(at);osc.stop(env.end+.02);
    if(kind==='reed'&&ratio===1){const vibrato=context.createOscillator(),depth=context.createGain();vibrato.frequency.value=4.1;depth.gain.value=hz*.0018;vibrato.connect(depth);depth.connect(osc.frequency);vibrato.start(at);vibrato.stop(env.end+.02);}
  }
}

export async function renderTrack(id, { sampleRate = 24000, Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext } = {}) {
  if (!Offline) throw new Error('Offline audio rendering is not supported');
  const score = buildScore(id), frames = Math.round(score.seconds * sampleRate), duration = frames / sampleRate;
  // Render two complete cycles. The second already contains the preceding cycle's delay and note tails.
  const context = new Offline(2, frames * 2 + sampleRate * 3, sampleRate), mix = context.createGain();
  const highpass = context.createBiquadFilter(); highpass.type = 'highpass'; highpass.frequency.value = 28;
  if(score.arrangement==='riding'){
    const warmth=context.createBiquadFilter();warmth.type='lowpass';warmth.frequency.value=2900;warmth.Q.value=.5;
    mix.connect(warmth);warmth.connect(highpass);
  }else mix.connect(highpass);
  highpass.connect(context.destination);
  for (const [time, level, panValue] of [[0.91,0.21,-0.48],[1.63,0.14,0.48]]) {
    const delay = context.createDelay(2), filter = context.createBiquadFilter(), feedback = context.createGain(), wet = context.createGain(), pan = context.createStereoPanner();
    delay.delayTime.value = time; filter.type = 'lowpass'; filter.frequency.value = 1800;
    feedback.gain.value = 0.24; wet.gain.value = level; pan.pan.value = panValue;
    mix.connect(delay); delay.connect(filter); filter.connect(feedback); feedback.connect(delay); filter.connect(wet); wet.connect(pan); pan.connect(highpass);
  }
  const noise = context.createBuffer(1, sampleRate, sampleRate), rnd = random(703);
  const data = noise.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = rnd() * 2 - 1;
  for (let cycle = 0; cycle < 3; cycle++) for (const event of score.events) {
    const at = cycle * duration + event.beat * 60 / score.bpm;
    if (at >= duration * 2 + 2.8) continue;
    if (['kick','snare','hat','tom'].includes(event.voice)) drum(context, mix, event, at, noise);
    else note(context, mix, event, at, 60 / score.bpm);
  }
  const rendered = await context.startRendering(), buffer = context.createBuffer(2, frames, sampleRate);
  let peak = 0, energy = 0;
  for (let channel = 0; channel < 2; channel++) {
    const out = buffer.getChannelData(channel), source = rendered.getChannelData(channel);
    out.set(source.subarray(frames, frames * 2));
    for (const value of out) { peak = Math.max(peak, Math.abs(value)); energy += value * value; }
  }
  const rms = Math.sqrt(energy / (frames * 2)), gain = Math.min(0.65 / Math.max(0.0001, peak), 0.075 / Math.max(0.0001, rms));
  for (let channel = 0; channel < 2; channel++) {
    const out = buffer.getChannelData(channel); for (let i = 0; i < out.length; i++) out[i] *= gain;
  }
  alignLoopSeam(buffer);
  return { id, buffer, score, peak: peak * gain, rms: rms * gain, bytes: frames * 2 * 4 };
}

export function alignLoopSeam(buffer) {
  // Codec windowing can leave a tiny DC mismatch at the join. Distribute only that error
  // over 8 ms either side; never fade the loop to silence or change its musical length.
  const span = Math.min(Math.round(buffer.sampleRate * 0.008), Math.floor(buffer.length / 4));
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel), last = data.length - 1;
    const slope = ((data[1] - data[0]) + (data[last] - data[last - 1])) / 2;
    const error = data[0] - data[last] - slope;
    if (Math.abs(error) > 0.08) throw new Error('Music asset has a discontinuous loop');
    for (let i = 0; i < span; i++) {
      const t = i / (span - 1), weight = 1 - 3 * t * t + 2 * t * t * t;
      data[i] -= error * 0.5 * weight; data[last - i] += error * 0.5 * weight;
    }
  }
  return buffer;
}

export async function loadTrackAssets(id, context) {
  // Original recordings remain available to the archive audit and development tools.
  const score = buildArchiveScore(id);
  let lastError;
  // Vorbis has a defined sample length. PCM WAV is the fallback for browsers without an Ogg decoder.
  for (const extension of ['ogg','wav']) {
    try {
      const response = await fetch(new URL('../assets/music/' + id + '.' + extension, import.meta.url));
      if (!response.ok) throw new Error('Music asset unavailable: ' + response.status);
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      const expected = score.seconds, error = Math.abs(buffer.duration - expected);
      if (error > 0.02) throw new Error('Unexpected music loop length');
      alignLoopSeam(buffer);
      return { id, buffer, score, bytes: buffer.length * buffer.numberOfChannels * 4 };
    } catch (error) { lastError = error; }
  }
  throw lastError;
}

export async function loadQuietTrack(id, context, signal) {
  const score=buildScore(id);
  try {
    const response=await fetch(new URL('../assets/music/quiet/'+id+'.ogg',import.meta.url),{signal});
    if(!response.ok)throw new Error('Quiet recording unavailable: '+response.status);
    const buffer=await context.decodeAudioData(await response.arrayBuffer());
    if(Math.abs(buffer.duration-score.seconds)>.02)throw new Error('Unexpected quiet loop length');
    alignLoopSeam(buffer);
    return {id,buffer,score,bytes:buffer.length*buffer.numberOfChannels*4};
  } catch (error) {
    if(signal?.aborted)throw error;
    // Browsers without Vorbis can render the identical score once, then use the same loop path.
    return renderTrack(id);
  }
}

// The continuous audio clock owns playback. Drawing, chunk builds and timer jitter never schedule notes.
export function createJourneyMusic(options = {}) {
  let storage = options.storage; if (storage === undefined) try { storage = globalThis.localStorage; } catch {}
  const prefix = options.keyPrefix || 'windlover.journey-music.v1';
  const read = (key, fallback) => { try { const value = storage?.getItem(prefix + '.' + key); return value === null || value === undefined ? fallback : JSON.parse(value); } catch { return fallback; } };
  const save = (key, value) => { try { storage?.setItem(prefix + '.' + key, JSON.stringify(value)); } catch {} };
  let enabled = read('enabled', true) === true, selected = read('track', TRACKS[0].id), volume = read('volume', 0.6);
  if (!TRACKS.some(t => t.id === selected)) selected = TRACKS[0].id;
  if (typeof volume !== 'number' || !Number.isFinite(volume)) volume = 0.6;
  volume = clamp(volume, 0, 1);
  let context = options.context || null, ownContext = !context, master = null, disposed = false, epoch = 0;
  let active = null, resumeOffset = 0, offsetTrack = null, status = 'off', lastError = null, hidden = !!globalThis.document?.hidden;
  let renderChain = Promise.resolve(), request = null, requestedPlayback = false;
  const cache = new Map(), pending = new Map(), allVoices = new Set();
  const state = () => ({ enabled, track: selected, title: TRACKS.find(t => t.id === selected).title, volume, status, error: lastError, cachedBytes: [...cache.values()].reduce((n,t) => n + t.bytes, 0) });
  const notify = () => { try { options.onChange?.(state()); } catch {} };
  const fail = error => { lastError = String(error?.message || error); status = 'unavailable'; notify(); return false; };
  function ensureContext() {
    if (!context && options.getContext) {
      context = options.getContext();
      if (context) ownContext = false;
    }
    if (!context || context.state === 'closed') {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) throw new Error('Audio is not supported');
      context = new Audio(); ownContext = true; master = null;
    }
    if (!master) {
      master = context.createGain(); master.gain.value = volume * 0.7;
      const limiter = context.createDynamicsCompressor(); limiter.threshold.value = -8; limiter.knee.value = 6; limiter.ratio.value = 4;
      master.connect(limiter); limiter.connect(options.getDestination?.() || options.destination || context.destination);
    }
    return context;
  }
  // A gesture may resume the audio clock without starting the saved song.
  // The destination event is the sole owner of the departure selection.
  async function resume() {
    if (disposed || !enabled || hidden) return;
    const audio = ensureContext();
    if (audio.state !== 'running') await audio.resume();
  }
  function cancelRequest() {
    epoch++;
    request?.controller.abort();
    request = null;
  }
  function finish(voice) {
    if (!allVoices.delete(voice)) return;
    voice.source.onended = null;
    voice.source.disconnect();
    voice.gain.disconnect();
    voice.resolve();
  }
  // Keep the exact envelope for platforms without cancelAndHoldAtTime.
  function hold(voice, now) {
    const param = voice.gain.gain;
    let [start, level] = voice.points[0];
    if (now < start) level = 0;
    else for (const [end, value] of voice.points.slice(1)) {
      if (now < end) { level += (value-level)*(now-start)/(end-start); break; }
      start = end; level = value;
    }
    if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
    else { param.cancelScheduledValues(now); param.setValueAtTime(level, now); }
    voice.points = [[now, level]];
    return level;
  }
  function fadeTo(voice, time, gain) {
    voice.gain.gain.linearRampToValueAtTime(gain, time);
    voice.points.push([time, gain]);
  }
  function retire(voice, now, end) {
    const level = hold(voice, now);
    if (end-now > .1) fadeTo(voice, end-.055, level*.48);
    fadeTo(voice, end, 0);
    voice.source.stop(end);
    voice.stopAt = end;
  }
  function stop() {
    cancelRequest();
    if (active) {
      resumeOffset = modulo(Math.max(0,context.currentTime-active.started)+active.offset,active.track.buffer.duration);
      offsetTrack = active.track.id;
    }
    for (const voice of allVoices) {
      const now = context.currentTime;
      if (voice.started >= now || context.state !== 'running') {
        voice.source.stop(now);
        finish(voice);
      } else if (!(voice.stopAt <= now+.09)) retire(voice, now, now+.09);
    }
    active = null;
  }
  async function prepare(id, signal) {
    if (cache.has(id)) return cache.get(id);
    // Serialise decode and offline synthesis. Wait for a fading buffer to be
    // released before allocating another one, even after a quick OFF/ON.
    const job = renderChain.then(async () => {
      if (signal.aborted) return null;
      for (const key of cache.keys()) if (key !== active?.track.id) cache.delete(key);
      const track = await (options.loadTrack || loadQuietTrack)(id, context, signal);
      if (!signal.aborted) cache.set(id, track);
      return track;
    });
    pending.set(id, job); renderChain = job.catch(() => {});
    try { return await job; }
    finally { if (pending.get(id) === job) pending.delete(id); }
  }
  function activate(track, fade) {
    // Schedule both halves on the same audio clock. Only one melody is
    // audible at a time. Even a stalled animation frame cannot open a gap.
    const now = context.currentTime, previous = active;
    const out = previous ? Math.min(.62,fade*.33) : 0;
    const start = now+.02+out;
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = track.buffer; source.loop = true; source.loopStart = 0; source.loopEnd = track.buffer.duration;
    source.connect(gain); gain.connect(master); gain.gain.value = 0;
    const offset = offsetTrack === track.id ? resumeOffset : 0;
    const voice = { source, gain, track, started:start, offset, points:[[start,0]], fade };
    voice.ended = new Promise(resolve => { voice.resolve = resolve; });
    source.onended = () => finish(voice);
    gain.gain.setValueAtTime(0, start);
    fadeTo(voice, start+.055, .52);
    fadeTo(voice, start+fade-out, 1);
    source.start(start, offset);
    allVoices.add(voice);
    if (previous) retire(previous, now, start);
    active = voice; offsetTrack = null; resumeOffset = 0;
    lastError = null; status = 'playing'; notify();
    return true;
  }
  async function unlock(fade=.9) {
    if (disposed || !enabled) return false;
    requestedPlayback = true;
    if (hidden) return false;
    if (request?.id === selected) return request.job;
    cancelRequest();
    const id = selected, token = epoch, controller = new AbortController();
    const job = (async () => {
      try {
        await resume();
        if (token !== epoch) return false;
        if (active?.track.id === id) { status = 'playing'; lastError = null; notify(); return true; }
        status = active ? 'switching' : 'preparing'; lastError = null; notify();
        for (const voice of allVoices) if (voice !== active) {
          await voice.ended;
          if (token !== epoch) return false;
        }
        const track = await prepare(id, controller.signal);
        if (token !== epoch || !track) return false;
        return activate(track, fade);
      } catch (error) { return token === epoch ? fail(error) : false; }
      finally { if (request?.token === token) request = null; }
    })();
    request = { id, token, controller, job };
    return job;
  }
  function setEnabled(value) {
    if (disposed) return Promise.resolve(false);
    enabled = Boolean(value); save('enabled', enabled);
    if (enabled) return unlock();
    stop(); status = 'off'; notify(); return Promise.resolve(true);
  }
  function select(id,{fade=.9}={}) {
    if (!TRACKS.some(t => t.id === id)) throw new RangeError('Unknown Wind Lover composition: ' + id);
    if (disposed) return Promise.resolve(false);
    if (selected !== id) { selected = id; save('track', id); }
    notify(); return enabled ? unlock(clamp(fade,.3,3)) : Promise.resolve(true);
  }
  function setVolume(value) {
    if (!Number.isFinite(Number(value))) return volume;
    volume = clamp(Number(value), 0, 1); save('volume', volume);
    if (master && context) master.gain.setTargetAtTime(volume * 0.7, context.currentTime, 0.035);
    notify(); return volume;
  }
  const visibility = event => {
    const background = event.type === 'pagehide' || Boolean(globalThis.document?.hidden);
    if (background === hidden || disposed) return;
    hidden = background;
    if (!requestedPlayback) return;
    if (hidden) { stop(); status = enabled ? 'paused' : 'off'; notify(); }
    else if (enabled) unlock();
  };
  globalThis.document?.addEventListener('visibilitychange', visibility);
  globalThis.addEventListener?.('pagehide', visibility);
  globalThis.addEventListener?.('pageshow', visibility);
  async function dispose() {
    if (disposed) return;
    stop(); disposed = true; cache.clear(); globalThis.document?.removeEventListener('visibilitychange', visibility);
    globalThis.removeEventListener?.('pagehide', visibility);
    globalThis.removeEventListener?.('pageshow', visibility);
    if (context?.state !== 'running') for (const voice of allVoices) finish(voice);
    if (context && ownContext) { await new Promise(resolve => setTimeout(resolve, 250)); await context.close().catch(() => {}); }
    else if (master) setTimeout(() => master.disconnect(), 250);
  }
  function inspect() {
    const now = context?.currentTime || 0;
    // A source scheduled for later does not count towards musical dwell.
    const playing = [...allVoices].find(v => v.started <= now && !(v.stopAt <= now));
    return {
      voices: allVoices.size, playingTrack: playing?.track.id || null,
      playingSeconds: playing ? now - playing.started + playing.offset : 0,
      duration: playing?.track.buffer.duration || 0, fadeSeconds: active?.fade || 0,
      cached: [...cache.keys()], pending: [...pending.keys()], contextState: context?.state || 'none', ownContext
    };
  }
  return { resume, unlock, setEnabled, select, setVolume, dispose, inspect, get state() { return state(); } };
}
