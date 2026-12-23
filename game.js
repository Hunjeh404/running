import * as T from 'three';
import { U, soft } from './look.js';
import { loadChar, fierceEyes } from './chars.js';
import { rig, act, thump, gaze, toward } from './motion.js';
import { effects } from './fx.js';
import { direct, LOOP, SWING } from './film.js';
import { praise, card, W, H } from './record.js';
import { sweat } from './sweat.js';
import { weather, place as zoneAt } from './zones.js';
import { sfx, mix, mute, load as loadSound } from './sound.js';
import { forest, obstacle, blob } from './forest.js';

const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const R = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
R.outputColorSpace = T.LinearSRGBColorSpace; R.setClearColor(0x0b1c28);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .1, 300), LANE = 1.5;
let ratio = Math.min(devicePixelRatio, 2);
const size = () => { R.setPixelRatio(ratio); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 62 : 48; cam.updateProjectionMatrix(); };
addEventListener('resize', size); size();
const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a);
const near = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

// ---------- 캐릭터 ----------
const mShadow = soft('#14304a', .62, { hard: .88 }), mLid = soft('#140a0c', 1, { keep: 1 }), mEye = soft('#ffd21f', 1, { keep: 1 }), mHalo = soft('#ff7a1e', .34, { add: 1, keep: 1 });
mLid.fragmentShader = 'uniform vec3 uC; void main(){ gl_FragColor=vec4(uC,1.); }';
mEye.fragmentShader = 'uniform vec3 uC; varying vec2 vUv; void main(){ float r=length(vUv*vec2(.85,1.)-vec2(-.05,-.1)); gl_FragColor=vec4(mix(vec3(1.,.95,.55),mix(uC,vec3(1.,.30,.05),smoothstep(.45,1.15,r)),smoothstep(.1,.5,r)),1.); }';
for (const q of [mLid, mEye]) { q.transparent = false; q.depthWrite = true; }

async function load(kind, scale, night) {
  const q = await loadChar(kind, night), box = new T.Group(); if (night) fierceEyes(q, [mLid, mEye, mHalo]);
  q.m.scale.setScalar(scale); box.add(q.m); scene.add(box);
  const sh = new T.Mesh(blob, mShadow); sh.rotation.x = -Math.PI / 2; sh.renderOrder = 1; sh.frustumCulled = false; scene.add(sh);
  const c = { ...q, kind, box, sh, scale, bun: kind === 'rabbit', w: scale * (kind === 'rabbit' ? .78 : .92), x: 0, y: 0, z: 0, ph: Math.random(), yaw: Math.PI }; rig(c); return c;
}
function place(c, yaw = Math.PI) { c.box.position.set(c.x, c.y, c.z); c.box.rotation.y = yaw; const f = 1 / (1 + c.y * .5); const w = c.w * (c.big || 1); c.sh.position.set(c.x + .26 * w + .69 * c.y, .035, c.z + .12 * w + .31 * c.y); c.sh.rotation.z = c.long > 1.2 ? 0 : -.427; c.sh.scale.set(w * 1.5 * f, w * (c.long || 1.05) * .92 * f, 1); }

// ---------- 흙먼지·잎 ----------
const N = 240, P = [], pg = new T.BufferGeometry(), pp = new Float32Array(N * 3), pc = new Float32Array(N * 4), ps = new Float32Array(N);
pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('c', new T.BufferAttribute(pc, 4)); pg.setAttribute('s', new T.BufferAttribute(ps, 1));
const pts = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uH: { value: 1 } },
  vertexShader: 'uniform vec2 uBend; uniform float uH; attribute vec4 c; attribute float s; varying vec4 v; void main(){ v=c; vec4 w=vec4(position,1.); w.x+=uBend.x*w.z*w.z; w.y-=uBend.y*w.z*w.z; vec4 e=viewMatrix*w; gl_Position=projectionMatrix*e; gl_PointSize=s*uH/-e.z; }',
  fragmentShader: 'uniform float uDim; varying vec4 v; void main(){ vec2 q=gl_PointCoord-.5; float k=.5*sqrt(min(1.,v.a*1.9)), r=length(q)/(.82+.18*abs(sin(atan(q.y,q.x)*2.5+v.r*40.))); if(r>k||v.a<.01) discard; vec3 c=v.rgb*(length(q-vec2(-.09,-.1))>k*.86?.72:1.12); gl_FragColor=vec4(c*(1.-uDim),1.); }' }));
pts.frustumCulled = false; pts.renderOrder = 6; scene.add(pts);
for (let i = 0; i < N; i++) P.push({ t: 1, l: 1, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, s: 0, c: [1, 1, 1], g: 0 });
let pi = 0;
const DUST = [[.72, .84, .87], [.55, .69, .75], [.38, .53, .6]], BITS = [[.42, .52, .5], [.24, .38, .33], [.6, .69, .66]], LEAF = [[.55, .72, .6], [.8, .88, .8]], GLOW = [[1, .72, .2], [1, .45, .1]];
const puff = (x, y, z, n, set, v, s, l = .5, g = 0) => { while (n--) Object.assign(P[pi = (pi + 1) % N], { t: 0, l: l * rand(.7, 1.3), x: x + rand(-.25, .25), y, z: z + rand(-.2, .2), vx: rand(-v, v), vy: rand(.2, v), vz: rand(-v, v) * .6, s: s * rand(.6, 1.3), c: set[Math.floor(Math.random() * set.length)], g }); };
function particles(dt, sp) { P.forEach((p, i) => { p.t += dt / p.l; if (p.t < 1) { p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz + sp) * dt; } pp.set([p.x, p.y, p.z], i * 3); pc.set([...p.c, p.t < 1 ? (1 - p.t) * .7 : 0], i * 4); ps[i] = p.t < 1 ? p.s * (p.g ? 1 : .6 + p.t) : 0; }); for (const k of ['position', 'c', 's']) pg.attributes[k].needsUpdate = true; pts.material.uniforms.uH.value = R.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)); }

