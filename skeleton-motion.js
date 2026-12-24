/* ท่าทางของบอสนักรบโครงกระดูก (ด่านง่าย): ยืนตั้งท่า กระโดดฟันสองที โดนฟัน ร่างพังเป็นกอง ชูดาบ */
const SkeletonMotion = (() => {
  const { mix, clamp, PI, add, sub, dot, len, norm3, mul, app, euler, arc, basis, about, X, on, at, blender, track } = Rig;
  if (typeof SKELETON_RIG === 'undefined') return null; const J = SKELETON_RIG.joints;
  /* yaw หันตัว · lean เชิงกราน · tw ลำตัว · hd หัว · y ย่อ · hop ลอย · R L ตำแหน่งมือ (เทียบลำตัว) · bl ทิศใบดาบ (เทียบจอ) · sU sF ทิศบน/หน้าของโล่ · cp ผ้าคลุม · tb ผ้าเตี่ยว · fR fL เท้า [ยก,ไปหน้า] · eye เบ้าตา · col ร่างพัง */
  const IDLE = { yaw: .42, lean: [0, 0, 0], tw: [.04, 0, 0], hd: [.04, 0, 0], y: -.03, hop: 0, R: [-1.2, 1.52, .46], L: [1.0, 1.52, .5], bl: [-.42, .9, .1], sU: [.12, 1, 0], sF: [.3, 0, 1], cp: 0, tb: 0, fR: [0, 0], fL: [0, 0], eye: 1, col: 0 }, P = o => ({ ...IDLE, ...o });
  const K = { idle: IDLE,
    wind: P({ yaw: .3, lean: [-.08, 0, 0], tw: [-.12, -.35, 0], hd: [.1, .3, 0], y: -.16, R: [-1.18, 2.5, -.05], L: [.8, 1.7, .62], bl: [-.8, .6, 0], fL: [0, .15] }),
    leap: P({ yaw: .5, lean: [.1, 0, 0], tw: [-.1, -.4, 0], hd: [.05, .35, 0], hop: .38, R: [-1.05, 2.72, .15], L: [.95, 1.7, .5], bl: [-.35, .95, 0], cp: .5, tb: -.4, fR: [.2, -.3], fL: [.32, .4] }),
    slash: P({ yaw: .75, lean: [.16, 0, 0], tw: [.16, .5, 0], hd: [-.12, -.3, 0], y: -.16, R: [-.5, 1.55, .72], L: [1.12, 1.6, -.05], bl: [.88, -.38, .25], sU: [.5, 1, 0], sF: [.8, 0, .6], cp: .25, tb: .3, fR: [0, -.25], fL: [0, .35] }),
    rise: P({ yaw: .6, lean: [-.04, 0, 0], tw: [-.1, .1, 0], hd: [-.05, 0, 0], y: 0, R: [-.72, 2.35, .72], L: [1.1, 1.55, .1], bl: [.25, .97, 0], sU: [.3, 1, 0], sF: [.6, 0, .8], cp: .35, tb: -.2, fR: [0, -.15], fL: [0, .35] }),
    back: P({ yaw: .42, lean: [.08, 0, 0], hop: .3, tb: .3, cp: -.12, bl: [-.1, .98, .1], fR: [.2, .1], fL: [.15, -.1] }),
    hurt: P({ yaw: .25, lean: [-.16, 0, .05], tw: [-.18, .1, .04], hd: [-.3, .1, .22], y: -.08, R: [-1.3, 1.75, .1], L: [.82, 1.8, .55], bl: [-.95, .3, .1], cp: .2, tb: .4, eye: .3 }),
    dead: P({ yaw: .3, tw: [.1, 0, 0], y: -.1, col: 1, eye: .3 }),
    win: P({ yaw: .35, lean: [-.05, 0, 0], tw: [-.12, 0, 0], hd: [-.22, 0, 0], R: [-1.12, 2.72, .15], L: [1.12, 1.55, .3], bl: [-.12, .99, 0], cp: .15 }) };
  const CLIPS = {
    atk: { keys: [[.14, 'wind', 0, 'out'], [.4, 'leap', .85, 'io'], [.51, 'slash', 1, 'in', 1], [.64, 'slash', 1, 'lin'], [.76, 'rise', 1, 'io', 1], [.92, 'rise', 1, 'lin'], [1.12, 'back', .4, 'io'], [1.3, 'idle', 0, 'io']], end: 1.3 },
    hit: { keys: [[.06, 'hurt', -.16, 'out'], [.17, 'hurt', -.2, 'lin'], [.46, 'idle', 0, 'io']], end: .46, rattle: 1 },
    dead: { keys: [[.1, 'hurt', -.18, 'out'], [.32, 'hurt', -.2, 'lin'], [.85, 'dead', -.2, 'in']], end: 1e9, rattle: 1 },
    win: { keys: [[.3, 'win', 0, 'out']], end: 1e9, laugh: 1 } };
  const blend = blender(new Set(['bl', 'sU', 'sF']));
  function motion(clip, t, now, from) {
    let p = IDLE, x = 0, swing = 0; if (clip) ({ p, x, swing } = track(clip, t, from, K, blend));
    const z = 1 - p.col, a = (clip ? .35 : 1) * z, br = Math.sin(now * 2.7), b = (now + 2) % 4.9, sh = clip?.rattle ? Math.sin(now * 70) * clamp(1 - t / .36) : 0, ha = clip?.laugh ? Math.abs(Math.sin(now * 7)) : 0;
    p = { ...p, y: p.y + (br * .025 - .02) * z - ha * .05, tw: [p.tw[0] + br * .015 * a + ha * .05, p.tw[1] + Math.sin(now * 1.35) * .05 * a, p.tw[2] + sh * .05], hd: [p.hd[0] - br * .03 * a - ha * .1, p.hd[1] + Math.sin(now * 1.35 - .5) * .07 * a, p.hd[2] + Math.sin(now * 1.1) * .035 * a + sh * .09],
      R: [p.R[0], p.R[1] + Math.sin(now * 2.7 - .5) * .035 * a + ha * .12, p.R[2]], L: [p.L[0], p.L[1] + Math.sin(now * 2.7 - .8) * .03 * a, p.L[2]], bl: [p.bl[0] + Math.sin(now * 1.8) * .05 * a, p.bl[1], p.bl[2]], cp: p.cp + Math.sin(now * 2.2) * .05 * z + .04 * z, tb: p.tb + Math.sin(now * 2.4) * .06 * z, eye: !clip && b < .14 ? Math.abs(b / .07 - 1) * .9 + .1 : p.eye };
    return { p, x, swing };
  }
  /* ท่อนบน+ล่าง: rest = [โคน, ข้อกลาง, ปลาย]  h โคนตอนนี้  F ปลายที่ต้องการ  hint ทิศที่ข้องอ */
  function limb([H, Q, A], h, F, hint) {
    const v = sub(F, h), l = len(v), u = norm3(v), a1 = len(sub(Q, H)), b1 = len(sub(A, Q)), d = clamp(l, Math.abs(a1 - b1) + .03, a1 + b1 - .002), mm = (a1 * a1 - b1 * b1 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, a1 * a1 - mm * mm)), kn = add(add(h, u, mm), norm3(add(hint, u, -dot(hint, u))), hh), E = add(h, u, d);
    const R1 = arc(sub(Q, H), sub(kn, h)), R2 = arc(sub(A, Q), sub(E, kn)); return [X(R1, sub(h, app(R1, H))), X(R2, sub(kn, app(R2, Q))), E];
  }
  /* กองกระดูกตอนแพ้: [จุดหมุน, ตำแหน่งบนพื้น, มุมที่หมุนเพิ่ม, เวลาเริ่มร่วง] */
  const PILE = { head: [[0, 2.95, .06], [.55, .74, .75], [.25, .35, .42], .22], torso: [[0, 1.75, .1], [-.1, .42, -.1], [1.25, .3, .1], .1], pelvis: [[0, 1.25, 0], [-.25, .28, .1], [.5, .5, .3], 0], haR: [[-1.22, 2.0, .46], [-1.35, .16, .75], null, .1], haL: [[1.12, 1.48, .7], [1.45, .22, .35], null, .05],
    uaR: [[-.9, 1.87, 0], [-1.0, .22, .05], [.6, .4, .9], .08], faR: [[-1.14, 1.59, .2], [-.85, .16, .85], [.5, 1.2, .4], .12], uaL: [[.9, 1.87, 0], [.95, .22, -.2], [.5, -.4, -.9], .08], faL: [[1.06, 1.59, .2], [.2, .14, 1.05], [.4, -1.2, .4], .12], thR: [[-.42, 1.0, .1], [-.75, .16, .3], [1.0, .5, .5], 0], thL: [[.42, 1.0, .1], [.35, .16, .35], [1.1, -.6, -.5], 0], tab: [[0, .9, .36], [.05, .1, .7], [-1.3, .2, 0], .05] };
  function solve(p) {
    const o = {}, root = X(euler([0, p.yaw, 0]), [0, p.hop, 0]), rot = (pt, a) => about(pt, euler(a)), b0 = rot(J.pelvis, p.lean), Bd = X(b0.R, add(b0.p, [0, p.y, 0])), w = v => at(root, v), dir = v => app(root.R, v);
    o.pelvis = on(root, Bd); o.torso = o.cT = on(o.pelvis, rot(J.waist, p.tw)); o.head = on(o.torso, rot(J.neck, p.hd)); o.eyes = on(o.head, X([1, 0, 0, 0, p.eye, 0, 0, 0, 1], [0, J.eyeY * (1 - p.eye), 0]));
    o.c1 = on(o.torso, rot(J.c1, [p.cp * .7 - p.lean[0] * .6, 0, 0])); o.c2 = on(o.c1, rot(J.c2, [p.cp * .8, 0, 0])); o.tab = on(o.pelvis, rot(J.tab, [p.tb - p.lean[0], 0, 0]));
    // แขน: ข้อศอกชี้ลง-ออกข้าง-ไปหลังเสมอ
    for (const [S, s] of [['R', -1], ['L', 1]]) { const Q = J['arm' + S], [u, f, E] = limb(Q, at(o.torso, Q[0]), at(o.torso, p[S]), dir([s * .7, -.6, -.45])); o['ua' + S] = u; o['fa' + S] = f;
      const R = s < 0 ? basis(p.bl, [0, 0, 1]) : mul(root.R, basis(p.sU, p.sF)); o['ha' + S] = X(R, sub(E, app(R, Q[2]))); }
    for (const [S, s] of [['R', -1], ['L', 1]]) { const Q = J.leg.map(v => [v[0] * s, v[1], v[2]]), [up, fw] = p['f' + S], F = add(Q[2], [0, up, fw]), [u, l, E] = limb(Q, at(o.pelvis, Q[0]), w(F), dir([s * .55, .1, 1])), R = mul(root.R, euler([p.hop * .7, 0, 0])); o['th' + S] = u; o['sh' + S] = l; o['ft' + S] = X(R, sub(E, app(R, Q[2]))); }
    if (p.col > 0) for (const k in PILE) { const [pv, to, rt, dl] = PILE[k], c = clamp((p.col - dl) / (.78 - dl)), hop = p.col > .78 ? Math.sin((p.col - .78) / .22 * PI) * .12 : 0, a = at(o[k], pv), g = w(to), q = [mix(a[0], g[0], c), mix(a[1], g[1], c * c) + hop, mix(a[2], g[2], c)];
      const R = rt ? mul(o[k].R, euler(rt.map(v => v * c))) : k === 'haR' ? basis(add([-.42 * (1 - c), .9 * (1 - c), 0], [-.96, .1, .25], c), add([0, 0, 1], [0, .9, 0], c)) : mul(root.R, basis(add([.12, 1, 0], [.2, -.85, -.9], c), add([.3, 0, 1], [0, 1.1, -.6], c))); o[k] = X(R, sub(q, app(R, pv))); }
    if (p.col > 0) { o.eyes = on(o.head, X([1, 0, 0, 0, p.eye, 0, 0, 0, 1], [0, J.eyeY * (1 - p.eye), 0])); o.cT = o.torso; const f = on(o.torso, rot(J.c1, [-.35 * p.col, 0, 0])); o.c1 = f; o.c2 = on(f, rot(J.c2, [.15 * p.col, 0, 0])); }
    return o;
  }
  /* รอยฟัน: ไล่ตำแหน่งใบดาบย้อนหลังไม่กี่เฟรม */
  function over(a) {
    if (!a.clip?.keys.some(k => k[4])) return null; const v = [], M = a.M, N = 12, row = [];
    for (let i = 0; i <= N; i++) { const t = a.t - i * .011; if (t < 0) break; const c = a.pose(t, a.now), hit = c.swing || a.clip.keys.some(k => k[4] && t > k[0] && t < k[0] + .02); if (!hit) { if (row.length) break; continue; } const S = solve(c.p), dx = (a.px(c.x, M) - a.cx) / M.unit, q = y => add(at(S.haR, add(J.armR[2], [0, y, 0])), [dx, 0, .3]); row.push([q(J.tip), q(1.0), i]); }
    for (const [s, col, al] of [[0, [1, .72, .3], .75], [.45, [1, .97, .86], .95]]) for (let i = 0; i < row.length - 1; i++) { const [A, B] = [row[i], row[i + 1]], f = r => (1 - r[2] / N) * al, i0 = r => r[0], i1 = r => [0, 1, 2].map(k => mix(r[1][k], r[0][k], s + (1 - s) * r[2] / N)); for (const [r, g] of [[A, i0], [A, i1], [B, i0], [B, i0], [A, i1], [B, i1]]) v.push(...g(r), ...col, f(r)); }
    return v;
  }
  return { rig: SKELETON_RIG, motion, solve, over, clip: name => CLIPS[name] || null, px: (x, M) => x > 0 ? mix(M.home, Math.max(M.home, M.target - M.unit * 1.75), x) : M.home + x * M.unit, shadow: p => { const k = 1 - p.hop * .3 + p.col * .35; return [1.15 * k, .22 * k, .05]; },
    deform: 'vec3 o=bone(i,q);float k=w;if(k>.001)o=mix(o,bone(i+1,q),k);' };
})();
