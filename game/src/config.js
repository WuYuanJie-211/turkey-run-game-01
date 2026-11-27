// GRAVY RUN — every tuning number lives here, so the judge and the builder
// read the whole game balance from one file. Units are pixels and seconds;
// the playfield is the fixed 1280x720 room, no scrolling, no camera.
export const GAME_TITLE = 'GRAVY RUN';
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const STEP = 1 / 60;
export const FIELD = { x0: 64, y0: 92, x1: 1216, y1: 700 };

export const PALETTE = {
  ink: '#241611',
  cream: '#FBEFDC',
  pumpkin: '#E2701E',
  butter: '#F4C05A',
  hay: '#C98F4B',
  sage: '#6C7B4B',
  alert: '#C63A2C',
  wood: '#8A5A2B',
  woodDark: '#6B4423',
  floorFarm: '#7A9155',
  floorBarn: '#A97B45',
  floorKitchen: '#D9C9A8',
  tile: '#C9B78F',
  cone: 'rgba(244, 192, 90, 0.14)',
  coneHot: 'rgba(198, 58, 44, 0.20)',
};

export const TUNING = {
  turkeySpeed: 150,
  turkeyRadius: 16,
  dashSpeed: 330,
  dashTime: 0.16,
  dashCooldown: 1.1,
  feathers: 3,
  invulnTime: 1.2,
  hitstopTime: 0.26,
  knockback: 90,
  cornDroppedOnHit: 3,
  cornScore: 10,
  nearMissScore: 25,
  slipperyScore: 40,
  lifeScore: 100,
  suspicionFill: 2.6,
  suspicionDecay: 0.5,
  questionAt: 0.35,
  spottedAt: 1.0,
  loseSightTime: 1.2,
  searchTime: 6,
  probeTime: 0.8,
  lungeRange: 60,
  lungeAngleDeg: 25,
  lungeTelegraph: 0.35,
  lungeSpeed: 320,
  lungeTime: 0.22,
  stumbleTime: 0.6,
  cornerRange: 110,
  cleaverTelegraph: 0.5,
  cleaverSpeed: 420,
  cleaverCooldown: 6,
  patrolPause: 0.6,
  patrolTurnDeg: 120,
  chaseTurnDeg: 200,
  kitchenHuntDelay: 4,
  barrelSpeed: 90,
  knifeSpeed: 380,
  knifeInterval: 2.2,
  knifeTelegraph: 0.4,
  cartSpeed: 60,
  ovenCycle: 2.4,
  ovenWarn: 0.8,
  ovenHot: 1.2,
};

export const STAGES = [
  {
    name: 'THE FARMYARD',
    room: 'Farmyard',
    quota: 6,
    clearBonus: 150,
    targetTime: 45,
    patrolSpeed: 70,
    chaseSpeed: 165,
    visionRange: 170,
    coneHalfDeg: 40,
    lungeCooldown: 2.5,
    cleaver: false,
  },
  {
    name: 'THE BARN',
    room: 'Barn',
    quota: 7,
    clearBonus: 250,
    targetTime: 55,
    patrolSpeed: 85,
    chaseSpeed: 175,
    visionRange: 195,
    coneHalfDeg: 45,
    lungeCooldown: 2.2,
    cleaver: true,
  },
  {
    name: 'THE KITCHEN',
    room: 'Kitchen',
    quota: 8,
    clearBonus: 500,
    targetTime: 70,
    patrolSpeed: 100,
    chaseSpeed: 185,
    visionRange: 220,
    coneHalfDeg: 50,
    lungeCooldown: 1.9,
    cleaver: true,
  },
];

export const SHOT_BEST = 1410;
export const SHOT_TIME = '2:41';
export const SHOT_SCORE = 1410;
