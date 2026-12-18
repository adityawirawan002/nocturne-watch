import { GUARD_CFG } from './config.js';
import {
  angleDiff,
  castVisionPolygon,
  clamp,
  dist,
  hasLineOfSight,
  normalizeAngle,
  resolveCircleWalls,
} from './geometry.js';

export function createGuard(spec) {
  const startIdx = spec.startIndex ?? 0;
  const startPt = spec.waypoints[startIdx] ?? spec.waypoints[0];
  const nextPt = spec.waypoints[(startIdx + 1) % spec.waypoints.length] ?? startPt;
  const initFacing =
    spec.sweepCenter !== undefined
      ? spec.sweepCenter
      : Math.hypot(nextPt.x - startPt.x, nextPt.y - startPt.y) > 1
        ? Math.atan2(nextPt.y - startPt.y, nextPt.x - startPt.x)
        : 0;

  return {
    id: spec.id,
    name: spec.name,
    x: startPt.x,
    y: startPt.y,
    facing: initFacing,
    waypoints: spec.waypoints.map((w) => ({ ...w })),
    waypointIndex: (startIdx + 1) % spec.waypoints.length,
    pauseTimer: 0,
    rotateSpeed: spec.rotateSpeed ?? 0,
    sweepCenter: spec.sweepCenter,
    sweepSpan: spec.sweepSpan ?? 0,
    sweepSpeed: spec.sweepSpeed ?? 0,
    visionRange: spec.visionRange ?? GUARD_CFG.visionRange,
    visionHalfAngle: spec.visionHalfAngle ?? GUARD_CFG.visionHalfAngle,
    state: 'patrol', // 'patrol' | 'suspicious' | 'alerted' | 'searching'
    awareness: 0,
    lockTimer: 0,
    searchTimer: 0,
    searchPhase: 0,
    seesPlayer: false,
    lastSeen: null,
    investigateTarget: null,
    stepTimer: 0.2 + Math.random() * 0.25,
    visionPoly: [],
    walkCycle: 0,
  };
}

export function turnToward(current, target, maxStep) {
  const diff = angleDiff(target, current);
  if (Math.abs(diff) <= maxStep) return normalizeAngle(target);
  return normalizeAngle(current + Math.sign(diff) * maxStep);
}

export function evaluateGuardVision(guard, player, state, dt, audio) {
  const d = dist(guard.x, guard.y, player.x, player.y);
  const toPlayer = Math.atan2(player.y - guard.y, player.x - guard.x);
  const relAngle = Math.abs(angleDiff(toPlayer, guard.facing));
  const inCone = d <= guard.visionRange && relAngle <= guard.visionHalfAngle;
  const inCloseSense = d <= GUARD_CFG.closeSenseRadius;

  let sees = false;
  if (inCone || inCloseSense) {
    sees = hasLineOfSight(guard.x, guard.y, player.x, player.y, state.visionSegments);
  }
  guard.seesPlayer = sees;

  if (sees) {
    let baseRate = GUARD_CFG.detectRateShadow;
    if (player.lightExposure >= 0.45) {
      baseRate = GUARD_CFG.detectRateLit;
    } else if (player.lightExposure >= 0.2) {
      baseRate = GUARD_CFG.detectRateDim;
    }

    if (player.crouching) baseRate *= GUARD_CFG.detectCrouchMult;
    if (player.nearCover && player.crouching) baseRate *= GUARD_CFG.detectNearCoverMult;
    if (inCloseSense) baseRate = Math.max(baseRate, 2.2);

    const distFactor = clamp(1.38 - (d / guard.visionRange) * 0.65, 0.55, 1.5);
    const prevState = guard.state;
    guard.awareness = clamp(guard.awareness + baseRate * distFactor * dt, 0, 1);
    guard.lastSeen = {
      x: player.x,
      y: player.y,
      facing: player.facing,
      time: state.time,
    };
    guard.investigateTarget = null;

    if (guard.awareness >= GUARD_CFG.alertThreshold) {
      guard.state = 'alerted';
      guard.searchTimer = GUARD_CFG.searchDuration;
      guard.lockTimer += dt;
      if (prevState !== 'alerted') {
        state.stats.timesAlerted += 1;
        audio?.playAlertSting();
        state.floatingTags.push({
          x: guard.x,
          y: guard.y - 28,
          text: 'SPOTTED!',
          color: '#ff5d73',
          life: 1.15,
          maxLife: 1.15,
        });
      }
      if (d <= GUARD_CFG.catchDistance + 18 || guard.lockTimer >= 0.52) {
        return 'caught';
      }
    } else if (guard.awareness >= GUARD_CFG.suspicionThreshold) {
      if (guard.state === 'patrol') {
        state.stats.timesSuspicious += 1;
        audio?.playSuspicionPulse();
      }
      guard.state = 'suspicious';
      guard.lockTimer = 0;
    }
  } else {
    guard.lockTimer = Math.max(0, guard.lockTimer - dt * 1.6);
  }

  if (d <= GUARD_CFG.catchDistance && hasLineOfSight(guard.x, guard.y, player.x, player.y, state.visionSegments)) {
    return 'caught';
  }
  return null;
}

