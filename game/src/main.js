// GRAVY RUN — boot, the scene machine, and the fixed 1/60 step. One
// requestAnimationFrame callback runs exactly one fixed step, so the game
// never reads a wall clock and a fixed seed replays the same run. ?shot=
// stages a fixed scene for screenshots and renders it once, frozen.
import { ABOUT } from './0-about.js';
import { FIELD, PALETTE, SHOT_BEST, SHOT_SCORE, SHOT_TIME, STAGES, STEP, TUNING, VIEW_H, VIEW_W } from './config.js';
import { makeRng } from './rng.js';
import { ROOMS } from './rooms.js';
import { makeTurkey, updateTurkey, moveWithCollision } from './turkey.js';
import { makeFarmer, updateFarmer } from './farmer.js';
import { makeHazards, updateHazards, throwCleaver } from './hazards.js';
import { drawTurkey, drawFarmer } from './draw-characters.js';
import { drawRoom, drawHud } from './draw-world.js';
import { drawTitle, drawEnd, formatTime, scoreRun } from './screens.js';
import { sfx, setMuted, unlockAudio } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
// The about line doubles as the screen-reader summary of the game.
const statusEl = document.getElementById('status');
if (statusEl) statusEl.textContent = ABOUT;

const params = new URLSearchParams(window.location.search);
const SHOT = params.get('shot') || '';
const SEED = Number(params.get('seed') || '20261127') || 20261127;
const SHOT_MODE = SHOT !== '';

function newState() {
  return {
    screen: 'title',
    endKind: '',
    roomIndex: 0,
    room: ROOMS[0],
    stage: STAGES[0],
    turkey: null,
    farmer: null,
    hazards: null,
    score: 0,
    best: 0,
    feathers: TUNING.feathers,
    cornCount: 0,
    quota: STAGES[0].quota,
    cornTaken: [],
    droppedCorn: [],
    ticks: 0,
    banner: '',
    bannerT: 0,
    bannerColor: PALETTE.alert,
    hitstop: 0,
    paused: false,
    rng: makeRng(SEED),
    showExitArrow: false,
  };
}

function loadRoom(state, index) {
  state.roomIndex = index;
  state.room = ROOMS[index];
  state.stage = STAGES[index];
  state.turkey = makeTurkey(state.room);
  state.farmer = makeFarmer(state.room);
  state.hazards = makeHazards(state.room);
  state.cornTaken = state.room.corn.map(() => false);
  state.droppedCorn = [];
  state.cornCount = 0;
  state.quota = state.stage.quota;
  state.hitstop = 0;
}

function startRun(state) {
  const best = state.best;
  const fresh = newState();
  fresh.best = best;
  Object.assign(state, fresh);
  loadRoom(state, 0);
  state.screen = 'play';
}

function setBanner(state, text, seconds, color) {
  state.banner = text;
  state.bannerT = seconds;
  state.bannerColor = color || PALETTE.alert;
}

function damage(state, source, x, y) {
  const t = state.turkey;
  if (!t || t.invuln > 0 || state.screen !== 'play') return;
  state.feathers -= 1;
  t.invuln = TUNING.invulnTime;
  state.hitstop = TUNING.hitstopTime;
  // Knockback: 90 px away from the hazard, through the room's collision.
  const dx = t.x - x;
  const dy = t.y - y;
  const len = Math.hypot(dx, dy) || 1;
  moveWithCollision(state.room, t, t.x + (dx / len) * TUNING.knockback, t.y + (dy / len) * TUNING.knockback);
  // Drop 3 corn as loose cobs near the turkey.
  const drop = Math.min(TUNING.cornDroppedOnHit, state.cornCount);
  state.cornCount -= drop;
  for (let i = 0; i < drop; i += 1) {
    const a = state.rng() * Math.PI * 2;
    state.droppedCorn.push({
      x: Math.max(FIELD.x0 + 20, Math.min(FIELD.x1 - 20, t.x + Math.cos(a) * 60)),
      y: Math.max(FIELD.y0 + 20, Math.min(FIELD.y1 - 20, t.y + Math.sin(a) * 60)),
      taken: false,
      slot: -1,
    });
  }
  sfx('hit');
  if (state.feathers <= 0) {
    state.screen = 'caught';
    state.endKind = 'caught';
    state.best = Math.max(state.best, state.score);
    sfx('caught');
  }
}

function farmerCaught(state) {
  if (state.screen !== 'play') return;
  damage(state, 'farmer', state.farmer.x, state.farmer.y);
  if (state.screen !== 'play') return;
  // Dragged back to the room start; the farmer goes back to his patrol.
  state.turkey.x = state.room.turkeyStart.x;
  state.turkey.y = state.room.turkeyStart.y;
  state.turkey.invuln = Math.max(state.turkey.invuln, TUNING.invulnTime);
  state.farmer.x = state.room.farmerStart.x;
  state.farmer.y = state.room.farmerStart.y;
  state.farmer.state = 'patrol';
  state.farmer.suspicion = 0;
  state.farmer.lungePhase = 'none';
  setBanner(state, 'CAUGHT! DRAGGED BACK', 1.4, PALETTE.alert);
}