// ---------- 게임 ----------
const G = { mode: 'load', t: 0, dist: 0, sp: 13, slow: 0, lane: 0, vy: 0, inv: 0, danger: 0, gap: 0, view: 1, shake: 0, end: 0, next: 0, rows: 0, want: null, hold: 0, rate: 1, film: 0, slide: 0, held: false, fov: 0, roll: 0 };
const V0 = 15, V1 = 36, JUMP = 10.6, FALL = 34;
// 난이도 0→1: 300m에 0.42, 600m에 0.66, 1000m에 0.84. 속도·간격·배치·덮치기가 모두 이 값을 따른다
const hard = () => 1 - Math.exp(-G.dist / 550), leadTime = () => lerp(1.1, .82, hard());
const prey = new T.Vector3(); let rab, pack = [], wood, sky, fx, wet, obs = [], marks = [], attacks = [];
const busy = c => attacks.find(a => a.c === c && !(a.delay > 0));
const spots = [0, 1].map(() => { const ring = new T.Mesh(blob, soft('#ffd04a', .95, { hard: 1, ring: .84 })), dark = new T.Mesh(blob, soft('#061219', .72, { hard: .8 })); for (const q of [ring, dark]) { q.rotation.x = -Math.PI / 2; q.position.y = .05; q.renderOrder = 2; q.visible = false; q.frustumCulled = false; scene.add(q); } return { ring, dark }; });
const calmSpots = () => spots.forEach(q => q.ring.visible = q.dark.visible = false);