export function hearNoiseEvent(state, x, y, radius, kind, audio) {
  let alertedCount = 0;
  for (let i = 0; i < state.guards.length; i++) {
    const g = state.guards[i];
    const d = dist(g.x, g.y, x, y);
    const los = hasLineOfSight(g.x, g.y, x, y, state.wallSegments);
    const effectiveRadius = los ? radius : radius * 0.78;
    if (d > effectiveRadius) continue;

    alertedCount += 1;
    if (g.state !== 'alerted') {
      if (g.state === 'patrol') {
        state.stats.timesSuspicious += 1;
        audio?.playSuspicionPulse();
      }
      g.state = 'suspicious';
      g.awareness = Math.max(g.awareness, kind === 'chime' ? 0.44 : 0.36);
      g.investigateTarget = {
        x,
        y,
        kind,
        timer: kind === 'chime' ? 5.0 : 3.6,
      };
      g.searchPhase = 0;
      state.floatingTags.push({
        x: g.x,
        y: g.y - 28,
        text: kind === 'chime' ? 'HEARD CHIME?' : 'FOOTSTEPS?',
        color: '#ffba59',
        life: 1.1,
        maxLife: 1.1,
      });
    }
  }
  return alertedCount;
}

export function updateAlertRecovery(guard, dt) {
  if (guard.seesPlayer) return;

  if (guard.state === 'alerted') {
    guard.state = 'searching';
    guard.searchTimer = Math.max(guard.searchTimer, GUARD_CFG.searchDuration);
    guard.searchPhase = 0;
  }

  if (guard.state === 'searching') {
    guard.searchTimer -= dt;
    guard.awareness = clamp(0.28 + (guard.searchTimer / GUARD_CFG.searchDuration) * 0.65, 0.22, 0.94);
    if (guard.searchTimer <= 0) {
      guard.state = 'suspicious';
      guard.lastSeen = null;
    }
  } else if (guard.state === 'suspicious') {
    if (!guard.investigateTarget) {
      guard.awareness = Math.max(0, guard.awareness - GUARD_CFG.cooldownRate * dt);
      if (guard.awareness <= 0.04) {
        guard.awareness = 0;
        guard.state = 'patrol';
        guard.lastSeen = null;
      }
    }
  } else if (guard.awareness > 0) {
    guard.awareness = Math.max(0, guard.awareness - GUARD_CFG.cooldownRate * 1.4 * dt);
  }
}

function moveGuardToward(guard, tx, ty, speed, dt, state, audio) {
  const dx = tx - guard.x;
  const dy = ty - guard.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return true;

  const desiredAngle = Math.atan2(dy, dx);
  const turnRate =
    guard.state === 'alerted' || guard.state === 'searching'
      ? GUARD_CFG.alertTurnSpeed
      : GUARD_CFG.turnSpeed;
  guard.facing = turnToward(guard.facing, desiredAngle, turnRate * dt);

  const step = Math.min(d, speed * dt);
  const prevX = guard.x;
  const prevY = guard.y;
  guard.x += (dx / d) * step;
  guard.y += (dy / d) * step;
  resolveCircleWalls(guard, GUARD_CFG.radius, state.blockers);

  const moved = Math.hypot(guard.x - prevX, guard.y - prevY);
  guard.walkCycle += moved * 0.09;

  guard.stepTimer -= dt;
  if (moved > 0.3 && guard.stepTimer <= 0) {
    const isFast = guard.state === 'alerted' || guard.state === 'searching';
    guard.stepTimer = isFast ? GUARD_CFG.stepIntervalAlert : GUARD_CFG.stepIntervalPatrol;
    state.ripples.push({
      x: guard.x,
      y: guard.y,
      r: 8,
      maxR: isFast ? GUARD_CFG.stepRippleRadius * 1.2 : GUARD_CFG.stepRippleRadius,
      life: 0.95,
      maxLife: 0.95,
      kind: isFast ? 'guard-alert' : 'guard-step',
    });
    const playerDist = dist(guard.x, guard.y, state.player.x, state.player.y);
    if (playerDist < 420) {
      audio?.playGuardStep(clamp(1 - playerDist / 420, 0.12, 0.85));
    }
  }
  return d <= 8;
}

