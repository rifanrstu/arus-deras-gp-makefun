// race.js — the race itself: player physics, five rival cars, laps,
// checkpoints, positions and the finish. Pure simulation; main.js draws
// whatever this state says and render.js never touches the rules.

import { SEGMENT_LENGTH, trackLengthOf } from './track.js';

export const TOTAL_LAPS = 3;
export const MAX_SPEED = SEGMENT_LENGTH * 62;
const ACCELERATION = MAX_SPEED / 4.2;
const BRAKING = -MAX_SPEED * 0.92;
const NATURAL_DECEL = -MAX_SPEED / 6;
const OFFROAD_DECEL = -MAX_SPEED * 0.75;
const OFFROAD_LIMIT = MAX_SPEED / 4.2;
const CENTRIFUGAL = 0.315;
const CAR_LENGTH = SEGMENT_LENGTH * 2.1;

export const PLAYER_PALETTE = { main: '#ff4a24', light: '#ff8a4d', dark: '#a8240f', accent: '#ffd23e' };
export const RIVAL_DEFS = [
  { name: 'BIMA', plate: 'BMA', palette: { main: '#1f7fc4', light: '#4db2ec', dark: '#0f4d78', accent: '#f5f2ea' }, skill: 0.955, lane: -0.48 },
  { name: 'SARI', plate: 'SRI', palette: { main: '#9333c2', light: '#c05fe8', dark: '#571d75', accent: '#ffd23e' }, skill: 0.935, lane: 0.42 },
  { name: 'RATU', plate: 'RTU', palette: { main: '#0fb57c', light: '#3fe0a6', dark: '#076e4a', accent: '#f5f2ea' }, skill: 0.918, lane: -0.15 },
  { name: 'DIMAS', plate: 'DMS', palette: { main: '#f2ede2', light: '#ffffff', dark: '#a09a8d', accent: '#e33e3e' }, skill: 0.90, lane: 0.62 },
  { name: 'LALA', plate: 'LLA', palette: { main: '#f43f7f', light: '#ff85ab', dark: '#9c2050', accent: '#2d1b4e' }, skill: 0.878, lane: -0.68 },
];

export class Race {
  constructor(segments) {
    this.segments = segments;
    this.trackLength = trackLengthOf(segments);
    this.reset();
  }

  reset() {
    this.state = 'title';
    this.countdown = 0;
    this.countdownStep = -1;
    this.raceTime = 0;
    this.bannerText = '';
    this.bannerUntil = 0;
    this.player = {
      progress: 0,
      playerX: 0,
      speed: 0,
      lap: 1,
      lapStart: 0,
      lastLap: null,
      bestLap: null,
      finished: false,
      finishTime: null,
      checkpointsHit: 0,
      armedLap: false,
      offRoad: false,
      drifting: 0,
      scrapeCooldown: 0,
    };
    this.rivals = RIVAL_DEFS.map((def, i) => ({
      ...def,
      progress: -(i + 1) * CAR_LENGTH * 1.6 - (i % 2) * 260,
      startOffset: -(i + 1) * CAR_LENGTH * 1.6 - (i % 2) * 260,
      offset: def.lane,
      speed: 0,
      finished: false,
      finishTime: null,
      wanderSeed: i * 1.7 + 0.6,
    }));
    // The player starts at the back of a six-car grid: sixth on the road,
    // with the whole field to hunt down over three laps.
    this.player.progress = -(RIVAL_DEFS.length + 1) * CAR_LENGTH * 1.6 - 200;
  }

  startCountdown() {
    this.reset();
    this.state = 'countdown';
    this.countdown = 3.6;
    this.countdownStep = -1;
  }

  playerPosition() {
    return ((this.player.progress % this.trackLength) + this.trackLength) % this.trackLength;
  }

  rivalPosition(rival) {
    return ((rival.progress % this.trackLength) + this.trackLength) % this.trackLength;
  }

  segmentAt(position) {
    const index = Math.floor(position / SEGMENT_LENGTH) % this.segments.length;
    return this.segments[(index + this.segments.length) % this.segments.length];
  }

  currentStanding() {
    const all = [{ who: 'player', progress: this.player.progress }];
    for (const rival of this.rivals) all.push({ who: rival.name, progress: rival.progress });
    all.sort((a, b) => b.progress - a.progress);
    return all.findIndex((entry) => entry.who === 'player') + 1;
  }