function put(kind, lane, n, z = -88) { const o = obstacle(kind, n); o.position.set(lane * LANE, 0, z); scene.add(o); const q = { o, kind, w: kind === 'rock' ? .95 : kind === 'beam' ? 9 : n * LANE / 2 + (n > 1 ? .2 : -.05) }; obs.push(q); return q; }
function row() {
  const k = G.rows++, d = hard(), L = Math.floor(Math.random() * 3) - 1, rocks = free => { for (const l of [-1, 0, 1]) if (l !== free) put('rock', l); };
  const pounce = () => { const two = k > 4 && Math.random() < (d - .4) * .9; marks.push({ z: -94, two }); G.gapRow = 7 + (two ? G.sp * .5 : 0); };   // 덮치기 자리는 앞뒤를 넉넉히 비운다
  const kinds = [
    [.18 + .10 * d, pounce],
    [.17 - .05 * d, () => put('beam', 0)],
    [.17 - .09 * d, () => put('log', 0, 3)],
    [.14, () => { const s = Math.random() < .5 ? -1 : 1; put('log', s * .5, 2); put('rock', -s); }],
    [.18 * (1 - d), () => put('rock', L)],
    [.16, () => rocks(L)],
    [d > .25 ? .16 * d : 0, () => { rocks(L); put('log', L, 1); }],             // 빈 길에도 통나무: 옮겨서 뛰기
    [d > .35 ? .20 * d : 0, () => { put('beam', 0); rocks(L); }]                // 바위 사이로 옮겨서 미끄러지기
  ];
  if (k < 4) return [() => put('rock', 0), () => put('log', 0, 3), () => put('beam', 0), pounce][k]();
  let r = Math.random() * kinds.reduce((a, q) => a + q[0], 0); for (const [w, f] of kinds) if ((r -= w) <= 0) return f();
}
const HOME = [[-1.3, 2.7], [1.3, 2.9], [0, 3.9]];
function start(lesson) {
  wood.reset(); sky.set(0);
  for (const q of obs) scene.remove(q.o); obs = []; marks = []; attacks = []; calmSpots(); G.tut = lesson === true ? { i: -1, wait: 1.3 } : null; G.frozen = false; $('tut').hidden = !G.tut; say(null);
  Object.assign(G, { mode: 'run', dist: 0, sp: V0, slow: 0, lane: 0, vy: 0, inv: 0, danger: 0, next: 0, rows: 0, want: null, zone: 0, beat: 0, end: 0, hold: 0, slide: 0, held: false });
  mix('run'); for (const c of [rab, ...pack]) c.at = null;      // 새로 시작할 때 자리 이동은 잔상을 남기지 않는다
  Object.assign(rab, { x: 0, y: 0, z: 0 }); rab.m.rotation.set(0, 0, 0); rab.m.position.y = 0; U.uDim.value = 0; fx.burst(1);
  pack.forEach((c, i) => { c.x = HOME[i][0]; c.z = HOME[i][1]; c.y = 0; });
  $('title').hidden = $('over').hidden = true; $('dist').hidden = !!G.tut;
}
// 순간 느려짐: 타격감과 아슬아슬함
const hold = (sec, rate) => { if (still) return; G.hold = sec; G.rate = rate; };
function hurt() {
  if (G.inv > 0) return;
  if (!G.tut && G.danger > 0) shot = snap();
  G.shake = .5; G.slide = 0; fx.flash(1); fx.burst(1); hold(.13, .06); sfx('bonk', .8, rab.x * .3); thump(rab, 4); puff(rab.x, .6, 0, 14, BITS, 3.4, .22, .6, 9);
  if (G.tut) { G.tut.fail = 1; G.inv = 1.2; G.slow = .6; return; }              // 연습 중에는 잡히지 않는다
  if (G.danger > 0) { sfx('over', .8); mix('caught'); G.mode = 'caught'; G.end = 0; attacks = []; calmSpots(); for (const q of obs) if (q.o.position.z > -20) { scene.remove(q.o); q.gone = 1; } obs = obs.filter(q => !q.gone); return; }
  G.danger = 7 + 4 * hard(); G.inv = 1.2; G.slow = 1;
}
const barred = n => G.frozen && LESSON[G.tut.i].want !== n;
const jump = () => { if (G.mode !== 'run' || barred('jump')) return; G.slide = 0; if (rab.y < .02) { sfx('jump', .5, rab.x * .3); G.vy = JUMP; thump(rab, -2.4); puff(rab.x, .1, .3, 8, DUST, 1.8, .32); } else if (G.vy < -.5) G.want = G.t; };      // 내려오는 중이면 기억해 두었다가 닿자마자 뛴다
const side = d => { if (G.mode === 'run' && !barred('side')) { const l = clamp(G.lane + d, -1, 1); if (l !== G.lane) { sfx('dodge', .45, d * .45); puff(rab.x, .1, .2, 6, DUST, 1.6, .28); } G.lane = l; } };
// 미끄러지기: 누르고 있는 동안 이어진다(최소 .5초, 최대 1.1초). 공중이면 바로 내려꽂는다
const slide = () => { if (G.mode !== 'run' || G.slide > 0 || barred('slide')) return; if (rab.y > .05) G.vy = Math.min(G.vy, -17); sfx('slide', .6, rab.x * .3); G.want = null; G.slide = .001; G.held = true; fx.burst(.45); puff(rab.x, .1, .2, 9, DUST, 2.2, .34); };
const smash = (q, z) => { const x = q.o.position.x, w = q.kind === 'beam'; sfx('crash', z ? .26 : .6, x * .25); fx.chunks(w ? 1 : 0, w ? 0 : x, w ? 1.4 : .5, z, w ? 26 : 10, w ? 6 : 1, w ? 8 : 7); puff(w ? 0 : x, .8, z, w ? 16 : 8, BITS, 4, .34, .7, 9); if (w) puff(0, 1.8, z, 12, LEAF, 4, .18, 1, 5); G.shake = Math.max(G.shake, w ? .3 : .16); q.gone = 1; };

// 붙잡히는 순간, 앞에서 마주 본 추격 장면을 공유용으로 한 장 찍고 하던 자세로 되돌린다
let shot = null;
function freeze(c) {
  const { x, y, z, ph, yaw, big, long, cur, S, px, py, vx, vy, look } = c, keep = structuredClone({ x, y, z, ph, yaw, big, long, cur, S, px, py, vx, vy, look }), seen = c.box.visible, parts = [c.m, ...Object.values(c.J)].map(o => [o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
  return () => { Object.assign(c, keep); c.box.visible = seen; for (const [o, p, q, s] of parts) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); } place(c, c.yaw); };
}
function snap() {
  const back = [...[rab, ...pack].map(freeze), wet.keep()], hide = [pts, ...fx.traces, ...obs.map(q => q.o), ...spots.flatMap(q => [q.ring, q.dark])].filter(o => o.visible), bend = U.uBend.value.x, there = { ...stage, rab, pack, wood: { at() { } } };
  for (const o of hide) o.visible = false; U.uBend.value.x = 0; for (const c of [rab, ...pack]) trail(c, 0, 0, 0); R.setPixelRatio(1); R.setSize(W, H, false); cam.aspect = W / H;
  for (let i = 14; i >= 0; i--) { direct('front', 2.3 - i / 24, 1 / 24, there); wet.step(1 / 24, rab, 15, true); }
  cam.position.set(1.1, 1.25, -5.55); cam.lookAt(0, 2.07, 1.2);      // 세로로 긴 그림이라 조금 물러나고, 위쪽에 글자 자리를 비운다
  backdrop(); sky.move(0, 0, H / (2 * Math.tan(cam.fov * Math.PI / 360)), true); R.render(scene, cam); const file = card(R.domElement, Math.floor(G.dist));
  for (const f of back) f(); for (const o of hide) o.visible = true; U.uBend.value.x = bend; size(); return file;
}

