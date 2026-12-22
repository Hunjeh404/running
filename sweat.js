// 도망치는 토끼가 흩뿌리는 땀방울
import * as T from 'three';
import { U } from './look.js';

export function sweat(scene) {
  const N = 20, D = Array.from({ length: N }, () => ({ t: 1, l: 1, x: 0, y: -9, z: 0, vx: 0, vy: 1, vz: 0, s: 0 })), g = new T.InstancedBufferGeometry(), a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4), b = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3), o = new T.Vector3();
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('a', a); g.setAttribute('b', b); g.instanceCount = N;
  // 날아가는 쪽이 둥글고 뒤가 뾰족한 물방울. 캐릭터와 같은 먹선을 두른다
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uBend: U.uBend, uDim: U.uDim },
    vertexShader: `uniform vec2 uBend; attribute vec4 a; attribute vec3 b; varying vec2 v;
      void main(){ v=position.xy; vec4 w=vec4(a.xyz,1.); float d=w.z*w.z; w.x+=uBend.x*d; w.y-=uBend.y*d; vec4 e=viewMatrix*w; vec3 f=e.xyz-mat3(viewMatrix)*b*.04; vec2 q=normalize(e.xy/-e.z-f.xy/-f.z+vec2(0.,1e-5)); e.xy+=(q*position.y*1.35+vec2(q.y,-q.x)*position.x)*a.w; gl_Position=projectionMatrix*e; }`,
    fragmentShader: `uniform float uDim; varying vec2 v; float drop(vec2 p,float r){ float s=clamp((p.y+.95)/1.33,0.,1.); return p.y>.38?length(p-vec2(0.,.38))-r:abs(p.x)-r*s*s*(3.-2.*s); }
      void main(){ float d=drop(v,.56), w=fwidth(d); float k=smoothstep(w,-w,d); if(k<.01) discard; float body=smoothstep(w,-w,d+.13); vec3 c=mix(vec3(.80,.94,1.),vec3(.42,.72,.93),smoothstep(-.06,.02,v.x-.12+.25*(v.y-.3))); c=mix(c,vec3(1.),smoothstep(.03,-.03,length((v-vec2(-.17,.44))*vec2(1.5,1.))-.17)); gl_FragColor=vec4(mix(vec3(.05,.12,.2),c,body)*(1.-uDim),k); }` }));
  m.frustumCulled = false; m.renderOrder = 7; scene.add(m);
  let i = 0, due = 0; const rand = (p, q) => p + Math.random() * (q - p);
  return {
    step(dt, c, sp, on) {
      if (on) { c.box.updateMatrixWorld(true); o.set(0, .3, 0).applyMatrix4(c.J.head.matrixWorld);
        for (due += dt * 15; due > 1; due--) { const s = i % 2 ? 1 : -1, go = rand(2.4, 4.3), up = rand(.72, 1.2); Object.assign(D[i = (i + 1) % N], { t: 0, l: rand(.4, .66), x: o.x + s * rand(.2, .46), y: o.y + rand(.05, .4), z: o.z + rand(-.1, .2), vx: s * go * Math.cos(up), vy: go * Math.sin(up), vz: rand(.2, .9) + sp * .05, s: rand(.06, .135) }); } }
      D.forEach((p, n) => { if (p.t < 1) { p.t += dt / p.l; p.vy -= 6.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } a.setXYZW(n, p.x, p.y, p.z, p.t < 1 && p.y > 0 ? p.s * Math.min(1, p.t * 9, (1 - p.t) * 5) : 0); b.setXYZ(n, p.vx, p.vy, p.vz); }); a.needsUpdate = b.needsUpdate = true;
    },
    // 공유 그림을 찍는 동안 비워 두었다가 되돌린다
    keep() { const old = D.map(p => ({ ...p })); for (const p of D) p.t = 1; return () => old.forEach((p, n) => Object.assign(D[n], p)); }
  };
}