function handleEvents(state, events) {
  for (const e of events) {
    if (e.type === 'spotted') {
      setBanner(state, 'SPOTTED!', 1.2, PALETTE.alert);
      sfx('spotted');
    } else if (e.type === 'hunt') {
      setBanner(state, "HE'S HUNTING!", 1.4, PALETTE.alert);
      sfx('spotted');
    } else if (e.type === 'found') {
      setBanner(state, 'FOUND YOU!', 1.2, PALETTE.alert);
      sfx('spotted');
    } else if (e.type === 'lungeTele') {
      sfx('lunge');
    } else if (e.type === 'caught') {
      farmerCaught(state);
    } else if (e.type === 'cleaver') {
      throwCleaver(state.hazards, e.x, e.y, e.tx, e.ty);
      sfx('lunge');
    } else if (e.type === 'slippery') {
      state.score += TUNING.slipperyScore;
      setBanner(state, 'SLIPPERY! +40', 1.2, PALETTE.butter);
    } else if (e.type === 'nearMiss') {
      state.score += TUNING.nearMissScore;
      setBanner(state, 'CLOSE! +25', 0.8, PALETTE.butter);
    } else if (e.type === 'hit') {
      damage(state, e.source, e.x, e.y);
    }
    if (state.screen !== 'play') return;
  }
}

function step(state, input) {
  if (state.screen !== 'play') {
    state.ticks += 1;
    return;
  }
  if (state.hitstop > 0) {
    state.hitstop -= STEP;
    return;
  }
  state.ticks += 1;
  if (state.bannerT > 0) state.bannerT -= STEP;
  const events = [];
  updateTurkey(state.turkey, input, state.room, STEP);
  updateFarmer(state.farmer, state.turkey, state.room, state.stage, STEP, state.rng, events);
  updateHazards(state.hazards, state.room, state.turkey, STEP, state.rng, events);
  handleEvents(state, events);
  if (state.screen !== 'play') return;
  // Corn pickup.
  for (let i = 0; i < state.room.corn.length; i += 1) {
    if (state.cornTaken[i]) continue;
    const c = state.room.corn[i];
    if (Math.hypot(state.turkey.x - c.x, state.turkey.y - c.y) < 28) {
      state.cornTaken[i] = true;
      state.cornCount += 1;
      state.score += TUNING.cornScore;
      sfx('corn');
    }
  }
  for (const d of state.droppedCorn) {
    if (d.taken) continue;
    if (Math.hypot(state.turkey.x - d.x, state.turkey.y - d.y) < 28) {
      d.taken = true;
      state.cornCount += 1;
    }
  }
  // Exit: quota met and the turkey reaches the door.
  if (state.cornCount >= state.quota) {
    const e = state.room.exit;
    if (state.turkey.x > FIELD.x1 - 70 && Math.abs(state.turkey.y - e.y) < 60) {
      state.score += state.stage.clearBonus;
      if (state.roomIndex >= ROOMS.length - 1) {
        state.score = scoreRun(state);
        state.screen = 'escaped';
        state.endKind = 'escaped';
        state.best = Math.max(state.best, state.score);
        sfx('escaped');
      } else {
        const next = state.roomIndex + 1;
        loadRoom(state, next);
        state.feathers = Math.min(TUNING.feathers, state.feathers + 1);
        setBanner(state, `${STAGES[next].name} — CORN ${STAGES[next].quota} TO OPEN THE DOOR`, 1.6, PALETTE.butter);
        sfx('escaped');
      }
    }
  }
}

function render(state) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === 'title') {
    drawTitle(ctx, state.titleStaged, state.ticks);
    return;
  }
  drawRoom(ctx, state.room, state.hazards, state, state.ticks);
  drawFarmer(ctx, state.farmer);
  const blinkOff = state.turkey.invuln > 0 && Math.floor(state.ticks / 6) % 2 === 0;
  if (!blinkOff) drawTurkey(ctx, state.turkey, state.ticks);
  if (state.turkey.hidden) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillStyle = PALETTE.cream;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.strokeText('HIDDEN', state.turkey.x, state.turkey.y - 34);
    ctx.fillText('HIDDEN', state.turkey.x, state.turkey.y - 34);
  }
  drawHud(ctx, state, state.stage, state.ticks);
  if (state.paused) {
    ctx.fillStyle = 'rgba(36, 22, 17, 0.7)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText('PAUSED — PRESS P TO RESUME', VIEW_W / 2, VIEW_H / 2);
  }
  if (state.screen === 'caught' || state.screen === 'escaped') {
    drawEnd(ctx, state);
  }
}