// 시작 화면과 시점이 돌아가는 장면
const stage = { get rab() { return rab; }, get pack() { return pack; }, cam, get wood() { return wood; }, home: HOME, place };
// 뒤로 돌아가는 장면의 소리: 호랑이가 덮치고, 토끼가 뛰고, 사자가 내려앉는다
const CUES = [[.28, 'dodge', .6], [.5, 'jump', .5], [.82, 'swipe', .6], [.83, 'stomp', .5], [1.08, 'land', .35], [1.35, 'stomp', .3]];
function film(real) {
  const dt = clamp(real, .001, .05); if (G.mode === 'film') for (const [t, n, v] of CUES) if (t > G.film && t <= G.film + dt) sfx(n, v); G.film += dt; U.uBend.value.x = 0; U.uTime.value += dt;
  if (G.mode === 'title') { G.film %= LOOP; direct('front', G.film, dt, stage); }
  else { direct('swing', Math.min(G.film, SWING), dt, stage); if (G.film >= SWING) return handover(); }
  backdrop(); sky.move(dt, 15, R.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)), true); fx.update(dt, 15, G.mode === 'title' ? .2 : .5, cam); wet.step(dt, rab, 15, true); particles(dt, 15); expose(dt);
}
// 연출이 끝난 자세 그대로 조작을 넘겨받는다
function handover() { const lesson = G.lesson; start(lesson); Object.assign(G, { view: 0, camH: 4.75, fov: 3, t: 0, roll: 0 }); pack.forEach((c, i) => { c.x = HOME[i][0] + Math.sin(i * 2) * .16; c.z = HOME[i][1] + Math.sin(i) * .24; c.big = 1; }); }
function live() { for (const c of [rab, ...pack]) c.at = null; G.mode = 'film'; G.film = 0; mix('run'); fx.flash(1); fx.burst(1); }
function play(lesson) { G.lesson = lesson; $('title').hidden = $('over').hidden = true; live(); }
// 손으로 그린 것처럼 캐릭터 자세만 초당 12장으로 묶는다. 위치·카메라·배경은 부드럽게 둔다
let clock = 0;
const trail = (c, x, y, z) => { for (const q of c.m.children) if (q.isMesh) q.material.uniforms.uSmear.value.set(x, y, z); };
function expose(dt) {
  clock += dt; U.uDraw.value = Math.floor(clock * 12) % 3;
  [rab, ...pack].forEach((c, i) => { const n = Math.floor(clock * 12 + (i === 2 ? .5 : 0)), O = [c.m, ...Object.values(c.J)];
    if (n !== c.n || c.act !== c.was) { const p = c.at ?? [c.x, c.y, c.z], v = [p[0] - c.x, p[1] - c.y, p[2] - c.z], l = Math.hypot(...v), k = c.at && l > .16 ? Math.min(.62, (l - .16) * .95) / l : 0; c.n = n; c.was = c.act; c.at = [c.x, c.y, c.z]; trail(c, v[0] * k, v[1] * k, v[2] * k); c.cel = O.map(o => [o.position.clone(), o.quaternion.clone(), o.scale.clone()]); }
    else O.forEach((o, j) => { o.position.copy(c.cel[j][0]); o.quaternion.copy(c.cel[j][1]); o.scale.copy(c.cel[j][2]); }); });
}
const backdrop = () => { wood.back.position.x = cam.position.x; wood.back.position.z = cam.position.z; wood.back.rotation.y = U.uBend.value.x * 40; };

