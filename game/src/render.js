// render.js — pseudo-3D drawing for Arus Deras GP.
// Projects road segments into screen space, paints the sunset coast
// (sea on the left, cliff and palms on the right), then draws every car
// as original vector shapes: body, cabin, spoiler, wheels and lights.

export const ROAD_WIDTH = 2100;
export const CAMERA_HEIGHT = 1080;
export const CAMERA_DEPTH = 0.84;
export const DRAW_DISTANCE = 190;
export const FOG_DENSITY = 5;

const SKY_TOP = '#2d1b4e';
const SKY_MID = '#b23a6d';
const SKY_LOW = '#ff8c42';
const SEA_DARK = '#1d4e6b';
const SEA_LIGHT = '#2e7ea6';
const SAND = '#d9a066';
const CLIFF = '#8a5a3b';

export function project(point, cameraX, cameraY, cameraZ, width, height) {
  point.camera.x = (point.world.x ?? 0) - cameraX;
  point.camera.y = point.world.y - cameraY;
  point.camera.z = point.world.z - cameraZ;
  point.screen.scale = CAMERA_DEPTH / Math.max(1, point.camera.z);
  point.screen.x = Math.round(width / 2 + (point.screen.scale * point.camera.x * width) / 2);
  point.screen.y = Math.round(height / 2 - (point.screen.scale * point.camera.y * height) / 2);
  point.screen.w = Math.round(point.screen.scale * ROAD_WIDTH * width / 2);
}

export function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

export function drawSkyAndCoast(ctx, width, height, horizonY, playerSegmentIndex, timeMs) {
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, horizonY));
  sky.addColorStop(0, SKY_TOP);
  sky.addColorStop(0.55, SKY_MID);
  sky.addColorStop(1, SKY_LOW);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizonY + 1);

  // The low sun sits over the sea, slightly left of centre, with a
  // glitter path that shimmers as the race clock advances.
  const sunX = width * 0.34;
  const sunY = horizonY * 0.72;
  const sunR = height * 0.075;
  const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 3.4);
  glow.addColorStop(0, 'rgba(255,190,90,0.55)');
  glow.addColorStop(1, 'rgba(255,140,66,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - sunR * 3.4, 0, sunR * 6.8, horizonY + 1);
  ctx.fillStyle = '#ffcf6e';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(sunX, sunY + sunR * 0.34, sunR * 0.82, 0, Math.PI * 2);
  ctx.fill();

  // Thin cloud streaks lit by the sunset, stretched across the sky.
  ctx.fillStyle = 'rgba(255,170,140,0.35)';
  for (let i = 0; i < 4; i++) {
    const cy = horizonY * (0.16 + i * 0.15);
    const cw = width * (0.16 + (i % 2) * 0.09);
    const cx = width * (0.08 + i * 0.22);
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw, height * 0.012, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant island silhouettes on the sea horizon.
  ctx.fillStyle = 'rgba(45,27,78,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(width * 0.10, horizonY - height * 0.045);
  ctx.lineTo(width * 0.22, horizonY);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(width * 0.48, horizonY);
  ctx.lineTo(width * 0.58, horizonY - height * 0.03);
  ctx.lineTo(width * 0.68, horizonY);
  ctx.closePath();
  ctx.fill();

  // Cliff ridge on the right horizon.
  ctx.fillStyle = 'rgba(90,45,60,0.8)';
  ctx.beginPath();
  ctx.moveTo(width * 0.72, horizonY);
  ctx.lineTo(width * 0.84, horizonY - height * 0.09);
  ctx.lineTo(width * 0.93, horizonY - height * 0.05);
  ctx.lineTo(width, horizonY - height * 0.075);
  ctx.lineTo(width, horizonY);
  ctx.closePath();
  ctx.fill();

  // Sea band left; on the right a layered headland falls to the water —
  // dark plum ridge behind, warm cliff face in front — never a flat block.
  const shimmer = 0.5 + 0.5 * Math.sin(timeMs / 700 + playerSegmentIndex * 0.05);
  const sea = ctx.createLinearGradient(0, horizonY, 0, height);
  sea.addColorStop(0, SEA_LIGHT);
  sea.addColorStop(1, SEA_DARK);
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, width / 2, height - horizonY);
  ctx.fillStyle = `rgba(255,205,120,${0.10 + shimmer * 0.08})`;
  ctx.fillRect(0, horizonY + 2, width / 2, 3);
  const land = ctx.createLinearGradient(0, horizonY, 0, height);
  land.addColorStop(0, '#7a4636');
  land.addColorStop(0.25, CLIFF);
  land.addColorStop(1, '#5d3a24');
  ctx.fillStyle = land;
  ctx.fillRect(width / 2, horizonY, width / 2, height - horizonY);
  ctx.fillStyle = 'rgba(45,27,78,0.55)';
  ctx.beginPath();
  ctx.moveTo(width / 2, horizonY + height * 0.10);
  ctx.lineTo(width * 0.66, horizonY + height * 0.015);
  ctx.lineTo(width * 0.82, horizonY + height * 0.07);
  ctx.lineTo(width, horizonY + height * 0.02);
  ctx.lineTo(width, horizonY + height * 0.10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = SAND;
  ctx.fillRect(width / 2, horizonY, width / 2, 4);
}

export function drawSegment(ctx, width, seg, fog) {
  const p1 = seg.p1.screen;
  const p2 = seg.p2.screen;
  const lanes = 3;
  const rumble1 = p1.w / 5.2;
  const rumble2 = p2.w / 5.2;
  const lane1 = p1.w * 2 / lanes;
  const lane2 = p2.w * 2 / lanes;
  const alt = Math.floor(seg.index / 3) % 2 === 0;

  // Verge: open sea laps the left side of the road, warm sand and scrub
  // cover the right; the split follows the road's own centre line, so a
  // bend carries the coastline with it.
  ctx.fillStyle = alt ? '#2e7ea6' : '#27708f';
  ctx.fillRect(0, p2.y, p1.x, p1.y - p2.y);
  ctx.fillStyle = alt ? '#c98d54' : '#bd814a';
  ctx.fillRect(p1.x, p2.y, width - p1.x, p1.y - p2.y);

  if (seg.isFinish) {
    drawCheckeredBand(ctx, p1, p2);
  } else {
    const rumbleColor = alt ? '#e33e3e' : '#f5f2ea';
    polygon(ctx, p1.x - p1.w - rumble1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - rumble2, p2.y, rumbleColor);
    polygon(ctx, p1.x + p1.w + rumble1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + rumble2, p2.y, rumbleColor);
    polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, alt ? '#4a4a52' : '#43434b');
    if (alt) {
      for (let lane = 1; lane < lanes; lane++) {
        const lx1 = p1.x - p1.w + lane1 * lane;
        const lx2 = p2.x - p2.w + lane2 * lane;
        polygon(ctx, lx1 - p1.w / 64, p1.y, lx1 + p1.w / 64, p1.y, lx2 + p2.w / 64, p2.y, lx2 - p2.w / 64, p2.y, '#f7e9c8');
      }
    }
  }
  if (fog > 0) {
    ctx.fillStyle = `rgba(255,150,90,${(fog * 0.55).toFixed(3)})`;
    ctx.fillRect(0, p2.y, width, p1.y - p2.y);
  }
}

