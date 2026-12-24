/* ท่าทางของฮีโร่: ยืน วิ่ง ฟันคอมโบ โดนตี ล้ม ดีใจ
   heroMotion(โมเดล) = ชุดท่าของนักรบ  ตัวอื่นใช้ข้อต่อชุดเดียวกัน แล้วเปลี่ยนเฉพาะที่ต่างผ่าน own(kit) */
const heroMotion = (RIG, own) => {
  const { mix, clamp, PI, add, sub, dot, len, norm3, mul, app, euler, aim, basis, X, on, at, slerp, blender, track } = Rig;
  /* ---------- ท่า ----------
     yaw หันตัว · lean เอนลำตัว · head หันหัว · R/L ทิศต้นแขน+ปลายแขน · blade ทิศใบดาบ · face ด้านแบนของดาบ
     fR/fL เท้า [x,y,z,งอปลายเท้า] · y ย่อตัว · up กระโดด · cape ผ้าคลุม · shout อ้าปาก · eye ลืมตา · tip ล้ม */
  const J = RIG.joints;
  const D = (a, b) => norm3(sub(b, a));
  const IDLE = { yaw: -.3, lean: [0, 0, 0], head: [-.03, .12, -.03], R1: D(J.armR[0], J.armR[1]), R2: D(J.armR[1], J.armR[2]), L1: D(J.armL[0], J.armL[1]), L2: D(J.armL[1], J.armL[2]), blade: J.blade, face: J.face,
    fR: [...J.footR, 0], fL: [...J.footL, 0], y: 0, up: 0, cape: [0, 0, 0], shout: 0, eye: 1, tip: 0 };
  const P = (o, base = IDLE) => ({ ...base, ...o });
  const FIGHT = P({ yaw: -.55, shout: 1, face: [.6, .1, .8], cape: [.35, .3, -.5], fR: [-.32, 0, .5, 0], fL: [.32, 0, -.52, 0], y: -.06 });
  const K = {
    idle: IDLE,
    ready: P({ yaw: -.75, lean: [.22, -.2, 0], y: -.14, head: [-.12, .1, 0], R1: [-.6, -.5, -.35], R2: [-.45, -.1, .7], blade: [-.2, .8, .5] }),
    run: P({ yaw: -1.0, lean: [.34, -.2, 0], y: -.06, head: [-.22, .15, 0], R1: [-.65, -.55, -.5], R2: [-.45, -.35, -.75], blade: [-.1, .3, -.95], face: [-.9, .3, .1], L1: [.55, -.7, .35], L2: [.1, .1, .95], cape: [.1, .6, -1.0], shout: 1 }),
    // 1 ฟันลง
    w1: P({ yaw: -.3, lean: [-.14, -.12, -.1], head: [-.02, -.05, 0], R1: [-.95, .4, .1], R2: [-.35, .92, .1], blade: [-.22, .95, -.22], L1: [.5, -.5, .55], L2: [-.1, .1, .95], fL: [.32, 0, -.45, .1], y: -.02 }, FIGHT),
    h1: P({ lean: [.2, -.1, .04], head: [-.12, .16, .04], R1: [-.42, -.3, .8], R2: [-.3, .12, .9], blade: [-.66, .55, .5], L1: [.62, -.6, -.45], L2: [.32, -.3, .8] }, FIGHT),
    f1: P({ lean: [.32, .22, .08], head: [-.2, -.08, .04], R1: [-.2, -.65, .7], R2: [.05, -.3, .9], blade: [-.5, -.55, .65], L1: [.65, -.5, -.5], L2: [.4, -.2, .8], y: -.14 }, FIGHT),
    // 2 เสยขึ้น
    h2: P({ lean: [.06, -.02, -.05], head: [-.08, 0, -.04], R1: [-.75, .1, .6], R2: [-.5, .62, .55], blade: [-.72, .62, .2], L1: [.55, -.75, -.3], L2: [.1, -.25, .9], fR: [-.32, 0, .42, 0], fL: [.32, 0, -.46, 0] }, FIGHT),
    f2: P({ yaw: -.35, lean: [-.14, -.1, -.1], head: [-.04, 0, 0], R1: [-.95, .42, .2], R2: [-.35, .92, .1], blade: [-.25, .95, -.15], L1: [.55, -.75, -.3], L2: [.2, -.35, .85], fR: [-.32, 0, .42, 0], fL: [.32, 0, -.46, .15], y: 0 }, FIGHT),
    // 3 กระโดดฟันปิด
    crouch: P({ lean: [.42, -.35, 0], head: [-.3, .2, 0], R1: [-.7, -.4, -.4], R2: [-.6, -.2, -.5], blade: [-.2, .35, -.9], L1: [.5, -.6, .5], L2: [0, 0, 1], y: -.26 }, FIGHT),
    w3: P({ yaw: -.28, lean: [-.24, -.1, -.12], head: [.06, -.05, 0], R1: [-.92, .5, .05], R2: [-.3, .95, 0], blade: [-.12, .92, -.38], L1: [.6, .35, .55], L2: [.2, .75, .5], up: .72, fR: [-.3, .16, .3, .5], fL: [.3, .2, -.45, .9], cape: [.3, -.1, -.5], y: 0 }, FIGHT),
    h3: P({ lean: [.38, .02, .06], head: [-.26, .06, .02], R1: [-.4, -.2, .85], R2: [-.35, -.2, .9], blade: [-.86, -.3, .42], L1: [.75, -.25, -.55], L2: [.5, .25, .75], fR: [-.34, 0, .55, 0], fL: [.34, 0, -.66, .35], y: -.24, cape: [.4, .75, -.6] }, FIGHT),
    back: P({ yaw: -.5, lean: [-.05, -.1, 0], up: .3, fR: [-.3, .08, .25, .2], fL: [.3, .05, -.15, .5], cape: [0, .5, .1], y: 0 }),
    hurt: P({ yaw: -.2, lean: [-.34, .25, -.08], head: [-.3, -.1, .12], eye: .1, shout: 1, R1: [-.75, -.35, -.1], R2: [-.6, .1, .6], L1: [.8, -.2, .3], L2: [.4, .7, .5], fL: [.32, 0, -.4, 0], y: -.12, cape: [0, .25, .35] }),
    knees: P({ yaw: -.3, lean: [-.1, .1, 0], head: [.25, 0, .1], eye: .1, y: -.42, fR: [-.32, 0, .15, 0], fL: [.32, 0, -.15, .3], blade: [-.8, .1, .5], R1: [-.5, -.85, .1], R2: [-.3, -.8, .4] }),
    dead: P({ yaw: -.95, lean: [0, 0, 0], head: [0, .45, .1], eye: .06, shout: 1, tip: 1, y: 0, R1: [-.95, -.25, -.1], R2: [-.9, .1, .2], blade: [-.95, .2, .1], face: [0, 0, 1], L1: [.95, .1, 0], L2: [.8, .5, 0], fR: [-.36, .02, .06, -.1], fL: [.36, .1, .16, -.2], cape: [0, .1, .25] }),
    cheer: P({ yaw: -.2, lean: [-.1, -.1, 0], head: [-.18, .08, 0], shout: 1, R1: [-.6, .8, .15], R2: [-.15, 1, .1], blade: [-.12, 1, .05], L1: [.75, -.5, .2], L2: [-.2, .9, .4] })
  };
  const blend = blender(new Set(['R1', 'R2', 'L1', 'L2', 'blade', 'face']));

  /* ---------- ลำดับท่า: [เวลา, ท่า, ตำแหน่ง 0 = ที่ยืน 1 = หน้าบอส, จังหวะ, มีรอยฟัน] ---------- */
  const HITS = { 1: [.48], 2: [.48, .84], 3: [.48, .84, 1.36], 4: [.48, .84, 1.2, 1.72] };
  function attackClip(n) {
    const T = HITS[n], c = [[.09, 'ready', 0, 'out'], [.2, 'run', .4, 'io'], [.34, 'run', .92, 'lin'], [.41, 'w1', .97, 'out'], [T[0], 'h1', 1, 'hit', 1], [T[0] + .07, 'f1', 1, 'out', 1]];
    T.slice(1).forEach((t, i) => {
      if (n > 2 && i === n - 2) c.push([t - .36, 'crouch', .97, 'io'], [t - .13, 'w3', .97, 'out'], [t, 'h3', 1.04, 'hit', 1], [t + .05, 'h3', 1.04, 'lin']);
      else if (i % 2) c.push([t - .12, 'w1', 1, 'io'], [t, 'h1', 1.02, 'hit', 1], [t + .07, 'f1', 1.02, 'out', 1]);
      else c.push([t - .14, 'f1', 1, 'lin'], [t, 'h2', 1.02, 'hit', 1], [t + .07, 'f2', 1.02, 'out', 1]);
    });
    const e = T[T.length - 1] + (n > 2 ? .26 : .16), l = c[c.length - 1]; c.push([e, l[1], l[2], 'lin'], [e + .1, 'ready', .92, 'io'], [e + .24, 'back', .42, 'lin'], [e + .38, 'ready', 0, 'lin'], [e + .56, 'idle', 0, 'io']);
    return { keys: c, end: e + .56, run: [.09, .38] };
  }
  const CLIPS = {
    hit: { keys: [[.09, 'hurt', -.12, 'out'], [.26, 'hurt', -.16, 'lin'], [.52, 'idle', 0, 'io']], end: .52 },
    dead: { keys: [[.12, 'hurt', -.1, 'out'], [.45, 'knees', -.1, 'io'], [.6, 'knees', -.1, 'lin'], [.95, 'dead', -.1, 'in']], end: 1e9 },
    win: { keys: [[.25, 'ready', 0, 'io'], [.42, 'cheer', 0, 'out']], end: 1e9, hop: .42 }
  };

  /* ---------- ท่า -> ตำแหน่งทุกชิ้น ---------- */
  function solve(p, x = 0) {
    const o = {}, tip = p.tip * -1.42, root = X(mul(euler([0, p.yaw, 0]), euler([tip, 0, 0])), [x, p.up + p.tip * .34, p.tip * .5]);
    const pel = J.pelvis, B = on(root, X(euler(p.lean), add(add(pel, [0, p.y, 0]), app(euler(p.lean), pel), -1)));
    o.torso = o.cape = B;
    o.tab = on(B, X(euler([-p.lean[0] * 1.1 - Math.max(0, p.y * -.4), 0, -p.lean[2]]), J.tab));
    const H = on(B, X(euler(p.head), J.head)); o.head = o.hair = H; const eye = X([1, 0, 0, 0, p.eye, 0, 0, 0, 1], [0, J.eyeY * (1 - p.eye), 0]); o.eyes = on(H, eye);
    const none = X([0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0]); o.smile = p.shout > .5 ? none : H; o.shout = p.shout > .5 ? H : none;
    for (const s of ['R', 'L']) {
      const [S, E0, H0] = J['arm' + s], d1 = norm3(p[s + '1']), d2 = norm3(p[s + '2']), E = add(S, d1, len(sub(E0, S))), W = add(E, d2, len(sub(H0, E0)));
      o['uarm' + s] = on(B, X(aim(d1), S)); o['farm' + s] = on(B, X(aim(d2), E)); if (s === 'R') o.sword = on(B, X(basis(p.blade, p.face), W));
      // ขา: หาเข่าจากสะโพกกับข้อเท้า เข่างอไปข้างหน้าเสมอ
      const f = p['f' + s], hip = add(J['hip' + s], [0, p.y, 0]), F = euler([f[3], 0, 0]), ank = add(f, app(F, [0, .16, 0])), v = sub(ank, hip), l = Math.max(.2, len(v)), u = norm3(v), a = J.thigh, b = J.shin; let kn;
      if (l >= a + b - .004) kn = add(hip, v, a / (a + b)); else { const m = (a * a - b * b + l * l) / (2 * l), h = Math.sqrt(Math.max(0, a * a - m * m)), fw = norm3(add([0, .15, 1], u, -dot([0, .15, 1], u))); kn = add(add(hip, u, m), fw, h); }
      const t = sub(kn, hip), q = sub(ank, kn), st = (d, L) => { const R = aim(norm3(d)), k = len(d) / L; return [R[0], R[1], R[2], R[3] * k, R[4] * k, R[5] * k, R[6], R[7], R[8]]; };
      o['thigh' + s] = on(root, X(st(t, a), hip)); o['shin' + s] = on(root, X(st(q, b), kn)); o['knee' + s] = on(root, X(aim(norm3(add(norm3(t), norm3(q)))), kn)); o['foot' + s] = on(root, X(F, [f[0], f[1], f[2]]));
    }
    return o;
  }


  function motion(clip, t, now, from) {
    let p = K.idle, x = 0, swing = 0, breathe = 1;
    if (clip) {
      ({ p, x, swing } = track(clip, t, from, K, blend));
      breathe = 0;
      if (clip.run && t > clip.run[0] && t < clip.run[1] + .02) { // วิ่ง: ก้าวเท้าสลับ แขนซ้ายแกว่ง
        const w = clamp((t - clip.run[0]) / .06) * clamp((clip.run[1] + .02 - t) / .07), f = (t - clip.run[0]) / .27 * PI * 2, st = s => { const c = f + (s > 0 ? PI : 0); return [s * .24, Math.max(0, Math.cos(c)) * .3, Math.sin(c) * .52, Math.max(0, -Math.sin(c + .6)) * .9]; };
        p = { ...p, fR: p.fR.map((v, i) => mix(v, st(-1)[i], w)), fL: p.fL.map((v, i) => mix(v, st(1)[i], w)), up: p.up + Math.abs(Math.sin(f)) * .1 * w, L1: slerp(p.L1, [.5, -.7, Math.sin(f) * .8], w) };
      }
      if (clip.hop && t > clip.hop) { const h = Math.abs(Math.sin((t - clip.hop) * 5.2)); p = { ...p, up: p.up + h * .34, y: p.y - (1 - h) * .1, fR: [...p.fR.slice(0, 3), h * .4], fL: [...p.fL.slice(0, 3), h * .4] }; }
    }
    if (breathe) { // ยืนหายใจ ขยับดาบเบาๆ กะพริบตา
      const s = Math.sin(now * 2.6), c = Math.sin(now * 1.3), b = now % 3.7;
      p = { ...p, y: p.y - .022 - s * .022, lean: [p.lean[0] + s * .018, p.lean[1] + c * .03, p.lean[2]], head: [p.head[0] - s * .02, p.head[1] + c * .07, p.head[2] + c * .02], R1: add(p.R1, [0, s * .05, s * .03]), R2: add(p.R2, [0, s * .07, 0]), L1: add(p.L1, [s * .03, 0, s * .05]), blade: add(p.blade, [c * .05, 0, s * .05]), eye: b < .13 ? Math.abs(b / .065 - 1) * .94 + .06 : 1 };
    }
    return { p, x, swing };
  }

  /* รอยฟัน: ไล่ตามทางที่ปลายดาบเพิ่งผ่านจริง */
  function trail(a) {
    if (!a.clip?.run) return null; const N = 26, L = .15, pts = [], { t, now, px, cx, M } = a;
    for (let i = 0; i <= N; i++) { const tt = t - L * i / N, s = tt > 0 && a.pose(tt, now); if (!s || !s.swing) { if (pts.length) break; continue; } const o = solve(s.p, (px(s.x) - cx) / M.unit).sword; pts.push([i / N, [.95, 1.2, 1.5, 1.66].map(r => at(o, [0, r, 0]))]); }
    const w = []; for (let i = 1; i < pts.length; i++) { const [a, A] = pts[i - 1], [b, C] = pts[i]; [[2, 3, [1, .72, .24]], [1, 2, [1, .98, .88]], [0, 1, [1, .68, .3]]].forEach(([lo, hi, col], k) => { const g = z => (1 - z) ** 1.2 * [.95, .85, .4][k], n = (Q, z) => Q[lo].map((m, j) => mix(m, Q[hi][j], k === 2 ? z ** .7 : 0)), q = (pt, z) => w.push(...pt, ...col, g(z)); q(n(A, a), a); q(A[hi], a); q(n(C, b), b); q(A[hi], a); q(C[hi], b); q(n(C, b), b); }); }
    return w;
  }
  const base = { rig: RIG, motion, solve, over: trail, hits: n => HITS[n], clip: (name, n) => name === 'atk' ? attackClip(n) : CLIPS[name] || null,
    px: (x, M) => x < 0 ? M.home - x * M.unit * 3 : mix(M.home, M.near, x), shift: p => -.9 * p.tip, shadow: p => { const k = clamp(1 - p.up * .45, .5); return [(1.02 + p.tip * .5) * k, .2 * k, 0]; },
    // ผ้าคลุมกับผมพลิ้วตามแรงเหวี่ยง
    deform: `if(i==1){q.xyz+=W*pow(w,1.25)+vec3(.03,.05,-.09)*sin(w*4.6-T.x*T.y+q.x*2.2)*w*(.35+T.y*.12);}if(i==7){q.xyz+=A*w*w;}vec3 o=bone(i,q);`,
    uniforms: a => { const r = a.S.head.R, vx = (a.cx - a.px(a.prev.x)) / a.M.unit / .05; return { W: a.prev.p.cape, T: [a.now, a.clip ? 9 : 2.6], A: app([r[0], r[3], r[6], r[1], r[4], r[7], r[2], r[5], r[8]], [clamp(-vx * .035, -.28, .28), clamp((a.prev.p.up - a.cur.p.up) * 1.6, -.2, .2) + Math.sin(a.now * 2.6 - .7) * .012, 0]) }; } };
  return { ...base, ...own?.({ ...base, J, K, P, FIGHT, CLIPS }) };
};
const HeroMotion = heroMotion(WARRIOR_RIG);
