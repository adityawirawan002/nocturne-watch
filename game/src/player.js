import { PLAYER_CFG } from './config.js';
import {
  clamp,
  computeLightExposure,
  dist,
  hasLineOfSight,
  isNearCover,
  pointInRect,
  resolveCircleWalls,
} from './geometry.js';
import { hearNoiseEvent } from './guards.js';

export function createPlayer(x, y, facing = 0, chimes = 4) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    facing,
    crouching: true,
    sprinting: false,
    moving: false,
    chimesLeft: chimes,
    stepTimer: 0,
    walkCycle: 0,
    lightExposure: 0,
    inShadow: true,
    nearCover: null,
    onRug: false,
    onMarble: false,
    stealthStatus: 'HIDDEN', // 'HIDDEN' | 'SHADOWED' | 'DIM' | 'EXPOSED'
  };
}

export function updatePlayerStealthState(player, state) {
  player.lightExposure = computeLightExposure(player.x, player.y, state.lanterns, state.wallSegments);
  player.inShadow = player.lightExposure < 0.24;
  player.nearCover = isNearCover(player.x, player.y, state.covers, 22);
  player.onRug = state.rugs.some((r) => pointInRect(player.x, player.y, r, 0));
  player.onMarble = state.marbleZones.some((m) => dist(player.x, player.y, m.x, m.y) <= m.r);

  if (player.crouching && (player.inShadow || player.nearCover)) {
    player.stealthStatus = 'HIDDEN';
  } else if (player.inShadow) {
    player.stealthStatus = 'SHADOWED';
  } else if (player.lightExposure < 0.48) {
    player.stealthStatus = 'DIM';
  } else {
    player.stealthStatus = 'EXPOSED';
  }
}

export function toggleNearestLantern(state, audio) {
  const p = state.player;
  let best = null;
  let bestDist = PLAYER_CFG.interactRadius + 10;
  for (let i = 0; i < state.lanterns.length; i++) {
    const l = state.lanterns[i];
    if (!l.switchable) continue;
    const d = dist(p.x, p.y, l.x, l.y);
    if (d < bestDist && hasLineOfSight(p.x, p.y, l.x, l.y, state.wallSegments)) {
      best = l;
      bestDist = d;
    }
  }
  if (!best) return false;

  best.lit = !best.lit;
  if (!best.lit) state.stats.lanternsSnuffed += 1;
  audio?.playLanternToggle(best.lit);
  state.floatingTags.push({
    x: best.x,
    y: best.y - 22,
    text: best.lit ? 'RELIT' : 'SNUFFED',
    color: best.lit ? '#ffd372' : '#7ae8ff',
    life: 1.0,
    maxLife: 1.0,
  });
  for (let k = 0; k < 10; k++) {
    const ang = (Math.PI * 2 * k) / 10 + Math.random() * 0.4;
    const spd = 18 + Math.random() * 28;
    state.particles.push({
      x: best.x,
      y: best.y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 10,
      r: 2.5 + Math.random() * 2.5,
      color: best.lit ? '#ffd36c' : '#8da9d8',
      life: 0.7,
      maxLife: 0.7,
    });
  }
  return true;
}

