// Sound: recordings (three slots), synthesized effects and music.
const SND = (() => {
  // n = number in the original recording's file name
  const SLOTS = [
    {id:'start', n:0, file:'sounds/start.mp3', name:'תחילת משחק'},
    {id:'bamba300', n:1, file:'sounds/bamba300.mp3', name:'כל 300 במבות'},
    {id:'lose', n:2, file:'sounds/lose.mp3', name:'כשנפסלים'},
    {id:'random', n:3, file:'sounds/random.mp3', name:'ברגעים אקראיים'},
    {id:'km10', n:4, file:'sounds/10000m.mp3', name:'כל 10,000 מטר'},
    {id:'bag', n:5, file:'sounds/bag.mp3', name:'שקית במבה'},
    {id:'cola', n:6, file:'sounds/cola.mp3', name:'פחית קולה'},
    {id:'boots', n:7, file:'sounds/boots.mp3', name:'נעלי כדורגל'},
    {id:'nougat', n:8, file:'sounds/nougat.mp3', name:'במבה נוגט'}];
  let ac, master, music, muted = false, timer, next = 0, step = 0, playing = false;
  // Recordings play through Web Audio: phones refuse <audio> that starts outside a tap.
  // The <audio> element is only the fallback for a page opened straight from disk.
  let cur = null, queue = [];
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) { ac = new AC(); master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination); music = ac.createGain(); music.gain.value = .42; music.connect(master); }
  const decode = (s, ab) => new Promise((ok, no) => ac.decodeAudioData(ab, ok, no)).then(b => { s.buf = b; s.state = 'ok'; });
  async function load(s) {
    s.state = 'loading';
    try {
      let ab; if (s.file.startsWith('data:')) { const b = atob(s.file.split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); ab = u.buffer; }
      else { const r = await fetch(s.file); if (!r.ok) throw 0; ab = await r.arrayBuffer(); }
      if (!s.own) await decode(s, ab);
    } catch (e) { if (s.own) return; const a = new Audio(); a.onloadedmetadata = () => { if (!s.own) { s.el = a; s.state = 'ok'; } }; a.onerror = () => { if (!s.own) s.state = 'none'; }; a.src = s.file; }
  }
  const setOwn = async (s, blob) => { s.own = true; try { await decode(s, await blob.arrayBuffer()); } catch (e) { s.state = 'bad'; } };
  let db;
  try {
    const rq = indexedDB.open('yarin-voices', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('v');
    rq.onsuccess = () => { db = rq.result; for (const s of SLOTS) { const g = db.transaction('v').objectStore('v').get(s.id); g.onsuccess = () => g.result && setOwn(s, g.result); } };
  } catch (e) {}
  SLOTS.forEach(load);
  function pick(id, file) { try { db.transaction('v', 'readwrite').objectStore('v').put(file, id); } catch (e) {} return setOwn(SLOTS.find(x => x.id === id), file); }
  function duck() { if (ac) music.gain.setTargetAtTime(muted ? 0 : cur ? .1 : .42, ac.currentTime, .08); }
  function done(c) { if (cur !== c) return; cur = null; const q = queue.shift(); if (q) go(q); else duck(); }
  function go(id) {
    const s = SLOTS.find(x => x.id === id), c = cur = { id }; SND.log.push(id);
    if (s.buf) { const n = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 1.9; n.buffer = s.buf; n.connect(g); g.connect(master); n.onended = () => done(c); c.stop = () => n.stop(); n.start(); }
    else if (s.el) { s.el.currentTime = 0; s.el.onended = () => done(c); c.stop = () => s.el.pause(); c.el = s.el; s.el.play().catch(() => done(c)); }
    else { done(c); return; }
    duck();
  }
  function stopVoices() { queue = []; const c = cur; cur = null; if (c && c.stop) try { c.stop(); } catch (e) {} duck(); }
  // 'now' cuts in, 'idle' plays only in silence, anything else waits its turn
  function say(id, how) { if (how === 'now' || (how !== 'idle' && cur && cur.id === 'random')) { stopVoices(); go(id); } else if (!cur) go(id); else if (how !== 'idle' && queue.length < 3) queue.push(id); }
  function init() { if (ac && ac.state !== 'running') ac.resume(); }
  function tone(f, t, d, type, v, out, f2) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g); g.connect(out || master); o.start(t); o.stop(t + d + .02);
  }
  let nb;
  function noise(t, d, v, freq, out, type) {
    if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = nb; f.type = type || 'bandpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(f); f.connect(g); g.connect(out || master); s.start(t, Math.random() * .5, d + .02);
  }
  // an original polka-like tune, eight bars of eighth notes (semitones from A3, null = rest)
  const mel = [12,null,15,19,17,15,14,12, 14,null,17,20,19,17,15,14, 15,15,19,24,22,20,19,15, 14,17,20,19,14,11,14,null,
               12,null,15,19,17,15,14,12, 20,null,24,22,20,19,17,15, 19,17,15,14,11,14,17,14, 12,19,15,19,12,null,0,null];
  const bass = [0,7,5,8,0,5,7,0], hz = n => 220 * Math.pow(2, n / 12);
  function tick() {
    if (!playing || !ac) return;
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .2) {
      const i = step % 64, b = bass[i >> 3], m = mel[i];
      if (m !== null) { tone(hz(m), next, .2, 'square', .1, music); tone(hz(m + 12), next, .13, 'triangle', .13, music); }
      if (i % 4 === 0) { tone(hz(b - 24 + (i % 8 ? 7 : 0)), next, .22, 'triangle', .42, music); tone(130, next, .12, 'sine', .5, music, 45); }
      if (i % 4 === 2) { for (const c of [0, 3, 7]) tone(hz(b + c), next, .09, 'sawtooth', .05, music); noise(next, .09, .2, 1800, music); }
      noise(next, .03, .07, 8000, music, 'highpass');
      next += .158; step++;
    }
  }
  const fx = {
    bamba(n) { const t = ac.currentTime; noise(t, .05, .25, 2600); tone(660 * Math.pow(2, (n % 8) / 12), t, .1, 'triangle', .22); },
    jump() { tone(260, ac.currentTime, .2, 'sine', .3, master, 620); },
    roll() { noise(ac.currentTime, .28, .3, 700); },
    lane() { noise(ac.currentTime, .1, .13, 1500); },
    bump() { const t = ac.currentTime; noise(t, .2, .6, 300); tone(150, t, .2, 'square', .2, master, 60); },
    crash() { const t = ac.currentTime; noise(t, .5, .9, 900); for (let i = 0; i < 9; i++) tone(700 + Math.random() * 2400, t + i * .05 * Math.random() * 3, .25, 'square', .07); tone(120, t, .4, 'sine', .7, master, 35); },
    whistle() { const t = ac.currentTime; for (let i = 0; i < 12; i++) tone(i % 2 ? 2350 : 2150, t + i * .035, .05, 'square', .08); },
    siren() { const t = ac.currentTime; for (let i = 0; i < 6; i++) tone(i % 2 ? 620 : 830, t + i * .33, .36, 'triangle', .2); },
    fart() { const t = ac.currentTime, d = .3 + Math.random() * .3; for (let i = 0; i < d / .035; i++) tone(70 + Math.random() * 45, t + i * .035, .05, 'sawtooth', .16); noise(t, d, .12, 240); },
    bell() { const t = ac.currentTime; for (let i = 0; i < 5; i++) { tone(1960, t + i * .13, .22, 'triangle', .2); tone(2940, t + i * .13, .15, 'sine', .1); } },
    bark() { const t = ac.currentTime; for (const d of [0, .22, .5]) { tone(420, t + d, .12, 'sawtooth', .3, master, 170); noise(t + d, .1, .35, 900); } },
    gulp() { const t = ac.currentTime; noise(t, .25, .3, 5000, master, 'highpass'); for (let i = 0; i < 3; i++) tone(190, t + .15 + i * .13, .1, 'sine', .4, master, 340); },
    power() { const t = ac.currentTime; [0, 4, 7, 12].forEach((n, i) => tone(hz(n + 12), t + i * .07, .2, 'square', .13)); }
  };
  return { SLOTS, log: [], init, say, pick, stopVoices,
    fx: (n, a) => { if (ac && ac.state === 'running') fx[n](a); },
    play(on) { playing = on; if (on && !timer) timer = setInterval(tick, 60); },
    mute() { muted = !muted; duck(); return muted; },
    suspend(p) { if (ac) p ? ac.suspend() : ac.resume(); if (cur && cur.el) p ? cur.el.pause() : cur.el.play().catch(() => {}); } };
})();
