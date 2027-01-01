// Everything drawn in the game: the boy, police, cart, trams and Warsaw itself.
// --- curved world: vertices sink with distance from the camera (shadow depth pass stays straight) ---
{
  const orig = THREE.ShaderChunk.project_vertex;
  THREE.ShaderLib.depth.vertexShader = THREE.ShaderLib.depth.vertexShader.replace('#include <project_vertex>', orig);
  THREE.ShaderChunk.project_vertex = orig.replace('gl_Position', 'mvPosition.y -= mvPosition.z * mvPosition.z * 0.0008;\n gl_Position');
}
const PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), pickOf = a => a[Math.random() * a.length | 0];
const col = h => new THREE.Color(h).convertSRGBToLinear();
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (w, h, f) => { const t = new THREE.CanvasTexture(canvas(w, h, f)); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
const MAT = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .1 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .45 }),
  gold: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .35, emissive: 0x3a1a04 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true })
};

// Kit: collects coloured primitives and merges them into one mesh
class Kit {
  constructor() { this.p = []; }
  add(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    g = g.index ? g.toNonIndexed() : g.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    this.p.push([g, col(c)]); return this;
  }
  box(w, h, d, c, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz); }
  cyl(r1, r2, h, c, x, y, z, rx, ry, rz, n = 14) { return this.add(new THREE.CylinderGeometry(r1, r2, h, n), c, x, y, z, rx, ry, rz); }
  ball(r, c, x, y, z, sx, sy, sz, rx = 0, rz = 0) { return this.add(new THREE.SphereGeometry(r, ...(this.seg || [18, 14])), c, x, y, z, rx, 0, rz, sx, sy, sz); }
  bar(a, b, r, c) { // rod between two points
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const g = new THREE.CylinderGeometry(r, r, L, 6);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())));
    return this.add(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  }
  geo() {
    let n = 0; for (const [g] of this.p) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
    for (const [g, c] of this.p) {
      P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o);
      for (let i = 0; i < g.attributes.position.array.length; i += 3) { C[o + i] = c.r; C[o + i + 1] = c.g; C[o + i + 2] = c.b; }
      o += g.attributes.position.array.length;
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return G;
  }
  mesh(m = MAT.matte, cast = true) { const o = new THREE.Mesh(this.geo(), m); o.castShadow = cast; o.receiveShadow = true; return o; }
}
// tapered capsule hanging down from the origin
function capsule(r1, r2, len) {
  const p = []; for (let i = 0; i <= 8; i++) { const a = -PI / 2 + i / 8 * PI / 2; p.push(new THREE.Vector2(Math.max(.0001, Math.cos(a) * r2), -len + Math.sin(a) * r2)); }
  for (let i = 0; i <= 8; i++) { const a = i / 8 * PI / 2; p.push(new THREE.Vector2(Math.max(.0001, Math.cos(a) * r1), Math.sin(a) * r1)); }
  return new THREE.LatheGeometry(p, 18);
}
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };
const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .8 }, o));

// ---------- faces (painted on the head sphere; x 512 / y 512 looks straight ahead) ----------
function faceTex(o, mode) {
  return tex(2048, 1024, (g, W, H) => {
    g.fillStyle = o.skin; g.fillRect(0, 0, W, H);
    // hair stubble: short fade on the sides, longer at the back
    for (let x = 0; x < W; x += 4) {
      let lon = Math.abs(((x / W * 360 - 90 + 540) % 360) - 180);
      const line = lon < 48 ? 48 : lon < 68 ? 48 - (lon - 48) * 1.3 : lon < 95 ? 16 : lon < 120 ? 16 - (lon - 95) * 1.5 : -21.5;
      const y = 512 - line * 5.69, gr = g.createLinearGradient(0, y - 130, 0, y + 14);
      gr.addColorStop(0, o.hair); gr.addColorStop(.45, o.hair + 'dd'); gr.addColorStop(1, o.hair + '00');
      g.fillStyle = gr; g.fillRect(x, 0, 4, y + 14);
    }
    g.save(); g.translate(512, 512);
    const E = (x, y, rx, ry, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, 7); g.fill(); };
    for (const s of [-1, 1]) { // blush
      const b = g.createRadialGradient(s * 168, 78, 5, s * 168, 78, 75); b.addColorStop(0, '#e8705a66'); b.addColorStop(1, '#e8705a00'); g.fillStyle = b; g.fillRect(s * 168 - 80, 0, 160, 160);
    }
    const wide = mode === 'shock';
    for (const s of [-1, 1]) {
      const x = s * 108, y = -18;
      if (mode === 'blink') { g.strokeStyle = '#3a2016'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.arc(x, y - 14, 42, .35, PI - .35); g.stroke(); }
      else {
        E(x, y + 3, 56, wide ? 62 : 47, o.shade); E(x, y, 51, wide ? 58 : 42, '#fffdf8');
        g.save(); g.beginPath(); g.ellipse(x, y, 51, wide ? 58 : 42, 0, 0, 7); g.clip();
        const ir = wide ? 27 : 36; E(x - s * 4, y, ir, ir, '#2c150b'); E(x - s * 4, y + 5, ir * .8, ir * .75, '#6a3b1d'); E(x - s * 4, y, ir * .5, ir * .5, '#0e0603');
        E(x - s * 4 + 12, y - 13, 10, 10, '#fff'); E(x - s * 4 - 11, y + 13, 5, 5, '#ffffffbb'); g.restore();
        g.strokeStyle = '#2b150d'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, y, 52, wide ? 59 : 43, 0, PI * 1.08, PI * 1.92); g.stroke();
      }
      g.strokeStyle = o.brow; g.lineWidth = 17; g.lineCap = 'round'; const by = wide ? -118 : -88; // brows
      g.beginPath(); g.moveTo(x - s * 48, by + 9); g.quadraticCurveTo(x + s * 8, by - 24, x + s * 56, by + 12); g.stroke();
    }
    g.lineJoin = 'round';
    if (o.cop) {
      g.strokeStyle = '#7d3a2b'; g.lineWidth = 11; g.beginPath(); g.arc(0, 190, 50, PI * 1.2, PI * 1.8); g.stroke();
    } else if (wide) {
      E(0, 145, 46, 60, '#c65a52'); E(0, 147, 36, 50, '#55150f'); E(0, 172, 24, 22, '#e0716b'); g.fillStyle = '#fff'; g.fillRect(-24, 102, 48, 14);
    } else { // the big toothy grin
      const M = (w, t, b) => { g.beginPath(); g.moveTo(-w, 92); g.quadraticCurveTo(0, 92 + t, w, 92); g.quadraticCurveTo(w * .62, 92 + b, 0, 92 + b); g.quadraticCurveTo(-w * .62, 92 + b, -w, 92); g.closePath(); };
      M(112, 18, 92); g.fillStyle = '#d5675f'; g.fill(); M(97, 30, 74); g.fillStyle = '#4d120e'; g.fill();
      g.save(); g.clip(); g.fillStyle = '#fffdf3'; g.beginPath(); g.roundRect ? g.roundRect(-90, 86, 180, 47, 10) : g.rect(-90, 86, 180, 47); g.fill(); g.fillRect(-62, 139, 124, 30);
      g.strokeStyle = '#d9cfc0'; g.lineWidth = 3; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 24, 90); g.lineTo(i * 22, 168); g.stroke(); } g.restore();
      g.strokeStyle = o.shade; g.lineWidth = 8; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 105, 92, 22, s > 0 ? -.9 : PI - .6, s > 0 ? .6 : PI + .9); g.stroke(); }
    }
    g.restore();
  });
}
// chest print: bubble-letter graffiti on a black spray cloud
const shirtTex = () => tex(1024, 512, (g, W, H) => {
  g.fillStyle = '#cdb595'; g.fillRect(0, 0, W, H);
  g.globalAlpha = .08; for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? '#000' : '#fff'; g.fillRect(Math.random() * W, Math.random() * H, 3, 14); } g.globalAlpha = 1;
  g.save(); g.translate(512, 265); g.fillStyle = '#17130f';
  for (let i = 0; i < 46; i++) { const a = i / 46 * PI * 2; g.beginPath(); g.arc(Math.cos(a) * 108, Math.sin(a) * 84, 22 + Math.random() * 14, 0, 7); g.fill(); }
  g.beginPath(); g.ellipse(0, 0, 118, 92, 0, 0, 7); g.fill();
  for (let i = 0; i < 90; i++) { const a = Math.random() * 7, r = 1.15 + Math.random() * .35; g.beginPath(); g.arc(Math.cos(a) * 120 * r, Math.sin(a) * 96 * r, Math.random() * 3.5, 0, 7); g.fill(); }
  g.textAlign = 'center'; g.direction = 'ltr'; g.lineJoin = 'round'; g.transform(1, -.08, 0, 1, 0, 0);
  const T = (t, y, s, c) => { g.font = '900 ' + s + 'px Rubik,Arial Black,Arial'; g.lineWidth = 9; g.strokeStyle = c; g.strokeText(t, 0, y, 205); g.fillStyle = c; g.fillText(t, 0, y, 205); };
  T('STREET', 8, 62, '#fff'); T('ART', 74, 66, '#fff'); g.lineWidth = 9; g.strokeStyle = '#17130f'; g.font = 'italic 900 38px Rubik,Arial'; g.strokeText('FUN CLUB', -18, -52); g.fillStyle = '#ee6a45'; g.fillText('FUN CLUB', -18, -52);
  g.restore();
});
const copTex = () => tex(1024, 512, (g, W, H) => {
  g.fillStyle = '#1d2c52'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.direction = 'ltr';
  for (const x of [0, 512, 1024]) { g.fillStyle = '#e9eef5'; g.fillRect(x - 128, 190, 256, 70); g.fillStyle = '#1d2c52'; g.font = '900 56px Rubik,Arial'; g.fillText('POLICJA', x, 245, 236); }
  g.fillStyle = '#c9d6e6'; g.fillRect(0, 330, W, 14); g.fillStyle = '#f6d22f'; g.beginPath(); g.arc(590, 150, 18, 0, 7); g.fill();
});