export function collectRelics(state, audio, autoCollect = true) {
  const p = state.player;
  let collectedAny = false;
  for (let i = 0; i < state.relics.length; i++) {
    const r = state.relics[i];
    if (r.collected) continue;
    const radius = autoCollect ? 34 : PLAYER_CFG.interactRadius;
    if (dist(p.x, p.y, r.x, r.y) <= radius) {
      r.collected = true;
      collectedAny = true;
      audio?.playRelicChime();
      state.floatingTags.push({
        x: r.x,
        y: r.y - 22,
        text: `${r.name.toUpperCase()} CLAIMED`,
        color: '#ffe082',
        life: 1.4,
        maxLife: 1.4,
      });
      for (let k = 0; k < 14; k++) {
        const ang = (Math.PI * 2 * k) / 14;
        state.particles.push({
          x: r.x,
          y: r.y,
          vx: Math.cos(ang) * (35 + Math.random() * 35),
          vy: Math.sin(ang) * (35 + Math.random() * 35),
          r: 2.5 + Math.random() * 2,
          color: '#ffdd76',
          life: 0.85,
          maxLife: 0.85,
        });
      }
    }
  }

  if (state.relics.every((r) => r.collected) && !state.exit.unlocked) {
    state.exit.unlocked = true;
    audio?.playExitChime();
    state.floatingTags.push({
      x: state.exit.x + state.exit.w * 0.5,
      y: state.exit.y - 16,
      text: 'EXIT UNLOCKED!',
      color: '#34f8b2',
      life: 1.8,
      maxLife: 1.8,
    });
  }
  return collectedAny;
}

export function throwBrassChime(state, targetX, targetY, audio) {
  const p = state.player;
  if (p.chimesLeft <= 0) return false;

  const dx = targetX - p.x;
  const dy = targetY - p.y;
  const rawDist = Math.hypot(dx, dy);
  if (rawDist < 16) return false;

  const clampedDist = Math.min(rawDist, PLAYER_CFG.chimeMaxRange);
  const nx = dx / rawDist;
  const ny = dy / rawDist;
  let endX = p.x + nx * clampedDist;
  let endY = p.y + ny * clampedDist;

  // Stop chime right before hitting an interior wall
  const steps = 20;
  for (let s = 1; s <= steps; s++) {
    const tx = p.x + nx * clampedDist * (s / steps);
    const ty = p.y + ny * clampedDist * (s / steps);
    if (!hasLineOfSight(p.x, p.y, tx, ty, state.wallSegments)) {
      const prev = Math.max(0, s - 1) / steps;
      endX = p.x + nx * clampedDist * prev;
      endY = p.y + ny * clampedDist * prev;
      break;
    }
  }

  p.chimesLeft -= 1;
  p.facing = Math.atan2(ny, nx);
  state.stats.chimesThrown += 1;
  const travelDist = Math.max(20, dist(p.x, p.y, endX, endY));
  const duration = clamp(travelDist / PLAYER_CFG.chimeSpeed, 0.16, 0.65);

  state.chimes.push({
    startX: p.x,
    startY: p.y,
    x: p.x,
    y: p.y,
    targetX: endX,
    targetY: endY,
    t: 0,
    duration,
    landed: false,
    ringTimer: 2.2,
  });
  audio?.playChimeThrow();
  return true;
}

export function updateChimes(state, dt, audio) {
  for (let i = state.chimes.length - 1; i >= 0; i--) {
    const c = state.chimes[i];
    if (!c.landed) {
      c.t += dt / c.duration;
      const u = clamp(c.t, 0, 1);
      c.x = c.startX + (c.targetX - c.startX) * u;
      c.y = c.startY + (c.targetY - c.startY) * u;
      if (c.t >= 1) {
        c.landed = true;
        audio?.playChimeClink();
        state.ripples.push({
          x: c.x,
          y: c.y,
          r: 10,
          maxR: PLAYER_CFG.chimeNoiseRadius,
          life: 1.45,
          maxLife: 1.45,
          kind: 'chime',
        });
        state.ripples.push({
          x: c.x,
          y: c.y,
          r: 4,
          maxR: PLAYER_CFG.chimeNoiseRadius * 0.65,
          life: 1.15,
          maxLife: 1.15,
          kind: 'chime',
        });
        hearNoiseEvent(state, c.x, c.y, PLAYER_CFG.chimeNoiseRadius, 'chime', audio);
        state.floatingTags.push({
          x: c.x,
          y: c.y - 18,
          text: 'CHIME!',
          color: '#57f6dc',
          life: 1.1,
          maxLife: 1.1,
        });
      }
    } else {
      c.ringTimer -= dt;
      if (c.ringTimer <= 0) {
        state.chimes.splice(i, 1);
      }
    }
  }
}

