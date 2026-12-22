// 숲길 조각과 장애물 모양
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd, paint, ink, soft, farMat, brushTex, groundTex, leafTex } from './look.js';
import { shroomsAt } from './zones.js';
import light from './forest/light.js';
import { U, FOG } from './look.js';

export const LEN = 20;
const C = h => new T.Color(h);
const brush = brushTex(), leaf = leafTex(), groundMap = groundTex(); export const maps = { brush, leaf, ground: groundMap };
// 블렌더에서 구운 달빛·음영과 먼 숲 그림
const pic = async (n, wrap) => { const t = await new T.TextureLoader().loadAsync(new URL(`./forest/${n}.webp`, import.meta.url).href); t.colorSpace = T.NoColorSpace; if (wrap) { t.wrapS = T.RepeatWrapping; } t.anisotropy = 4; return t; };
const [sunMap, aoMap, farMap] = await Promise.all([pic('sun'), pic('ao'), pic('far', 1)]), bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const mPaint = paint({ map: brush, bake: 1 }), mLeaf = paint({ map: leaf, leaf: 1, bake: 1 }), mTwig = paint({ map: leaf, leaf: 1 }), mGround = [0, 1, 2].map(i => paint({ map: groundMap, ground: 1, sun: sunMap, ao: aoMap, ch: new T.Vector3(+(i === 0), +(i === 1), +(i === 2)) })), mInk = ink(.035);
const mMist = soft('#6f9fb4', .13, { near: 1 }), mShaft = soft('#8fc4cc', .1, { shaft: 1, add: 1, near: 1 });

const color = (g, f) => { const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3), v = new T.Vector3(), w = new T.Vector3(); for (let i = 0; i < p.count; i++) { const c = f(v.fromBufferAttribute(p, i), w.fromBufferAttribute(n, i)); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
const flat = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
const BARK = C('#4b5f58'), BARKD = C('#3a4d50'), MOSS = C('#4f7355'), ROCK = C('#6f8784'), ROCKD = C('#566c70');

// 뿌리가 벌어진 나무 기둥
export function trunk(R, H, seg = 16, rows = 12) {
  const g = new T.CylinderGeometry(1, 1, 1, seg, rows, true), p = g.attributes.position, uv = g.attributes.uv, k = 3 + Math.floor(rnd(3)), f = rnd(6), lx = rnd(-.9, .9), lz = rnd(-.6, .6);
  for (let i = 0; i < p.count; i++) { let t = p.getY(i) + .5; t = t * t; const y = t * H, a = Math.atan2(p.getZ(i), p.getX(i)); const fl = Math.exp(-y * .95) * (.35 + 1.5 * Math.pow(.5 + .5 * Math.cos(a * k + f), 2)); const r = R * (1 - t * .3 + fl + .09 * Math.sin(a * 5 + y * .7 + f)); p.setXYZ(i, Math.cos(a) * r + lx * t * 2, y - .15, Math.sin(a) * r + lz * t); uv.setXY(i, uv.getX(i) * Math.max(2, Math.round(R * 3)), y * .22); }
  g.computeVertexNormals(); return color(g.toNonIndexed(), (v, n) => BARK.clone().lerp(BARKD, .5 + .5 * Math.sin(v.y * 1.3 + v.x * 3)).lerp(MOSS, Math.max(0, .75 - v.y * .22) * Math.max(0, n.y + .35)));
}
export function root(x, z, tx, tz, r) {
  const m = new T.Vector3((x + tx) / 2 + rnd(-.4, .4), rnd(.35, .8), (z + tz) / 2 + rnd(-.6, .6));
  const cv = new T.CatmullRomCurve3([new T.Vector3(x, .9, z), m, new T.Vector3(tx, .1, tz), new T.Vector3(tx + (tx - x) * .25, -.3, tz + rnd(-.7, .7))]);
  const g = new T.TubeGeometry(cv, 12, r, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 8) / 12, q = cv.getPointAt(Math.min(1, t)), s = 1.15 - t * .8; p.setXYZ(i, q.x + (p.getX(i) - q.x) * s, q.y + (p.getY(i) - q.y) * s, q.z + (p.getZ(i) - q.z) * s); }
  g.computeVertexNormals(); return color(g.toNonIndexed(), (v, n) => BARK.clone().lerp(MOSS, Math.max(0, n.y) * .7));
}
export function rock(sx, sy, sz, detail = 1) {
  const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, f = rnd(9);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = 1 + .17 * Math.sin(x * 4.1 + f) * Math.cos(z * 3.7 + f) + .1 * Math.sin(y * 6 + f * 2); p.setXYZ(i, x * s * sx, Math.max(-.2, (y * s + .55) * sy), z * s * sz); }
  const h = flat(g); const u = h.attributes.uv, q = h.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, (q.getX(i) + q.getZ(i)) * .3, q.getY(i) * .3);
  return color(h, (v, n) => ROCK.clone().lerp(ROCKD, .5 + .5 * Math.sin(v.x * 5 + v.z * 4)).lerp(MOSS, Math.max(0, n.y - .45) * 1.1));
}
function card(cell, w, h, col, n) {
  const g = new T.PlaneGeometry(w, h).toNonIndexed(), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (cell % 2 + .01 + u.getX(i) * .98) / 2, ((cell < 2 ? 1 : 0) + .01 + u.getY(i) * .98) / 2);
  const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, n.x, n.y, n.z); return color(g, () => col);
}
const LEAFC = ['#2a5a58', '#2f6658', '#24505a', '#3a7360'].map(C);
const leafCol = () => LEAFC[Math.floor(rnd(4))].clone().multiplyScalar(rnd(.75, 1.15));

