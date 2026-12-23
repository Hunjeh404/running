// 화면 느낌: 색, 붓 질감, 셰이더
import * as T from 'three';
T.ColorManagement.enabled = false;               // 색을 화면에 보이는 값 그대로 다룬다

export let seed = 7;
export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const pick = a => a[Math.floor(rnd(a.length))];

export const U = { uBend: { value: new T.Vector2(0, .0011) }, uTime: { value: 0 }, uDim: { value: 0 }, uL: { value: new T.Vector3(-.55, .8, -.25).normalize() },
  // 구역마다 바뀌는 색(zones.js). 처음 값은 오프닝 영상과 같은 달빛 숲
  uDark: { value: new T.Vector3(.045, .115, .17) }, uBack: { value: new T.Vector3(.18, .37, .58) }, uFront: { value: new T.Vector3(.21, .43, .66) }, uCore: { value: new T.Vector3(.14, .20, .20) }, uMist: { value: new T.Vector3(.27, .46, .58) }, uThick: { value: 1 }, uShade: { value: new T.Vector3(1, 1, 1) }, uLit: { value: new T.Vector3(1, 1, 1) }, uLeaf: { value: new T.Vector4() }, uSoil: { value: new T.Vector4() }, uSnow: { value: 0 }, uBolt: { value: 0 }, uDraw: { value: 0 } };

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, ws = T.RepeatWrapping, wt = ws) => { const t = new T.CanvasTexture(c); t.wrapS = ws; t.wrapT = wt; t.anisotropy = 8; return t; };

// 이어 붙는 붓 자국. 명암 경계를 붓처럼 흐트러뜨린다
export function brushTex() {
  const S = 512, [c, g] = canvas(S, S); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  const wrap = f => { for (const x of [-S, 0, S]) for (const y of [-S, 0, S]) { g.save(); g.translate(x, y); f(); g.restore(); } };
  for (let i = 0; i < 620; i++) { const x = rnd(S), y = rnd(S), l = rnd(16, 80), w = rnd(5, 24), v = Math.floor(rnd(40, 215)), k = rnd(-14, 14); g.strokeStyle = `rgba(${v},${v},${v},.4)`; g.lineWidth = w; wrap(() => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + k, y + l / 2, x + k * .3, y + l); g.stroke(); }); }
  for (let i = 0; i < 46; i++) { const x = rnd(S), y = rnd(S), p = [[x, y]]; for (let j = 0; j < 4; j++) p.push([p[j][0] + rnd(-13, 13), p[j][1] + rnd(10, 40)]); g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = rnd(1.2, 3.2); wrap(() => { g.beginPath(); p.forEach((q, j) => j ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); }); }
  return tex(c);
}

// 숲길 바닥 (20m × 20m)
export function groundTex() {
  const S = 2048, m = S / 20, [c, g] = canvas(S, S); g.fillStyle = '#132b2e'; g.fillRect(0, 0, S, S);
  const flake = (x, y, w, h, col, a = 1) => { g.globalAlpha = a; g.fillStyle = col; const n = 9, p = []; for (let i = 0; i < n; i++) { const t = i / n * 6.283; p.push([Math.cos(t) * w * rnd(.7, 1.1), Math.sin(t) * h * rnd(.6, 1.15)]); } for (const o of [-S, 0, S]) { if (y + o < -h * 2 || y + o > S + h * 2) continue; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(x + q[0], y + o + q[1]) : g.moveTo(x + q[0], y + o + q[1])); g.fill(); } g.globalAlpha = 1; };
  for (let i = 0; i < 2600; i++) flake(rnd(S), rnd(S), rnd(14, 70), rnd(8, 30), pick(['#17363a', '#1b403e', '#0f2429', '#224a42', '#13302f', '#2b5548']), .55);
  const half = y => (2.75 + .3 * Math.sin(y / S * 6.283 * 2) + .22 * Math.sin(y / S * 6.283 * 5 + 1)) * m;
  for (let y = 0; y < S; y += 9) { const h = half(y); flake(S / 2 + rnd(-20, 20), y, h * 1.06, 26, '#4f707b'); }
  for (let y = 0; y < S; y += 9) { const h = half(y); flake(S / 2 + rnd(-24, 24), y, h * .97, 20, '#8fadb6'); }
  for (let i = 0; i < 900; i++) { const y = rnd(S), h = half(y); flake(S / 2 + rnd(-h, h) * .9, y, rnd(24, 130), rnd(5, 17), pick(['#9dbac1', '#a9c5ca', '#84a3ae', '#97b5bd', '#b7d0d2']), .6); }
  for (let i = 0; i < 30; i++) { const y = rnd(S), x = S / 2 + rnd(-320, 320); for (let j = 0; j < 10; j++) flake(x + rnd(-130, 130), y + rnd(-60, 60), rnd(30, 95), rnd(10, 32), '#3a5c6d', .42); }   // 나뭇잎 그늘
  for (let i = 0; i < 260; i++) { const y = rnd(S), h = half(y), s = i % 2 ? 1 : -1; flake(S / 2 + s * h * rnd(.93, 1.16), y, rnd(18, 70), rnd(8, 20), pick(['#1a3a3a', '#24504a', '#16302f']), .95); }
  g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const y = rnd(40, S - 40), h = half(y); let x = S / 2 + rnd(-h, h) * .85, yy = y; g.strokeStyle = 'rgba(38,62,74,.55)'; g.lineWidth = rnd(1.5, 3.5); g.beginPath(); g.moveTo(x, yy); for (let j = 0; j < 4; j++) g.lineTo(x += rnd(-34, 34), yy += rnd(-8, 9)); g.stroke(); }
  for (let i = 0; i < 1500; i++) { const y = rnd(20, S - 20), s = i % 2 ? 1 : -1, x = S / 2 + s * (half(y) + rnd(4, 700)); g.strokeStyle = pick(['#2f5d50', '#1f4642', '#3d6f5b']); g.lineWidth = rnd(1.5, 4); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rnd(-6, 6), y - 12, x + rnd(-16, 16), y - rnd(14, 34)); g.stroke(); }
  return tex(c, T.ClampToEdgeWrapping, T.RepeatWrapping);
}