// ---------- people ----------
function makePerson(kind) {
  const cop = kind === 'cop', o = cop ? { skin: '#e9b28e', shade: '#c98a68', hair: '#5b3a22', brow: '#5b3a22', cop } : { skin: '#dfa67c', shade: '#c08158', hair: '#1c110d', brow: '#2b1810' };
  const root = grp(), body = grp(root, 0, .62, 0), P = { root, body, kind };
  const shirtC = cop ? 0x1d2c52 : 0xcdb595, legC = cop ? 0x17223f : 0x1b1c22, fat = cop ? 1.22 : 1;
  const mSkin = std({ color: col(o.skin), roughness: .65 }), mShirt = std({ color: col(shirtC), roughness: .95 }), mLeg = std({ color: col(legC), roughness: .9 }), mShin = mLeg.clone(); Object.assign(P, { mShirt, mLeg, mShin });
  const put = (par, g, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; par.add(k); return k; };
  // torso
  P.torso = grp(body);
  const prof = [[.001, -.07], [.17, -.07], [.2, -.03], [.205, .05], [.2, .18], [.205, .3], [.195, .38], [.15, .445], [.085, .475], [.08, .5]].map(a => new THREE.Vector2(a[0] * (a[1] < .25 ? fat : 1 + (fat - 1) * .5), a[1]));
  const tg = new THREE.LatheGeometry(prof, 36, PI, PI * 2);
  const t = put(P.torso, tg, std({ map: cop ? copTex() : shirtTex(), roughness: .95 })); t.scale.z = .78; P.torsoM = t;
  // lathe v is by index, rewrite it by height so the print is not stretched
  const pa = tg.attributes.position, uv = tg.attributes.uv; for (let i = 0; i < pa.count; i++) uv.setY(i, (pa.getY(i) + .07) / .57);
  const k = new Kit();
  if (cop) k.add(new THREE.TorusGeometry(.235, .03, 8, 30), 0x11151f, 0, .0, 0, PI / 2, 0, 0, 1, .8, 1).box(.08, .06, .03, 0xe8d06a, 0, 0, .2).box(.07, .12, .06, 0x11151f, .24, -.05, .02);
  else k.add(new THREE.TorusGeometry(.088, .016, 8, 26), 0xbfa684, 0, .468, .005, PI / 2 - .1, 0, 0).add(new THREE.TorusGeometry(.172, .013, 8, 30), 0xbfa684, 0, -.055, 0, PI / 2, 0, 0, 1, .78, 1);
  P.torso.add(k.mesh());
  put(P.torso, new THREE.CylinderGeometry(.07, .08, .14, 16), mSkin, 0, .52, 0);
  // head
  P.head = grp(P.torso, 0, .54, 0); const hg = grp(P.head, 0, .29, 0); P.skull = hg;
  P.faces = { smile: faceTex(o, 'smile'), blink: faceTex(o, 'blink'), shock: faceTex(o, 'shock') };
  P.faceMat = std({ map: P.faces.smile, roughness: .62 });
  const head = put(hg, new THREE.SphereGeometry(.34, 48, 36), P.faceMat); head.scale.set(.95, 1.08, .97);
  // slimmer jaw and fuller cheeks
  { const a = head.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i) / .34, f = y < .1 ? 1 - Math.pow(.1 - y, 1.7) * .14 : 1; a.setX(i, a.getX(i) * f); if (y < -.2 && a.getZ(i) > 0) a.setZ(i, a.getZ(i) * (1 + (-y - .2) * .07)); } head.geometry.computeVertexNormals(); }
  const f = new Kit(), ear = .315;
  for (const s of [-1, 1]) f.ball(.085, o.skin, s * (ear + .015), -.02, -.01, .55, 1.12, .8, 0, s * -.2).ball(.05, o.shade, s * (ear + .045), -.015, .02, .4, 1, .7, 0, s * -.2);
  { const n = cop ? 1.25 : .82; f.ball(.04 * n, o.skin, 0, -.055, .325, 1, .85, .9).ball(.024 * n, o.skin, -.031 * n, -.064, .322).ball(.024 * n, o.skin, .031 * n, -.064, .322).ball(.026 * n, o.skin, 0, -.015, .325, .75, 1.9, .6); }
  hg.add(f.mesh(std({ vertexColors: true, roughness: .62 })));
  const h = new Kit();
  if (cop) {
    h.add(new THREE.SphereGeometry(.352, 30, 12, 0, PI * 2, 0, 1.25), o.hair, 0, .0, -.02, -.25, 0, 0)
      .cyl(.35, .345, .1, 0x10182c, 0, .2, 0, 0, 0, 0, 30).cyl(.44, .36, .11, 0x1d2c52, 0, .3, 0, -.06, 0, 0, 30).cyl(.1, .44, .05, 0x1d2c52, 0, .375, 0, -.06, 0, 0, 30)
      .add(new THREE.CylinderGeometry(.3, .32, .025, 24, 1, false, -1.2, 2.4), 0x0a0d14, 0, .155, .13, .28, 0, 0).ball(.05, 0xe9eef5, 0, .28, .385, 1, 1.1, .5)
      .ball(.075, o.hair, -.07, -.125, .32, 1.3, .55, .6, 0, .3).ball(.075, o.hair, .07, -.125, .32, 1.3, .55, .6, 0, -.3);
  } else {
    h.add(new THREE.SphereGeometry(.356, 40, 16, 0, PI * 2, 0, 1.12), o.hair, 0, .03, -.016, -.2, 0, 0);
    let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    // short textured crop, brushed forward
    const tuft = new THREE.IcosahedronGeometry(.03, 1); for (let i = 0; i < 460; i++) { const a = R() * PI * 2, th = Math.sqrt(R()) * 1.02, r = .356; const x = Math.sin(th) * Math.sin(a) * r, z = Math.sin(th) * Math.cos(a) * r - .03, y = Math.cos(th) * r + .034 + Math.sin(th) * Math.cos(a) * .05;
      h.add(tuft, R() > .7 ? 0x33201a : o.hair, x, y, z, .1 + th * Math.cos(a), (R() - .5) * .7, -th * Math.sin(a), .5, .5, 1.5); }
    // uneven little fringe
    for (let i = -6; i <= 6; i++) { const a = i * .13, d = [.0, .015, .03, .01, .035, .02, .045, .015, .03, .005, .02, .03, .0][i + 6];
      h.add(new THREE.ConeGeometry(.034, .1, 7), o.hair, Math.sin(a) * .312, .232 - d * .9, Math.cos(a) * .29, PI - .5, 0, a * .5 + (i % 2) * .22, 1, 1, .6); }
  }
  P.hair = h.mesh(std({ vertexColors: true, roughness: .75 })); hg.add(P.hair);
  // arms and legs
  const arm = s => { const sh = grp(P.torso, s * .2 * (cop ? 1.15 : 1), .385, 0); put(sh, capsule(.075, .062, .2), mShirt); const el = grp(sh, 0, -.2, 0); put(el, capsule(.063, .056, .17), mShirt);
    const hd = new Kit().ball(.06, o.skin, 0, -.235, .005, .85, 1.1, 1).ball(.024, o.skin, -s * .045, -.215, .03, 1, 1.6, 1).cyl(.06, .058, .03, cop ? 0x17223f : 0xbfa684, 0, -.185, 0); el.add(hd.mesh(std({ vertexColors: true, roughness: .7 }))); return [sh, el]; };
  const feet = []; P.boots = on => { for (const [a, b] of feet) { a.visible = !on; b.visible = on; } };
  const leg = s => { const hp = grp(body, s * .095 * fat, -.02, 0); put(hp, capsule(.1 * fat, .078, .25), mLeg); const kn = grp(hp, 0, -.26, 0); put(kn, capsule(.079, .066, .2), mShin);
    const w = cop ? 0x0c0e13 : 0x2f7fc4, a2 = cop ? 0x0c0e13 : 0xf7c531, so = cop ? 0x050608 : 0xffffff;
    const sk = new Kit().ball(.088, w, 0, -.275, .045, .82, .72, 1.42).cyl(.068, .074, .07, w, 0, -.225, 0).box(.145, .035, .25, so, 0, -.325, .045).box(.152, .03, .09, a2, 0, -.27, .03); if (!cop) sk.ball(.06, 0xd8332b, 0, -.28, .125, 1.1, .75, .9); const sm = sk.mesh(MAT.gloss); kn.add(sm); if (!cop) { const bm = bootKit(new Kit()).mesh(MAT.gloss); bm.visible = false; kn.add(bm); feet.push([sm, bm]); } return [hp, kn]; };
  [P.shL, P.elL] = arm(1); [P.shR, P.elR] = arm(-1); [P.hipL, P.knL] = leg(1); [P.hipR, P.knR] = leg(-1);
  if (cop) { const b = new Kit().cyl(.022, .026, .42, 0x0b0d12, 0, -.24, .16, PI / 2, 0, 0); P.elR.add(b.mesh(MAT.gloss)); root.scale.setScalar(1.22); }
  P.face = m => { if (P._f !== m) { P._f = m; P.faceMat.map = P.faces[m]; } };
  P.rest = () => { for (const j of [P.body, P.torso, P.head, P.shL, P.shR, P.elL, P.elR, P.hipL, P.hipR, P.knL, P.knR]) j.rotation.set(0, 0, 0); body.position.set(0, .62, 0); P.shL.rotation.z = .14; P.shR.rotation.z = -.14; };
  P.run = (p, a = 1) => { P.rest(); const s = Math.sin(p), c = Math.cos(p);
    P.hipL.rotation.x = -s * .95 * a - .15; P.hipR.rotation.x = s * .95 * a - .15; P.knL.rotation.x = .25 + Math.max(0, c) * 1.35 * a; P.knR.rotation.x = .25 + Math.max(0, -c) * 1.35 * a;
    P.shL.rotation.x = s * 1.05 * a; P.shR.rotation.x = -s * 1.05 * a; P.elL.rotation.x = P.elR.rotation.x = -1.45; P.shL.rotation.z = .2; P.shR.rotation.z = -.2;
    P.torso.rotation.set(.2 * a, s * .16, 0); P.head.rotation.set(-.14, -s * .12, Math.sin(p * 2) * .03); body.position.y = .6 + Math.abs(c) * .075 * a; };
  P.jump = v => { P.rest(); P.hipL.rotation.x = -1.25; P.knL.rotation.x = 1.5; P.hipR.rotation.x = .35; P.knR.rotation.x = .9; P.shL.rotation.set(-2.5, 0, .35); P.shR.rotation.set(-2.1, 0, -.5); P.elL.rotation.x = P.elR.rotation.x = -.4; P.torso.rotation.x = .12 + v * .015; };
  P.roll = k => { P.rest(); body.position.y = .36; body.rotation.x = k * PI * 2; P.hipL.rotation.x = P.hipR.rotation.x = -2.1; P.knL.rotation.x = P.knR.rotation.x = 2.2; P.torso.rotation.x = .75; P.head.rotation.x = .5; P.shL.rotation.x = P.shR.rotation.x = -1.2; P.elL.rotation.x = P.elR.rotation.x = -1.3; };
  // arms on the cart handle; legs keep running when a stride phase is given
  P.push = (time, wild, ph) => { P.run(ph, .85); P.torso.rotation.x = .22; P.head.rotation.set(-.22, Math.sin(time * 3) * .3 * wild, Math.sin(time * 4) * .1); for (const a of [P.shL, P.shR]) a.rotation.set(-1.2, 0, 0); P.elL.rotation.x = P.elR.rotation.x = -.4;
    if (wild > 1) { P.hipL.rotation.x = .9 + Math.sin(time * 15) * .35; P.hipR.rotation.x = .9 - Math.sin(time * 15) * .35; P.knL.rotation.x = P.knR.rotation.x = .4; }
    else if (wild && Math.sin(time * 1.3) > .1) { P.shR.rotation.set(-2.75, 0, -.35 + Math.sin(time * 13) * .35); P.elR.rotation.x = -.2; } };
  P.fly = time => { P.rest(); P.body.rotation.x = .62 + Math.sin(time * 3) * .08; P.body.rotation.z = Math.sin(time * 2.2) * .12; P.head.rotation.x = -.6; P.shL.rotation.set(-2.7, 0, .25); P.shR.rotation.set(-1.5, 0, -.25); P.elR.rotation.x = -1.1; P.hipL.rotation.x = .35 + Math.sin(time * 11) * .3; P.hipR.rotation.x = .35 - Math.sin(time * 11) * .3; P.knL.rotation.x = P.knR.rotation.x = .5; };
  P.setShoes = ([w, a, so, toe]) => { for (const f of feet) { const m = new Kit().ball(.088, w, 0, -.275, .045, .82, .72, 1.42).cyl(.068, .074, .07, w, 0, -.225, 0).box(.145, .035, .25, so, 0, -.325, .045).box(.152, .03, .09, a, 0, -.27, .03).ball(.06, toe, 0, -.28, .125, 1.1, .75, .9).mesh(MAT.gloss); m.visible = f[0].visible; f[0].parent.add(m); f[0].parent.remove(f[0]); f[0] = m; } };
  P.shock = time => { P.rest(); P.shL.rotation.set(-2.35, 0, .75); P.shR.rotation.set(-2.35, 0, -.75); P.elL.rotation.set(-1.75, 0, -.6); P.elR.rotation.set(-1.75, 0, .6); P.head.rotation.z = Math.sin(time * 18) * .05; P.torso.rotation.x = -.08; P.hipL.rotation.z = .12; P.hipR.rotation.z = -.12; };
  P.face('smile'); P.rest(); return P;
}