export function clump(out, x, y, z, s, n) { for (let i = 0; i < n; i++) { const d = new T.Vector3(rnd(-1, 1), rnd(-.55, .55), rnd(-1, 1)); const g = card(0, s * rnd(1.3, 2), s * rnd(1.1, 1.6), leafCol(), d.clone().add(new T.Vector3(0, .4, 0)).normalize()); g.rotateZ(rnd(-.6, .6)); g.rotateY(rnd(-.8, .8)); g.translate(x + d.x * s, y + d.y * s, z + d.z * s); out.push(g); } }
export function plant(out, cell, x, y, z, s, k = 1) { for (let i = 0; i < 2; i++) { const g = card(cell, s, s * k, leafCol().multiplyScalar(1.12), new T.Vector3(-.3, .9, -.1).normalize()); g.translate(0, s * k * .47, 0); g.rotateY(i * 1.3 + rnd(-.4, .4)); g.translate(x, y, z); out.push(g); } }

export const bank = (x, z) => { const a = Math.max(0, Math.abs(x) - 4); return a * .16 + Math.min(1, a) * .18 * Math.sin(z * Math.PI / 5 + x); };

function variant() {
  const s = [], l = [], sides = [-1, 1];
  const ground = new T.PlaneGeometry(64, LEN, 40, 10); ground.rotateX(-Math.PI / 2); { const p = ground.attributes.position, u = ground.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, bank(x, z)); const a = Math.abs(x), f = a <= 9.6 ? a : 9.6 - Math.abs((a - 9.6) % 9.6 - 4.8) * -1 - 4.8; u.setXY(i, Math.sign(x) * f / 20 + .5, -z / 20 + .5); } color(ground, v => C('#ffffff').multiplyScalar(Math.max(.45, 1 - Math.max(0, Math.abs(v.x) - 3.2) * .07))); }
  for (const d of sides) {
    let z = -LEN / 2 + rnd(2, 4);
    while (z < LEN / 2 - 1) { const R = rnd(.55, 1.05), x = d * (5.4 + R + rnd(0, 1.7)); const t = trunk(R, 66, 16, 17); t.translate(x, bank(x, z), z); s.push(t);
      for (let i = 0; i < 2; i++) s.push(root(x - d * R * .7, z, d * rnd(3.5, 4.4), z + rnd(-2.6, 2.6), rnd(.16, .27)));
      clump(l, x - d * rnd(.4, 1.6), rnd(6.4, 8.6), z, rnd(1.4, 2), 9); z += rnd(6.5, 9.5); }
    for (let i = 0; i < 7; i++) { const x = d * rnd(10, 25), zz = -LEN / 2 + (i + rnd()) * LEN / 7, t = trunk(rnd(.5, 1.1), 66, 9, 11); t.translate(x, bank(x, zz), zz); s.push(t); }
    for (let i = 0; i < 4; i++) { const x = d * rnd(3.9, 6.4), zz = rnd(-LEN / 2, LEN / 2), k = rnd(.3, .85), r = rock(k * rnd(1, 1.5), k, k); r.rotateY(rnd(6)); r.translate(x, bank(x, zz), zz); s.push(r); }
    for (let i = 0; i < 17; i++) { const x = d * rnd(3.2, 7.5), zz = rnd(-LEN / 2, LEN / 2); plant(l, i % 3 ? 2 : 1, x, bank(x, zz) - .05, zz, rnd(.55, 1.25), i % 3 ? .75 : .85); }
    for (let i = 0; i < 6; i++) { const x = d * rnd(8, 15), zz = rnd(-LEN / 2, LEN / 2); clump(l, x, bank(x, zz) + .7, zz, rnd(.9, 1.5), 4); }
    for (let i = 0; i < 4; i++) clump(l, d * rnd(5, 11), rnd(8, 11.5), rnd(-LEN / 2, LEN / 2), rnd(1.6, 2.4), 6);
    for (let i = 0; i < 2; i++) { const g = card(3, 2.6, 3.4, leafCol(), new T.Vector3(-.3, .5, .4)); g.translate(d * rnd(4, 5.6), rnd(6.2, 7.6), rnd(-LEN / 2, LEN / 2)); l.push(g); }
  }
  for (const d of sides) {       // 촘촘한 풀숲, 높은 잎, 먼 나무
    for (let i = 0; i < 46; i++) { const x = d * rnd(3.1, 9.5), z = rnd(-LEN / 2, LEN / 2); plant(l, i % 3 ? 2 : 1, x, bank(x, z) - .05, z, rnd(.35, .95), i % 3 ? .8 : .85); }
    for (let i = 0; i < 18; i++) { const x = d * rnd(6.5, 17), z = rnd(-LEN / 2, LEN / 2); clump(l, x, bank(x, z) + .45, z, rnd(.7, 1.3), 6); }
    for (let i = 0; i < 14; i++) clump(l, d * rnd(6, 20), rnd(8, 17), rnd(-LEN / 2, LEN / 2), rnd(1.7, 2.9), 8);
    for (let i = 0; i < 9; i++) { const x = d * rnd(14, 32), z = rnd(-LEN / 2, LEN / 2), t = trunk(rnd(.45, 1), 66, 8, 8); t.translate(x, bank(x, z), z); s.push(t); }
    for (let i = 0; i < 8; i++) { const x = d * rnd(3.3, 8), z = rnd(-LEN / 2, LEN / 2), k = rnd(.1, .3), r = rock(k * rnd(1, 1.6), k, k); r.translate(x, bank(x, z), z); s.push(r); }
  }
  return [mergeGeometries(s.map(g => { for (const k in g.attributes) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); return g; })), mergeGeometries(l), ground];
}

