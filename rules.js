/* กติกาและตัวเลขสมดุลเกมทั้งหมดอยู่ในไฟล์นี้ */
const TIERS = [ // พลังโจมตี = จำนวนตัวอักษร × ตัวคูณ
  { min: 1,  max: 3,  mult: 3, hits: 1, name: 'Light',    th: 'เบา',     color: '#7fc8f8', ex: 'egg' },
  { min: 4,  max: 5,  mult: 4, hits: 1, name: 'Good',     th: 'ดี',      color: '#7bcf4e', ex: 'bread' },
  { min: 6,  max: 7,  mult: 5, hits: 2, name: 'Great',    th: 'แรง',     color: '#ffd21a', ex: 'cookie' },
  { min: 8,  max: 9,  mult: 6, hits: 3, name: 'Super',    th: 'แรงมาก',  color: '#ff961f', ex: 'hamburger' },
  { min: 10, max: 99, mult: 7, hits: 4, name: 'Ultimate', th: 'สุดยอด',  color: '#ff5f8f', ex: 'strawberry' }
];

/* คอมโบ: จำนวนครั้งที่ฟัน (hits) -> ลำดับท่า 1 ฟันลง, 2 เสยขึ้น, 3 กระโดดฟันปิด — ใช้กับตัวละครที่มี combo: true */
const COMBO = { 1: [1], 2: [1, 2], 3: [1, 2, 3], 4: [1, 2, 1, 3] };
/* แบ่งพลังโจมตีเป็นรายครั้ง รวมแล้วเท่าเดิมเสมอ ครั้งสุดท้ายแรงสุด */
function splitDamage(dmg, hits) {
  const one = Math.floor(dmg / (hits + 1)) || 1, a = Array(hits - 1).fill(one);
  return [...a, dmg - one * (hits - 1)];
}

const CLASSES = {
  magician:  { en: 'Magician',  th: 'นักเวท', hp: 100, stat: 'พลังโจมตี', boost: '+30%', when: 'เมื่อใช้คำ 7 ตัวอักษรขึ้นไป', tag: 'เวทคำยาว', rig: true, c: ['#c4e6ff', '#f6fbff', '#0a6fa8'] },
  warrior:   { en: 'Warrior',   th: 'นักรบ',  hp: 110, stat: 'ดาเมจที่ได้รับ', boost: '−25%', when: 'ทุกครั้งที่บอสโจมตี', tag: 'เกราะเหล็ก', combo: true, rig: true, c: ['#feefc3', '#fffbee', '#6b2f08'] },
  assassin:  { en: 'Assassin',  th: 'นักฆ่า', hp: 100, stat: 'พลังโจมตี', boost: '+40%', when: 'เมื่อตอบภายใน 6 วินาที', tag: 'โจมตีเร็ว', rig: true,  c: ['#d8b5e5', '#fcf5ff', '#6b3884'] },
  archer:    { en: 'Archer',    th: 'นักธนู', hp: 120, stat: 'พลังโจมตี', boost: '+50%', when: 'เมื่อพลังชีวิตเหลือไม่เกินครึ่ง', tag: 'ฮึดสู้', rig: true,      c: ['#a9dc8a', '#f6fdf0', '#2f6b27'] }
};

const LEVELS = {
  easy:   { th: 'ง่าย',  bossHp: 250, time: 30, bossMult: 0.3, bossMin: 6, bonus: 100, boss: 'skeleton' },
  normal: { th: 'ปกติ', bossHp: 350, time: 22, bossMult: 0.4, bossMin: 8, bonus: 200, boss: 'dragon' },
  hard:   { th: 'ยาก',  bossHp: 500, time: 15, bossMult: 0.5, bossMin: 9, bonus: 300, boss: 'cerberus' }
};

/* บอสประจำด่าน: img = ชื่อภาพนิ่งใน assets/, size = ขนาดเทียบกับมังกร (.6 = เท่าผู้เล่น) */
const BOSSES = { skeleton: { th: 'บอสนักรบโครงกระดูก', img: 'skeleton', size: .6 }, dragon: { th: 'บอสมังกรสี่ปีก', img: 'boss' }, cerberus: { th: 'บอสหมาสามหัว', img: 'cerberus' } };

const CATEGORIES = {
  food:     { en: 'Food',     th: 'อาหาร' },
  animals:  { en: 'Animals',  th: 'สัตว์' },
  fruits:   { en: 'Fruits',   th: 'ผลไม้' },
  places:   { en: 'Places',   th: 'สถานที่' },
  objects:  { en: 'Objects',  th: 'สิ่งของ' },
  subjects: { en: 'Subjects', th: 'วิชาเรียน' },
  sports:   { en: 'Sports',   th: 'กีฬา' },
  jobs:     { en: 'Jobs',     th: 'อาชีพ' },
  computer: { en: 'Computer', th: 'คอมพิวเตอร์' },
  free:     { en: 'Free Mode', th: 'คำอะไรก็ได้' }
};

const FAST_SEC = 6, LONG_LEN = 7;
const norm = s => s.toLowerCase().replace(/[^a-z]/g, '');

/* DICT[category] = Map(คำแบบไม่เว้นวรรค -> {key, word, th, len}) */
const DICT = {};
for (const cat in WORD_DATA) {
  DICT[cat] = new Map();
  for (const item of WORD_DATA[cat].split(',')) {
    const [w, th] = item.split('=').map(s => (s || '').trim());
    const key = norm(w);
    if (key && !DICT[cat].has(key)) DICT[cat].set(key, { key, word: w, th, len: key.length });
  }
}