function step(real) {
  G.hold = Math.max(0, G.hold - real); const dt = real * (G.frozen ? .05 : G.hold > 0 ? G.rate : 1);
  G.t += dt; U.uTime.value = G.t; U.uBend.value.x = Math.sin(G.t * .16) * .0019;
  if (G.mode === 'title' || G.mode === 'film') return film(real);
  const run = G.mode === 'run', caught = G.mode === 'caught', fast = clamp((G.sp - V0) / (V1 - V0), 0, 1);
  if (run && G.tut) { G.sp = 13; G.slow = 0; G.inv = Math.max(0, G.inv - dt); lesson(dt); }
  else if (run) { G.dist += G.sp * dt; G.slow = Math.max(0, G.slow - dt * 1.1); G.sp = (V0 + (V1 - V0) * hard() + Math.min(4, G.dist / 1500)) * (1 - G.slow * .45) * (G.slide > 0 ? 1.06 : 1); G.danger = Math.max(0, G.danger - dt); G.inv = Math.max(0, G.inv - dt); $('dist').textContent = Math.floor(G.dist) + 'm'; }
  else G.sp = near(G.sp, 0, 5, dt);
  const mv = G.frozen ? 0 : G.sp * dt; wood.move(mv, G.dist); if (run) sky.set(G.dist);
  if (run && !G.tut) {
    const [a, b, t] = zoneAt(G.dist), z = t > .5 ? b : a; if (z !== G.zone) { G.zone = z; sfx('zone', .5); }      // 숲이 바뀔 때
    const lit = U.uBolt.value > .3; if (lit && !G.lit) sfx('thunder', .8); G.lit = lit;
    if (G.danger > 0 && (G.beat -= dt) < 0) { G.beat = lerp(1, .6, clamp(G.danger / 8, 0, 1)); sfx('heart', .5); }      // 바짝 쫓기는 동안
  }

  // 토끼
  if (run || caught) { G.vy -= FALL * dt; rab.y += G.vy * dt; if (rab.y <= 0) { if (G.vy < -4) { sfx('land', .35, rab.x * .3); puff(rab.x, .1, .2, 7, DUST, 1.8, .32); thump(rab, clamp(-G.vy * .24, 0, 3.4)); } rab.y = 0; G.vy = 0; if (G.want !== null && G.t - G.want < .34) { G.want = null; jump(); } } }
  if (G.slide > 0) { G.slide += dt; if ((!G.held && G.slide > .5) || G.slide > 1.1 || !run) G.slide = 0; }
  const low = G.slide > 0 && rab.y < .25, tx = run ? G.lane * LANE : rab.x, ox = rab.x; rab.x = near(rab.x, tx, run ? 18 : 4, dt); const vx = (rab.x - ox) / Math.max(dt, 1e-4); rab.long = low ? 1.7 : 1.05;
  if (!caught) {
    rab.ph += dt * Math.min(4.6, 1.55 + G.sp * .092);
    if (low) act(rab, 'slide', { t: G.t }, dt, 24, 1.25); else if (rab.y > .06) act(rab, 'air', { v: G.vy / 9 }, dt, 20, .15); else act(rab, 'hop', { turn: clamp(vx * .06, -.6, .6) }, dt, 34, .22);
    rab.m.rotation.z = near(rab.m.rotation.z, clamp(vx * .036, -.42, .42), 20, dt); const tum = G.inv > .68 ? (1.2 - G.inv) / .52 : 0; rab.m.rotation.x = tum * 6.283; rab.m.position.y = Math.sin(tum * 3.14) * .75;
    rab.box.visible = !(G.inv > 0 && G.inv < .68) || Math.sin(G.t * 40) > -.3;
    if (low) { puff(rab.x + (Math.random() < .5 ? -.4 : .4), .08, .2, Math.random() < dt * 70 ? 1 : 0, DUST, 2.2, .3); } else if (rab.y < .02 && Math.random() < dt * 22) puff(rab.x, .08, .35, 1, DUST, .9, .26);
  } else { rab.m.rotation.set(0, 0, 0); rab.m.position.y = 0; rab.box.visible = true; act(rab, 'cower', { t: G.t, droop: .75 * ease(clamp(G.end / .5, 0, 1)) }, dt, 14, .3); }
  place(rab);

  // 장애물
  if (run && !G.tut) { G.next -= mv; if (G.next <= 0) { G.gapRow = 0; row(); G.next = G.sp * lerp(1.12, .74, hard()) + 2 + G.gapRow; } }
  for (const q of obs) {
    const z = q.o.position.z += mv, hit = q.kind === 'rock' || (q.kind === 'log' && rab.y < .5) || (q.kind === 'beam' && !low);
    if (run && Math.abs(z) < .5 + mv * .5 && Math.abs(rab.x - q.o.position.x) < q.w + .18 && G.inv <= 0) { if (hit) { smash(q, 0); hurt(); } else if (q.kind === 'beam' && !q.near) { q.near = 1; fx.burst(.8); hold(.12, .45); puff(rab.x, 1.2, 0, 6, LEAF, 2, .16, .8, 4); } }
    // 쫓아오는 무리는 바위와 나무를 부수며 온다
    if (!q.gone && q.kind !== 'log' && !caught) for (const c of pack) if (!busy(c) && z > c.z - .5 && z < c.z + 1.2 && Math.abs(q.o.position.x - c.x) < q.w + .4) { smash(q, z); thump(c, 1.6); break; }
    if (z > 14) q.gone = 1; if (q.gone) scene.remove(q.o);
  }
  obs = obs.filter(q => !q.gone);

  // 덮치기: 표시가 생긴 줄로 한 마리가 뛰어든다
  for (const m of marks) m.z += mv;
  if (run && marks.length && marks[0].z > -G.sp * leadTime()) { const m = marks.shift(), lead = leadTime(), who = [0, 1, 2].sort(() => Math.random() - .5); if (!attacks.length) { attacks.push({ c: pack[who[0]], x: G.lane * LANE, t: 0, lead }); if (m.two) attacks.push({ c: pack[who[1]], t: 0, lead, delay: .48 }); } }
  calmSpots();
  attacks.forEach((a, i) => {
    if (a.delay > 0) { a.delay -= dt; if (a.delay > 0) return; a.x = G.lane * LANE; }
    if (!a.cue) { a.cue = 1; sfx('warn', .5, a.x * .3); }
    if (!G.frozen) a.t += dt; const { ring, dark } = spots[i], p = clamp(a.t / a.lead, 0, 1), pulse = 1.75 + .16 * Math.sin(a.t * 26) * p; ring.visible = dark.visible = a.t < a.lead; ring.position.x = dark.position.x = a.x; ring.scale.set(pulse, pulse, 1); dark.scale.setScalar(1.8 * p);
    if (!a.hit && a.t >= a.lead) {
      a.hit = 1; sfx('swipe', .6, a.x * .3); sfx('stomp', .5, a.x * .3); G.shake = Math.max(G.shake, .42); fx.slash(a.x, .5, Math.random() < .5 ? -1 : 1); fx.wave(a.x, 0, 4.6); fx.chunks(0, a.x, .1, 0, 7, 1.2, 6); puff(a.x, .15, 0, 18, DUST, 3.8, .46, .6); puff(a.x, .3, 0, 8, LEAF, 3, .16, 1, 5); thump(a.c, 4); fx.burst(.7);
      if (run && Math.abs(rab.x - a.x) < 1 && rab.y < 1.1) hurt(); else if (run && attacks.length < 2) hold(.16, .3);
    }
  });
  attacks = attacks.filter(a => a.t <= a.lead + .3);

  // 육식동물
  G.gap = near(G.gap, G.danger > 0 ? 1.25 : run && !G.tut ? .4 * hard() : 0, 2.5, dt); if (caught) G.end += dt; fx.danger(run && G.danger > 0 ? clamp(G.danger / 3, .35, 1) : 0);
  pack.forEach((c, i) => {
    const attack = busy(c), LEAD = attack?.lead, coil = LEAD * .5; let yaw = Math.PI; c.ph += dt * Math.min(3.4, 1.15 + G.sp * .062 + i * .05);
    if (caught) {
      const at = [[-1.3, .85], [1.3, .85], [.05, 1.6]][i], d = clamp((G.end - i * .1) / .55, 0, 1); c.x = near(c.x, rab.x + at[0], 7, dt); c.z = near(c.z, at[1], 7, dt); c.y = near(c.y, 0, 9, dt);
      yaw = toward(c, rab.x, 0, .5 + .4 * ease(d)); if (d < 1) act(c, 'chase', { lean: .4 }, dt); else act(c, 'prowl', { t: G.t }, dt, 9);
    } else if (attack) {
      const p = clamp((attack.t - coil) / (LEAD - coil), 0, 1), z0 = attack.z0 ??= c.z, x0 = attack.x0 ??= c.x;
      if (attack.t < coil) { c.z = near(c.z, z0 + .8, 7, dt); act(c, 'coil', {}, dt, 13); }
      else if (!attack.hit) { if (!attack.up) { attack.up = 1; thump(c, -3); G.shake = Math.max(G.shake, .12); puff(c.x, .1, c.z, 12, DUST, 2.6, .42); } c.z = lerp(z0 + .8, .15, p); c.x = lerp(x0, attack.x, ease(p)); c.y = Math.sin(p * Math.PI) * 1.9; act(c, 'leap', { p }, dt, 24); puff(c.x, c.y + 1.2, c.z + .3, Math.random() < dt * 60 ? 1 : 0, GLOW, .4, .13, .35); }
      else { c.y = 0; c.z += dt * 6; act(c, 'chase', {}, dt, 16); }
    } else {
      const hx = HOME[i][0] + rab.x * (i === 2 ? .85 : .42) + Math.sin(G.t * 1.3 + i * 2) * .16, hz = HOME[i][1] - G.gap + Math.sin(G.t * 2.1 + i) * .24; c.x = near(c.x, hx, 3.6, dt); c.z = near(c.z, hz, 2.6, dt);
      let h = 0; for (const q of obs) if (q.kind === 'log') { const d = q.o.position.z - c.z; if (Math.abs(q.o.position.x - c.x) < q.w + .8 && Math.abs(d) < 3.6) h = Math.max(h, Math.cos(d / 3.6 * 1.57) * 1.05); }
      const was = c.y; c.y = near(c.y, h, 17, dt); if (c.y > .3) act(c, 'air', { v: clamp((c.y - was) / Math.max(dt, 1e-4) / 5, -1, 1) }, dt, 14); else act(c, 'chase', { lean: .36 + fast * .16 }, dt);
      const f = Math.floor(c.ph * 2); if (f !== c.beat) { c.beat = f; if (c.y < .1) { puff(c.x, .1, c.z + .5, 3, DUST, 1.8, .4); if (run) G.shake = Math.max(G.shake, G.danger > 0 ? .075 : .03); } }
    }
    if (!caught) yaw = toward(c, rab.x, rab.z - (c.z < 1 ? 1.2 : 0), .42); c.yaw += (yaw - c.yaw) * (1 - Math.exp(-14 * dt)); place(c, c.yaw);
    gaze(c, prey.set(rab.x, rab.y + (low ? .45 : .85), rab.z), dt);
  });
  if (Math.random() < dt * 7) puff(rand(-5, 5), rand(1, 5), -26, 1, LEAF, 1.6, .1, 2.4);

  // 화면: 앞에서 마주 보기(1) ↔ 뒤에서 따라가기(0). 빠를수록 넓어지고 낮아진다
  G.view = clamp(G.view + (run ? -dt / 1.05 : dt / 1.1), 0, 1); const v = ease(G.view), th = v * (Math.PI - .2), tall = cam.aspect < 1;
  const fr = tall ? 5 : 4.4, rr = lerp(7.8 - fast * .5, fr, v) - Math.sin(v * 3.14) * 1.6, h = lerp(4.75 - fast * .55 - (low ? .35 : 0), caught ? 2.1 : 1.95, v) + Math.sin(v * 3.14) * .5; G.camH = near(G.camH ?? h, h, 9, dt); const cx = lerp(rab.x * .55, caught ? rab.x : 0, v);
  G.shake = Math.max(0, G.shake - dt); const q = still ? 0 : G.shake * .55;
  cam.position.set(cx + Math.sin(th) * rr + rand(-q, q), G.camH + rand(-q, q), Math.cos(th) * rr);
  cam.lookAt(cx, lerp(.8, caught ? .8 : tall ? .8 : .55, v), lerp(-4.6, 1.2, v)); G.roll = near(G.roll, still ? 0 : clamp(-vx * .006, -.05, .05) * (1 - v), 8, dt); cam.rotateZ(G.roll);
  G.fov = near(G.fov, still ? 0 : run ? 3 + fast * 11 + (G.slide > 0 ? 5 : 0) - (G.hold > 0 ? 5 : 0) : 0, 5, real); cam.fov = (tall ? 62 : 48) + G.fov * (1 - v); cam.updateProjectionMatrix();
  backdrop();
  if (caught) { U.uDim.value = near(U.uDim.value, G.end > .9 ? .66 : 0, 2.2, dt); if (G.end > 1.9 && $('over').hidden && $('card').hidden) { $('res').textContent = Math.floor(G.dist) + 'm'; $('praise').textContent = praise(Math.floor(G.dist)); $('over').hidden = false; $('dist').hidden = true; } }
  sky.move(dt, G.frozen ? 0 : G.sp, R.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)), still); fx.update(dt, G.sp, run ? .25 + fast * .75 : 0, cam); wet.step(dt, rab, G.sp, run); particles(dt, G.sp); expose(dt);
}