  update(dt, input, sound) {
    if (this.state === 'countdown') {
      this.countdown -= dt;
      const step = Math.ceil(this.countdown);
      if (step !== this.countdownStep && step >= 0) {
        this.countdownStep = step;
        sound?.countdownBeep(step === 0);
      }
      if (this.countdown <= 0) {
        this.state = 'racing';
        this.player.lapStart = 0;
        this.showBanner('GO!', 0.9);
      }
      return;
    }
    if (this.state !== 'racing') return;

    this.raceTime += dt;
    const player = this.player;
    const positionBefore = this.playerPosition();
    const startSegment = this.segmentAt(player.progress);
    const speedRatio = player.speed / MAX_SPEED;
    const steer = input.steerAxis();

    // Steering bites harder as speed builds; the handbrake loosens the
    // rear so a fast corner can be drifted instead of braked away.
    const steerPower = dt * 2.15 * (input.handbrake ? 1.5 : 1);
    player.playerX += steer * steerPower * Math.max(0.25, speedRatio);
    player.playerX -= startSegment.curve * CENTRIFUGAL * speedRatio * dt * 2.4;
    player.drifting = input.handbrake && Math.abs(steer) > 0.3 && speedRatio > 0.45
      ? Math.sign(steer)
      : 0;

    player.offRoad = Math.abs(player.playerX) > 1;
    if (player.offRoad) {
      player.playerX = Math.max(-2.1, Math.min(2.1, player.playerX));
      if (player.speed > OFFROAD_LIMIT) player.speed += OFFROAD_DECEL * dt;
    } else {
      player.playerX = Math.max(-1, Math.min(1, player.playerX));
    }

    if (input.up) player.speed += ACCELERATION * dt * (input.handbrake ? 0.35 : 1);
    else if (input.down) player.speed += BRAKING * dt;
    else player.speed += NATURAL_DECEL * dt;
    if (player.drifting !== 0) player.speed += NATURAL_DECEL * 0.6 * dt;

    this.updateRivals(dt);
    this.applyCollisions(dt, sound);

    player.speed = Math.max(0, Math.min(MAX_SPEED, player.speed));
    player.progress += player.speed * dt;

    const positionAfter = this.playerPosition();
    this.watchGates(positionBefore, positionAfter, sound);
    player.scrapeCooldown = Math.max(0, player.scrapeCooldown - dt);
  }

  updateRivals(dt) {
    const playerProgress = this.player.progress;
    for (const rival of this.rivals) {
      if (rival.finished) continue;
      const seg = this.segmentAt(rival.progress);
      const curveDrag = 1 - Math.min(0.22, Math.abs(seg.curve) * 0.045);
      // Mild rubber-banding keeps the field close for a whole race: a
      // rival far behind finds a little pace, one far ahead eases off.
      const gap = rival.progress - playerProgress;
      const band = gap < -6000 ? 1.045 : gap > 9000 ? 0.955 : 1;
      const target = MAX_SPEED * rival.skill * curveDrag * band;
      const rate = rival.speed < target ? ACCELERATION * 0.82 : BRAKING * 0.5;
      rival.speed += Math.sign(target - rival.speed) * Math.min(Math.abs(target - rival.speed), Math.abs(rate) * dt);
      rival.speed = Math.max(0, Math.min(MAX_SPEED, rival.speed));
      rival.progress += rival.speed * dt;
      rival.offset = rival.lane + Math.sin(this.raceTime * 0.35 + rival.wanderSeed) * 0.14;
      if (this.rivalLapOf(rival) > TOTAL_LAPS && !rival.finished) {
        rival.finished = true;
        rival.finishTime = this.raceTime;
      }
    }
  }

  rivalLapOf(rival) {
    return Math.floor((rival.progress - rival.startOffset) / this.trackLength) + 1;
  }

  applyCollisions(dt, sound) {
    const player = this.player;
    if (player.speed <= 0) return;
    for (const rival of this.rivals) {
      const dz = rival.progress - player.progress;
      if (dz > 0 && dz < CAR_LENGTH && Math.abs(rival.offset - player.playerX) < 0.52) {
        if (player.speed > rival.speed) {
          player.speed = rival.speed * 0.94;
          if (player.scrapeCooldown <= 0) {
            sound?.scrapeNoise();
            player.scrapeCooldown = 0.5;
            this.showBanner('CONTACT!', 0.6);
          }
        }
      }
    }
  }

  watchGates(before, after, sound) {
    const player = this.player;
    const segBefore = this.segmentAt(before);
    const segAfter = this.segmentAt(after);
    if (segAfter.index === segBefore.index) return;
    if (segAfter.isCheckpoint && !segBefore.isCheckpoint) {
      player.checkpointsHit++;
      sound?.checkpointChime();
      this.showBanner('CHECKPOINT', 1.1);
    }
    if (segAfter.isFinish && !segBefore.isFinish && player.speed > 0) {
      // The grid sits behind the line, so the first crossing only arms
      // lap one's clock; every later crossing completes a lap. A lap of
      // this circuit takes well under twenty seconds at full pace, so
      // the guard is just long enough to ignore the start shuffle.
      const lapTime = this.raceTime - player.lapStart;
      if (player.armedLap && lapTime > 3) {
        player.lastLap = lapTime;
        if (player.bestLap === null || lapTime < player.bestLap) player.bestLap = lapTime;
        if (player.lap >= TOTAL_LAPS) {
          this.finishRace(sound);
          return;
        }
        player.lap++;
        player.lapStart = this.raceTime;
        sound?.lapFanfare();
        this.showBanner(`LAP ${player.lap} / ${TOTAL_LAPS}`, 1.4);
      } else {
        player.armedLap = true;
        player.lapStart = this.raceTime;
      }
    }
  }