// 안개 숲의 빛나는 버섯
const mShroom = new T.ShaderMaterial({ uniforms: { ...U }, vertexShader: 'uniform vec2 uBend; attribute vec3 color; varying vec3 vC,vN,vW; void main(){ vC=color; vN=normal; vec4 w=modelMatrix*vec4(position,1.); float d=w.z*w.z; w.x+=uBend.x*d; w.y-=uBend.y*d; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform float uTime; uniform vec3 uL; varying vec3 vC,vN,vW; ${FOG} void main(){ float a=smoothstep(-.2,.6,dot(normalize(vN),uL)), under=smoothstep(.1,-.6,vN.y), e=.8+.2*sin(uTime*1.4+vW.x*3.); vec3 c=vC*mix(.55,1.,a)+vec3(.30,.85,.62)*under*e*step(.5,vC.g); gl_FragColor=vec4(fogit(c,vW),1.); }` });
const shrooms = [0, 1, 2].map(() => { const out = []; for (const d of [-1, 1]) for (let i = 0; i < 7; i++) { const x = d * (3.4 + Math.random() * 3.4), z = (Math.random() - .5) * LEN, n = 1 + Math.floor(Math.random() * 3); for (let j = 0; j < n; j++) { const k = (j ? .35 : .8) * (.55 + Math.random() * .75), px = x + (j ? (Math.random() - .5) * .9 : 0), pz = z + (j ? (Math.random() - .5) * .9 : 0), y = bank(px, pz) - .05;
  const cap = new T.LatheGeometry([[0, .62], [.22, .58], [.42, .42], [.52, .22], [.5, .12], [.3, .16], [.1, .2]].map(p => new T.Vector2(p[0] * k, p[1] * k)), 14), stem = new T.CylinderGeometry(.085 * k, .13 * k, .75 * k, 8); cap.translate(px, y + .62 * k, pz); stem.translate(px, y + .37 * k, pz);
  for (const [g, a] of [[cap, () => C('#5fd6ae')], [stem, () => C('#7f9a86').multiplyScalar(.8)]]) { const q = color(g.toNonIndexed(), a); out.push(q); } } } return mergeGeometries(out); });

export function forest(scene, count = 9) {
  const vars = [0, 1, 2].map(variant), segs = [];
  vars.forEach(([s, l], v) => { const a = bytes(light.s[v]), b = bytes(light.l[v]), n = s.attributes.position.count, m = l.attributes.position.count, x = new Uint8Array(n * 2), y = new Uint8Array(m * 2); for (let i = 0; i < n; i++) { x[i * 2] = (a[i] >> 4) * 17; x[i * 2 + 1] = (a[i] & 15) * 17; } for (let i = 0; i < m; i++) { y[i * 2] = b[Math.floor(i / 6)]; y[i * 2 + 1] = 255; } s.setAttribute('bk', new T.BufferAttribute(x, 2, true)); l.setAttribute('bk', new T.BufferAttribute(y, 2, true)); });
  const mist = new T.PlaneGeometry(1, 1), shaft = new T.PlaneGeometry(1, 1);
  for (let i = 0; i < count; i++) {
    const [s, l, g] = vars[i % 3], o = new T.Group(); o.shroom = new T.Mesh(shrooms[i % 3], mShroom); o.shroom.visible = false; o.add(o.shroom); o.add(new T.Mesh(g, mGround[i % 3]), new T.Mesh(s, mPaint), new T.Mesh(l, mLeaf));
    for (const d of [-1, 1]) { const m = new T.Mesh(mist, mMist); m.scale.set(15, 3.4, 1); m.position.set(d * rnd(6, 9), 1, rnd(-8, 8)); m.renderOrder = 3; o.add(m); }
    const b = new T.Mesh(shaft, mShaft); b.scale.set(2.6, 15, 1); b.position.set(rnd(-3.5, 1), 5.5, rnd(-7, 7)); b.rotation.z = -.42; b.renderOrder = 4; o.add(b);
    o.traverse(m => m.frustumCulled = false); o.position.z = 35 - i * LEN; scene.add(o); segs.push(o);
  }
  const back = new T.Mesh(new T.CylinderGeometry(120, 120, 120, 40, 1, true), farMat(farMap)); back.renderOrder = -1;  back.position.y = 31; scene.add(back);
  const show = o => { o.visible = o.position.z > -112; };      // 안개에 묻히는 먼 조각은 그리지 않는다
  return { segs, back, vars, move(d, far) { for (const o of segs) { o.position.z += d; if (o.position.z > 45) { o.position.z -= LEN * count; o.shroom.visible = shroomsAt(far + 95); } show(o); } }, reset() { for (const o of segs) o.shroom.visible = false; }, at(d) { segs.forEach((o, i) => { const z = (35 - i * LEN + d - 45) % (LEN * count); o.position.z = 45 + (z > 0 ? z - LEN * count : z); show(o); }); } };
}

// 장애물: 바위(옆으로 피하기), 통나무(뛰어넘기)
const rocks = [0, 1, 2].map(() => rock(.78, .98, .7)), logs = [1, 2, 3].map(n => {
  const L = n * 1.5 + .3, g = new T.CylinderGeometry(.36, .4, L, 14, 10, false); g.rotateZ(Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) * (1 + .07 * Math.sin(x * 4)) + .36); }
  g.computeVertexNormals(); const h = g.toNonIndexed(), u = h.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, h.attributes.position.getX(i) * .35);
  return color(h, (v, nn) => Math.abs(nn.x) > .8 ? C('#c3b98f') : C('#8a7b5f').lerp(MOSS, Math.max(0, nn.y - .3) * 1.1));
});
// 머리 위를 가로막은 나무: 밑으로 미끄러져 지나간다
const beam = (() => {
  const s = [], l = [], g = new T.CylinderGeometry(.5, .62, 11, 16, 22, false); g.rotateZ(Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) * (1 + .06 * Math.sin(x * 3)) + 1.86 + x * .035); p.setZ(i, p.getZ(i) * (1 + .06 * Math.cos(x * 2.3))); }
  g.computeVertexNormals(); const h = g.toNonIndexed(), u = h.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 3, h.attributes.position.getX(i) * .3); s.push(color(h, (v, n) => C('#948261').lerp(MOSS, Math.max(0, n.y - .2) * 1.1)));
  for (const [x, a, L] of [[-2.7, .35, 1.3], [-.9, -.25, 1.6], [.8, .3, 1.35], [2.5, -.4, 1.5]]) { const b = new T.CylinderGeometry(.07, .17, L, 7, 3).toNonIndexed(); b.rotateZ(a); b.translate(x - Math.sin(a) * L * .5, 2.2 + L * .45, 0); s.push(color(b, () => BARK.clone())); clump(l, x - Math.sin(a) * L, 2.35 + L * .8, 0, .62, 4); }
  for (const d of [-1, 1]) { const r = rock(1.05, 1.0, .95); r.translate(d * 4.15, .1, 0); s.push(r); }
  return [mergeGeometries(s), mergeGeometries(l)];
})();
export const chunkMat = paint({ map: brush });
export const chunkGeo = (w) => { const g = w ? new T.CylinderGeometry(.13, .17, .62, 6).toNonIndexed() : new T.DodecahedronGeometry(.24, 0); return color(flat(g), (v, n) => (w ? C(Math.abs(n.y) > .9 ? '#8d8060' : '#5d5344') : ROCK.clone()).lerp(MOSS, Math.max(0, n.y - .6))); };