// ---------- 처음 하는 사람을 위한 연습 ----------
const touch = matchMedia('(pointer:coarse)').matches;
const LESSON = [
  { want: 'side', at: -5.2, text: touch ? '옆으로 밀어 피하기' : '좌우 방향키로 피하기', sub: '바위는 뛰어넘을 수 없습니다.', make: () => put('rock', G.lane, 0, -36), need: q => Math.abs(G.lane * LANE - q.o.position.x) < .9 },
  { want: 'jump', at: -3.9, text: touch ? '위로 밀어 뛰어넘기' : '위 방향키로 뛰어넘기', sub: '길을 막은 통나무는 뛰어넘습니다.', make: () => put('log', 0, 3, -36), need: () => rab.y < .05 },
  { want: 'slide', at: -4.4, text: touch ? '꾹 눌러 미끄러지기' : '아래 방향키로 미끄러지기', sub: '높이 걸린 나무는 밑으로 지나갑니다.', make: () => put('beam', 0, 0, -36), need: () => !(G.slide > 0) },
  { want: 'side', text: touch ? '옆으로 밀어 벗어나기' : '좌우 방향키로 벗어나기', sub: '노란 원이 생기면 그 자리로 덮칩니다.', make: () => { const a = { c: pack[2], x: G.lane * LANE, t: 0, lead: 1.25 }; attacks.push(a); return a; }, need: a => Math.abs(G.lane * LANE - a.x) < .9 }
];
function say(l) { $('tutT').textContent = l ? l.text : ''; $('tutS').textContent = l ? l.sub : ''; $('tut').dataset.want = l && l.want || ''; }
function lesson(dt) {
  const u = G.tut, l = LESSON[u.i]; G.frozen = false;
  if (u.wait > 0) { u.wait -= dt; if (u.wait > 0) return; if (u.i >= LESSON.length) return finish(); if (u.i < 0) u.i = 0; u.fail = 0; u.q = LESSON[u.i].make(); say(LESSON[u.i]); return; }
  const q = u.q, z = q.o?.position.z, done = q.o ? z > 1.4 || q.gone : !attacks.includes(q);
  if (done) { if (u.fail) { u.wait = 1; say({ text: '한 번 더 해 보겠습니다', sub: '' }); return; } sfx('good', .9); u.i++; if (u.i < LESSON.length) { u.wait = .55; say(null); } else { u.wait = 2.4; say({ text: '이제 진짜로 도망치세요', sub: '부딪히면 바짝 따라붙고, 또 부딪히면 붙잡힙니다.' }); } return; }
  G.frozen = l.need(q) && (q.o ? z > l.at && z < -.6 : q.t > .5 && !q.hit);
}
function finish() { G.tut = null; G.frozen = false; $('tut').hidden = true; $('dist').hidden = false; for (const q of obs) scene.remove(q.o); obs = []; attacks = []; calmSpots(); Object.assign(G, { dist: 0, rows: 0, next: 0, danger: 0, slow: 0 }); try { localStorage.setItem('rabbit-chase-lesson', '1'); } catch { } $('learn').hidden = false; }
const learned = () => { try { return localStorage.getItem('rabbit-chase-lesson') === '1'; } catch { return false; } };