// ---------- golden serving cart: two oval glass trays, big spoked wheels in front, casters behind ----------
function makeCart(o = {}) {
  const RB = [0xe02b2b, 0xff8a1f, 0xffd21f, 0x2fbf5b, 0x36a3ff, 0x9b5de5]; let ri = 0;
  const g = grp(), G = o.G || 0xe0a045, L = o.L || 0xf3c878, W = .25, zB = -.34, zF = .5, oval = []; g.bits = []; g.wheels = []; g.goods = [];
  for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2, c = Math.cos(a), s = Math.sin(a), e = .72; oval.push([Math.sign(s) * Math.abs(s) ** e * W, (zB + zF) / 2 + Math.sign(c) * Math.abs(c) ** e * (zF - zB) / 2]); }
  const ring = (k, y, r, grow = 1) => oval.forEach((p, i) => { const G = o.rain ? RB[ri++ % 6] : o.G || 0xe0a045; const q = oval[(i + 1) % 28], m = (zB + zF) / 2; k.bar([p[0] * grow, y, m + (p[1] - m) * grow], [q[0] * grow, y, m + (q[1] - m) * grow], r, G); });
  const top = new Kit(), low = new Kit(), TY = .64, BY = .25;
  ring(top, TY, .016); ring(top, TY + .09, .013); ring(low, BY, .016); ring(low, BY + .09, .013);
  for (const s of [-1, 1]) {
    for (const z of [-.28, .1, .42]) { const x = s * (z === .1 ? W : W * .8); low.bar([x, z > .4 ? .2 : .1, z], [x, TY - .1, z], .017, G); top.bar([x, TY - .1, z], [x, TY + .1, z], .017, G).ball(.022, L, x, TY + .1, z); }
    top.bar([s * .2, TY, -.3], [s * .235, .76, -.34], .018, G).bar([s * .235, .76, -.34], [s * .22, .81, -.4], .018, G).bar([s * .22, .81, -.4], [s * .16, .82, -.46], .018, G); // curled push handle
    low.bar([s * .2, .1, -.28], [s * .2, .06, -.28], .012, G);
  }
  top.bar([-.17, .82, -.46], [.17, .82, -.46], .02, G); low.bar([-.3, .2, .3], [.3, .2, .3], .014, G).bar([-.2, .2, .42], [-.26, .2, .3], .012, G).bar([.2, .2, .42], [.26, .2, .3], .012, G);
  for (let i = 0; i < 3; i++) low.bar([-.2, .42, -.24 + i * .1], [.2, .42, -.24 + i * .1], .008, G); for (const x of [-.2, 0, .2]) low.bar([x, .42, -.24], [x, .42, -.04], .008, G); // bottle rack
  if (o.rocket) for (const s of [-1, 1]) low.cyl(.07, .07, .42, 0xf4f7f8, s * .34, .44, -.02, PI / 2, 0, 0).add(new THREE.ConeGeometry(.07, .16, 14), G, s * .34, .44, .27, PI / 2, 0, 0).cyl(.05, .075, .07, 0x23252b, s * .34, .44, -.26, PI / 2, 0, 0).add(new THREE.ConeGeometry(.05, .2, 10), 0xff9a1f, s * .34, .44, -.38, -PI / 2, 0, 0).bar([s * .24, .44, 0], [s * .34, .44, 0], .02, G);
  for (const k of [top, low]) { const m = k.mesh(MAT.gold); g.add(m); g.bits.push(m); }
  const sh = new THREE.Shape(oval.map(p => new THREE.Vector2(p[0], p[1]))), gg = new THREE.ShapeGeometry(sh), gm = new THREE.MeshStandardMaterial({ color: col(o.glass || 0xbfeee6), transparent: true, opacity: .5, roughness: .05, metalness: .2, side: THREE.DoubleSide });
  for (const y of [TY, BY]) { const m = new THREE.Mesh(gg, gm); m.rotation.x = PI / 2; m.position.y = y; g.add(m); g.bits.push(m); }
  const wheel = (x, r, z, big) => { const p = grp(g, x, r, z), k = new Kit(); if (big) { k.add(new THREE.TorusGeometry(r - .018, .02, 8, 32), o.tire || 0x17181c, 0, 0, 0, 0, PI / 2, 0).add(new THREE.TorusGeometry(r - .045, .012, 8, 32), G, 0, 0, 0, 0, PI / 2, 0).cyl(.035, .035, .06, L, 0, 0, 0, 0, 0, PI / 2); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.bar([0, 0, 0], [0, Math.sin(a) * (r - .045), Math.cos(a) * (r - .045)], .007, G); } } else k.cyl(r, r, .035, 0x23252b, 0, 0, 0, 0, 0, PI / 2); const m = k.mesh(big ? MAT.gold : MAT.matte); p.add(m); g.wheels.push(m); };
  wheel(-.3, .2, .3, 1); wheel(.3, .2, .3, 1); wheel(-.2, .045, -.28); wheel(.2, .045, -.28);
  const put = (m, x, y, z, r = 0, s = 1) => { m.position.set(x, y, z); m.rotation.y = r; m.scale.setScalar(s); g.add(m); g.goods.push(m); };
  put(bag(), -.1, TY + .16, .28, .3, .8); put(bag('nougat'), .09, TY + .16, .2, -.25, .8); put(can(), -.1, TY + .09, .02, .5, .6); put(can(), .07, TY + .09, -.04, 2, .6);
  const b = new Kit().cyl(.045, .05, .17, 0xf59a23, 0, .09, 0).cyl(.02, .045, .06, 0xf59a23, 0, .2, 0).cyl(.025, .025, .03, 0xe2571c, 0, .24, 0).box(.1, .15, .08, 0xe77fae, .14, .08, .02).box(.1, .02, .06, 0xf6c3da, .14, .165, .02).mesh(MAT.gloss); put(b, -.06, BY, .2);
  return g;
}
// cola can, football boots, and the x2 medal
let _can; function can() { if (!_can) { const t = tex(512, 256, (c, W, H) => { c.fillStyle = '#c8161d'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; for (const x of [0, 256]) { c.beginPath(); c.moveTo(x, 205); c.quadraticCurveTo(x + 80, 150, x + 140, 200); c.quadraticCurveTo(x + 200, 240, x + 256, 205); c.lineTo(x + 256, 222); c.quadraticCurveTo(x + 200, 258, x + 140, 218); c.quadraticCurveTo(x + 80, 170, x, 222); c.fill(); c.font = 'italic 900 88px Rubik,Arial'; c.textAlign = 'center'; c.fillText('קולה', x + 128, 130); } }); const g = new THREE.CylinderGeometry(.11, .11, .28, 24, 1, true); _can = [g, new THREE.MeshStandardMaterial({ map: t, roughness: .3, metalness: .3 }), new Kit().cyl(.085, .11, .03, 0xdde2e6, 0, .155, 0, 0, 0, 0, 24).cyl(.11, .085, .03, 0xdde2e6, 0, -.155, 0, 0, 0, 0, 24).box(.05, .008, .07, 0xaab0b6, 0, .174, .01).geo()]; }
  const g = grp(), a = new THREE.Mesh(_can[0], _can[1]), b = new THREE.Mesh(_can[2], MAT.metal); a.castShadow = true; g.add(a, b); return g; }
