{
const $ = id => document.getElementById(id), LX = 2.3, LOOK = 165, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), ease = t => t * t * (3 - 2 * t);

// ---------- renderer and light ----------
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
let ratio = Math.min(devicePixelRatio || 1, 2);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 420);
scene.fog = new THREE.Fog(col(0xcfe3ea), 70, 165);
const hemi = new THREE.HemisphereLight(col(0xcfe8ff), col(0xc9a982), .78); scene.add(hemi);
const sun = new THREE.DirectionalLight(col(0xffe6bd), 1.75); sun.position.set(-9, 24, 13); sun.target.position.set(0, 0, -12); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 26, bottom: -26, near: 1, far: 75 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio(ratio); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < .8 ? 70 : 56; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- police dog ----------
function makeDog() {
  const root = grp(), body = grp(root, 0, .55, 0), T = 0xb9783f, K = 0x2a1c16, D = { root, legs: [] };
  body.add(new Kit().ball(.21, T, 0, 0, .18, .95, 1.05, 1.5).ball(.18, T, 0, .01, -.24, .95, 1, 1.5).ball(.2, K, 0, .09, -.04, .92, .75, 2.2)
    .box(.4, .17, .34, 0x1d2c52, 0, .06, .1).box(.41, .05, .35, 0xe9eef5, 0, .06, .1).cyl(.15, .15, .05, 0xd8232a, 0, .16, .42, 1, 0, 0).mesh());
  D.body = body; D.head = grp(body, 0, .25, .5);
  const h = new Kit().ball(.17, T, 0, .05, 0, .95, .95, 1.05).ball(.16, K, 0, .1, -.05, .95, .8, 1).ball(.095, K, 0, -.01, .18, .85, .75, 1.6).ball(.036, 0x0b0808, 0, .03, .33).ball(.05, 0xee7d84, 0, -.09, .22, .8, .35, 1.5);
  for (const s of [-1, 1]) h.add(new THREE.ConeGeometry(.07, .2, 8), K, s * .1, .25, -.03, -.1, 0, s * -.18).ball(.035, 0xffffff, s * .075, .09, .135).ball(.022, 0x120a06, s * .078, .09, .163);
  D.head.add(h.mesh());
  for (const [x, z] of [[-.11, .32], [.11, .32], [-.11, -.38], [.11, -.38]]) { const l = grp(body, x, -.08, z); l.add(new Kit().add(capsule(.07, .045, .36), T).ball(.062, K, 0, -.42, .03, 1, .7, 1.4).mesh()); D.legs.push(l); }
  D.tail = grp(body, 0, .08, -.5); D.tail.add(new Kit().add(capsule(.06, .035, .36), K).mesh());
  D.run = p => { const s = Math.sin(p), c = Math.cos(p); D.legs[0].rotation.x = s * .95; D.legs[1].rotation.x = Math.sin(p + .5) * .95; D.legs[2].rotation.x = -s * .95; D.legs[3].rotation.x = -Math.sin(p + .5) * .95; body.position.y = .55 + Math.abs(c) * .13; body.rotation.x = s * .13; D.head.rotation.x = -s * .15; D.tail.rotation.x = 2 + c * .3; };
  D.happy = t => { body.position.y = .55 + Math.abs(Math.sin(t * 7)) * .07; body.rotation.x = -.12; D.head.rotation.set(-.3, 0, Math.sin(t * 3) * .25); D.tail.rotation.set(2.3, 0, Math.sin(t * 20) * .7); for (const l of D.legs) l.rotation.x = .1; };
  return D;
}

// ---------- static scene ----------
buildPrefabs(); extendPrefabs();
const road = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 240, 8, 90), std({ map: roadTex(), roughness: .82 }));
const ROADL = 8; road.material.map.wrapT = THREE.RepeatWrapping; road.material.map.repeat.set(1, 240 / ROADL);
road.rotation.x = -PI / 2; road.position.z = -70; road.receiveShadow = true; road.frustumCulled = false; scene.add(road);
const walks = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 240, 3, 90), std({ map: walkTex(), roughness: .95 })); m.material.map.wrapS = m.material.map.wrapT = THREE.RepeatWrapping; m.material.map.repeat.set(2, 80); m.rotation.x = -PI / 2; m.position.set(s * 6.75, .14, -70); m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  const c = new THREE.Mesh(new THREE.BoxGeometry(.24, .16, 240, 1, 1, 90), std({ color: col(0xe6ddcb) })); c.position.set(s * 3.78, .08, -70); c.receiveShadow = true; c.frustumCulled = false; scene.add(c); return m; });
const pal = PRE_palace(); function PRE_palace() { const p = palace(); p.position.set(0, 7, -205); p.scale.setScalar(.5); p.frustumCulled = false; scene.add(p); return p; }

const weather = makeWeather(scene, hemi, sun, road, walks, pal);
const hero = grp(scene), boy = makePerson('boy'); let cart = makeCart(); hero.add(boy.root, cart);
let goldCart = makeCart(); hero.add(goldCart); goldCart.visible = false;
const FLY = 6.3, heldBag = bag(), heldCan = can(); heldBag.scale.setScalar(1.25); heldBag.position.set(-.05, -.32, .14); heldBag.rotation.x = .3; boy.elR.add(heldBag); heldCan.scale.setScalar(.75); heldCan.position.set(0, -.25, .07); boy.elR.add(heldCan);
const DUR = { fly: 9, boots: 12, magnet: 10, nougat: 12, shield: 15, x2: 10 };
const dur = k => DUR[k] + 3 * (SAVE.up[k] || 0);
let cartId = 'none'; function wear(eq) { dress(boy, eq); if (eq.cart !== cartId) { cartId = eq.cart; const p = (CARTS.find(c => c.id === cartId) || CARTS[0]).p, v = cart.visible; hero.remove(cart, goldCart); cart = makeCart(p); goldCart = makeCart(p); cart.visible = v; goldCart.visible = false; hero.add(cart, goldCart); } }
const POWER = { cola: ['fly', 'קולה! פוווף!'], boots: ['boots', 'נעלי כדורגל!'], bag: ['magnet', 'שקית במבה!'], nougat: ['nougat', 'במבה נוגט!'], cart: ['shield', 'העגלה של ירין!'], x2: ['x2', 'ניקוד כפול!'] };
const cops = [makePerson('cop'), makePerson('cop')]; cops[1].root.scale.set(1.08, 1.34, 1.08); for (const c of cops) scene.add(c.root);
const dogs = [makeDog(), makeDog()]; for (const d of dogs) scene.add(d.root);
const car = policeCar(); scene.add(car);
const boss = commander(); boss.visible = false; scene.add(boss);
const star = new Kit(); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; star.add(new THREE.OctahedronGeometry(.07), 0xffd633, Math.sin(a) * .5, 0, Math.cos(a) * .5); } const stars = star.mesh(MAT.glow, false); scene.add(stars);

