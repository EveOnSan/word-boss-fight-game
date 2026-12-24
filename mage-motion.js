/* ท่าทางของนักเวท: ยืนร่ายเวทอยู่กับที่ ยิงลูกเวทตามความยาวคำ ลูกปิดท้ายลอยตัวชาร์จก่อนยิง */
const MageMotion = heroMotion(MAGICIAN_RIG, kit => {
  const { mix, clamp, PI, sub, at, app } = Rig, { K, P, FIGHT, CLIPS } = kit, ORB = [.01, 1.2, 0], N = MAGICIAN_RIG.names;
  const CAST = P({ yaw: -.55, shout: 1, face: [.4, 0, .9], cape: [.3, .1, -.3], fR: [-.27, 0, .3, 0], fL: [.27, 0, -.3, 0], y: -.04 }, FIGHT);
  Object.assign(K, {
    idle: { ...K.idle, blade: kit.J.blade, face: kit.J.face },
    raise: P({ yaw: -.25, lean: [-.12, .1, -.04], head: [-.04, -.05, 0], R1: [-.8, .0, .3], R2: [-.5, .7, .45], blade: [-.12, .97, .2], L1: [.6, -.5, .4], L2: [.1, .1, .95], cape: [-.25, .05, .1] }, CAST),
    // ชี้ไม้เท้าไปหาบอส
    c1: P({ yaw: -.72, lean: [.2, -.12, .02], head: [-.14, .16, .02], R1: [-.5, -.1, .85], R2: [-.35, .05, .93], blade: [-.42, .5, .76], L1: [.65, -.5, -.4], L2: [.5, -.1, .7], cape: [.35, .15, -.55] }, CAST),
    // ปัดข้ามตัวแล้วยิงซ้ำ
    s2: P({ yaw: -.2, lean: [.02, .3, .05], head: [-.05, -.2, 0], R1: [-.55, -.2, .75], R2: [-.15, .4, .9], blade: [.25, .9, .3], L1: [.7, -.3, .3], L2: [.5, .5, .6], cape: [.4, .1, .1] }, CAST),
    c2: P({ yaw: -.95, lean: [.14, .05, -.06], head: [-.1, .32, 0], R1: [-.8, .05, .6], R2: [-.6, .2, .78], blade: [-.55, .62, .56], L1: [.5, -.4, .6], L2: [.0, .1, 1], cape: [-.4, .15, -.4] }, CAST),
    // ลอยขึ้นชาร์จลูกใหญ่
    chg: P({ yaw: -.35, lean: [-.16, 0, -.04], head: [-.16, -.02, 0], up: .55, y: 0, R1: [-.72, .25, .6], R2: [-.4, .75, .52], blade: [-.42, .84, .35], L1: [.8, .1, .35], L2: [.35, .85, .35], fR: [-.2, .02, .1, .55], fL: [.2, .1, -.14, .8], cape: [.1, .35, .1] }, CAST),
    slam: P({ yaw: -.8, lean: [.3, -.15, .04], head: [-.24, .18, 0], up: .3, y: 0, R1: [-.5, -.1, .85], R2: [-.35, -.1, .93], blade: [-.5, .22, .84], L1: [.75, -.1, -.55], L2: [.6, .35, .4], fR: [-.24, .05, .3, .3], fL: [.24, .12, -.4, .8], cape: [.3, .5, -.7] }, CAST),
    land: P({ lean: [.22, -.1, 0], head: [-.16, .12, 0], y: -.2, R1: [-.5, -.35, .75], R2: [-.4, .1, .9], blade: [-.35, .8, .5], cape: [.1, .55, -.2] }, CAST),
    hurt: { ...K.hurt, lean: [-.24, .2, -.08], head: [-.2, -.1, .1], blade: [-.45, .85, .25], face: [.4, 0, .9], fL: [.27, 0, -.28, 0] },
    knees: { ...K.knees, shout: 1, blade: [-.45, .88, .2], face: [.4, 0, .9], R1: [-.6, -.5, .6], R2: [-.4, .3, .85] },
    dead: { ...K.dead, eye: .1, blade: [-.75, .62, .0], face: [0, 0, 1] },
    ready: P({ lean: [.12, -.1, 0], y: -.12, R1: [-.6, -.45, .5], R2: [-.4, .2, .9], blade: [-.1, .98, .1] }, CAST),
    cheer: { ...K.cheer, R1: [-.75, .3, .5], R2: [-.4, .8, .45], blade: [-.4, .88, .25], face: [.4, 0, .9] }
  });
  /* HITS = เวลาที่ลูกเวทถึงบอส  ลูกเวทออกจากไม้เท้าก่อนหน้านั้น FLY วินาที */
  const HITS = { 1: [.56], 2: [.56, .88], 3: [.56, .88, 1.62], 4: [.56, .86, 1.16, 1.92] }, FLY = .24;
  function attack(n) {
    const T = HITS[n], c = [[.2, 'raise', 0, 'out']], casts = [];
    T.forEach((h, i) => {
      const t = h - FLY, big = n > 2 && i === n - 1, side = i % 2; casts.push({ t, h, big, from: big ? t - .4 : i ? T[i - 1] - FLY + .08 : .08, side: side ? -1 : 1 });
      if (big) c.push([t - .4, 'chg', 0, 'io'], [t - .1, 'chg', 0, 'lin'], [t + .02, 'slam', 0, 'hit'], [h, 'slam', 0, 'lin'], [h + .2, 'land', 0, 'in']);
      else { if (i) c.push([t - .1, side ? 's2' : 'raise', 0, 'io']); c.push([t + .02, side ? 'c2' : 'c1', 0, 'hit'], [t + .08, side ? 'c2' : 'c1', 0, 'lin']); }
    });
    const e = T[n - 1] + .28; c.push([e, c[c.length - 1][1], 0, 'lin'], [e + .32, 'idle', 0, 'io']); return { keys: c, end: e + .32, casts };
  }
  const solve = (p, x) => { const o = kit.solve(p, x); o.robe = o.torso; o.tails = o.hat = o.head; return o; };

  /* ---------- เวทมนตร์: วงกลมกับดาวแบนๆ ในระนาบจอ คำนวณจากเวลาล้วนๆ ---------- */
  const CP = Math.cos(9 * PI / 180), SP = Math.sin(9 * PI / 180), flat = v => [v[0], v[1] - v[2] * SP / CP, 0], rnd = i => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
  const EDGE = [.25, .16, .62], BLUE = [.2, .68, .98], CORE = [.9, 1, 1], GOLD = [1, .84, .3], GOLDD = [.78, .42, .1];
  function over(a) {
    const v = [], { t, now, M, clip } = a, tri = (p, q, r, c, k) => { for (const u of [p, q, r]) v.push(u[0], u[1], 0, ...c, k); };
    const disc = (c, r, col, k = 1) => { if (r > .004) for (let i = 0; i < 18; i++) tri(c, [c[0] + Math.cos(i / 9 * PI) * r, c[1] + Math.sin(i / 9 * PI) * r], [c[0] + Math.cos((i + 1) / 9 * PI) * r, c[1] + Math.sin((i + 1) / 9 * PI) * r], col, k); };
    const poly = (c, r, w, col, k) => { const q = i => { const R = i % 2 ? r * .5 : r, A = w + i / 5 * PI; return [c[0] + Math.sin(A) * R, c[1] + Math.cos(A) * R]; }; for (let i = 0; i < 10; i++) tri(c, q(i), q(i + 1), col, k); };
    const star = (c, r, w, k = 1) => { if (r > .01) { poly(c, r * 1.35, w, GOLDD, k); poly(c, r, w, GOLD, k); } }, ball = (c, r) => { disc(c, r * 1.22, EDGE); disc(c, r, BLUE); disc(c, r * .6, CORE); };
    const tip = p => flat(at(solve(p).sword, ORB));
    if (clip !== CLIPS.dead) { const o = tip(a.cur.p), g = 1 + Math.sin(now * 2.6) * .08; for (const [r, k] of [[.42, .1], [.33, .14], [.25, .18]]) disc(o, r * g, [.35, .85, 1], k); } // แสงเรืองรอบลูกแก้ว
    if (!clip) return v;
    if (clip.hop && t > clip.hop) { const o = tip(a.cur.p); for (let i = 0; i < 5; i++) { const w = now * 2.6 + i * PI * .4; star([o[0] + Math.cos(w) * .52, o[1] + Math.sin(w) * .4], .1, w, 1); } }
    if (!clip.casts) return v;
    const goal = [(M.target - a.cx) / M.unit, M.aim / M.unit, 0];
    for (const [n, c] of clip.casts.entries()) {
      const R = c.big ? .42 : .2;
      if (t > c.from && t < c.t) { // รวมพลังที่หัวไม้เท้า ดาวหมุนเข้าหา
        const k = (t - c.from) / (c.t - c.from), o = tip(a.cur.p); for (let i = 0; i < (c.big ? 7 : 3); i++) { const w = i * 2.4 + k * 5, d = (1 - k) * (c.big ? 1.1 : .6) + R; star([o[0] + Math.cos(w) * d, o[1] + Math.sin(w) * d], (c.big ? .11 : .08) * Math.min(1, k * 4), w * 2); } ball(o, R * (.35 + .65 * k) * (1 + Math.sin(now * 40) * .05));
      }
      if (t >= c.t && t < c.h + .02) { // ลูกเวทพุ่ง โค้งนิดๆ มีหางดาว
        const o = tip(a.pose(c.t, now).p), path = k => { k = clamp(k); return [mix(o[0], goal[0], k), mix(o[1], goal[1], k) + Math.sin(k * PI) * .4 * c.side]; }, k = (t - c.t) / (c.h - c.t);
        for (let i = 11; i > 0; i--) { const q = k - i * .055; if (q > 0) disc(path(q), R * 1.15 * (1 - i / 12), EDGE, .75); } for (let i = 11; i > 0; i--) { const q = k - i * .055; if (q > 0) disc(path(q), R * .85 * (1 - i / 12), BLUE, .9); }
        for (let i = 1; i < 6; i++) { const q = k - i * .11; if (q > 0) { const p = path(q); star([p[0] + (rnd(i + n * 7) - .5) * .5, p[1] + (rnd(i + n * 7 + 3) - .5) * .5], .1 * (1 - i / 8), now * 9 + i); } }
        ball(path(k), R); star(path(k), R * .5, now * 14);
      }
      const b = (t - c.h) / (c.big ? .5 : .32); if (b >= 0 && b < 1) { // แตกกระจายตอนโดน
        const e = 1 - (1 - b) ** 3, g = c.big ? 1.7 : .85, f = 1 - b; if (b < .35) { disc(goal, g * .55 * (1 - b), BLUE, .9); disc(goal, g * .38 * (1 - b), CORE, 1); }
        for (let i = 0; i < 24; i++) { const A = i / 12 * PI, B = A + PI / 12, r = e * g, q = r - .16 * g * f, p = (w, d) => [goal[0] + Math.cos(w) * d, goal[1] + Math.sin(w) * d]; tri(p(A, q), p(A, r), p(B, r), BLUE, f); tri(p(A, q), p(B, r), p(B, q), BLUE, f); }
        for (let i = 0; i < (c.big ? 11 : 6); i++) { const w = i * 2.39 + n, d = e * g * (.75 + rnd(i + n * 11) * .7); star([goal[0] + Math.cos(w) * d, goal[1] + Math.sin(w) * d - b * b * .5], (c.big ? .19 : .13) * f ** .6, w + b * 6); }
      }
    }
    return v;
  }
  const id = n => N.indexOf(n);
  return { rig: MAGICIAN_RIG, solve, over, top: true, hits: n => HITS[n], clip: (name, n) => name === 'atk' ? attack(n) : CLIPS[name] || null,
    shadow: p => { const k = clamp(1 - p.up * .4, .5); return [(1.0 + p.tip * .6) * k, .2 * k, 0]; },
    // ชุดคลุม ผมมัด และปลายหมวกพลิ้วตามแรงเหวี่ยง
    deform: `if(i==${id('robe')}){q.xyz+=W*.42*pow(w,1.3)+vec3(.02,.0,.03)*sin(T.x*T.y*.8+q.x*3.)*w;}if(i==${id('tails')}){q.xyz+=(A*1.5+vec3(.03,0.,.05)*sin(T.x*T.y*.7+q.x))*w*w;}if(i==${id('hat')}){q.xyz+=A*w*w;}vec3 o=bone(i,q);`,
    uniforms: a => { const r = a.S.head.R, d = sub(a.prev.p.head, a.cur.p.head), y = a.prev.p.yaw - a.cur.p.yaw, l = sub(a.prev.p.lean, a.cur.p.lean); return { W: a.prev.p.cape, T: [a.now, a.clip ? 8 : 2.6], A: app([r[0], r[3], r[6], r[1], r[4], r[7], r[2], r[5], r[8]], [clamp((y + d[1]) * .9, -.25, .25), clamp((a.prev.p.up - a.cur.p.up) * 1.6, -.2, .22), clamp((l[0] + d[0]) * -1.1, -.25, .25) + Math.sin(a.now * 2.6 - .7) * .012]) }; } };
});
