// track.js — the Arus Deras coastal circuit as a list of road segments.
// Each segment is one slice of road: it carries the curve that bends it,
// the height it climbs to, the scenery pinned to its sides and whether it
// belongs to the start gantry, a checkpoint gate or the finish line.

export const SEGMENT_LENGTH = 200;
export const RUMBLE_LENGTH = 3;
export const TRACK_SECTIONS = [
  // [length, curve, hill] — the lap's story: start straight, sea sweeper,
  // cliff climb, palm chicane, harbour hairpin, home straight.
  { length: 30, curve: 0, hill: 0, name: 'start' },
  { length: 36, curve: 2, hill: 6, name: 'sea-sweeper' },
  { length: 24, curve: 0, hill: -4, name: 'dip' },
  { length: 44, curve: -4, hill: 14, name: 'cliff-climb' },
  { length: 28, curve: 0, hill: -10, name: 'crest' },
  { length: 22, curve: 4, hill: 0, name: 'palm-right' },
  { length: 22, curve: -4, hill: 0, name: 'palm-left' },
  { length: 30, curve: 0, hill: 4, name: 'village' },
  { length: 40, curve: 6, hill: -6, name: 'harbour-hairpin' },
  { length: 26, curve: 0, hill: 0, name: 'promenade' },
  { length: 34, curve: -2, hill: 8, name: 'lighthouse-bend' },
  // The hills of all sections sum to zero, so the road's height meets
  // itself exactly where the lap wraps back to the start.
  { length: 30, curve: 0, hill: -12, name: 'home-straight' },
];

export function buildTrack() {
  const segments = [];
  let lastY = 0;
  const addSegment = (curve, y, sectionName) => {
    const n = segments.length;
    segments.push({
      index: n,
      curve,
      p1: { world: { y: lastY, z: n * SEGMENT_LENGTH }, camera: { x: 0, y: 0, z: 0 }, screen: { x: 0, y: 0, w: 0, scale: 0 } },
      p2: { world: { y, z: (n + 1) * SEGMENT_LENGTH }, camera: { x: 0, y: 0, z: 0 }, screen: { x: 0, y: 0, w: 0, scale: 0 } },
      section: sectionName,
      scenery: [],
      cars: [],
      isStart: false,
      isFinish: false,
      isCheckpoint: false,
    });
    lastY = y;
  };
  const addRoad = (enter, hold, leave, curve, hill, sectionName) => {
    const startY = lastY;
    const endY = startY + hill * SEGMENT_LENGTH * 0.6;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) {
      addSegment(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total), sectionName);
    }
    for (let n = 0; n < hold; n++) {
      addSegment(curve, easeInOut(startY, endY, (enter + n) / total), sectionName);
    }
    for (let n = 0; n < leave; n++) {
      addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total), sectionName);
    }
  };

  for (const section of TRACK_SECTIONS) {
    const enter = Math.floor(section.length * 0.3);
    const leave = Math.floor(section.length * 0.3);
    const hold = section.length - enter - leave;
    addRoad(enter, hold, leave, section.curve, section.hill, section.name);
  }

  decorateTrack(segments);
  return segments;
}

function decorateTrack(segments) {
  const total = segments.length;
  segments[2].isStart = true;
  segments[3].isFinish = true;
  segments[4].isFinish = true;
  const checkpointEvery = Math.floor(total / 3);
  for (let i = checkpointEvery; i < total; i += checkpointEvery) {
    segments[i].isCheckpoint = true;
    segments[i + 1].isCheckpoint = true;
  }
  for (let n = 0; n < total; n++) {
    const seg = segments[n];
    // Palms lean over the right-hand cliff side, rocks and buoys dot the
    // sea side; spacing varies so the coast never looks stamped out.
    if (n % 7 === 3) seg.scenery.push({ kind: 'palm', side: 1, offset: 2.05 + (n % 3) * 0.4, lean: 0.2 });
    if (n % 11 === 5) seg.scenery.push({ kind: 'palm', side: 1, offset: 2.9, lean: -0.12 });
    if (n % 9 === 4) seg.scenery.push({ kind: 'rock', side: -1, offset: 2.4 + (n % 4) * 0.4 });
    if (n % 13 === 6) seg.scenery.push({ kind: 'buoy', side: -1, offset: 3.6 });
    if (n % 17 === 8) seg.scenery.push({ kind: 'banner', side: 1, offset: 2.1 });
    if (n % 19 === 9) seg.scenery.push({ kind: 'hut', side: 1, offset: 4.0 });
    if (seg.isCheckpoint) seg.scenery.push({ kind: 'gate', side: 0, offset: 0 });
    if (seg.isStart) seg.scenery.push({ kind: 'gantry', side: 0, offset: 0 });
  }
}

export function easeIn(a, b, t) {
  return a + (b - a) * t * t;
}

export function easeInOut(a, b, t) {
  return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);
}

export function trackLengthOf(segments) {
  return segments.length * SEGMENT_LENGTH;
}

// A flat outline of the lap for the minimap: integrate the curve of every
// segment into a heading, then walk forward step by step.
export function buildMinimapOutline(segments) {
  // A closed loop around an ellipse: each sampled segment takes the next
  // equal share of the lap's angle, and its radius swells where the road
  // curves hard or climbs, so the hairpin and the climb read as bumps on
  // the outline while the loop always closes.
  const points = [];
  const sampledCount = Math.ceil(segments.length / 6);
  for (let k = 0; k < sampledCount; k++) {
    const seg = segments[k * 6];
    const theta = (k / sampledCount) * Math.PI * 2 - Math.PI / 2;
    const radius = 1 + seg.curve * 0.055 + Math.sin(theta * 2) * 0.05;
    points.push({
      x: Math.cos(theta) * radius * 100,
      y: Math.sin(theta) * radius * 72,
      index: k * 6,
    });
  }
  return points;
}