  finishRace(sound) {
    const player = this.player;
    player.finished = true;
    player.finishTime = this.raceTime;
    this.state = 'finished';
    sound?.finishFanfare();
  }

  showBanner(text, seconds) {
    this.bannerText = text;
    this.bannerUntil = this.raceTime + seconds;
  }

  bannerVisible() {
    return this.state === 'racing' && this.raceTime <= this.bannerUntil && this.bannerText !== '';
  }

  speedKmh() {
    return Math.round((this.player.speed / MAX_SPEED) * 287);
  }

  currentLapTime() {
    return this.state === 'racing' || this.state === 'finished'
      ? this.raceTime - this.player.lapStart
      : 0;
  }

  // Deterministic scenes for screenshots: each places the field, the
  // player's speed and the lap exactly where the camera wants them.
  setupShotScene(kind) {
    this.reset();
    this.state = 'racing';
    const lapLength = this.trackLength;
    if (kind === 'grid') {
      this.raceTime = 4.2;
      // Behind the start gantry, so the chequered line and the whole
      // grid ahead are in frame.
      this.player.progress = -700;
      this.player.speed = MAX_SPEED * 0.06;
      this.rivals.forEach((rival, i) => {
        rival.progress = this.player.progress + (i + 1) * CAR_LENGTH * 1.02;
        rival.offset = [-0.42, 0.42, -0.3, 0.3, 0][i];
        rival.speed = MAX_SPEED * 0.2;
      });
      this.showBanner('GO!', 60);
    } else if (kind === 'curve') {
      this.raceTime = 15.2;
      const base = lapLength * 0.22;
      this.player.progress = base;
      this.player.playerX = -0.28;
      this.player.speed = MAX_SPEED * 0.66;
      this.player.lap = 2;
      this.player.lapStart = 7.6;
      this.player.bestLap = 7.4;
      const curveGaps = [0.9, 2.8, -1.8, 5.2, -3.8];
      this.rivals.forEach((rival, i) => {
        rival.progress = base + curveGaps[i] * CAR_LENGTH;
        rival.offset = [0.38, -0.5, 0.35, 0.6, -0.65][i];
        rival.speed = MAX_SPEED * 0.62;
      });
      this.player.drifting = 1;
    } else if (kind === 'chase') {
      this.raceTime = 21.5;
      const base = lapLength * 0.62;
      this.player.progress = base;
      this.player.playerX = 0.3;
      this.player.speed = MAX_SPEED * 0.88;
      this.player.lap = 3;
      this.player.lapStart = 14.4;
      this.player.bestLap = 7.1;
      this.player.lastLap = 7.3;
      const chaseGaps = [1.5, 3.4, -2.6, -5.2, 7.5];
      this.rivals.forEach((rival, i) => {
        rival.progress = base + chaseGaps[i] * CAR_LENGTH;
        rival.offset = [0.3, -0.45, 0.55, -0.2, 0.1][i];
        rival.speed = MAX_SPEED * 0.85;
      });
    } else if (kind === 'finish') {
      this.raceTime = 23.6;
      // Half a lap's tail before the line: the chequered band of the next
      // lap sits ~1,100 units ahead, big and unmistakably a finish line.
      this.player.progress = lapLength * 2 + lapLength - 500;
      this.player.playerX = 0.05;
      this.player.speed = MAX_SPEED * 0.81;
      this.player.lap = 3;
      this.player.lapStart = 16.2;
      this.player.bestLap = 7.1;
      this.player.lastLap = 7.4;
      this.player.checkpointsHit = 8;
      const finishGaps = [4.2, -1.8, -4.2, -5.6, -7.4];
      this.rivals.forEach((rival, i) => {
        rival.progress = this.player.progress + finishGaps[i] * CAR_LENGTH;
        rival.offset = [0.45, 0.5, -0.3, 0.65, -0.6][i];
        rival.speed = MAX_SPEED * 0.8;
      });
      this.showBanner('FINAL LAP — FINISH!', 60);
    }
  }
}

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--:--.-';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(1).padStart(4, '0')}`;
}
