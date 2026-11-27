// GRAVY RUN — the title screen and the end screens. The title is a staged
// dusk farmyard: the turkey mid-sprint in the foreground, the farmer
// standing clear of the hay bale with his cleaver raised overhead and his
// vision cone on the turkey, two leaves falling.
import { PALETTE, VIEW_W, VIEW_H } from './config.js';
import { drawTurkey, drawFarmer } from './draw-characters.js';

export function formatTime(ticks) {
  const total = Math.floor(ticks / 60);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

// The staged cover scene: dusk sky, farmhouse silhouette, hay, the two
// actors placed for the shot. Used by the title screen and the cover shot.
export function drawCoverScene(ctx, tick) {
  const sky = ctx.createLinearGradient(0, 0, 0, 420);
  sky.addColorStop(0, '#3A2418');
  sky.addColorStop(0.6, '#8A4A22');
  sky.addColorStop(1, '#E2701E');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 420);
  // Low sun, visible between the houses.
  ctx.beginPath();
  ctx.arc(640, 300, 55, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.butter;
  ctx.fill();
  // Farmhouse + barn silhouettes.
  ctx.fillStyle = '#241611';
  ctx.fillRect(120, 260, 220, 160);
  ctx.beginPath();
  ctx.moveTo(100, 260);
  ctx.lineTo(230, 190);
  ctx.lineTo(360, 260);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(920, 300, 180, 120);
  ctx.beginPath();
  ctx.moveTo(900, 300);
  ctx.lineTo(1010, 240);
  ctx.lineTo(1120, 300);
  ctx.closePath();
  ctx.fill();
  // Ground.
  ctx.fillStyle = PALETTE.floorFarm;
  ctx.fillRect(0, 420, VIEW_W, 300);
  ctx.fillStyle = 'rgba(108, 123, 75, 0.6)';
  for (let x = 40; x < VIEW_W; x += 110) {
    ctx.beginPath();
    ctx.ellipse(x, 470 + (x % 220), 40, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hay bale with straw lines, like the bales in the farmyard room.
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.roundRect(880, 470, 150, 90, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(36, 22, 17, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(900 + i * 30, 478);
    ctx.lineTo(908 + i * 30, 552);
    ctx.stroke();
  }
  // Two falling leaves.
  for (let i = 0; i < 2; i += 1) {
    const lx = 300 + i * 420 + Math.sin(tick * 0.05 + i * 2) * 18;
    const ly = 150 + ((tick * 0.7 + i * 160) % 420);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(tick * 0.02 + i);
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = i ? PALETTE.butter : PALETTE.pumpkin;
    ctx.fill();
    ctx.restore();
  }
}

export function drawTitle(ctx, staged, tick) {
  drawCoverScene(ctx, tick);
  // Farmer at ~110 px tall, standing clear of the hay bale (never behind
  // it), cleaver raised overhead, his warm cone aimed at the turkey.
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.translate(staged.farmer.x, staged.farmer.y);
  ctx.scale(2, 2);
  drawFarmer(ctx, { ...staged.farmer, x: 0, y: 0 });
  ctx.restore();
  // Turkey mid-sprint in the foreground, big: ~40% of frame height.
  // Raised 40 px so its tail and feet clear the tagline completely.
  const big = { ...staged.turkey, x: 0, y: 0, face: 0, moving: true, bob: tick * 0.15, hidden: false };
  ctx.save();
  ctx.translate(460, 550);
  ctx.scale(2.2, 2.2);
  drawTurkey(ctx, big, tick);
  ctx.restore();
  // Title block.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 96px Georgia, serif';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 10;
  ctx.strokeText('GRAVY RUN', VIEW_W / 2, 130);
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('GRAVY RUN', VIEW_W / 2, 130);
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillStyle = PALETTE.butter;
  ctx.fillText('A TURKEY ESCAPES THANKSGIVING DINNER', VIEW_W / 2, 200);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('Sneak past the farmer. Grab the corn. Mind the oven. Dodge the knives.', VIEW_W / 2, 640);
  const blink = Math.sin(tick * 0.08) > -0.2;
  if (blink) {
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillStyle = PALETTE.cream;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.strokeText('PRESS SPACE TO RUN', VIEW_W / 2, 690);
    ctx.fillText('PRESS SPACE TO RUN', VIEW_W / 2, 690);
  }
}

export function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(36, 22, 17, 0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const escaped = state.endKind === 'escaped';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 10;
  const title = escaped ? 'ESCAPED!' : 'CAUGHT!';
  ctx.strokeText(title, VIEW_W / 2, 180);
  ctx.fillStyle = escaped ? PALETTE.butter : PALETTE.alert;
  ctx.fillText(title, VIEW_W / 2, 180);
  ctx.font = '26px Georgia, serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(
    escaped
      ? 'You slipped out the back door — Thanksgiving dinner will have to wait.'
      : 'The farmer has you. The oven was already warm.',
    VIEW_W / 2,
    250,
  );
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(`SCORE  ${state.score}`, VIEW_W / 2, 330);
  ctx.font = '26px Georgia, serif';
  ctx.fillText(`BEST  ${state.best}      TIME  ${formatTime(state.ticks)}      ROOM ${state.roomIndex + 1} OF 3`, VIEW_W / 2, 390);
  if (escaped) {
    ctx.fillStyle = PALETTE.butter;
    ctx.font = '22px Georgia, serif';
    ctx.fillText(`FEATHER BONUS  +${state.feathers * 100}  ·  ${state.feathers} FEATHERS LEFT`, VIEW_W / 2, 440);
  }
  const blink = Math.sin(state.ticks * 0.08) > -0.2;
  if (blink) {
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText('PRESS SPACE TO RUN AGAIN', VIEW_W / 2, 540);
  }
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = PALETTE.butter;
  ctx.fillText('GOBBLE!', VIEW_W / 2, 600);
}

// Final tally for an escaped run: remaining feathers are worth 100 each.
export function scoreRun(state) {
  return state.score + state.feathers * 100;
}
