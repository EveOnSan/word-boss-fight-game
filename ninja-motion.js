/* ท่าทางของนักฆ่า: ยืนขว้างดาวกระจายตามความยาวคำ คำยาวหายตัวในควัน แล้วโผล่กลางอากาศขว้างดาวยักษ์ */
const NinjaMotion = heroMotion(ASSASSIN_RIG, kit => {
  const { mix, clamp, PI, X, at } = Rig, { K, P, FIGHT, CLIPS } = kit, id = n => ASSASSIN_RIG.names.indexOf(n), SP = Math.sin(9 * PI / 180), CP = Math.cos(9 * PI / 180);
  /* hide หายตัว · star มีดาวในมือไหม · size ขนาดดาวในมือ */
  const S = { hide: 0, star: 1, size: 1 }, BIG = 2.1, STAR = .34;
  const F = P({ ...S, shout: 1, face: [.66, 0, .75], fR: [-.32, 0, .5, 0], fL: [.32, 0, -.52, 0] }, FIGHT);
  for (const k in K) K[k] = { ...K[k], ...S };
  Object.assign(K, {
    idle: P({ ...S, yaw: -.42, lean: [.13, .06, 0], head: [-.12, .14, -.02], y: -.1, fR: [-.34, 0, .24, 0], fL: [.34, 0, -.24, 0], R1: [-.75, -.6, .3], R2: [-.6, .25, .75], blade: [-.5, .85, .1], face: [.4, 0, .92], L1: [.8, -.5, -.3], L2: [.35, -.35, .85], cape: [.12, .06, -.1] }),
    // ขว้างเหนือไหล่
    a1: P({ yaw: -.5, lean: [-.12, .28, -.06], head: [-.02, -.2, 0], y: -.1, R1: [-.95, .15, .1], R2: [-.55, .8, .2], blade: [-.6, .8, 0], L1: [.35, -.15, .9], L2: [-.2, .1, .97], cape: [.1, .1, .1] }, F),
    b1: P({ star: 0, yaw: -.85, lean: [.34, -.2, .04], head: [-.24, .2, 0], y: -.2, R1: [-.45, -.05, .88], R2: [-.3, -.05, .95], L1: [.65, -.4, -.6], L2: [.4, -.1, -.6], cape: [.3, .35, -.6] }, F),
    // สะบัดหลังมือจากข้างตัว
    a2: P({ yaw: -.95, lean: [.16, -.32, 0], head: [-.12, .38, 0], y: -.2, R1: [-.2, -.25, .92], R2: [.8, .15, .55], blade: [.6, .75, .2], face: [.8, 0, .6], L1: [.7, -.5, -.4], L2: [.45, -.2, -.6], cape: [.2, .2, -.3] }, F),
    b2: P({ star: 0, yaw: -.45, lean: [.1, .22, -.05], head: [-.1, -.12, 0], y: -.14, R1: [-.88, .02, .45], R2: [-.92, .06, .35], L1: [.7, -.5, .3], L2: [.4, .2, .8], cape: [.5, .3, -.2] }, F),
    // กลางอากาศ เงื้อดาวยักษ์แล้วเหวี่ยง
    dive: P({ size: BIG, yaw: -.45, lean: [-.2, .3, -.08], head: [.04, -.2, 0], up: 1.2, y: 0, R1: [-.95, .25, .1], R2: [-.6, .78, .2], blade: [-.65, .76, 0], face: [.5, 0, .86], L1: [.5, .1, .85], L2: [-.1, .3, .95], fR: [-.28, .3, .3, .5], fL: [.28, .15, -.35, 1], cape: [.25, .8, .1] }, F),
    hurl: P({ star: 0, size: BIG, yaw: -.85, lean: [.46, -.2, .05], head: [-.32, .18, 0], up: 1.0, y: 0, R1: [-.42, -.2, .88], R2: [-.3, -.35, .88], L1: [.8, .2, -.55], L2: [.6, .5, -.3], fR: [-.28, .15, .35, .4], fL: [.28, .25, -.5, 1.1], cape: [.3, 1.0, -.4] }, F),
    land: P({ star: 0, yaw: -.7, lean: [.42, -.05, 0], head: [-.34, .1, 0], y: -.36, R1: [-.6, -.5, .6], R2: [-.6, -.1, .75], L1: [.8, -.3, -.5], L2: [.5, -.1, -.6], fR: [-.36, 0, .45, 0], fL: [.36, 0, -.55, .3], cape: [.15, .7, -.4] }, F),
    hurt: { ...K.hurt, blade: [-.8, .5, .2], face: [.3, 0, .95] },
    cheer: { ...K.cheer, R1: [-.85, .0, .5], R2: [-.6, .65, .45], blade: [-.3, .92, .2], face: [.3, 0, .95] }
  });
  K.gone = { ...K.dive, hide: 1 };
  /* HITS = เวลาที่ดาวถึงบอส  ดาวออกจากมือก่อนหน้านั้น FLY วินาที */
  const HITS = { 1: [.4], 2: [.4, .64], 3: [.4, .64, 1.4], 4: [.4, .62, .84, 1.6] }, FLY = .17;
  function attack(n) {
    const T = HITS[n], puffs = [], casts = [], c = [];
    T.forEach((h, i) => {
      const t = h - FLY, big = n > 2 && i === n - 1, s = i % 2 + 1; casts.push({ t, h, big, side: s > 1 ? -1 : 1 });
      if (big) { const v = T[i - 1] + .06; puffs.push([v, 0], [t - .3, 1.2, 1]); c.push([v, 'b' + (2 - i % 2), 0, 'lin'], [v + .01, 'gone', 0, 'lin'], [t - .3, 'gone', 0, 'lin'], [t - .29, 'dive', 0, 'lin'], [t - .08, 'dive', 0, 'lin'], [t, 'hurl', 0, 'in'], [h, 'hurl', 0, 'lin'], [h + .16, 'land', 0, 'in'], [h + .3, 'land', 0, 'lin']); }
      else c.push([t - .06, 'a' + s, 0, i ? 'io' : 'out'], [t, 'b' + s, 0, 'in'], [t + .07, 'b' + s, 0, 'lin']);
    });
    const e = c[c.length - 1][0] + (n > 2 ? .3 : .42); c.push([e, 'idle', 0, 'io']); return { keys: c, end: e, casts, puffs };
  }
  const NONE = X([0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0]);
  function solve(p, x) {
    const o = kit.solve(p, x); o.pony = o.head; if (p.star < .02) o.sword = NONE; else if (p.size !== 1) o.sword = X(o.sword.R.map(v => v * p.size), o.sword.p);
    if (p.hide > .5) for (const k in o) o[k] = NONE; return o;
  }

  const rnd = i => { const v = Math.sin(i * 73.3) * 43758.5; return v - Math.floor(v); };
  const INK = [.13, .1, .16], STEEL = [.93, .94, .97], SHADE = [.66, .68, .77], RED = [.92, .26, .25], WHITE = [1, .97, .94];
  function over(a) {
    const { t, now, clip, M } = a, v = []; if (!clip?.casts) return v;
    let Z = 2.4; const put = (p, c, k) => v.push(p[0], p[1] + Z * SP / CP, Z, ...c, k), tri = (p, q, r, c, k = 1) => { put(p, c, k); put(q, c, k); put(r, c, k); };
    const pol = (c, w, r) => [c[0] + Math.sin(w) * r, c[1] + Math.cos(w) * r], disc = (p, r, c, k = 1) => { for (let i = 0; i < 14; i++) tri(p, pol(p, i / 7 * PI, r), pol(p, (i + 1) / 7 * PI, r), c, k); };
    // ดาวกระจาย: ขอบดำ ใบสว่างครึ่งเข้มครึ่ง กลางแดง
    const star = (p, r, w) => { for (const [R, q, c] of [[1.24, .5, INK], [1, .34, STEEL]]) for (let i = 0; i < 8; i++) tri(p, pol(p, w + i * PI / 4, r * (i % 2 ? q : R)), pol(p, w + (i + 1) * PI / 4, r * (i % 2 ? R : q)), c); for (let i = 0; i < 4; i++) tri(p, pol(p, w + i * PI / 2, r * .97), pol(p, w + (i + .5) * PI / 2, r * .33), SHADE); disc(p, r * .25, RED); disc(p, r * .12, INK); };
    const goal = [(M.target - a.cx) / M.unit, M.aim / M.unit];
    clip.casts.forEach((c, n) => {
      const R = c.big ? .44 * BIG : .44, P0 = c.from ??= (() => { const p = a.pose(c.t, now).p, o = at(solve({ ...p, star: 1 }).sword, [0, STAR, 0]); return [o[0], o[1] - o[2] * SP / CP]; })();
      const path = k => [mix(P0[0], goal[0], k), mix(P0[1], goal[1], k) + Math.sin(k * PI) * (c.big ? 0 : .22) * c.side];
      if (t >= c.t && t < c.h + .02) {
        const k = clamp((t - c.t) / (c.h - c.t)), p = path(k), w = now * -26;
        // หางลมเรียวไปด้านหลัง
        const q = path(Math.max(0, k - .42)), dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
        for (const [m, c2, al] of [[.85, RED, .55], [.45, WHITE, .85]]) { const u = [p[0] + nx * R * m, p[1] + ny * R * m], d = [p[0] - nx * R * m, p[1] - ny * R * m]; put(u, c2, al); put(d, c2, al); put(q, c2, 0); }
        for (let i = 2; i > 0; i--) if (k > i * .16) { const g = path(k - i * .16); for (let j = 0; j < 8; j++) tri(g, pol(g, w + i * .5 + j * PI / 4, R * (j % 2 ? .34 : 1)), pol(g, w + i * .5 + (j + 1) * PI / 4, R * (j % 2 ? 1 : .34)), WHITE, .34 / i); }
        star(p, R, w);
      }
      const b = (t - c.h) / (c.big ? .42 : .26); if (b >= 0 && b < 1) { // โดนบอส: รอยกากบาทกับประกาย แล้วดาวกระดอนออก
        const f = 1 - b, e = 1 - f ** 3, g = c.big ? 1.9 : 1, w0 = .7 + n * .5; if (b < .3) disc(goal, g * .42 * f, WHITE, .95);
        for (const s of [0, PI / 2]) for (const [m, col] of [[1, RED], [.5, WHITE]]) { const A = pol(goal, w0 + s, g * (.5 + e * .7)), B = pol(goal, w0 + s + PI, g * (.5 + e * .7)), d = g * .13 * f * m, u = pol(goal, w0 + s + PI / 2, d), z = pol(goal, w0 + s - PI / 2, d); tri(A, u, z, col); tri(B, u, z, col); }
        for (let i = 0; i < (c.big ? 12 : 7); i++) { const w = i * 2.39 + n, r0 = g * e * (.6 + rnd(i + n * 9) * .6), o = pol(goal, w, r0), q = pol(goal, w, r0 + .3 * g * f), d = .05 * g * f; tri(q, pol(o, w + PI / 2, d), pol(o, w - PI / 2, d), i % 2 ? WHITE : [1, .8, .35]); }
        const o = [goal[0] + e * 1.1 * g ** .5, goal[1] + Math.sin(b * PI) * .7 + b * .1]; star(o, R * (1 - b ** 2) , now * 20);
      }
    });
    // ควันหายตัว: ตอนหายควันอยู่หน้า ตอนโผล่ควันอยู่หลัง
    clip.puffs.forEach(([s, up, back], n) => { const b = (t - s + .05) / .4; if (b <= 0 || b >= 1) return; Z = back ? -2.4 : 2.4; const e = 1 - (1 - b) ** 3, size = b < .3 ? 1 : (1 - b) / .7;
      for (const [g, c] of [[1.16, [.2, .16, .25]], [1, [.46, .41, .54]], [.62, [.68, .63, .76]]]) for (let i = 0; i < 11; i++) { const w = i * 2.4 + n, q = .25 + e * (.75 + rnd(i + n * 3) * .5) * (i ? 1 : 0); disc([Math.cos(w) * q * 1.05 - (g < 1 ? .06 : 0), 1.55 + up + Math.sin(w) * q * 1.25 + b * .25 + (g < 1 ? .08 : 0)], (.42 + rnd(i + 2) * .28) * size * g * Math.min(1, b * 9), c); } });
    return v;
  }
  return { rig: ASSASSIN_RIG, solve, over, hits: n => HITS[n], clip: (name, n) => name === 'atk' ? attack(n) : CLIPS[name] || null,
    shadow: p => { const k = p.hide > .5 ? 0 : clamp(1 - p.up * .35, .4); return [(1.0 + p.tip * .5) * k, .2 * k, 0]; },
    // ชายผ้าพันคอกับจุกผมพลิ้ว
    deform: `if(i==${id('cape')}){q.xyz+=W*pow(w,1.2)+vec3(.05,.03,-.06)*sin(w*4.6-T.x*T.y+q.x*3.)*w*(.5+T.y*.1);}if(i==${id('pony')}){q.xyz+=(A*1.7+vec3(.03,.02,.0)*sin(T.x*T.y*.8))*w*w;}vec3 o=bone(i,q);` };
});
