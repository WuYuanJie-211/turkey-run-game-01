// GRAVY RUN — the two actors, drawn as flat vector shapes with 3 px ink
// outlines and two-tone shading. No images, no textures: the turkey and the
// farmer have to read at thumbnail size, so both are big silhouettes.
import { PALETTE } from './config.js';

function ink(ctx) {
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineJoin = 'round';
}

function blob(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ink(ctx);
  ctx.stroke();
}

export function drawShadow(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(36, 22, 17, 0.25)';
  ctx.fill();
}

// The turkey: chunky pear body, five-lobed fan tail, red snood, angry
// brows, a bob while it runs and a crouch while it hides.
export function drawTurkey(ctx, t, tick) {
  const bob = Math.sin(t.bob) * (t.moving ? 2 : 1);
  const squash = t.hidden ? 0.82 : 1;
  drawShadow(ctx, t.x, t.y + 16, 20, 7);
  ctx.save();
  ctx.translate(t.x, t.y + bob);
  ctx.scale(1, squash);
  // Fan tail: five lobes behind the body.
  const tailCols = [PALETTE.pumpkin, PALETTE.butter, PALETTE.alert, PALETTE.butter, PALETTE.pumpkin];
  for (let i = 0; i < 5; i += 1) {
    const ang = t.face + Math.PI + (i - 2) * 0.45;
    const tx = Math.cos(ang) * 20;
    const ty = Math.sin(ang) * 20;
    ctx.beginPath();
    ctx.ellipse(tx, ty, 9, 15, ang, 0, Math.PI * 2);
    ctx.fillStyle = tailCols[i];
    ctx.fill();
    ink(ctx);
    ctx.stroke();
  }
  // Body: a pear in pumpkin with a butter belly.
  blob(ctx, 0, 0, 17, 15, PALETTE.pumpkin);
  blob(ctx, 3, 5, 11, 9, PALETTE.butter);
  // Head, facing the run direction.
  const hx = Math.cos(t.face) * 12;
  const hy = Math.sin(t.face) * 12 - 8;
  blob(ctx, hx, hy, 9, 8, PALETTE.pumpkin);
  // Beak + snood.
  ctx.beginPath();
  ctx.moveTo(hx + Math.cos(t.face) * 7, hy + Math.sin(t.face) * 7);
  ctx.lineTo(hx + Math.cos(t.face) * 16, hy + Math.sin(t.face) * 16 + 2);
  ctx.lineTo(hx + Math.cos(t.face) * 7, hy + Math.sin(t.face) * 7 + 5);
  ctx.closePath();
  ctx.fillStyle = PALETTE.butter;
  ctx.fill();
  ink(ctx);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hx + Math.cos(t.face) * 6, hy + 6, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.alert;
  ctx.fill();
  // Eye + angry brow.
  ctx.beginPath();
  ctx.arc(hx + 2, hy - 2, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.ink;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx - 3, hy - 6);
  ctx.lineTo(hx + 5, hy - 4);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Legs.
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-4, 13);
  ctx.lineTo(-4, 19 + (t.moving ? Math.sin(t.bob) * 3 : 0));
  ctx.moveTo(5, 13);
  ctx.lineTo(5, 19 - (t.moving ? Math.sin(t.bob) * 3 : 0));
  ctx.stroke();
  ctx.restore();
  void tick;
}

// The farmer: straw hat, scowl, moustache, sage overalls, cleaver in hand.
// His hat pops up while he lunges, and he flashes red on the telegraph.
export function drawFarmer(ctx, f) {
  const flash = f.lungePhase === 'tele' || f.cleaverPhase === 'tele';
  const hatPop = f.lungePhase === 'rush' ? -10 : 0;
  const stumble = f.lungePhase === 'stumble' ? Math.sin(f.lungeTimer * 30) * 3 : 0;
  drawShadow(ctx, f.x, f.y + 20, 24, 8);
  ctx.save();
  ctx.translate(f.x + stumble, f.y);
  // Vision cone: butter at low opacity, red and pulsing when suspicious.
  // Staged shots may override the range, half-angle and fill so the cone
  // clearly reaches the turkey it is aimed at.
  ctx.save();
  ctx.rotate(f.angle);
  const range = f.coneRange || 220;
  const half = f.coneHalf || 0.7;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, range, -half, half);
  ctx.closePath();
  ctx.fillStyle = f.coneFill || (f.suspicion >= 0.35 ? PALETTE.coneHot : PALETTE.cone);
  ctx.fill();
  ctx.restore();
  // Body: overalls.
  blob(ctx, 0, 4, 19, 17, PALETTE.sage);
  ctx.beginPath();
  ctx.rect(-14, -4, 28, 12);
  ctx.fillStyle = PALETTE.sage;
  ctx.fill();
  ink(ctx);
  ctx.stroke();
  // Straps.
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-9, -4);
  ctx.lineTo(-9, 8);
  ctx.moveTo(9, -4);
  ctx.lineTo(9, 8);
  ctx.stroke();
  // Head + hat.
  blob(ctx, 0, -16, 11, 10, PALETTE.butter);
  ctx.beginPath();
  ctx.ellipse(0, -24 + hatPop, 17, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.butter;
  ctx.fill();
  ink(ctx);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -26 + hatPop, 9, 6, 0, Math.PI, 0);
  ctx.fillStyle = PALETTE.hay;
  ctx.fill();
  ink(ctx);
  ctx.stroke();
  // Scowl: brows + moustache.
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-8, -20);
  ctx.lineTo(-2, -18);
  ctx.moveTo(8, -20);
  ctx.lineTo(2, -18);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -11, 7, 2.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.ink;
  ctx.fill();
  // Cleaver: raised overhead on the cover (real steel blade above a
  // wooden handle, arm up), in the hand at his side everywhere else.
  if (f.cleaverRaised) {
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.lineTo(20, -38);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.sage;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.lineTo(20, -38);
    ctx.stroke();
    blob(ctx, 20, -40, 5, 5, PALETTE.butter);
    ctx.save();
    ctx.translate(20, -40);
    ctx.rotate(0.15);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.beginPath();
    ctx.roundRect(-3, -18, 6, 18, 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, -44);
    ctx.lineTo(8, -44);
    ctx.lineTo(8, -20);
    ctx.lineTo(-8, -20);
    ctx.closePath();
    ctx.fillStyle = '#EDE6D6';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    const cx = 20;
    const cy = 6;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(flash ? -0.5 : 0.25);
    ctx.beginPath();
    ctx.rect(-2, -4, 16, 12);
    ctx.fillStyle = PALETTE.cream;
    ctx.fill();
    ink(ctx);
    ctx.stroke();
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(-8, 0, 7, 4);
    ctx.restore();
  }
  if (flash) {
    ctx.beginPath();
    ctx.arc(0, -8, 24, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.alert;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
  // "?" while suspicious, "!" when spotted — the "?" always comes first.
  if (f.state === 'chase' || f.lungePhase !== 'none') {
    drawBubble(ctx, f.x, f.y - 46, '!', PALETTE.alert);
  } else if (f.suspicion >= 0.35) {
    drawBubble(ctx, f.x, f.y - 46, '?', PALETTE.butter);
  }
}

export function drawBubble(ctx, x, y, text, fill) {
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ink(ctx);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}