function bootKit(k, x = 0, y = 0) { const B = 0x18b3ff, Y = 0xffe01b; k.ball(.088, B, x, y - .275, .05, .82, .72, 1.5).cyl(.07, .075, .09, B, x, y - .22, 0).box(.135, .025, .25, 0x10151c, x, y - .325, .045).box(.16, .035, .05, Y, x, y - .275, .0).box(.16, .035, .05, Y, x, y - .275, .075).ball(.05, Y, x, y - .28, .16, 1, .6, .6); for (const [a, b] of [[-.045, -.05], [.045, -.05], [-.045, .06], [.045, .06], [0, .14]]) k.cyl(.016, .011, .04, Y, x + a, y - .352, b); return k; }
// snack bag: our own plain design
const _bag = {}; function bag(kind = 'bamba') {
  if (!_bag[kind]) { const n = kind === 'nougat', A = n ? '#5b2c14' : '#d8232a', B = n ? '#ffe3b0' : '#ffcb1f', g = new THREE.BoxGeometry(.26, .36, .1, 8, 8, 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const e = (1 - Math.pow(Math.abs(a.getX(i)) / .13, 4)) * (1 - Math.pow(Math.abs(a.getY(i)) / .18, 4)); a.setZ(i, a.getZ(i) * (.15 + e * 1.15)); } g.computeVertexNormals();
    _bag[kind] = [g, std({ roughness: .4, map: tex(256, 360, (c, W, H) => { c.fillStyle = A; c.fillRect(0, 0, W, H); c.fillStyle = B; c.beginPath(); c.ellipse(128, 180, 112, 86, -.15, 0, 7); c.fill(); c.fillStyle = A; c.textAlign = 'center'; c.font = '900 ' + (n ? 60 : 74) + 'px Rubik,Arial'; c.fillText('במבה', 128, n ? 176 : 204); if (n) c.fillText('נוגט', 128, 232); for (const [x, y] of [[60, 308], [126, 322], [196, 304]]) { c.fillStyle = '#f3b04a'; c.beginPath(); c.ellipse(x, y, 32, 15, .4, 0, 7); c.fill(); if (n) { c.fillStyle = '#4a2110'; c.beginPath(); c.ellipse(x + 22, y + 6, 10, 9, .4, 0, 7); c.fill(); } } }) })]; }
  const m = new THREE.Mesh(..._bag[kind]); m.castShadow = true; return m;
}
// one Bamba puff: bent, bumpy, toasted peanut yellow
const puffGeo = (() => {
  const c = new THREE.CatmullRomCurve3([[-.26, -.07, 0], [-.13, .05, .02], [.02, .1, 0], [.16, .04, -.02], [.26, -.1, 0]].map(a => new THREE.Vector3(...a))), g = new THREE.TubeGeometry(c, 18, .1, 10), k = new Kit();
  k.add(g, 0xf7b544).ball(.1, 0xf7b544, -.26, -.07, 0).ball(.1, 0xf7b544, .26, -.1, 0); const G = k.geo(), p = G.attributes.position, C = G.attributes.color;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 41 + y * 23) * Math.sin(y * 37 + z * 31) * Math.sin(z * 43 + x * 17); p.setXYZ(i, x + n * .012, y * (1 + n * .18), z * (1 + n * .22)); const d = 1 + n * .35; C.setXYZ(i, C.getX(i) * d, C.getY(i) * d * .98, C.getZ(i) * d); }
  G.computeVertexNormals(); return G;
})();
// nougat puff: dark roasted shell with the cream showing at both ends
const nougatGeo = (() => { const G = puffGeo.clone(), C = G.attributes.color = puffGeo.attributes.color.clone(), P = G.attributes.position, a = col(0x6b3413), b = col(0xffdfa3); for (let i = 0; i < C.count; i++) { const e = Math.abs(P.getX(i)) > .285 || (Math.abs(P.getX(i)) < .05 && P.getY(i) > .12), c = e ? b : a, d = .85 + (i * 7 % 10) / 33; C.setXYZ(i, c.r * d, c.g * d, c.b * d); } return G; })();
const puffMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, emissive: col(0x9a4a00), emissiveIntensity: .45 });

