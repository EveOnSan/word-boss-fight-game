/* ตัววาดโมเดล 3 มิติแบบมีข้อต่อ วาดสดทุกเฟรมด้วย WebGL ล้วน (ไม่ใช้ไลบรารี)
   ท่า = มุมของข้อต่อ แล้วไล่ค่าระหว่างท่าตามเวลา  ท่าของแต่ละตัวอยู่ใน hero-motion.js และ dragon-motion.js */
const Rig = (() => {
  /* ---------- คณิตศาสตร์ ---------- */
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), PI = Math.PI;
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), norm3 = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  // เมทริกซ์ 3x3 เก็บเป็นคอลัมน์
  const mul = (A, B) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(A[r] * B[c * 3] + A[3 + r] * B[c * 3 + 1] + A[6 + r] * B[c * 3 + 2]); return o; };
  const app = (A, v) => [A[0] * v[0] + A[3] * v[1] + A[6] * v[2], A[1] * v[0] + A[4] * v[1] + A[7] * v[2], A[2] * v[0] + A[5] * v[1] + A[8] * v[2]];
  const euler = ([x, y, z]) => { const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)]; return [c * e, a * f + b * e * d, b * f - a * e * d, -c * f, a * e - b * f * d, b * e + a * f * d, d, -b * c, a * c]; };
  const aim = d => { const v = [-d[2], 0, d[0]], c = -d[1], k = 1 / Math.max(1e-3, 1 + c); return [1 + (v[0] * v[0] - 1 * (v[0] * v[0] + v[2] * v[2])) * k, v[2], v[0] * v[2] * k, -v[2], 1 - (v[0] * v[0] + v[2] * v[2]) * k, v[0], v[0] * v[2] * k, -v[0], 1 + (v[2] * v[2] - (v[0] * v[0] + v[2] * v[2])) * k]; }; // หมุนแกน -Y ไปทาง d
  const basis = (y, face) => { y = norm3(y); const z = norm3(add(face, y, -dot(face, y))); return [...cross(y, z), ...y, ...z]; };
  const X = (R, p) => ({ R, p }), on = (A, B) => X(mul(A.R, B.R), add(A.p, app(A.R, B.p))), at = (A, v) => add(A.p, app(A.R, v)), ID = [1, 0, 0, 0, 1, 0, 0, 0, 1];

  const about = (p, R) => X(R, sub(p, app(R, p))); // หมุนรอบจุด p
  const arc = (a, b) => { a = norm3(a); b = norm3(b); const v = cross(a, b), c = dot(a, b), k = 1 / Math.max(1e-3, 1 + c); return [1 + (v[0] * v[0] - dot(v, v)) * k, v[2] + v[0] * v[1] * k, -v[1] + v[0] * v[2] * k, -v[2] + v[0] * v[1] * k, 1 + (v[1] * v[1] - dot(v, v)) * k, v[0] + v[1] * v[2] * k, v[1] + v[0] * v[2] * k, -v[0] + v[1] * v[2] * k, 1 + (v[2] * v[2] - dot(v, v)) * k]; };
  const slerp = (a, b, k) => { a = norm3(a); b = norm3(b); const c = clamp(dot(a, b), -1, 1), w = Math.acos(c); if (w < .01 || w > 3.1) return norm3([0, 1, 2].map(i => mix(a[i], b[i], k) + (w > 3 ? .05 : 0))); const s = Math.sin(w), p = Math.sin((1 - k) * w) / s, q = Math.sin(k * w) / s; return [0, 1, 2].map(i => a[i] * p + b[i] * q); };
  const EASE = { io: k => k * k * (3 - 2 * k), in: k => k * k, out: k => 1 - (1 - k) * (1 - k), hit: k => k * k * k * (k * (6 * k - 15) + 10), lin: k => k };

  const blender = VEC => (a, b, k) => { if (k <= 0) return a; if (k >= 1) return b; const o = {}; for (const n in a) { const u = a[n], v = b[n]; o[n] = typeof u === 'number' ? mix(u, v, k) : VEC.has(n) ? slerp(u, v, k) : u.map((x, i) => mix(x, v[i], k)); } return o; };
  /* ท่า ณ เวลา t จากรายการ [เวลา, ท่า, ตำแหน่ง, จังหวะ, มีรอยฟัน] */
  function track(clip, t, from, K, blend) {
    const ks = clip.keys; let a = [0, from.p, from.x], i = 0; while (i < ks.length && t >= ks[i][0]) { a = ks[i]; i++; }
    const A = typeof a[1] === 'string' ? K[a[1]] : a[1], b = ks[i]; if (!b) return { p: A, x: a[2], swing: 0 };
    const k = EASE[b[3]](clamp((t - a[0]) / (b[0] - a[0]))); return { p: blend(A, K[b[1]], k), x: mix(a[2], b[2], k), swing: b[4] || 0 };
  }

  const PITCH = 9 * PI / 180, CP = Math.cos(PITCH), SP = Math.sin(PITCH);
  const VIEW = `uniform vec4 V;vec4 view(vec3 p){return vec4(V.x+p.x*V.z,V.y+(p.y*${CP.toFixed(5)}-p.z*${SP.toFixed(5)})*V.w,-(p.y*${SP.toFixed(5)}+p.z*${CP.toFixed(5)})*.1,1.);}`;
  const FS = 'precision mediump float;varying vec3 v;uniform float F;void main(){gl_FragColor=vec4(mix(v,vec3(1.,.96,.86),F),1.);}';
  const VS2 = `attribute vec3 p;attribute vec4 c;varying vec4 v;${VIEW}void main(){v=c;gl_Position=view(p);}`, FS2 = 'precision mediump float;varying vec4 v;void main(){gl_FragColor=vec4(v.rgb*v.a,v.a);}';
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  /* เวทีเดียวต่อหนึ่งฉาก วาดได้หลายตัว  size() -> {w,h} พิกเซล */
  function stage(canvas, size) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return null;
    const actors = []; let prog2, u2, dyn, lost = false, raf = 0, last = '';
    const link = (a, b) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); } ['p', 'c'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || 'shader'); return p; };
    function init() { prog2 = link(VS2, FS2); u2 = gl.getUniformLocation(prog2, 'V'); dyn = gl.createBuffer(); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.clearColor(0, 0, 0, 0); gl.depthFunc(gl.LEQUAL); }
    const flush = (v, V) => { if (!v.length) return; gl.useProgram(prog2); gl.uniform4fv(u2, V); gl.bindBuffer(gl.ARRAY_BUFFER, dyn); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); gl.drawArrays(gl.TRIANGLES, 0, v.length / 7); };
    try { init(); } catch (e) { console.warn('ใช้ภาพนิ่งแทน:', e.message); return null; }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { init(); actors.forEach(a => a.load()); lost = false; });

    /* def: {rig, deform (GLSL), uniforms, motion(state,t,now), solve(p), shadow(p), over(ctx)}  place() -> {unit,home,near,ground} */
    function actor(def, place) {
      const R = def.rig, n = R.names.length, B = new Float32Array(n * 12); let prog, buf, ibuf, u, clip = null, t0 = 0, from = null, hitAt = -9; const count = bytes(R.idx).length / 2;
      const a = { visible: true, load() {
        prog = link(`attribute vec4 p;attribute vec4 c;uniform vec4 B[${n * 3}];uniform vec3 W;uniform vec3 A;uniform vec2 T;varying vec3 v;${VIEW}
vec3 bone(int i,vec4 q){return vec3(dot(B[i*3],q),dot(B[i*3+1],q),dot(B[i*3+2],q));}
void main(){int i=int(c.a*255.+.5);vec4 q=vec4(p.xyz*${R.scale.toFixed(1)},1.);float w=p.w*4.;${def.deform}v=c.rgb;gl_Position=view(o);}`, FS);
        u = {}; for (const k of ['B', 'W', 'A', 'T', 'V', 'F']) u[k] = gl.getUniformLocation(prog, k);
        const pos = bytes(R.pos), col = bytes(R.col), all = new Uint8Array(pos.length + col.length); all.set(pos); all.set(col, pos.length); buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, all, gl.STATIC_DRAW); ibuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, bytes(R.idx), gl.STATIC_DRAW); },
      pose: (t, now) => def.motion(clip, t, now, from),
      play(name, k) { const now = performance.now() / 1000, cur = clip ? a.pose(now - t0, now) : a.pose(0, now); from = { p: cur.p, x: cur.x }; if (name === 'hit') hitAt = now; clip = def.clip(name, k); t0 = now; },
      reset() { clip = null; hitAt = -9; },
      prepare(now, Z) { let t = now - t0; if (clip && t >= clip.end) { clip = null; t = 0; } const M = place(); a.M = M; if (!M.unit) return false; const px = x => def.px(x, M), c = a.pose(t, now), prev = a.pose(Math.max(0, t - .05), now - .05), cx = px(c.x) + (def.shift?.(c.p) || 0) * M.unit, S = def.solve(c.p); Object.assign(a, { t, now, px, cur: c, prev, cx, S, clip, V: [cx / Z.w * 2 - 1, M.ground / Z.h * 2 - 1, M.unit / Z.w * 2, M.unit / Z.h * 2] }); return true; },
      shadow() { const v = [], q = (x, y) => v.push(x, y, 0, .388, .322, .29, 1), [rx, ry, ox] = def.shadow(a.cur.p); for (let i = 0; i < 40; i++) { q(ox, -.05); for (const k of [i, i + 1]) q(ox + Math.cos(k / 20 * PI) * rx, -.05 + Math.sin(k / 20 * PI) * ry); } flush(v, a.V); },
      draw() { gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(0, 4, gl.SHORT, true, 8, 0); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 4, R.n * 8); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf);
        R.names.forEach((k, i) => { const { R: r, p: o } = a.S[k]; B.set([r[0], r[3], r[6], o[0], r[1], r[4], r[7], o[1], r[2], r[5], r[8], o[2]], i * 12); });
        gl.uniform4fv(u.B, B); gl.uniform4fv(u.V, a.V); gl.uniform1f(u.F, clamp(1 - (a.now - hitAt) / .16) * .55); const D = def.uniforms?.(a); if (D) { gl.uniform3fv(u.W, D.W); gl.uniform3fv(u.A, D.A); gl.uniform2fv(u.T, D.T); }
        gl.cullFace(gl.BACK); gl.drawElements(gl.TRIANGLES, R.body, gl.UNSIGNED_SHORT, 0); gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, count - R.body, gl.UNSIGNED_SHORT, R.body * 2); },
      over() { const v = def.over?.(a); if (v?.length) flush(v, a.V); } };
      try { a.load(); } catch (e) { console.warn('ใช้ภาพนิ่งแทน:', e.message); return null; }
      actors.push(a); return a;
    }
    function draw() {
      raf = requestAnimationFrame(draw); if (lost || !canvas.offsetParent) return; const Z = size(); if (!Z.w || !Z.h) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(Z.w * dpr), H = Math.round(Z.h * dpr); if (last !== W + 'x' + H) { canvas.width = W; canvas.height = H; last = W + 'x' + H; }
      const now = performance.now() / 1000, on = actors.filter(a => a.visible && a.prepare(now, Z)); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT);
      const flat = () => { gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
      flat(); on.forEach(a => a.shadow());
      for (const a of on) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); a.draw(); if (a.depthOver !== false) { gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); if (!a.top) a.over(); gl.depthMask(true); } }
      flat(); on.forEach(a => a.top && a.over()); // เอฟเฟกต์ที่อยู่หน้าสุด เช่น ไฟ
    }
    return { actor, start() { actors.forEach(a => a.reset()); if (!raf) raf = requestAnimationFrame(draw); }, stop() { cancelAnimationFrame(raf); raf = 0; } };
  }
  return { mix, clamp, PI, add, sub, dot, cross, len, norm3, mul, app, euler, aim, arc, basis, about, X, on, at, slerp, blender, track, EASE, stage };
})();