// Fixed scenes for ?shot=: the frame is built once from literals, never
// simulated, so two runs render the same pixels.
function stageShot(state, name) {
  if (name === 'cover') {
    state.screen = 'title';
    state.ticks = 30;
    return;
  }
  if (name === 'farm') {
    loadRoom(state, 0);
    state.screen = 'play';
    state.score = 240;
    state.best = 240;
    state.feathers = 2;
    // Quota met: all 6 corn taken, so the gate stands open.
    state.cornCount = 6;
    state.cornTaken = [true, true, true, true, true, true];
    state.turkey.x = 640;
    state.turkey.y = 360;
    state.turkey.face = 0;
    state.farmer.x = 520;
    state.farmer.y = 360;
    state.farmer.angle = 0;
    state.farmer.state = 'chase';
    state.farmer.suspicion = 1;
    state.showExitArrow = true;
    setBanner(state, 'SPOTTED!', 99, PALETTE.alert);
    state.ticks = 40;
    return;
  }
  if (name === 'kitchen') {
    loadRoom(state, 2);
    state.screen = 'play';
    state.score = 1150;
    state.best = 1150;
    state.feathers = 3;
    state.cornCount = 6;
    state.cornTaken = [true, true, true, true, true, true, false, false];
    state.turkey.x = 640;
    state.turkey.y = 430;
    state.turkey.face = Math.PI;
    state.farmer.x = 280;
    state.farmer.y = 300;
    // Cone aimed at the turkey (640, 430): angle atan2(130, 360) = 0.35,
    // range long enough to reach it.
    state.farmer.angle = 0.35;
    state.farmer.coneRange = 390;
    state.farmer.state = 'chase';
    state.farmer.suspicion = 1;
    state.hazards.ovenT = 1.0;
    // Two staggered knives mid-flight, each about twice the old size; the
    // nearest sits 115 px from the turkey, on the telegraphed lane.
    state.hazards.knives = [
      { x: 755, y: 430, vx: -TUNING.knifeSpeed, nearMiss: true, gone: false },
      { x: 920, y: 330, vx: -TUNING.knifeSpeed, nearMiss: false, gone: false },
    ];
    state.hazards.knifeTele = { y: 430, t: 0.4 };
    setBanner(state, 'SPOTTED!', 99, PALETTE.alert);
    state.ticks = 40;
    return;
  }
  if (name === 'escaped') {
    loadRoom(state, 2);
    state.screen = 'escaped';
    state.endKind = 'escaped';
    state.score = SHOT_SCORE;
    state.best = SHOT_BEST;
    // Perfect run: all three feathers kept, so the feather bonus is +300
    // and 210 corn + 900 clears + 300 feathers = 1,410.
    state.feathers = 3;
    state.cornCount = 8;
    state.cornTaken = [true, true, true, true, true, true, true, true];
    state.roomIndex = 2;
    const parts = SHOT_TIME.split(':');
    state.ticks = (Number(parts[0]) * 60 + Number(parts[1])) * 60;
    return;
  }
  state.screen = 'title';
  state.ticks = 30;
}

function boot() {
  const state = newState();
  loadRoom(state, 0);
  state.titleStaged = {
    turkey: { x: 480, y: 560, face: 0, moving: true, bob: 0, hidden: false, dashTime: 0, dashCooldown: 0, invuln: 0 },
    // Farmer clear of the bale at the right, ~110 px tall at 2x, cleaver
    // raised overhead, warm cone aimed at the turkey (460, 550).
    farmer: { x: 830, y: 425, angle: 2.815, suspicion: 0, state: 'patrol', lungePhase: 'none', cleaverPhase: 'none', lungeTimer: 0, cleaverRaised: true, coneRange: 200, coneHalf: 0.55, coneFill: 'rgba(244, 192, 90, 0.40)' },
  };
  state.screen = 'title';

  const keys = {};
  const input = { up: false, down: false, left: false, right: false, dash: false };
  function readKeys() {
    input.up = !!(keys.ArrowUp || keys.KeyW);
    input.down = !!(keys.ArrowDown || keys.KeyS);
    input.left = !!(keys.ArrowLeft || keys.KeyA);
    input.right = !!(keys.ArrowRight || keys.KeyD);
    input.dash = !!(keys.ShiftLeft || keys.ShiftRight);
  }
  function pressSpace() {
    unlockAudio();
    if (state.screen === 'title' || state.screen === 'caught' || state.screen === 'escaped') {
      startRun(state);
    }
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      pressSpace();
      return;
    }
    if (e.code === 'KeyP' && state.screen === 'play') {
      state.paused = !state.paused;
      return;
    }
    keys[e.code] = true;
    readKeys();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    unlockAudio();
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    readKeys();
  });
  canvas.addEventListener('click', () => {
    unlockAudio();
    if (state.screen === 'title' || state.screen === 'caught' || state.screen === 'escaped') startRun(state);
  });

  if (SHOT_MODE) {
    setMuted(true);
    stageShot(state, SHOT);
    render(state);
    return;
  }
  function loop() {
    if (!state.paused) step(state, input);
    render(state);
    window.requestAnimationFrame(loop);
  }
  render(state);
  window.requestAnimationFrame(loop);
}

boot();