// ---------- street furniture, trams, obstacles ----------
const signPlane = (w, h, pw, ph, f, basic) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map: tex(pw, ph, f) }) : std({ map: tex(pw, ph, f) }));
const PRE = {}; // prefabs, built by buildPrefabs()
const TRAM_H = 2.75;
function tram(num, dest, len) {
  const g = grp(), k = new Kit(), Y = 0xfdc60b, R = 0xd81f26, D = 0x1c232c, W = 2.06; // front faces +z, spans z 0..-len
  k.box(W - .1, .3, len - .3, 0x2a2c31, 0, .2, -len / 2).box(W, .62, len - .5, R, 0, .62, -len / 2).box(W, .34, len - .5, Y, 0, 1.08, -len / 2).box(W + .012, .07, len - .5, 0xfff3c4, 0, .93, -len / 2);
  k.box(W - .04, .95, len - .6, D, 0, 1.72, -len / 2).box(W, .46, len - .5, Y, 0, 2.38, -len / 2).box(W - .3, .16, len - 1, 0xb9bec4, 0, 2.66, -len / 2);
  for (let z = -1.5; z > -len + .8; z -= 1.55) for (const s of [-1, 1]) k.box(.05, .98, .13, Y, s * (W / 2 - .01), 1.72, z);
  for (let z = -2.3; z > -len + 1.5; z -= 4.65) for (const s of [-1, 1]) k.box(.04, 1.95, 1.2, R, s * (W / 2), 1.3, z).box(.05, 1.15, .48, 0x6d8ca3, s * (W / 2 + .005), 1.55, z - .28).box(.05, 1.15, .48, 0x6d8ca3, s * (W / 2 + .005), 1.55, z + .28);
  for (const e of [0, 1]) { const z = e ? -len + .24 : -.24, d = e ? -1 : 1; // rounded noses
    k.add(new THREE.CylinderGeometry(W / 2, W / 2, .62, 24, 1, false, -PI / 2, PI), R, 0, .62, z, 0, e ? PI : 0, 0, 1, 1, .3).add(new THREE.CylinderGeometry(W / 2, W / 2, .34, 24, 1, false, -PI / 2, PI), Y, 0, 1.08, z, 0, e ? PI : 0, 0, 1, 1, .3)
      .add(new THREE.CylinderGeometry(W / 2 - .05, W / 2, 1.05, 24, 1, false, -PI / 2, PI), D, 0, 1.75, z, 0, e ? PI : 0, 0, 1, 1, .28).add(new THREE.CylinderGeometry(W / 2 - .12, W / 2 - .04, .4, 24, 1, false, -PI / 2, PI), Y, 0, 2.42, z, 0, e ? PI : 0, 0, 1, 1, .27);
    for (const s of [-1, 1]) k.ball(.13, e ? 0xff5040 : 0xfffbe0, s * .62, .72, z + d * .23, 1.3, .8, .5);
    k.box(1.5, .14, .12, 0x22252b, 0, .34, z + d * .28); }
  for (const s of [-1, 1]) k.box(.1, .34, .12, 0x22252b, s * 1.13, 1.9, -.12);
  for (let z = -3; z > -len + 2; z -= 5) k.box(1.1, .2, 1.9, 0xdfe2e5, 0, 2.72, z);
  g.add(k.mesh(MAT.gloss));
  const s = signPlane(1.3, .3, 520, 120, (c, W, H) => { c.fillStyle = '#16120a'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffb31a'; c.font = '700 74px Rubik,Arial'; c.textBaseline = 'middle'; c.direction = 'ltr'; c.fillText(num, 16, 64); c.font = '700 50px Rubik,Arial'; c.fillText(dest, 128, 64, 380); }, true);
  s.position.set(0, 2.4, .045); g.add(s);
  const n = signPlane(.34, .34, 128, 128, (c) => { c.fillStyle = '#fdc60b'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#d81f26'; c.textAlign = 'center'; c.font = '900 76px Rubik,Arial'; c.fillText(num, 64, 92); }); n.position.set(0, 1.06, .075); g.add(n);
  return g;
}
function facade(o) {
  return tex(768, 1024, (g, W, H) => { // 10 wide, 13.3 high
    g.fillStyle = o.c; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? '#ffffff0d' : '#0000000a'; g.fillRect(Math.random() * W, Math.random() * H, 40 + Math.random() * 90, 14 + Math.random() * 30); }
    const tr = o.t || '#fff4de', gy = 730, F = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    F(o.g || '#e7d9bf', 0, gy, W, H - gy); for (let y = gy + 34; y < H; y += 34) F('#0000001c', 0, y, W, 3);
    F(tr, 0, gy - 18, W, 24); F('#00000030', 0, gy + 6, W, 7); F(tr, 0, 0, W, 26); F('#00000026', 0, 26, W, 8);
    if (o.st !== 1) for (const x of [0, W - 34]) F(tr, x, 0, 34, gy);
    const n = o.n || 4, rows = o.r || 3, cw = W / n, rh = (gy - 60) / rows;
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
      const w = cw * .42, h = rh * .6, x = i * cw + (cw - w) / 2, y = 52 + r * rh + rh * .16;
      F('#00000024', x - 10, y - 6, w + 30, h + 20); F(tr, x - 13, y - 13, w + 26, h + 24);
      const gl = g.createLinearGradient(x, y, x + w, y + h); gl.addColorStop(0, '#9fc4d8'); gl.addColorStop(.5, '#4d6f85'); gl.addColorStop(1, '#2f4a5c'); g.fillStyle = gl; g.fillRect(x, y, w, h);
      if ((i * 7 + r * 3) % 5 === 0) F('#ffe2a0cc', x, y, w, h); F(tr, x + w / 2 - 4, y, 8, h); F(tr, x, y + h * .33, w, 7);
      if (o.st === 2 || r === 1) { g.fillStyle = tr; g.beginPath(); if (o.st === 1) g.arc(x + w / 2, y - 12, w / 2 + 12, PI, 0); else { g.moveTo(x - 20, y - 16); g.lineTo(x + w / 2, y - 44); g.lineTo(x + w + 20, y - 16); } g.fill(); }
      F(tr, x - 20, y + h + 8, w + 40, 12);
      if ((i + r) % 3 === 0) for (let q = 0; q < 16; q++) { g.fillStyle = ['#d6303a', '#4b8a3a', '#f4f0e6', '#4b8a3a'][q % 4]; g.beginPath(); g.arc(x + Math.random() * w, y + h + 2 - Math.random() * 14, 7, 0, 7); g.fill(); }
      if (o.orn && r) { g.strokeStyle = o.orn; g.lineWidth = 5; g.beginPath(); g.arc((i + 1) * cw, y + h / 2, 16, 0, 7); g.moveTo((i + 1) * cw, y + 20); g.lineTo((i + 1) * cw, y + h - 20); g.stroke(); }
    }
    // shop front
    F(o.s, 40, gy + 40, W - 80, 62); g.fillStyle = '#fff8e6'; g.textAlign = 'center'; g.direction = 'ltr'; g.font = '900 46px Rubik,Georgia'; g.fillText(o.shop, W / 2, gy + 88, W - 120);
    for (const [x, w] of [[50, 250], [W - 300, 250]]) { F(o.s, x - 8, gy + 112, w + 16, H - gy - 112); const gl = g.createLinearGradient(0, gy, 0, H); gl.addColorStop(0, '#ffe9b4'); gl.addColorStop(1, '#c98b4b'); g.fillStyle = gl; g.fillRect(x + 6, gy + 122, w - 12, 140); for (let q = 0; q < 6; q++) F(['#b5432f', '#5d7a3d', '#e8b04b', '#7b4a2c'][q % 4], x + 20 + q * 36, gy + 214, 26, 44); F(o.s, x + w / 2 - 4, gy + 112, 8, 180); }
    F('#4a2b1b', W / 2 - 60, gy + 112, 120, 200); F('#86b0c2', W / 2 - 44, gy + 130, 88, 90); F('#e8c15a', W / 2 + 34, gy + 236, 8, 22);
    const sh = g.createLinearGradient(0, H - 70, 0, H); sh.addColorStop(0, '#0000'); sh.addColorStop(1, '#00000040'); g.fillStyle = sh; g.fillRect(0, H - 70, W, 70);
  });
}
// gabled roof ridge running along x
function roof(k, w, d, h, y, c, z = 0) { const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.deleteAttribute('uv'); return k.add(g, c, 0, y, z, 0, PI / 2, 0); }
function house(o) {
  const g = grp(), k = new Kit(), W = 10, H = o.h, D = 7; g.userData.o = o; const tr = o.t || '#fff4de'; // front at z = 0
  k.box(W - .02, H, D, o.c, 0, H / 2, -D / 2 - .02).box(W, .35, .5, tr, 0, H, .1).box(W, .2, .8, tr, 0, H + .22, .1);
  roof(k, W, D + .9, 3, H + .3, o.roof || 0xb5452c, -D / 2 + .1);
  for (const x of [-3, 0, 3]) k.box(1.1, 1.2, 1.5, o.c, x, H + 1.1, -1.2).box(.7, .8, .05, 0x38566a, x, H + 1.1, -.43).box(1.4, .12, 1.8, 0x8d3322, x, H + 1.75, -1.1);
  k.box(.7, 1.5, .7, 0xa55a42, 3.9, H + 2.9, -4).box(.7, 1.5, .7, 0xa55a42, -3.6, H + 2.9, -4.2);
  if (o.aw) for (let i = 0; i < 8; i++) for (const x of [-2.9, 2.9]) k.box(.41, .05, 1.1, i % 2 ? 0xfff6e2 : o.aw, x - 1.44 + i * .41, 2.72, .5, .45, 0, 0);
  if (o.bal) { k.box(3, .14, .9, tr, 0, H * .36 + .3, .45); for (let x = -1.4; x <= 1.41; x += .2) k.box(.04, .7, .04, 0x23262b, x, H * .36 + .75, .86); k.box(3, .06, .06, 0x23262b, 0, H * .36 + 1.1, .86); }
  g.add(k.mesh());
  const f = new THREE.Mesh(new THREE.PlaneGeometry(W, H), std({ map: facade(o), roughness: .9 })); f.position.set(0, H / 2, .005); f.receiveShadow = true; g.add(f); return g;
}
function castle() { // Royal Castle: long salmon wing, clock tower with a dark green helm
  const g = grp(), k = new Kit(), C = 0xd0705a, S = 0xf3e2c7, W = 40, H = 11;
  k.box(W, H, 8, C, 0, H / 2, -4).box(W + .3, .5, .7, S, 0, H, .1).box(W, .5, .3, S, 0, .5, .05).box(W, .18, .2, S, 0, 4.3, .05); roof(k, W, 9, 3.4, H + .2, 0xa63f2b, -4);
  for (let x = -18; x <= 18; x += 2.57) if (Math.abs(x) > 3) for (const y of [2.4, 5.9, 9]) k.box(1.25, 1.95, .16, S, x, y, .04).box(.86, 1.5, .2, 0x3d5a6e, x, y, .05).box(.07, 1.5, .24, S, x, y, .05).box(.86, .07, .24, S, x, y + .2, .05);
  for (const x of [-19.8, 19.8]) for (let y = .5; y < H; y += .9) k.box(.7, .5, .3, S, x, y, .06);
  k.box(5, 20, 5, C, 0, 10, -2.1); for (const y of [11, 15.5, 20]) k.box(5.5, .45, 5.5, S, 0, y, -2.1); for (const x of [-2.4, 2.4]) for (let y = .5; y < 20; y += .95) k.box(.6, .5, .3, S, x, y, .42);
  k.box(2.1, 3.4, .3, S, 0, 1.7, .42).box(1.5, 2.9, .34, 0x4a2b1b, 0, 1.45, .44); for (const y of [6.5, 9]) k.box(1.3, 1.7, .2, S, 0, y, .45).box(.9, 1.3, .24, 0x3d5a6e, 0, y, .46);
  k.cyl(1.55, 1.55, .2, 0x20242b, 0, 17.8, .5, PI / 2, 0, 0, 30).cyl(1.35, 1.35, .26, 0xf7f0dd, 0, 17.8, .5, PI / 2, 0, 0, 30).box(.13, 1, .3, 0xc9972c, 0, 18.2, .52).box(.8, .13, .3, 0xc9972c, .33, 17.8, .52);
  const G = 0x3f6b5c; k.cyl(1.7, 3.3, 2, G, 0, 21.2, -2.1, 0, PI / 8, 0, 8).ball(1.75, G, 0, 22.6, -2.1, 1, .8, 1).cyl(.8, .9, 1.8, S, 0, 24.3, -2.1, 0, 0, 0, 8).cyl(.15, 1.2, 1.3, G, 0, 25.8, -2.1, 0, 0, 0, 8).cyl(.03, .12, 3.4, 0xd9a72e, 0, 27.8, -2.1).ball(.25, 0xd9a72e, 0, 27, -2.1);
  g.add(k.mesh()); return g;
}
function column() { // King Sigismund III on his column
  const k = new Kit(), S = 0xcfc4b2, B = 0x4d6b5e;
  k.box(3.4, .3, 3.4, S, 0, .15, 0).box(2.7, .3, 2.7, S, 0, .45, 0).box(1.9, 1.9, 1.9, 0xbfb29c, 0, 1.55, 0).box(2.2, .25, 2.2, S, 0, 2.6, 0).cyl(.46, .55, 6.4, 0xd8cfc0, 0, 5.9, 0, 0, 0, 0, 22).box(1.35, .4, 1.35, B, 0, 9.3, 0).box(.9, .4, .9, B, 0, 9.65, 0);
  for (const a of [0, 1, 2, 3]) k.ball(.28, B, Math.cos(a * PI / 2 + PI / 4) * .95, 2.95, Math.sin(a * PI / 2 + PI / 4) * .95, 1.2, .9, 1.2);
  k.cyl(.17, .42, 1.3, B, 0, 10.4, 0).ball(.3, B, 0, 11, 0, 1, 1, .8).ball(.19, B, 0, 11.45, 0).cyl(.17, .14, .15, 0xd9a72e, 0, 11.65, 0).bar([.42, 9.9, .2], [.42, 12.9, .2], .045, 0xd9a72e).bar([.22, 12.4, .2], [.62, 12.4, .2], .045, 0xd9a72e).bar([.2, 11.1, 0], [.42, 10.9, .2], .1, B).bar([-.2, 11.1, 0], [-.55, 10.6, .25], .1, B).bar([-.55, 10.6, .25], [-.75, 11.5, .5], .035, 0xd9a72e);
  return k.mesh();
}
function mermaid() { // Syrenka, the mermaid of Warsaw with sword and shield
  const k = new Kit(), B = 0x5d8272, S = 0xbfb29c;
  k.cyl(1.5, 1.7, .4, S, 0, .2, 0, 0, 0, 0, 24).cyl(.8, 1, 1.3, S, 0, 1, 0, 0, 0, 0, 20).ball(.5, B, 0, 1.9, 0, 1.2, .7, 1);
  for (let i = 0; i < 9; i++) k.ball(.34 - i * .028, B, Math.sin(i * .5) * .85, 1.85 + Math.sin(i * .7) * .22 + i * .03, -.1 - i * .03); k.ball(.3, B, -1, 2.35, -.35, .5, 1.2, .3, 0, .6).ball(.3, B, -.65, 2.45, -.35, .5, 1.2, .3, 0, -.6);
  k.cyl(.2, .28, .8, B, 0, 2.5, .05).ball(.27, B, 0, 2.85, .05, 1, .8, .8).ball(.2, B, 0, 3.25, .05).ball(.25, B, 0, 3.2, -.07, 1, 1.25, .7).bar([-.22, 2.9, .05], [-.5, 3.5, .15], .075, B).bar([-.5, 3.5, .15], [-.3, 4.7, .1], .04, 0xd9a72e).bar([.22, 2.9, .05], [.5, 2.6, .35], .075, B).cyl(.42, .42, .08, 0xd9a72e, .5, 2.6, .45, PI / 2, 0, 0, 22);
  return k.mesh(MAT.gloss);
}
function palace() { // Palace of Culture and Science, far down the street
  const k = new Kit(), C = 0xd9c7a6, D = 0xbda784;
  k.box(62, 18, 20, C, 0, 9, 0).box(40, 26, 18, C, 0, 13, 0); for (const x of [-27, 27]) k.box(11, 27, 14, C, x, 13, 2).box(7, 5, 9, D, x, 29, 2).cyl(.1, 1.6, 7, D, x, 35, 2);
  k.box(21, 62, 17, C, 0, 31, 0).box(17, 74, 14, C, 0, 37, 0).box(12.5, 86, 11, C, 0, 43, 0).box(9, 92, 8, C, 0, 46, 0);
  for (const [w, y, d] of [[21, 62, 17], [17, 74, 14], [12.5, 86, 11]]) for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(.1, .9, 5, D, sx * (w / 2 - 1), y + 2.3, sz * (d / 2 - 1), 0, 0, 0, 6);
  for (let x = -9.5; x <= 9.5; x += 1.9) k.box(.7, 56, .5, 0x8c8272, x, 31, 8.5); for (let x = -5; x <= 5; x += 1.66) k.box(.6, 12, .5, 0x8c8272, x, 67, 7);
  k.cyl(3.2, 3.2, .6, 0xf7efdc, 0, 80, 5.7, PI / 2, 0, 0, 30).box(.4, 2.6, .8, 0x2b2b2b, 0, 81, 5.8).box(2, .4, .8, 0x2b2b2b, .8, 80, 5.8).cyl(2, 3.4, 6, D, 0, 95, 0, 0, 0, 0, 8).cyl(.25, 1.6, 26, 0xcfc3ad, 0, 110, 0, 0, 0, 0, 8);
  const m = k.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: col(0x8fb6d0), emissiveIntensity: .34 }), false); m.receiveShadow = false; return m;
}
function policeCar() {
  const g = grp(), k = new Kit(), S = 0xd6dbe0, B = 0x1747a6;
  k.box(1.8, .5, 4.2, S, 0, .6, 0).box(1.7, .16, 4.1, 0x23262b, 0, .32, 0).box(1.82, .2, 4.22, B, 0, .66, 0).box(1.5, .52, 2.1, 0x24313d, 0, 1.1, -.2).box(1.52, .08, 1.7, S, 0, 1.38, -.2).box(1.62, .1, 1.1, S, 0, .88, 1.45);
  for (const s of [-1, 1]) { for (const z of [-1.3, 1.3]) k.cyl(.34, .34, .24, 0x17181c, s * .82, .34, z, 0, 0, PI / 2, 20).cyl(.18, .18, .26, 0xc9ced3, s * .82, .34, z, 0, 0, PI / 2); k.box(.07, .55, .09, S, s * .74, 1.1, .1).ball(.15, 0xfffbe0, s * .62, .66, 2.08, 1.2, .8, .4).box(.08, .12, .2, S, s * .95, .98, .65); }
  k.box(1.1, .08, .26, 0x23262b, 0, 1.46, -.1); g.add(k.mesh(MAT.gloss)); g.lights = [];
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.46, .15, .22), new THREE.MeshBasicMaterial({ color: 0x1746ff })); m.position.set(s * .3, 1.56, -.1); g.add(m); g.lights.push(m); }
  const sg = signPlane(.95, .24, 400, 100, c => { c.fillStyle = '#d6dbe0'; c.fillRect(0, 0, 400, 100); c.fillStyle = '#1747a6'; c.font = '900 84px Rubik,Arial'; c.textAlign = 'center'; c.direction = 'ltr'; c.fillText('POLICJA', 200, 80, 380); }); sg.rotation.x = -PI / 2; sg.position.set(0, .94, 1.45); g.add(sg); return g;
}
function buildPrefabs() {
  const shops = ['KAWIARNIA', 'PĄCZKI', 'PIEROGI', 'KSIĘGARNIA', 'LODY', 'APTEKA', 'CUKIERNIA', 'BAR MLECZNY', 'KWIATY', 'PIEKARNIA'];
  PRE.houses = [
    { c: '#e8b65c', s: '#7a2f22', h: 13.3, aw: 0xc23b2c }, { c: '#d98a6a', s: '#3d5a45', h: 12, st: 1, aw: 0x3d7a55, n: 3 }, { c: '#f0dcae', s: '#28466b', h: 14.2, st: 2, r: 4, bal: 1, roof: 0x9c3b28 }, { c: '#a9c4a0', s: '#6b3b23', h: 12.6, orn: '#fff4de' },
    { c: '#c96552', s: '#2c2b33', h: 14.6, t: '#f7e6cb', st: 1, r: 4, aw: 0xe0a52e }, { c: '#e6c6b4', s: '#8a2b3b', h: 11.6, st: 2, n: 3, bal: 1 }, { c: '#8fb3c4', s: '#a33b2a', h: 13, orn: '#ffffff', aw: 0x28466b }, { c: '#f2cf7d', s: '#41603a', h: 15, r: 4, n: 5, roof: 0x8f3524 },
    { c: '#b9533f', s: '#d9a032', h: 12.8, st: 2, t: '#f3e2c7', orn: '#f3e2c7' }, { c: '#ece3cf', s: '#5c3b6b', h: 13.8, st: 1, bal: 1, aw: 0x7b4a8c }].map((o, i) => house(Object.assign(o, { shop: shops[i] })));
  PRE.castle = castle(); PRE.column = column(); PRE.mermaid = mermaid();
  PRE.trams = [tram('17', 'PL. ZAMKOWY', 14), tram('4', 'STARE MIASTO', 14), tram('26', 'WOLA', 21)]; PRE.trams[0].len = PRE.trams[1].len = 14; PRE.trams[2].len = 21;
  { const k = new Kit(); k.box(1.9, .1, 5.8, 0x8a5a34, 0, TRAM_H / 2, 2.6, Math.atan2(TRAM_H, 5.1), 0, 0); for (const s of [-1, 1]) k.box(.12, .16, 5.85, 0xfdc60b, s * .93, TRAM_H / 2 + .08, 2.6, Math.atan2(TRAM_H, 5.1), 0, 0).box(.12, 2.5, .12, 0x6b4426, s * .8, 1.25, .5).box(.1, 1.3, .1, 0x6b4426, s * .8, .65, 2.6); for (let i = 1; i < 9; i++) k.box(1.75, .05, .09, 0x6b4426, 0, TRAM_H * (1 - i / 9) + .08, .05 + i / 9 * 5.1, .49, 0, 0); PRE.ramp = k.mesh(); }
  const stripes = (k, w, h, y, z = 0) => { const n = 8; for (let i = 0; i < n; i++) k.box(w / n, h, .1, i % 2 ? 0xfffaf0 : 0xe02b2b, -w / 2 + (i + .5) * w / n, y, z); };
  { const k = new Kit(); stripes(k, 2, .32, .78); stripes(k, 2, .2, .36); for (const s of [-1, 1]) k.box(.1, .95, .1, 0x3a3d43, s * .85, .47, 0).box(.24, .08, .7, 0x3a3d43, s * .85, .04, 0).ball(.1, 0xffa51f, s * .85, 1.04, 0); PRE.low1 = k.mesh(MAT.gloss); }
  { const k = new Kit().box(2, .5, .7, 0x8a5a34, 0, .3, 0).box(2.06, .1, .76, 0x6b4426, 0, .56, 0); for (let i = 0; i < 26; i++) k.ball(.12, [0xd6303a, 0xf7c531, 0xfff4e0, 0x4b8a3a, 0x3f7a35][i % 5], -.9 + Math.random() * 1.8, .68 + Math.random() * .16, -.24 + Math.random() * .48); PRE.low2 = k.mesh(); }
  { const k = new Kit(); for (const s of [-1, 1]) k.box(.14, 2.9, .14, 0x3a3d43, s * .98, 1.45, 0).box(.4, .1, .7, 0x3a3d43, s * .98, .05, 0); stripes(k, 2, .22, 1.24, .02); const g = grp(); g.add(k.mesh(MAT.gloss));
    const t = (a, b, c1, c2) => { const q = g.clone(), s = signPlane(1.9, 1.35, 512, 364, (c, W, H) => { c.fillStyle = c1; c.fillRect(0, 0, W, H); c.fillStyle = c2; c.fillRect(14, 14, W - 28, 8); c.fillRect(14, H - 22, W - 28, 8); c.textAlign = 'center'; c.direction = 'ltr'; c.font = '900 92px Rubik,Arial'; c.fillText(a, W / 2, 168, W - 50); c.font = '700 58px Rubik,Arial'; c.fillText(b, W / 2, 268, W - 50); }); s.position.set(0, 2.06, .06); const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.38, .08), std({ color: col(c1) })); b2.position.set(0, 2.06, 0); b2.castShadow = true; q.add(s, b2); return q; };
    PRE.high = [t('REMONT', 'ulicy', '#f6a81c', '#2b1410'), t('WARSZAWA', 'wita!', '#d8232a', '#ffcb1f')]; }
  { const k = new Kit(); // obwarzanki pretzel stand
    k.box(1.7, 1, 1.2, 0x2f6fae, 0, .65, 0).box(1.8, .1, 1.3, 0xf4ead2, 0, 1.18, 0).box(1.5, .7, .9, 0xbfd9e6, 0, 1.55, 0).box(1.6, .06, 1, 0xf4ead2, 0, 1.92, 0); for (const s of [-1, 1]) k.cyl(.3, .3, .1, 0x22252b, s * .9, .3, .1, 0, 0, PI / 2, 20).box(.06, 1.5, .06, 0x6b4426, s * .8, 2, .55).box(.06, 1.5, .06, 0x6b4426, s * .8, 2, -.55);
    for (let i = 0; i < 8; i++) k.box(.25, .07, 1.7, i % 2 ? 0xfff6e2 : 0xd8232a, -.875 + i * .25, 2.78, 0); for (let i = 0; i < 12; i++) k.add(new THREE.TorusGeometry(.12, .045, 7, 14), 0xb8742c, -.55 + (i % 4) * .37, 1.35 + (i / 4 | 0) * .2, .47); const g = grp(); g.add(k.mesh());
    const s = signPlane(1.5, .36, 400, 96, c => { c.fillStyle = '#fff6e2'; c.fillRect(0, 0, 400, 96); c.fillStyle = '#a2281f'; c.font = '900 52px Rubik,Arial'; c.textAlign = 'center'; c.direction = 'ltr'; c.fillText('OBWARZANKI', 200, 66, 370); }); s.position.set(0, .72, .615); g.add(s); PRE.block = [g]; }
  { const k = new Kit(); k.cyl(.95, .95, 2.35, 0x3f6650, 0, 1.25, 0, 0, 0, 0, 26).cyl(1.08, 1.08, .16, 0x2c4a3a, 0, .1, 0, 0, 0, 0, 26).cyl(1.1, 1, .2, 0x2c4a3a, 0, 2.5, 0, 0, 0, 0, 26).cyl(.12, 1, .6, 0x2c4a3a, 0, 2.9, 0, 0, 0, 0, 26).ball(.13, 0xd9a72e, 0, 3.25, 0); const g = grp(); g.add(k.mesh()); // poster pillar
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.96, .96, 1.8, 30, 1, true), std({ map: tex(1024, 320, (c, W, H) => { const P = [['CHOPIN', '#f2d9a0', '#3a2148'], ['KINO', '#d8232a', '#fff'], ['JAZZ', '#1c3f6e', '#ffcb1f'], ['TEATR', '#f4efe2', '#a2281f'], ['CYRK', '#f6a81c', '#2b1410']]; P.forEach(([t, b, f], i) => { const w = W / 5; c.fillStyle = b; c.fillRect(i * w + 5, 8, w - 10, H - 16); c.fillStyle = f; c.textAlign = 'center'; c.direction = 'ltr'; c.font = '900 48px Rubik,Arial'; c.fillText(t, i * w + w / 2, 90, w - 24); c.beginPath(); c.arc(i * w + w / 2, 190, 52, 0, 7); c.fill(); }); }) })); m.position.y = 1.3; g.add(m); PRE.block.push(g); }
  { const k = new Kit(), I = 0x22302c; k.cyl(.16, .24, .5, I, 0, .25, 0).cyl(.055, .09, 3.6, I, 0, 2.2, 0); for (const s of [-1, 1]) k.bar([0, 3.7, 0], [s * .55, 3.95, 0], .035, I).cyl(.16, .1, .34, 0xfff3cf, s * .55, 4.2, 0, 0, 0, 0, 8).cyl(.03, .2, .18, I, s * .55, 4.46, 0, 0, 0, 0, 8); k.cyl(.18, .12, .38, 0xfff3cf, 0, 4.35, 0, 0, 0, 0, 8).cyl(.03, .22, .2, I, 0, 4.64, 0, 0, 0, 0, 8); PRE.lamp = k.mesh(); }
  { const k = new Kit(); k.box(1.2, .6, 1.2, 0x9a9184, 0, .3, 0).cyl(.1, .14, 2.2, 0x6b4a33, 0, 1.5, 0); for (let i = 0; i < 9; i++) k.add(new THREE.IcosahedronGeometry(.75, 1), [0x5f9440, 0x74a84a, 0x4d8038][i % 3], Math.sin(i * 2.4) * .6, 3 + (i % 3) * .5, Math.cos(i * 2.4) * .6); PRE.tree = k.mesh(); }
  { const k = new Kit(); for (const [x, c] of [[0, 0xd8232a]]) { k.cyl(.04, .04, 2.5, 0xeeeeee, x, 1.25, 0); for (let i = 0; i < 8; i++) k.add(new THREE.ConeGeometry(1.35, .55, 4, 1, true, i * PI / 4, PI / 4), i % 2 ? 0xfff6e2 : c, x, 2.5, 0); } k.cyl(.5, .5, .05, 0x8a5a34, 0, .78, 0).cyl(.2, .25, .05, 0x333333, 0, .03, 0); for (const s of [-1, 1]) k.box(.42, .05, .42, 0xc98b4b, 0, .48, s * .85).box(.42, .5, .05, 0xc98b4b, 0, .75, s * 1.06).box(.05, .48, .05, 0x333333, .18, .24, s * .7).box(.05, .48, .05, 0x333333, -.18, .24, s * 1); PRE.cafe = k.mesh(); }
  { const mk = (a, b) => { const k = new Kit().cyl(.05, .07, 5.4, 0xe3e3e3, 0, 2.7, 0).ball(.1, 0xd9a72e, 0, 5.45, 0); for (let i = 0; i < 6; i++) { const z = Math.sin(i * .9) * .12, r = Math.cos(i * .9) * .35; k.box(.34, .5, .03, a, .22 + i * .32, 4.95, z, 0, -r, 0).box(.34, .5, .03, b, .22 + i * .32, 4.45, z, 0, -r, 0); } return k.mesh(); }; PRE.flags = [mk(0xffffff, 0xdc143c), mk(0xffcb1f, 0xd8232a)]; }
  { const k = new Kit().ball(.11, 0x8c93a0, 0, .17, 0, .85, .85, 1.45).ball(.065, 0x5d6b7c, 0, .3, .13).add(new THREE.ConeGeometry(.02, .07, 5), 0xe09a3a, 0, .29, .21, PI / 2, 0, 0).box(.1, .02, .16, 0x5b6270, 0, .17, -.2); PRE.pigeon = k.mesh(); PRE.wing = new Kit().box(.24, .015, .15, 0xaab1bd, .12, 0, 0).mesh(); }
  // power-ups
  { const g = grp(), b = bag(); b.scale.setScalar(2.3); g.add(b); PRE.bag = g; }
  { const g = grp(), b = bag('nougat'); b.scale.setScalar(2.3); g.add(b); PRE.nougat = g; }
  { const g = grp(), c = can(); c.scale.setScalar(2.4); c.rotation.z = .2; g.add(c); PRE.cola = g; }
  { const g = grp(), m = bootKit(bootKit(new Kit(), -.11, .28), .11, .28).mesh(MAT.gloss); m.scale.setScalar(2.3); g.add(m); PRE.boots = g; }
  { const g = grp(), c = makeCart(); c.scale.setScalar(.95); c.position.y = -.5; g.add(c); PRE.cart = g; }
  { const g = new Kit().cyl(.42, .42, .1, 0xffc423, 0, 0, 0, PI / 2, 0, 0, 32).cyl(.34, .34, .12, 0xd8232a, 0, 0, 0, PI / 2, 0, 0, 32).mesh(MAT.gloss); for (const r of [0, PI]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ transparent: true, map: tex(128, 128, c => { c.fillStyle = '#fff'; c.font = '900 84px Rubik,Arial'; c.textAlign = 'center'; c.direction = 'ltr'; c.fillText('×2', 64, 94); }) })); s.rotation.y = r; s.position.z = r ? -.065 : .065; g.add(s); } PRE.x2 = g; }
}
const skyCanvas = () => canvas(2048, 1024, (g, W, H) => {
  const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#2f86d6'); s.addColorStop(.34, '#63b2ea'); s.addColorStop(.5, '#cfe9f2'); s.addColorStop(.55, '#f3e6cd'); s.addColorStop(1, '#cdbfa8'); g.fillStyle = s; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 34; i++) { const x = Math.random() * W, y = 200 + Math.random() * 240, z = .4 + (460 - y) / 400; for (let j = 0; j < 16; j++) { const r = (16 + Math.random() * 26) * z, px = x + (Math.random() - .5) * 190 * z, py = y - Math.random() * 24 * z, q = g.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, '#ffffffbb'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(px - r, py - r, r * 2, r * 2); } }
});
const roadTex = () => tex(1024, 1024, (g, W, H) => { // 7.4 wide x 8 long, granite setts with tram rails
  g.fillStyle = '#8b8580'; g.fillRect(0, 0, W, H); const r = 32, w = 42;
  for (let y = 0; y < H; y += r) for (let x = -w; x < W + w; x += w) { const v = 128 + Math.random() * 42 | 0; g.fillStyle = `rgb(${v + 8},${v + 2},${v - 5})`; g.beginPath(); g.rect(x + (y / r % 2) * w / 2 + 2, y + 2, w - 4, r - 4); g.fill(); g.fillStyle = '#ffffff18'; g.fillRect(x + (y / r % 2) * w / 2 + 3, y + 3, w - 8, 4); }
  const px = 1024 / 7.4; for (const l of [-1, 0, 1]) { const c = 512 + l * 2.3 * px; g.fillStyle = '#a79f9560'; g.fillRect(c - .78 * px, 0, 1.56 * px, H); for (const s of [-1, 1]) { const x = c + s * .62 * px; g.fillStyle = '#4b4845'; g.fillRect(x - 11, 0, 22, H); g.fillStyle = '#d5dade'; g.fillRect(x - 6, 0, 8, H); } }
});
const walkTex = () => tex(512, 512, (g, W, H) => { g.fillStyle = '#b9ad9c'; g.fillRect(0, 0, W, H); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = Math.random() * 20 | 0; g.fillStyle = `rgb(${208 + v},${196 + v},${176 + v})`; g.fillRect(x * 128 + 2, y * 128 + 2, 124, 124); } });
