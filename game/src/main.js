import { StealthAudioEngine } from './audio.js';
import { WORLD } from './config.js';
import { updateGuards } from './guards.js';
import { HudController } from './hud.js';
import { InputManager } from './input.js';
import { buildMissionState, MISSIONS } from './levels.js';
import { updateChimes, updatePlayer, updatePlayerStealthState } from './player.js';
import { renderFrame } from './renderer.js';
import { stageScreenshotScene } from './shots.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

let state = null;
let audio = null;
let hud = null;
let input = null;
let lastFrameTs = 0;
let frozenShot = false;

function updateEffects(curState, dt) {
  for (let i = curState.ripples.length - 1; i >= 0; i--) {
    const rp = curState.ripples[i];
    rp.life -= dt;
    const progress = 1 - Math.max(0, rp.life / rp.maxLife);
    rp.r = 8 + (rp.maxR - 8) * Math.pow(progress, 0.78);
    if (rp.life <= 0) curState.ripples.splice(i, 1);
  }

  for (let i = curState.particles.length - 1; i >= 0; i--) {
    const pt = curState.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.95;
    pt.vy *= 0.95;
    pt.life -= dt;
    if (pt.life <= 0) curState.particles.splice(i, 1);
  }

  for (let i = curState.floatingTags.length - 1; i >= 0; i--) {
    const tag = curState.floatingTags[i];
    tag.y -= 16 * dt;
    tag.life -= dt;
    if (tag.life <= 0) curState.floatingTags.splice(i, 1);
  }
}

export function stepSimulation(curState, dt) {
  curState.time += dt;

  if (curState.mode === 'title') {
    updateGuards(curState, dt * 0.65, null);
    updateEffects(curState, dt);
    return;
  }

  if (curState.mode !== 'playing') {
    updateEffects(curState, dt);
    return;
  }

  curState.elapsed += dt;
  updatePlayer(curState, input, dt, audio);
  updateChimes(curState, dt, audio);
  updateGuards(curState, dt, audio);
  updateEffects(curState, dt);

  if (curState.mode === 'caught') {
    hud.showCaughtOverlay(curState.caughtReason);
  } else if (curState.mode === 'complete') {
    hud.showMissionComplete(curState);
  }
}

export function startMission(index, showTitle = false) {
  const safeIdx = ((index % MISSIONS.length) + MISSIONS.length) % MISSIONS.length;
  state = buildMissionState(safeIdx);
  state.mode = showTitle ? 'title' : 'playing';
  updatePlayerStealthState(state.player, state);
  updateGuards(state, 0.016, null);
  input.clearTransient();
  hud.hideAllOverlays();
  if (showTitle) {
    hud.showTitleOverlay(safeIdx);
  }
  hud.updateHud(state);
}

function togglePause() {
  if (!state || frozenShot) return;
  if (state.mode === 'playing') {
    state.mode = 'paused';
    hud.showPauseOverlay();
  } else if (state.mode === 'paused') {
    state.mode = 'playing';
    hud.hideAllOverlays();
  }
}

function tick(ts) {
  if (!lastFrameTs) lastFrameTs = ts;
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastFrameTs) / 1000));
  lastFrameTs = ts;

  if (!frozenShot && state) {
    stepSimulation(state, dt);
    hud.updateHud(state);
  }
  if (state) {
    renderFrame(ctx, state, frozenShot ? null : input);
  }
  requestAnimationFrame(tick);
}

export function bootGame() {
  canvas.width = WORLD.width;
  canvas.height = WORLD.height;

  audio = new StealthAudioEngine();
  hud = new HudController({
    onStartMission: (idx) => {
      frozenShot = false;
      audio.ensureContext();
      startMission(idx, false);
    },
    onNextMission: () => {
      const next = (state.missionIndex + 1) % MISSIONS.length;
      startMission(next, false);
    },
    onRetry: () => startMission(state.missionIndex, false),
    onShowMenu: () => startMission(state.missionIndex, true),
    onResume: () => togglePause(),
    onToggleAudio: () => {
      const muted = audio.toggleMute();
      hud.setAudioMuted(muted);
    },
  });

  input = new InputManager(canvas, {
    onRetry: () => {
      if (state && state.mode !== 'title') startMission(state.missionIndex, false);
    },
    onMute: () => {
      const muted = audio.toggleMute();
      hud.setAudioMuted(muted);
    },
    onPause: () => togglePause(),
    onMissionSelect: (idx) => {
      frozenShot = false;
      startMission(idx, false);
    },
    onPointerActivate: () => {
      audio.ensureContext();
    },
  });

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    const staged = stageScreenshotScene(shot, hud);
    if (staged) {
      state = staged;
      frozenShot = true;
      renderFrame(ctx, state, null);
      return;
    }
  }

  startMission(0, true);
  requestAnimationFrame(tick);
}

bootGame();
