// 박진감: 집중선, 바람 줄기, 파편, 발톱 자국, 충격파, 번쩍임
import * as T from 'three';
import { U, soft } from './look.js';
import { chunkGeo, chunkMat, blob } from './forest.js';

export function effects(scene, calm) {
  // 화면 전체에 덮는 집중선 + 번쩍임 + 위험할 때 붉은 가장자리
  const over = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uTime: U.uTime, uDim: U.uDim, uLine: { value: 0 }, uFlash: { value: 0 }, uRed: { value: 0 }, uAsp: { value: 1 }, uC: { value: new T.Vector2(0, .1) } },
    vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform float uTime,uLine,uFlash,uRed,uAsp,uDim; uniform vec2 uC; varying vec2 p; float h(float n){ return fract(sin(n*91.7)*4375.5); }
      void main(){ vec2 q=(p-uC)*vec2(min(uAsp,1.)*.8+.35,1.); float r=length(q), a=atan(q.y,q.x)/6.2832+.5, fr=floor(uTime*18.), s=0.;
        for(int i=0;i<2;i++){ float N=i==0?70.:120., c=a*N+h(fr+float(i)*7.)*N, id=floor(c), k=h(id+fr*3.1); float w=abs(fract(c)-.5)*2., st=mix(.95,.42,uLine)+h(id*1.7+fr)*.45; s=max(s,step(.62,k)*smoothstep(.55+.4*k,0.,w*(1.6-r*.5))*smoothstep(st,st+.45,r)); }
        float e=smoothstep(.55,1.45,length(p)); vec4 o=vec4(.86,.95,1.,s*min(1.,uLine)*.55);
        float red=e*uRed*(.55+.25*sin(uTime*9.)); o=mix(o,vec4(.62,.09,.05,1.),red*(1.-o.a)*.0+0.); o.rgb=mix(vec3(.62,.09,.05),o.rgb,o.a/(o.a+red+.001)); o.a=max(o.a,red*.6);
        o=mix(o,vec4(1.,.97,.86,1.),uFlash); o.a*=1.-uDim; gl_FragColor=o; }` }));
  over.frustumCulled = false; over.renderOrder = 20; scene.add(over); const O = over.material.uniforms;

  // 옆을 스치는 바람 줄기
  const NW = 26, wind = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...U, uA: { value: 0 } },
    vertexShader: 'uniform vec2 uBend; varying vec2 v; void main(){ v=uv; vec4 w=instanceMatrix*vec4(position,1.); float d=w.z*w.z; w.x+=uBend.x*d; w.y-=uBend.y*d; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform float uA,uDim; varying vec2 v; void main(){ gl_FragColor=vec4(.82,.94,1.,smoothstep(0.,.25,v.y)*smoothstep(1.,.5,v.y)*(1.-abs(v.x-.5)*2.)*uA*(1.-uDim)); }' }), NW), W = [], M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), Sc = new T.Vector3(), E = new T.Euler();
  wind.frustumCulled = false; wind.renderOrder = 7; scene.add(wind); for (let i = 0; i < NW; i++) W.push({ z: -Math.random() * 70, x: 0, y: 1, l: 4 });
  const seedW = w => { const s = Math.random() < .5 ? -1 : 1; w.x = s * (1.9 + Math.random() * 3.4); w.y = .3 + Math.random() * 4.6; w.l = 3 + Math.random() * 5; w.r = Math.random() * 3; }; W.forEach(seedW);

  // 돌·나무 파편
  const NC = 44, ch = [0, 1].map(k => { const m = new T.InstancedMesh(chunkGeo(k), chunkMat, NC); m.frustumCulled = false; scene.add(m); return { m, i: 0, p: Array.from({ length: NC }, () => ({ t: 1, y: -9, x: 0, z: 0 })) }; });

  // 발톱 자국과 충격파
  const slashMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, uniforms: { uT: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uT; varying vec2 v; void main(){ float a=0.; for(int i=0;i<3;i++){ vec2 p=v; p.x+=(float(i)-1.)*.42+p.y*.34+(p.y*p.y-.4)*.22; float along=(1.-p.y)*.5, w=.085*sin(3.1416*clamp((p.y+.92)/1.84,0.,1.)); float head=uT*2.6-float(i)*.12; a=max(a,smoothstep(w,w*.35,abs(p.x))*step(abs(p.y),.92)*smoothstep(head,head-.12,along)); } gl_FragColor=vec4(mix(vec3(1.,.82,.36),vec3(1.,1.,.94),a),a*smoothstep(1.,.45,uT)); }' });
  const slash = new T.Mesh(new T.PlaneGeometry(2.7, 2.7), slashMat); slash.visible = false; slash.renderOrder = 9; slash.frustumCulled = false; scene.add(slash);
  const wave = new T.Mesh(blob, soft('#e9f3f0', .8, { hard: 1, ring: .8 })); wave.rotation.x = -Math.PI / 2; wave.visible = false; wave.renderOrder = 2; wave.frustumCulled = false; scene.add(wave);
  const S = { slash: 1, wave: 1, line: 0, burst: 0, flash: 0, red: 0 };

  return {
    traces: [slash, wave],
    burst(v) { S.burst = Math.max(S.burst, v); }, flash(v) { if (!calm) S.flash = Math.max(S.flash, v); }, danger(v) { S.red = v; },
    slash(x, z, flip) { S.slash = 0; slash.position.set(x, 1, z); slash.scale.x = flip; slash.visible = true; },
    wave(x, z, size) { S.wave = 0; S.size = size; wave.position.set(x, .06, z); wave.visible = true; },
    chunks(kind, x, y, z, n, spread, v) { const c = ch[kind]; while (n--) Object.assign(c.p[c.i = (c.i + 1) % NC], { t: 0, x: x + (Math.random() - .5) * spread, y: y + Math.random() * .5, z, vx: (Math.random() - .5) * v * 1.4, vy: 2.5 + Math.random() * v * .75, vz: -Math.random() * v * .9, s: .4 + Math.random() * .8, rx: Math.random() * 6, ry: Math.random() * 6, sx: (Math.random() - .5) * 18 }); },
    update(dt, sp, k, cam) {
      S.burst = Math.max(0, S.burst - dt * 2.2); S.flash = Math.max(0, S.flash - dt * 7); O.uLine.value = calm ? 0 : Math.min(1, k * .72 + S.burst); O.uFlash.value = S.flash * .55; O.uRed.value += (S.red - O.uRed.value) * Math.min(1, dt * 6); O.uAsp.value = cam.aspect;
      wind.material.uniforms.uA.value = calm ? 0 : .12 + k * .5;
      W.forEach((w, i) => { w.z += sp * 1.9 * dt; if (w.z > 9) { w.z = -60 - Math.random() * 20; seedW(w); } M.compose(V.set(w.x, w.y, w.z), Q.setFromEuler(E.set(0, 0, w.r)), Sc.set(.045, 1, w.l * (.6 + k))); wind.setMatrixAt(i, M); }); wind.instanceMatrix.needsUpdate = true;
      for (const c of ch) { c.p.forEach((p, i) => { if (p.t < 1) { p.t += dt / 1.5; p.vy -= 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz + sp) * dt; p.rx += p.sx * dt; if (p.y < .12 && p.vy < 0) { p.y = .12; p.vy *= -.42; p.sx *= .6; p.vx *= .7; } } M.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.rx || 0, p.ry || 0, 0)), Sc.setScalar(p.t < 1 ? p.s * Math.min(1, (1 - p.t) * 4) * Math.max(0, Math.min(1, (5.6 - p.z) / 2)) : 0)); c.m.setMatrixAt(i, M); }); c.m.instanceMatrix.needsUpdate = true; }
      if (S.slash < 1) { S.slash += dt / .34; slashMat.uniforms.uT.value = S.slash; slash.quaternion.copy(cam.quaternion); slash.position.z += sp * dt * .25; } else slash.visible = false;
      if (S.wave < 1) { S.wave += dt / .38; const e = 1 - (1 - S.wave) ** 3; wave.scale.setScalar(.6 + S.size * e); wave.material.uniforms.uA.value = .8 * (1 - S.wave); wave.position.z += sp * dt * .4; } else wave.visible = false;
    }
  };
}