// ---------- 조작 ----------
// 마지막에 닿은 손가락만 따라간다. 한 번 민 뒤 떼지 않아도 방향을 꺾으면 새 동작으로 받는다
let tp = null;
function swipe(e, min) {
  const x = e.clientX - tp.x, y = e.clientY - tp.y, w = Math.abs(x), h = Math.abs(y); if (Math.max(w, h) < min) return;
  const to = h > w * .85 ? (y < 0 ? 'up' : 'down') : x < 0 ? 'left' : 'right'; tp.x = e.clientX; tp.y = e.clientY;      // 비스듬하면 위아래로 본다
  if (to === tp.did) return; tp.did = to;
  if (to === 'up') jump(); else if (to !== 'down') { side(to === 'left' ? -1 : 1); if (G.slide > 0) tp.did = null; }
}
addEventListener('pointerdown', e => { if (e.target.closest('button')) return; tp = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), did: null }; });
addEventListener('pointermove', e => { if (tp && e.pointerId === tp.id) { tp.far = Math.hypot(e.clientX - tp.x, e.clientY - tp.y) > 10; swipe(e, tp.did ? 36 : 22); } });
addEventListener('pointerup', e => { if (!tp || e.pointerId !== tp.id) return; if (!tp.did && !G.held && performance.now() - tp.t < 250) swipe(e, 12); tp = null; G.held = false; });      // 짧게 튕긴 것도 받는다
addEventListener('pointercancel', e => { if (tp && e.pointerId === tp.id) { tp = null; G.held = false; } });
addEventListener('contextmenu', e => { if (e.target.id !== 'shot') e.preventDefault(); });
const longTap = () => { if (tp && !tp.did && !G.held && performance.now() - tp.t > (tp.far ? 240 : 130)) slide(); };      // 천천히 밀기 시작한 손가락은 조금 더 기다린다
addEventListener('keydown', e => { if (e.repeat) return; const k = e.key; if (k === 'ArrowLeft') side(-1); else if (k === 'ArrowRight') side(1); else if (k === 'ArrowUp' || (k === ' ' && G.mode === 'run')) { e.preventDefault(); jump(); } else if (k === 'ArrowDown') { e.preventDefault(); slide(); } });
addEventListener('keyup', e => { if (e.key === 'ArrowDown') G.held = false; });
let knows = learned(); $('learn').hidden = !knows;
$('go').onclick = e => { e.target.blur(); play(!knows); knows = true; }; $('again').onclick = e => { e.target.blur(); start(false); }; $('learn').onclick = e => { e.target.blur(); play(true); }; $('skip').onclick = e => { e.target.blur(); if (G.tut) finish(); };
$('tut').classList.toggle('keys', !touch);
mute($('mute')); addEventListener('click', e => { if (e.target.closest('button')) sfx('click', .35); });

