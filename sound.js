// 소리: 배경음악은 토끼 살려.mp3(46마디를 그대로 반복), 효과음은 plinkfx(CC0)에서 골라 한 파일로 묶었다
const CUT = { click: [0.4, 0.049], dodge: [0.57, 0.42], jump: [1.11, 0.313], land: [1.545, 0.174], slide: [1.84, 0.378], warn: [2.34, 0.382], swipe: [2.845, 0.144], stomp: [3.11, 0.14], crash: [3.375, 0.812], bonk: [4.31, 0.125], heart: [4.56, 0.341], over: [5.025, 2.151], good: [7.3, 1.002], zone: [8.425, 1.649], thunder: [10.195, 2.916] };      // 파일 안 위치와 길이(초)
const LOOP = 68.352, MIX = { run: [.38, 20000], caught: [.15, 650] };      // 음악 크기와 고음을 얼마나 남길지. 붙잡히면 먹먹해진다
let ctx, master, song, tone, music, clips, shift = 0, now = null, playing = null; const last = {};
let quiet = false; try { quiet = localStorage.getItem('rabbit-quiet') === '1'; } catch { }

// 첫 화면을 다 그린 뒤에 내려받는다
export async function load() {
  const read = async url => new OfflineAudioContext(2, 1, 44100).decodeAudioData(await (await fetch(url)).arrayBuffer());
  await Promise.all([read(new URL('./sound/sfx.mp3', import.meta.url).href).then(b => { const d = b.getChannelData(0); let i = 0; while (Math.abs(d[i]) < .3 && i < d.length) i++; shift = i / b.sampleRate - .1; clips = b; }),
  read(new URL('./sound/bgm.mp3', import.meta.url).href).then(b => { music = b; mix(now); })]);
}
function wake() {
  if (!ctx) {
    ctx = new AudioContext(); if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    const squeeze = ctx.createDynamicsCompressor(); squeeze.threshold.value = -6; squeeze.ratio.value = 12; squeeze.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = quiet ? 0 : 1; master.connect(squeeze); song = ctx.createGain(); song.gain.value = 0; song.connect(master); tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.connect(song); mix(now);
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume();
}
for (const n of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(n, wake, true);      // 브라우저는 화면을 만진 뒤에만 소리를 허락한다
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

export function mix(mode) {
  now = mode; if (!mode || !ctx || !music) return; const [v, hz] = MIX[mode], t = ctx.currentTime;
  if (!playing) { playing = ctx.createBufferSource(); playing.buffer = music; playing.loop = true; playing.loopStart = .1; playing.loopEnd = .1 + LOOP; playing.connect(tone); playing.start(); }
  song.gain.setTargetAtTime(v, t, .25); tone.frequency.setTargetAtTime(hz, t, .2);
}
export function sfx(name, volume = .5, pan = 0, rate = 1) {
  if (window.__test) (window.heard ??= []).push(name);
  if (!ctx || !clips || quiet || ctx.state !== 'running' || ctx.currentTime - (last[name] ?? -1) < .07) return; last[name] = ctx.currentTime;
  const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(), r = rate * (.96 + Math.random() * .08); s.buffer = clips; s.playbackRate.value = r; g.gain.value = volume; p.pan.value = Math.max(-1, Math.min(1, pan)); s.connect(g).connect(p).connect(master); s.start(0, CUT[name][0] + shift, CUT[name][1]);
}
export function mute(button) {
  const paint = () => { button.setAttribute('aria-label', quiet ? '소리 켜기' : '소리 끄기'); button.classList.toggle('off', quiet); };
  button.onclick = () => { quiet = !quiet; try { localStorage.setItem('rabbit-quiet', quiet ? '1' : '0'); } catch { } if (ctx) master.gain.setTargetAtTime(quiet ? 0 : 1, ctx.currentTime, .03); paint(); button.blur(); }; paint();
}
