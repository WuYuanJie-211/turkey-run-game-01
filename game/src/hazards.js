// GRAVY RUN — the room dangers: rolling barrels, the oven heat band, the
// knife volley from the block, the moving serving cart, and thrown cleavers
// stuck in the floor. Every one of them telegraphs for at least 350 ms
// before it can hurt, and a hazard that whistles past within 20 px pays a
// near-miss bonus once per pass.
import { FIELD, TUNING } from './config.js';

function pathLength(path) {
  let total = 0;
  for (let i = 0; i < path.length; i += 1) {
    const a = path[i];
    const b = path[(i + 1) % path.length];
    total += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return total;
}

function pointOnPath(path, total, d) {
  let left = ((d % total) + total) % total;
  for (let i = 0; i < path.length; i += 1) {
    const a = path[i];
    const b = path[(i + 1) % path.length];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= seg) {
      const t = seg === 0 ? 0 : left / seg;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    left -= seg;
  }
  return { x: path[0].x, y: path[0].y };
}

export function makeHazards(room) {
  const barrels = room.barrels.map((b) => {
    const total = pathLength(b.path);
    return { path: b.path, total, dist: b.at * total, x: b.path[0].x, y: b.path[0].y, r: 18, nearMiss: false };
  });
  return {
    barrels,
    ovenT: 0,
    knifeTimer: 1.6,
    knifeTele: null,
    knives: [],
    knifeLane: 0,
    cart: room.cart ? { x: room.cart.x, y: room.cart.y, w: room.cart.w, h: room.cart.h, minX: room.cart.minX, maxX: room.cart.maxX, dir: room.cart.dir } : null,
    cleavers: [],
  };
}

function nearMissCheck(h, dist, events, label) {
  if (!h.nearMiss && dist < 62) {
    h.nearMiss = true;
    events.push({ type: 'nearMiss', source: label });
  }
  if (dist > 140) h.nearMiss = false;
}

export function updateHazards(hz, room, turkey, dt, rng, events) {
  // Barrels roll their fixed loops.
  for (const b of hz.barrels) {
    b.dist += TUNING.barrelSpeed * dt;
    const p = pointOnPath(b.path, b.total, b.dist);
    b.x = p.x;
    b.y = p.y;
    const d = Math.hypot(turkey.x - b.x, turkey.y - b.y);
    if (d < b.r + turkey.r) {
      events.push({ type: 'hit', source: 'barrel', x: b.x, y: b.y });
    } else {
      nearMissCheck(b, d, events, 'barrel');
    }
  }

  // Oven: warn (glow) 0.8 s, hot 1.2 s, cool 0.4 s, then repeat.
  if (room.oven) {
    hz.ovenT = (hz.ovenT + dt) % TUNING.ovenCycle;
    const band = room.oven.band;
    const hot = hz.ovenT >= TUNING.ovenWarn && hz.ovenT < TUNING.ovenWarn + TUNING.ovenHot;
    if (hot && turkey.x > band.x && turkey.x < band.x + band.w && turkey.y > band.y && turkey.y < band.y + band.h) {
      events.push({ type: 'hit', source: 'oven', x: turkey.x, y: band.y + band.h / 2 });
    }
  }

  // Knives: telegraph a lane, then one knife streaks across the room.
  if (room.knifeBlock) {
    if (hz.knifeTele) {
      hz.knifeTele.t -= dt;
      if (hz.knifeTele.t <= 0) {
        hz.knives.push({ x: room.knifeBlock.x, y: hz.knifeTele.y, vx: -TUNING.knifeSpeed, nearMiss: false, gone: false });
        hz.knifeTele = null;
      }
    } else {
      hz.knifeTimer -= dt;
      if (hz.knifeTimer <= 0) {
        hz.knifeTimer = TUNING.knifeInterval;
        const lanes = [210, 330, 450, 570];
        const y = lanes[hz.knifeLane % lanes.length] + (rng() * 40 - 20);
        hz.knifeLane += 1;
        hz.knifeTele = { y, t: TUNING.knifeTelegraph };
      }
    }
    for (const k of hz.knives) {
      k.x += k.vx * dt;
      const d = Math.hypot(turkey.x - k.x, turkey.y - k.y);
      if (d < turkey.r + 10) {
        events.push({ type: 'hit', source: 'knife', x: k.x, y: k.y });
        k.gone = true;
      } else if (!k.nearMiss && d < 46) {
        k.nearMiss = true;
        events.push({ type: 'nearMiss', source: 'knife' });
      }
      if (k.x < FIELD.x0 - 30) k.gone = true;
    }
    hz.knives = hz.knives.filter((k) => !k.gone);
  }

  // Serving cart shuttles back and forth.
  if (hz.cart) {
    const c = hz.cart;
    c.x += c.dir * TUNING.cartSpeed * dt;
    if (c.x < c.minX) { c.x = c.minX; c.dir = 1; }
    if (c.x > c.maxX) { c.x = c.maxX; c.dir = -1; }
    const cx = Math.max(c.x, Math.min(turkey.x, c.x + c.w));
    const cy = Math.max(c.y, Math.min(turkey.y, c.y + c.h));
    if (Math.hypot(turkey.x - cx, turkey.y - cy) < turkey.r) {
      events.push({ type: 'hit', source: 'cart', x: c.x + c.w / 2, y: c.y + c.h / 2 });
    }
  }

  // Thrown cleavers fly straight, stick in the floor, and stay dangerous.
  for (const c of hz.cleavers) {
    if (!c.stuck) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      const dx = c.tx - c.x;
      const dy = c.ty - c.y;
      if (Math.hypot(dx, dy) < TUNING.cleaverSpeed * dt + 4 || Math.hypot(dx, dy) < 6) {
        c.x = c.tx;
        c.y = c.ty;
        c.stuck = true;
        c.t = 3;
      }
    } else {
      c.t -= dt;
    }
    if (Math.hypot(turkey.x - c.x, turkey.y - c.y) < turkey.r + 10) {
      events.push({ type: 'hit', source: 'cleaver', x: c.x, y: c.y });
    }
  }
  hz.cleavers = hz.cleavers.filter((c) => !c.stuck || c.t > 0);
}

export function throwCleaver(hz, x, y, tx, ty) {
  const dx = tx - x;
  const dy = ty - y;
  const len = Math.hypot(dx, dy) || 1;
  hz.cleavers.push({
    x, y, tx, ty,
    vx: (dx / len) * TUNING.cleaverSpeed,
    vy: (dy / len) * TUNING.cleaverSpeed,
    stuck: false, t: 0,
  });
}

export function ovenHot(hz) {
  return hz.ovenT >= TUNING.ovenWarn && hz.ovenT < TUNING.ovenWarn + TUNING.ovenHot;
}

export function ovenWarn(hz) {
  return hz.ovenT < TUNING.ovenWarn;
}
