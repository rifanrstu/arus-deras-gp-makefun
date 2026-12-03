// main.js — boots Arus Deras GP, runs the frame loop and paints the
// pseudo-3D coast road: sky first, then road segments from the horizon
// back to the camera, then scenery and rival cars far-to-near, then the
// player's car, then the HUD. Shot mode (?shot=grid|curve|chase|finish)
// freezes a deterministic race scene for screenshots.

import { buildTrack, buildMinimapOutline, SEGMENT_LENGTH, trackLengthOf } from './track.js';
import {
  CAMERA_DEPTH, CAMERA_HEIGHT, DRAW_DISTANCE, ROAD_WIDTH,
  drawCar, drawFinishConfetti, drawGantry, drawSceneryItem, drawSegment,
  drawSkyAndCoast, fogFactor, project,
} from './render.js';
import { Race, PLAYER_PALETTE } from './race.js';
import { Input } from './input.js';
import { SoundEngine } from './audio.js';
import { drawCountdown, drawFinishScreen, drawHud, drawPaused, drawTitleScreen } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const WIDTH = 1280;
const HEIGHT = 800;
canvas.width = WIDTH;
canvas.height = HEIGHT;

const segments = buildTrack();
const trackLength = trackLengthOf(segments);
const minimap = buildMinimapOutline(segments);
const race = new Race(segments);
const input = new Input(canvas);
const sound = new SoundEngine();

const shotKind = new URLSearchParams(window.location.search).get('shot');
if (shotKind) {
  race.setupShotScene(shotKind);
}

let paused = false;
let lastTimestamp = 0;

function findSegment(position) {
  const index = Math.floor(position / SEGMENT_LENGTH) % segments.length;
  return segments[(index + segments.length) % segments.length];
}

function interpolate(a, b, t) {
  return a + (b - a) * t;
}

function renderRaceScene(timeMs) {
  const playerPosition = race.playerPosition();
  const baseSegment = findSegment(playerPosition);
  const basePercent = (playerPosition % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = interpolate(baseSegment.p1.world.y, baseSegment.p2.world.y, basePercent);

  drawSkyAndCoast(ctx, WIDTH, HEIGHT, HEIGHT * 0.42, baseSegment.index, timeMs);

  let maxY = HEIGHT;
  let curveX = 0;
  let curveDX = -(baseSegment.curve * basePercent);
  const rendered = [];

  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const segment = segments[(baseSegment.index + n) % segments.length];
    const looped = segment.index < baseSegment.index;
    const cameraZ = playerPosition - (looped ? trackLength : 0);
    segment.clipY = maxY;
    project(segment.p1, race.player.playerX * ROAD_WIDTH - curveX, playerY + CAMERA_HEIGHT, cameraZ, WIDTH, HEIGHT);
    project(segment.p2, race.player.playerX * ROAD_WIDTH - curveX - curveDX, playerY + CAMERA_HEIGHT, cameraZ, WIDTH, HEIGHT);
    curveX += curveDX;
    curveDX += segment.curve;
    if (segment.p1.camera.z <= CAMERA_DEPTH || segment.p2.screen.y >= segment.p1.screen.y || segment.p2.screen.y >= maxY) {
      continue;
    }
    segment.fog = fogFactor(n, DRAW_DISTANCE);
    drawSegment(ctx, WIDTH, segment, segment.fog);
    maxY = segment.p1.screen.y;
    rendered.push(segment);
  }

  // Far to near: scenery and rival cars, so nearer objects paint over.
  for (let i = rendered.length - 1; i >= 0; i--) {
    const segment = rendered[i];
    for (const item of segment.scenery) {
      if (item.kind === 'gate' || item.kind === 'gantry') continue;
      const itemX = segment.p1.screen.x + item.side * item.offset * segment.p1.screen.w;
      drawSceneryItem(ctx, item, itemX, segment.p1.screen.y, segment.p1.screen.scale, WIDTH);
    }
    if (segment.isStart) {
      drawGantry(ctx, segment.p1.screen.x, segment.p1.screen.y, segment.p1.screen.w, segment.p1.screen.scale * HEIGHT * 2.6, 'ARUS DERAS GP');
    }
    if (segment.isCheckpoint) {
      drawGantry(ctx, segment.p1.screen.x, segment.p1.screen.y, segment.p1.screen.w, segment.p1.screen.scale * HEIGHT * 2.2, 'CHECKPOINT');
    }
    for (const rival of race.rivals) {
      const rivalSegIndex = Math.floor((((race.rivalPosition(rival)) % trackLength) + trackLength) % trackLength / SEGMENT_LENGTH);
      if (rivalSegIndex !== segment.index) continue;
      const carW = segment.p1.screen.w * 0.46;
      if (carW < 6) continue;
      const carX = segment.p1.screen.x + rival.offset * segment.p1.screen.w;
      drawCar(ctx, carX, segment.p1.screen.y, carW, rival.palette, { plate: rival.plate });
    }
  }

  drawPlayerCar(timeMs);
}

function drawPlayerCar(timeMs) {
  const speedRatio = race.player.speed / (SEGMENT_LENGTH * 62);
  const bounce = Math.sin(timeMs / 90) * speedRatio * 3;
  const steer = input.steerAxis();
  const carW = WIDTH * 0.30;
  const carX = WIDTH / 2 + steer * WIDTH * 0.012;
  const carY = HEIGHT - 18 + bounce;
  drawCar(ctx, carX, carY, carW, PLAYER_PALETTE, {
    plate: 'ARUS',
    tilt: steer * 0.8 + (race.player.drifting !== 0 ? race.player.drifting * 0.6 : 0),
    drift: race.player.drifting !== 0 ? 0.8 : 0,
  });
}

function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
  lastTimestamp = timestamp;

  if (!shotKind) {
    if (input.takePause() && (race.state === 'racing' || paused)) paused = !paused;
    if (input.takeMute()) sound.toggleMute();
    if (!paused) {
      if (race.state === 'title' && input.takeConfirm()) {
        sound.ensureStarted();
        race.startCountdown();
      } else if (race.state === 'finished' && input.takeConfirm()) {
        sound.ensureStarted();
        race.startCountdown();
      } else {
        race.update(dt, input, sound);
      }
    }
    sound.setEngine(race.player.speed / (SEGMENT_LENGTH * 62), race.state === 'racing');
  }

  renderRaceScene(timestamp);
  if (shotKind === 'finish' || race.state === 'finished') drawFinishConfetti(ctx, WIDTH, HEIGHT);
  if (race.state !== 'title') drawHud(ctx, WIDTH, HEIGHT, race, minimap);
  if (race.state === 'title' && !shotKind) drawTitleScreen(ctx, WIDTH, HEIGHT);
  if (race.state === 'countdown') drawCountdown(ctx, WIDTH, HEIGHT, race);
  if (race.state === 'finished') drawFinishScreen(ctx, WIDTH, HEIGHT, race);
  if (paused) drawPaused(ctx, WIDTH, HEIGHT);

  if (statusEl) {
    statusEl.textContent = race.state === 'title'
      ? 'Arus Deras GP: press Enter to race'
      : `Lap ${race.player.lap} of 3, position ${race.currentStanding()} of 6, speed ${race.speedKmh()} kilometres per hour`;
  }
  if (shotKind) window.__shotReady = true;
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