function drawCheckeredBand(ctx, p1, p2) {
  // The finish line is a real band of chequers stretched across the road.
  polygon(ctx, p1.x - p1.w * 1.18, p1.y, p1.x + p1.w * 1.18, p1.y, p2.x + p2.w * 1.18, p2.y, p2.x - p2.w * 1.18, p2.y, '#f5f2ea');
  const cols = 10;
  for (let c = 0; c < cols; c++) {
    const t1 = c / cols;
    const t2 = (c + 1) / cols;
    if (c % 2 === 0) continue;
    const x1a = p1.x - p1.w * 1.18 + (p1.w * 2.36) * t1;
    const x1b = p1.x - p1.w * 1.18 + (p1.w * 2.36) * t2;
    const x2a = p2.x - p2.w * 1.18 + (p2.w * 2.36) * t1;
    const x2b = p2.x - p2.w * 1.18 + (p2.w * 2.36) * t2;
    polygon(ctx, x1a, p1.y, x1b, p1.y, x2b, p2.y, x2a, p2.y, '#191922');
  }
}

export function drawSceneryItem(ctx, item, screenX, screenY, scale, width) {
  const size = scale * width * 1.05;
  if (size < 2) return;
  if (item.kind === 'palm') drawPalm(ctx, screenX, screenY, size, item.lean);
  else if (item.kind === 'rock') drawRock(ctx, screenX, screenY, size);
  else if (item.kind === 'buoy') drawBuoy(ctx, screenX, screenY, size);
  else if (item.kind === 'banner') drawBanner(ctx, screenX, screenY, size);
  else if (item.kind === 'hut') drawHut(ctx, screenX, screenY, size);
}

