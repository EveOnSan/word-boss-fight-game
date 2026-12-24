/* ท่าทางของบอสมังกรสี่ปีก: ยืนกระพือปีก พ่นไฟ โดนฟัน ล้ม คำราม */
const DragonMotion = (() => {
  const { mix, clamp, PI, add, sub, dot, len, norm3, mul, app, euler, arc, about, X, on, at, blender, track } = Rig;
  if (typeof DRAGON_RIG === 'undefined') return null; const J = DRAGON_RIG.joints;
  /* yaw หันตัว · lean เอนตัว · y ย่อ · n1 n2 hd คอสองท่อน+หัว · jaw อ้าปาก · tl หาง · f g ปีกบน (โคน,ปลาย) · f2 g2 ปีกล่าง · fr ยกขาหน้า · eye ลืมตา */
  const IDLE = { yaw: .62, lean: [0, 0, 0], y: 0, n1: [0, 0, 0], n2: [0, 0, 0], hd: [.05, 0, 0], jaw: .26, tl: [0, 0], f: 0, g: 0, f2: 0, g2: 0, fr: 0, eye: 1 }, P = o => ({ ...IDLE, ...o });
  const K = { idle: IDLE,
    rear: P({ yaw: .72, lean: [-.24, 0, 0], n1: [-.32, 0, 0], n2: [-.3, 0, 0], hd: [.42, 0, 0], jaw: .12, tl: [-.12, .25], f: .42, g: .15, f2: .38, g2: .15, fr: .4 }),
    fire: P({ yaw: .92, lean: [.1, 0, 0], y: -.1, n1: [.42, 0, 0], n2: [.34, 0, 0], hd: [-.5, 0, 0], jaw: .72, tl: [.1, -.25], f: -.32, g: -.35, f2: -.22, g2: -.3 }),
    hurt: P({ yaw: .48, lean: [-.1, 0, .05], y: -.06, n1: [-.26, .12, 0], n2: [-.24, .14, 0], hd: [-.18, .1, .16], jaw: .62, tl: [-.1, .3], f: .28, g: -.3, f2: .2, g2: -.25, eye: .12 }),
    sag: P({ y: -.28, lean: [.06, 0, .05], n1: [-.1, .1, 0], n2: [-.25, .1, 0], hd: [-.3, 0, .15], jaw: .6, f: .1, g: -.5, f2: .05, g2: -.4, eye: .1 }),
    dead: P({ yaw: .7, y: -.46, lean: [.06, 0, .05], n1: [1.0, .1, 0], n2: [.5, .1, 0], hd: [-1.2, -.5, .05], jaw: .1, tl: [.12, .1], f: -.95, g: -.5, f2: -.6, g2: -.35, eye: .06 }),
    roar: P({ yaw: .55, lean: [-.16, 0, 0], n1: [-.2, 0, 0], n2: [-.2, 0, 0], hd: [-.3, 0, 0], jaw: .8, f: .4, g: .25, f2: .35, g2: .2, fr: .15 }) };
  const CLIPS = {
    atk: { keys: [[.17, 'rear', -.25, 'out'], [.21, 'rear', -.28, 'lin'], [.35, 'fire', .3, 'io'], [1.12, 'fire', .34, 'lin'], [1.55, 'idle', 0, 'io']], end: 1.55, fire: [.29, 1.0] },
    hit: { keys: [[.06, 'hurt', -.16, 'out'], [.16, 'hurt', -.2, 'lin'], [.46, 'idle', 0, 'io']], end: .46 },
    dead: { keys: [[.1, 'hurt', -.2, 'out'], [.4, 'sag', -.2, 'io'], [.75, 'dead', -.1, 'in']], end: 1e9 },
    win: { keys: [[.35, 'roar', 0, 'out']], end: 1e9, flap: 1 } };
  const blend = blender(new Set());
  function motion(clip, t, now, from) {
    let p = IDLE, x = 0, amp = 1; if (clip) { ({ p, x } = track(clip, t, from, K, blend)); amp = clip === CLIPS.dead ? 0 : clip.flap ? 1.7 : .35; }
    // กระพือปีก หายใจ ส่ายหาง ตลอดเวลา ปีกล่างช้ากว่าปีกบนครึ่งจังหวะ
    const w = now * (clip?.flap ? 9 : 3.1), s = Math.sin(w), c = Math.sin(now * 1.55), b = (now + 1.4) % 4.3, q = (v, i, d) => v.map((n, k) => k === i ? n + d : n), z = clip === CLIPS.dead ? clamp(1 - t / .4) : 1;
    p = { ...p, y: p.y + (Math.sin(now * 3.1 - .6) * .03 - .03) * z, lean: q(p.lean, 0, Math.sin(now * 3.1 - .3) * .012 * z), n1: [p.n1[0] + c * .035 * z, p.n1[1] + Math.sin(now * .9) * .06 * z, p.n1[2]], n2: q(p.n2, 0, Math.sin(now * 1.55 - .7) * .045 * z), hd: [p.hd[0] - c * .06 * z, p.hd[1] + Math.sin(now * .9 - .5) * .08 * z, p.hd[2]], tl: [p.tl[0] + Math.sin(now * 1.9) * .04 * z, p.tl[1] + Math.sin(now * 1.5) * .16 * z],
      f: p.f + s * .15 * amp, g: p.g + Math.sin(w - 1.1) * .2 * amp, f2: p.f2 + Math.sin(w - 1.5) * .13 * amp, g2: p.g2 + Math.sin(w - 2.6) * .17 * amp, jaw: p.jaw + (clip ? 0 : c * .05) + (clip?.fire && t > clip.fire[0] && t < clip.fire[1] ? Math.sin(now * 46) * .035 : 0), eye: !clip && b < .14 ? Math.abs(b / .07 - 1) * .94 + .06 : p.eye };
    return { p, x };
  }
  function solve(p) {
    const o = {}, root = X(euler([0, p.yaw, 0]), [0, 0, 0]), base = about(J.body, euler(p.lean)), Bd = X(base.R, add(base.p, [0, p.y, 0])), B = on(root, Bd), rot = (pt, a) => about(pt, euler(a));
    o.body = B; o.n1 = on(B, rot(J.n1, p.n1)); o.n2 = on(o.n1, rot(J.n2, p.n2)); o.head = on(o.n2, rot(J.head, p.hd)); o.jaw = on(o.head, rot(J.jaw, [p.jaw, 0, 0])); o.eyes = on(o.head, X([1, 0, 0, 0, p.eye, 0, 0, 0, 1], [0, J.eyeY * (1 - p.eye), 0]));
    const [a, b] = p.tl, lift = -p.lean[0] * .5 - p.y * .35; o.t1 = on(B, rot(J.t1, [lift + a, b * .5, 0])); o.t2 = on(o.t1, rot(J.t2, [a - p.y * .12, b * .8, 0])); o.t3 = on(o.t2, rot(J.t3, [a, b, 0])); o.t4 = on(o.t3, rot(J.t4, [a, b * 1.2, 0]));
    for (const w of ['w1', 'w2']) for (const s of [-1, 1]) { const D = J.wing[w], S = s < 0 ? 'R' : 'L', m = v => [v[0] * s, v[1], v[2]], [f, g] = w === 'w1' ? [p.f, p.g] : [p.f2, p.g2]; o[w + S + 'a'] = on(B, rot(m(D.S), [0, f * -.25 * s, f * s])); o[w + S + 'h'] = on(o[w + S + 'a'], rot(m(D.W), [0, g * -.3 * s, g * s])); }
    // ขา: เท้าเหยียบพื้นอยู่กับที่ แล้วหาเข่าให้พอดี
    for (const k of ['f', 'b']) for (const s of [-1, 1]) { const L = J.legs[k], n = k + (s < 0 ? 'R' : 'L'), m = v => [v[0] * s, v[1], v[2]], H = m(L.hip), Q = m(L.knee), A = m(L.ank), up = k === 'f' ? p.fr * (s < 0 ? 1 : .8) : 0, F = add(A, [0, up, up * .35]), h = at(Bd, H), v = sub(F, h), l = len(v), u = norm3(v), a1 = len(sub(Q, H)), b1 = len(sub(A, Q)), hint = sub(Q, H), ru = norm3(sub(A, H)), bend = norm3(add(hint, ru, -dot(hint, ru))); let kn;
      const d = Math.min(l, a1 + b1 - .002), mm = (a1 * a1 - b1 * b1 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, a1 * a1 - mm * mm)), side = norm3(add(bend, u, -dot(bend, u))); kn = add(add(h, u, mm), side, hh);
      const R1 = arc(sub(Q, H), sub(kn, h)), R2 = arc(sub(A, Q), sub(F, kn)), T = euler([up * .9, 0, 0]); o[n + 'u'] = on(root, X(R1, sub(h, app(R1, H)))); o[n + 'l'] = on(root, X(R2, sub(kn, app(R2, Q)))); o[n + 'p'] = on(root, X(T, sub(F, app(T, A)))); }
    return o;
  }
  /* ไฟม่วง: ลูกไฟพุ่งจากปากไปหาผู้เล่น คำนวณจากเวลาล้วนๆ */
  const rnd = i => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };
  function over(a) {
    if (!a.clip?.fire) return null; const [t0, t1] = a.clip.fire, LIFE = .3, v = [], M = a.M, m = at(a.S.head, J.mouth), to = [(M.target - a.cx) / M.unit, M.aim / M.unit, m[2]], list = [];
    for (let i = 0; i < 74; i++) { const b = mix(t0, t1, i / 73), k = (a.t - b) / LIFE; if (k <= 0 || k >= 1) continue; list.push([i, k]); }
    const dir = norm3([to[0] - m[0], to[1] - m[1], 0]), nx = [-dir[1], dir[0], 0];
    for (const [grow, col, al] of [[1.0, [.46, .2, .72], .92], [.72, [.86, .36, .9], .95], [.42, [1, .88, 1], 1]]) for (const [i, k] of list) { const e = 1 - (1 - k) ** 1.5, sp = (rnd(i) - .5) * (.15 + e * 1.1), c = add([0, 1, 2].map(j => mix(m[j], to[j], e * 1.06)), nx, sp), r = (.13 + e * .46 * (.7 + rnd(i + 9) * .6)) * grow * (k > .75 ? (1 - k) * 4 : 1), n = 12; if (grow < .5 && k > .7) continue;
      for (let j = 0; j < n; j++) for (const q of [null, j, j + 1]) v.push(c[0] + (q === null ? 0 : Math.cos(q / n * 2 * PI) * r), c[1] + (q === null ? 0 : Math.sin(q / n * 2 * PI) * r), c[2], ...col, al); }
    return v;
  }
  return { rig: DRAGON_RIG, motion, solve, over, clip: name => CLIPS[name] || null, px: (x, M) => M.home + x * M.unit, shadow: p => [1.75, .26, -.25],
    deform: 'vec3 o=bone(i,q);float k=w;if(k>.001)o=mix(o,bone(i+1,q),k);' };
})();