// 잎 그림판: 왼쪽 위 잎덩어리, 오른쪽 위 고사리, 왼쪽 아래 풀, 오른쪽 아래 늘어진 잎
export function leafTex() {
  const S = 1024, H = S / 2, [c, g] = canvas(S, S);
  const leaf = (x, y, l, a, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .45, -l * .34, l, 0); g.quadraticCurveTo(l * .45, l * .3, 0, 0); g.fill(); g.restore(); };
  const tones = ['#4c4c4c', '#6e6e6e', '#8f8f8f', '#b9b9b9', '#e4e4e4'];
  for (let k = 0; k < 5; k++) for (let i = 0; i < 190 - k * 34; i++) { const t = rnd(6.283), r = Math.sqrt(rnd()) * (185 - k * 16); leaf(H / 2 + Math.cos(t) * r * 1.05 - k * 9, H / 2 + Math.sin(t) * r * .8 - k * 13, rnd(26, 50), rnd(6.283), tones[k]); }
  for (let f = 0; f < 9; f++) { const a = -1.57 + (f - 4) * .33, L = rnd(170, 235); for (let j = 0; j < 20; j++) { const t = j / 20, d = t * L, x = H * 1.5 + Math.cos(a) * d * 1.05, y = H - 14 + Math.sin(a) * d * 1.6 * (1 - t * .32), s = (1 - t) * 46 + 9; leaf(x, y, s, a + 1.15, tones[1 + f % 3]); leaf(x, y, s, a - 1.15, tones[2 + f % 3]); } }
  g.lineCap = 'round'; for (let i = 0; i < 95; i++) { const x = rnd(90, H - 90), l = rnd(120, 400), b = (x - H / 2) * rnd(.2, 1); g.strokeStyle = pick(tones); g.lineWidth = rnd(4, 9); g.beginPath(); g.moveTo(x, S - 6); g.quadraticCurveTo(x, S - l * .6, x + b * .8, S - l); g.stroke(); }
  for (let v = 0; v < 8; v++) { const x = H + 50 + v * 58, l = rnd(200, 480); for (let y = 0; y < l; y += 13) leaf(x + Math.sin(y * .02 + v) * 9, H + 8 + y, rnd(20, 34), 1.57 + rnd(-1.2, 1.2), tones[Math.floor(rnd(4))]); }
  return tex(c, T.ClampToEdgeWrapping);
}

