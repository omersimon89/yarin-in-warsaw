// What is kept between games: the Bamba bank, purchases, daily missions and best runs.
const SAVE = (() => {
  const base = { bank: 0, own: {}, eq: { outfit: 'none', hat: 'none', shoes: 'none', cart: 'none' }, up: {}, day: '', ms: [], board: [], nick: '' };
  let d = base; try { const o = JSON.parse(localStorage.getItem('yarin-save')); if (o) d = Object.assign({}, base, o, { eq: Object.assign({}, base.eq, o.eq) }); } catch (e) {}
  d.save = () => { try { localStorage.setItem('yarin-save', JSON.stringify(d)); } catch (e) {} }; return d;
})();
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };
const MISSIONS = {
  nougat: [200, 250, 'לאסוף 200 במבות נוגט'], cola: [2, 120, 'לעוף פעמיים עם קולה'], bam: [500, 150, 'לאסוף 500 במבות'], dist: [3000, 200, 'לרוץ 3,000 מטר'], jump: [40, 100, 'לקפוץ 40 פעמים'], roll: [30, 100, 'להתגלגל 30 פעם'],
  roof: [5, 150, 'לעלות על 5 גגות של חשמליות'], boss: [1, 200, 'לברוח מהמפקד'], boots: [3, 120, 'לנעול נעלי כדורגל 3 פעמים'], long: [1500, 180, 'להגיע ל־1,500 מטר בריצה אחת'] };
const MISS = {
  list() { const t = today(); if (SAVE.day !== t) { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; const k = Object.keys(MISSIONS), out = []; while (out.length < 3) { h = (h * 1103515245 + 12345) >>> 0; const q = k[(h >>> 8) % k.length]; if (!out.includes(q)) out.push(q); } SAVE.day = t; SAVE.ms = out.map(id => ({ id, n: 0, done: false })); SAVE.save(); } return SAVE.ms; },
  hit(id, n = 1, max) { const m = this.list().find(x => x.id === id); if (!m || m.done) return; const [goal, prize, text] = MISSIONS[id]; m.n = Math.min(goal, max ? Math.max(m.n, n) : m.n + n); if (m.n >= goal) { m.done = true; SAVE.bank += prize; SAVE.save(); this.onDone && this.onDone(text, prize); } }
};
const BOARD = {
  get on() { return !!(window.ONLINE && ONLINE.project && ONLINE.key); },
  call(path, body) { return fetch(`https://firestore.googleapis.com/v1/projects/${ONLINE.project}/databases/(default)/documents${path}?key=${ONLINE.key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }); },
  add(score, dist) { if (score < 1) return; SAVE.board.push({ nick: SAVE.nick || 'שחקן', score, dist }); SAVE.board.sort((a, b) => b.score - a.score); SAVE.board.length = Math.min(10, SAVE.board.length); SAVE.save(); this.sync(); },
  // sends this device's best run, once, and only after a nickname was chosen; a failed send is tried again next time
  async sync() { const b = SAVE.board[0], nick = SAVE.nick; if (!this.on || !nick || !b || this.busy) return; const id = nick + ':' + b.score; if (SAVE.sent === id) return;
    this.busy = true; try { await this.call('/scores', { fields: { nick: { stringValue: nick }, score: { integerValue: String(b.score) }, dist: { integerValue: String(b.dist) } } }); SAVE.sent = id; SAVE.save(); } catch (e) {} this.busy = false; },
  async top() { if (!this.on) return SAVE.board; const r = await this.call(':runQuery', { structuredQuery: { from: [{ collectionId: 'scores' }], orderBy: [{ field: { fieldPath: 'score' }, direction: 'DESCENDING' }], limit: 100 } }); const seen = new Set();
    return r.filter(x => x.document).map(x => { const f = x.document.fields; return { nick: f.nick.stringValue, score: +f.score.integerValue, dist: +f.dist.integerValue }; }).filter(x => !seen.has(x.nick) && seen.add(x.nick)).slice(0, 20); }
};