// particles
const PN = 160, pts = Array.from({ length: PN }, () => ({ l: 0 })), pm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.6, 1), std({ roughness: .5 }), PN); pm.frustumCulled = false; pm.castShadow = true; scene.add(pm);
for (let i = 0; i < PN; i++) pm.setColorAt(i, col(0xffffff)); let pi = 0; const M4 = new THREE.Object3D();
function burst(x, y, z, n, cols, sp, size, life = .9) { for (let i = 0; i < n; i++) { const p = pts[pi = (pi + 1) % PN]; Object.assign(p, { x, y, z, vx: rnd(-1, 1) * sp, vy: rnd(.2, 1.3) * sp, vz: rnd(-1, .6) * sp, l: life * rnd(.6, 1.2), s: size * rnd(.5, 1.3), r: rnd(0, 6) }); p.m = p.l; pm.setColorAt(pi, col(pickOf(cols))); } pm.instanceColor.needsUpdate = true; }
// flying wreckage
let wreck = [];
function shatter(src, x, y, z, v) {
  const parts = [...src.bits, ...src.wheels, ...src.goods], nb = src.bits.length;
  parts.forEach((m, i) => { const c = m.clone(), g = grp(scene, x, y, z); if (i >= nb) { m.getWorldPosition(g.position); c.position.set(0, 0, 0); } else { const h = i % 2 ? .3 : .68; c.position.y -= h; g.position.y = y + h; }
    g.add(c); g.rotation.y = PI; wreck.push({ g, r: i >= nb ? .09 : i < 2 ? .2 : .03, vx: rnd(-3.4, 3.4), vy: rnd(3, 6.5), vz: -v * rnd(.2, .9), wx: rnd(-9, 9), wz: rnd(-9, 9), l: 9 }); });
  burst(x, y + .6, z, 40, [0xe0a045, 0xbfeee6, 0xffffff, 0xf7b544], 5.5, .07);
}

// ---------- world ----------
let items = [], S = {}, state = 'menu', T = 0, best = 0, clock = 0;
try { best = +localStorage.getItem('yarin-best') || 0; } catch (e) {}
function put(pre, s, x, o = {}) { const m = pre.clone(); m.position.set(x, o.y || 0, 0); if (o.ry) m.rotation.y = o.ry; scene.add(m); const it = Object.assign({ m, s, s1: s, x }, o); m.position.z = S.dist - s; items.push(it); return it; }
function drop(it) { scene.remove(it.m); it.dead = true; }
const coinG = new THREE.Group(); coinG.add(new THREE.Mesh(puffGeo, puffMat)); coinG.children[0].castShadow = true;
const coin = (s, x, y) => { const c = put(coinG, s, x, { y, t: 'coin', ph: s * .35 }); if (S.nougat > 0) c.m.children[0].geometry = nougatGeo; return c; };
const skin = n => { for (const o of items) if (o.t === 'coin') o.m.children[0].geometry = n ? nougatGeo : puffGeo; $('puffIcon').setAttribute('fill', n ? '#7a3d18' : '#f3b04a'); };
let lastH = -1;
function street() {
  const end = S.dist + LOOK + 15;
  for (const sd of [-1, 1]) while (S.side[sd] < end) {
    const s = S.side[sd];
    if (sd > 0 && s >= S.nextCastle) { put(PRE.castle, s + 20, 9.2, { ry: -PI / 2, s1: s + 42 }); S.side[sd] += 40.2; S.nextCastle = s + 420; }
    else { let i; do i = Math.random() * PRE.houses.length | 0; while (i === lastH); lastH = i; put(PRE.houses[i], s + 5, sd * 9.2, { ry: -sd * PI / 2, s1: s + 11 }); S.side[sd] += 10; }
  }
  while (S.fur < end) {
    const s = S.fur; S.fur += 7;
    if (S.furN % 2 === 0) for (const sd of [-1, 1]) put(PRE.lamp, s, sd * 4.35, { y: .14 });
    else for (const sd of [-1, 1]) {
      if (Math.abs(s - 11) < 6 && sd < 0) continue;
      const r = Math.random();
      if (r < .3) put(PRE.tree, s, sd * 5.3, { y: .14, ry: r * 20 }); else if (r < .56) { put(PRE.cafe, s - 1.5, sd * 6.7, { y: .14 }); put(PRE.cafe, s + 1.6, sd * 6.7, { y: .14, ry: 1 }); } else if (r < .74) put(pickOf(PRE.flags), s, sd * 4.7, { y: .14, ry: sd > 0 ? PI : 0 });
      else if (r < .9) for (let i = 0; i < 4; i++) { const g = grp(), b = PRE.pigeon.clone(); g.add(b); const w = [1, -1].map(q => { const h = grp(g, q * .04, .2, 0); h.scale.x = q; h.add(PRE.wing.clone()); h.visible = false; return h; }); const it = put(grp(), s + rnd(-1.5, 1.5), sd * rnd(4.6, 6), { y: .14, t: 'bird', sd, ph: rnd(0, 9), dx: rnd(-2.4, 2.4), dz: rnd(1, 10) }); it.m.add(g); it.m.rotation.y = rnd(0, 6); it.w = w; }
      else if (s > 60) put(PRE.mermaid, s, sd * 6.3, { y: .14, ry: -sd * .7 });
    }
    if (s > -8) for (const sd of [-1, 1]) if (Math.random() < .32 && !(sd < 0 && Math.abs(s - 8) < 8)) { const sel = Math.random() < .2, x = sd * rnd(7.3, 8.3), m = sel ? PRE.seller : pickOf(PEOPLE), w = !sel && Math.random() < .6, d = pickOf([-1, 1]); const it = put(m, s + 3.5, x, { y: .14, t: 'folk', walk: w ? d * rnd(.7, 1.2) : 0, sd, ph: rnd(0, 9), ry: w ? (d > 0 ? PI : 0) : -sd * rnd(.3, 1.4) }); it.legs = it.m.children.slice(1); }
    if (S.furN % 4 === 0) put(PRE.garland, s, 0, { y: .14 }); if (S.furN % 4 === 2) put(PRE.xtree, s + 3.4, pickOf([-1, 1]) * 5.1, { y: .14 });
    S.furN++;
  }
}
function obstacles() {
  while (S.next < S.dist + LOOK - 10) {
    const s = S.next;
    if (s >= S.bossAt) { // an empty stretch for the chase with the commander
      S.arena.push({ from: s - 12, to: s + 300 }); S.bossAt += 2000; S.res = null; S.path = 0; for (let z = 30; z < 290; z += 62) { const l = pickOf([-1, 0, 1]); for (let i = 0; i < 8; i++) coin(s + z + i * 1.55, l * LX, .7); }
      for (const l of [-1, 0, 1]) S.busy[l] = s + 300; S.next = s + 330; S.gap = 26; continue;
    }
    const hard = clamp(s / 900, 0, 1), prev = S.path, held = S.res ? S.res.l : 9;
    const opts = [-1, 0, 1].filter(l => l !== held && Math.abs(l - prev) <= 1 && S.busy[l] < s - 15); const p = S.path = Math.random() < .6 && opts.length ? pickOf(opts) : prev;
    // obstacle on the path itself is always beatable by a jump or a roll
    const r = Math.random(), act = r < .34 ? 'low' : r < .58 ? 'high' : null;
    if (act) ob(act, p, s);
    // an oncoming tram needs a lane that was kept empty for two rows before it
    if (S.res && --S.res.n < 0) { const l = S.res.l, n = Math.random() * 3 | 0, L = PRE.trams[n].len, t = put(PRE.trams[n], s, l * LX, { t: 'tram', lane: l, s1: s + L, mv: 1 }); t.m.add(PRE.beam.clone()); S.busy[l] = s + L; S.res = null; }
    else if (!S.res && s > 110 && Math.random() < .34) { const free = [-1, 0, 1].filter(l => l !== p && l !== prev && S.busy[l] <= s - 2); if (free.length) S.res = { l: pickOf(free), n: 2 }; }
    const keep = S.res ? S.res.l : 9;
    for (const l of [-1, 0, 1]) { if (l === p || l === keep || S.busy[l] > s - 1) continue; const q = Math.random();
      if (q < .34 + hard * .14) { const n = Math.random() * 3 | 0, L = PRE.trams[n].len, ramp = Math.random() < .5 && S.busy[l] < s - 9; put(PRE.trams[n], s, l * LX, { t: 'tram', lane: l, s1: s + L, ramp }); if (ramp) put(PRE.ramp, s, l * LX, { s1: s + 1 }); S.busy[l] = s + L;
        if (ramp) { for (let i = 0; i < 4; i++) coin(s - 4.4 + i * 1.3, l * LX, .6 + (i + .5) / 4 * TRAM_H); for (let z = 1.5; z < L - 1; z += 1.5) coin(s + z, l * LX, TRAM_H + .7); } }
      else if (q < .6) ob('block', l, s); else if (q < .74) ob('low', l, s); else if (q < .86) ob('high', l, s); }
    // trail of bambas along the safe path
    const g = S.gap; for (let z = -g + 3; z < 3; z += 1.55) { const k = clamp((z + g - 3) / 7, 0, 1), d = Math.abs(z); coin(s + z, lerp(prev, p, ease(k)) * LX, act === 'low' && d < 3.4 ? .7 + 1.35 * (1 - (d / 3.4) ** 2) : .7); }
    if (--S.pow <= 0) { S.pow = 4 + Math.random() * 3 | 0; if (!S.deck.length) S.deck = Object.keys(POWER).sort(() => Math.random() - .5); const kind = S.deck.pop(); put(PRE[kind], s + 7, p * LX, { t: 'pow', kind, y: 1 }); }
    S.gap = lerp(21, 29, hard) + rnd(0, 4); S.next += S.gap;
  }
}
function ob(t, l, s) { const pre = t === 'low' ? pickOf([PRE.low1, PRE.low1, PRE.low2]) : t === 'high' ? pickOf(PRE.high) : pickOf(PRE.block); put(pre, s, l * LX, { t, lane: l }); S.busy[l] = Math.max(S.busy[l], s + 1); }