export function drawGantry(ctx, x, groundY, roadHalfWidth, height, label) {
  const postW = Math.max(3, roadHalfWidth * 0.06);
  const topY = groundY - height;
  ctx.fillStyle = '#26303c';
  ctx.fillRect(x - roadHalfWidth - postW, topY, postW, height);
  ctx.fillRect(x + roadHalfWidth, topY, postW, height);
  ctx.fillRect(x - roadHalfWidth - postW, topY, roadHalfWidth * 2 + postW * 2, height * 0.20);
  ctx.fillStyle = '#ffd23e';
  ctx.font = `bold ${Math.max(8, height * 0.13)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, topY + height * 0.10);
}

function drawPalm(ctx, x, y, size, lean) {
  ctx.strokeStyle = '#6d4c2f';
  ctx.lineWidth = Math.max(1.5, size * 0.05);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * size * 0.5, y - size * 0.6, x + lean * size, y - size);
  ctx.stroke();
  const topX = x + lean * size;
  const topY = y - size;
  ctx.strokeStyle = '#2e8b57';
  ctx.lineWidth = Math.max(1.2, size * 0.035);
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI * (0.08 + i * 0.17);
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(angle) * size * 0.42, topY - Math.sin(angle) * size * 0.30,
      topX + Math.cos(angle) * size * 0.62, topY - Math.sin(angle) * size * 0.10 + size * 0.16,
    );
    ctx.stroke();
  }
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.arc(topX - size * 0.05, topY + size * 0.05, size * 0.055, 0, Math.PI * 2);
  ctx.arc(topX + size * 0.07, topY + size * 0.07, size * 0.05, 0, Math.PI * 2);
  ctx.fill();
}

function drawRock(ctx, x, y, size) {
  ctx.fillStyle = '#5d4a3a';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.5, y);
  ctx.lineTo(x - size * 0.18, y - size * 0.42);
  ctx.lineTo(x + size * 0.22, y - size * 0.55);
  ctx.lineTo(x + size * 0.52, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.18, y - size * 0.42);
  ctx.lineTo(x + size * 0.22, y - size * 0.55);
  ctx.lineTo(x + size * 0.1, y - size * 0.1);
  ctx.closePath();
  ctx.fill();
}

function drawBuoy(ctx, x, y, size) {
  ctx.fillStyle = '#e33e3e';
  ctx.fillRect(x - size * 0.16, y - size * 0.3, size * 0.32, size * 0.3);
  ctx.fillStyle = '#f5f2ea';
  ctx.fillRect(x - size * 0.16, y - size * 0.2, size * 0.32, size * 0.08);
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(x, y - size * 0.38, size * 0.06, 0, Math.PI * 2);
  ctx.fill();
}

function drawBanner(ctx, x, y, size) {
  // A trackside billboard carrying the grand prix name — the marker that
  // makes this coast recognisable as Arus Deras and no other race.
  const boardW = size * 1.9;
  const boardH = size * 0.52;
  const boardY = y - size * 1.28;
  ctx.fillStyle = '#26303c';
  ctx.fillRect(x - boardW * 0.32, boardY + boardH, size * 0.07, size * 1.28 - boardH);
  ctx.fillRect(x + boardW * 0.25, boardY + boardH, size * 0.07, size * 1.28 - boardH);
  ctx.fillStyle = '#2d1b4e';
  ctx.fillRect(x - boardW / 2, boardY, boardW, boardH);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = Math.max(1.5, size * 0.035);
  ctx.strokeRect(x - boardW / 2, boardY, boardW, boardH);
  if (boardW > 70) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = `900 ${Math.round(boardH * 0.42)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ARUS DERAS GP', x, boardY + boardH * 0.52);
  }
}

// Deterministic confetti for the finish: bright paper scraps scattered
// over the top of the frame, placed by a fixed seed pattern so a
// screenshot always catches the same celebration.
export function drawFinishConfetti(ctx, width, height) {
  const colors = ['#ffd23e', '#ff5a3c', '#7be0a3', '#5cb3d9', '#ff96b3', '#f5f2ea'];
  const scatter = (seed) => {
    const v = Math.sin(seed * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let i = 0; i < 110; i++) {
    const px = scatter(i + 1) * width;
    const py = scatter(i + 101) * height * 0.58;
    const s = 6 + (i % 4) * 3;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate((i * 0.7) % Math.PI);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(-s / 2, -s / 4, s, s / 2);
    ctx.restore();
  }
}

function drawHut(ctx, x, y, size) {
  ctx.fillStyle = '#a4713d';
  ctx.fillRect(x - size * 0.4, y - size * 0.42, size * 0.8, size * 0.42);
  ctx.fillStyle = '#6d4c2f';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.52, y - size * 0.42);
  ctx.lineTo(x, y - size * 0.78);
  ctx.lineTo(x + size * 0.52, y - size * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x - size * 0.10, y - size * 0.30, size * 0.2, size * 0.18);
}

