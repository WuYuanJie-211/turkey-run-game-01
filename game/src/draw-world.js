// GRAVY RUN — the room and the HUD. Flat vector, 3 px ink outlines,
// two-tone shading, the autumn palette from config. The HUD is drawn on
// the canvas: score top-left, room name and corn pips centre, feathers
// top-right, dash arc bottom-left, one contextual hint bottom-right.
import { FIELD, PALETTE, TUNING } from './config.js';
import { ovenHot, ovenWarn } from './hazards.js';

function frame(ctx) {
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(8, 8, 1264, 704);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 1264, 704);
}

function floorTiles(ctx, room) {
  if (room.floor === 'farm') {
    ctx.fillStyle = PALETTE.floorFarm;
    ctx.fillRect(FIELD.x0, FIELD.y0, FIELD.x1 - FIELD.x0, FIELD.y1 - FIELD.y0);
    ctx.fillStyle = 'rgba(108, 123, 75, 0.5)';
    for (let x = FIELD.x0 + 30; x < FIELD.x1; x += 90) {
      for (let y = FIELD.y0 + 30; y < FIELD.y1; y += 80) {
        ctx.beginPath();
        ctx.ellipse(x, y, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (room.floor === 'barn') {
    ctx.fillStyle = PALETTE.floorBarn;
    ctx.fillRect(FIELD.x0, FIELD.y0, FIELD.x1 - FIELD.x0, FIELD.y1 - FIELD.y0);
    ctx.strokeStyle = 'rgba(36, 22, 17, 0.35)';
    ctx.lineWidth = 2;
    for (let y = FIELD.y0 + 60; y < FIELD.y1; y += 60) {
      ctx.beginPath();
      ctx.moveTo(FIELD.x0, y);
      ctx.lineTo(FIELD.x1, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = PALETTE.floorKitchen;
    ctx.fillRect(FIELD.x0, FIELD.y0, FIELD.x1 - FIELD.x0, FIELD.y1 - FIELD.y0);
    ctx.strokeStyle = 'rgba(36, 22, 17, 0.25)';
    ctx.lineWidth = 2;
    for (let x = FIELD.x0; x <= FIELD.x1; x += 76) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.y0);
      ctx.lineTo(x, FIELD.y1);
      ctx.stroke();
    }
    for (let y = FIELD.y0; y <= FIELD.y1; y += 76) {
      ctx.beginPath();
      ctx.moveTo(FIELD.x0, y);
      ctx.lineTo(FIELD.x1, y);
      ctx.stroke();
    }
  }
}

function drawHay(ctx, c) {
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.roundRect(c.x, c.y, c.w, c.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(36, 22, 17, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(c.x + 12 + i * 24, c.y + 8);
    ctx.lineTo(c.x + 20 + i * 24, c.y + c.h - 8);
    ctx.stroke();
  }
}

function drawCrate(ctx, c) {
  ctx.fillStyle = PALETTE.wood;
  ctx.beginPath();
  ctx.roundRect(c.x, c.y, c.w, c.h, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(c.x, c.y);
  ctx.lineTo(c.x + c.w, c.y + c.h);
  ctx.moveTo(c.x + c.w, c.y);
  ctx.lineTo(c.x, c.y + c.h);
  ctx.strokeStyle = 'rgba(36, 22, 17, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawCorn(ctx, x, y, taken) {
  if (taken) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.3);
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.butter;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(36, 22, 17, 0.5)';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 4, -9);
    ctx.lineTo(i * 4, 9);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(9, -8, 4, 9, 0.6, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.sage;
  ctx.fill();
  ctx.restore();
}

function drawExit(ctx, room, unlocked, tick) {
  const e = room.exit;
  const x = FIELD.x1 - 22;
  const y = e.y - 46;
  ctx.fillStyle = unlocked ? PALETTE.butter : '#7A6A55';
  ctx.beginPath();
  ctx.roundRect(x, y, 22, 92, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 15, y + 46, 3, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.ink;
  ctx.fill();
  // Door label, written vertically along the door so it never collides
  // with the LOCKED / EXIT OPEN! line.
  ctx.save();
  ctx.translate(x + 11, e.y);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(e.label, 0, 4);
  ctx.restore();
  if (unlocked) {
    const bob = Math.sin(tick * 0.12) * 5;
    ctx.fillStyle = PALETTE.alert;
    ctx.beginPath();
    ctx.moveTo(x - 18 + bob, e.y - 12);
    ctx.lineTo(x - 18 + bob, e.y + 12);
    ctx.lineTo(x - 38 + bob, e.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.butter;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('EXIT OPEN!', x - 90, e.y - 52);
  } else {
    // LOCKED in white with a dark ink outline, so it reads on cream tiles.
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.strokeText('LOCKED', x - 40, e.y + 64);
    ctx.fillText('LOCKED', x - 40, e.y + 64);
  }
}

function drawOven(ctx, room, hz, tick) {
  const o = room.oven;
  if (!o) return;
  const hot = ovenHot(hz);
  const warn = ovenWarn(hz);
  // Heat band below the oven.
  const band = o.band;
  const pulse = 0.25 + 0.2 * Math.sin(tick * 0.2);
  ctx.fillStyle = hot ? `rgba(226, 112, 30, 0.55)` : warn ? `rgba(226, 112, 30, ${pulse})` : 'rgba(226, 112, 30, 0.10)';
  ctx.fillRect(band.x, band.y, band.w, band.h);
  ctx.strokeStyle = hot ? PALETTE.alert : PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(band.x, band.y, band.w, band.h);
  if (hot) {
    ctx.fillStyle = PALETTE.alert;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT! HOT! HOT!', band.x + band.w / 2, band.y + band.h / 2 + 6);
  } else if (warn) {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVEN HEATING…', band.x + band.w / 2, band.y + band.h / 2 + 5);
  }
  // The oven box itself.
  ctx.fillStyle = '#5A5A5A';
  ctx.fillRect(o.x, o.y, o.w, o.h);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(o.x, o.y, o.w, o.h);
  ctx.fillStyle = hot ? PALETTE.pumpkin : '#3A3A3A';
  ctx.fillRect(o.x + 30, o.y + 12, o.w - 60, o.h - 24);
  ctx.strokeRect(o.x + 30, o.y + 12, o.w - 60, o.h - 24);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('OVEN', o.x + o.w / 2, o.y + 38);
}

function drawKnifeBlock(ctx, room, hz) {
  const b = room.knifeBlock;
  if (!b) return;
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(b.x + 13, b.y + 45);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('KNIVES', 0, 4);
  ctx.restore();
  if (hz.knifeTele) {
    ctx.strokeStyle = PALETTE.alert;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(b.x, hz.knifeTele.y);
    ctx.lineTo(FIELD.x0, hz.knifeTele.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.alert;
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('!', b.x - 70, hz.knifeTele.y + 5);
  }
  for (const k of hz.knives) {
    ctx.save();
    ctx.translate(k.x, k.y);
    // Warm motion streak trailing behind the blade.
    ctx.strokeStyle = 'rgba(226, 112, 30, 0.75)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(110, 0);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244, 192, 90, 0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(88, 0);
    ctx.stroke();
    // Blade, about twice the old size: steel, pointed at the leading
    // (left) edge, dark ink outline.
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.lineTo(8, -10);
    ctx.lineTo(8, 10);
    ctx.closePath();
    ctx.fillStyle = '#EDE6D6';
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Wooden handle trailing on the right.
    ctx.fillStyle = PALETTE.woodDark;
    ctx.beginPath();
    ctx.roundRect(8, -6, 20, 12, 3);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
}

function drawCart(ctx, hz) {
  const c = hz.cart;
  if (!c) return;
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.roundRect(c.x, c.y, c.w, c.h, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c.x + 14, c.y + c.h, 6, 0, Math.PI * 2);
  ctx.arc(c.x + c.w - 14, c.y + c.h, 6, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.ink;
  ctx.fill();
  ctx.fillStyle = PALETTE.pumpkin;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CART', c.x + c.w / 2, c.y + c.h / 2 + 4);
}

function drawBarrel(ctx, b) {
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.wood;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r - 6, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(36, 22, 17, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawRoom(ctx, room, hz, state, tick) {
  frame(ctx);
  floorTiles(ctx, room);
  // Lantern light pools (barn).
  for (const l of room.lanterns) {
    const g = ctx.createRadialGradient(l.x, l.y, 10, l.x, l.y, l.r);
    g.addColorStop(0, 'rgba(244, 192, 90, 0.35)');
    g.addColorStop(1, 'rgba(244, 192, 90, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Decor.
  ctx.fillStyle = PALETTE.sage;
  for (const d of room.decor) {
    if (d.kind === 'tree') {
      // Filled canopy: a dark green mass with lighter foliage bumps and
      // an ink rim, so it reads as a tree and not a hollow ring.
      ctx.beginPath();
      ctx.arc(d.x, d.y, 34, 0, Math.PI * 2);
      ctx.fillStyle = '#4A5D2F';
      ctx.fill();
      ctx.fillStyle = '#5E7A3A';
      for (const [ox, oy, r] of [[-12, -8, 12], [10, -10, 11], [0, 8, 13]]) {
        ctx.beginPath();
        ctx.arc(d.x + ox, d.y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(d.x, d.y, 34, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(d.x - 4, d.y + 20, 8, 22);
      ctx.fillStyle = PALETTE.sage;
    } else if (d.kind === 'fence') {
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(d.x - 30, d.y - 8, 60, 6);
      ctx.fillRect(d.x - 30, d.y + 4, 60, 6);
      ctx.fillRect(d.x - 28, d.y - 16, 7, 32);
      ctx.fillRect(d.x + 21, d.y - 16, 7, 32);
      ctx.fillStyle = PALETTE.sage;
    } else if (d.kind === 'table') {
      ctx.fillStyle = PALETTE.wood;
      ctx.beginPath();
      ctx.roundRect(d.x - 55, d.y - 30, 110, 60, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (d.kind === 'pot') {
      ctx.beginPath();
      ctx.arc(d.x, d.y, 16, 0, Math.PI * 2);
      ctx.fillStyle = '#5A5A5A';
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (d.kind === 'beam') {
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(d.x - 8, d.y - 30, 16, 60);
    } else if (d.kind === 'pitchfork') {
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y - 24);
      ctx.lineTo(d.x, d.y + 24);
      ctx.moveTo(d.x - 8, d.y - 24);
      ctx.lineTo(d.x - 8, d.y - 8);
      ctx.moveTo(d.x + 8, d.y - 24);
      ctx.lineTo(d.x + 8, d.y - 8);
      ctx.stroke();
    } else if (d.kind === 'flowers') {
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc(d.x + i * 16, d.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 ? PALETTE.alert : PALETTE.butter;
        ctx.fill();
      }
      ctx.fillStyle = PALETTE.sage;
    }
  }
  drawOven(ctx, room, hz, tick);
  drawKnifeBlock(ctx, room, hz);
  for (const c of room.cover) {
    if (c.kind === 'hay') drawHay(ctx, c);
    else drawCrate(ctx, c);
  }
  for (const b of hz.barrels) drawBarrel(ctx, b);
  drawCart(ctx, hz);
  // Stuck cleavers.
  for (const c of hz.cleavers) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.stuck ? 0.7 : Math.atan2(c.vy, c.vx));
    ctx.beginPath();
    ctx.rect(-2, -4, 18, 12);
    ctx.fillStyle = PALETTE.cream;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
    if (!c.stuck) {
      ctx.strokeStyle = 'rgba(36, 22, 17, 0.4)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(c.x - c.vx * 0.05, c.y - c.vy * 0.05);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }
  }
  // Corn.
  for (let i = 0; i < room.corn.length; i += 1) {
    const taken = state.cornTaken[i] || state.droppedCorn.some((d) => d.slot === i && d.taken);
    drawCorn(ctx, room.corn[i].x, room.corn[i].y, taken);
  }
  for (const d of state.droppedCorn) {
    if (!d.taken) drawCorn(ctx, d.x, d.y, false);
  }
  drawExit(ctx, room, state.cornCount >= state.quota || state.showExitArrow, tick);
}

export function drawHud(ctx, state, stage, tick) {
  ctx.fillStyle = 'rgba(36, 22, 17, 0.92)';
  ctx.fillRect(0, 0, 1280, 72);
  ctx.fillStyle = PALETTE.cream;
  ctx.textBaseline = 'middle';
  // Score, top-left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`SCORE ${state.score}`, 24, 26);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = PALETTE.butter;
  ctx.fillText(`BEST ${state.best}`, 24, 54);
  // Room name + corn pips, centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`${stage.name}  ·  ROOM ${state.roomIndex + 1} OF 3`, 640, 24);
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = state.cornCount >= state.quota ? PALETTE.butter : PALETTE.cream;
  let pips = '';
  for (let i = 0; i < state.quota; i += 1) pips += i < state.cornCount ? '●' : '○';
  ctx.fillText(`CORN ${pips} ${state.cornCount}/${state.quota}`, 640, 52);
  // Feathers, top-right: ~30% larger so they read at thumbnail size.
  ctx.textAlign = 'right';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('FEATHERS', 1256, 22);
  for (let i = 0; i < 3; i += 1) {
    const x = 1214 - i * 32;
    const y = 48;
    ctx.beginPath();
    ctx.ellipse(x, y, 14, 8, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = i < state.feathers ? PALETTE.alert : 'rgba(251, 239, 220, 0.25)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Dash arc, bottom-left.
  const cx = 52;
  const cy = 676;
  const frac = state.turkey ? 1 - Math.max(0, state.turkey.dashCooldown) / TUNING.dashCooldown : 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(36, 22, 17, 0.7)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
  ctx.strokeStyle = frac >= 1 ? PALETTE.butter : PALETTE.pumpkin;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('DASH', cx, cy + 32);
  // Contextual hint, bottom-right.
  ctx.textAlign = 'right';
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PALETTE.cream;
  let hint = 'WASD / ARROWS MOVE · SHIFT DASH · HIDE IN THE HAY';
  if (state.turkey && state.turkey.hidden) hint = 'HIDDEN — STAY STILL, HE CANNOT SEE YOU';
  else if (state.cornCount >= state.quota) hint = 'EXIT OPEN — RUN FOR THE DOOR!';
  else if (state.farmer && state.farmer.state === 'chase') {
    // The kitchen hides behind crates, not hay: name the cover in the room.
    const hasHay = state.room.cover.some((c) => c.kind === 'hay');
    hint = hasHay ? 'RUN! BREAK LINE OF SIGHT BEHIND HAY!' : 'RUN! BREAK LINE OF SIGHT BEHIND THE CRATES!';
  }
  ctx.fillText(hint, 1256, 676);
  // Banner (SPOTTED! / stage clear / hunt): small, tucked under the HUD
  // strip, never covering the farmer or the turkey.
  if (state.banner && state.bannerT > 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillStyle = state.bannerColor || PALETTE.alert;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    const bx = 640;
    const by = 100;
    ctx.strokeText(state.banner, bx, by);
    ctx.fillText(state.banner, bx, by);
    void tick;
  }
}
