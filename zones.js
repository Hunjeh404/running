// 달린 거리에 따라 숲의 분위기가 바뀐다. 구역 사이는 긴 거리에 걸쳐 서서히 섞인다
import * as T from 'three';
import { U } from './look.js';

const c = (...a) => a;
// dark 어두운 안개, back/front 길 끝의 빛(뒤·앞), core 빛의 중심, mist 바닥 안개, thick 안개 짙기, shade/lit 그늘·달빛 색, leaf 잎 색과 섞는 정도, soil 땅 색과 정도, snow 눈 쌓임
// drop 떠다니는 것: 색, 크기, 떨어지는 빠르기, 옆바람, 깜빡임, 양 / shroom 버섯 / storm 번개
const ZONES = [
  { at: 0, dark: c(.045, .115, .17), back: c(.18, .37, .58), front: c(.21, .43, .66), core: c(.14, .20, .20), mist: c(.27, .46, .58), thick: 1, shade: c(1, 1, 1), lit: c(1, 1, 1), leaf: c(.2, .4, .35, 0), soil: c(.2, .3, .3, 0), snow: 0, drop: c(.70, .86, .80, .05, -.25, .5, 0, .35), shroom: 0, storm: 0 },
  { at: 350, dark: c(.035, .125, .115), back: c(.20, .50, .38), front: c(.22, .52, .42), core: c(.22, .26, .12), mist: c(.34, .58, .47), thick: 2.1, shade: c(.92, 1.10, .92), lit: c(.95, 1.06, .90), leaf: c(.24, .52, .26, .45), soil: c(.22, .42, .26, .25), snow: 0, drop: c(.85, 1, .45, .085, .22, .3, 1, .9), shroom: 1, storm: 0 },
  { at: 800, dark: c(.125, .055, .075), back: c(.66, .29, .17), front: c(.62, .27, .18), core: c(.34, .24, .08), mist: c(.55, .31, .27), thick: 1.15, shade: c(1.12, .84, .86), lit: c(1.16, .98, .82), leaf: c(.74, .27, .12, .86), soil: c(.52, .25, .17, .38), snow: 0, drop: c(.98, .45, .16, .11, -1.1, 1.6, 0, 1), shroom: 0, storm: 0 },
  { at: 1350, dark: c(.17, .215, .315), back: c(.66, .66, .80), front: c(.62, .64, .80), core: c(.26, .19, .15), mist: c(.68, .74, .86), thick: 1.7, shade: c(1.10, 1.10, 1.20), lit: c(1.06, 1.04, 1.06), leaf: c(.46, .56, .62, .62), soil: c(.60, .68, .78, .30), snow: 1, drop: c(1, 1, 1, .085, -2.2, 1.1, 0, 1), shroom: 0, storm: 0 },
  { at: 2000, dark: c(.070, .045, .135), back: c(.40, .24, .66), front: c(.42, .26, .68), core: c(.20, .12, .26), mist: c(.42, .34, .62), thick: 1.2, shade: c(.92, .80, 1.12), lit: c(1.02, .94, 1.16), leaf: c(.34, .27, .52, .62), soil: c(.34, .30, .50, .30), snow: 0, drop: c(.78, .74, 1, .05, -9, 3.4, 0, 1), shroom: 0, storm: 1 }
];
const END = 2700, BLEND = 170, KEYS = ['dark', 'back', 'front', 'core', 'mist', 'shade', 'lit'];
const Z = { uDark: U.uDark, uBack: U.uBack, uFront: U.uFront, uCore: U.uCore, uMist: U.uMist, uShade: U.uShade, uLit: U.uLit };

export const place = d => { const p = d % END; let i = ZONES.length - 1; while (ZONES[i].at > p) i--; const j = (i + 1) % ZONES.length, end = ZONES[j].at || END, t = Math.max(0, Math.min(1, (p - (end - BLEND)) / BLEND)); return [i, j, t * t * (3 - 2 * t)]; };
export const shroomsAt = d => { const [i, j, t] = place(d); return ZONES[t > .5 ? j : i].shroom > 0; };      // 안개 속에서 새로 나타나는 조각이 쓸 물음

