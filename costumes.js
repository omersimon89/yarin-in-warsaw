// Costumes, hats, shoes and carts from the shop. All are original designs, worn over Yarin's own face.
const paint = (base, f) => tex(1024, 512, (g, W, H) => { g.fillStyle = base; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.direction = 'ltr'; f(g, W, H, (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, (t, c, x, y, s) => { g.fillStyle = c; g.font = `900 ${s}px Rubik,Arial`; g.fillText(t, x, y); }); });
const hood = (k, c, o = {}) => { // covers the head, leaves the face open
  const S = [.95 * 1.07, 1.08 * 1.07, .97 * 1.07], r = .345;
  k.add(new THREE.SphereGeometry(r, 32, 14, 0, PI * 2, 0, 1.02), c, 0, 0, 0, 0, 0, 0, ...S).add(new THREE.SphereGeometry(r, 32, 14, PI / 2 + .95, PI * 2 - 1.9, 1, 1.5), c, 0, 0, 0, 0, 0, 0, ...S);
  if (o.mask) k.add(new THREE.SphereGeometry(r, 32, 14, 0, PI * 2, 1.62, 1.1), c, 0, 0, 0, 0, 0, 0, ...S); return k; };
const camo = (g, W, H) => { const C = ['#4d5a2c', '#7c8048', '#39411f', '#a39a66']; for (let i = 0; i < 170; i++) { g.fillStyle = C[i % 4]; g.beginPath(); g.ellipse(Math.random() * W, Math.random() * H, 20 + Math.random() * 46, 12 + Math.random() * 22, Math.random() * 3, 0, 7); g.fill(); } };
const COSTUMES = [
  { id: 'none', name: 'הבגדים של ירין', price: 0, c: ['#cdb595', '#1b1c22'] },
  { id: 'soccer', name: 'שחקן כדורגל', price: 300, c: ['#ffffff', '#d8232a'], arm: 0xd8232a, leg: 0xffffff, shin: 0xd8232a, shoes: [0x15171c, 0xffe01b, 0xffe01b, 0x15171c],
    tex: () => paint('#fff', (g, W, H, F, T) => { for (let x = 0; x < W; x += 128) F('#d8232a', x + 32, 0, 64, H); F('#fff', 440, 175, 144, 150); T('10', '#15171c', 512, 300, 130); F('#fff', 0, 150, 90, 190); F('#fff', 934, 150, 90, 190); T('10', '#15171c', 0, 300, 130); T('10', '#15171c', 1024, 300, 130); }) },
  { id: 'builder', name: 'בנאי', price: 350, c: ['#ff8a1f', '#ffd21f'], arm: 0x2f67b1, leg: 0x3c5478, shoes: [0xb9783f, 0x6b4426, 0x3b2616, 0xb9783f],
    tex: () => paint('#ff8a1f', (g, W, H, F) => { for (const x of [0, 200, 350, 640, 790]) F('#e9f06a', x, 0, 44, H); F('#e9f06a', 0, 300, W, 46); F('#f4f7f8', 0, 314, W, 18); F('#2f67b1', 470, 0, 84, H); }),
    hat: k => k.add(new THREE.SphereGeometry(.4, 30, 12, 0, PI * 2, 0, 1.45), 0xffd21f, 0, .07, -.01).cyl(.46, .46, .03, 0xffd21f, 0, .12, .05, .06, 0, 0, 30).box(.07, .05, .34, 0xf0b800, 0, .455, -.02),
    body: k => k.add(new THREE.TorusGeometry(.215, .028, 8, 28), 0x6b4426, 0, .0, 0, PI / 2, 0, 0, 1, .8, 1).box(.1, .13, .07, 0x8a5a34, .2, -.06, .04).box(.1, .11, .07, 0x8a5a34, -.2, -.05, .04).bar([.2, -.08, .07], [.2, .1, .07], .014, 0xc98b4b).box(.1, .04, .04, 0x8b929a, .2, .1, .07) },
  { id: 'fire', name: 'כבאי', price: 400, c: ['#c9262b', '#ffd21f'], arm: 0xa81d22, leg: 0x2b2420, shoes: [0x1c1c1e, 0xffd21f, 0x0c0c0d, 0x1c1c1e],
    tex: () => paint('#b92127', (g, W, H, F, T) => { for (const y of [215, 350]) { F('#ffd21f', 0, y, W, 50); F('#f4f7f8', 0, y + 16, W, 18); } F('#8d151a', 504, 0, 16, H); for (let y = 60; y < H; y += 90) F('#ffd21f', 490, y, 44, 16); T('112', '#fff', 0, 190, 90); T('112', '#fff', 1024, 190, 90); }),
    hat: k => k.add(new THREE.SphereGeometry(.4, 30, 12, 0, PI * 2, 0, 1.45), 0xd8232a, 0, .08, 0).cyl(.49, .47, .03, 0xa81d22, 0, .12, -.05, -.14, 0, 0, 30).add(new THREE.TorusGeometry(.38, .03, 8, 20, PI), 0xffd21f, 0, .1, 0, 0, PI / 2, 0).cyl(.1, .08, .04, 0xffd21f, 0, .3, .345, 1.15, 0, 0, 6) },
  { id: 'boxer', name: 'מתאגרף', price: 450, c: ['#d8232a', '#e8b53a'], arm: 0xd8232a, leg: 0xe8b53a, shin: 0xffffff, shoes: [0xffffff, 0xd8232a, 0x222222, 0xffffff],
    tex: () => paint('#d8232a', (g, W, H, F, T) => { F('#e8b53a', 476, 0, 72, H); F('#b3171d', 506, 0, 12, H); F('#15171c', 0, 340, W, 80); F('#e8b53a', 420, 325, 184, 110); T('1', '#15171c', 512, 412, 96); T('YARIN', '#e8b53a', 0, 200, 80); T('YARIN', '#e8b53a', 1024, 200, 80); }),
    hat: k => k.add(new THREE.TorusGeometry(.34, .034, 10, 32), 0xe8b53a, 0, .2, 0, PI / 2 - .1, 0, 0).ball(.085, 0xe8b53a, -.33, 0, .06, .5, 1.3, 1.1).ball(.085, 0xe8b53a, .33, 0, .06, .5, 1.3, 1.1),
    hand: (k, s) => k.ball(.115, 0xc3161d, 0, -.25, .03, 1, 1.1, 1.15).ball(.05, 0xa81017, -s * .09, -.22, .07, 1, 1.5, 1).cyl(.075, .07, .07, 0xffffff, 0, -.15, 0) },
  { id: 'cop', name: 'שוטר', price: 500, c: ['#1d2c52', '#e9eef5'], arm: 0x1d2c52, leg: 0x17223f, shoes: [0x0c0e13, 0x0c0e13, 0x050608, 0x0c0e13], tex: copTex,
    hat: k => k.cyl(.36, .355, .1, 0x10182c, 0, .24, 0, -.1, 0, 0, 30).cyl(.45, .37, .11, 0x1d2c52, 0, .34, 0, -.14, 0, 0, 30).cyl(.1, .45, .05, 0x1d2c52, 0, .41, -.01, -.14, 0, 0, 30).add(new THREE.CylinderGeometry(.31, .33, .025, 24, 1, false, -1.2, 2.4), 0x0a0d14, 0, .21, .13, .24, 0, 0).ball(.05, 0xf6d22f, 0, .35, .395, 1, 1.1, .5) },
  { id: 'army', name: 'חייל', price: 500, c: ['#5f6a38', '#39411f'], arm: 0x66703c, leg: 0x59632f, shoes: [0x5b3a22, 0x3b2616, 0x22160d, 0x5b3a22],
    tex: () => paint('#66703c', (g, W, H, F) => { camo(g, W, H); F('#39411f', 400, 190, 84, 90); F('#39411f', 540, 190, 84, 90); F('#2b2f1a', 400, 184, 84, 20); F('#2b2f1a', 540, 184, 84, 20); F('#2b2f1a', 508, 0, 8, H); }),
    hat: k => k.cyl(.36, .36, .06, 0x39411f, 0, .23, 0, -.1, 0, 0, 30).ball(.4, 0x5f6a38, .05, .31, -.02, 1.02, .42, 1, 0, -.16).ball(.045, 0xe8c15a, -.14, .32, .33, 1, 1.2, .5),
    body: k => k.add(new THREE.TorusGeometry(.215, .025, 8, 28), 0x39411f, 0, 0, 0, PI / 2, 0, 0, 1, .8, 1).box(.3, .32, .14, 0x4d5a2c, 0, .24, -.23).box(.22, .12, .06, 0x39411f, 0, .18, -.32) },
  { id: 'ninja', name: "נינג'ה", price: 600, c: ['#17181d', '#d8232a'], arm: 0x1d1f26, leg: 0x17181d, shoes: [0x1d1f26, 0xd8232a, 0x0c0c0f, 0x1d1f26], bald: 1,
    tex: () => paint('#1d1f26', (g, W, H, F) => { g.strokeStyle = '#3a3d49'; g.lineWidth = 16; g.beginPath(); g.moveTo(430, 0); g.lineTo(560, 300); g.moveTo(594, 0); g.lineTo(480, 260); g.stroke(); F('#d8232a', 0, 355, W, 60); }),
    wear: k => hood(k, 0x1d1f26, { mask: 1 }).add(new THREE.TorusGeometry(.355, .032, 8, 32), 0xd8232a, 0, .19, 0, PI / 2 - .05, 0, 0).ball(.05, 0xd8232a, 0, .18, -.37).box(.06, .3, .02, 0xd8232a, .06, .06, -.42, -.35, 0, .35).box(.06, .26, .02, 0xd8232a, -.06, .07, -.42, -.45, 0, -.3),
    body: k => k.box(.06, .22, .03, 0xd8232a, .09, -.1, .18, -.15, 0, .15) },
  { id: 'pup', name: 'כלב חילוץ', price: 900, c: ['#13a8a0', '#ff8a2b'], arm: 0xf4e4c8, leg: 0xf4e4c8, shoes: [0xa9683a, 0xf4e4c8, 0x6b3d1f, 0xa9683a], bald: 1,
    tex: () => paint('#13a8a0', (g, W, H, F) => { F('#ff8a2b', 0, 300, W, 44); F('#f4f7f8', 0, 316, W, 12); F('#0d7f79', 505, 0, 14, H); g.fillStyle = '#ffd94a'; g.fillRect(400, 205, 62, 24); for (const [x, y] of [[400, 204], [400, 230], [462, 204], [462, 230]]) { g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); } }), // bone badge
    wear: k => { hood(k, 0xf4e4c8).ball(.17, 0xa9683a, .17, .29, .12, 1, .7, .9); for (const s of [-1, 1]) k.ball(.13, 0xa9683a, s * .4, .06, -.02, .42, 1.9, .95, 0, s * .22).ball(.1, 0x8a5230, s * .44, -.03, -.01, .3, 1.5, .8, 0, s * .22); k.ball(.04, 0x2a1c16, 0, .33, .3, 1.3, .9, .8).cyl(.1, .1, .05, 0xffffff, 0, .4, -.05).ball(.07, 0xff8a2b, 0, .45, -.05, 1, 1.1, 1); },
    body: k => k.box(.3, .28, .15, 0xff8a2b, 0, .25, -.23).box(.2, .1, .05, 0xffd94a, 0, .2, -.32).cyl(.03, .03, .12, 0xf4f7f8, .11, .44, -.23).bar([0, -.02, -.16], [.03, .12, -.38], .045, 0xa9683a).bar([.03, .12, -.38], [.08, .3, -.42], .035, 0xf4e4c8),
    hand: (k, s) => k.ball(.08, 0xa9683a, 0, -.24, .01, 1, 1, 1.1) },
  { id: 'mouse', name: 'עכברון', price: 900, c: ['#a79ad0', '#ff9dbb'], arm: 0xa79ad0, leg: 0x8f81bf, shoes: [0xff9dbb, 0xffffff, 0xd97797, 0xff9dbb], bald: 1,
    tex: () => paint('#a79ad0', (g, W, H, F) => { g.fillStyle = '#ece6fb'; g.beginPath(); g.ellipse(512, 300, 120, 190, 0, 0, 7); g.fill(); F('#ffd94a', 0, 40, W, 46); g.fillStyle = '#4cbf8b'; g.beginPath(); g.arc(512, 95, 26, 0, 7); g.fill(); }),
    wear: k => { hood(k, 0xa79ad0); for (const s of [-1, 1]) k.ball(.16, 0xa79ad0, s * .27, .42, -.06, .85, 1.35, .3, -.1, s * -.35).ball(.11, 0xff9dbb, s * .27, .42, -.02, .8, 1.35, .25, -.1, s * -.35).bar([s * .15, -.09, .33], [s * .4, -.05, .3], .006, 0xffffff).bar([s * .15, -.12, .33], [s * .4, -.15, .29], .006, 0xffffff); k.ball(.035, 0xff7da3, 0, -.05, .375, 1.2, .9, .8).ball(.06, 0xa79ad0, 0, .41, .1, .6, 1.3, .6); },
    body: k => { let p = [0, -.02, -.15]; for (let i = 1; i <= 9; i++) { const q = [Math.sin(i * .8) * .09, -.02 + i * .035 + Math.sin(i * .6) * .05, -.15 - i * .05]; k.bar(p, q, .022 - i * .0015, 0xff9dbb); p = q; } } }
];
const HATS = [
  { id: 'none', name: 'בלי כובע', price: 0, c: ['#1c110d', '#35211a'] },
  { id: 'wool', name: 'כובע צמר', price: 150, c: ['#1b8f5a', '#ffffff'], hat: k => k.add(new THREE.SphereGeometry(.405, 30, 12, 0, PI * 2, 0, 1.35), 0x1b8f5a, 0, .06, -.02, -.12, 0, 0).add(new THREE.TorusGeometry(.375, .05, 10, 30), 0xffffff, 0, .17, -.02, PI / 2 - .12, 0, 0).ball(.1, 0xffffff, 0, .49, -.07) },
  { id: 'party', name: 'כובע יום הולדת', price: 200, c: ['#ff5fa2', '#ffd21f'], hat: k => { k.add(new THREE.ConeGeometry(.24, .5, 24), 0xff5fa2, 0, .58, -.03, -.06, 0, 0).ball(.07, 0xffd21f, 0, .85, -.05); for (let i = 0; i < 12; i++) { const a = i * 2.4, h = i / 12; k.ball(.03, [0xffd21f, 0x36c5f0, 0xffffff][i % 3], Math.sin(a) * .23 * (1 - h), .36 + h * .46, Math.cos(a) * .23 * (1 - h) - .03); } } },
  { id: 'prop', name: 'כובע פרופלור', price: 300, c: ['#36a3ff', '#ffd21f'], hat: k => { for (let i = 0; i < 6; i++) k.add(new THREE.SphereGeometry(.405, 8, 12, i * PI / 3, PI / 3, 0, 1.3), [0xe02b2b, 0xffd21f, 0x36a3ff][i % 3], 0, .06, -.01, -.1, 0, 0); k.cyl(.33, .35, .03, 0x36a3ff, 0, .2, .18, .15, 0, 0, 24).cyl(.015, .015, .12, 0x333333, 0, .51, -.05); }, spin: k => k.box(.5, .015, .09, 0xe02b2b, 0, 0, 0).ball(.03, 0xffd21f, 0, 0, 0) },
  { id: 'crown', name: 'כתר זהב', price: 800, c: ['#ffc423', '#d8232a'], hat: k => { k.cyl(.33, .31, .14, 0xffc423, 0, .38, -.03, -.08, 0, 0, 30); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.add(new THREE.ConeGeometry(.075, .2, 4), 0xffc423, Math.sin(a) * .29, .53, Math.cos(a) * .29 - .03).ball(.035, [0xd8232a, 0x36a3ff, 0x1fbf6b][i % 3], Math.sin(a) * .33, .39, Math.cos(a) * .33 - .03); } } }
];
const SHOES = [
  { id: 'none', name: 'צבעוניות', price: 0, c: ['#2f7fc4', '#f7c531'], s: [0x2f7fc4, 0xf7c531, 0xffffff, 0xd8332b] },
  { id: 'red', name: 'אדומות', price: 100, c: ['#e02b2b', '#ffffff'], s: [0xe02b2b, 0xffffff, 0xffffff, 0xe02b2b] },
  { id: 'black', name: 'שחורות', price: 100, c: ['#17181c', '#ffffff'], s: [0x17181c, 0xffffff, 0xffffff, 0x17181c] },
  { id: 'neon', name: 'זוהרות', price: 250, c: ['#b8ff2e', '#ff4fd8'], s: [0xb8ff2e, 0xff4fd8, 0xffffff, 0x35f0ff] },
  { id: 'gold', name: 'נעלי זהב', price: 500, c: ['#ffc423', '#fff1b8'], s: [0xffc423, 0xfff1b8, 0xe0a045, 0xffc423] }
];
const CARTS = [
  { id: 'none', name: 'עגלת הזהב', price: 0, c: ['#e0a045', '#bfeee6'], p: {} },
  { id: 'silver', name: 'כסופה', price: 250, c: ['#cfd6dd', '#9fd0ff'], p: { G: 0xcfd6dd, L: 0xffffff, glass: 0x9fd0ff } },
  { id: 'pink', name: 'מסטיק', price: 350, c: ['#ff6fb1', '#ffe1ef'], p: { G: 0xff6fb1, L: 0xffe1ef, glass: 0xffc4de, tire: 0xffffff } },
  { id: 'rainbow', name: 'קשת בענן', price: 600, c: ['#36a3ff', '#ffd21f'], p: { rain: 1, L: 0xffffff, glass: 0xffffff } },
  { id: 'rocket', name: 'עגלת טיל', price: 1000, c: ['#d8232a', '#23252b'], p: { G: 0xd8232a, L: 0xffd21f, glass: 0x8a95a3, rocket: 1 } }
];
// puts the chosen outfit on the boy
const _texOf = {};
function dress(P, eq) {
  const of = (L, id) => L.find(x => x.id === id) || L[0], C = of(COSTUMES, eq.outfit), H = of(HATS, eq.hat), SH = of(SHOES, eq.shoes), none = C.id === 'none';
  for (const m of P.extra || []) m.parent.remove(m); P.extra = []; P.spin = null;
  const add = (par, f, arg, mat = MAT.matte) => { if (!f) return null; const k = new Kit(); f(k, arg); const m = k.mesh(mat); par.add(m); P.extra.push(m); return m; };
  P.torsoM.material.map = _texOf[C.id] || (_texOf[C.id] = none ? shirtTex() : C.tex()); P.torsoM.material.needsUpdate = true;
  P.mShirt.color.copy(col(C.arm || 0xcdb595)); P.mLeg.color.copy(col(C.leg || 0x1b1c22)); P.mShin.color.copy(col(C.shin || C.leg || 0x1b1c22));
  P.hair.visible = !C.bald; add(P.skull, C.wear); add(P.skull, H.hat || C.hat);
  if (H.spin) { P.spin = add(P.skull, H.spin); P.spin.position.set(0, .58, -.05); }
  add(P.torso, C.body); add(P.elL, C.hand, 1); add(P.elR, C.hand, -1);
  P.setShoes(eq.shoes === 'none' && C.shoes ? C.shoes : SH.s);
}