export const FOG = `
uniform float uDim;
uniform vec3 uDark,uBack,uFront,uCore,uMist; uniform float uThick,uBolt;
vec3 glow(vec3 d, out float g){ float k=smoothstep(-.35,.35,d.z); g=exp(-pow(d.x*(2.7-.7*k),2.))*exp(-pow((d.y-(.03+.06*k))*(4.2-1.5*k),2.)); float g2=exp(-pow(d.x*6.5,2.))*exp(-pow((d.y-.02)*8.,2.)); return mix(uDark,mix(uBack,uFront,k),g)+uCore*g2*(.55+.35*k)+vec3(.55,.55,.75)*uBolt; }
vec3 grade(vec3 c){ return mix(c,c*c*(3.-2.*min(c,1.)),.28)*(1.-uDim); }
vec3 fogit(vec3 c, vec3 w){ vec3 d=w-cameraPosition; float l=length(d), g; d/=l;           // 블렌더 합성과 같은 안개·빛 공식
  float f=1.-exp(-pow(l*.0195*mix(1.,uThick,.3),1.9)), m=min(.85,exp(-max(w.y+l*l*.0011,0.)*(1.1/mix(1.,uThick,.6)))*smoothstep(9.,45.,l)*.4*uThick);
  c+=c*vec3(.8,.8,1.1)*uBolt; return grade(mix(mix(c,uMist,m),glow(d,g),f)); }`;
const BEND = `uniform vec2 uBend; vec4 bend(vec4 w){ float d=w.z*w.z; w.x+=uBend.x*d; w.y-=uBend.y*d; return w; }`;

// 배경용 붓칠 재질. leaf=잎 카드, flat=바닥 그림
export function paint(o = {}) {
  return new T.ShaderMaterial({
    side: o.leaf ? T.DoubleSide : T.FrontSide, defines: { ...(o.leaf && { LEAF: 1 }), ...(o.ground && { GROUND: 1 }), ...(o.bake && { BAKE: 1 }) },
    uniforms: { ...U, uMap: { value: o.map }, uSun: { value: o.sun }, uAo: { value: o.ao }, uCh: { value: o.ch } },
    vertexShader: `${BEND} attribute vec3 color; uniform float uTime; varying vec3 vC,vN,vW; varying vec2 vUv,vB;
      #ifdef BAKE
      attribute vec2 bk;
      #endif
      void main(){ vUv=uv; vC=color; vB=vec2(1.);
      #ifdef BAKE
        vB=bk;
      #endif
      #ifdef GROUND
        vB=vec2(position.x/32.+.5,.5-position.z/20.);
      #endif
       vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.);
      #ifdef USE_INSTANCING
        w=modelMatrix*instanceMatrix*vec4(position,1.); vN=normalize(mat3(instanceMatrix)*normal);
      #endif
      #ifdef LEAF
        w.x+=sin(uTime*1.7+position.x*2.+position.z)*.05*min(1.5,position.y);
      #endif
      w=bend(w); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D uMap,uSun,uAo; uniform vec3 uL,uCh,uShade,uLit; uniform vec4 uLeaf,uSoil; uniform float uSnow; varying vec3 vC,vN,vW; varying vec2 vUv,vB; ${FOG}
      void main(){ vec3 c; float ao=vB.y;
      #ifdef GROUND
        vec4 t=texture2D(uMap,vUv,2.6);
      #else
        #ifdef LEAF
        vec4 t=texture2D(uMap,vUv);
        #else
        vec4 t=texture2D(uMap,vUv,2.4);
        #endif
      #endif
      #ifdef GROUND
        float L=mix(dot(texture2D(uSun,vB).rgb,uCh),.55,smoothstep(.44,.5,abs(vB.x-.5))); ao=mix(dot(texture2D(uAo,vB).rgb,uCh),.8,smoothstep(.44,.5,abs(vB.x-.5)));
        vec3 q=mix(t.rgb,uSoil.rgb*(.35+1.5*dot(t.rgb,vec3(.3,.5,.2))),uSoil.a);
        q=mix(q,vec3(.80,.87,.95)*(.72+.38*t.r),uSnow*smoothstep(.02,.42,vB.x*0.+abs(vW.x)*.10+(t.g-.35)*.55));
        c=q*vC*mix(vec3(.50,.61,.74)*uShade,vec3(1.06,1.09,1.04)*uLit,smoothstep(.31,.37,L));
      #else
        #ifdef LEAF
          if(t.a<.45) discard; vec4 u=texture2D(uMap,vUv,3.2); t.r=mix(t.r,u.r/max(u.a,.35),.72); float d=vB.x*max(dot(vN,uL),0.)*(vN.y>.85?.22:.75)+(t.r-.48)*1.05, a=smoothstep(.10,.15,d), b=smoothstep(.60,.66,d);
          vec3 q=mix(vC,uLeaf.rgb*(.45+1.7*vC.g),uLeaf.a); q=mix(q,vec3(.72,.80,.88),uSnow*smoothstep(.45,.75,t.r)*.8);
          c=mix(q*mix(vec3(.42,.55,.66)*uShade,vec3(.92,1.06,1.02)*uLit,a),q*1.38*uLit+vec3(.05,.10,.09)*(1.-uLeaf.a),b);
        #else
          #ifdef BAKE
            float L=vB.x;
          #else
            float L=max(dot(normalize(vN),uL),0.);
          #endif
          float d=L*1.15+(t.r-.5)*.34, a=smoothstep(.14,.19,d), b=smoothstep(.72,.78,d);
          vec3 q=mix(vC,vec3(.80,.87,.95),uSnow*smoothstep(.42,.62,normalize(vN).y+(t.r-.5)*.5));
          c=mix(q*mix(vec3(.36,.48,.60)*uShade,vec3(.90,1.04,1.04)*uLit,a),q*1.5*uLit+vec3(.06,.12,.11),b)*mix(.8,1.,smoothstep(.10,.24,t.r));
        #endif
      #endif
      c*=mix(vec3(.38,.42,.56),vec3(1.),smoothstep(.05,.85,ao));
      gl_FragColor=vec4(fogit(c,vW),1.); }`
  });
}

