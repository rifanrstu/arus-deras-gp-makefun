// hud.js — everything drawn over the road: the big speed readout, lap
// and position panels, lap times, the track minimap, banners, and the
// title / countdown / finish screens. Readability at thumbnail size is
// the whole point, so every number that matters is large and boxed.

import { TOTAL_LAPS, formatTime } from './race.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,12,28,0.72)';
  ctx.strokeStyle = 'rgba(255,210,62,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function label(ctx, text, x, y, size, color, align = 'left', weight = 800) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, 'Segoe UI', sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, width, height, race, minimap) {
  const player = race.player;

  // Lap + position, top left.
  panel(ctx, 18, 16, 238, 118);
  label(ctx, `LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 36, 25, 47, '#ffffff');
  label(ctx, `POS ${race.currentStanding()}/6`, 36, 80, 36, '#ffd23e');

  // Lap times, top right.
  panel(ctx, width - 252, 16, 234, 108);
  label(ctx, `TIME ${formatTime(race.currentLapTime())}`, width - 234, 26, 27, '#ffffff');
  label(ctx, `BEST ${formatTime(player.bestLap)}`, width - 234, 62, 24, '#7be0a3');
  label(ctx, `LAST ${formatTime(player.lastLap)}`, width - 234, 92, 20, '#cfc4e8', 'left', 600);

  // Speed, bottom right: the biggest number on the screen.
  panel(ctx, width - 300, height - 152, 282, 134);
  label(ctx, String(race.speedKmh()), width - 128, height - 146, 84, '#ffffff', 'right');
  label(ctx, 'km/h', width - 34, height - 84, 26, '#ffd23e', 'right');
  label(ctx, player.offRoad ? 'OFF ROAD!' : player.drifting !== 0 ? 'DRIFT!' : 'SPEED', width - 34, height - 44, 20, player.offRoad ? '#ff6b5e' : '#cfc4e8', 'right', 700);

  drawMinimap(ctx, 18, height - 168, 196, 150, race, minimap);
  drawSectorPips(ctx, 18, height - 200, race);

  if (race.bannerVisible()) {
    const text = race.bannerText;
    ctx.font = "900 54px system-ui, 'Segoe UI', sans-serif";
    const w = ctx.measureText(text).width + 64;
    panel(ctx, (width - w) / 2, 128, w, 76);
    label(ctx, text, width / 2, 140, 54, '#ffd23e', 'center', 900);
  }
}

function drawSectorPips(ctx, x, y, race) {
  const inLap = race.player.checkpointsHit % 3;
  label(ctx, 'SECTOR', x + 2, y, 17, '#ffffff', 'left', 700);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < inLap ? '#7be0a3' : 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(x + 88 + i * 26, y + 10, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMinimap(ctx, x, y, w, h, race, minimap) {
  panel(ctx, x, y, w, h);
  if (!minimap || minimap.length === 0) return;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of minimap) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const scale = Math.min((w - 24) / (maxX - minX), (h - 34) / (maxY - minY));
  const toScreen = (p) => ({
    x: x + 12 + (p.x - minX) * scale,
    y: y + 24 + (p.y - minY) * scale,
  });
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  minimap.forEach((p, i) => {
    const s = toScreen(p);
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  });
  ctx.closePath();
  ctx.stroke();
  label(ctx, 'ARUS DERAS GP', x + 10, y + 5, 13, '#ffffff', 'left', 700);

  const dot = (progressRatio, color, radius) => {
    const idx = Math.floor(progressRatio * minimap.length) % minimap.length;
    const s = toScreen(minimap[idx]);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  const lapLength = race.trackLength;
  for (const rival of race.rivals) {
    dot(((rival.progress % lapLength) + lapLength) % lapLength / lapLength, '#9fd8ff', 3.5);
  }
  dot(((race.player.progress % lapLength) + lapLength) % lapLength / lapLength, '#ff5a3c', 5.5);
}

export function drawTitleScreen(ctx, width, height) {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, 'rgba(45,27,78,0.55)');
  grad.addColorStop(1, 'rgba(16,12,28,0.78)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  label(ctx, 'ARUS DERAS GP', width / 2, height * 0.16, 84, '#ffd23e', 'center', 900);
  label(ctx, 'Balap Pesisir Senja — Sunset Coast Grand Prix', width / 2, height * 0.16 + 96, 30, '#ffffff', 'center', 700);
  label(ctx, '3 laps · 6 cars · sea on your left, cliffs on your right', width / 2, height * 0.16 + 140, 24, '#cfc4e8', 'center', 600);
  label(ctx, 'DRIVE  Arrows / WASD        HANDBRAKE  Space', width / 2, height * 0.55, 26, '#ffffff', 'center', 700);
  label(ctx, 'Mouse steers at the edges · P pause · M mute', width / 2, height * 0.55 + 38, 21, '#cfc4e8', 'center', 600);
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.roundRect(width / 2 - 190, height * 0.68, 380, 62, 12);
  ctx.fill();
  label(ctx, 'CLICK OR PRESS ENTER TO RACE', width / 2, height * 0.68 + 16, 25, '#ffffff', 'center', 800);
}

export function drawCountdown(ctx, width, height, race) {
  const step = Math.ceil(race.countdown);
  const text = step > 0 ? String(step) : 'GO!';
  ctx.fillStyle = 'rgba(16,12,28,0.35)';
  ctx.fillRect(0, 0, width, height);
  label(ctx, text, width / 2, height * 0.34, 150, step > 0 ? '#ffffff' : '#7be0a3', 'center', 900);
  label(ctx, 'ARUS DERAS GP — LIGHTS OUT SOON', width / 2, height * 0.34 + 168, 28, '#ffd23e', 'center', 800);
}

export function drawFinishScreen(ctx, width, height, race) {
  ctx.fillStyle = 'rgba(16,12,28,0.62)';
  ctx.fillRect(0, 0, width, height);
  label(ctx, 'FINISH!', width / 2, height * 0.18, 92, '#ffd23e', 'center', 900);
  label(ctx, `You placed ${race.currentStanding()} of 6`, width / 2, height * 0.18 + 108, 40, '#ffffff', 'center', 800);
  label(ctx, `Total time  ${formatTime(race.player.finishTime)}`, width / 2, height * 0.18 + 168, 30, '#cfc4e8', 'center', 700);
  label(ctx, `Best lap  ${formatTime(race.player.bestLap)}`, width / 2, height * 0.18 + 208, 30, '#7be0a3', 'center', 700);
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.roundRect(width / 2 - 170, height * 0.66, 340, 58, 12);
  ctx.fill();
  label(ctx, 'ENTER — RACE AGAIN', width / 2, height * 0.66 + 15, 25, '#ffffff', 'center', 800);
}

export function drawPaused(ctx, width, height) {
  ctx.fillStyle = 'rgba(16,12,28,0.55)';
  ctx.fillRect(0, 0, width, height);
  label(ctx, 'PAUSED', width / 2, height * 0.4, 72, '#ffffff', 'center', 900);
  label(ctx, 'Press P to keep racing', width / 2, height * 0.4 + 88, 26, '#cfc4e8', 'center', 600);
}
