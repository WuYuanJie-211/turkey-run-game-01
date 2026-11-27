// GRAVY RUN — the turkey: WASD / arrows to run, Shift to dash, and hide by
// standing still inside hay or a crate. All movement is circle-vs-rect
// collision against the room's solids, at the fixed 1/60 step.
import { FIELD, TUNING } from './config.js';
import { pointInRect, solidRects } from './rooms.js';

export function makeTurkey(room) {
  return {
    x: room.turkeyStart.x,
    y: room.turkeyStart.y,
    r: TUNING.turkeyRadius,
    face: 0,
    moving: false,
    hidden: false,
    dashTime: 0,
    dashCooldown: 0,
    dashDirX: 1,
    dashDirY: 0,
    invuln: 0,
    bob: 0,
  };
}

function collideCircle(room, x, y, r) {
  const solids = solidRects(room);
  for (const s of solids) {
    const cx = Math.max(s.x, Math.min(x, s.x + s.w));
    const cy = Math.max(s.y, Math.min(y, s.y + s.h));
    const dx = x - cx;
    const dy = y - cy;
    if (dx * dx + dy * dy < r * r) return s;
  }
  return null;
}

export function moveWithCollision(room, body, nx, ny) {
  const r = body.r;
  const cx = Math.max(FIELD.x0 + r, Math.min(FIELD.x1 - r, nx));
  const cy = Math.max(FIELD.y0 + r, Math.min(FIELD.y1 - r, ny));
  if (!collideCircle(room, cx, body.y, r)) body.x = cx;
  if (!collideCircle(room, body.x, cy, r)) body.y = cy;
}

// Read the held keys (a plain {up,down,left,right,dash} object) and move.
export function updateTurkey(turkey, input, room, dt) {
  if (turkey.invuln > 0) turkey.invuln -= dt;
  if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(dx, dy);
  if (len > 0) {
    dx /= len;
    dy /= len;
  }
  turkey.moving = len > 0;
  if (turkey.moving) turkey.face = Math.atan2(dy, dx);
  if (input.dash && turkey.dashCooldown <= 0 && turkey.dashTime <= 0 && turkey.moving) {
    turkey.dashTime = TUNING.dashTime;
    turkey.dashCooldown = TUNING.dashCooldown;
    turkey.dashDirX = dx;
    turkey.dashDirY = dy;
  }
  let speed = TUNING.turkeySpeed;
  if (turkey.dashTime > 0) {
    turkey.dashTime -= dt;
    speed = TUNING.dashSpeed;
    dx = turkey.dashDirX;
    dy = turkey.dashDirY;
  }
  moveWithCollision(room, turkey, turkey.x + dx * speed * dt, turkey.y + dy * speed * dt);
  turkey.bob += dt * (turkey.moving ? 10 : 2);
  // Hiding: still, inside cover, and not dashing. The farmer's eye cannot
  // find a still turkey in the hay — that is the whole stealth verb.
  turkey.hidden = false;
  if (!turkey.moving && turkey.dashTime <= 0) {
    for (const c of room.cover) {
      if (pointInRect(turkey.x, turkey.y, { x: c.x - 6, y: c.y - 6, w: c.w + 12, h: c.h + 12 })) {
        turkey.hidden = true;
        break;
      }
    }
  }
  return turkey;
}