// 캐릭터·장애물 외곽선
export function ink(w, skinned) {
  return new T.ShaderMaterial({ side: T.BackSide, uniforms: { ...U, uW: { value: w }, uSmear: { value: new T.Vector3() } }, defines: skinned ? { BRUSH: 1 } : {},
    vertexShader: charVert(`float br=1.;
    #ifdef BRUSH
    vec3 wn=normalize(mat3(modelMatrix)*objectNormal); br=mix(1.75,.42,smoothstep(-.55,.75,dot(wn,uL)))*(.86+.28*sin(position.x*19.+position.y*13.+uDraw*2.1)); br*=1.+.55*smoothstep(4.,9.,length((modelMatrix*vec4(transformed,1.)).xyz-cameraPosition));
    #endif
    transformed+=normalize(objectNormal)*uW*br;`),
    fragmentShader: `varying vec3 vW; ${FOG} void main(){ gl_FragColor=vec4(fogit(vec3(.115,.06,.075),vW),1.); }` });
}
function charVert(extra) {
  return `#include <common>
  #include <skinning_pars_vertex>
  ${BEND} uniform float uW,uDraw; uniform vec3 uL,uSmear,uHead; varying vec3 vN,vW;
  #ifdef ART
  attribute vec3 mixw; varying vec3 vO,vMix; varying float vChin,vFace,vHead;
  #endif
  #if defined(ART)||defined(BRUSH)
  attribute vec2 ext;      // 색을 가져올 높이, 턱 밑 그늘
  #endif
  void main(){ vec3 objectNormal=normal; vec3 transformed=position;
    #ifdef ART
    vO=position; vO.y+=ext.x*.25; vMix=mixw; vChin=ext.y; vHead=skinIndex.x==2.?1.:0.; vFace=skinIndex.x==2.?smoothstep(.05,.3,normal.z):0.; if(skinIndex.x==2.) objectNormal=normalize(mix(normal,normalize(position-uHead),.8));   // 머리는 공처럼 고르게 그늘진다
    #endif
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    ${extra}
    vN=normalize(mat3(modelMatrix)*objectNormal); vec4 w=modelMatrix*vec4(transformed,1.);
    float sl=length(uSmear); if(sl>.02){ vec3 sd=uSmear/sl; float b=max(0.,dot(sd,vN))*smoothstep(.18,.5,dot(w.xyz-(modelMatrix*vec4(0.,.5,0.,1.)).xyz,sd)); w.xyz+=uSmear*b*(.35+.65*abs(sin(position.x*15.+position.y*11.+position.z*9.))); }   // 빠를 때 지나온 쪽으로 붓처럼 끌린다
    w=bend(w); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
}
// 시트 그림(앞·옆·뒤 세 칸)을 몸에 입힌다. 명암은 수채화처럼 넓고 부드럽게
export function charMat(map, uv, night, head) {
  return new T.ShaderMaterial({ uniforms: { ...U, uMap: { value: map }, uUv: { value: new T.Vector3(uv.s, uv.yo, uv.side) }, uNight: { value: night }, uRim: { value: .2 }, uW: { value: 0 }, uSmear: { value: new T.Vector3() }, uHead: { value: new T.Vector3(...head) } }, defines: { ART: 1 },
    vertexShader: charVert(''),
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uL,uUv,uShade,uLit; uniform float uNight,uRim; varying vec3 vN,vW,vO,vMix; varying float vChin,vFace,vHead; ${FOG}
      vec3 tile(float u,float i){ return texture2D(uMap,vec2((clamp(u,.004,.996)+i)/3.,uUv.y+vO.y*uUv.x)).rgb; }
      void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW), m=vMix/max(vMix.x+vMix.y+vMix.z,.001);
        vec3 t=tile(.5+vO.x*uUv.x,0.)*m.x+tile(.5+uUv.z-vO.z*uUv.x,1.)*m.y+tile(.5-vO.x*uUv.x,2.)*m.z;
        t=mix(vec3(.93,.755,.515),t,smoothstep(.2,.6,m.x+m.y+m.z));   // 사자 귀 뒤쪽 단색
        // 두 단계 음영: 경계를 딱 자르고, 얼굴에는 그늘을 넣지 않는다. 턱 밑은 잘린 그림자
        float e=dot(n,uL)+.05*sin(vO.x*33.+vO.y*21.)+.03*sin(vO.y*57.-vO.x*18.), w=fwidth(e)*.8+.004, u=fwidth(vFace)*.8+.01, a=max(smoothstep(-.10-w,-.10+w,e),smoothstep(.5-u,.5+u,vFace)), k=fwidth(vChin)*.8+.01; a*=smoothstep(.42+k,.42-k,vChin);
        float r=smoothstep(.74,.78,1.-max(dot(n,v),0.))*step(.35,dot(n,uL))*step(vHead,.5);
        vec3 c=t*mix(mix(vec3(.66,.70,.92),vec3(.60,.50,.66),uNight),mix(vec3(1.06,1.06,1.03),vec3(1.05,1.,.95),uNight),a); c*=mix(vec3(1.),mix(uShade,uLit,a),.55); c=mix(c,vec3(1.,.99,.94),r*.45);
        gl_FragColor=vec4(fogit(c,vW),1.); }` });
}