export function weather(scene) {
  const N = 230, g = new T.BufferGeometry(), a = new Float32Array(N * 3), s = new Float32Array(N); for (let i = 0; i < N; i++) { a.set([Math.random(), Math.random(), Math.random()], i * 3); s[i] = Math.random(); }
  g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('s', new T.BufferAttribute(s, 1));
  const w = { uC: { value: new T.Vector3(1, 1, 1) }, uP: { value: new T.Vector4() }, uAmt: { value: 0 }, uGo: { value: new T.Vector3() }, uH: { value: 1 } };
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, ...w },
    vertexShader: `attribute float s; uniform vec2 uBend; uniform vec4 uP; uniform vec3 uGo; uniform float uTime,uAmt,uH; varying float vA,vS;
      void main(){ vec3 q=fract(position+vec3(uGo.x,uGo.y,uGo.z)*vec3(.7+.6*s,.7+.6*s,1.)); vec4 w=vec4(q.x*17.-8.5+sin(uTime*1.3+s*40.)*.3,q.y*9.+.1,q.z*40.-33.,1.); float d=w.z*w.z; w.x+=uBend.x*d; w.y-=uBend.y*d; vec4 e=viewMatrix*w; gl_Position=projectionMatrix*e; gl_PointSize=max(1.5,uP.x*(.6+.9*s)*uH/-e.z);
      vS=s; vA=step(s,uAmt)*mix(1.,pow(.5+.5*sin(uTime*(1.6+s*2.)+s*60.),3.),uP.w)*smoothstep(.6,2.2,-e.z)*smoothstep(0.,.08,q.y)*smoothstep(1.,.9,q.y)*smoothstep(0.,.15,q.z); }`,
    fragmentShader: `uniform vec3 uC; uniform vec4 uP; uniform float uDim; varying float vA,vS; void main(){ vec2 p=gl_PointCoord-.5; float r=length(p*vec2(1.+uP.y*.8,1.))*2.; float a=mix(smoothstep(1.,.72,r),exp(-r*r*5.)*1.3,uP.w); if(a<.02) discard; gl_FragColor=vec4(uC*(.85+.3*vS)*(1.-uDim),a*vA*.9); }` }));
  m.frustumCulled = false; m.renderOrder = 6; scene.add(m);

  const mix = (a, b, t) => a + (b - a) * t, now = {}; let bolt = 0, next = 4;
  return {
    set(d) { const [i, j, t] = place(d), A = ZONES[i], B = ZONES[j]; KEYS.forEach((k, n) => { const u = Object.values(Z)[n].value; u.set(mix(A[k][0], B[k][0], t), mix(A[k][1], B[k][1], t), mix(A[k][2], B[k][2], t)); }); U.uThick.value = mix(A.thick, B.thick, t); U.uSnow.value = mix(A.snow, B.snow, t); U.uLeaf.value.set(...A.leaf.map((v, k) => mix(v, B.leaf[k], t))); U.uSoil.value.set(...A.soil.map((v, k) => mix(v, B.soil[k], t)));
      const p = A.drop.map((v, k) => mix(v, B.drop[k], t)); w.uC.value.set(p[0], p[1], p[2]); w.uP.value.set(p[3], A.at === 800 || B.at === 800 ? 1 : 0, 0, p[6]); now.fall = p[4]; now.side = p[5]; now.storm = mix(A.storm, B.storm, t); w.uAmt.value = p[7] * (1 - .75 * Math.sin(t * Math.PI)); },
    move(dt, sp, height, calm) { const g = w.uGo.value; g.x = (g.x + now.side * dt / 17) % 1000; g.y = (g.y + now.fall * dt / 9) % 1000; g.z = (g.z + sp * dt / 40) % 1000; w.uH.value = height;
      bolt = Math.max(0, bolt - dt * 2.6); if (now.storm > .6 && !calm) { next -= dt; if (next < 0) { bolt = 1; next = 5 + Math.random() * 6; } } U.uBolt.value = bolt * bolt * .55; }
  };
}