function reset() {
  for (const i of items) scene.remove(i.m); for (const w of wreck) scene.remove(w.g); items = []; wreck = []; boss.visible = false; weather.set('day', true);
  S = { dist: 0, side: { '-1': -48, 1: -48 }, nextCastle: 0, fur: -40, furN: 0, next: 46, gap: 24, busy: { '-1': 0, 0: 0, 1: 0 }, path: 0, pow: 3, lane: 0, from: 0, x: 0, y: 0, vy: 0, air: false, roll: 0, speed: 11.5, ph: 0, bam: 0, score: 0, chase: 5, gap2: 4.5, inv: 0, magnet: 0, shield: 0, x2: 0, fly: 0, boots: 0, nougat: 0, trip: 0, deck: [], res: null, bossAt: 2000, arena: [], paid: 0, saved: false, settled: false, wx: 0, wxs: ['night', 'snow', 'rain'].sort(() => Math.random() - .5), cheer: 0, chat: rnd(14, 26), km: 0 }; skin(false); boy.boots(false); heldBag.visible = heldCan.visible = false;
  street(); put(PRE.column, 11, -6.4, { y: .14 }); pm.count = PN; for (const p of pts) p.l = 0;
  hero.position.set(0, 0, 0); hero.rotation.set(0, PI, 0); boy.root.position.set(0, 0, 0); boy.root.rotation.set(0, 0, 0); boy.root.visible = true; boy.face('smile'); cart.visible = goldCart.visible = false; stars.visible = false; car.visible = false; for (const c of cops) c.root.visible = false; for (const d of dogs) d.root.visible = false;
}
const show = (id, on) => $(id).hidden = !on;
const view = { a: 0, r: 8, h: 3, x: 0, y: 1.2, z: -4 }; let shake = 0;
const portrait = () => cam.aspect < .8;
function toMenu() { settle(); reset(); hide(); show('rescue', 0); wear(SAVE.eq); window.UI && UI.menu(); $('toast').classList.remove('on'); state = 'menu'; T = 0; show('menu', 1); show('hud', 0); show('over', 0); show('bPause', 0); show('bRec', 1); Object.assign(view, { a: 0, r: 7.5, h: 2.3, x: 0, y: 1.25, z: -3.5 }); SND.stopVoices(); }
function start() { wear(SAVE.eq); SND.init(); SND.play(true); SND.say('start', 'now'); show('menu', 0); show('bRec', 0); show('bank', 0); state = 'cut'; T = 0; cut = { x: hero.position.x, z: hero.position.z, r: hero.rotation.y, broke: 0, cop: 0 }; cut.r = Math.atan2(Math.sin(cut.r), Math.cos(cut.r)); if (cut.r < 0) cut.r += 2 * PI; }
function run() { show('bank', 0); state = 'run'; T = 0; show('hud', 1); show('bPause', 1); show('over', 0); show('bRec', 0); hide(); boy.face('smile'); boy.root.position.set(0, 0, 0); boy.root.rotation.set(0, 0, 0); hero.position.set(0, 0, 0); hero.rotation.set(0, PI, 0); cart.visible = false; for (const c of cops) c.root.visible = true; for (const d of dogs) d.root.visible = true; }
function again() { settle(); reset(); wear(SAVE.eq); show('rescue', 0); show('menu', 0); SND.init(); SND.play(true); SND.say('start', 'now'); run(); SND.fx('whistle'); Object.assign(view, { a: 0, r: 7, h: 3.6, x: 0, y: 1.4, z: -3 }); }
let cut;
const V = new THREE.Vector3();
function bubble(id, text, o, y) { const e = $(id); e.hidden = false; if (e.textContent !== text) e.textContent = text; o.getWorldPosition(V); V.y += y; V.project(cam); const w = e.offsetWidth, h = e.offsetHeight; e.style.transform = `translate(${clamp((V.x + 1) / 2 * innerWidth - w / 2, 8, Math.max(8, innerWidth - w - 8))}px,${clamp((1 - V.y) / 2 * innerHeight - h, 70, innerHeight - h - 20)}px)`; }
const hide = () => { $('say1').hidden = $('say2').hidden = true; };
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }

function menuStep(dt) {
  // wild figure-eight with the cart, wheelies and spins
  const a = T * 1.25, w = portrait() ? 1.35 : 2.5, x = Math.sin(a) * w, z = -3.3 + Math.sin(a * 2) * 1.35, a2 = a + .03, dx = Math.sin(a2) * w - x, dz = Math.sin(a2 * 2) * 1.35 - Math.sin(a * 2) * 1.35;
  const c = T % 7.5, spin = c > 4.6 && c < 5.8 ? ease((c - 4.6) / 1.2) * PI * 4 : 0, wheel = c > 1.6 && c < 3 ? Math.sin((c - 1.6) / 1.4 * PI) : 0;
  hero.position.set(x, 0, z); hero.rotation.y = Math.atan2(dx, dz) + spin; hero.rotation.x = -wheel * .42; hero.rotation.z = Math.sin(a) * .1; cart.visible = true;
  boy.push(T, spin || wheel > .15 ? 2 : 1, T * 13); boy.root.position.set(0, 0, -.5); cart.position.z = .24; for (const q of cart.wheels) q.rotation.x += dt * 16; boy.face(T % 3.1 < .12 ? 'blink' : 'smile');
  if (Math.random() < dt * 14) burst(x, .06, z, 1, [0xd9cbb4, 0xffffff], .8, .07, .4);
}
function cutStep(dt) {
  const B = .95;
  if (T < B) { // he races off and does not look where he is going
    const k = T / B, e = k * k; hero.position.set(lerp(cut.x, 0, ease(k)), 0, lerp(cut.z, 0, 0) + Math.sin(k * PI) * .6 - e * 1.2); hero.rotation.set(-Math.sin(k * PI) * .3, lerp(cut.r, PI, ease(Math.min(1, k * 1.6))), Math.sin(T * 30) * .06); boy.push(T * 2, 0, T * 20); for (const q of cart.wheels) q.rotation.x += dt * 30;
    if (!cut.post) { cut.post = put(PRE.low2, 0, 0, {}); cut.post.s = 1.35 - cut.z + 1; cut.post.x = 0; }
  } else {
    if (!cut.broke) { cut.broke = 1; cut.z1 = hero.position.z; shatter(cart, hero.position.x, 0, cut.z1, .7); cart.visible = false; SND.fx('crash'); shake = 1; toast('קראאאק!'); boy.face('shock'); drop(cut.post); burst(0, .5, cut.z1 - 1, 24, [0x8a5a34, 0xd6303a, 0x4b8a3a, 0xf7c531], 4, .12); hero.rotation.set(0, PI, 0); Object.assign(view, { a: PI - .55, r: portrait() ? 4.6 : 4.2, h: 1.7, y: 1.05, x: 0, z: cut.z1 + .9 }); }
    const t = T - B, f = clamp(t / .75, 0, 1); hero.position.z = lerp(cut.z1, cut.z1 + .9, f); hero.position.x = 0; boy.root.position.set(0, Math.sin(f * PI) * 1.25, 0);
    if (f < 1) { boy.roll(-f); boy.body.position.y = .5; } else boy.shock(T);
    if (t > 1.1 && t < 2.5) bubble('say1', 'אופס... שברתי את העגלה!', boy.skull, .55); else $('say1').hidden = true;
    if (t > 1.6) { // police arrive
      if (!cut.cop) { cut.cop = 1; SND.fx('siren'); car.visible = true; for (const c of cops) c.root.visible = true; for (const d of dogs) d.root.visible = true; }
      const k = clamp((t - 1.6) / 1, 0, 1); car.position.set(1.6, 0, lerp(40, 11, 1 - (1 - k) ** 3)); car.rotation.y = PI + .45 * k; 
      const q = clamp((t - 1.9) / 1.8, 0, 1); cops.forEach((c, i) => { c.root.position.set(i ? 1.25 : -1.25, 0, lerp(13, 3.4, q) + i * .5); c.root.rotation.y = PI; c.run(T * 13 + i, 1); }); dogs.forEach((d, i) => { d.root.position.set(i ? .55 : -1.9, 0, lerp(11.5, 2.4, q) + i * .6); d.root.rotation.y = PI; d.run(T * 17 + i * 2); });
    }
    if (t > 2.5) { if (cut.cop < 2) { cut.cop = 2; SND.fx('whistle'); } bubble('say2', 'STÓJ! POLICJA!', cops[0].skull, .6); }
    if (t > 3.6) { cut.fin = hero.position.z; const z = hero.position.z; run(); S.gap2 = 3.4 - z; view.z -= z; for (const w of wreck) w.g.position.z -= z; car.position.z -= z; }
  }
}
function trip(msg) {
  if (S.inv > 0) return; SND.fx('bump'); shake = .6; if (S.chase > 0 && T > 3) { lose(true); return; }
  S.chase = 6; S.inv = .8; S.trip = .6; toast(msg || 'אוי!'); SND.fx('whistle');
}
function breakShield(it) { S.shield = 0; boy.root.position.z = 0; S.inv = 1.6; shatter(goldCart, S.x, S.y, 0, 7); goldCart.visible = false; SND.fx('crash'); shake = .8; if (it) { burst(it.x, 1.2, it.m.position.z, 50, [0xfdc60b, 0xd81f26, 0xffffff], 7, .22); for (const o of items) if (o !== it && o.x === it.x && Math.abs(o.s - it.s) < .1 && !o.t) drop(o); drop(it); } toast('העגלה הצילה אותך!'); }
function hit(it) { if (S.inv > 0 && it.t !== 'tram') return; if (S.shield > 0) { breakShield(it); return; } lose(false); }
// the run's bambas go to the bank once, when the run is really over
function settle() { if (!S.score || S.settled) return; S.settled = true; SAVE.bank += Math.max(0, S.bam - S.paid); MISS.hit('dist', Math.floor(S.dist)); SAVE.save(); BOARD.add(Math.floor(S.score), Math.floor(S.dist)); }
const RESCUE = 100, funds = () => SAVE.bank + S.bam - S.paid;
function revive() { // the dog takes the snack and lets him go
  const fromBank = Math.min(SAVE.bank, RESCUE); SAVE.bank -= fromBank; S.paid += RESCUE - fromBank; SAVE.save(); S.saved = true; show('rescue', 0);
  for (const o of items) if ((o.lane !== undefined || o.th) && o.s1 > S.dist - 8 && o.s < S.dist + 55) drop(o); for (const o of items) if (!o.dead && o.s1 === o.s + 1 && o.s < S.dist + 55 && o.s > S.dist - 8) drop(o);
  boss.visible = false; for (const a of S.arena) if (S.dist > a.from) a.done = 1;
  show('bank', 0); state = 'run'; T = .3; Object.assign(S, { y: 0, vy: 0, air: false, roll: 0, inv: 3, trip: 0, chase: 0, gap2: 2.5, fly: 0, x: S.lane * LX, from: S.lane }); stars.visible = false; boy.boots(S.boots > 0); heldBag.visible = S.magnet > 0; show('hud', 1); show('bPause', 1); SND.play(true); SND.fx('bark'); toast('הכלב שיחרר אותך!'); burst(S.x, .8, .6, 30, [0xff5f7e, 0xffffff, 0xf7b544], 4, .16);
}
function lose(caught) {
  state = 'dead'; T = 0; S.caught = caught; if (!caught) { SND.fx('crash'); shake = 1; } SND.say('lose', 'now'); try { navigator.vibrate && navigator.vibrate(120); } catch (e) {} S.fly = 0; heldBag.visible = heldCan.visible = false; SND.play(false); boy.face('shock'); $('toast').classList.remove('on'); S.y0 = S.y; goldCart.visible = false; show('bPause', 0); hide();
  for (const c of cops) c.root.visible = true; for (const d of dogs) d.root.visible = true; S.gap2 = Math.min(S.gap2, 6);
  S.sc = Math.floor(S.score); S.offer = 0; fillOver();
}
function fillOver() { const sc = Math.floor(S.score), rec = sc > best; if (rec) { best = sc; try { localStorage.setItem('yarin-best', best); } catch (e) {} }
  $('oScore').textContent = sc.toLocaleString(); $('oInfo').textContent = `${S.bam - S.paid} במבות לקופה, ${Math.floor(S.dist)} מטר. ` + (rec ? 'שיא חדש!' : `השיא שלך: ${best.toLocaleString()}`);
}
function move(d) { if (state !== 'run') return; const n = clamp(S.lane + d, -1, 1); if (n === S.lane) return; S.from = S.lane; S.lane = n; SND.fx('lane'); }
function jump() { if (state !== 'run' || S.fly > 0) return; if (S.air) { S.wantJump = .18; return; } S.vy = S.boots > 0 ? 12.6 : 9.4; S.air = true; S.roll = 0; SND.fx('jump'); MISS.hit('jump'); }
function roll() { if (state !== 'run' || S.fly > 0) return; if (S.air) S.vy = -17; S.roll = .68; SND.fx('roll'); MISS.hit('roll'); }