// 빛·그림자·안개처럼 단색으로 겹치는 면
export function soft(col, a, o = {}) {
  return new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: o.add ? T.AdditiveBlending : T.NormalBlending,
    uniforms: { ...U, uC: { value: new T.Color(col) }, uA: { value: a }, uHard: { value: o.hard ?? 0 }, uIn: { value: o.ring ?? 0 }, uKeep: { value: o.keep ? 1 : 0 } },
    vertexShader: `${BEND} varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=bend(modelMatrix*vec4(position,1.)); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uC; uniform float uA,uHard,uIn,uDim,uKeep; varying vec2 vUv; varying vec3 vW;
      void main(){ ${o.shaft ? `float s=smoothstep(0.,.3,vUv.x)*smoothstep(1.,.7,vUv.x)*smoothstep(0.,.35,vUv.y)*smoothstep(1.,.75,vUv.y);` : `float r=length(vUv-.5)*2.; float s=smoothstep(1.,mix(0.,.9,uHard),r)*mix(1.,smoothstep(uIn-.06,uIn,r),step(.01,uIn));`}
      s*=smoothstep(2.,8.,length(vW-cameraPosition)*${o.near ? '1.' : '99.'});
      gl_FragColor=vec4(uC,s*uA*(1.-uDim*(1.-uKeep))); }` });
}

// 먼 숲과 하늘: 나무 그늘·구름·별을 구역 색으로 칠한다
export function farMat(map) {
  return new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...U, uMap: { value: map } }, vertexShader: 'varying vec3 vP; varying vec2 vUv; void main(){ vUv=uv; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uMap; varying vec3 vP; varying vec2 vUv; ${FOG}
      void main(){ vec3 d=normalize(vec3(vP.x,vP.y+31.-4.75,vP.z)), p=texture2D(uMap,vUv).rgb; float g; vec3 f=glow(d,g), c=f+(uBack*.5+vec3(.08))*(.35+g*.9)*p.g;
        c+=vec3(.8,.9,.9)*p.b*.5; float m=degrees(acos(clamp(dot(d,normalize(vec3(-.10,.205,-.97))),-1.,1.))); c+=(uBack*.4+vec3(.18))*exp(-pow(m/7.5,2.)); c=mix(c,mix(vec3(.95,.97,.87),uLitMoon(),.5),smoothstep(2.5,2.3,m));
        c=mix(c,uDark*.62+f*.18,p.r); gl_FragColor=vec4(grade(c),1.); }`.replace('uLitMoon()', 'clamp(uBack*1.5+.25,0.,1.)') });
}