export function updateGuards(state, dt, audio) {
  let caughtBy = null;

  for (let i = 0; i < state.guards.length; i++) {
    const g = state.guards[i];
    const visionOutcome = evaluateGuardVision(g, state.player, state, dt, audio);
    if (visionOutcome === 'caught') {
      caughtBy = g;
    }
    updateAlertRecovery(g, dt);

    if (g.state === 'alerted' && g.lastSeen) {
      moveGuardToward(g, g.lastSeen.x, g.lastSeen.y, GUARD_CFG.alertSpeed, dt, state, audio);
    } else if (g.state === 'searching' && g.lastSeen) {
      const arrived = moveGuardToward(g, g.lastSeen.x, g.lastSeen.y, GUARD_CFG.investigateSpeed, dt, state, audio);
      if (arrived) {
        g.searchPhase += dt * 2.5;
        const sweepOffset = Math.sin(g.searchPhase) * 1.15;
        g.facing = normalizeAngle(g.facing + sweepOffset * dt * 1.8);
      }
    } else if (g.state === 'suspicious') {
      if (g.seesPlayer && g.lastSeen) {
        const toTarget = Math.atan2(g.lastSeen.y - g.y, g.lastSeen.x - g.x);
        g.facing = turnToward(g.facing, toTarget, GUARD_CFG.alertTurnSpeed * dt);
      } else if (g.investigateTarget) {
        const tgt = g.investigateTarget;
        const arrived = moveGuardToward(g, tgt.x, tgt.y, GUARD_CFG.investigateSpeed, dt, state, audio);
        if (arrived) {
          tgt.timer -= dt;
          g.searchPhase += dt * 2.3;
          g.facing = normalizeAngle(g.facing + Math.sin(g.searchPhase) * 1.6 * dt);
          if (tgt.timer <= 0) {
            g.investigateTarget = null;
          }
        }
      }
    } else {
      if (g.rotateSpeed) {
        g.facing = normalizeAngle(g.facing + g.rotateSpeed * dt);
      } else if (g.sweepCenter !== undefined) {
        g.facing = normalizeAngle(g.sweepCenter + Math.sin(state.time * g.sweepSpeed) * g.sweepSpan);
      } else if (g.waypoints.length > 1) {
        const wp = g.waypoints[g.waypointIndex];
        if (g.pauseTimer > 0) {
          g.pauseTimer -= dt;
          if (wp.lookAngle !== undefined) {
            g.facing = turnToward(g.facing, wp.lookAngle, GUARD_CFG.turnSpeed * dt);
          } else {
            const nextWp = g.waypoints[(g.waypointIndex + 1) % g.waypoints.length];
            const nextAng = Math.atan2(nextWp.y - g.y, nextWp.x - g.x);
            g.facing = turnToward(g.facing, nextAng, GUARD_CFG.turnSpeed * 0.75 * dt);
          }
          if (g.pauseTimer <= 0) {
            g.waypointIndex = (g.waypointIndex + 1) % g.waypoints.length;
          }
        } else {
          const reached = moveGuardToward(g, wp.x, wp.y, GUARD_CFG.patrolSpeed, dt, state, audio);
          if (reached) {
            g.pauseTimer = wp.pause ?? 0.6;
          }
        }
      }
    }

    g.visionPoly = castVisionPolygon(
      g.x,
      g.y,
      g.facing,
      g.visionHalfAngle,
      g.visionRange,
      state.visionSegments,
      42
    );
  }

  if (caughtBy && state.mode === 'playing') {
    state.mode = 'caught';
    state.caughtReason = `${caughtBy.name} locked onto you in the amber beam. Use cover plinths, shadow pockets, or brass chimes to break line of sight.`;
    audio?.playAlertSting();
  }
}