function runStep(dt) {
  S.speed = Math.min(25, 11.5 + S.dist * .0058); const v = S.speed * (S.boots > 0 ? 1.25 : 1) * (S.fly > 0 ? 1.2 : 1) * (S.trip > 0 ? .72 : 1) * clamp(.35 + T * 1.1, 0, 1); S.dist += v * dt; const s = S.dist;
  for (const k of ['inv', 'trip', 'magnet', 'shield', 'x2', 'roll', 'wantJump', 'fly', 'boots', 'nougat']) if (S[k] > 0) { S[k] = Math.max(0, S[k] - dt); if (!S[k]) { if (k === 'fly') { S.inv = 1.8; S.vy = 0; S.air = true; heldCan.visible = false; } if (k === 'boots') boy.boots(false); if (k === 'nougat') skin(false); if (k === 'magnet') heldBag.visible = false; } }
  if ((S.chat -= dt) <= 0) { SND.say('random', 'idle'); S.chat = rnd(20, 45); }
  if (Math.floor(s / 10000) > S.km) { S.km = Math.floor(s / 10000); SND.say('km10'); toast((S.km * 10000).toLocaleString() + ' מטר!'); }
  if (s > (S.wx + 1) * 600) { weather.set(S.wx % 4 === 3 ? 'day' : S.wxs[S.wx % 4]); S.wx++; toast({ day: 'יום', night: 'לילה', snow: 'שלג!', rain: 'גשם!' }[weather.name]); }
  MISS.hit('long', Math.floor(s), true); if (window.BEAT && S.score > BEAT) { BEAT = 0; toast('עברת את האתגר!'); SND.fx('power'); }
  bossStep(dt, v); if (state !== 'run') return;
  S.chase -= dt; const mult = (1 + Math.min(4, s / 400 | 0)) * (S.x2 > 0 ? 2 : 1); S.score += v * dt * mult;
  const px = S.x; S.x = damp(S.x, S.lane * LX, 15, dt);
  // floor under the player, and collisions
  let floor = 0;
  for (const o of items) {
    if (o.dead || !o.t) continue; const ds = s - o.s;
    if (o.t === 'tram') { if (Math.abs(S.x - o.x) > 1.28) continue;
      let h = -1; if (o.ramp && ds > -5.1 && ds <= 0) h = TRAM_H * (ds + 5.1) / 5.1; else if (ds > -.35 && s < o.s1 + .2) h = TRAM_H; if (h < 0) continue;
      if (S.y >= h - .75) floor = Math.max(floor, h); else if (S.lane === o.lane && S.from !== S.lane && Math.abs(S.x - S.lane * LX) > .25 && ds > (o.ramp ? -5 : 1)) { const b = S.from; S.from = S.lane; S.lane = b; trip('בום! חשמלית!'); if (state !== 'run') return; } else if (S.lane === o.lane) { hit(o); if (state !== 'run') return; }
    } else if (o.t === 'coin' || o.t === 'pow') {
      if (ds > 3 || ds < -14) continue; const dx = S.x - o.x, dy = S.y + .75 - o.m.position.y;
      if (o.t === 'coin' && S.magnet > 0 && Math.abs(ds) < 11) { o.x = damp(o.x, S.x, 9, dt); o.m.position.y = damp(o.m.position.y, S.y + .8, 9, dt); o.s = damp(o.s, s + .5, 5, dt); }
      if (Math.abs(ds) < .9 && Math.abs(dx) < .85 && Math.abs(dy) < 1.15) { drop(o); if (o.t === 'coin') { const n = S.nougat > 0 ? 2 : 1, was = S.bam; S.bam += n; MISS.hit('bam', n); if (n > 1) MISS.hit('nougat'); S.score += 5 * n * mult; SND.fx('bamba', S.bam); burst(o.x, o.m.position.y, 0, 4, S.nougat > 0 ? [0x7a3d18, 0xffdfa3] : [0xf7b544, 0xffd98a], 2.4, .07, .45); if (Math.floor(S.bam / 300) > Math.floor(was / 300)) { SND.say('bamba300'); toast(Math.floor(S.bam / 300) * 300 + ' במבות!'); } } else power(o.kind, v); }
    } else if (Math.abs(S.x - o.x) < 1.15) {
      const reach = v * dt * .5 + (o.t === 'block' ? .75 : .32); if (Math.abs(ds) > reach || o.hit) continue;
      if (o.t === 'low' && S.y < .72) { o.hit = 1; o.vy = 5; if (S.shield > 0 || S.inv > 0) burst(o.x, .5, 0, 14, [0xe02b2b, 0xffffff], 4, .1); else trip('זהירות!'); if (state !== 'run') return; }
      if (o.t === 'high' && !(S.roll > 0 && S.y < .5) && S.y < 2.5) { o.hit = S.inv > 0; hit(o); if (state !== 'run') return; }
      if (o.t === 'block' && S.y < 2) { o.hit = S.inv > 0; hit(o); if (state !== 'run') return; }
    }
  }
  if (floor === TRAM_H && S.y === TRAM_H) { if (!S.top) { S.top = true; MISS.hit('roof'); } } else if (S.y < 1) S.top = false;
  if (S.fly > 0) { S.air = true; S.vy = 0; S.y = damp(S.y, FLY + Math.sin(T * 3) * .2, 3, dt); if (Math.random() < dt * 55) { const p0 = pi; burst(S.x + rnd(-.1, .1), S.y + .55, .45, 1, [0xb9d67a, 0xd9e8a4, 0x9cc25a], 1.3, .42, .8); pts[pi].vy = -3; pts[pi].vz = 3; } if ((S.toot = (S.toot || 0) - dt) <= 0) { SND.fx('fart'); S.toot = rnd(.5, 1); } }
  else if (S.air || S.y > floor + .02) { S.air = true; S.vy -= 25 * dt; S.y += S.vy * dt; if (S.y <= floor) { S.y = floor; S.vy = 0; S.air = false; burst(S.x, S.y + .05, .1, 5, [0xd9cbb4], 1.3, .07, .35); if (S.wantJump > 0) jump(); } } else S.y = floor;
  // pose
  hero.position.set(S.x, S.y, 0); hero.rotation.set(0, PI + clamp((S.x - px) / dt * -.055, -.5, .5), 0); S.ph += v * dt * .92;
  const riding = S.shield > 0 && !(S.fly > 0); goldCart.visible = riding; boy.root.position.set(0, 0, riding ? -.4 : 0);
  if (riding) { goldCart.position.z = .34; for (const w of goldCart.wheels) w.rotation.x += v * dt * 6; boy.push(T, 0, S.ph); hero.rotation.x = S.air ? -.3 : 0; if (S.roll > 0) { boy.body.position.y = .3; boy.hipL.rotation.x = boy.hipR.rotation.x = -1.6; boy.knL.rotation.x = boy.knR.rotation.x = 2; } }
  else if (S.fly > 0) boy.fly(T); else if (S.roll > 0 && !S.air) boy.roll(1 - S.roll / .68); else if (S.air) boy.jump(S.vy); else { boy.run(S.ph); if (S.trip > 0) { boy.torso.rotation.x = .75 * S.trip / .6 + .2; boy.shL.rotation.x = -2; } }
  if (S.magnet > 0 && !riding && !(S.fly > 0) && !(S.roll > 0)) { boy.shR.rotation.set(-1.5, 0, -.45); boy.elR.rotation.x = -.5; } boy.face(S.trip > 0 || S.fly > dur('fly') - 1 ? 'shock' : 'smile'); boy.root.visible = !(S.inv > 0 && S.trip <= 0 && Math.sin(clock * 40) > .3);
  // police behind
  S.gap2 = damp(S.gap2, S.chase > 0 && !(S.fly > 0) ? 2 : 13, S.chase > 0 && !(S.fly > 0) ? 2.6 : .7, dt); chaseAnim(dt, v);
  if (T < 1.8 && !calm) bubble('say2', 'STÓJ! POLICJA!', cops[0].skull, .6); else $('say2').hidden = true;
  street(); obstacles();
  $('score').textContent = Math.floor(S.score).toLocaleString(); $('mult').textContent = mult > 1 ? '×' + mult : ''; $('bam').textContent = S.bam; $('dist').textContent = Math.floor(s).toLocaleString();
  let h = ''; for (const [k, n] of [['fly', 'קולה'], ['boots', 'נעלי כדורגל'], ['magnet', 'שקית במבה'], ['nougat', 'במבה נוגט'], ['shield', 'העגלה'], ['x2', 'ניקוד כפול']]) if (S[k] > 0) h += `<div class="pw">${n}<i style="transform:scaleX(${(S[k] / dur(k)).toFixed(2)})"></i></div>`; if ($('pow')._h !== h) $('pow').innerHTML = $('pow')._h = h;
}
function power(kind, v) {
  const [k, name] = POWER[kind]; S[k] = dur(k); if (kind === 'cola' || kind === 'boots') MISS.hit(kind); SND.fx(kind === 'cola' ? 'gulp' : 'power'); toast(name); if (kind !== 'cart' && kind !== 'x2') SND.say(kind);
  if (kind === 'boots') boy.boots(true); if (kind === 'nougat') skin(true); if (kind === 'bag') heldBag.visible = true;
  if (kind === 'cola') { heldCan.visible = true; S.roll = 0; S.toot = .6; burst(S.x, S.y + .6, .4, 26, [0xb9d67a, 0xd9e8a4, 0xffffff], 4, .4); // a trail of bambas in the sky
    let l = S.lane; const end = S.dist + v * 1.2 * (dur('fly') - .6); for (let s = S.dist + v * 1.1, i = 0; s < end; s += 1.6, i++) { if (i % 11 === 10) { const n = pickOf([-1, 0, 1].filter(q => Math.abs(q - l) === 1)); for (let j = 1; j < 4; j++) coin(s + j * 1.6, lerp(l, n, j / 4) * LX, FLY + .7); l = n; s += 6.4; } coin(s, l * LX, FLY + .7); } }
}
// every 2,000 m the commander overtakes on his scooter and drops things behind him
function bossStep(dt, v) {
  const a = S.arena.find(q => !q.done && S.dist >= q.from); if (!a) { if (boss.visible) { boss.position.z -= 26 * dt; boss.P.sit(T, 0); if (boss.position.z < -130) boss.visible = false; } return; }
  if (!a.on) { a.on = 1; a.t = 1.8; a.x = S.lane > 0 ? -3.2 : 3.2; boss.visible = true; boss.position.set(a.x, 0, 11); boss.rotation.set(0, PI, 0); toast('המפקד הגיע!'); SND.fx('siren'); }
  const B = boss.position; B.z = damp(B.z, -27, 1.3, dt); const tx = B.z > -7 ? a.x : Math.sin(S.dist * .035) * 2.5, px = B.x; B.x = damp(B.x, tx, 3, dt); boss.rotation.z = clamp((B.x - px) / Math.max(dt, .001) * .06, -.3, .3);
  a.t -= dt; boss.P.sit(T, clamp(1 - Math.abs(a.t - .1) * 3, 0, 1)); const b = Math.sin(clock * 16) > 0; boss.lights[0].material.color.setHex(b ? 0x2a5cff : 0x0a1644); boss.lights[1].material.color.setHex(b ? 0x0a1644 : 0x2a5cff);
  if (a.t <= 0 && B.z < -18 && S.dist < a.to - 50) { a.t = rnd(.95, 1.3); const l = Math.random() < .62 ? S.lane : pickOf([-1, 0, 1]), at = S.dist - B.z + 3, big = Math.random() < .45; put(big ? PRE.crate : PRE.cones, at, B.x, { th: .001, x0: B.x, x1: l * LX, kind: big ? 'block' : 'low', lane: l, y: 1.6 }); put(PRE.ring, at, l * LX, { y: .05, t: 'ring' }); SND.fx('lane'); }
  if (S.dist > a.to) { a.done = 1; toast('ברחת מהמפקד! ‎+100'); S.bam += 100; SND.fx('power'); MISS.hit('boss'); }
}
function chaseAnim(dt, v) {
  cops.forEach((c, i) => { c.root.visible = S.gap2 < 9; c.root.position.set(damp(c.root.position.x, clamp(S.x + (i ? 1.15 : -1.15), -3.1, 3.1), 7, dt), 0, S.gap2 + i * .5); c.root.rotation.y = PI; c.run(S.ph * .95 + i * 1.3); });
  dogs.forEach((d, i) => { d.root.visible = S.gap2 < 9; d.root.position.set(damp(d.root.position.x, clamp(S.x + (i ? 1.95 : -1.95), -3.4, 3.4), 9, dt), 0, S.gap2 - .9 + i * .3); d.root.rotation.y = PI; d.run(S.ph * 1.25 + i * 2); });
}
function deadStep(dt) {
  S.y = Math.max(0, S.y0 - T * T * 9); const k = clamp(T / .45, 0, 1); hero.position.set(S.x, S.y, S.caught ? 0 : k * .8); hero.rotation.set(0, PI, 0); boy.root.visible = true; boy.root.position.set(0, 0, 0);
  boy.rest(); const e = ease(clamp((T - .1) / .4, 0, 1)); boy.body.position.y = lerp(.62, .2, e); boy.hipL.rotation.set(-1.5 * e, 0, .22); boy.hipR.rotation.set(-1.5 * e, 0, -.22); boy.torso.rotation.x = -.12; boy.shL.rotation.set(.35 * e, 0, .55); boy.shR.rotation.set(.35 * e, 0, -.55); boy.head.rotation.z = Math.sin(T * 5) * .16; hero.rotation.y = PI + e * (PI * .82);
  stars.visible = T > .4; stars.position.set(S.x, S.y + 1.55, hero.position.z); stars.rotation.y = T * 4; if (T > 1.5) boy.face(T % 2.6 < .15 ? 'blink' : 'smile');
  const g = clamp(T / 1, 0, 1); cops.forEach((c, i) => { const x = S.x + (i ? 1.05 : -1.05), p = c.root.position; p.x = damp(p.x, x, 6, dt); p.z = lerp(S.gap2, i ? -.55 : -.35, ease(g)); if (g < 1) c.run(T * 14 + i); else { c.rest(); c.shR.rotation.set(i ? 0 : -1.9, 0, -.3); c.elR.rotation.x = i ? 0 : -.5; c.shL.rotation.set(0, 0, .85); c.elL.rotation.z = -1.7; c.head.rotation.z = Math.sin(T * 4 + i) * .09; } c.root.rotation.y = PI - (PI - (i ? -.25 : .25)) * ease(clamp((T - .8) / .4, 0, 1)); });
  dogs.forEach((d, i) => { const p = d.root.position; p.x = damp(p.x, S.x + (i ? 1 : -1), 6, dt); p.z = lerp(S.gap2 - .9, 1.35, ease(g)); if (g < 1) d.run(T * 18 + i); else { d.happy(T + i); d.root.rotation.y = damp(d.root.rotation.y, PI + (i ? 1 : -1) * 2.0, 8, dt); } });
  if (T > 1.5 && !S.offer) { S.offer = 1; if (!S.saved && funds() >= RESCUE) { S.offer = 2; S.left = 7; $('rFunds').textContent = funds().toLocaleString(); show('rescue', 1); show('hud', 0); $('bRescue').focus({ preventScroll: true }); } }
  if (S.offer === 2) { S.left -= dt; $('rBar').style.transform = `scaleX(${Math.max(0, S.left / 7)})`; if (S.left > 0) return; S.offer = 1; show('rescue', 0); }
  if (T > 2.3 && $('over').hidden) { settle(); window.UI && UI.over(); show('over', 1); show('hud', 0); SND.play(true); $('bAgain').focus({ preventScroll: true }); }
}

