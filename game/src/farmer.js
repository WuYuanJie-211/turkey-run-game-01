// GRAVY RUN — the farmer: five states (patrol, chase, corner, lunge,
// search) plus the cleaver throw. He is faster than the turkey in a straight
// line, but his turn rate is capped so a juke around a corner works, and
// every dangerous thing he does is telegraphed first.
import { FIELD, TUNING } from './config.js';
import { pointInRect, sightBlockers } from './rooms.js';
import { moveWithCollision } from './turkey.js';

export function makeFarmer(room) {
  return {
    x: room.farmerStart.x,
    y: room.farmerStart.y,
    r: 18,
    angle: Math.PI / 2,
    state: 'patrol',
    wp: 0,
    pause: 0,
    suspicion: 0,
    seen: false,
    lastSeen: { x: room.farmerStart.x, y: room.farmerStart.y },
    loseTimer: 0,
    searchPoints: [],
    searchIdx: 0,
    searchTimer: 0,
    probeTimer: 0,
    probing: null,
    lungeCd: 0,
    lungePhase: 'none',
    lungeTimer: 0,
    lungeDir: 0,
    cleaverCd: 3,
    cleaverPhase: 'none',
    cleaverTimer: 0,
    cleaverTarget: null,
    huntTimer: 0,
    huntDone: false,
    stumble: 0,
  };
}

export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function turnToward(current, target, maxStep) {
  const d = angleDiff(target, current);
  if (Math.abs(d) <= maxStep) return target;
  return current + Math.sign(d) * maxStep;
}

function lineBlocked(x0, y0, x1, y1, blockers) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist / 8));
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const px = x0 + (x1 - x0) * t;
    const py = y0 + (y1 - y0) * t;
    for (const b of blockers) if (pointInRect(px, py, b)) return true;
  }
  return false;
}

// Vision: range, cone half-angle, walls and hay block it, a hidden turkey
// in cover is invisible. Returns true when the farmer can see the turkey.
export function canSee(farmer, turkey, room, stage) {
  if (turkey.hidden) return false;
  const dx = turkey.x - farmer.x;
  const dy = turkey.y - farmer.y;
  const dist = Math.hypot(dx, dy);
  if (dist > stage.visionRange) return false;
  const ang = Math.atan2(dy, dx);
  if (Math.abs(angleDiff(ang, farmer.angle)) > (stage.coneHalfDeg * Math.PI) / 180) return false;
  return !lineBlocked(farmer.x, farmer.y, turkey.x, turkey.y, sightBlockers(room));
}

function nearestExitPoint(room, x, y) {
  return { x: room.exit.x - 30, y: room.exit.y };
}