export function obstacle(kind, n = 0) {
  if (kind === 'beam') { const o = new T.Group(), sh = new T.Mesh(blob, mShadow); sh.rotation.x = -Math.PI / 2; sh.position.y = .03; sh.scale.set(10, 1.7, 1); sh.renderOrder = 1; o.add(sh, new T.Mesh(beam[0], mBright), new T.Mesh(beam[0], mInk), new T.Mesh(beam[1], mTwig)); o.traverse(q => q.frustumCulled = false); return o; }
  const g = kind === 'rock' ? rocks[Math.floor(Math.random() * 3)] : logs[n - 1], o = new T.Group(), m = new T.Mesh(g, mBright), k = new T.Mesh(g, mInk);
  const sh = new T.Mesh(blob, mShadow); sh.rotation.x = -Math.PI / 2; sh.position.y = .03; sh.scale.set(kind === 'rock' ? 2.3 : n * 1.5 + .9, kind === 'rock' ? 1.9 : 1.3, 1); sh.renderOrder = 1; o.add(sh, m, k); if (kind === 'rock') { m.rotation.y = k.rotation.y = Math.random() * 6; }
  o.traverse(q => q.frustumCulled = false); return o;
}
const mBright = paint({ map: brush });
export const blob = new T.PlaneGeometry(1, 1), mShadow = soft('#0a1f2b', .62, { hard: .75 });