// ---------- 기록 공유 ----------
// 카카오톡 안의 브라우저는 게임이 만든 그림을 내려받지 못한다. 기록을 주소에 붙여 바깥 브라우저로 넘기고, 거기서 같은 그림을 다시 만든다
const kakao = /KAKAOTALK/i.test(navigator.userAgent);
let pic = null;
const save = () => { if (kakao) { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.origin + location.pathname + '#' + parseInt(pic.name.match(/\d+/)[0])); return; } const a = document.createElement('a'); a.href = $('shot').src; a.download = pic.name; a.click(); };
async function show() { pic = await shot; URL.revokeObjectURL($('shot').src); $('shot').src = URL.createObjectURL(pic); const can = !!navigator.canShare?.({ files: [pic] }); $('send').hidden = !can; $('press').hidden = !kakao && (can || !touch); $('over').hidden = $('title').hidden = true; $('card').hidden = false; }
$('share').onclick = show;
if (kakao) { $('press').textContent = '브라우저가 열리면 거기서 저장하세요.'; $('save').textContent = '브라우저에서 저장'; }
$('send').onclick = () => navigator.share({ files: [pic] }).catch(e => { if (e.name !== 'AbortError') save(); });
$('save').onclick = save;
$('shut').onclick = () => { $('card').hidden = true; $(G.mode === 'title' ? 'title' : 'over').hidden = false; };

// ---------- 시작 ----------
let last = 0, slowN = 0;
function loop(now) { requestAnimationFrame(loop); const d = (now - last) / 1000; last = now; if (d > .026 && d < .2) { if (++slowN > 90 && ratio > 1) { ratio = Math.max(1, ratio - .35); slowN = 0; size(); } } else slowN = Math.max(0, slowN - 1); longTap(); step(clamp(d, .001, .05)); R.render(scene, cam); }
try {
  wood = forest(scene); sky = weather(scene); sky.set(0); fx = effects(scene, still); wet = sweat(scene);
  [rab, ...pack] = await Promise.all([load('rabbit', 1.45, 0), load('tiger', 1.55, .4), load('bear', 1.55, .4), load('lion', 1.6, .4)]);
  loadSound().catch(() => { }); G.mode = 'title'; $('go').disabled = false; $('go').textContent = '도망치기';
  if (/^#\d{1,5}$/.test(location.hash)) { const m = +location.hash.slice(1); history.replaceState(null, '', location.pathname); G.dist = m; sky.set(m); shot = snap(); G.dist = 0; sky.set(0); show(); }
  if (window.__test) window.game = { G, U, tick: longTap, get sky() { return sky; }, get wood() { return wood; }, cam, T, stage, direct, place, play, film, slide, step, snap, draw: () => R.render(scene, cam), start, side, jump, get rab() { return rab; }, get obs() { return obs; }, get attacks() { return attacks; }, info: R.info }; else requestAnimationFrame(t => { last = t; loop(t); });
} catch (e) { console.error(e); $('go').textContent = '불러오지 못했습니다'; $('msg').textContent = '인터넷 연결을 확인하고 새로고침해 주세요.'; }