export function updateFarmer(farmer, turkey, room, stage, dt, rng, events) {
  const seen = canSee(farmer, turkey, room, stage);
  farmer.seen = seen;
  if (farmer.lungeCd > 0) farmer.lungeCd -= dt;
  if (farmer.cleaverCd > 0) farmer.cleaverCd -= dt;

  // Kitchen: 4 s after entry he stops patrolling and starts hunting.
  if (room.key === 'kitchen' && !farmer.huntDone) {
    farmer.huntTimer += dt;
    if (farmer.huntTimer >= TUNING.kitchenHuntDelay) {
      farmer.huntDone = true;
      if (farmer.state === 'patrol') {
        farmer.suspicion = 1;
        events.push({ type: 'hunt' });
      }
    }
  }

  // Suspicion: fills fast up close, decays when the turkey is out of sight.
  // "?" always comes before "!" because the thresholds are ordered.
  if (seen) {
    const dist = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y);
    const close = 1.6 - dist / stage.visionRange;
    farmer.suspicion = Math.min(1, farmer.suspicion + TUNING.suspicionFill * Math.max(0.5, close) * dt);
    farmer.lastSeen = { x: turkey.x, y: turkey.y };
    farmer.loseTimer = 0;
  } else {
    farmer.suspicion = Math.max(0, farmer.suspicion - TUNING.suspicionDecay * dt);
  }

  if (farmer.state === 'patrol' && farmer.suspicion >= TUNING.spottedAt) {
    farmer.state = 'chase';
    farmer.loseTimer = 0;
    events.push({ type: 'spotted' });
  }

  if (farmer.state === 'patrol') {
    const slow = farmer.suspicion >= TUNING.questionAt ? 0.6 : 1;
    // Suspicious ("?"): he stops and stares at what he thought he saw,
    // so a careless turkey in his cone fills the meter to "!".
    if (farmer.suspicion >= TUNING.questionAt && seen) {
      const stare = Math.atan2(turkey.y - farmer.y, turkey.x - farmer.x);
      farmer.angle = turnToward(farmer.angle, stare, (TUNING.patrolTurnDeg * Math.PI / 180) * dt);
      return;
    }
    const wp = room.waypoints[farmer.wp];
    if (farmer.pause > 0) {
      farmer.pause -= dt;
    } else {
      const target = Math.atan2(wp.y - farmer.y, wp.x - farmer.x);
      farmer.angle = turnToward(farmer.angle, target, (TUNING.patrolTurnDeg * Math.PI / 180) * dt);
      const dist = Math.hypot(wp.x - farmer.x, wp.y - farmer.y);
      if (dist < 10) {
        farmer.wp = (farmer.wp + 1) % room.waypoints.length;
        farmer.pause = TUNING.patrolPause;
      } else {
        moveWithCollision(room, farmer, farmer.x + Math.cos(farmer.angle) * stage.patrolSpeed * slow * dt, farmer.y + Math.sin(farmer.angle) * stage.patrolSpeed * slow * dt);
      }
    }
    return;
  }

  if (farmer.state === 'chase') {
    if (!seen) {
      farmer.loseTimer += dt;
      if (farmer.loseTimer >= TUNING.loseSightTime) {
        farmer.state = 'search';
        farmer.searchTimer = 0;
        farmer.searchIdx = 0;
        farmer.probing = null;
        farmer.searchPoints = [farmer.lastSeen];
        for (let i = 0; i < 3; i += 1) {
          const a = (i / 3) * Math.PI * 2 + rng() * 0.6;
          farmer.searchPoints.push({
            x: Math.max(FIELD.x0 + 40, Math.min(FIELD.x1 - 40, farmer.lastSeen.x + Math.cos(a) * 170)),
            y: Math.max(FIELD.y0 + 40, Math.min(FIELD.y1 - 40, farmer.lastSeen.y + Math.sin(a) * 130)),
          });
        }
        // Cleaver throw (barn and kitchen only): only when sight is lost,
        // 0.5 s telegraph, then a straight throw at the last seen point.
        if (stage.cleaver && farmer.cleaverCd <= 0) {
          farmer.cleaverPhase = 'tele';
          farmer.cleaverTimer = TUNING.cleaverTelegraph;
          farmer.cleaverTarget = { x: farmer.lastSeen.x, y: farmer.lastSeen.y };
          farmer.cleaverCd = TUNING.cleaverCooldown;
        }
        return;
      }
    }
    // Lunge: in range, facing the turkey, cooldown ready.
    if (farmer.lungePhase === 'none' && farmer.lungeCd <= 0) {
      const dist = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y);
      const ang = Math.atan2(turkey.y - farmer.y, turkey.x - farmer.x);
      if (dist <= TUNING.lungeRange && Math.abs(angleDiff(ang, farmer.angle)) <= (TUNING.lungeAngleDeg * Math.PI) / 180) {
        farmer.lungePhase = 'tele';
        farmer.lungeTimer = TUNING.lungeTelegraph;
        farmer.lungeDir = ang;
        events.push({ type: 'lungeTele' });
      }
    }
    if (farmer.lungePhase === 'tele') {
      farmer.lungeTimer -= dt;
      farmer.angle = turnToward(farmer.angle, farmer.lungeDir, (TUNING.chaseTurnDeg * Math.PI / 180) * dt * 0.3);
      if (farmer.lungeTimer <= 0) {
        farmer.lungePhase = 'rush';
        farmer.lungeTimer = TUNING.lungeTime;
        events.push({ type: 'lunge' });
      }
      return;
    }
    if (farmer.lungePhase === 'rush') {
      farmer.lungeTimer -= dt;
      moveWithCollision(room, farmer, farmer.x + Math.cos(farmer.lungeDir) * TUNING.lungeSpeed * dt, farmer.y + Math.sin(farmer.lungeDir) * TUNING.lungeSpeed * dt);
      if (Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y) < farmer.r + turkey.r + 4) {
        events.push({ type: 'caught' });
        farmer.lungePhase = 'none';
        farmer.lungeCd = stage.lungeCooldown;
        return;
      }
      if (farmer.lungeTimer <= 0) {
        // A missed lunge always costs him a stumble — the fairness valve.
        farmer.lungePhase = 'stumble';
        farmer.lungeTimer = TUNING.stumbleTime;
      }
      return;
    }
    if (farmer.lungePhase === 'stumble') {
      farmer.lungeTimer -= dt;
      if (farmer.lungeTimer <= 0) {
        farmer.lungePhase = 'none';
        farmer.lungeCd = stage.lungeCooldown;
      }
      return;
    }
    // Chase movement: a fleeing turkey within 110 px gets cornered — he
    // aims between the turkey and the nearest exit instead of straight at
    // it. A turkey standing still gets chased directly.
    let tx = turkey.x;
    let ty = turkey.y;
    const distT = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y);
    if (distT <= TUNING.cornerRange && turkey.moving) {
      const exit = nearestExitPoint(room, turkey.x, turkey.y);
      tx = (turkey.x + exit.x) / 2;
      ty = (turkey.y + exit.y) / 2;
    }
    const target = Math.atan2(ty - farmer.y, tx - farmer.x);
    farmer.angle = turnToward(farmer.angle, target, (TUNING.chaseTurnDeg * Math.PI / 180) * dt);
    moveWithCollision(room, farmer, farmer.x + Math.cos(farmer.angle) * stage.chaseSpeed * dt, farmer.y + Math.sin(farmer.angle) * stage.chaseSpeed * dt);
    if (distT < farmer.r + turkey.r + 2) events.push({ type: 'caught' });
    return;
  }

  if (farmer.state === 'search') {
    farmer.searchTimer += dt;
    if (farmer.cleaverPhase === 'tele') {
      farmer.cleaverTimer -= dt;
      if (farmer.cleaverTimer <= 0) {
        farmer.cleaverPhase = 'none';
        events.push({ type: 'cleaver', x: farmer.x, y: farmer.y, tx: farmer.cleaverTarget.x, ty: farmer.cleaverTarget.y });
      }
      return;
    }
    if (farmer.searchTimer >= TUNING.searchTime) {
      farmer.state = 'patrol';
      farmer.suspicion = 0;
      farmer.wp = 0;
      if (turkey.hidden) events.push({ type: 'slippery' });
      return;
    }
    if (farmer.probing) {
      farmer.probeTimer -= dt;
      if (farmer.probeTimer <= 0) {
        // He probed this hay bale: a turkey hiding in it is found.
        if (turkey.hidden && pointInRect(turkey.x, turkey.y, farmer.probing)) {
          farmer.state = 'chase';
          farmer.suspicion = 1;
          farmer.probing = null;
          events.push({ type: 'found' });
          return;
        }
        farmer.probing = null;
        farmer.searchIdx += 1;
      }
      return;
    }
    const pt = farmer.searchPoints[Math.min(farmer.searchIdx, farmer.searchPoints.length - 1)];
    const dist = Math.hypot(pt.x - farmer.x, pt.y - farmer.y);
    if (dist < 14) {
      // At a probe point: check the nearest hay bale, if one is close.
      let near = null;
      for (const c of room.cover) {
        const cx = c.x + c.w / 2;
        const cy = c.y + c.h / 2;
        if (Math.hypot(cx - farmer.x, cy - farmer.y) < 130) { near = { x: c.x - 6, y: c.y - 6, w: c.w + 12, h: c.h + 12 }; break; }
      }
      if (near) {
        farmer.probing = near;
        farmer.probeTimer = TUNING.probeTime;
      } else {
        farmer.searchIdx += 1;
      }
      return;
    }
    const target = Math.atan2(pt.y - farmer.y, pt.x - farmer.x);
    farmer.angle = turnToward(farmer.angle, target, (TUNING.patrolTurnDeg * Math.PI / 180) * dt);
    moveWithCollision(room, farmer, farmer.x + Math.cos(farmer.angle) * stage.patrolSpeed * dt, farmer.y + Math.sin(farmer.angle) * stage.patrolSpeed * dt);
  }
}
