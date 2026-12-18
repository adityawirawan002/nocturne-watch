import { WORLD } from './config.js';
import { collectBlockerSegments } from './geometry.js';
import { createGuard } from './guards.js';
import { createPlayer } from './player.js';

function buildPerimeterWalls() {
  return [
    { x: 0, y: 0, w: WORLD.width, h: WORLD.playTop },
    { x: 0, y: WORLD.playBottom, w: WORLD.width, h: WORLD.height - WORLD.playBottom },
    { x: 0, y: WORLD.playTop, w: WORLD.playLeft, h: WORLD.playBottom - WORLD.playTop },
    { x: WORLD.playRight, y: WORLD.playTop, w: WORLD.width - WORLD.playRight, h: WORLD.playBottom - WORLD.playTop },
  ];
}

export const MISSIONS = [
  {
    id: 0,
    roman: 'I',
    name: 'The Orrery Gallery',
    difficulty: 'INITIATE',
    description: 'Slip past three watchmen around the brass orrery, claim the Solar Astrolabe, and vanish through the skylight.',
    objectiveText: 'Steal the Solar Astrolabe & reach EXIT unseen',
    chimes: 4,
    playerSpawn: { x: 102, y: 368, facing: 0 },
    interiorWalls: [
      { x: 246, y: 64, w: 26, h: 176 },
      { x: 246, y: 496, w: 26, h: 176 },
      { x: 954, y: 64, w: 26, h: 198 },
      { x: 954, y: 474, w: 26, h: 198 },
    ],
    covers: [
      { x: 132, y: 236, w: 56, h: 86, label: 'PEDESTAL', kind: 'plinth' },
      { x: 374, y: 186, w: 124, h: 54, label: 'STAR CASE', kind: 'plinth' },
      { x: 374, y: 494, w: 124, h: 54, label: 'ATLAS', kind: 'plinth' },
      { x: 596, y: 314, w: 108, h: 104, label: 'ORRERY', kind: 'orrery' },
      { x: 784, y: 188, w: 92, h: 60, label: 'BUST', kind: 'plinth' },
      { x: 784, y: 484, w: 92, h: 60, label: 'SUNDIAL', kind: 'plinth' },
    ],
    rugs: [
      { x: 300, y: 332, w: 274, h: 70 },
      { x: 726, y: 332, w: 204, h: 70 },
    ],
    marbleZones: [],
    lanterns: [
      { id: 'm1-l1', x: 546, y: 120, radius: 170, lit: true, switchable: true },
      { id: 'm1-l2', x: 546, y: 616, radius: 170, lit: true, switchable: true },
      { id: 'm1-l3', x: 1048, y: 274, radius: 158, lit: true, switchable: true },
    ],
    relics: [
      { id: 'm1-r1', x: 650, y: 146, name: 'Solar Astrolabe', collected: false },
    ],
    exit: { x: 1166, y: 312, w: 62, h: 112 },
    guards: [
      {
        id: 'm1-g1',
        name: 'North Watch',
        waypoints: [
          { x: 330, y: 126, pause: 0.9 },
          { x: 908, y: 126, pause: 0.9 },
          { x: 908, y: 282, pause: 0.8 },
          { x: 330, y: 282, pause: 0.8 },
        ],
        startIndex: 0,
        visionRange: 255,
        visionHalfAngle: 0.56,
      },
      {
        id: 'm1-g2',
        name: 'South Watch',
        waypoints: [
          { x: 908, y: 606, pause: 0.9 },
          { x: 330, y: 606, pause: 0.9 },
          { x: 330, y: 452, pause: 0.8 },
          { x: 908, y: 452, pause: 0.8 },
        ],
        startIndex: 0,
        visionRange: 255,
        visionHalfAngle: 0.56,
      },
      {
        id: 'm1-g3',
        name: 'Vault Sentinel',
        waypoints: [
          { x: 1046, y: 154, pause: 1.2, lookAngle: Math.PI },
          { x: 1046, y: 578, pause: 1.2, lookAngle: Math.PI },
        ],
        startIndex: 0,
        visionRange: 245,
        visionHalfAngle: 0.58,
      },
    ],
  },

  {
    id: 1,
    roman: 'II',
    name: 'The Clockwork Cloister',
    difficulty: 'ADEPT',
    description: 'Four watchmen weave interlocking sightlines around marble cloister piers. Snuff lanterns and recover from near misses.',
    objectiveText: 'Claim both Clockwork Relics & escape via EXIT',
    chimes: 5,
    playerSpawn: { x: 94, y: 368, facing: 0 },
    interiorWalls: [
      { x: 240, y: 64, w: 24, h: 196 },
      { x: 240, y: 476, w: 24, h: 196 },
      { x: 604, y: 64, w: 28, h: 132 },
      { x: 604, y: 540, w: 28, h: 132 },
      { x: 978, y: 64, w: 24, h: 196 },
      { x: 978, y: 476, w: 24, h: 196 },
    ],
    covers: [
      { x: 128, y: 320, w: 48, h: 96, label: 'ARCH', kind: 'plinth' },
      { x: 374, y: 194, w: 96, h: 62, label: 'PIER NW', kind: 'plinth' },
      { x: 374, y: 478, w: 96, h: 62, label: 'PIER SW', kind: 'plinth' },
      { x: 566, y: 326, w: 106, h: 84, label: 'PENDULUM', kind: 'orrery' },
      { x: 768, y: 194, w: 96, h: 62, label: 'PIER NE', kind: 'plinth' },
      { x: 768, y: 478, w: 96, h: 62, label: 'PIER SE', kind: 'plinth' },
    ],
    rugs: [
      { x: 286, y: 336, w: 256, h: 64 },
      { x: 696, y: 336, w: 256, h: 64 },
    ],
    marbleZones: [
      { x: 619, y: 368, r: 126 },
    ],
    lanterns: [
      { id: 'm2-l1', x: 526, y: 268, radius: 162, lit: true, switchable: true },
      { id: 'm2-l2', x: 526, y: 468, radius: 168, lit: true, switchable: true },
      { id: 'm2-l3', x: 890, y: 368, radius: 166, lit: true, switchable: true },
    ],
    relics: [
      { id: 'm2-r1', x: 422, y: 122, name: 'Cloister Chronometer', collected: false },
      { id: 'm2-r2', x: 816, y: 604, name: 'Brass Sextant', collected: false },
    ],
    exit: { x: 1166, y: 312, w: 62, h: 112 },
    guards: [
      {
        id: 'm2-g1',
        name: 'North Cloister',
        waypoints: [
          { x: 314, y: 130, pause: 0.7 },
          { x: 544, y: 130, pause: 0.8 },
          { x: 544, y: 290, pause: 0.7 },
          { x: 314, y: 290, pause: 0.7 },
        ],
        startIndex: 1,
        visionRange: 250,
        visionHalfAngle: 0.56,
      },
      {
        id: 'm2-g2',
        name: 'South Cloister',
        waypoints: [
          { x: 524, y: 606, pause: 0.7 },
          { x: 314, y: 606, pause: 0.8 },
          { x: 314, y: 444, pause: 0.7 },
          { x: 524, y: 444, pause: 0.7 },
        ],
        startIndex: 3,
        visionRange: 255,
        visionHalfAngle: 0.56,
      },
      {
        id: 'm2-g3',
        name: 'East Atrium',
        waypoints: [
          { x: 706, y: 290, pause: 0.7 },
          { x: 924, y: 290, pause: 0.8 },
          { x: 924, y: 444, pause: 0.7 },
          { x: 706, y: 444, pause: 0.7 },
        ],
        startIndex: 0,
        visionRange: 255,
        visionHalfAngle: 0.56,
      },
      {
        id: 'm2-g4',
        name: 'Sanctuary Guard',
        waypoints: [
          { x: 1064, y: 148, pause: 1.0, lookAngle: Math.PI },
          { x: 1064, y: 586, pause: 1.0, lookAngle: Math.PI },
        ],
        startIndex: 0,
        visionRange: 240,
        visionHalfAngle: 0.56,
      },
    ],
  },

  {
    id: 2,
    roman: 'III',
    name: 'The Porcelain Rotunda',
    difficulty: 'SHADOW',
    description: 'Resonant marble amplifies footsteps beneath a rotating central sentinel. Stick to velvet rugs and timed arcs.',
    objectiveText: 'Claim both Celestial Spheres & reach EXIT',
    chimes: 5,
    playerSpawn: { x: 96, y: 368, facing: 0 },
    interiorWalls: [
      { x: 220, y: 64, w: 24, h: 186 },
      { x: 220, y: 486, w: 24, h: 186 },
      { x: 1004, y: 64, w: 24, h: 186 },
      { x: 1004, y: 486, w: 24, h: 186 },
    ],
    covers: [
      { x: 554, y: 166, w: 136, h: 48, label: 'PORCELAIN N', kind: 'plinth' },
      { x: 554, y: 522, w: 136, h: 48, label: 'PORCELAIN S', kind: 'plinth' },
      { x: 378, y: 304, w: 54, h: 128, label: 'GALLERY W', kind: 'plinth' },
      { x: 812, y: 304, w: 54, h: 128, label: 'GALLERY E', kind: 'plinth' },
      { x: 314, y: 140, w: 68, h: 52, label: 'URN', kind: 'plinth' },
      { x: 860, y: 544, w: 68, h: 52, label: 'URN', kind: 'plinth' },
    ],
    rugs: [
      { x: 262, y: 334, w: 104, h: 68 },
      { x: 878, y: 334, w: 112, h: 68 },
      { x: 586, y: 78, w: 72, h: 78 },
      { x: 586, y: 580, w: 72, h: 78 },
    ],
    marbleZones: [
      { x: 622, y: 368, r: 174 },
    ],
    lanterns: [
      { id: 'm3-l1', x: 468, y: 248, radius: 165, lit: true, switchable: true },
      { id: 'm3-l2', x: 774, y: 488, radius: 165, lit: true, switchable: true },
      { id: 'm3-l3', x: 1094, y: 368, radius: 155, lit: true, switchable: true },
    ],
    relics: [
      { id: 'm3-r1', x: 622, y: 112, name: 'Lunar Armillary', collected: false },
      { id: 'm3-r2', x: 622, y: 622, name: 'Zenith Compass', collected: false },
    ],
    exit: { x: 1166, y: 312, w: 62, h: 112 },
    guards: [
      {
        id: 'm3-g1',
        name: 'Rotunda Turret',
        waypoints: [{ x: 622, y: 368, pause: 99 }],
        startIndex: 0,
        rotateSpeed: 0.72,
        visionRange: 270,
        visionHalfAngle: 0.50,
      },
      {
        id: 'm3-g2',
        name: 'North Orbital',
        waypoints: [
          { x: 470, y: 114, pause: 0.7 },
          { x: 944, y: 114, pause: 0.7 },
          { x: 944, y: 256, pause: 0.7 },
          { x: 470, y: 256, pause: 0.7 },
        ],
        startIndex: 0,
        visionRange: 245,
        visionHalfAngle: 0.54,
      },
      {
        id: 'm3-g3',
        name: 'South Orbital',
        waypoints: [
          { x: 768, y: 620, pause: 0.7 },
          { x: 296, y: 620, pause: 0.7 },
          { x: 296, y: 480, pause: 0.7 },
          { x: 768, y: 480, pause: 0.7 },
        ],
        startIndex: 0,
        visionRange: 245,
        visionHalfAngle: 0.54,
      },
      {
        id: 'm3-g4',
        name: 'East Warder',
        waypoints: [
          { x: 1088, y: 158, pause: 1.0, lookAngle: Math.PI },
          { x: 1088, y: 576, pause: 1.0, lookAngle: Math.PI },
        ],
        startIndex: 0,
        visionRange: 240,
        visionHalfAngle: 0.56,
      },
    ],
  },

  {
    id: 3,
    roman: 'IV',
    name: 'The Grand Astrolabe Vault',
    difficulty: 'PHANTOM',
    description: 'Five watchmen guard three imperial relics inside the Grand Vault. Snuff lanterns, weave through cover, and escape unseen.',
    objectiveText: 'Claim all 3 Imperial Relics & reach the Grand EXIT',
    chimes: 6,
    playerSpawn: { x: 92, y: 368, facing: 0 },
    interiorWalls: [
      { x: 224, y: 64, w: 26, h: 210 },
      { x: 224, y: 462, w: 26, h: 210 },
      { x: 540, y: 64, w: 26, h: 152 },
      { x: 540, y: 520, w: 26, h: 152 },
      { x: 934, y: 64, w: 26, h: 180 },
      { x: 934, y: 492, w: 26, h: 180 },
    ],
    covers: [
      { x: 116, y: 240, w: 54, h: 84, label: 'ALCOVE', kind: 'plinth' },
      { x: 340, y: 174, w: 108, h: 54, label: 'VAULT NW', kind: 'plinth' },
      { x: 340, y: 508, w: 108, h: 54, label: 'VAULT SW', kind: 'plinth' },
      { x: 664, y: 314, w: 104, h: 108, label: 'ASTROLABE', kind: 'orrery' },
      { x: 784, y: 174, w: 82, h: 54, label: 'CASE NE', kind: 'plinth' },
      { x: 784, y: 508, w: 82, h: 54, label: 'CASE SE', kind: 'plinth' },
      { x: 1016, y: 290, w: 48, h: 156, label: 'BULWARK', kind: 'plinth' },
    ],
    rugs: [
      { x: 266, y: 334, w: 248, h: 68 },
      { x: 784, y: 334, w: 136, h: 68 },
    ],
    marbleZones: [
      { x: 716, y: 368, r: 122 },
    ],
    lanterns: [
      { id: 'm4-l1', x: 468, y: 274, radius: 166, lit: true, switchable: true },
      { id: 'm4-l2', x: 734, y: 124, radius: 168, lit: true, switchable: true },
      { id: 'm4-l3', x: 734, y: 612, radius: 168, lit: true, switchable: true },
      { id: 'm4-l4', x: 1094, y: 244, radius: 155, lit: true, switchable: true },
    ],
    relics: [
      { id: 'm4-r1', x: 394, y: 118, name: 'Amber Meridian', collected: false },
      { id: 'm4-r2', x: 716, y: 258, name: 'Grand Astrolabe', collected: false },
      { id: 'm4-r3', x: 824, y: 614, name: 'Obsidian Dial', collected: false },
    ],
    exit: { x: 1170, y: 310, w: 58, h: 116 },
    guards: [
      {
        id: 'm4-g1',
        name: 'West Hall Watch',
        waypoints: [
          { x: 296, y: 120, pause: 0.6 },
          { x: 496, y: 120, pause: 0.6 },
          { x: 496, y: 616, pause: 0.6 },
          { x: 296, y: 616, pause: 0.6 },
        ],
        startIndex: 0,
        visionRange: 245,
        visionHalfAngle: 0.54,
      },
      {
        id: 'm4-g2',
        name: 'North Treasury',
        waypoints: [
          { x: 614, y: 122, pause: 0.6 },
          { x: 894, y: 122, pause: 0.7 },
          { x: 894, y: 268, pause: 0.7 },
          { x: 614, y: 268, pause: 0.6 },
        ],
        startIndex: 1,
        visionRange: 250,
        visionHalfAngle: 0.54,
      },
      {
        id: 'm4-g3',
        name: 'South Treasury',
        waypoints: [
          { x: 894, y: 614, pause: 0.6 },
          { x: 614, y: 614, pause: 0.7 },
          { x: 614, y: 468, pause: 0.7 },
          { x: 894, y: 468, pause: 0.6 },
        ],
        startIndex: 2,
        visionRange: 250,
        visionHalfAngle: 0.54,
      },
      {
        id: 'm4-g4',
        name: 'Central Watcher',
        waypoints: [{ x: 594, y: 368, pause: 99 }],
        startIndex: 0,
        sweepCenter: Math.PI,
        sweepSpan: 1.15,
        sweepSpeed: 1.05,
        visionRange: 230,
        visionHalfAngle: 0.48,
      },
      {
        id: 'm4-g5',
        name: 'Skylight Guard',
        waypoints: [
          { x: 1114, y: 146, pause: 0.9, lookAngle: Math.PI * 0.85 },
          { x: 1114, y: 588, pause: 0.9, lookAngle: -Math.PI * 0.85 },
        ],
        startIndex: 1,
        visionRange: 245,
        visionHalfAngle: 0.56,
      },
    ],
  },
];