/* Free Mode: รวมคำทุกหมวด (มีคำแปล) + พจนานุกรมใน free-words.js (ไม่มีคำแปล) */
for (const cat in DICT) if (cat !== 'free') for (const [k, w] of DICT[cat]) if (!DICT.free.has(k)) DICT.free.set(k, w);
let FREE = null;
function unpackFree(s) { FREE = new Set(); let p = ''; for (const m of s.matchAll(/([A-Z])([a-z]*)/g)) FREE.add(p = p.slice(0, m[1].charCodeAt(0) - 65) + m[2]); }
const british = k => [k.replace('our', 'or'), k.replace(/is(e[drs]?|ing|ations?)$/, 'iz$1'), k.replace(/yse(d|s)?$/, 'yze$1'), k.replace(/tre(s?)$/, 'ter$1'), k.replace(/ll(ed|ing|ers?)$/, 'l$1')];
function findFree(input) { // รับ word แบบพหูพจน์/ผันรูปได้ แต่นับซ้ำกับคำเดิม เช่น cat กับ cats
  const d = DICT.free, k = norm(input), one = [k.replace(/ies$/, 'y'), k.replace(/s$/, ''), k.replace(/es$/, '')].filter(x => x !== k && x.length > 2);
  if (!k) return null; if (d.has(k)) return d.get(k);
  for (const x of one) if (d.has(x)) return d.get(x);
  const al = norm(WORD_ALIAS[k] || ''); if (al.length - k.length <= 3 && d.has(al)) return d.get(al); // ชื่อย่อไม่ให้แรงเท่าชื่อเต็ม
  if (!FREE || /[^a-z\s-]/i.test(input.trim())) return null;
  if (!FREE.has(k) && !british(k).some(x => x !== k && FREE.has(x))) return null;
  return { key: !k.endsWith('ss') && one.find(x => FREE.has(x)) || k, word: k, th: '', len: k.length };
}

function findWord(cat, input) {
  if (cat === 'free') return findFree(input);
  const d = DICT[cat], k = norm(input);
  if (!k) return null;
  const tries = [k, norm(WORD_ALIAS[k] || ''), k + 's'];
  if (k.endsWith('ies')) tries.push(k.slice(0, -3) + 'y');
  if (k.endsWith('es')) tries.push(k.slice(0, -2));
  if (k.endsWith('s')) tries.push(k.slice(0, -1));
  for (const t of tries) if (d.has(t)) return d.get(t);
  return null;
}

/* เว้นวรรคต้องตรงกับคำในคลัง คืนคำที่เขียนถูกเมื่อเว้นผิด ถ้าถูกแล้วคืน null (ตรงขีด - จะเว้นหรือไม่ก็ได้) */
function spacingFix(input, w) {
  const k = norm(input), b = w.key;
  const same = [k, k + 's', k + 'es', k.replace(/ies$/, 'y'), k.replace(/es$/, ''), k.replace(/s$/, '')].includes(b) || k === b.replace(/y$/, 'ies');
  if (!same) return null; // ชื่อย่อหรือตัวสะกดอื่น เช่น mice, tv
  const gaps = (s, re) => { const out = []; let n = 0; for (const c of s.toLowerCase()) if (/[a-z]/.test(c)) n++; else if (re.test(c)) out.push(n); return out; };
  const typed = gaps(input.trim(), /\s/), need = gaps(w.word, /\s/), free = gaps(w.word, /-/);
  return need.every(i => typed.includes(i)) && typed.every(i => need.includes(i) || free.includes(i)) ? null : w.word;
}

/* ผิดไปแค่ตัวเดียว (เกิน/ขาด/ผิด/สลับ) = "เกือบถูก" */
function isNear(cat, input) {
  const a = norm(input);
  if (a.length < 4) return false;
  for (const b of DICT[cat].keys()) if (oneOff(a, b)) return true;
  if (cat === 'free' && FREE) for (const b of FREE) if (oneOff(a, b)) return true;
  return false;
}
function oneOff(a, b) {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length)
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

const tierOf = len => TIERS.find(t => len >= t.min && len <= t.max);
const basePower = len => len * tierOf(len).mult;

function playerDamage(cls, len, sec, hpRatio) {
  let m = 1;
  if (cls === 'magician' && len >= LONG_LEN) m = 1.3;
  if (cls === 'assassin' && sec <= FAST_SEC) m = 1.4;
  if (cls === 'archer' && hpRatio <= 0.5) m = 1.5;
  return { dmg: Math.round(basePower(len) * m), boosted: m > 1 };
}
const bossDamage = (cls, len, level) =>
  Math.max(1, Math.round(basePower(len) * LEVELS[level].bossMult * (cls === 'warrior' ? 0.75 : 1)));

function pickBossWord(cat, level, used, rnd = Math.random) {
  const free = [...DICT[cat].values()].filter(w => !used.has(w.key));
  for (const min of [LEVELS[level].bossMin, 6, 1]) {
    const c = free.filter(w => w.len >= min);
    if (c.length) return c[Math.floor(rnd() * c.length)];
  }
  return [...DICT[cat].values()][0];
}

if (typeof module !== 'undefined') module.exports = { DICT, TIERS, CLASSES, LEVELS, BOSSES, CATEGORIES, unpackFree, findWord, spacingFix, isNear, COMBO, splitDamage, playerDamage, bossDamage, pickBossWord, basePower };