// A racing car seen from behind, drawn with flat vector shapes: wide rear
// tyres, body shell, cabin glass, rear wing, tail lights and a soft shadow.
// `tilt` leans the shell in a corner; `drift` throws sparks from the rear.
export function drawCar(ctx, x, y, w, palette, options = {}) {
  const h = w * 0.52;
  const tilt = options.tilt ?? 0;
  const drift = options.drift ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * 0.05);

  ctx.fillStyle = 'rgba(10,8,16,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.02, w * 0.56, h * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();

  const wheelW = w * 0.16;
  const wheelH = h * 0.52;
  ctx.fillStyle = '#14141a';
  roundRect(ctx, -w * 0.50, -wheelH, wheelW, wheelH, wheelW * 0.3);
  roundRect(ctx, w * 0.50 - wheelW, -wheelH, wheelW, wheelH, wheelW * 0.3);

  // Rear wing.
  ctx.fillStyle = palette.dark;
  ctx.fillRect(-w * 0.46, -h * 0.98, w * 0.92, h * 0.13);
  ctx.fillRect(-w * 0.40, -h * 0.86, w * 0.07, h * 0.22);
  ctx.fillRect(w * 0.33, -h * 0.86, w * 0.07, h * 0.22);

  // Body shell.
  const bodyGrad = ctx.createLinearGradient(0, -h * 0.85, 0, 0);
  bodyGrad.addColorStop(0, palette.light);
  bodyGrad.addColorStop(0.5, palette.main);
  bodyGrad.addColorStop(1, palette.dark);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.44, 0);
  ctx.lineTo(-w * 0.40, -h * 0.52);
  ctx.quadraticCurveTo(-w * 0.38, -h * 0.72, -w * 0.24, -h * 0.74);
  ctx.lineTo(w * 0.24, -h * 0.74);
  ctx.quadraticCurveTo(w * 0.38, -h * 0.72, w * 0.40, -h * 0.52);
  ctx.lineTo(w * 0.44, 0);
  ctx.closePath();
  ctx.fill();

  // Cabin glass and roof stripe.
  ctx.fillStyle = '#1b2a3a';
  ctx.beginPath();
  ctx.moveTo(-w * 0.22, -h * 0.72);
  ctx.quadraticCurveTo(0, -h * 0.98, w * 0.22, -h * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = palette.accent;
  ctx.fillRect(-w * 0.045, -h * 0.74, w * 0.09, h * 0.72);

  // Tail lights and plate.
  ctx.fillStyle = '#ff3b30';
  roundRect(ctx, -w * 0.36, -h * 0.34, w * 0.18, h * 0.11, 3);
  roundRect(ctx, w * 0.18, -h * 0.34, w * 0.18, h * 0.11, 3);
  ctx.fillStyle = '#f5f2ea';
  roundRect(ctx, -w * 0.10, -h * 0.30, w * 0.20, h * 0.16, 2);
  ctx.fillStyle = '#26303c';
  ctx.font = `bold ${Math.max(5, h * 0.11)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(options.plate ?? 'GP', 0, -h * 0.215);

  if (drift > 0.2) {
    ctx.fillStyle = 'rgba(255,190,80,0.9)';
    for (let i = 0; i < 7; i++) {
      const sx = (drift > 0.5 ? -1 : 1) * (w * 0.48 + i * w * 0.045);
      const sy = -h * 0.04 - (i % 3) * h * 0.07;
      ctx.fillRect(sx, sy, Math.max(2, w * 0.03), Math.max(2, w * 0.02));
    }
    ctx.fillStyle = 'rgba(230,230,235,0.35)';
    ctx.beginPath();
    ctx.ellipse((drift > 0.5 ? -1 : 1) * w * 0.55, -h * 0.10, w * 0.22, h * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
  ctx.fill();
}

export function fogFactor(segmentDistance, drawDistance) {
  const ratio = segmentDistance / drawDistance;
  return Math.pow(ratio, FOG_DENSITY) ;
}
