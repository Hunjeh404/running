// 관절 동작: 목표 자세를 정하고, 부드럽게 따라가게 하고, 귀·꼬리는 용수철처럼 뒤따른다
const { sin, cos, max, min, abs, PI, exp } = Math, W = 2 * PI, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), ease = t => t * t * (3 - 2 * t);
const JOINTS = ['hip', 'chest', 'head', 'armL', 'armR', 'foreL', 'foreR'];

// 발 궤적: 땅을 딛고 뒤로 밀다가, 접어 들어 앞으로 내뻗는다
function step(ph, st, S, H) {
  ph -= Math.floor(ph);
  if (ph < st) { const t = ph / st; return [0, 0, lerp(S, -S, t), lerp(-.22, .55, t * t)]; }
  const t = (ph - st) / (1 - st); return [0, H * sin(PI * Math.pow(t, .8)), lerp(-S, S, ease(t)), lerp(.95, -.3, t)];
}

export const POSE = {
  // 번갈아 디디며 덮칠 듯 달리기
  chase(c, o) {
    const p = c.ph, a = o.amp ?? 1, q = cos(W * p), l = o.lean ?? .4, sw = cos(W * (p - .21));
    return { hipPos: [.022 * sw, .032 * cos(2 * W * (p - .46)) - .008, 0], hip: [l + .03 * cos(2 * W * p), -.2 * q * a, .08 * sw], chest: [.1 + .05 * cos(2 * W * (p - .1)), .42 * q * a, -.1 * sw], head: [-(l + .1) * .86 - .05 * cos(2 * W * (p - .2)), -.2 * q * a, .03 * sw],
      armL: [-1.2 + .85 * q * a, 0, .22], armR: [-1.2 - .85 * q * a, 0, -.22], foreL: [-.5 + .45 * cos(W * (p - .12)), 0, 0], foreR: [-.5 - .45 * cos(W * (p - .12)), 0, 0], footL: step(p, .4, .17 * a, .11), footR: step(p + .5, .4, .17 * a, .11) };
  },
  // 두 발을 모아 깡충깡충. 웅크렸다가 길게 뻗는다
  hop(c, o) {
    const p = c.ph, g = cos(W * (p - .04)), f = cos(W * (p - .62)), y = o.turn || 0;
    return { hipPos: [0, .062 * f + .012, 0], hip: [.34 + .2 * g, -y * .5, 0], chest: [.02 - .2 * g, y * .2, 0], head: [-.3 + .05 * cos(W * (p - .2)), y * .5, 0],
      armL: [-.55 + .85 * cos(W * p), 0, .3], armR: [-.55 + .85 * cos(W * (p + .07)), 0, -.3], foreL: [-.55 + .4 * cos(W * (p - .15)), 0, 0], foreR: [-.55 + .4 * cos(W * (p - .08)), 0, 0], footL: step(p, .3, .17, .12), footR: step(p + .08, .3, .17, .12) };
  },
  // 뛰어오르기: 올라갈 때 쭉 뻗고, 꼭대기에서 웅크리고, 내려올 때 발을 내민다
  air(c, o) {
    const v = clamp(o.v, -1, 1), t = 1 - abs(v);
    return { hipPos: [0, .03, 0], hip: [.42 * v + .1, 0, 0], chest: [-.1 * v + .16 * t, 0, 0], head: [-.42 * v - .1, 0, 0], armL: [v > 0 ? -2.3 * v - .5 * t : -1.5 + v * .5, 0, .35 + .55 * max(0, -v)], armR: [v > 0 ? -2.2 * v - .5 * t : -1.5 + v * .5, 0, -.35 - .55 * max(0, -v)], foreL: [-.3 - .7 * t, 0, 0], foreR: [-.3 - .7 * t, 0, 0],
      footL: [0, .03 + .07 * t, -.17 * v + .02, .9 * v], footR: [0, .02 + .09 * t, -.14 * v - .02, .8 * v] };
  },
  // 배로 미끄러지기
  slide(c, o) {
    const j = sin(o.t * 38) * .012;
    return { hipPos: [0, .02 + j, -.12], hip: [1.32, 0, j * 2], chest: [.08, 0, -j * 2], head: [-.95 + j, 0, 0], armL: [-2.75, 0, .42], armR: [-2.75, 0, -.42], foreL: [-.12, 0, 0], foreR: [-.12, 0, 0], footL: [.03, .07, -.33, 1.35], footR: [-.03, .06, -.31, 1.35] };
  },
  // 덮치기 전 웅크림 → 도약 → 앞발 내려찍기
  coil() { return { hipPos: [0, -.012, -.05], hip: [.72, 0, 0], chest: [.22, 0, 0], head: [-.8, 0, 0], armL: [.75, 0, .5], armR: [.75, 0, -.5], foreL: [-.7, 0, 0], foreR: [-.7, 0, 0], footL: [0, 0, .06, 0], footR: [0, 0, -.03, .1] }; },
  leap(c, o) {
    const p = o.p, d = ease(clamp((p - .6) / .4, 0, 1));
    return { hipPos: [0, .02, 0], hip: [lerp(.05, .6, p), 0, 0], chest: [lerp(-.22, .34, d), 0, 0], head: [lerp(-.05, -.7, p), 0, 0], armL: [lerp(-2.75, -.75, d), 0, lerp(.6, .1, d)], armR: [lerp(-2.75, -.75, d), 0, lerp(-.6, -.1, d)], foreL: [lerp(-.5, -.1, d), 0, 0], foreR: [lerp(-.5, -.1, d), 0, 0], footL: [0, .04, lerp(-.2, .12, d), lerp(1, -.3, d)], footR: [0, .04, lerp(-.15, .1, d), lerp(1, -.3, d)] };
  },
  // 붙잡힌 뒤
  cower(c, o) { const q = sin(o.t * 44) * .018; return { hipPos: [q * .3, -.02, 0], hip: [.12, 0, q], chest: [.14, 0, -q], head: [.02, q * 2, q], armL: [-1.7, 0, -.3], armR: [-1.7, 0, .3], foreL: [-.8, 0, 0], foreR: [-.8, 0, 0], footL: [0, 0, 0, 0], footR: [0, 0, 0, 0] }; },
  prowl(c, o) {
    const t = o.t * 2.6 + c.off, s = sin(t), b = sin(t * 1.7); return { hipPos: [.02 * s, -.012 + .01 * b, 0], hip: [.24, .06 * s, .05 * s], chest: [.16 + .05 * b, .12 * sin(t - .5), -.04 * s], head: [-.24 - .06 * b, -.16 * sin(t - .9), -.05 * s],
      armL: [-1.75 + .3 * sin(t * 1.3), 0, .42], armR: [-1.75 - .3 * sin(t * 1.3), 0, -.42], foreL: [-.75 + .3 * sin(t * 1.3 - .7), 0, 0], foreR: [-.75 - .3 * sin(t * 1.3 - .7), 0, 0], footL: [.02, 0, .04, 0], footR: [-.02, 0, -.03, 0] };
  }
};

