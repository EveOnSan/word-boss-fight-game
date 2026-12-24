/* ท่าทางของนักธนู: หยิบลูกธนู ง้าง ยิง ตามความยาวคำ คำยาวกระโดดขึ้นยิงธนูแสงดอกใหญ่ */
const ArcherMotion = heroMotion(ARCHER_RIG, kit => {
  const { mix, clamp, PI, add, sub, len, norm3, at } = Rig, { K, P, FIGHT, CLIPS, J } = kit, id = n => ARCHER_RIG.names.indexOf(n), SP = Math.sin(9 * PI / 180), CP = Math.cos(9 * PI / 180);
  /* arr มีลูกธนูในมือไหม · nock สายธนูติดมือไหม  (นับว่ามีเมื่อค่าเกือบ 1) */
  const S = { arr: 0, nock: 0 }, TIP = [.27, .93], HAND = len(sub(J.armL[2], J.armL[1])) + .1, LEN = 1.75;
  for (const k in K) K[k] = { ...K[k], ...S };
  const F = P({ ...S, shout: 0, yaw: -.35, lean: [.02, -.08, .03], head: [-.04, -.34, .05], y: -.1, R1: [-.93, .02, .36], R2: [-.94, .04, .33], blade: [-.05, 1, .02], face: [-.34, 0, .94], fR: [-.46, 0, .2, 0], fL: [.42, 0, -.24, 0], cape: [.2, .1, -.15] }, FIGHT);
  Object.assign(K, {
    idle: P({ ...S, blade: J.blade, face: J.face, fR: [-.34, 0, .12, 0], fL: [.34, 0, -.12, 0], y: -.02 }),
    // เอื้อมหยิบลูกธนูจากหลัง
    grab: P({ arr: 1, lean: [-.04, .12, .05], L1: [.72, .62, .1], L2: [-.4, .1, -.9], R1: [-.85, -.35, .4], R2: [-.9, -.05, .42] }, F),
    aim: P({ arr: 1, nock: 1, L1: [-.3, -.02, .95], L2: [-.84, .04, .54] }, F),
    full: P({ arr: 1, nock: 1, lean: [-.03, -.02, .05], L1: [.74, .12, .64], L2: [-.92, -.04, .38], y: -.14 }, F),
    loose: P({ shout: 1, lean: [-.05, .06, .06], L1: [.86, .12, .3], L2: [.2, .45, .75], R1: [-.95, .06, .3], blade: [-.14, .98, .06], y: -.12, cape: [.35, .2, -.1] }, F),
    crouch: P({ arr: 1, lean: [.3, 0, 0], head: [-.2, -.28, 0], y: -.34, R1: [-.8, -.45, .4], R2: [-.85, -.2, .45], L1: [.5, -.6, .6], L2: [-.5, -.1, .85] }, F),
    // กลางอากาศ ง้างธนูแสง
    sky: P({ arr: 1, nock: 1, shout: 1, up: 1.15, y: 0, lean: [-.02, -.02, .16], head: [-.02, -.34, .1], L1: [.74, .12, .64], L2: [-.92, -.04, .38], fR: [-.36, .3, .25, .5], fL: [.3, .12, -.3, .9], cape: [.3, .8, .1] }, F),
    skyL: P({ shout: 1, up: 1.0, y: 0, lean: [-.1, .08, .06], head: [-.02, -.3, .04], L1: [.88, .2, .2], L2: [.35, .5, .6], R1: [-.95, .06, .3], blade: [-.2, .97, .1], fR: [-.36, .22, .25, .4], fL: [.32, .2, -.4, 1.1], cape: [.4, .9, .1] }, F),
    land: P({ yaw: -.45, lean: [.28, -.05, 0], head: [-.22, -.2, 0], y: -.34, R1: [-.85, -.3, .4], R2: [-.9, -.05, .4], L1: [.85, -.2, .1], L2: [.7, .1, .5], fR: [-.44, 0, .36, 0], fL: [.42, 0, -.4, .25], cape: [.15, .7, 0] }, F),
    hurt: { ...K.hurt, blade: [-.25, .95, .1], face: [-.1, 0, 1] },
    cheer: { ...K.cheer, R1: [-.85, .3, .35], R2: [-.55, .8, .2], blade: [-.25, .96, .05], face: [-.1, 0, 1] }
  });
  /* HITS = เวลาที่ลูกธนูถึงบอส  ลูกธนูออกจากสายก่อนหน้านั้น FLY วินาที */
  const HITS = { 1: [.62], 2: [.62, 1.0], 3: [.62, 1.0, 1.84], 4: [.62, .98, 1.34, 2.16] }, FLY = .15;
  function attack(n) {
    const T = HITS[n], casts = [], c = [];
    T.forEach((h, i) => {
      const t = h - FLY, big = n > 2 && i === n - 1; casts.push({ t, h, big, from: t - .34 });
      if (big) c.push([t - .52, 'crouch', 0, 'io'], [t - .3, 'sky', 0, 'out'], [t, 'sky', 0, 'lin'], [t + .05, 'skyL', 0, 'out'], [h, 'skyL', 0, 'lin'], [h + .17, 'land', 0, 'in'], [h + .32, 'land', 0, 'lin']);
      else { c.push([t - (i ? .22 : .32), 'grab', 0, 'io'], [t - .13, 'aim', 0, 'io'], [t - .03, 'full', 0, 'out'], [t, 'full', 0, 'lin'], [t + .04, 'loose', 0, 'out']); c.push([t + (i === n - 1 ? .24 : .08), 'loose', 0, 'lin']); }
    });
    const e = c[c.length - 1][0] + .34; c.push([e, 'idle', 0, 'io']); return { keys: c, end: e, casts };
  }
  const solve = (p, x) => { const o = kit.solve(p, x); o.robe = o.torso; o.hood = o.head; return o; };

  const rnd = i => { const v = Math.sin(i * 61.3) * 43758.5; return v - Math.floor(v); };
  const INK = [.11, .08, .13], WOOD = [.72, .45, .24], STEEL = [.86, .87, .91], SHADE = [.62, .64, .72], WHITE = [1, .99, .94], GREEN = [.42, .8, .32], LIME = [.8, 1, .55], GOLD = [1, .84, .35];
  /* ตำแหน่งมือซ้ายกับกริปคันธนู */
  const nockAt = o => at(o.farmL, [0, -HAND, 0]);
  function over(a) {
    const v = [], { t, now, clip, M } = a, p = a.cur.p, o = solve(p, 0);
    const tri = (A, B, C, c, k = 1) => { for (const u of [A, B, C]) v.push(u[0], u[1], u[2], ...c, k); };
    // แถบเส้นหันเข้าหากล้อง ใช้พิกัดสามมิติจริง ตัวละครจึงบังได้ถูกต้อง
    const rib = (A, B, w0, w1, c, k = 1, k1 = k) => { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, n = [-dy / l, dx / l, 0], q = [add(A, n, w0), add(A, n, -w0), add(B, n, -w1), add(B, n, w1)]; for (const [i, kk] of [[0, k], [1, k], [2, k1], [0, k], [2, k1], [3, k1]]) v.push(q[i][0], q[i][1], q[i][2], ...c, kk); };
    /* ลูกธนู: N = ท้าย d = ทิศ s = ขนาด */
    const arrow = (N, d, s = 1, shine = 0) => {
      const l = Math.hypot(d[0], d[1]) || 1, n = [-d[1] / l, d[0] / l, 0], q = (f, w, z = 0) => { const r = add(add(N, d, f * s), n, w * s); r[2] += z; return r; }, H = LEN - .32, sh = shine ? GOLD : WOOD, st = shine ? WHITE : STEEL;
      rib(q(0, 0), q(H, 0), .048 * s, .048 * s, INK); tri(q(H - .07, .2), q(H - .07, -.2), q(LEN + .08, 0), INK);
      for (const w of [1, -1]) { tri(q(.02, 0), q(-.07, w * .17), q(.36, w * .17), INK); tri(q(.02, 0), q(.36, w * .17), q(.5, 0), INK); tri(q(.06, w * .02), q(.0, w * .135), q(.32, w * .135), w > 0 ? WHITE : [.84, .87, .82]); tri(q(.06, w * .02), q(.32, w * .135), q(.43, w * .02), w > 0 ? WHITE : [.84, .87, .82]); }
      rib(q(.02, 0), q(H, 0), .026 * s, .026 * s, sh); tri(q(H - .02, .135), q(H - .02, 0), q(LEN, 0), st); tri(q(H - .02, 0), q(H - .02, -.135), q(LEN, 0), shine ? GOLD : SHADE);
    };
    const held = p.arr > .97, on = p.nock > .97, B = o.sword, T0 = at(B, [TIP[0], TIP[1], 0]), T1 = at(B, [TIP[0], -TIP[1], 0]), N = on ? nockAt(o) : null, big = clip?.casts?.find(c => c.big && t > c.from && t < c.t);
    // สายธนู: ปล่อยแล้วสั่นนิดๆ
    const mid = N || at(B, [TIP[0] + (clip?.casts ? clip.casts.reduce((s, c) => { const u = t - c.t; return s + (u > 0 && u < .22 ? Math.sin(u * 95) * .1 * (1 - u / .22) : 0); }, 0) : 0), 0, 0]);
    for (const E of [T0, T1]) { rib(E, mid, .024, .024, INK); rib(add(E, [0, 0, .01]), add(mid, [0, 0, .01]), .011, .011, WHITE); }
    if (held) { const n = nockAt(o); arrow(n, norm3(sub(B.p, n)), 1, !!big); }

    if (!clip?.casts) return v;
    const Z = 2.4, flat = q => [q[0], q[1] - q[2] * SP / CP + Z * SP / CP, Z], pol = (c, w, r) => [c[0] + Math.sin(w) * r, c[1] + Math.cos(w) * r, Z], disc = (c, r, col, k = 1) => { for (let i = 0; i < 16; i++) tri(c, pol(c, i / 8 * PI, r), pol(c, (i + 1) / 8 * PI, r), col, k); };
    const spark = (c, r, w, col, k = 1) => { for (let i = 0; i < 8; i++) tri(c, pol(c, w + i * PI / 4, i % 2 ? r * .28 : r), pol(c, w + (i + 1) * PI / 4, i % 2 ? r : r * .28), col, k); };
    if (big) { // รวมแสงที่หัวลูกธนู
      const k = (t - big.from) / (big.t - big.from), n = nockAt(o), d = norm3(sub(B.p, n)), h = flat(add(n, d, LEN - .1)); for (const [r, al] of [[.62, .16], [.44, .24], [.27, .4]]) disc(h, r * k * (1 + Math.sin(now * 38) * .06), LIME, al); spark(h, .5 * k, now * 3, WHITE, .95);
      for (let i = 0; i < 9; i++) { const w = i * 2.4 + k * 4, q = (1 - (k * 1.6 + rnd(i)) % 1) * 1.2 + .15; spark(pol(h, w, q), .1 * Math.min(1, k * 3), w, i % 2 ? GOLD : LIME); }
    }
    const goal = [(M.target - a.cx) / M.unit, M.aim / M.unit + Z * SP / CP, Z];
    clip.casts.forEach((c, n) => {
      const sc = c.big ? 1.45 : 1, tail = c.start ??= flat(nockAt(solve(a.pose(c.t, now).p, 0))), arc = c.big ? 0 : .28;
      const tipOf = k => { const L = LEN * sc, q = i => [mix(tail[0], goal[0] + L, i), mix(tail[1], goal[1], i) + Math.sin(i * PI) * arc, Z], P0 = q(k), P1 = q(Math.min(1, k + .02)), P2 = q(k - .02), d = norm3(sub(P1, P2)); return [P0, d]; };
      if (t >= c.t && t < c.h) {
        const k = (t - c.t) / (c.h - c.t), [q, d] = tipOf(k), back = add(q, d, -(1.4 + sc) * Math.min(1, k * 2));
        rib(back, add(q, d, LEN * .7 * sc), 0, .17 * sc, c.big ? LIME : WHITE, 0, .75); if (c.big) { rib(back, add(q, d, LEN * sc), 0, .34, GREEN, 0, .6);
          for (const s of [0, PI]) for (let i = 0; i < 22; i++) { const u = i / 22, f = u * 3.2 - .6, w = u * 13 - now * 30 + s, nx = [-d[1], d[0], 0], g = j => add(add(q, d, LEN * sc - (f + j * .15)), nx, Math.sin(w + j * .6) * .36 * Math.min(1, u * 4)); rib(g(0), g(1), .045, .045, i % 2 ? WHITE : GOLD, (1 - u) * .95); } } // เกลียวลม
        arrow(q, d, sc, c.big);
      }
      const dt = c.big ? .5 : .34, b = (t - c.h) / dt; if (b >= 0 && b < 1) { // ปักบอสแล้วแตกเป็นประกาย
        const f = 1 - b, e = 1 - f ** 3, g = c.big ? 1.9 : .95, [q, d] = tipOf(1); if (b < .6 && !c.big) arrow([q[0], q[1] + Math.sin(b * 45) * .05 * f, Z], norm3([d[0], d[1] + Math.sin(b * 45) * .06 * f, 0]), 1);
        const ring = (r0, w, col) => { const R = r0 * e, r = Math.max(0, R - w * f); for (let i = 0; i < 28; i++) { const A = i / 14 * PI, B2 = (i + 1) / 14 * PI; tri(pol(goal, A, r), pol(goal, A, R), pol(goal, B2, R), col, f); tri(pol(goal, A, r), pol(goal, B2, R), pol(goal, B2, r), col, f); } }; ring(g, .16 * g, GREEN); if (c.big) ring(g * .7, .3, GOLD);
        if (b < .45) spark(goal, g * (.5 + b), n + b, WHITE, 1 - b * 2);
        for (let i = 0; i < (c.big ? 14 : 7); i++) { const w = i * 2.39 + n, r = g * e * (.65 + rnd(i + n * 9) * .7), h = pol(goal, w, r); h[1] -= b * b * .4; spark(h, (c.big ? .19 : .13) * f ** .6, w + b * 5, [GOLD, LIME, WHITE][i % 3]); }
      }
    });
    return v;
  }
  return { rig: ARCHER_RIG, solve, over, hits: n => HITS[n], clip: (name, n) => name === 'atk' ? attack(n) : CLIPS[name] || null,
    shadow: p => { const k = clamp(1 - p.up * .35, .4); return [(1.08 + p.tip * .5) * k, .2 * k, 0]; },
    // ผ้าคลุม ชายเสื้อ และปลายฮู้ดพลิ้ว
    deform: `if(i==${id('cape')}){q.xyz+=W*.8*pow(w,1.25)+vec3(.03,.03,-.05)*sin(w*4.6-T.x*T.y+q.x*2.2)*w*(.4+T.y*.1);}if(i==${id('robe')}){q.xyz+=W*.16*pow(w,1.3)+vec3(.012,0.,.012)*sin(T.x*T.y*.8+q.x*3.)*w;}if(i==${id('hood')}){q.xyz+=(A*1.2+vec3(.0,.012,.0)*sin(T.x*T.y*.7))*w;}vec3 o=bone(i,q);` };
});
