{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const wait = ms => new Promise(r => setTimeout(r, ms));
const store = { get(k) { try { return localStorage.getItem('wbf-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('wbf-' + k, v); } catch {} } };

const pick = { level: LEVELS[store.get('level')] ? store.get('level') : 'normal', cat: null, cls: null };
let G = null;              // การต่อสู้ปัจจุบัน
let muted = store.get('mute') === '1';

/* ---------- เสียง ---------- */
let ac = null;
function tone(notes) { // [ความถี่, เริ่ม, ยาว, รูปคลื่น, ดัง]
  if (muted) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    for (const [f, at, len, type = 'triangle', vol = .14, to] of notes) {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
    }
  } catch {}
}
const SFX = {
  key: () => tone([[520, 0, .05, 'sine', .05]]),
  bad: () => tone([[190, 0, .16, 'square', .06], [140, .1, .2, 'square', .06]]),
  hit: tier => tone([[300 + tier * 90, 0, .3, 'sawtooth', .09, 90], [660 + tier * 110, .05, .22], [880 + tier * 130, .14, .28]]),
  boss: () => tone([[160, 0, .5, 'sawtooth', .15, 45], [90, .18, .5, 'square', .09, 40]]),
  win: () => tone([[523, 0, .2], [659, .15, .2], [784, .3, .2], [1047, .45, .6]]),
  lose: () => tone([[392, 0, .3], [330, .25, .3], [262, .5, .7]])
};
const canSay = 'speechSynthesis' in window;
function say(w) {
  if (!canSay) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(w); u.lang = 'en-US'; u.rate = .85;
  speechSynthesis.speak(u);
}

/* ---------- หน้าจอ ---------- */
const SCREENS = ['home', 'category', 'class', 'fight', 'result'];
function show(id) { $('winFx').hidden = true; $('winFx').innerHTML = ''; for (const s of SCREENS) $(s).hidden = s !== id; window.scrollTo(0, 0); }

$('levels').innerHTML = Object.entries(LEVELS).map(([k, l]) => `<button type="button" data-l="${k}">${l.th}</button>`).join('');
function drawLevel() {
  for (const b of $('levels').children) b.setAttribute('aria-pressed', b.dataset.l === pick.level);
}
$('levels').onclick = e => { const b = e.target.closest('button'); if (b) { pick.level = b.dataset.l; store.set('level', pick.level); drawLevel(); } };
drawLevel();

const HERO = (k, atk) => `assets/${k}${atk ? '-atk' + (atk > 1 ? atk : '') : ''}3d.webp`; // ภาพเรนเดอร์จาก art3d/
const ICON = k => `assets/${k}.${['food', 'jobs', 'computer', 'free'].includes(k) ? 'svg' : 'png'}`;
$('cats').innerHTML = Object.entries(CATEGORIES).map(([k, c]) =>
  `<button class="cat" role="radio" aria-checked="false" data-k="${k}"><img src="${ICON(k)}" alt=""><b>${c.en}</b><span>${c.th}</span></button>`).join('');
$('classes').innerHTML = Object.entries(CLASSES).map(([k, c]) =>
  `<button class="hero" role="radio" aria-checked="false" data-k="${k}" style="--a:${c.c[0]};--b:${c.c[1]};--t:${c.c[2]}"><span class="inner"><span class="face"><img src="${HERO(k)}" alt=""><b>${c.en}</b><span class="th">${c.th}</span></span><span class="face rear" aria-hidden="true"><b>${c.en}</b><span class="st">พลังชีวิต<strong>${c.hp}</strong></span><span class="st">${c.stat}<strong>${c.boost}</strong>${c.when}</span></span></span></button>`).join('');
/* พจนานุกรมของ Free Mode ไฟล์ใหญ่ จึงโหลดตอนเลือกหมวดนี้เท่านั้น โหลดไม่ได้ก็ยังเล่นด้วยคำที่มีคำแปลได้ */
let freeLoad = null;
const loadFree = () => freeLoad ??= new Promise(done => { const s = document.createElement('script'); s.src = 'free-words.js'; s.onload = () => { unpackFree(FREE_PACKED); done(); }; s.onerror = () => { freeLoad = null; done(); }; document.head.append(s); });
function chooser(box, field, next) {
  $(box).onclick = e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    pick[field] = b.dataset.k; if (pick.cat === 'free') loadFree(); $(next).disabled = false; SFX.key();
    for (const x of $(box).children) x.setAttribute('aria-checked', x === b);
  };
}
chooser('cats', 'cat', 'toClass'); chooser('classes', 'cls', 'toFight');
// กดการ์ดตัวละคร = เลือกและพลิกดูค่าพลัง กดซ้ำ = พลิกกลับ (พลิกได้ทีละใบ)
$('classes').addEventListener('click', e => {
  const b = e.target.closest('.hero'); if (!b) return;
  for (const x of $('classes').children) {
    const on = x === b && !x.classList.contains('flip'), [front, rear] = x.querySelectorAll('.face');
    x.classList.toggle('flip', on); front.setAttribute('aria-hidden', on); rear.setAttribute('aria-hidden', !on);
  }
});

$('tierTable').innerHTML = `<table><thead><tr><th>ระดับ</th><th>ตัวอักษร</th><th class="num">ตัวคูณ</th><th>ตัวอย่าง</th></tr></thead><tbody>${TIERS.map(t =>
  `<tr><td><span class="tier" style="background:${t.color}">${t.name}</span></td><td>${t.max > 90 ? t.min + '+' : t.min === 1 ? 'ไม่เกิน ' + t.max : t.min + '–' + t.max}</td><td class="num">× ${t.mult}</td><td>${t.ex} = <b>${basePower(t.ex.length)}</b></td></tr>`).join('')}</tbody></table>`;

$('toCategory').onclick = () => show('category');
$('toClass').onclick = () => show('class');
$('toFight').onclick = $('again').onclick = async () => { if (pick.cat === 'free') await loadFree(); startFight(); };
$('newCat').onclick = () => show('category');
document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]'); if (go) show(go.dataset.go);
  if (e.target.closest('[data-rules]')) $('rules').showModal();
  const c = e.target.closest('[data-close]'); if (c) c.closest('dialog').close();
  const s = e.target.closest('[data-say]'); if (s) say(s.dataset.say);
});
$('pause').onclick = () => $('pauseDlg').showModal();
$('quit').onclick = () => { $('pauseDlg').close(); G = null; show('category'); };
function drawMute() { $('mute').textContent = muted ? 'เสียง: ปิด' : 'เสียง: เปิด'; $('mute').setAttribute('aria-pressed', muted); }
$('mute').onclick = e => { muted = !muted; store.set('mute', muted ? '1' : '0'); drawMute(); e.currentTarget.blur(); };
drawMute();

