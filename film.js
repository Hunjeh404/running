// 오프닝 연출: 정면에서 마주 보다가 뒤로 돌아가기까지의 시간표
import * as T from 'three';
import { act, gaze, toward, thump } from './motion.js';

export const LOOP = 4, SWING = 3, PACE = 15;          // 정면 반복 4초, 뒤로 돌아가기 3초, 초속 15m
const { sin, cos, PI, max, min } = Math, W = 2 * PI / LOOP, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), ease = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t)), span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const prey = new T.Vector3();

// 정면에서 마주 보는 반복 장면: 4초마다 처음 자세로 돌아온다
function front(t) {
  const p = span(t, 1.5, 3.1), up = sin(PI * p), leap = p > 0 && p < 1;
  return { rab: { x: .12 * sin(W * t), z: 0, y: 0 }, ph: 11 * t / LOOP, dist: PACE * t,
    pack: [
      { x: -1.42 + .12 * sin(W * t + 1), z: 1.75 + .3 * sin(2 * W * t), y: 0, ph: 8 * t / LOOP, big: 1.42 },
      { x: 1.45 + .14 * sin(W * t + 2.4), z: 2 + .28 * sin(2 * W * t + 2), y: 0, ph: 8 * t / LOOP + .37, big: 1.46 },
      { x: .2 - .25 * up, z: 3.1 - .75 * up, y: .25 + 1.05 * up, ph: 8 * t / LOOP + .7, big: 1.5, pose: leap ? ['leap', { p: p * .92 }] : null }],
    cam: { th: PI - .2 + .05 * sin(W * t), r: 4.55, h: 1.12 + .05 * sin(2 * W * t + 1), look: [0, 1.52, 1.2], fov: 62, roll: .012 * sin(W * t) } };
}
// 덮쳐 오는 앞발을 뛰어 피하고, 카메라가 옆을 스쳐 뒤로 돌아간다. 끝은 게임 첫 화면과 같다
function swing(t, home) {
  const o = ease(span(t, .95, 2.45)), k = ease(span(t, 1.25, 2.7)), gt = t - SWING, s = span(t, .28, .82), j = span(t, .5, 1.08), hop = j > 0 && j < 1, sl = s > 0 && s < 1;
  const g = i => ({ x: home[i][0] + sin(gt * 1.3 + i * 2) * .16, z: home[i][1] + sin(gt * 2.1 + i) * .24 });
  const from = [{ x: lerp(-1.42, -.45, ease(s)), z: lerp(1.9, .95, ease(s)), y: .8 * sin(PI * s) }, { x: 1.5, z: 1.95, y: 0 }, { x: .25, z: 2.9 - .5 * ease(span(t, .5, 1.3)), y: 1.1 * sin(PI * span(t, .6, 1.35)) }];
  return { rab: { x: 0, z: 0, y: hop ? 1.15 * sin(PI * j) : 0, v: hop ? cos(PI * j) : 0 }, dist: PACE * (t - SWING) + 60, dph: 2.93,
    pack: from.map((f, i) => { const e = g(i); return { x: lerp(f.x, e.x, k), z: lerp(f.z, e.z, k), y: f.y, dph: 2.08 + i * .05, big: lerp([1.42, 1.46, 1.5][i], 1, k), pose: i === 0 && sl ? ['leap', { p: s }] : i === 2 && t > .6 && t < 1.35 ? ['leap', { p: span(t, .6, 1.35) }] : null }; }),
    cam: { th: lerp(PI - .14, 0, o), r: lerp(3.7, 7.8, ease(span(t, 1.5, 2.75))) + .5 * sin(PI * o), h: lerp(.72, 4.75, ease(span(t, 1.45, 2.75))), look: [0, lerp(1.3, .8, o), lerp(1.1, -4.6, ease(span(t, 1.3, 2.6)))], fov: lerp(66, 65, o) + 9 * sin(PI * o), roll: -.075 * sin(PI * o) } };
}

export function direct(kind, t, dt, s) {
  const f = kind === 'front' ? front(t) : swing(t, s.home), { rab, pack, cam, wood } = s, wide = cam.aspect >= 1;
  wood.at(f.dist); Object.assign(rab, f.rab); rab.long = 1.05; if (f.ph !== undefined) rab.ph = f.ph; else rab.ph += dt * f.dph;
  rab.m.rotation.set(0, 0, 0); rab.m.position.y = 0; rab.box.visible = true;
  if (f.rab.y > .05) act(rab, 'air', { v: f.rab.v * 1.1 }, dt, 20, .15); else act(rab, 'hop', {}, dt, 34, .22);
  s.place(rab);
  pack.forEach((c, i) => {
    const q = f.pack[i]; c.x = q.x; c.y = q.y; c.z = q.z; if (q.ph !== undefined) c.ph = q.ph; else c.ph += dt * q.dph; c.big = q.big;
    if (q.pose) act(c, q.pose[0], q.pose[1], dt, 22); else act(c, 'chase', { lean: .38 }, dt); c.m.scale.multiplyScalar(q.big);
    c.yaw += (toward(c, rab.x, rab.z, .42) - c.yaw) * (1 - Math.exp(-14 * dt)); s.place(c, c.yaw); gaze(c, prey.set(rab.x, rab.y + .85, rab.z), dt);
  });
  const c = f.cam; cam.position.set(sin(c.th) * c.r, c.h, cos(c.th) * c.r); cam.lookAt(...c.look); cam.rotateZ(c.roll); cam.fov = wide ? lerp(c.fov - 14, 51, kind === 'front' ? 0 : ease(span(t, 1.5, 2.8))) : c.fov; cam.updateProjectionMatrix();
}