// ---------- frame ----------
function step(dt) {
  T += dt; clock += dt;
  if (state === 'menu') menuStep(dt); else if (state === 'shop') shopStep(dt); else if (state === 'cut') cutStep(dt); else if (state === 'run') runStep(dt); else deadStep(dt);
  const moved = S.dist - (S.pd || 0); S.pd = S.dist;
  road.material.map.offset.y = (S.dist / ROADL) % 1; for (const w of walks) w.material.map.offset.y = (S.dist / 3) % 1;
  weather.step(dt, state === 'run' ? moved / dt : 0, cam); if (boy.spin) boy.spin.rotation.y += dt * (state === 'run' ? 22 : 6);
  let dead = 0;
  for (const o of items) { if (o.dead) { dead = 1; continue; } const m = o.m; if (o.mv && state === 'run' && o.s - S.dist < 72) { if (o.mv === 1) { o.mv = 2; SND.fx('bell'); } o.s -= 8 * dt; o.s1 -= 8 * dt; } m.position.z = S.dist - o.s;
    if (o.th) { o.th += dt; const k = Math.min(1, o.th / .5); m.position.x = o.x = lerp(o.x0, o.x1, k); m.position.y = 1.6 * (1 - k) + Math.sin(k * PI) * 1.4; m.rotation.y = (1 - k) * 7; if (k === 1) { o.th = 0; o.t = o.kind; } }
    else if (o.t === 'ring') m.scale.setScalar(1 + Math.sin(clock * 14) * .12);
    else if (o.t === 'folk') { const near = state === 'run' && m.position.z > -13; if (o.walk && !near && state !== 'dead') { o.s += o.walk * dt; o.s1 = o.s; const a = Math.sin(clock * 6 * Math.abs(o.walk) + o.ph) * .55; o.legs[0].rotation.x = a; o.legs[1].rotation.x = -a; } else for (const l of o.legs) l.rotation.x = 0; if (near) { m.rotation.y = damp(m.rotation.y, -o.sd * 1.3, 8, dt); m.position.y = .14 + Math.abs(Math.sin(clock * 9 + o.ph)) * .28; } }
    if (o.t === 'coin') { m.position.x = o.x; m.rotation.y = clock * 3 + o.ph; m.rotation.z = .35; } else if (o.t === 'pow') { m.rotation.y = clock * 2.2; m.position.y = 1 + Math.sin(clock * 3) * .12; }
    else if (o.t === 'bird') { if (!o.fly && m.position.z > -9 && state === 'run') { o.fly = .001; for (const w of o.w) w.visible = true; } if (o.fly) { o.fly += dt; o.s += dt * o.dz; m.position.y = .14 + o.fly * 4.5; m.position.x += (o.dx + o.sd) * dt; m.rotation.y = PI - o.dx * .3; o.w[0].rotation.z = Math.sin(clock * 32) * .9; o.w[1].rotation.z = -Math.sin(clock * 32) * .9; } else m.children[0].rotation.x = Math.max(0, Math.sin(clock * 5 + o.ph)) * .5; }
    if (o.vy) { o.vy -= 14 * dt; m.position.y += o.vy * dt; m.rotation.x -= 7 * dt; m.rotation.z += 3 * dt; o.s += dt * 9; if (m.position.y < -3) drop(o); }
    if (S.dist - o.s1 > (state === 'run' ? 24 : 60)) drop(o); }
  if (dead) items = items.filter(o => !o.dead);
  if (state !== 'cut' && car.visible) { car.position.z += moved; if (car.position.z > 50) car.visible = false; }
  if (car.visible) { const b = Math.sin(clock * 16) > 0; car.lights[0].material.color.setHex(b ? 0x2a5cff : 0x0a1644); car.lights[1].material.color.setHex(b ? 0x0a1644 : 0x2a5cff); }
  const fl = (state === 'cut' && cut.cop) || (state === 'run' && S.chase > 0); $('flash').style.opacity = fl ? (calm ? .2 : .16 + .14 * Math.sin(clock * 7)) : 0;
  for (const w of wreck) { const p = w.g.position; w.l -= dt; w.vy -= 17 * dt; p.x += w.vx * dt; p.y += w.vy * dt; p.z += w.vz * dt + moved; if (p.y < w.r) { p.y = w.r; w.vy *= -.4; w.vx *= .6; w.vz *= .6; w.wx *= .5; w.wz *= .5; } w.g.rotation.x += w.wx * dt; w.g.rotation.z += w.wz * dt; if (p.z > 15 || w.l < 0) { scene.remove(w.g); w.x = 1; } } wreck = wreck.filter(w => !w.x);
  pts.forEach((p, i) => { if (p.l > 0) { p.l -= dt; p.vy -= 12 * dt; p.x += p.vx * dt; p.y = Math.max(.04, p.y + p.vy * dt); p.z += p.vz * dt + moved * .6; M4.position.set(p.x, p.y, p.z); M4.rotation.set(p.r + p.l * 8, p.r, p.l * 5); M4.scale.setScalar(Math.max(.0001, p.s * Math.min(1, p.l / p.m * 2))); } else M4.scale.setScalar(.0001); M4.updateMatrix(); pm.setMatrixAt(i, M4.matrix); }); pm.instanceMatrix.needsUpdate = true;
  // camera: an orbit around a look-at point, so it can swing from his face to behind him
  const P = portrait(); let g;
  if (state === 'menu') g = { a: Math.sin(T * .22) * .22, r: P ? 5.2 : 5.2, h: 1.5, x: 0, y: P ? .75 : .5, z: -3.2, k: 3 };
  else if (state === 'cut') g = T < .95 ? { a: .1, r: 6.2, h: 2, x: 0, y: 1.1, z: -2.4, k: 4 } : { a: PI - .3, r: P ? 5 : 4.6, h: 1.55, x: .1, y: 1.15, z: (cut.z1 || 0) + 1.4, k: 1.6 };
  else if (state === 'shop') { const w = !P && innerWidth > 560, off = w ? Math.min(440, innerWidth * .54) / innerWidth * 1.9 * cam.aspect * (shopTab === 'cart' ? 1.15 : 1) : 0; g = { a: 0, r: P || !w ? 5.2 : 3.7, h: .35, x: off, y: w ? .9 : -.75, z: 0, k: 5 }; }
  else if (state === 'run') g = { a: 0, r: P ? 9.9 : 9.3, h: 2.95 + S.y * .1, x: S.x * .78, y: 1.3 + S.y * .72, z: -2.7, k: T < 1.6 ? 3.4 : 9 };
  else g = { a: .25, r: P ? 6.2 : 5.4, h: 1.9, x: S.x, y: P ? .5 : .75, z: .2, k: 2.6 };
  for (const k of ['a', 'r', 'h', 'x', 'y', 'z']) view[k] = damp(view[k], g[k], g.k, dt); shake = Math.max(0, shake - dt * 2.2); const q = calm ? 0 : shake * .16;
  cam.position.set(clamp(view.x + Math.sin(view.a) * view.r, -8, 8) + rnd(-q, q), view.y + view.h + rnd(-q, q), view.z + Math.cos(view.a) * view.r); cam.lookAt(view.x, view.y, view.z); pal.position.x = cam.position.x * .6;
}
let shopTab = 'outfit', turn = 0;
function shopStep(dt) { turn += dt * .9; hero.position.set(0, 0, 0); hero.rotation.set(0, Math.sin(turn) * .75 + (shopTab === 'cart' ? .9 : 0), 0); cart.visible = shopTab === 'cart'; goldCart.visible = false; if (shopTab === 'cart') { boy.push(T, 0, T * 7); boy.root.position.set(0, 0, -.5); cart.position.z = .24; for (const q of cart.wheels) q.rotation.x += dt * 8; } else { boy.rest(); boy.root.position.set(0, 0, 0); boy.shR.rotation.set(Math.sin(T * 1.4) > .3 ? -2.6 : 0, 0, -.25 + Math.sin(T * 11) * .2 * (Math.sin(T * 1.4) > .3)); boy.shL.rotation.z = .2; boy.body.position.y = .62 + Math.abs(Math.sin(T * 4)) * .03; } boy.face(T % 3.1 < .12 ? 'blink' : 'smile'); }
let last = 0, paused = false, slow = 0;
function frame(t) { requestAnimationFrame(frame); const raw = (t - last) / 1000, dt = Math.min(.05, raw); last = t; if (paused || dt <= 0) return; step(dt); R.render(scene, cam);
  // drop resolution, then shadows, on weak devices
  if (raw < .2) slow = raw > .026 ? slow + 1 : Math.max(0, slow - 2); if (slow > 70) { slow = 0; if (ratio > 1) { ratio = Math.max(1, ratio - .5); resize(); } else if (sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } } }

// ---------- input ----------
function pause(p) { if (p === paused || (p && state !== 'run' && state !== 'cut')) return; paused = p; show('paused', p); SND.suspend(p); if (p) $('bResume').focus(); }
addEventListener('keydown', e => {
  const k = e.code; if (!$('recs').hidden) { if (k === 'Escape') show('recs', 0); return; }
  if (k === 'Escape' || k === 'KeyP') { pause(!paused); return; } if (paused) return;
  if (state === 'menu' && (k === 'Space' || k === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); start(); return; }
  if (state !== 'run') return; const f = { ArrowLeft: () => move(-1), KeyA: () => move(-1), ArrowRight: () => move(1), KeyD: () => move(1), ArrowUp: jump, KeyW: jump, Space: jump, ArrowDown: roll, KeyS: roll }[k]; if (f) { e.preventDefault(); if (!e.repeat) f(); }
});
let tp = null;
addEventListener('pointerdown', e => { if (!e.target.closest('button,.card')) tp = { x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', e => { if (!tp || state !== 'run' || paused) return; const dx = e.clientX - tp.x, dy = e.clientY - tp.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return; if (Math.abs(dx) > Math.abs(dy)) move(Math.sign(dx)); else dy < 0 ? jump() : roll(); tp = null; });
addEventListener('pointerup', () => tp = null); addEventListener('pointercancel', () => tp = null);
$('menu').addEventListener('click', () => state === 'menu' && start());
document.addEventListener('visibilitychange', () => document.hidden && pause(true));
$('bPause').onclick = () => pause(true); $('bResume').onclick = () => pause(false); $('bAgain').onclick = again; $('bHome').onclick = toMenu; $('bRescue').onclick = revive; $('bNoRescue').onclick = () => { S.left = 0; };
$('bMute').onclick = e => { SND.init(); $('mx').setAttribute('visibility', SND.mute() ? 'visible' : 'hidden'); e.currentTarget.blur(); };
function slots() { $('slots').innerHTML = SND.SLOTS.map(s => `<div class="slot"><span>${s.name}<small>${s.state === 'ok' ? 'יש הקלטה' : s.state === 'none' ? 'אין הקלטה' : s.state === 'bad' ? 'הקובץ לא נתמך' : 'בטעינה'}</small></span><label for="f-${s.id}">בחירת קובץ<input type="file" accept="audio/*" id="f-${s.id}"></label></div>`).join(''); for (const s of SND.SLOTS) $('f-' + s.id).onchange = e => { const f = e.target.files[0]; if (f) SND.pick(s.id, f).then(slots); }; }
$('fAll').onchange = e => Promise.all([...e.target.files].map(f => { const m = f.name.match(/\((\d+)\)/), s = SND.SLOTS.find(q => q.n === (m ? +m[1] : 0)); return s && SND.pick(s.id, f); })).then(slots);
$('bRec').onclick = () => { slots(); show('recs', 1); }; $('bRecClose').onclick = () => show('recs', 0);

window.GAME = { boss, weather, wear, revive, settle, shop(on, tab) { if (tab) shopTab = tab; if (on) { state = 'shop'; T = 0; show('menu', 0); show('over', 0); } }, decline() { S.left = 0; }, power: k => power(k, S.speed), cam, boy, cops, dogs, freeze: v => { paused = v; }, step, render: () => R.render(scene, cam), get S() { return S; }, get state() { return state; }, get items() { return items; }, move, jump, roll, start, again, toMenu, info: () => R.info.render };
toMenu(); requestAnimationFrame(t => { last = t; frame(t); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 500); });
addEventListener('pointerdown', () => { if (!paused) SND.init(); });
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest('.card')) e.preventDefault(); }, { passive: false });
// chest and sign lettering is drawn on canvas: redraw once the web font is in
if (document.fonts) document.fonts.load('900 40px Rubik').then(() => { for (const k in _texOf) delete _texOf[k]; wear(SAVE.eq); }).catch(() => {});
}