/* ---------- แป้นพิมพ์ ---------- */
const DEL = '<svg width="28" height="22" viewBox="0 0 28 22" fill="none" stroke="#111" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M9 2h17v18H9L2 11z"/><path d="m14 8 6 6m0-6-6 6"/></svg>';
$('kb').innerHTML = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((r, i) =>
  `<div class="kr">${[...r].map(c => `<button data-c="${c}">${c}</button>`).join('')}${i === 2 ? `<button class="wide" data-c="del" aria-label="ลบ">${DEL}</button>` : ''}</div>`).join('') +
  '<div class="kr"><button class="space" data-c="space">space</button><button class="enter" data-c="enter">ENTER</button></div>';
let delTimer = 0;
const stopDel = () => clearInterval(delTimer);
$('kb').addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-c]'); if (!b) return;
  e.preventDefault(); press(b.dataset.c);
  if (b.dataset.c === 'del') { stopDel(); let n = 0; delTimer = setInterval(() => { if (++n > 3) press('del'); }, 110); }
});
for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, stopDel);
$('kb').addEventListener('click', e => { // รองรับ screen reader/คีย์บอร์ด
  const b = e.target.closest('[data-c]'); if (!b) return;
  if (e.detail === 0) press(b.dataset.c);
});
window.addEventListener('keydown', e => {
  if (!G || $('fight').hidden || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  const onButton = document.activeElement?.tagName === 'BUTTON';
  if (e.key === 'Enter') { if (onButton || e.repeat) return; e.preventDefault(); return press('enter'); }
  if (e.key === ' ') { if (onButton) return; e.preventDefault(); return press('space'); }
  if (e.key === 'Backspace') { e.preventDefault(); return press('del'); }
  // แป้นไทยก็พิมพ์ได้ โดยอ่านตำแหน่งปุ่มแทน
  const c = /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : /^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : '';
  if (c) { e.preventDefault(); press(c); }
});
function press(c) {
  if (!G || G.phase !== 'play') return;
  if (c === 'enter') return submit();
  if (c === 'del') G.input = G.input.slice(0, -1);
  else if (c === 'space') { if (!G.input || G.input.endsWith(' ')) return; G.input += ' '; }
  else if (G.input.length < 24) G.input += c;
  SFX.key(); $('msg').textContent = ''; $('wordbox').className = 'wordbox'; drawInput();
}

/* ---------- ตัวละคร 3 มิติที่ขยับได้ (บอส + ฮีโร่ที่มี rig: true) ---------- */
const MOTION = { warrior: HeroMotion, magician: MageMotion, assassin: NinjaMotion, archer: ArcherMotion }, heroRigs = {}, BOSS_MOTION = { skeleton: SkeletonMotion, dragon: DragonMotion, cerberus: CerberusMotion }, bossRigs = {};
let scene3d, heroRig, bossRig; // scene3d: undefined = ยังไม่ลอง, null = ใช้ไม่ได้ ให้ใช้ภาพนิ่งแทน
// วัดตำแหน่งจากภาพนิ่งที่ซ่อนอยู่ ขนาดจึงเข้ากับทุกจอ
function spot(id, tall, wide = 0) { const im = $(id), A = im.parentElement, unit = Math.min(im.offsetHeight / tall, wide ? A.offsetWidth / wide : 1e9); return { unit, home: A.offsetLeft + A.offsetWidth / 2, ground: $('scene').clientHeight - A.offsetTop - A.offsetHeight + unit * .22 }; }
const HERO_SCALE = .57; // ขนาดฮีโร่เทียบกับมังกร คงที่ทุกขนาดจอ
const bossBase = () => spot('bossImg', 3.95, 4.95), heroBase = () => { const h = spot('heroImg', 4.42), unit = Math.min(h.unit, bossBase().unit * HERO_SCALE); return { ...h, unit, ground: h.ground + (unit - h.unit) * .22 }; };
let bossSize = 1; const bossNow = () => { const b = bossBase(), unit = b.unit * bossSize; return { ...b, unit, ground: b.ground + (unit - b.unit) * .22 }; }; // บอสตัวเล็กเท่าผู้เล่นได้ โดยขนาดฮีโร่ไม่เปลี่ยน
const heroSpot = () => { const h = heroBase(), b = bossNow(); return { ...h, target: b.home + b.unit * .25, aim: b.ground - h.ground + b.unit * 1.65, near: Math.min(h.home - h.unit * .5, b.home + b.unit * 1.15 + h.unit * 1.9) }; };
const bossSpot = () => { const b = bossNow(), h = heroBase(); return { ...b, target: h.home, aim: h.ground - b.ground + h.unit * 1.45 }; };
function setLive(hero) {
  if (scene3d === undefined) {
    scene3d = matchMedia('(prefers-reduced-motion:reduce)').matches ? null : Rig.stage($('rig'), () => ({ w: $('scene').clientWidth, h: $('scene').clientHeight }));
  }
  const bk = G.L.boss; bossSize = G.boss.size || 1; $('scene').classList.toggle('smallboss', bossSize < 1); if (scene3d) { bossRig = bossRigs[bk] ??= BOSS_MOTION[bk] && scene3d.actor(BOSS_MOTION[bk], bossSpot); if (bossRig) bossRig.top = true; }
  const on = !!scene3d && !!bossRig; if (on && hero) { heroRig = heroRigs[G.cls] ??= scene3d.actor(MOTION[G.cls], heroSpot); if (heroRig) heroRig.top = !!MOTION[G.cls].top; }
  $('bossImg').style.height = on ? '' : bossSize * 100 + '%'; G.bossLive = on; G.live = on && hero && !!heroRig; $('rig').hidden = !on; $('scene').classList.toggle('liveboss', on); $('scene').classList.toggle('live', G.live);
  if (on) { for (const k in heroRigs) if (heroRigs[k]) heroRigs[k].visible = G.live && k === G.cls; for (const k in bossRigs) if (bossRigs[k]) bossRigs[k].visible = k === bk; scene3d.start(); }
}

/* ---------- การต่อสู้ ---------- */
function startFight() {
  const L = LEVELS[pick.level], C = CLASSES[pick.cls];
  G = { cat: pick.cat, cls: pick.cls, level: pick.level, L, C, boss: BOSSES[L.boss], bossHp: L.bossHp, hp: C.hp, left: L.time, input: '', phase: 'play',
    words: [], used: new Set(), bossWords: [], bossUsed: new Set(), wrong: 0, elapsed: 0 };
  $('heroImg').src = HERO(G.cls); for (const n of C.combo ? [1, 2, 3] : [1]) new Image().src = HERO(G.cls, n); $('heroImg').alt = C.th; $('heroImg').className = $('bossImg').className = ''; $('bossImg').src = HERO(G.boss.img); $('bossImg').alt = G.boss.th; new Image().src = HERO(G.boss.img, true);
  $('myName').textContent = C.th; $('catChip').textContent = `${CATEGORIES[G.cat].en} · ${CATEGORIES[G.cat].th}`;
  $('wordbox').className = 'wordbox'; $('fx').innerHTML = ''; $('bubble').hidden = true; $('fight').classList.remove('busy');
  document.activeElement?.blur();
  setLive(!!C.rig); show('fight'); drawHp(); drawInput(); drawTime();
  $('msg').textContent = '';
}
function drawHp() {
  $('bossHp').style.width = G.bossHp / G.L.bossHp * 100 + '%'; $('bossHpT').textContent = `${G.bossHp}/${G.L.bossHp}`;
  $('myHp').style.width = G.hp / G.C.hp * 100 + '%'; $('myHpT').textContent = `${G.hp}/${G.C.hp}`;
  $('myHp').className = G.hp / G.C.hp <= .3 ? 'low' : '';
}
function drawInput() {
  const n = norm(G.input).length, w = $('word');
  w.textContent = n ? G.input : 'พิมพ์คำศัพท์…'; w.className = n ? '' : 'empty'; w.style.setProperty('--n', Math.max(G.input.length, 1));
  const t = n ? tierOf(n) : null;
  $('power').innerHTML = TIERS.map(x => `<span class="${x === t ? 'on' : ''}" style="--c:${x.color}">${x === t ? `${n}×${x.mult} = ${n * x.mult}` : x.max > 90 ? '10+' : x.min === 1 ? '1–3' : x.min + '–' + x.max}</span>`).join('');
}
function drawTime() {
  $('timeT').textContent = Math.ceil(G.left); $('timer').style.setProperty('--p', G.left / G.L.time);
  $('timer').classList.toggle('hurry', G.left <= 5 && G.phase === 'play');
}
let last = performance.now();
setInterval(() => {
  const now = performance.now(), dt = Math.min((now - last) / 1000, .5); last = now;
  if (!G || G.phase !== 'play' || document.hidden || document.querySelector('dialog[open]')) return;
  G.left = Math.max(0, G.left - dt); G.elapsed += dt; drawTime();
  if (G.left <= 0) bossTurn();
}, 100);

function setPhase(p) { G.phase = p; $('fight').classList.toggle('busy', p !== 'play'); drawTime(); }
function anim(el, cls) {
  const live = el.id === 'heroImg' ? G?.live && heroRig : G?.bossLive && bossRig;
  if (live) { if (cls === 'hit' || cls === 'atk') live.play(cls); return; }
  el.classList.remove('hit', 'atk', 'cmb', 'fin', 'back'); void el.offsetWidth; el.classList.add(cls); }
// จบท่าแล้วกลับไปขยับหายใจตามปกติ (cmb ค้างอยู่หน้าบอสจนกว่าจะจบคอมโบ)
for (const id of ['heroImg', 'bossImg']) $(id).addEventListener('animationend', e => e.currentTarget.classList.remove('hit', 'atk', 'fin', 'back'));
function fx(html, ms) { const d = document.createElement('div'); d.innerHTML = html; $('fx').append(d); setTimeout(() => d.remove(), ms); }
function reject(text) {
  $('msg').textContent = text; SFX.bad(); const b = $('wordbox'); b.className = 'wordbox'; void b.offsetWidth; b.className = 'wordbox bad';
}

async function submit() {
  const text = G.input.trim();
  if (!text) return reject('พิมพ์คำก่อนกด ENTER');
  const w = findWord(G.cat, text);
  if (!w) { G.wrong++; reject(isNear(G.cat, text) ? 'เกือบถูกแล้ว! ลองเช็กตัวสะกดอีกที' : `ไม่พบ “${text}” ใน${G.cat === 'free' ? 'พจนานุกรม' : 'หมวด' + CATEGORIES[G.cat].th}`); G.input = isNear(G.cat, text) ? text : ''; drawInput(); return; }
  const fix = spacingFix(text, w);
  if (fix) return reject(`เว้นวรรคผิด ต้องพิมพ์ “${fix}” ให้ถูกก่อน`);
  if (G.used.has(w.key)) { reject(`ใช้คำว่า “${w.word}” ไปแล้ว`); G.input = ''; drawInput(); return; }
  const g = G, t = tierOf(w.len), { dmg, boosted } = playerDamage(g.cls, w.len, g.L.time - g.left, g.hp / g.C.hp);
  g.used.add(w.key); g.words.push({ ...w, dmg, tier: t.name }); g.input = '';
  setPhase('anim'); $('wordbox').className = 'wordbox ok'; $('msg').textContent = w.th ? `${w.word} = ${w.th}` : w.word;
  const poses = COMBO[g.C.combo || g.live ? t.hits : 1], hits = splitDamage(dmg, poses.length), n = poses.length;
  if (g.live) heroRig.play('atk', n); else { anim($('heroImg'), g.C.combo ? 'cmb' : 'atk'); $('heroImg').src = HERO(g.cls, poses[0]); }
  fx(`<div class="fly" style="--c:${t.color}">${[...w.key].map(c => `<b>${c}</b>`).join('')}</div>`, 560);
  const when = g.live && MOTION[g.cls].hits(n).map(s => s * 1000);
  await wait(when ? when[0] : 480); if (G !== g) return;
  for (let i = 0; i < n; i++) {
    const end = i === n - 1;
    if (i && when) { await wait(when[i] - when[i - 1]); if (G !== g) return; }
    else if (i) { anim($('heroImg'), end && n > 2 ? 'fin' : 'cmb'); $('heroImg').src = HERO(g.cls, poses[i]); await wait(end && n > 2 ? 300 : 150); if (G !== g) return; }
    g.bossHp = Math.max(0, g.bossHp - hits[i]); drawHp(); anim($('bossImg'), 'hit'); SFX.hit(n > 1 ? Math.min(i + 1, 4) : TIERS.indexOf(t));
    if (end) break;
    fx(`<div class="dmg onBoss part" style="--x:${[-9, 9, -4][i]}%;--y:${[2, -1, -3][i]}%;--c:#b8450a">${hits[i]}</div>`, 620);
    if (!when) { await wait(190); if (G !== g) return; }
  }
  if (n > 2) { $('fight').classList.add('shakeit'); setTimeout(() => $('fight').classList.remove('shakeit'), 420); }
  fx(`<div class="dmg onBoss" style="--c:#b8450a">${dmg}<small>${t.name}${n > 1 ? ` · คอมโบ ×${n}` : ''}${boosted ? ' + ' + g.C.tag : ''}!</small></div>`, 1200);
  await wait(g.bossHp ? 650 : 900); if (G !== g) return;
  $('heroImg').src = HERO(g.cls); if (g.C.combo && n < 3) anim($('heroImg'), 'back');
  if (!g.bossHp) return finish(true);
  nextTurn();
}
function nextTurn() { G.left = G.L.time; $('wordbox').className = 'wordbox'; drawInput(); setPhase('play'); }

async function bossTurn() {
  const g = G, w = pickBossWord(g.cat, g.level, new Set([...g.used, ...g.bossUsed])), dmg = bossDamage(g.cls, w.len, g.level);
  g.bossUsed.add(w.key); g.bossWords.push({ ...w, dmg }); g.input = ''; drawInput(); setPhase('anim');
  $('msg').textContent = 'หมดเวลา!';
  $('bubble').innerHTML = `<strong>${esc(w.word)}</strong><div>${esc(w.th)}</div>`; $('bubble').hidden = false;
  anim($('bossImg'), 'atk'); $('bossImg').src = HERO(G.boss.img, true); if (!muted) say(w.word);
  await wait(500); if (G !== g) return;
  g.hp = Math.max(0, g.hp - dmg); drawHp(); anim($('heroImg'), 'hit'); SFX.boss();
  $('fight').classList.add('shakeit'); setTimeout(() => $('fight').classList.remove('shakeit'), 420);
  fx(`<div class="dmg onMe">-${dmg}</div>`, 1200);
  await wait(700); if (G !== g) return;
  $('bossImg').src = HERO(G.boss.img);
  await wait(1600); if (G !== g) return;
  $('bubble').hidden = true;
  if (!g.hp) return finish(false);
  $('msg').textContent = ''; nextTurn();
}

async function finish(win) {
  const g = G; setPhase('over'); if (g.live) heroRig.play(win ? 'win' : 'dead'); if (g.bossLive) bossRig.play(win ? 'dead' : 'win'); $(win ? 'bossImg' : 'heroImg').className = 'dead'; win ? SFX.win() : SFX.lose();
  await wait(1100); if (G !== g) return;
  drawResult(g, win); G = null; show('result'); if (win) celebrate();
}

/* ---------- สรุปผล ---------- */
const STAR = on => `<svg viewBox="0 0 24 24"><path d="m12 2.4 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5L2.500 9.300l6.600-.9z" fill="${on ? '#ffd317' : '#e3e3e3'}" stroke="${on ? '#ffb52e' : '#d2d2d2'}" stroke-width="1.500" stroke-linejoin="round"/></svg>`;
const sayBtn = w => canSay ? `<button class="say" data-say="${esc(w)}" aria-label="ฟังเสียง ${esc(w)}"><svg width="22" height="20" viewBox="0 0 22 20" fill="none" stroke="#0086c5" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7h3l5-4v14l-5-4H2z" fill="#0086c5"/><path d="M14 7a4 4 0 0 1 0 6M17 4a8 8 0 0 1 0 12"/></svg></button>` : '';
function wordTable(list, cls) {
  return `<table class="${cls}"><thead><tr><th>คำศัพท์</th><th>คำแปล</th><th class="num">พลัง</th><th></th></tr></thead><tbody>${list.map(w =>
    `<tr><td>${esc(w.word)}</td><td>${esc(w.th || '–')}</td><td class="num">${w.dmg}</td><td class="sayc">${sayBtn(w.word)}</td></tr>`).join('')}</tbody></table>`;
}
/* ชนะ: "You Win!" เด้งขึ้นกลางจอแล้วหายไป พร้อมกระดาษสีโปรย */
function celebrate() {
  const box = $('winFx'), r = (a, b) => a + Math.random() * (b - a), COL = ['#ff5f91', '#ffd317', '#00b4ff', '#7bcf4e', '#9b59d0', '#ff961f'];
  const bits = matchMedia('(prefers-reduced-motion:reduce)').matches ? '' : Array.from({ length: 110 }, (_, i) => { const w = r(7, 13); return `<i style="left:${r(-2, 100).toFixed(1)}%;width:${w.toFixed(1)}px;height:${(w * r(.5, 1.7)).toFixed(1)}px;background:${COL[i % 6]};border-radius:${i % 4 ? 2 : 50}${i % 4 ? 'px' : '%'};--x:${r(-90, 90).toFixed(0)}px;--r:${r(-900, 900).toFixed(0)}deg;animation-duration:${r(2, 3.6).toFixed(2)}s;animation-delay:${r(0, .9).toFixed(2)}s"></i>`; }).join('');
  box.innerHTML = bits + '<b>You Win!</b>'; box.hidden = false; const mine = box.lastChild; setTimeout(() => { if (box.lastChild === mine) { box.hidden = true; box.innerHTML = ''; } }, 4700);
}
function drawResult(g, win) {
  const dmg = g.words.reduce((a, w) => a + w.dmg, 0), hp = win ? g.hp : 0, bonus = win ? g.L.bonus : 0, total = dmg + hp + bonus;
  const r = g.hp / g.C.hp, stars = win ? r >= .7 ? 3 : r >= .35 ? 2 : 1 : 0;
  const key = `best-${g.cat}-${g.level}`, best = +store.get(key) || 0, record = total > best;
  if (record) store.set(key, total);
  $('outcome').textContent = win ? record ? 'สถิติใหม่' : '' : 'แพ้'; $('outcome').hidden = win && !record;
  $('outcome').className = 'outcome' + (win ? '' : ' lose');
  $('score').textContent = total.toLocaleString('en-US');
  $('stars').innerHTML = [1, 2, 3].map(i => STAR(i <= stars)).join(''); $('stars').setAttribute('role', 'img'); $('stars').setAttribute('aria-label', `${stars} จาก 3 ดาว`);
  const longest = g.words.reduce((a, w) => !a || w.len > a.len ? w : a, null), tries = g.words.length + g.wrong;
  const sec = Math.round(g.elapsed);
  $('stats').innerHTML = [['คำที่ตอบถูก', g.words.length], ['ความแม่นยำ', tries ? Math.round(g.words.length / tries * 100) + '%' : '–'], ['คำที่ยาวที่สุด', longest ? `<span style="font-size:${longest.len > 9 ? 17 : 23}px">${esc(longest.word)}</span>` : '–'], ['เวลาคิด', `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`]]
    .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('myPart').hidden = !g.words.length; $('myWords').innerHTML = wordTable(g.words, '');
  $('bossPart').hidden = !g.bossWords.length; $('bossWords').innerHTML = wordTable(g.bossWords, 'bw');
}
}
