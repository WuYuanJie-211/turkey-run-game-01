// GRAVY RUN — the three rooms as data. Walls are the playfield border;
// `cover` rects block the farmer's sight and hide the turkey; `corn` is the
// quota the player must collect before the exit door unlocks.
import { FIELD } from './config.js';

export const ROOMS = [
  {
    key: 'farm',
    floor: 'farm',
    turkeyStart: { x: 140, y: 620 },
    farmerStart: { x: 640, y: 200 },
    exit: { x: FIELD.x1 - 14, y: 380, side: 'right', label: 'GATE' },
    waypoints: [
      { x: 300, y: 170 },
      { x: 950, y: 190 },
      { x: 980, y: 560 },
      { x: 220, y: 480 },
    ],
    cover: [
      { x: 300, y: 200, w: 110, h: 70, kind: 'hay' },
      { x: 820, y: 420, w: 110, h: 70, kind: 'hay' },
      { x: 560, y: 520, w: 90, h: 60, kind: 'hay' },
    ],
    corn: [
      { x: 200, y: 180 },
      { x: 420, y: 560 },
      { x: 640, y: 160 },
      { x: 980, y: 240 },
      { x: 1080, y: 560 },
      { x: 760, y: 300 },
    ],
    lanterns: [],
    barrels: [],
    oven: null,
    knifeBlock: null,
    cart: null,
    decor: [
      { kind: 'fence', x: 180, y: 130 },
      { kind: 'fence', x: 980, y: 130 },
      { kind: 'tree', x: 1080, y: 150 },
      { kind: 'tree', x: 180, y: 520 },
      { kind: 'flowers', x: 500, y: 640 },
    ],
  },
  {
    key: 'barn',
    floor: 'barn',
    turkeyStart: { x: 140, y: 620 },
    farmerStart: { x: 640, y: 180 },
    exit: { x: FIELD.x1 - 14, y: 360, side: 'right', label: 'DOOR' },
    waypoints: [
      { x: 260, y: 180 },
      { x: 1000, y: 200 },
      { x: 980, y: 560 },
      { x: 300, y: 540 },
    ],
    cover: [
      { x: 280, y: 160, w: 110, h: 70, kind: 'hay' },
      { x: 880, y: 500, w: 110, h: 70, kind: 'hay' },
    ],
    corn: [
      { x: 180, y: 180 },
      { x: 520, y: 160 },
      { x: 1000, y: 200 },
      { x: 180, y: 560 },
      { x: 700, y: 360 },
      { x: 1080, y: 420 },
      { x: 880, y: 150 },
    ],
    lanterns: [
      { x: 640, y: 180, r: 95 },
      { x: 400, y: 520, r: 80 },
    ],
    barrels: [
      {
        path: [
          { x: 420, y: 250 },
          { x: 860, y: 250 },
          { x: 860, y: 460 },
          { x: 420, y: 460 },
        ],
        at: 0,
      },
      {
        path: [
          { x: 300, y: 560 },
          { x: 1000, y: 560 },
          { x: 1000, y: 630 },
          { x: 300, y: 630 },
        ],
        at: 0.5,
      },
    ],
    oven: null,
    knifeBlock: null,
    cart: null,
    decor: [
      { kind: 'beam', x: 200, y: 120 },
      { kind: 'beam', x: 900, y: 120 },
      { kind: 'pitchfork', x: 1120, y: 180 },
    ],
  },
  {
    key: 'kitchen',
    floor: 'kitchen',
    turkeyStart: { x: 140, y: 620 },
    farmerStart: { x: 640, y: 200 },
    exit: { x: FIELD.x1 - 14, y: 380, side: 'right', label: 'BACK DOOR' },
    waypoints: [
      { x: 300, y: 240 },
      { x: 950, y: 240 },
      { x: 950, y: 560 },
      { x: 300, y: 560 },
    ],
    cover: [
      { x: 240, y: 180, w: 100, h: 64, kind: 'crate' },
      { x: 900, y: 520, w: 100, h: 64, kind: 'crate' },
    ],
    corn: [
      { x: 180, y: 200 },
      { x: 420, y: 300 },
      { x: 640, y: 420 },
      { x: 900, y: 200 },
      { x: 1080, y: 440 },
      { x: 200, y: 560 },
      { x: 760, y: 600 },
      { x: 560, y: 180 },
    ],
    lanterns: [],
    barrels: [],
    oven: { x: 300, y: FIELD.y0, w: 600, h: 64, band: { x: 300, y: FIELD.y0 + 64, w: 600, h: 90 } },
    knifeBlock: { x: FIELD.x1 - 26, y: 170, w: 26, h: 90 },
    cart: { x: 280, y: 520, w: 76, h: 46, minX: 280, maxX: 920, dir: 1 },
    decor: [
      { kind: 'table', x: 520, y: 300 },
      { kind: 'table', x: 150, y: 300 },
      { kind: 'pot', x: 1020, y: 150 },
    ],
  },
];

// Rects that block the farmer's line of sight: hay bales, crates, the oven.
export function sightBlockers(room) {
  const out = [];
  for (const c of room.cover) out.push({ x: c.x, y: c.y, w: c.w, h: c.h });
  if (room.oven) out.push({ x: room.oven.x, y: room.oven.y, w: room.oven.w, h: room.oven.h });
  return out;
}

// Rects the turkey and farmer cannot walk through (cover + oven + tables).
export function solidRects(room) {
  const out = sightBlockers(room);
  for (const d of room.decor) {
    if (d.kind === 'table') out.push({ x: d.x - 55, y: d.y - 30, w: 110, h: 60 });
  }
  return out;
}

export function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}