export function updatePlayer(state, input, dt, audio) {
  const p = state.player;
  const move = input.getMoveVector();
  if (input.consumeCrouchToggle()) {
    p.crouching = !p.crouching;
  }
  if (input.isSprinting() && (move.x !== 0 || move.y !== 0)) {
    p.crouching = false;
    p.sprinting = true;
  } else {
    p.sprinting = false;
  }

  const speed = p.sprinting
    ? PLAYER_CFG.sprintSpeed
    : p.crouching
      ? PLAYER_CFG.crouchSpeed
      : PLAYER_CFG.walkSpeed;

  p.moving = move.x !== 0 || move.y !== 0;
  p.vx = move.x * speed;
  p.vy = move.y * speed;

  const prevX = p.x;
  const prevY = p.y;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  resolveCircleWalls(p, PLAYER_CFG.radius, state.blockers);

  const moved = Math.hypot(p.x - prevX, p.y - prevY);
  if (moved > 0.25) {
    p.facing = Math.atan2(p.y - prevY, p.x - prevX);
    p.walkCycle += moved * 0.12;
  } else if (input.mouse.active) {
    p.facing = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);
  }

  updatePlayerStealthState(p, state);

  // Footstep acoustics & visual noise ripples
  if (moved > 0.25) {
    p.stepTimer -= dt;
    if (p.stepTimer <= 0) {
      const surfaceMult = p.onRug
        ? PLAYER_CFG.rugNoiseMult
        : p.onMarble
          ? PLAYER_CFG.marbleNoiseMult
          : 1.0;
      if (p.sprinting) {
        p.stepTimer = PLAYER_CFG.sprintStepInterval;
        const noiseR = PLAYER_CFG.sprintNoiseRadius * surfaceMult;
        state.ripples.push({
          x: p.x,
          y: p.y,
          r: 8,
          maxR: noiseR,
          life: 0.85,
          maxLife: 0.85,
          kind: 'player-sprint',
        });
        hearNoiseEvent(state, p.x, p.y, noiseR, 'sprint', audio);
        audio?.playFootstep(true, p.onRug, p.onMarble);
      } else if (!p.crouching) {
        p.stepTimer = PLAYER_CFG.walkStepInterval;
        const noiseR = PLAYER_CFG.walkNoiseRadius * surfaceMult;
        state.ripples.push({
          x: p.x,
          y: p.y,
          r: 6,
          maxR: noiseR,
          life: 0.55,
          maxLife: 0.55,
          kind: 'player-walk',
        });
        if (p.onMarble) {
          hearNoiseEvent(state, p.x, p.y, noiseR, 'step', audio);
        }
        audio?.playFootstep(false, p.onRug, p.onMarble);
      } else {
        p.stepTimer = PLAYER_CFG.crouchStepInterval;
      }
    }
  } else {
    p.stepTimer = 0.08;
  }

  // Interact (E)
  if (input.consumeInteract()) {
    const gotRelic = collectRelics(state, audio, false);
    if (!gotRelic) {
      toggleNearestLantern(state, audio);
    }
  }

  // Auto-collect relic on close touch
  collectRelics(state, audio, true);

  // Throw Brass Chime on left click
  const click = input.consumeClick();
  if (click) {
    throwBrassChime(state, click.x, click.y, audio);
  }

  // Context prompt hint
  state.contextPrompt = '';
  for (let i = 0; i < state.lanterns.length; i++) {
    const l = state.lanterns[i];
    if (l.switchable && dist(p.x, p.y, l.x, l.y) <= PLAYER_CFG.interactRadius + 8) {
      state.contextPrompt = l.lit ? '[E] Snuff Lantern (Expand Shadow)' : '[E] Relight Lantern';
      break;
    }
  }

  // Check exit condition
  if (state.exit.unlocked && pointInRect(p.x, p.y, state.exit, 8)) {
    state.mode = 'complete';
    audio?.playVictoryFanfare();
  }
}
