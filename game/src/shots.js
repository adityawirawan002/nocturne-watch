import { castVisionPolygon } from './geometry.js';
import { buildMissionState } from './levels.js';
import { updatePlayerStealthState } from './player.js';

function refreshAllCones(state) {
  for (let i = 0; i < state.guards.length; i++) {
    const g = state.guards[i];
    g.visionPoly = castVisionPolygon(
      g.x,
      g.y,
      g.facing,
      g.visionHalfAngle,
      g.visionRange,
      state.visionSegments,
      48
    );
  }
}

export function stageScreenshotScene(shotName, hud) {
  if (shotName === 'title') {
    const state = buildMissionState(0);
    state.mode = 'title';
    state.time = 4.2;
    state.guards[0].x = 468;
    state.guards[0].y = 126;
    state.guards[0].facing = 0.55;
    state.guards[1].x = 740;
    state.guards[1].y = 606;
    state.guards[1].facing = -2.4;
    state.guards[2].x = 1046;
    state.guards[2].y = 264;
    state.guards[2].facing = 2.1;
    refreshAllCones(state);
    updatePlayerStealthState(state.player, state);
    hud.updateHud(state);
    hud.showTitleOverlay(0);
    return state;
  }

  if (shotName === 'cover') {
    const state = buildMissionState(0);
    state.mode = 'playing';
    state.time = 11.6;
    state.elapsed = 14;
    state.player.x = 434;
    state.player.y = 568;
    state.player.facing = -0.68;
    state.player.crouching = true;
    state.player.chimesLeft = 3;

    // Guard 1: North patrol with amber cone sharply clipped by NW plinth & Orrery
    state.guards[0].x = 510;
    state.guards[0].y = 126;
    state.guards[0].facing = 0.62;
    state.guards[0].state = 'patrol';
    state.guards[0].awareness = 0;

    // Guard 2: South patrol lured by tossed brass chime, cone clipped right across SW plinth hiding player
    state.guards[1].x = 556;
    state.guards[1].y = 452;
    state.guards[1].facing = Math.atan2(566 - 452, 332 - 556);
    state.guards[1].state = 'suspicious';
    state.guards[1].awareness = 0.48;
    state.guards[1].investigateTarget = { x: 332, y: 566, kind: 'chime', timer: 3.8 };

    // Guard 3: Vault sentinel sweeping near emerald exit
    state.guards[2].x = 1046;
    state.guards[2].y = 224;
    state.guards[2].facing = 2.02;
    state.guards[2].state = 'patrol';
    state.guards[2].awareness = 0;

    // Landed brass chime + concentric ripples
    state.chimes.push({
      startX: 434,
      startY: 568,
      x: 332,
      y: 566,
      targetX: 332,
      targetY: 566,
      t: 1,
      duration: 0.35,
      landed: true,
      ringTimer: 1.8,
    });
    state.ripples.push(
      { x: 332, y: 566, r: 94, maxR: 215, life: 1.05, maxLife: 1.45, kind: 'chime' },
      { x: 332, y: 566, r: 44, maxR: 140, life: 0.9, maxLife: 1.15, kind: 'chime' },
      { x: 510, y: 126, r: 58, maxR: 96, life: 0.62, maxLife: 0.95, kind: 'guard-step' },
      { x: 510, y: 126, r: 28, maxR: 96, life: 0.82, maxLife: 0.95, kind: 'guard-step' },
      { x: 1046, y: 224, r: 52, maxR: 96, life: 0.65, maxLife: 0.95, kind: 'guard-step' }
    );
    state.floatingTags.push(
      { x: 332, y: 544, text: 'CHIME!', color: '#57f6dc', life: 0.95, maxLife: 1.1 },
      { x: 556, y: 396, text: 'HEARD CHIME?', color: '#ffba59', life: 0.95, maxLife: 1.1 }
    );

    refreshAllCones(state);
    updatePlayerStealthState(state.player, state);
    hud.hideAllOverlays();
    hud.updateHud(state);
    return state;
  }

  if (shotName === 'alert') {
    const state = buildMissionState(1);
    state.mode = 'playing';
    state.time = 24.4;
    state.elapsed = 32;
    state.relics[0].collected = true;
    state.player.x = 404;
    state.player.y = 558;
    state.player.facing = -1.95;
    state.player.crouching = true;
    state.player.chimesLeft = 3;

    // Guard 2 in SEARCHING recovery state aiming crimson cone at LAST SEEN in lantern pool while player hides behind Pier SW
    state.guards[1].x = 646;
    state.guards[1].y = 458;
    state.guards[1].facing = Math.atan2(444 - 458, 558 - 646);
    state.guards[1].state = 'searching';
    state.guards[1].awareness = 0.78;
    state.guards[1].searchTimer = 3.8;
    state.guards[1].lastSeen = { x: 558, y: 444, facing: -2.5, time: 23.8 };

    // Guard 1 curious toward incoming chime arc
    state.guards[0].x = 492;
    state.guards[0].y = 286;
    state.guards[0].facing = 2.48;
    state.guards[0].state = 'suspicious';
    state.guards[0].awareness = 0.42;
    state.guards[0].investigateTarget = { x: 298, y: 416, kind: 'chime', timer: 4.0 };

    // Guard 3 & Guard 4 patrolling east wings
    state.guards[2].x = 856;
    state.guards[2].y = 290;
    state.guards[2].facing = 1.15;
    state.guards[3].x = 1064;
    state.guards[3].y = 240;
    state.guards[3].facing = 1.92;

    // Brass chime mid-flight arc thrown by player to divert pursuit
    state.chimes.push({
      startX: 404,
      startY: 558,
      x: 342,
      y: 472,
      targetX: 298,
      targetY: 416,
      t: 0.62,
      duration: 0.45,
      landed: false,
      ringTimer: 2.0,
    });

    state.ripples.push(
      { x: 646, y: 458, r: 58, maxR: 112, life: 0.68, maxLife: 0.95, kind: 'guard-alert' },
      { x: 646, y: 458, r: 26, maxR: 112, life: 0.86, maxLife: 0.95, kind: 'guard-alert' },
      { x: 492, y: 286, r: 48, maxR: 96, life: 0.65, maxLife: 0.95, kind: 'guard-step' },
      { x: 856, y: 290, r: 54, maxR: 96, life: 0.62, maxLife: 0.95, kind: 'guard-step' },
      { x: 1064, y: 240, r: 44, maxR: 96, life: 0.72, maxLife: 0.95, kind: 'guard-step' }
    );
    state.floatingTags.push(
      { x: 646, y: 400, text: 'SEARCHING!', color: '#ff6b7f', life: 0.95, maxLife: 1.15 }
    );

    refreshAllCones(state);
    updatePlayerStealthState(state.player, state);
    hud.hideAllOverlays();
    hud.updateHud(state);
    return state;
  }

  if (shotName === 'vault') {
    const state = buildMissionState(3);
    state.mode = 'playing';
    state.time = 46.8;
    state.elapsed = 58;
    state.relics.forEach((r) => {
      r.collected = true;
    });
    state.exit.unlocked = true;
    state.lanterns[1].lit = false; // North treasury lantern snuffed
    state.lanterns[3].lit = false; // East skylight lantern snuffed
    state.stats.lanternsSnuffed = 2;

    // Player gliding unseen in shadow around the north end of Bulwark toward open glowing emerald EXIT
    state.player.x = 1046;
    state.player.y = 266;
    state.player.facing = 0.42;
    state.player.crouching = true;
    state.player.chimesLeft = 3;

    state.guards[0].x = 468;
    state.guards[0].y = 148;
    state.guards[0].facing = 1.48;
    state.guards[1].x = 696;
    state.guards[1].y = 268;
    state.guards[1].facing = -0.35;
    state.guards[2].x = 762;
    state.guards[2].y = 614;
    state.guards[2].facing = -2.35;
    state.guards[3].x = 594;
    state.guards[3].y = 368;
    state.guards[3].facing = 2.65;
    state.guards[4].x = 1114;
    state.guards[4].y = 540;
    state.guards[4].facing = -2.42;

    state.ripples.push(
      { x: 468, y: 148, r: 52, maxR: 96, life: 0.65, maxLife: 0.95, kind: 'guard-step' },
      { x: 696, y: 268, r: 62, maxR: 96, life: 0.58, maxLife: 0.95, kind: 'guard-step' },
      { x: 762, y: 614, r: 46, maxR: 96, life: 0.7, maxLife: 0.95, kind: 'guard-step' },
      { x: 1114, y: 528, r: 60, maxR: 96, life: 0.62, maxLife: 0.95, kind: 'guard-step' },
      { x: 1114, y: 528, r: 28, maxR: 96, life: 0.84, maxLife: 0.95, kind: 'guard-step' }
    );
    state.floatingTags.push(
      { x: 1094, y: 218, text: 'SNUFFED', color: '#7ae8ff', life: 0.92, maxLife: 1.0 },
      { x: 1196, y: 258, text: 'EXIT UNLOCKED!', color: '#34f8b2', life: 1.4, maxLife: 1.8 }
    );

    refreshAllCones(state);
    updatePlayerStealthState(state.player, state);
    hud.hideAllOverlays();
    hud.updateHud(state);
    return state;
  }

  return null;
}
