// 시트 비율로 만든 캐릭터를 불러와 관절에 묶는다
import * as T from 'three';
import { charMat, ink } from './look.js';

const raw = (s, A) => new A(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
const ORDER = ['hip', 'chest', 'head', 'armL', 'foreL', 'armR', 'foreR', 'footL', 'footR', 'tail', 'tail2', 'tail3', 'earL', 'tipL', 'earR', 'tipR'];
const UP = { chest: 'hip', head: 'chest', armL: 'chest', foreL: 'armL', armR: 'chest', foreR: 'armR', tail: 'hip', tail2: 'tail', tail3: 'tail2', earL: 'head', tipL: 'earL', earR: 'head', tipR: 'earR' };   // 발은 땅 기준으로 따로 움직인다

export async function loadChar(kind, night = 0) {
  const [d, map] = await Promise.all([import(`./chars/${kind}.js`).then(m => m.default), new T.TextureLoader().loadAsync(new URL(`./chars/${kind}.webp`, import.meta.url).href)]);
  map.colorSpace = T.NoColorSpace; map.anisotropy = 4;
  const g = new T.BufferGeometry(), n = d.n, pos = raw(d.pos, Int16Array), P = new Float32Array(n * 3), nor = raw(d.nor, Int8Array), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), b0 = raw(d.b0, Uint8Array), b1 = raw(d.b1, Uint8Array), w = raw(d.w, Uint8Array);
  for (let i = 0; i < n * 3; i++) P[i] = pos[i] / 30000;
  for (let i = 0; i < n; i++) { si[i * 4] = b0[i]; si[i * 4 + 1] = b1[i]; sw[i * 4] = 1 - w[i] / 255; sw[i * 4 + 1] = w[i] / 255; }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3, true)); g.setAttribute('mixw', new T.BufferAttribute(raw(d.mix, Uint8Array), 3, true));
  g.setAttribute('ext', new T.BufferAttribute(raw(d.ext, Int8Array), 2, true));
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); g.setIndex(new T.BufferAttribute(raw(d.idx, Uint16Array), 1));
  const m = new T.Group(), J = {}; for (const k of ORDER) { J[k] = new T.Bone(); J[k].name = k; J[k].rotation.order = 'YXZ'; }
  for (const k of ORDER) { const p = UP[k], q = d.joints[k], o = p ? d.joints[p] : [0, 0, 0]; J[k].position.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]); J[k].userData.base = J[k].position.clone(); (p ? J[p] : m).add(J[k]); }
  m.updateMatrixWorld(true); const sk = new T.Skeleton(ORDER.map(k => J[k])), mesh = new T.SkinnedMesh(g, charMat(map, d.uv, night, [d.joints.head[0], d.joints.head[1] + .17, d.joints.head[2]])), line = new T.SkinnedMesh(g, ink(.0095, true));
  for (const q of [mesh, line]) { m.add(q); q.bind(sk, new T.Matrix4()); q.frustumCulled = false; }
  // 얼굴 표면의 앞뒤 깊이: 눈을 얼굴 곡면에 딱 붙일 때 쓴다
  const face = []; for (let i = 0; i < n; i++) if ((b0[i] === 2 || (b1[i] === 2 && w[i] > 120)) && nor[i * 3 + 2] > 25) face.push(i);
  const depth = (x, y) => { let top = -9; const near = []; for (const i of face) { const dx = P[i * 3] - x, dy = P[i * 3 + 1] - y, r = dx * dx + dy * dy; if (r < .0022) { near.push([r, P[i * 3 + 2]]); top = Math.max(top, P[i * 3 + 2]); } } let s = 0, z = 0; for (const [r, q] of near) if (q > top - .07) { const k = 1 / (r + 1e-5); s += k; z += k * q; } return z / s; };
  return { m, J, eyes: d.eyes, eye: d.eye, depth, headAt: d.joints.head };
}

// 치켜뜬 눈: 안쪽으로 내려꽂히는 눈꺼풀, 동공 없이 빛나는 눈. 얼굴 곡면을 따라 휜다
export function fierceEyes(c, mats) {
  const [hx, hy, hz] = c.headAt, [ex, ey] = c.eye;
  c.eyes.forEach(([x, y]) => { const s = Math.sign(x), cx = x + s * ex * .35, cy = y + ey * .02;
    const shape = (k, lid) => { const h = new T.Shape(), X = v => s * v * ex * 2.15 * k, Y = v => v * ey * 1.22 * k + lid; h.moveTo(X(-1.12), Y(-.28)); h.quadraticCurveTo(X(-.1), Y(.42), X(1.2), Y(1.12)); h.quadraticCurveTo(X(1.12), Y(-.35), X(.35), Y(-.86)); h.quadraticCurveTo(X(-.5), Y(-1.02), X(-1.12), Y(-.28)); return h; };
    [[shape(1.24, ey * .10), mats[0], .004], [shape(1, 0), mats[1], .0075]].forEach(([h, mat, off]) => {
      let g = new T.ShapeGeometry(h, 14); g = subdivide(g); const p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i); uv.setXY(i, s * u / (ex * 2.15), v / (ey * 1.22)); p.setXYZ(i, cx + u - hx, cy + v - hy, c.depth(cx + u, cy + v) + off - hz); }
      const e = new T.Mesh(g, mat); e.frustumCulled = false; c.J.head.add(e); });
    const halo = new T.Mesh(new T.PlaneGeometry(1, 1), mats[2]); halo.scale.set(.27, .2, 1); halo.position.set(cx - hx, cy - hy, c.depth(cx, cy) + .03 - hz); halo.rotation.y = x * 2; halo.renderOrder = 5; halo.frustumCulled = false; c.J.head.add(halo); });
}
function subdivide(g) {     // 곡면에 붙일 수 있게 삼각형을 잘게 나눈다
  let a = [...g.toNonIndexed().attributes.position.array]; for (let k = 0; k < 2; k++) { const b = []; for (let i = 0; i < a.length; i += 9) { const A = a.slice(i, i + 3), B = a.slice(i + 3, i + 6), C = a.slice(i + 6, i + 9), m = (p, q) => p.map((v, j) => (v + q[j]) / 2), D = m(A, B), E = m(B, C), F = m(C, A); b.push(...A, ...D, ...F, ...D, ...B, ...E, ...F, ...E, ...C, ...D, ...E, ...F); } a = b; }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(a, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(a.length / 3 * 2), 2)); return o;
}
