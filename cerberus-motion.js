/* ท่าทางของบอสหมาสามหัว (ด่านยาก): ยืนขู่ กระโจนกัดสามหัวต่อเนื่อง โดนฟัน ล้ม หอน */
const CerberusMotion = (() => {
  const { mix, clamp, PI, add, sub, dot, len, norm3, mul, app, euler, arc, about, X, on, at, blender, track } = Rig;
  if (typeof CERBERUS_RIG === 'undefined') return null; const J = CERBERUS_RIG.joints, HEADS = ['M', 'R', 'L'];
  /* yaw หันตัว · lean เอนสะโพก · ch อก · y ย่อ · hop ลอยจากพื้น · n_ h_ คอและหัวแต่ละหัว (บวก = ก้ม) · jaw อ้าปาก [กลาง,ขวา,ซ้าย] · tl หาง · ear หูลู่ · ff bf เท้าหน้า/หลัง [ยก,ไปหน้า] */
  const IDLE = { yaw: .5, lean: [0, 0, 0], ch: [0, 0, 0], y: 0, hop: 0, nM: [0, 0, 0], hM: [0, 0, 0], nR: [0, 0, 0], hR: [0, 0, 0], nL: [0, 0, 0], hL: [0, 0, 0], jaw: [.42, .36, .36], tl: [0, 0], ear: 0, ff: [0, 0], bf: [0, 0], eye: 1 }, P = o => ({ ...IDLE, ...o });
  const lunge = { yaw: .85, lean: [.04, 0, 0], ch: [.12, 0, 0], y: -.14, ff: [0, .22], bf: [0, -.2], ear: .5, tl: [-.25, .2] };
  const K = { idle: IDLE,
    crouch: P({ yaw: .75, lean: [.05, 0, 0], ch: [.1, 0, 0], y: -.34, nM: [-.25, 0, 0], hM: [.1, 0, 0], nR: [-.2, 0, 0], nL: [-.2, 0, 0], jaw: [.1, .1, .1], ear: .7, tl: [.2, -.2] }),
    leap: P({ yaw: .85, lean: [-.18, 0, 0], ch: [.08, 0, 0], hop: .42, y: -.06, nM: [.42, 0, 0], hM: [-.25, 0, 0], jaw: [.8, .75, .75], ear: .6, ff: [.45, .6], bf: [.1, -.5], tl: [-.3, .1] }),
    bM: P({ ...lunge, nM: [.5, 0, 0], hM: [-.35, 0, 0], nR: [-.15, 0, 0], hR: [-.1, 0, 0], nL: [-.15, 0, 0], hL: [-.1, 0, 0] }),
    bR: P({ ...lunge, yaw: 1.05, nM: [-.2, 0, 0], hM: [-.1, 0, 0], nR: [.5, .45, 0], hR: [-.35, .35, 0], nL: [-.15, 0, 0] }),
    bL: P({ ...lunge, yaw: .6, nM: [-.2, 0, 0], hM: [-.1, 0, 0], nR: [-.15, 0, 0], nL: [.45, -.15, 0], hL: [-.3, -.1, 0] }),
    back: P({ yaw: .75, lean: [.14, 0, 0], hop: .35, nM: [.1, 0, 0], ff: [.2, -.1], bf: [.2, .25], tl: [.1, .1], ear: .4 }),
    hurt: P({ yaw: .36, lean: [-.09, 0, .04], ch: [-.12, 0, 0], y: -.06, nM: [-.35, .12, 0], hM: [-.25, .1, .2], nR: [-.3, -.15, 0], hR: [-.2, -.1, -.2], nL: [-.3, .2, 0], hL: [-.2, .1, .22], jaw: [.75, .7, .7], ear: .9, tl: [-.15, .35], eye: .12 }),
    sag: P({ y: -.36, ch: [.1, 0, .04], nM: [-.2, .1, 0], hM: [-.3, 0, .2], nR: [0, -.1, 0], hR: [-.1, 0, -.2], nL: [.1, .1, 0], hL: [-.1, 0, .2], jaw: [.6, .5, .5], ear: .8, eye: .1 }),
    dead: P({ yaw: .5, y: -.6, lean: [.05, 0, 0], ch: [.2, 0, 0], nM: [.8, .1, 0], hM: [-.7, .15, .12], nR: [.75, -.15, 0], hR: [-.65, -.1, -.3], nL: [.75, .15, 0], hL: [-.65, .1, .3], jaw: [.12, .1, .1], ear: 1, tl: [.5, .1], eye: .06 }),
    howl: P({ yaw: .42, lean: [-.07, 0, 0], ch: [-.1, 0, 0], nM: [-.2, 0, 0], hM: [-.6, 0, 0], nR: [-.15, -.1, 0], hR: [-.55, 0, -.05], nL: [-.15, .1, 0], hL: [-.55, 0, .05], jaw: [.55, .5, .5], ear: .5, tl: [-.15, 0] }) };
  const CLIPS = {
    atk: { keys: [[.15, 'crouch', 0, 'out'], [.33, 'leap', .62, 'io'], [.47, 'bM', 1, 'in'], [.53, 'bM', 1, 'lin'], [.65, 'bR', 1, 'io'], [.7, 'bR', 1, 'lin'], [.82, 'bL', 1, 'io'], [.92, 'bL', 1, 'lin'], [1.12, 'back', .4, 'io'], [1.28, 'crouch', 0, 'in'], [1.55, 'idle', 0, 'io']], end: 1.55, bite: [.49, .66, .83] },
    hit: { keys: [[.06, 'hurt', -.16, 'out'], [.16, 'hurt', -.2, 'lin'], [.46, 'idle', 0, 'io']], end: .46 },
    dead: { keys: [[.1, 'hurt', -.2, 'out'], [.4, 'sag', -.2, 'io'], [.75, 'dead', -.1, 'in']], end: 1e9 },
    win: { keys: [[.35, 'howl', 0, 'out']], end: 1e9, howl: 1 } };
  const blend = blender(new Set());
  function motion(clip, t, now, from) {
    let p = IDLE, x = 0; if (clip) ({ p, x } = track(clip, t, from, K, blend));
    // หายใจ แต่ละหัวส่ายคนละจังหวะ แกว่งหาง
    const z = clip === CLIPS.dead ? clamp(1 - t / .4) : 1, a = (clip ? .4 : 1) * z, b = (now + 1.1) % 4.7, br = Math.sin(now * 2.6), o = { ...p, y: p.y + (br * .02 - .02) * z, ch: [p.ch[0] - br * .015 * z, p.ch[1] + Math.sin(now * .8) * .03 * a, p.ch[2]], tl: [p.tl[0] + Math.sin(now * 2.1) * .06 * z, p.tl[1] + Math.sin(now * 1.7) * .16 * z], jaw: [...p.jaw] };
    HEADS.forEach((k, i) => { const f = i * 2.1, n = p['n' + k], h = p['h' + k]; o['n' + k] = [n[0] + Math.sin(now * 1.7 + f) * .05 * a, n[1] + Math.sin(now * .9 + f) * .06 * a, n[2]]; o['h' + k] = [h[0] - Math.sin(now * 1.7 + f - .6) * .06 * a, h[1] + Math.sin(now * 1.1 + f) * .1 * a, h[2] + Math.sin(now * 1.3 + f) * .05 * a];
      if (!clip) o.jaw[i] += Math.sin(now * 2.6 + f) * .07; if (clip?.howl) { const w = Math.sin(now * 3 + f); o.jaw[i] += w * .12; o['h' + k][0] -= w * .08; }
      if (clip?.bite) { const d = t - clip.bite[i]; if (d > -.3 && d < .24) o.jaw[i] = d < -.05 ? mix(o.jaw[i], .85, clamp((d + .3) / .12)) : d < 0 ? mix(.85, .02, (d + .05) / .05) : d < .1 ? .02 : mix(.02, p.jaw[i], (d - .1) / .14); } });
    if (!clip && b < .14) o.eye = Math.abs(b / .07 - 1) * .94 + .06; return { p: o, x };
  }
  function solve(p) {
    const o = {}, root = X(euler([0, p.yaw, 0]), [0, p.hop, 0]), base = about(J.hip, euler(p.lean)), Bd = X(base.R, add(base.p, [0, p.y, 0])), rot = (pt, a) => about(pt, euler(a)), Ch = on(Bd, rot(J.chest, p.ch));
    o.hip = on(root, Bd); o.chest = o.cR = o.cL = on(root, Ch);
    for (const k of HEADS) { const D = J.heads[k], Y = euler([0, D.yaw, 0]), Yi = euler([0, -D.yaw, 0]), loc = v => add(D.p, app(Y, v), D.s), turn = (pt, a) => about(pt, mul(mul(Y, euler(a)), Yi)); // หมุนตามแนวหน้าของหัวนั้น
      o['n' + k] = on(o.chest, turn(D.n, p['n' + k])); const h = o['h' + k] = on(o['n' + k], turn(D.p, p['h' + k])), i = HEADS.indexOf(k), ey = D.p[1] + J.eyeY * D.s;
      o['j' + k] = on(h, turn(loc(J.jaw), [p.jaw[i], 0, 0])); o['e' + k] = on(h, X([1, 0, 0, 0, p.eye, 0, 0, 0, 1], [0, ey * (1 - p.eye), 0])); o['a' + k] = on(h, turn(loc(J.ear), [-p.ear * .55, 0, 0])); }
    o.collar = on(o.chest, about(J.heads.M.n, euler(p.nM.map(v => v * .5))));
    const [a, b] = p.tl; o.t1 = on(o.hip, rot(J.t1, [a - p.lean[0] * .5, b * .6, 0])); o.t2 = on(o.t1, rot(J.t2, [a, b, 0])); o.t3 = on(o.t2, rot(J.t3, [0, b * .6, b * .8]));
    // ขา: เท้าอยู่กับที่ (หรือยกตามท่า) แล้วหาเข่าให้พอดี
    for (const k of ['f', 'b']) for (const s of [-1, 1]) { const L = J.legs[k], n = k + (s < 0 ? 'R' : 'L'), m = v => [v[0] * s, v[1], v[2]], H = m(L.hip), Q = m(L.knee), A = m(L.ank), [up, fw] = p[k + 'f'], F = add(A, [0, up, fw * (s < 0 ? 1 : .75)]), h = at(k === 'f' ? Ch : Bd, H), v = sub(F, h), l = len(v), u = norm3(v), a1 = len(sub(Q, H)), b1 = len(sub(A, Q)), hint = sub(Q, H), ru = norm3(sub(A, H)), bend = norm3(add(hint, ru, -dot(hint, ru)));
      const d = Math.min(l, a1 + b1 - .002), mm = (a1 * a1 - b1 * b1 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, a1 * a1 - mm * mm)), side = norm3(add(bend, u, -dot(bend, u))), kn = add(add(h, u, mm), side, hh), E = l > d ? add(h, u, d) : F;
      const R1 = arc(sub(Q, H), sub(kn, h)), R2 = arc(sub(A, Q), sub(E, kn)), T = euler([p.hop * (k === 'f' ? -.5 : .9), 0, 0]); o[n + 'u'] = on(root, X(R1, sub(h, app(R1, H)))); o[n + 'l'] = on(root, X(R2, sub(kn, app(R2, Q)))); o[n + 'p'] = on(root, X(T, sub(E, app(T, A)))); }
    return o;
  }
  /* รอยงับ: เขี้ยวบนล่างหุบเข้าหากันตรงตัวผู้เล่น ครั้งละหัว */
  function over(a) {
    if (!a.clip?.bite) return null; const v = [], M = a.M, cx = (M.target - a.cx) / M.unit, cy = M.aim / M.unit;
    a.clip.bite.forEach((tb, i) => { const d = a.t - tb; if (d < -.07 || d > .22) return; const shut = clamp((d + .07) / .07), al = d < .1 ? 1 : 1 - (d - .1) / .12, gap = mix(.75, .02, shut * shut), S = .62, ox = cx + [0, -.14, .14][i], oy = cy + [.05, -.12, .2][i], tilt = [0, .3, -.3][i], c = Math.cos(tilt), s = Math.sin(tilt), pt = (x, y, col) => v.push(ox + (x * c - y * s) * S, oy + (x * s + y * c) * S, 2, ...col, al);
      for (const [g, col] of [[.075, [.45, .08, .14]], [0, [1, .96, .87]]]) for (const q of [1, -1]) for (let j = 0; j < (q > 0 ? 5 : 4); j++) { const x = (j - (q > 0 ? 2 : 1.5)) * .4, e = Math.abs(x) / .8, h = q > 0 ? .5 + .22 * (1 - Math.abs(e - .5) * 2) : .5, y0 = q * (gap + .27 - e * e * .1); pt(x - .19 - g, y0 + q * g, col); pt(x + .19 + g, y0 + q * g, col); pt(x, y0 - q * (h + g * 2), col); } });
    return v;
  }
  return { rig: CERBERUS_RIG, motion, solve, over, clip: name => CLIPS[name] || null, px: (x, M) => x > 0 ? mix(M.home, Math.max(M.home, M.target - M.unit * 1.9), x) : M.home + x * M.unit, shadow: p => { const k = 1 - p.hop * .3; return [1.65 * k, .27 * k, 0]; },
    deform: 'vec3 o=bone(i,q);float k=w;if(k>.001)o=mix(o,bone(i+1,q),k);' };
})();
