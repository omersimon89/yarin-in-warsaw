// Shop, daily missions and leaderboard screens.
{
const $ = id => document.getElementById(id), show = (id, on) => $(id).hidden = !on, fmt = n => n.toLocaleString();
const TABS = { outfit: ['תחפושות', COSTUMES], hat: ['כובעים', HATS], shoes: ['נעליים', SHOES], cart: ['עגלות', CARTS], up: ['כוחות'] };
const UPS = [['fly', 'קולה'], ['boots', 'נעלי כדורגל'], ['magnet', 'שקית במבה'], ['nougat', 'במבה נוגט'], ['shield', 'העגלה'], ['x2', 'ניקוד כפול']], COST = [150, 300, 600];
let tab = 'outfit', sel = null, from = 'menu';
const owns = (t, i) => i.price === 0 || SAVE.own[t + ':' + i.id];
const bank = () => { $('bankN').textContent = fmt(SAVE.bank); };
function draw() {
  bank(); $('tabs').innerHTML = Object.entries(TABS).map(([k, [n]]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}">${n}</button>`).join('');
  const b = $('bBuy');
  if (tab === 'up') {
    $('goods').innerHTML = UPS.map(([k, n]) => { const l = SAVE.up[k] || 0; return `<button class="up" data-u="${k}" aria-pressed="${sel === k}"><span>${n}<br><small>${'●'.repeat(l)}${'○'.repeat(3 - l)}</small></span><small>${l < 3 ? '3 שניות נוספות: ' + COST[l] : 'הכי חזק'}</small></button>`; }).join('');
    const l = sel ? SAVE.up[sel] || 0 : 0; b.disabled = !sel || l > 2 || SAVE.bank < COST[l]; b.textContent = !sel ? 'בוחרים כוח' : l > 2 ? 'הכי חזק' : SAVE.bank < COST[l] ? `חסרות ${fmt(COST[l] - SAVE.bank)} במבות` : `שדרוג ב־${COST[l]}`; return;
  }
  const L = TABS[tab][1]; $('goods').innerHTML = L.map(i => `<button data-i="${i.id}" aria-pressed="${sel === i.id}"><s style="background:linear-gradient(135deg,${i.c[0]} 50%,${i.c[1]} 50%)"></s>${i.name}<small class="${SAVE.eq[tab] === i.id ? 'on' : ''}">${SAVE.eq[tab] === i.id ? 'בשימוש' : owns(tab, i) ? 'שלך' : fmt(i.price)}</small></button>`).join('');
  const i = L.find(x => x.id === sel), mine = owns(tab, i), on = SAVE.eq[tab] === i.id; b.disabled = on || (!mine && SAVE.bank < i.price); b.textContent = on ? 'בשימוש' : mine ? 'ללבוש' : SAVE.bank < i.price ? `חסרות ${fmt(i.price - SAVE.bank)} במבות` : `קנייה ב־${fmt(i.price)}`; if (mine && !on && tab === 'cart') b.textContent = 'לבחור';
}
const preview = () => GAME.wear(tab === 'up' ? SAVE.eq : Object.assign({}, SAVE.eq, { [tab]: sel }));
function open(t) { tab = t; sel = t === 'up' ? null : SAVE.eq[t]; GAME.shop(true, t); preview(); draw(); $('goods').scrollTop = 0; }
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) open(b.dataset.t); };
$('goods').onclick = e => { const b = e.target.closest('button'); if (!b) return; sel = b.dataset.i || b.dataset.u; const y = $('goods').scrollTop; preview(); draw(); $('goods').scrollTop = y; };
$('bBuy').onclick = () => {
  SND.init(); if (tab === 'up') { const l = SAVE.up[sel] || 0; if (l > 2 || SAVE.bank < COST[l]) return; SAVE.bank -= COST[l]; SAVE.up[sel] = l + 1; }
  else { const i = TABS[tab][1].find(x => x.id === sel); if (!owns(tab, i)) { if (SAVE.bank < i.price) return; SAVE.bank -= i.price; SAVE.own[tab + ':' + i.id] = 1; } SAVE.eq[tab] = i.id; }
  SAVE.save(); SND.fx('power'); preview(); draw();
};
const shop = () => { GAME.toMenu(); show('shop', 1); show('bRec', 0); show('bank', 1); open('outfit'); };
$('bShopClose').onclick = () => { show('shop', 0); GAME.toMenu(); };
function missions() { const L = MISS.list(); $('misL').innerHTML = L.map(m => { const [g, p, t] = MISSIONS[m.id]; return `<div class="mis ${m.done ? 'ok' : ''}"><b>${t}</b><u><i style="width:${m.n / g * 100}%"></i></u><small>${m.done ? 'בוצע! קיבלת ' + p + ' במבות' : fmt(m.n) + ' מתוך ' + fmt(g) + ', פרס: ' + p + ' במבות'}</small></div>`; }).join(''); show('missions', 1); }
let noteT; function note(t) { $('note').textContent = t; show('note', 1); clearTimeout(noteT); noteT = setTimeout(() => show('note', 0), 3500); }
MISS.onDone = (t, p) => { note(`המשימה הושלמה: ${t}. קיבלת ${p} במבות!`); SND.fx('power'); };
async function board() {
  show('board', 1); $('nick').value = SAVE.nick; $('tops').textContent = ''; $('topInfo').textContent = BOARD.on ? 'השיאים של כולם' : 'השיאים במכשיר הזה';
  let L; try { await BOARD.sync(); L = await BOARD.top(); } catch (e) { L = SAVE.board; $('topInfo').textContent = 'אין חיבור לטבלה המשותפת. אלה השיאים במכשיר הזה.'; }
  $('tops').replaceChildren(...L.map((r, i) => { const li = document.createElement('li'), n = document.createElement('span'), b = document.createElement('b'), s = document.createElement('span'); n.textContent = i + 1; b.textContent = r.nick; s.textContent = fmt(+r.score || 0); li.append(n, b, s); return li; }));
  if (!L.length) { const li = document.createElement('li'); li.textContent = 'עוד אין שיאים. הריצה הבאה תהיה הראשונה!'; $('tops').append(li); }
}
$('nick').onchange = e => { SAVE.nick = e.target.value.trim().slice(0, 12); SAVE.save(); if (BOARD.on) board(); };
$('bDare').onclick = async e => { const top = SAVE.board[0], b = e.currentTarget; if (!top) { b.textContent = 'קודם צריך לשחק פעם אחת'; return; } const u = location.href.split('#')[0] + '#beat-' + top.score; try { await navigator.clipboard.writeText(u); b.textContent = 'הקישור הועתק!'; } catch (x) { b.textContent = u; } };
document.addEventListener('click', e => { const c = e.target.dataset && e.target.dataset.close; if (c) show(c, 0); });
for (const [id, f] of [['bShop', shop], ['bMis', missions], ['bTop', board]]) $(id).onclick = e => { e.stopPropagation(); f(); };
$('bOverShop').onclick = shop; $('bOverTop').onclick = board;
addEventListener('keydown', e => { if (e.code === 'Escape') for (const i of ['missions', 'board']) show(i, 0); });
window.UI = { menu() { bank(); show('bank', 1); show('shop', 0); $('misN').textContent = MISS.list().filter(m => m.done).length + '/3'; }, over() { bank(); show('bank', 1); } };
const dare = location.hash.match(/^#beat-(\d{1,7})$/); window.BEAT = dare ? +dare[1] : 0; if (BEAT) $('hint').textContent = `חבר מאתגר אותך: לעבור ${fmt(BEAT)} נקודות!`;
UI.menu();
}
