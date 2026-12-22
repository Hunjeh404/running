// 달린 기록: 거리별 칭찬 문구와, 붙잡히기 직전 장면에 기록을 새긴 공유용 그림
const PRAISE = [
  [5000, '숲에 기념비라도\n하나 세워야겠어요!'],
  [2700, '숲을 몇 바퀴나 돈 건가요?'],
  [2000, '번개가 따라오질 못하네요!'],
  [1350, '곰이 겨울잠까지 미루게 만든 토끼!'],
  [800, '호랑이가 분해서 잠을 못 잔대요.'],
  [350, '반딧불이도 못 따라올 속도였어요.'],
  [100, '달밤에 이만큼 뛰는\n토끼는 드물어요.'],
  [0, '몸은 다 풀렸네요.\n이제 진짜로 뛰어 볼까요?']
];
export const praise = m => PRAISE.find(q => m >= q[0])[1];

export const W = 1080, H = 1920;
const EDGE = 76, font = px => `400 ${px}px "Black Han Sans", sans-serif`;

// 장면은 부르는 즉시 옮겨 담고(다음 화면이 그려지면 사라진다), 글자는 글꼴이 준비되면 얹는다
export async function card(view, m) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), line = praise(m); c.width = W; c.height = H; g.drawImage(view, 0, 0, W, H);
  await document.fonts.load(font(100), `${m}m${line}토끼 살려!`);
  const shade = (y0, y1, a) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, `rgba(5,15,22,${a})`); q.addColorStop(1, 'rgba(5,15,22,0)'); g.fillStyle = q; g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); };
  shade(0, 760, .9); shade(H, H - 330, .85);
  g.fillStyle = '#f4ebb4'; g.textBaseline = 'alphabetic'; g.font = font(250); g.fillText(m + 'm', EDGE - 8, 330, W - EDGE * 2);
  g.fillStyle = '#fff'; g.font = font(68); line.split('\n').forEach((row, i) => g.fillText(row, EDGE, 440 + i * 88));
  g.fillStyle = '#f4ebb4'; g.font = font(60); g.fillText('토끼 살려!', EDGE, H - EDGE);
  return new File([await new Promise(ok => c.toBlob(ok, 'image/jpeg', .9))], `토끼 살려_${m}m.jpg`, { type: 'image/jpeg' });
}