const spring = (s, target, k, d, dt) => { s.v += ((target - s.x) * k - s.v * d) * dt; s.x += s.v * dt; return s.x; };

export function rig(c) {
  c.cur = {}; c.off = Math.random() * 6; c.S = {}; for (const k of ['ear', 'earZ', 'tip', 't1', 't2', 't3', 'y1', 'y2', 'y3', 'sq']) c.S[k] = { x: 0, v: 0 }; c.py = 0; c.px = 0; c.vy = 0; c.vx = 0;
}
// 고개를 들수록 머리를 어깨 쪽으로 내려 목이 길어 보이지 않게 한다. 사자는 숙일 때 턱 밑 갈기가 가슴에 묻히지 않게 앞으로 내민다
const nod = c => { const h = c.J.head, b = h.userData.base, p = max(0, -h.rotation.x), q = c.kind === 'lion' ? max(0, h.rotation.x) : 0; h.position.set(b.x, b.y - .085 * p + .10 * q, b.z + .02 * p + .20 * q); };
// 자세 적용. k=따라가는 빠르기, ear=귀를 눕히는 정도
export function act(c, name, o, dt, k = 26, ear = .1) {
  c.act = name; const P = POSE[name](c, o), J = c.J, f = 1 - exp(-k * dt), S = c.S;
  for (const j of [...JOINTS, 'hipPos', 'footL', 'footR']) { const t = P[j], u = c.cur[j] ??= [...t]; for (let i = 0; i < t.length; i++) u[i] = lerp(u[i], t[i], f); }
  for (const j of JOINTS) J[j].rotation.set(...c.cur[j], 'YXZ'); nod(c);
  const b = J.hip.userData.base, th = c.cur.hip[0], h = [...c.cur.hipPos]; h[1] += max(0, .078 * cos(th) + .2 * sin(max(0, th)) - b.y);   // 숙인 만큼 몸을 들어 배가 땅에 묻히지 않게
  J.hip.position.set(b.x + h[0], b.y + h[1], b.z + h[2]);
  for (const j of ['footL', 'footR']) { const b = J[j].userData.base, u = c.cur[j]; J[j].position.set(b.x + u[0], b.y + u[1], b.z + u[2]); J[j].rotation.set(u[3], 0, 0); }
  // 뒤따르는 움직임
  const y = c.y / c.scale + h[1], vy = clamp((y - c.py) / dt, -6, 6), vx = clamp((c.x - c.px) / dt, -14, 14); c.py = y; c.px = c.x; c.vy = lerp(c.vy, vy, 1 - exp(-30 * dt)); c.vx = lerp(c.vx, vx, 1 - exp(-20 * dt));
  const e = spring(S.ear, -ear - c.vy * .16, 230, 15, dt), z = spring(S.earZ, c.vx * .035, 200, 13, dt), tip = spring(S.tip, S.ear.v * -.05 - ear * .5, 170, 11, dt);
  const L = c.bun ? 1 : .35; J.earL.rotation.set(clamp(e, -1.5, .6) * L, 0, clamp(z, -.6, .6) * L + (o.droop || 0) * -1); J.earR.rotation.set(clamp(e, -1.5, .6) * L, 0, clamp(z, -.6, .6) * L + (o.droop || 0)); J.tipL.rotation.set(clamp(tip, -.8, .8), 0, z * .6); J.tipR.rotation.set(clamp(tip, -.8, .8), 0, z * .6);
  const a = spring(S.t1, -.1 - c.vy * .1, 120, 10, dt), a2 = spring(S.t2, a * .9, 95, 8, dt), a3 = spring(S.t3, a2 * .9, 80, 7, dt), w = spring(S.y1, .34 * sin(W * c.ph * .5 + c.off) - c.vx * .05, 90, 9, dt), w2 = spring(S.y2, w * 1.1, 80, 7.5, dt), w3 = spring(S.y3, w2 * 1.1, 70, 6.5, dt);
  J.tail.rotation.set(a, w, 0); J.tail2.rotation.set(a2 * .7, w2 * .8, 0); J.tail3.rotation.set(a3 * .7, w3 * .8, 0);
  const st = name === 'hop' ? .15 * sin(W * (c.ph - .1)) : name === 'chase' ? .07 * sin(2 * W * (c.ph - .12)) : name === 'air' ? .17 * abs(clamp(o.v, -1, 1)) : name === 'leap' ? .15 * sin(PI * min(1, o.p * 1.15)) : name === 'coil' ? -.20 : 0, q = clamp(spring(S.sq, st, 260, 15, dt), -.42, .42); c.m.scale.set(c.scale * (1 - q * .45), c.scale * (1 + q), c.scale * (1 - q * .45));
}
export const thump = (c, v) => { c.S.sq.v -= v; };        // 착지·충격으로 납작해지기

// 시선: 가슴 기준으로 상대 머리 방향을 구해 고개를 돌린다
const wrap = a => Math.atan2(sin(a), cos(a));
export const toward = (c, x, z, share) => PI + wrap(Math.atan2(x - c.x, z - c.z) - PI) * share;      // 몸통이 향할 각도
export function gaze(c, target, dt) {
  const J = c.J, p = J.head.position; c.box.updateMatrixWorld(true); const v = J.chest.worldToLocal(target.clone());
  const x = v.x - p.x, y = v.y - p.y - .16, z = v.z - p.z, ty = Math.atan2(x, z), tp = Math.atan2(-y, Math.hypot(x, z)), g = c.look ??= { y: 0, p: 0 }, k = 1 - exp(-16 * dt);
  g.y = lerp(g.y, clamp(ty, -1.2, 1.2), k); g.p = lerp(g.p, clamp(tp, -1, .75), k);
  J.head.rotation.set(g.p, g.y, c.cur.head[2], 'YXZ'); nod(c);
}