export function computeLightMap(lanterns, wallSegments) {
  return {
    activeCount: lanterns.filter((l) => l.lit).length,
    totalCount: lanterns.length,
    wallSegmentCount: wallSegments.length,
  };
}

export function buildMissionState(missionIndex) {
  const spec = MISSIONS[missionIndex] ?? MISSIONS[0];
  const walls = [...buildPerimeterWalls(), ...spec.interiorWalls.map((w) => ({ ...w }))];
  const covers = spec.covers.map((c) => ({ ...c }));
  const blockers = [...walls, ...covers];
  const wallSegments = collectBlockerSegments(walls);
  const visionSegments = collectBlockerSegments(blockers);
  const lanterns = spec.lanterns.map((l) => ({ ...l, pulsePhase: Math.random() * Math.PI * 2 }));
  const relics = spec.relics.map((r) => ({ ...r, collected: false }));
  const rugs = spec.rugs.map((r) => ({ ...r }));
  const marbleZones = spec.marbleZones.map((m) => ({ ...m }));
  const player = createPlayer(spec.playerSpawn.x, spec.playerSpawn.y, spec.playerSpawn.facing, spec.chimes);
  const guards = spec.guards.map((g) => createGuard(g));

  return {
    missionIndex: spec.id,
    mission: spec,
    mode: 'playing', // 'title' | 'playing' | 'paused' | 'caught' | 'complete'
    time: 0,
    elapsed: 0,
    walls,
    covers,
    blockers,
    wallSegments,
    visionSegments,
    lanterns,
    lightMap: computeLightMap(lanterns, wallSegments),
    relics,
    rugs,
    marbleZones,
    exit: { ...spec.exit, unlocked: false },
    player,
    guards,
    chimes: [],
    ripples: [],
    particles: [],
    floatingTags: [],
    stats: {
      timesAlerted: 0,
      timesSuspicious: 0,
      chimesThrown: 0,
      lanternsSnuffed: 0,
    },
    caughtReason: '',
    contextPrompt: '',
  };
}
